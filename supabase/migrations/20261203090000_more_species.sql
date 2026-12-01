-- 9 nouveaux compagnons. Les nouvelles valeurs d'enum ne sont utilisables qu'après ce fichier
-- (validé à part) : leurs plats préférés sont dans la migration suivante.
alter type public.pet_species add value if not exists 'panda';
alter type public.pet_species add value if not exists 'koala';
alter type public.pet_species add value if not exists 'ours';
alter type public.pet_species add value if not exists 'hamster';
alter type public.pet_species add value if not exists 'cochon';
alter type public.pet_species add value if not exists 'mouton';
alter type public.pet_species add value if not exists 'herisson';
alter type public.pet_species add value if not exists 'tigre';
alter type public.pet_species add value if not exists 'souris';
