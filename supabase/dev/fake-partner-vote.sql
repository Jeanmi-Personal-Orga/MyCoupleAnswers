-- DEV : « Test 💛 » vote pour le renard (et, ayant rejoint le couple, tranche en cas de désaccord).
-- Même règle que vote_pet() : on l'applique ici directement, sans session utilisateur.
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/fake-partner-vote.sql
do $$
declare
  fake constant uuid := '00000000-0000-0000-0000-00000000fa4e';
  cid uuid := (select couple_id from public.profiles where id = fake);
begin
  if cid is null then
    raise exception 'Le faux partenaire n''est dans aucun couple';
  end if;
  insert into public.pet_votes (couple_id, user_id, species) values (cid, fake, 'renard')
  on conflict (couple_id, user_id) do update set species = excluded.species, created_at = now();

  -- Les deux ont voté : accord → ce choix ; sinon le vote de celui qui a rejoint (le faux partenaire).
  if (select count(*) from public.pet_votes where couple_id = cid) = 2 then
    update public.pet set species = (
      select v.species from public.pet_votes v join public.profiles p on p.id = v.user_id
      where v.couple_id = cid order by p.joined_at desc nulls last limit 1
    ) where couple_id = cid and species is null;
  end if;
end $$;
select p.species, (select json_agg(json_build_object('user', pr.display_name, 'vote', v.species)) from public.pet_votes v join public.profiles pr on pr.id = v.user_id) votes from public.pet p;
