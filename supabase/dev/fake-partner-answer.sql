-- DEV : « Test 💛 » répond à la question du jour de son couple (pour tester le reveal).
-- La question du jour doit déjà exister : ouvrir l'app une fois avant.
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/fake-partner-answer.sql
insert into public.answers (question_id, couple_id, user_id, answer)
select dq.question_id, p.couple_id, p.id,
       'Réponse de test du faux partenaire 🌻 (' || to_char(now() at time zone 'Europe/Paris', 'HH24:MI') || ')'
from public.profiles p
join public.daily_questions dq
  on dq.couple_id = p.couple_id and dq.day = (now() at time zone 'Europe/Paris')::date
where p.id = '00000000-0000-0000-0000-00000000fa4e'
on conflict (couple_id, question_id, user_id) do nothing
returning question_id, answer;
