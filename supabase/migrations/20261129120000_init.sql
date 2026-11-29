-- MyCoupleAnswers — schéma initial.
-- Principe : chaque ligne appartient à un couple ; les RLS limitent tout lecture/écriture
-- aux deux membres de ce couple. Rejoindre / créer un couple passe par des fonctions
-- SECURITY DEFINER (create_couple, join_couple) : un client ne peut jamais choisir
-- lui-même son couple_id.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.item_type as enum ('photo', 'note', 'music');
create type public.pet_species as enum ('chat', 'renard', 'lapin', 'panda_roux', 'chien', 'axolotl');
create type public.pet_state as enum ('content', 'affame', 'malade');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique check (invite_code ~ '^[A-Z2-9]{6}$'),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  couple_id uuid references public.couples (id) on delete set null,
  joined_at timestamptz,
  expo_push_token text,
  created_at timestamptz not null default now()
);
create index profiles_couple_id_idx on public.profiles (couple_id);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  type public.item_type not null,
  -- Mot / citation, ou légende d'une photo.
  text text check (char_length(text) <= 2000),
  -- Chemin dans le bucket Storage "items" : <couple_id>/<fichier>.
  image_path text,
  -- Morceau (iTunes Search API) : { trackName, artistName, artworkUrl, previewUrl, trackViewUrl }.
  music jsonb,
  created_at timestamptz not null default now(),
  constraint items_content_matches_type check (
    (type = 'photo' and image_path is not null)
    or (type = 'note' and text is not null)
    or (type = 'music' and music is not null)
  )
);
create index items_couple_created_idx on public.items (couple_id, created_at desc);

