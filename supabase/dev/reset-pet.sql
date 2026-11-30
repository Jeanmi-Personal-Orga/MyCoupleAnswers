-- Remet le compagnon à zéro (à faire avant le cadeau, pour le choisir à deux le 25).
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/reset-pet.sql
delete from public.pet_votes;
update public.pet
set species = null, name = null, gauge = 100, state = 'content', stage = 1, chubby = 0, chubby_at = now(),
    streak = 0, last_both_day = null, last_fed_at = now(), updated_at = now();
select couple_id, species, gauge, streak from public.pet;
