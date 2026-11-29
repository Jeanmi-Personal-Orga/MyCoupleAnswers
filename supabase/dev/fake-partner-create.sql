-- DEV UNIQUEMENT : crée un faux partenaire « Test 💛 » et le rattache au seul couple incomplet.
-- Lancer : npx supabase db query --remote --yes -f supabase/dev/fake-partner-create.sql
-- À supprimer avant le cadeau : supabase/dev/fake-partner-delete.sql
do $$
declare
  fake constant uuid := '00000000-0000-0000-0000-00000000fa4e';
  target uuid;
begin
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
  values ('00000000-0000-0000-0000-000000000000', fake, 'authenticated', 'authenticated',
          'faux-partenaire@example.invalid', '{"full_name":"Test 💛"}',
          '{"provider":"email","providers":["email"]}', now(), now())
  on conflict (id) do nothing;

  if (select couple_id from public.profiles where id = fake) is not null then
    raise notice 'Le faux partenaire est déjà dans un couple';
    return;
  end if;

  select c.id into target
  from public.couples c
  where (select count(*) from public.profiles p where p.couple_id = c.id) = 1
  order by c.created_at
  limit 1;

  if target is null then
    raise exception 'Aucun couple avec une seule personne';
  end if;

  update public.profiles set couple_id = target, joined_at = now(), display_name = 'Test 💛'
  where id = fake and couple_id is null;
end $$;

select id, display_name, couple_id from public.profiles order by created_at;
