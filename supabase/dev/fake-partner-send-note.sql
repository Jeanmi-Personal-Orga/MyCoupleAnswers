-- DEV : « Test 💛 » envoie un mot dans son couple (pour tester l'accueil en temps réel).
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/fake-partner-send-note.sql
insert into public.items (couple_id, author_id, type, text)
select couple_id, id, 'note', 'Coucou depuis le faux partenaire 🌻 (' || to_char(now() at time zone 'Europe/Paris', 'HH24:MI:SS') || ')'
from public.profiles
where id = '00000000-0000-0000-0000-00000000fa4e' and couple_id is not null
returning type, text, created_at;
