-- Changer d'animal, avec l'accord des deux : l'un demande, l'autre accepte. Le compagnon part (on revote).
-- Les couleurs de chaque espèce sont gardées : si on reprend une espèce déjà eue, elle retrouve ses couleurs.
-- L'or, les achats et la série « vous deux » sont gardés.
alter table public.pet
  add column change_requested_by uuid references public.profiles (id) on delete set null,
  add column change_requested_at timestamptz,
  add column looks_by_species jsonb not null default '{}'::jsonb;

create function public.request_pet_change()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  p public.pet;
begin
  select * into p from public.pet where couple_id = cid for update;
  if not found or p.species is null then
    raise exception 'Pas encore de compagnon à changer' using errcode = 'P0001';
  end if;
  if p.change_requested_by is not null and p.change_requested_by <> auth.uid() then
    raise exception 'Ta moitié l''a déjà demandé : tu peux accepter' using errcode = 'P0001';
  end if;
  update public.pet set change_requested_by = auth.uid(), change_requested_at = now() where couple_id = cid;
end;
$$;

-- Annuler sa demande, ou refuser celle de l'autre.
create function public.cancel_pet_change()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.pet set change_requested_by = null, change_requested_at = null
  where couple_id = public.my_couple_id();
$$;

create function public.accept_pet_change()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  p public.pet;
begin
  select * into p from public.pet where couple_id = cid for update;
  if not found or p.change_requested_by is null then
    raise exception 'Aucune demande de changement' using errcode = 'P0001';
  end if;
  if p.change_requested_by = auth.uid() then
    raise exception 'C''est à ta moitié d''accepter' using errcode = 'P0001';
  end if;
  delete from public.pet_votes where couple_id = cid;
  delete from public.pet_messes where couple_id = cid;
  update public.pet
  set looks_by_species = looks_by_species || jsonb_build_object(p.species::text, p.look),
      species = null,
      name = null,
      look = '{}'::jsonb,
      traits = '{}',
      chubby = 0,
      chubby_at = now(),
      tiredness = 20,
      tired_at = now(),
      nap_until = null,
      change_requested_by = null,
      change_requested_at = null
  where couple_id = cid;
end;
$$;

revoke execute on function public.request_pet_change() from public, anon;
revoke execute on function public.cancel_pet_change() from public, anon;
revoke execute on function public.accept_pet_change() from public, anon;
grant execute on function public.request_pet_change() to authenticated;
grant execute on function public.cancel_pet_change() to authenticated;
grant execute on function public.accept_pet_change() to authenticated;

-- Quand une espèce est (re)choisie : nouveau caractère, et ses couleurs d'avant si on l'a déjà eue.
create or replace function public.pet_assign_traits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.species is not null and old.species is null then
    new.look := coalesce(new.looks_by_species -> new.species::text, '{}'::jsonb);
  end if;
  if new.species is not null and cardinality(new.traits) = 0 then
    new.traits := public.pet_random_traits();
  end if;
  return new;
end;
$$;
