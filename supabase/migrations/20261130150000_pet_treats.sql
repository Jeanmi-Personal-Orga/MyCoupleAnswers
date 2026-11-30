-- Rondeur du compagnon : les friandises données à la main le font grossir (pour le jeu ;
-- l'humeur/jauge ne dépend toujours que des vrais échanges). Partagée entre les deux.
-- Rondeur 0–100, redescend de 2 pts/h (≈ 2 jours). Sucreries +6, fruits +2, friandise préférée +3.
-- Trop gourmand (≥ 95) : il refuse.

alter table public.pet
  add column chubby numeric(5, 2) not null default 0 check (chubby between 0 and 100),
  add column chubby_at timestamptz not null default now();

create type public.treat_kind as enum ('sucre', 'fruit', 'favori');

create function public.give_treat(kind public.treat_kind)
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
  set chubby = least(100, current_chubby + gain), chubby_at = now()
  where couple_id = cid;

  return query select round(least(100, current_chubby + gain), 1), false;
end;
$$;

revoke execute on function public.give_treat(public.treat_kind) from public, anon;
grant execute on function public.give_treat(public.treat_kind) to authenticated;

-- get_pet renvoie aussi la rondeur actuelle.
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
  chubby numeric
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
    round(greatest(0, live.chubby - 2 * extract(epoch from (now() - live.chubby_at)) / 3600), 1)
  from live;
end;
$$;

revoke execute on function public.get_pet() from public, anon;
grant execute on function public.get_pet() to authenticated;
