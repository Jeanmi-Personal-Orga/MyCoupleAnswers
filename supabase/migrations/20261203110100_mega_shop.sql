-- Plat préféré du dinosaure + une grosse fournée d'articles pour la boutique.
-- Chaque article a son modèle 3D : src/components/pet3d/wardrobe.tsx (tête, yeux, cou, dos)
-- et src/components/pet3d/scenes.tsx (paniers, lieux, décos).

insert into public.food_items (id, name, emoji, price, kind, sort) values
  ('salade', 'Salade croquante', '🥬', 2, 'fruit', 20)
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
    when 'dino' then 'salade'
  end;
$$;

insert into public.shop_items (id, slot, name, emoji, price, sort) values
  -- chapeaux
  ('bonnet_laine', 'tete', 'Bonnet à pompon', '🧶', 60, 20),
  ('bob', 'tete', 'Bob d’été', '🌞', 70, 21),
  ('chapeau_fete', 'tete', 'Chapeau de fête', '🥳', 50, 22),
  ('toque', 'tete', 'Toque de chef', '👨‍🍳', 90, 23),
  ('cowboy', 'tete', 'Chapeau de cow-boy', '🤠', 120, 24),
  ('sombrero', 'tete', 'Sombrero', '🪅', 130, 25),
  ('ecouteurs', 'tete', 'Casque audio', '🎧', 110, 26),
  ('pirate', 'tete', 'Chapeau de pirate', '🏴‍☠️', 140, 27),
  ('sorciere', 'tete', 'Chapeau de sorcière', '🧙', 150, 28),
  ('viking', 'tete', 'Casque de viking', '🪖', 170, 29),
  ('diademe', 'tete', 'Diadème', '👸', 220, 30),
  ('casque_astronaute', 'tete', 'Casque d’astronaute', '🧑‍🚀', 260, 31),
  -- yeux
  ('monocle', 'yeux', 'Monocle', '🧐', 80, 20),
  ('lunettes_3d', 'yeux', 'Lunettes 3D', '🎬', 70, 21),
  ('lunettes_aviateur', 'yeux', 'Lunettes d’aviateur', '🛩️', 120, 22),
  ('lunettes_ski', 'yeux', 'Masque de ski', '⛷️', 130, 23),
  ('masque', 'yeux', 'Masque de justicier', '🦹', 100, 24),
  ('cache_oeil', 'yeux', 'Cache-œil de pirate', '🏴', 90, 25),
  -- cou et dos
  ('bavoir', 'cou', 'Bavoir', '🍼', 30, 20),
  ('cravate', 'cou', 'Cravate', '👔', 60, 21),
  ('lei', 'cou', 'Collier de fleurs', '🌺', 80, 22),
  ('medaille', 'cou', 'Médaille d’or', '🥇', 120, 23),
  ('chaine_or', 'cou', 'Chaîne en or', '📿', 200, 24),
  ('sac_a_dos', 'cou', 'Petit sac à dos', '🎒', 140, 25),
  ('ailes_papillon', 'cou', 'Ailes de papillon', '🦋', 220, 26),
  ('ailes_ange', 'cou', 'Ailes d’ange', '🪽', 280, 27),
  -- paniers
  ('nid', 'panier', 'Nid douillet', '🪺', 90, 20),
  ('donut', 'panier', 'Coussin donut', '🍩', 130, 21),
  ('coquillage', 'panier', 'Coquillage', '🐚', 160, 22),
  ('niche', 'panier', 'Niche en bois', '🏠', 180, 23),
  ('champignon', 'panier', 'Maison champignon', '🍄', 220, 24),
  ('igloo', 'panier', 'Igloo', '🧊', 240, 25),
  -- lieux
  ('foret', 'lieu', 'Forêt de sapins', '🌲', 150, 20),
  ('montagne', 'lieu', 'Montagne', '🏔️', 200, 21),
  ('sakura', 'lieu', 'Cerisiers en fleur', '🌸', 220, 22),
  ('desert', 'lieu', 'Désert', '🏜️', 180, 23),
  ('ocean', 'lieu', 'Sous l’océan', '🐠', 260, 24),
  ('paris', 'lieu', 'Paris', '🗼', 240, 25),
  ('bibliotheque', 'lieu', 'Bibliothèque', '📚', 200, 26),
  ('halloween', 'lieu', 'Halloween', '🎃', 220, 27),
  ('aurore', 'lieu', 'Aurore boréale', '🌌', 300, 28),
  ('fete', 'lieu', 'Salle de fête', '🎉', 200, 29),
  -- décos
  ('cactus', 'deco', 'Petit cactus', '🌵', 30, 20),
  ('champis', 'deco', 'Champignons', '🍄', 35, 21),
  ('pile_livres', 'deco', 'Pile de livres', '📖', 40, 22),
  ('lanterne', 'deco', 'Lanterne', '🏮', 50, 23),
  ('citrouille', 'deco', 'Citrouille', '🎃', 60, 24),
  ('bonhomme_neige', 'deco', 'Bonhomme de neige', '⛄', 70, 25),
  ('globe', 'deco', 'Globe terrestre', '🌍', 80, 26),
  ('chateau_sable', 'deco', 'Château de sable', '🏖️', 80, 27),
  ('aquarium', 'deco', 'Aquarium', '🐟', 120, 28),
  ('tourne_disque', 'deco', 'Tourne-disque', '🎶', 130, 29),
  ('parasol', 'deco', 'Parasol', '⛱️', 90, 30),
  ('telescope', 'deco', 'Télescope', '🔭', 150, 31),
  ('fontaine', 'deco', 'Fontaine', '⛲', 180, 32),
  ('guirlande', 'deco', 'Guirlande lumineuse', '✨', 100, 33)
on conflict (id) do nothing;
