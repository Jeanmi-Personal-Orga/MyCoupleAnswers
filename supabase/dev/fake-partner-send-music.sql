-- DEV : « Test 💛 » renvoie le dernier morceau partagé dans le couple.
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/fake-partner-send-music.sql
insert into public.items (couple_id, author_id, type, music)
select p.couple_id, p.id, 'music', i.music
from public.profiles p
join lateral (
  select music from public.items
  where couple_id = p.couple_id and type = 'music'
  order by created_at desc limit 1
) i on true
where p.id = '00000000-0000-0000-0000-00000000fa4e'
returning type, music->>'trackName' as titre, created_at;