create table public.pet (
  couple_id uuid primary key references public.couples (id) on delete cascade,
  -- null tant que l'animal n'a pas été choisi à deux.
  species public.pet_species,
  name text check (char_length(name) <= 30),
  gauge numeric(5, 2) not null default 100 check (gauge between 0 and 100),
  state public.pet_state not null default 'content',
  stage smallint not null default 1 check (stage >= 1),
  streak integer not null default 0 check (streak >= 0),
  last_fed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id bigint generated always as identity primary key,
  text text not null check (char_length(text) between 3 and 300),
  category text not null default 'perso',
  -- null = banque commune ; sinon question proposée par ce couple.
  couple_id uuid references public.couples (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id bigint not null references public.questions (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  answer text not null check (char_length(answer) between 1 and 2000),
  created_at timestamptz not null default now(),
  unique (couple_id, question_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Couple de l'utilisateur connecté. SECURITY DEFINER pour éviter la récursion
-- des RLS de profiles quand on l'utilise dans ses propres policies.
create function public.my_couple_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select couple_id from public.profiles where id = auth.uid();
$$;

-- Création automatique du profil à l'inscription (Sign in with Apple).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Code à 6 caractères sans caractères ambigus (pas de 0/O, 1/I/L).
create function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(6);
  code text := '';
begin
  for i in 0..5 loop
    code := code || substr(alphabet, 1 + (get_byte(bytes, i) % length(alphabet)), 1);
  end loop;
  return code;
end;
$$;

-- Crée un couple, y rattache l'utilisateur et crée le compagnon. Retourne le couple.
create function public.create_couple()
returns public.couples
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_couple public.couples;
begin
  if auth.uid() is null then
    raise exception 'Non connecté' using errcode = '28000';
  end if;
  if public.my_couple_id() is not null then
    raise exception 'Tu fais déjà partie d''un couple' using errcode = 'P0001';
  end if;

  loop
    begin
      insert into public.couples (invite_code, created_by)
      values (public.generate_invite_code(), auth.uid())
      returning * into new_couple;
      exit;
    exception when unique_violation then
      -- code déjà pris : on retente
    end;
  end loop;

  update public.profiles set couple_id = new_couple.id, joined_at = now() where id = auth.uid();
  insert into public.pet (couple_id) values (new_couple.id);
  return new_couple;
end;
$$;

-- Rejoint un couple existant avec son code (2 membres maximum). Retourne le couple.
create function public.join_couple(code text)
returns public.couples
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.couples;
  members integer;
begin
  if auth.uid() is null then
    raise exception 'Non connecté' using errcode = '28000';
  end if;
  if public.my_couple_id() is not null then
    raise exception 'Tu fais déjà partie d''un couple' using errcode = 'P0001';
  end if;

  select * into target from public.couples where invite_code = upper(trim(code)) for update;
  if not found then
    raise exception 'Code introuvable' using errcode = 'P0002';
  end if;

  select count(*) into members from public.profiles where couple_id = target.id;
  if members >= 2 then
    raise exception 'Ce couple est déjà complet' using errcode = 'P0001';
  end if;

  update public.profiles set couple_id = target.id, joined_at = now() where id = auth.uid();
  return target;
end;
$$;

revoke execute on function public.create_couple() from public, anon;
revoke execute on function public.join_couple(text) from public, anon;
revoke execute on function public.generate_invite_code() from public, anon, authenticated;
grant execute on function public.create_couple() to authenticated;
grant execute on function public.join_couple(text) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.couples enable row level security;
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.pet enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;

-- couples : lecture de son propre couple uniquement (rejoindre passe par join_couple).
create policy "couples: lecture par les membres" on public.couples
  for select to authenticated
  using (id = public.my_couple_id());

-- profiles : soi-même + sa moitié. Modification de son propre profil, sans toucher à couple_id.
create policy "profiles: lecture soi et sa moitié" on public.profiles
  for select to authenticated
  using (id = auth.uid() or couple_id = public.my_couple_id());

create policy "profiles: modification de soi" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke update on public.profiles from authenticated;
grant update (display_name, expo_push_token) on public.profiles to authenticated;

-- items : le couple lit tout, chacun publie en son nom, chacun supprime les siens.
create policy "items: lecture par le couple" on public.items
  for select to authenticated
  using (couple_id = public.my_couple_id());

create policy "items: envoi en son nom" on public.items
  for insert to authenticated
  with check (author_id = auth.uid() and couple_id = public.my_couple_id());

create policy "items: suppression des siens" on public.items
  for delete to authenticated
  using (author_id = auth.uid() and couple_id = public.my_couple_id());

-- pet : lecture et mise à jour par le couple (la logique de jauge viendra plus tard).
create policy "pet: lecture par le couple" on public.pet
  for select to authenticated
  using (couple_id = public.my_couple_id());

create policy "pet: mise à jour par le couple" on public.pet
  for update to authenticated
  using (couple_id = public.my_couple_id())
  with check (couple_id = public.my_couple_id());

-- questions : banque commune + celles du couple ; on peut en proposer pour son couple.
create policy "questions: lecture banque + couple" on public.questions
  for select to authenticated
  using (couple_id is null or couple_id = public.my_couple_id());

create policy "questions: proposition par le couple" on public.questions
  for insert to authenticated
  with check (couple_id = public.my_couple_id() and created_by = auth.uid());

-- answers : on voit sa réponse ; celle de l'autre seulement après avoir répondu (reveal).
create function public.has_answered(q_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.answers
    where question_id = q_id and user_id = auth.uid() and couple_id = public.my_couple_id()
  );
$$;

create policy "answers: lecture avec reveal" on public.answers
  for select to authenticated
  using (
    couple_id = public.my_couple_id()
    and (user_id = auth.uid() or public.has_answered(question_id))
  );

create policy "answers: réponse en son nom" on public.answers
  for insert to authenticated
  with check (user_id = auth.uid() and couple_id = public.my_couple_id());

create policy "answers: modification de la sienne" on public.answers
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and couple_id = public.my_couple_id());

-- ---------------------------------------------------------------------------
-- Storage : bucket privé "items", fichiers rangés sous <couple_id>/...
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('items', 'items', false, 10485760, array['image/jpeg', 'image/png', 'image/heic', 'image/webp'])
on conflict (id) do nothing;

create policy "storage items: lecture par le couple" on storage.objects
  for select to authenticated
  using (bucket_id = 'items' and (storage.foldername(name))[1] = public.my_couple_id()::text);

create policy "storage items: envoi par le couple" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'items' and (storage.foldername(name))[1] = public.my_couple_id()::text);

create policy "storage items: suppression des siens" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'items'
    and owner_id = auth.uid()::text
    and (storage.foldername(name))[1] = public.my_couple_id()::text
  );

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.items, public.answers, public.pet, public.profiles;
