-- Caractère du compagnon : 2 traits tirés au hasard (pas deux contraires), une fois pour toutes.
-- Garder la liste alignée avec src/lib/traits.ts.
alter table public.pet add column traits text[] not null default '{}';

create function public.pet_random_traits()
returns text[]
language plpgsql
volatile
set search_path = ''
as $$
declare
  all_traits constant text[] := array['timide', 'intrepide', 'joueur', 'paresseux', 'gourmand', 'calin',
    'independant', 'curieux', 'bavard', 'grognon'];
  -- paires incompatibles
  opposite constant text[][] := array[['timide', 'intrepide'], ['joueur', 'paresseux'], ['calin', 'independant']];
  a text;
  b text;
  i integer;
  bad boolean;
begin
  loop
    a := all_traits[1 + floor(random() * array_length(all_traits, 1))::int];
    b := all_traits[1 + floor(random() * array_length(all_traits, 1))::int];
    if a = b then continue; end if;
    bad := false;
    for i in 1 .. array_length(opposite, 1) loop
      if (opposite[i][1] = a and opposite[i][2] = b) or (opposite[i][1] = b and opposite[i][2] = a) then
        bad := true;
      end if;
    end loop;
    if not bad then return array[a, b]; end if;
  end loop;
end;
$$;
revoke execute on function public.pet_random_traits() from public, anon, authenticated;

-- Quand l'espèce est choisie (vote), il reçoit son caractère.
create function public.pet_assign_traits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.species is not null and (old.species is null or cardinality(new.traits) = 0) and cardinality(new.traits) = 0 then
    new.traits := public.pet_random_traits();
  end if;
  return new;
end;
$$;
create trigger pet_assign_traits before update on public.pet
  for each row execute function public.pet_assign_traits();

-- Compagnons déjà choisis : on leur donne un caractère maintenant.
update public.pet set traits = public.pet_random_traits() where species is not null and cardinality(traits) = 0;
