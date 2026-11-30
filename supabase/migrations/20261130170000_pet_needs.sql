-- Besoins du compagnon : caca, pipi (partagés entre les deux, à nettoyer) et câlins.
-- Il fait ses besoins quand c'est « le moment » et que quelqu'un le regarde :
--   caca : 6 h après le précédent, ou après 3 friandises ; pipi : 4 h après le précédent ;
--   au plus 3 de chaque non nettoyés. Le premier téléphone qui le demande l'enregistre.

create type public.mess_kind as enum ('caca', 'pipi');

create table public.pet_messes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  kind public.mess_kind not null,
  -- Position sur le tapis (coordonnées 3D, rayon ≤ 0.8).
  x numeric(4, 3) not null check (x between -0.8 and 0.8),
  z numeric(4, 3) not null check (z between -0.8 and 0.8),
  created_at timestamptz not null default now(),
  cleaned_at timestamptz,
  cleaned_by uuid references public.profiles (id) on delete set null
);
create index pet_messes_dirty_idx on public.pet_messes (couple_id) where cleaned_at is null;

alter table public.pet_messes enable row level security;
create policy "pet_messes: lecture par le couple" on public.pet_messes
  for select to authenticated
  using (couple_id = public.my_couple_id());
grant select on public.pet_messes to authenticated;

alter table public.pet
  add column last_poop_at timestamptz not null default now(),
  add column last_pee_at timestamptz not null default now(),
  add column treats_since_poop smallint not null default 0,
  add column last_cuddle_at timestamptz;

-- Les friandises remplissent son petit ventre.
create or replace function public.give_treat(kind public.treat_kind)
returns table (chubby numeric, refused boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  cid uuid := public.my_couple_id();
  current_chubby numeric;
  gain numeric := case kind when 'sucre' then 6 when 'fruit' then 2 else 3 end;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;

  select greatest(0, p.chubby - 2 * extract(epoch from (now() - p.chubby_at)) / 3600)
  into current_chubby
  from public.pet p where p.couple_id = cid for update;

  if current_chubby >= 95 then
    return query select round(current_chubby, 1), true;
    return;
  end if;

  update public.pet
  set chubby = least(100, current_chubby + gain),
      chubby_at = now(),
      treats_since_poop = least(treats_since_poop + 1, 10)
  where couple_id = cid;

  return query select round(least(100, current_chubby + gain), 1), false;
end;
$$;

-- Il fait ses besoins (si c'est le moment). Retourne la trace créée, ou rien.
create function public.pet_relieve(kind public.mess_kind, at_x numeric, at_z numeric)
returns setof public.pet_messes
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  p public.pet;
  dirty integer;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  select * into p from public.pet where couple_id = cid for update;
  select count(*) into dirty from public.pet_messes m
  where m.couple_id = cid and m.kind = pet_relieve.kind and m.cleaned_at is null;

  if dirty >= 3 then
    return;
  end if;
  if kind = 'caca' and not (now() - p.last_poop_at > interval '6 hours' or p.treats_since_poop >= 3) then
    return;
  end if;
  if kind = 'pipi' and not (now() - p.last_pee_at > interval '4 hours') then
    return;
  end if;

  if kind = 'caca' then
    update public.pet set last_poop_at = now(), treats_since_poop = 0 where couple_id = cid;
  else
    update public.pet set last_pee_at = now() where couple_id = cid;
  end if;

  return query
  insert into public.pet_messes (couple_id, kind, x, z)
  values (cid, kind, greatest(-0.8, least(0.8, at_x)), greatest(-0.8, least(0.8, at_z)))
  returning *;
end;
$$;

-- Nettoyer une trace (sac à caca ou balai).
create function public.clean_mess(mess_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  done integer;
begin
  update public.pet_messes
  set cleaned_at = now(), cleaned_by = auth.uid()
  where id = mess_id and couple_id = public.my_couple_id() and cleaned_at is null;
  get diagnostics done = row_count;
  return done > 0;
end;
$$;

-- Noter un câlin (partagé : « il réclame des câlins » se calme pour les deux).
create function public.pet_cuddled()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.pet set last_cuddle_at = now() where couple_id = public.my_couple_id();
$$;

-- get_pet : + besoins (caca/pipi « dus ») et dernier câlin.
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
  last_cuddle_at timestamptz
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
    select p.*, greatest(0, p.gauge - 1.5 * extract(epoch from (now() - p.updated_at)) / 3600) as g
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
    live.last_cuddle_at
  from live, dirty;
end;
$$;

revoke execute on function public.get_pet() from public, anon;
revoke execute on function public.pet_relieve(public.mess_kind, numeric, numeric) from public, anon;
revoke execute on function public.clean_mess(uuid) from public, anon;
revoke execute on function public.pet_cuddled() from public, anon;
grant execute on function public.get_pet() to authenticated;
grant execute on function public.pet_relieve(public.mess_kind, numeric, numeric) to authenticated;
grant execute on function public.clean_mess(uuid) to authenticated;
grant execute on function public.pet_cuddled() to authenticated;

alter publication supabase_realtime add table public.pet_messes;
