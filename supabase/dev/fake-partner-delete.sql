-- Supprime le faux partenaire et tout ce qu'il a envoyé (cascade sur profiles, items, answers).
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/fake-partner-delete.sql
delete from auth.users where id = '00000000-0000-0000-0000-00000000fa4e';
select id, display_name, couple_id from public.profiles order by created_at;
