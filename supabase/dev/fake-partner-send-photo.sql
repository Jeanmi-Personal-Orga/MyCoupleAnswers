-- DEV : « Test 💛 » renvoie la dernière photo du couple (réutilise le fichier, pas de copie).
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/fake-partner-send-photo.sql
insert into public.items (couple_id, author_id, type, image_path, text)
select p.couple_id, p.id, 'photo', i.image_path, 'Photo de test du faux partenaire 📷'
from public.profiles p
join lateral (
  select image_path from public.items
  where couple_id = p.couple_id and type = 'photo'
  order by created_at desc limit 1
) i on true
where p.id = '00000000-0000-0000-0000-00000000fa4e'
returning type, image_path, text, created_at;
