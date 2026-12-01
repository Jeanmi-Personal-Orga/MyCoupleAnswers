-- Nourriture payante : un menu d'aliments à donner au compagnon, payés quand il les mange
-- (s'il refuse parce qu'il n'a plus faim, rien n'est débité). Chaque espèce a son plat préféré.
create table public.food_items (
  id text primary key,
  name text not null,
  emoji text not null,
  price integer not null check (price >= 0),
  -- effet sur la rondeur (voir give_treat) : fruit = léger, sucre = fait grossir
  kind public.treat_kind not null,
  sort smallint not null default 0
);

insert into public.food_items (id, name, emoji, price, kind, sort) values
  ('croquettes', 'Croquettes', '🥣', 3, 'fruit', 1),
  ('pomme', 'Pomme', '🍎', 4, 'fruit', 2),
  ('carotte', 'Carotte', '🥕', 4, 'fruit', 3),
  ('fraise', 'Fraise', '🍓', 5, 'fruit', 4),
  ('bambou', 'Bambou', '🎋', 5, 'fruit', 5),
  ('ver', 'Ver de terre', '🪱', 4, 'fruit', 6),
  ('lait', 'Lait', '🥛', 4, 'fruit', 7),
  ('poisson', 'Poisson', '🐟', 8, 'fruit', 8),
  ('os', 'Os à mâcher', '🦴', 8, 'fruit', 9),
  ('poulet', 'Poulet', '🍗', 10, 'sucre', 10),
  ('fromage', 'Fromage', '🧀', 8, 'sucre', 11),
  ('biscuit', 'Biscuit', '🍪', 6, 'sucre', 12),
  ('glace', 'Glace', '🍦', 10, 'sucre', 13),
  ('gateau', 'Part de gâteau', '🍰', 12, 'sucre', 14);

alter table public.food_items enable row level security;
create policy "food_items: lecture" on public.food_items for select to authenticated using (true);
grant select on public.food_items to authenticated;

-- Plat préféré de chaque espèce (garder FAVORITE_FOOD aligné dans src/lib/food.ts).
create function public.favorite_food(s public.pet_species)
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
  end;
$$;

create function public.feed_food(food text)
returns table (chubby numeric, refused boolean, favorite boolean, gold integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  cid uuid := public.my_couple_id();
  f public.food_items;
  sp public.pet_species;
  fav boolean;
  balance integer;
  result record;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  select * into f from public.food_items where id = food;
  if not found then
    raise exception 'Aliment inconnu' using errcode = 'P0002';
  end if;
  select p.species into sp from public.pet p where p.couple_id = cid;
  fav := public.favorite_food(sp) = f.id;

  insert into public.wallets (couple_id) values (cid) on conflict do nothing;
  update public.wallets w set gold = w.gold - f.price, updated_at = now()
  where w.couple_id = cid and w.gold >= f.price
  returning w.gold into balance;
  if balance is null then
    raise exception 'Pas assez d''or' using errcode = 'P0001';
  end if;

  select * into result from public.give_treat(case when fav then 'favori'::public.treat_kind else f.kind end);
  if result.refused then
    -- il n'a plus faim : on rend l'or
    update public.wallets w set gold = w.gold + f.price where w.couple_id = cid returning w.gold into balance;
  end if;
  return query select result.chubby, result.refused, fav, balance;
end;
$$;

revoke execute on function public.feed_food(text) from public, anon;
grant execute on function public.feed_food(text) to authenticated;
