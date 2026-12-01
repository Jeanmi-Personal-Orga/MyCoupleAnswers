-- Remet le compagnon à zéro (à faire avant le cadeau, pour le choisir à deux le 25).
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/reset-pet.sql
delete from public.pet_votes;
update public.pet
set species = null, name = null, gauge = 100, state = 'content', stage = 1, chubby = 0, chubby_at = now(),
    streak = 0, last_both_day = null, last_fed_at = now(), updated_at = now();
select couple_id, species, gauge, streak from public.pet;
delete from public.pet_messes;
update public.pet set last_poop_at = now(), last_pee_at = now(), treats_since_poop = 0, last_cuddle_at = null;
update public.pet set tiredness = 20, tired_at = now(), nap_until = null;
-- Défis, succès, or et boutique : on repart de zéro (achats faits avec l'or de test compris).
delete from public.equipped;
delete from public.owned_items;
delete from public.achievements_claimed;
delete from public.daily_challenges;
delete from public.couple_stats;
delete from public.wallets;
update public.pet set traits = '{}', look = '{}';
