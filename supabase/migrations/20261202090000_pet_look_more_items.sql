-- Couleurs du compagnon (partagées par le couple) et nouveaux articles de la boutique.

-- look : { coat, belly, tail, accent, eyes } en « #RRGGBB » ; une clé absente = couleur d'origine de l'espèce.
alter table public.pet add column look jsonb not null default '{}'::jsonb;

create function public.set_pet_look(new_look jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  k text;
  v jsonb;
  clean jsonb := '{}'::jsonb;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  if jsonb_typeof(new_look) <> 'object' then
    raise exception 'Couleurs invalides' using errcode = '22023';
  end if;
  for k, v in select * from jsonb_each(new_look) loop
    if k not in ('coat', 'belly', 'tail', 'accent', 'eyes') then
      raise exception 'Partie inconnue : %', k using errcode = '22023';
    end if;
    if jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^#[0-9A-Fa-f]{6}$' then
      raise exception 'Couleur invalide pour %', k using errcode = '22023';
    end if;
    clean := clean || jsonb_build_object(k, upper(v #>> '{}'));
  end loop;
  update public.pet set look = clean where couple_id = cid;
  return clean;
end;
$$;

revoke execute on function public.set_pet_look(jsonb) from public, anon;
grant execute on function public.set_pet_look(jsonb) to authenticated;

-- Nouveaux articles.
insert into public.shop_items (id, slot, name, emoji, price, sort) values
  ('casquette', 'tete', 'Casquette', '🧢', 50, 7),
  ('couronne_fleurs', 'tete', 'Couronne de fleurs', '💐', 90, 8),
  ('haut_de_forme', 'tete', 'Haut-de-forme', '🎩', 120, 9),
  ('corne_licorne', 'tete', 'Corne de licorne', '🦄', 160, 10),
  ('aureole', 'tete', 'Auréole', '😇', 180, 11),
  ('collier_coeur', 'cou', 'Collier cœur', '💗', 80, 5),
  ('perles', 'cou', 'Collier de perles', '📿', 110, 6),
  ('cape', 'cou', 'Cape de héros', '🦸', 150, 7),
  ('lunettes_etoiles', 'yeux', 'Lunettes étoiles', '⭐', 110, 4),
  ('coeur', 'panier', 'Coussin cœur', '💗', 140, 4),
  ('tipi', 'panier', 'Tipi', '⛺', 200, 5),
  ('automne', 'lieu', 'Forêt d’automne', '🍂', 180, 5),
  ('espace', 'lieu', 'Dans les étoiles', '🚀', 250, 6),
  ('ballons', 'deco', 'Ballons', '🎈', 40, 6),
  ('ourson', 'deco', 'Ourson en peluche', '🧸', 70, 7),
  ('gateau', 'deco', 'Gâteau', '🎂', 90, 8),
  ('bougies', 'deco', 'Bougies', '🕯️', 60, 9),
  ('arc_en_ciel', 'deco', 'Arc-en-ciel', '🌈', 160, 10);
