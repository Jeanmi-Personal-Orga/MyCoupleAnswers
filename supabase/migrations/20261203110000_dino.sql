-- Le dinosaure rejoint les compagnons (valeur utilisable après ce fichier : voir la migration suivante).
alter type public.pet_species add value if not exists 'dino';
