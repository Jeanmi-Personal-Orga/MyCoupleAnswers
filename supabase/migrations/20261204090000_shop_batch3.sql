-- Troisième fournée de la boutique (modèles 3D : pet3d/wardrobe-extras.tsx et pet3d/extras.tsx).
insert into public.shop_items (id, slot, name, emoji, price, sort) values
  -- chapeaux
  ('bandeau_sport', 'tete', 'Bandeau de sport', '🏃', 40, 40),
  ('cornes_diable', 'tete', 'Petites cornes', '😈', 60, 41),
  ('antennes', 'tete', 'Antennes d’extraterrestre', '👽', 70, 42),
  ('oreilles_lapin', 'tete', 'Serre-tête lapin', '🐇', 80, 43),
  ('melon', 'tete', 'Chapeau melon', '🎩', 90, 44),
  ('casquette_helice', 'tete', 'Casquette à hélice', '🚁', 120, 45),
  ('laurier', 'tete', 'Couronne de laurier', '🏆', 160, 46),
  ('nuage_pluie', 'tete', 'Petit nuage de pluie', '🌧️', 180, 47),
  -- yeux
  ('lunettes_nerd', 'yeux', 'Lunettes d’intello', '🤓', 60, 40),
  ('lunettes_nez', 'yeux', 'Lunettes nez-moustache', '🥸', 90, 41),
  ('lunettes_plongee', 'yeux', 'Masque et tuba', '🤿', 120, 42),
  ('lunettes_disco', 'yeux', 'Lunettes disco', '🪩', 150, 43),
  -- cou et dos
  ('grelots', 'cou', 'Collier à grelots', '🔔', 60, 40),
  ('collier_clous', 'cou', 'Collier à clous', '🤘', 90, 41),
  ('bouee', 'cou', 'Bouée canard', '🛟', 110, 42),
  ('guitare', 'cou', 'Guitare', '🎸', 180, 43),
  ('carapace', 'cou', 'Carapace de tortue', '🐢', 200, 44),
  ('jetpack', 'cou', 'Jetpack', '🚀', 300, 45),
  -- paniers
  ('hamac', 'panier', 'Hamac', '🏝️', 120, 40),
  ('baignoire', 'panier', 'Baignoire à bulles', '🛁', 160, 41),
  ('lune', 'panier', 'Croissant de lune', '🌙', 200, 42),
  ('voiture', 'panier', 'Lit voiture de course', '🏎️', 260, 43),
  -- lieux
  ('jungle', 'lieu', 'Jungle', '🌴', 220, 40),
  ('nuages', 'lieu', 'Au-dessus des nuages', '☁️', 260, 41),
  ('fete_foraine', 'lieu', 'Fête foraine', '🎡', 280, 42),
  ('cuisine', 'lieu', 'Cuisine', '🍳', 160, 43),
  ('pluie', 'lieu', 'Jour de pluie', '🌧️', 150, 44),
  ('volcan', 'lieu', 'Volcan des dinos', '🌋', 300, 45),
  -- décos
  ('arrosoir', 'deco', 'Arrosoir', '🚿', 30, 40),
  ('peluche_dino', 'deco', 'Peluche dino', '🦕', 50, 41),
  ('cabane_oiseaux', 'deco', 'Cabane à oiseaux', '🐦', 70, 42),
  ('arbre_chat', 'deco', 'Arbre à chat', '🐈', 90, 43),
  ('machine_bulles', 'deco', 'Machine à bulles', '🫧', 110, 44),
  ('feu_camp', 'deco', 'Feu de camp', '🔥', 120, 45),
  ('train', 'deco', 'Petit train', '🚂', 160, 46),
  ('piano', 'deco', 'Piano', '🎹', 250, 47)
on conflict (id) do nothing;
