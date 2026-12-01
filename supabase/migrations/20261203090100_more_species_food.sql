-- Plats des nouveaux compagnons + leur plat préféré (garder FAVORITE_FOOD aligné dans src/lib/food.ts).
insert into public.food_items (id, name, emoji, price, kind, sort) values
  ('graines', 'Graines de tournesol', '🌻', 2, 'fruit', 15),
  ('trefle', 'Trèfle frais', '🍀', 2, 'fruit', 16),
  ('eucalyptus', 'Eucalyptus', '🌿', 4, 'fruit', 17),
  ('miel', 'Pot de miel', '🍯', 6, 'sucre', 18),
  ('steak', 'Steak', '🥩', 6, 'sucre', 19)
on conflict (id) do nothing;

create or replace function public.favorite_food(s public.pet_species)
returns text
language sql
immutable
set search_path = ''
as $$
  select case s
    when 'chat' then 'poisson'
    when 'renard' then 'poulet'
    when 'lapin' then 'carotte'
    when 'panda_roux' then 'bambou'
    when 'chien' then 'os'
    when 'axolotl' then 'ver'
    when 'panda' then 'bambou'
    when 'koala' then 'eucalyptus'
    when 'ours' then 'miel'
    when 'hamster' then 'graines'
    when 'cochon' then 'pomme'
    when 'mouton' then 'trefle'
    when 'herisson' then 'fraise'
    when 'tigre' then 'steak'
    when 'souris' then 'fromage'
  end;
$$;
