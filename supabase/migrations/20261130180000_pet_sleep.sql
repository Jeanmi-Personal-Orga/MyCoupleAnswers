-- Fatigue et siestes du compagnon (partagées entre les deux).
-- Fatigue 0–100 : +6/h éveillé, + l'effort des jeux (pet_play), −40/h pendant la sieste.
-- Sieste possible dès 70 (ou dès 10 la nuit, 22 h–7 h) ; durée = fatigue / 40 heures (30 min mini).

alter table public.pet
  add column tiredness numeric(5, 2) not null default 20 check (tiredness between 0 and 100),
  add column tired_at timestamptz not null default now(),
  add column nap_until timestamptz;

-- Fatigue à l'instant, d'après la dernière valeur enregistrée (tired_at) et la sieste éventuelle.
create function public.pet_tiredness_now(p public.pet)
returns numeric
language sql
stable
set search_path = ''
as $$
  select greatest(0, least(100,
    p.tiredness
    - 40 * (case when p.nap_until is not null and p.nap_until > p.tired_at
                 then extract(epoch from (least(now(), p.nap_until) - p.tired_at)) / 3600 else 0 end)
    + 6 * (case when p.nap_until is not null and p.nap_until > p.tired_at
                then greatest(0, extract(epoch from (now() - p.nap_until)) / 3600)
                else extract(epoch from (now() - p.tired_at)) / 3600 end)
  ));
$$;

-- Jouer fatigue (effort cumulé côté app, plafonné par appel). Rien s'il dort.
create function public.pet_play(effort numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.pet;
begin
  select * into p from public.pet where couple_id = public.my_couple_id() for update;
  if not found or (p.nap_until is not null and p.nap_until > now()) then
    return;
  end if;
  update public.pet
  set tiredness = least(100, public.pet_tiredness_now(p) + greatest(0, least(effort, 30))),
      tired_at = now(),
      nap_until = null
  where couple_id = p.couple_id;
end;
$$;

-- Il va faire la sieste (si assez fatigué, ou la nuit). Retourne la fin de la sieste, ou null.
create function public.pet_nap()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.pet;
  t numeric;
  hour integer := extract(hour from (now() at time zone 'Europe/Paris'));
  night boolean := hour >= 22 or hour < 7;
  until timestamptz;
begin
  select * into p from public.pet where couple_id = public.my_couple_id() for update;
  if not found then
    return null;
  end if;
  if p.nap_until is not null and p.nap_until > now() then
    return p.nap_until; -- déjà endormi
  end if;
  t := public.pet_tiredness_now(p);
  if t < 70 and not (night and t >= 10) then
    return null;
  end if;
  until := now() + make_interval(secs => greatest(1800, t / 40 * 3600));
  update public.pet set tiredness = t, tired_at = now(), nap_until = until where couple_id = p.couple_id;
  return until;
end;
$$;

-- Le réveiller (il garde la fatigue qu'il lui reste).
create function public.pet_wake()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.pet;
begin
  select * into p from public.pet where couple_id = public.my_couple_id() for update;
  if not found or p.nap_until is null or p.nap_until <= now() then
    return;
  end if;
  update public.pet
  set tiredness = public.pet_tiredness_now(p), tired_at = now(), nap_until = null
  where couple_id = p.couple_id;
end;
$$;

-- get_pet : + fatigue, sieste en cours.
drop function public.get_pet();
create function public.get_pet()
returns table (
  species public.pet_species,
  name text,
  gauge numeric,
  state public.pet_state,
  stage smallint,
  streak integer,
  both_today boolean,
  my_vote public.pet_species,
  partner_vote public.pet_species,
  i_break_ties boolean,
  chubby numeric,
  poop_due boolean,
  pee_due boolean,
  last_cuddle_at timestamptz,
  tiredness numeric,
  nap_until timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  cid uuid := public.my_couple_id();
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;

  return query
  with live as (
    select p.*, greatest(0, p.gauge - 1.5 * extract(epoch from (now() - p.updated_at)) / 3600) as g,
           public.pet_tiredness_now(p) as tired
    from public.pet p
    where p.couple_id = cid
  ),
  dirty as (
    select
      count(*) filter (where m.kind = 'caca') as cacas,
      count(*) filter (where m.kind = 'pipi') as pipis
    from public.pet_messes m
    where m.couple_id = cid and m.cleaned_at is null
  )
  select
    live.species,
    live.name,
    round(live.g, 1),
    case
      when live.state = 'malade' or live.g = 0 then 'malade'
      when live.g < 30 then 'affame'
      else 'content'
    end::public.pet_state,
    live.stage,
    case when live.last_both_day >= today - 1 then live.streak else 0 end,
    coalesce(live.last_both_day = today, false),
    (select v.species from public.pet_votes v where v.couple_id = cid and v.user_id = auth.uid()),
    (select v.species from public.pet_votes v where v.couple_id = cid and v.user_id <> auth.uid()),
    coalesce((
      select pr.id = auth.uid()
      from public.profiles pr
      where pr.couple_id = cid
      order by pr.joined_at desc nulls last
      limit 1
    ), false),
    round(greatest(0, live.chubby - 2 * extract(epoch from (now() - live.chubby_at)) / 3600), 1),
    dirty.cacas < 3 and (now() - live.last_poop_at > interval '6 hours' or live.treats_since_poop >= 3),
    dirty.pipis < 3 and now() - live.last_pee_at > interval '4 hours',
    live.last_cuddle_at,
    round(live.tired, 1),
    case when live.nap_until > now() then live.nap_until end
  from live, dirty;
end;
$$;

revoke execute on function public.pet_tiredness_now(public.pet) from public, anon, authenticated;
revoke execute on function public.get_pet() from public, anon;
revoke execute on function public.pet_play(numeric) from public, anon;
revoke execute on function public.pet_nap() from public, anon;
revoke execute on function public.pet_wake() from public, anon;
grant execute on function public.get_pet() to authenticated;
grant execute on function public.pet_play(numeric) to authenticated;
grant execute on function public.pet_nap() to authenticated;
grant execute on function public.pet_wake() to authenticated;
