-- Défis du jour, succès, or et boutique du compagnon.
-- Tout est au niveau du couple : un seul porte-monnaie, des défis communs (les actions des deux comptent),
-- des achats partagés. L'or ne bouge que par des fonctions SECURITY DEFINER (réclamer, acheter) :
-- un client ne peut jamais écrire directement dans ces tables.

-- ---------------------------------------------------------------------------
-- Types et catalogues (lisibles par tous les connectés)
-- ---------------------------------------------------------------------------
create type public.event_kind as enum (
  'note', 'photo', 'music',          -- envois
  'answer', 'answered_both',         -- question du jour
  'cuddle', 'treat', 'play', 'clean',-- compagnon
  'challenge', 'perfect_day', 'purchase'
);

create table public.challenge_defs (
  kind public.event_kind primary key,
  title text not null,
  emoji text not null,
  target integer not null check (target > 0),
  reward integer not null check (reward > 0)
);

insert into public.challenge_defs (kind, title, emoji, target, reward) values
  ('note', 'Envoyez-vous un petit mot', '✉️', 1, 15),
  ('photo', 'Partagez une photo', '📸', 1, 20),
  ('music', 'Partagez une musique', '🎵', 1, 20),
  ('answer', 'Répondez à la question du jour', '💬', 1, 15),
  ('answered_both', 'Répondez tous les deux à la question', '💞', 1, 30),
  ('cuddle', 'Faites-lui 2 câlins', '🤗', 2, 10),
  ('treat', 'Donnez-lui 3 friandises', '🍪', 3, 10),
  ('play', 'Jouez avec lui', '🎾', 15, 10);

create table public.achievement_defs (
  code text primary key,
  kind public.event_kind not null,
  target integer not null check (target > 0),
  reward integer not null check (reward > 0),
  emoji text not null,
  title text not null,
  description text not null,
  sort smallint not null default 0
);

insert into public.achievement_defs (code, kind, target, reward, emoji, title, description, sort) values
  ('first_note', 'note', 1, 20, '✉️', 'Premier petit mot', 'Envoyer un premier mot.', 10),
  ('notes_25', 'note', 25, 80, '🪶', 'Plume bavarde', 'Envoyer 25 mots.', 11),
  ('notes_100', 'note', 100, 250, '📜', 'Roman d’amour', 'Envoyer 100 mots.', 12),
  ('first_photo', 'photo', 1, 20, '📸', 'Premier cliché', 'Partager une première photo.', 20),
  ('photos_25', 'photo', 25, 100, '🖼️', 'Album souvenir', 'Partager 25 photos.', 21),
  ('first_music', 'music', 1, 20, '🎵', 'Première chanson', 'Partager une première musique.', 30),
  ('music_25', 'music', 25, 100, '🎧', 'Playlist à deux', 'Partager 25 musiques.', 31),
  ('answers_both_7', 'answered_both', 7, 80, '💬', 'On se dit tout', 'Répondre tous les deux à 7 questions.', 40),
  ('answers_both_30', 'answered_both', 30, 200, '💞', 'Âmes sœurs', 'Répondre tous les deux à 30 questions.', 41),
  ('cuddles_10', 'cuddle', 10, 40, '🤗', 'Câlineurs', 'Faire 10 câlins au compagnon.', 50),
  ('cuddles_100', 'cuddle', 100, 200, '🫶', 'Pros du câlin', 'Faire 100 câlins au compagnon.', 51),
  ('treats_20', 'treat', 20, 50, '🍪', 'Gourmandises', 'Donner 20 friandises.', 60),
  ('clean_1', 'clean', 1, 20, '🧹', 'Petit coup de balai', 'Nettoyer un premier accident.', 70),
  ('clean_20', 'clean', 20, 100, '✨', 'Maison nickel', 'Nettoyer 20 accidents.', 71),
  ('play_200', 'play', 200, 80, '🎾', 'Compagnons de jeu', 'Beaucoup jouer avec lui.', 80),
  ('challenges_10', 'challenge', 10, 80, '🎯', 'Défis relevés', 'Réussir 10 défis du jour.', 90),
  ('challenges_50', 'challenge', 50, 250, '🏅', 'Champions des défis', 'Réussir 50 défis du jour.', 91),
  ('perfect_1', 'perfect_day', 1, 40, '🌟', 'Journée parfaite', 'Réussir les 3 défis d’une journée.', 92),
  ('perfect_7', 'perfect_day', 7, 150, '🌈', 'Sept journées parfaites', 'Réussir 7 journées parfaites.', 93),
  ('purchase_1', 'purchase', 1, 20, '🛍️', 'Premier achat', 'Acheter un premier article.', 100),
  ('purchase_10', 'purchase', 10, 150, '👗', 'Garde-robe', 'Acheter 10 articles.', 101);

-- Emplacements : tete, cou, yeux (sur l'animal), panier, lieu (un seul à la fois), deco (plusieurs).
create table public.shop_items (
  id text primary key,
  slot text not null check (slot in ('tete', 'cou', 'yeux', 'panier', 'lieu', 'deco')),
  name text not null,
  emoji text not null,
  -- 0 = offert (équipement de départ)
  price integer not null check (price >= 0),
  sort smallint not null default 0
);

insert into public.shop_items (id, slot, name, emoji, price, sort) values
  ('fleur', 'tete', 'Petite fleur', '🌸', 30, 1),
  ('noeud', 'tete', 'Nœud', '🎀', 40, 2),
  ('beret', 'tete', 'Béret', '🎨', 60, 3),
  ('chapeau_paille', 'tete', 'Chapeau de paille', '👒', 70, 4),
  ('bonnet_noel', 'tete', 'Bonnet de Noël', '🎅', 80, 5),
  ('couronne', 'tete', 'Couronne', '👑', 200, 6),
  ('foulard', 'cou', 'Foulard', '🧣', 40, 1),
  ('clochette', 'cou', 'Collier à clochette', '🔔', 50, 2),
  ('papillon', 'cou', 'Nœud papillon', '🤵', 60, 3),
  ('echarpe', 'cou', 'Écharpe d’hiver', '🧶', 70, 4),
  ('lunettes_rondes', 'yeux', 'Lunettes rondes', '👓', 60, 1),
  ('lunettes_soleil', 'yeux', 'Lunettes de soleil', '🕶️', 90, 2),
  ('lunettes_coeur', 'yeux', 'Lunettes cœur', '😍', 120, 3),
  ('coussin', 'panier', 'Coussin sauge', '🛏️', 0, 0),
  ('osier', 'panier', 'Panier en osier', '🧺', 80, 1),
  ('nuage', 'panier', 'Lit nuage', '☁️', 120, 2),
  ('royal', 'panier', 'Lit royal', '🏰', 250, 3),
  ('salon', 'lieu', 'Salon douillet', '🏠', 0, 0),
  ('jardin', 'lieu', 'Jardin', '🌳', 100, 1),
  ('plage', 'lieu', 'Plage', '🏖️', 150, 2),
  ('nuit', 'lieu', 'Nuit étoilée', '🌙', 150, 3),
  ('noel', 'lieu', 'Noël sous la neige', '❄️', 200, 4),
  ('balle', 'deco', 'Balle', '🎾', 30, 1),
  ('plante', 'deco', 'Plante', '🪴', 50, 2),
  ('lampe', 'deco', 'Lampe', '💡', 60, 3),
  ('bocal', 'deco', 'Bocal à poisson', '🐟', 100, 4),
  ('sapin', 'deco', 'Sapin de Noël', '🎄', 150, 5);

-- ---------------------------------------------------------------------------
-- Données du couple
-- ---------------------------------------------------------------------------
create table public.wallets (
  couple_id uuid primary key references public.couples (id) on delete cascade,
  gold integer not null default 0 check (gold >= 0),
  updated_at timestamptz not null default now()
);

-- Compteurs à vie (pour les succès).
create table public.couple_stats (
  couple_id uuid not null references public.couples (id) on delete cascade,
  kind public.event_kind not null,
  count integer not null default 0,
  primary key (couple_id, kind)
);

create table public.daily_challenges (
  id bigint generated always as identity primary key,
  couple_id uuid not null references public.couples (id) on delete cascade,
  day date not null,
  kind public.event_kind not null references public.challenge_defs (kind),
  target integer not null,
  reward integer not null,
  progress integer not null default 0,
  completed_at timestamptz,
  claimed_at timestamptz,
  unique (couple_id, day, kind)
);

create table public.achievements_claimed (
  couple_id uuid not null references public.couples (id) on delete cascade,
  code text not null references public.achievement_defs (code),
  claimed_at timestamptz not null default now(),
  claimed_by uuid references public.profiles (id) on delete set null,
  primary key (couple_id, code)
);

create table public.owned_items (
  couple_id uuid not null references public.couples (id) on delete cascade,
  item_id text not null references public.shop_items (id),
  bought_at timestamptz not null default now(),
  bought_by uuid references public.profiles (id) on delete set null,
  primary key (couple_id, item_id)
);

create table public.equipped (
  couple_id uuid not null references public.couples (id) on delete cascade,
  item_id text not null references public.shop_items (id),
  slot text not null,
  primary key (couple_id, item_id)
);

-- ---------------------------------------------------------------------------
-- RLS + droits : lecture seule pour le couple, catalogues pour tous les connectés
-- ---------------------------------------------------------------------------
alter table public.challenge_defs enable row level security;
alter table public.achievement_defs enable row level security;
alter table public.shop_items enable row level security;
alter table public.wallets enable row level security;
alter table public.couple_stats enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.achievements_claimed enable row level security;
alter table public.owned_items enable row level security;
alter table public.equipped enable row level security;

create policy "challenge_defs: lecture" on public.challenge_defs for select to authenticated using (true);
create policy "achievement_defs: lecture" on public.achievement_defs for select to authenticated using (true);
create policy "shop_items: lecture" on public.shop_items for select to authenticated using (true);
create policy "wallets: lecture par le couple" on public.wallets
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "couple_stats: lecture par le couple" on public.couple_stats
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "daily_challenges: lecture par le couple" on public.daily_challenges
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "achievements_claimed: lecture par le couple" on public.achievements_claimed
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "owned_items: lecture par le couple" on public.owned_items
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "equipped: lecture par le couple" on public.equipped
  for select to authenticated using (couple_id = public.my_couple_id());

grant select on public.challenge_defs, public.achievement_defs, public.shop_items to authenticated;
grant select on public.wallets, public.couple_stats, public.daily_challenges, public.achievements_claimed,
  public.owned_items, public.equipped to authenticated;

alter publication supabase_realtime add table public.wallets, public.couple_stats, public.daily_challenges,
  public.achievements_claimed, public.owned_items, public.equipped;

-- ---------------------------------------------------------------------------
-- Moteur : événements → compteurs + progression des défis du jour
-- ---------------------------------------------------------------------------

-- Crée les 3 défis du jour du couple (tirage stable pour la journée, heure de Paris).
create function public.ensure_daily_challenges(cid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if exists (select 1 from public.daily_challenges where couple_id = cid and day = today) then
    return;
  end if;
  insert into public.daily_challenges (couple_id, day, kind, target, reward)
  select cid, today, d.kind, d.target, d.reward
  from public.challenge_defs d
  order by md5(cid::text || today::text || d.kind::text)
  limit 3
  on conflict do nothing;
end;
$$;

-- Enregistre `n` actions de type `k` pour le couple `cid`.
create function public.record_event(cid uuid, k public.event_kind, n integer default 1)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if cid is null or n <= 0 then
    return;
  end if;
  insert into public.couple_stats (couple_id, kind, count) values (cid, k, n)
  on conflict (couple_id, kind) do update set count = public.couple_stats.count + excluded.count;

  perform public.ensure_daily_challenges(cid);
  update public.daily_challenges
  set progress = least(target, progress + n),
      completed_at = coalesce(completed_at, case when progress + n >= target then now() end)
  where couple_id = cid and day = today and kind = k;
end;
$$;

revoke execute on function public.ensure_daily_challenges(uuid) from public, anon, authenticated;
revoke execute on function public.record_event(uuid, public.event_kind, integer) from public, anon, authenticated;

-- Envois : mot, photo, musique.
create function public.on_item_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.record_event(new.couple_id, new.type::text::public.event_kind);
  return new;
end;
$$;
create trigger items_record_event after insert on public.items
  for each row execute function public.on_item_event();

-- Réponses : une réponse, et « tous les deux » quand la 2e arrive.
create function public.on_answer_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.record_event(new.couple_id, 'answer');
  if (select count(distinct a.user_id) from public.answers a
      where a.couple_id = new.couple_id and a.question_id = new.question_id) = 2 then
    perform public.record_event(new.couple_id, 'answered_both');
  end if;
  return new;
end;
$$;
create trigger answers_record_event after insert on public.answers
  for each row execute function public.on_answer_event();

-- Compagnon : câlin (last_cuddle_at) et friandise acceptée (chubby_at).
create function public.on_pet_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.last_cuddle_at is distinct from old.last_cuddle_at and new.last_cuddle_at is not null then
    perform public.record_event(new.couple_id, 'cuddle');
  end if;
  if new.chubby_at is distinct from old.chubby_at then
    perform public.record_event(new.couple_id, 'treat');
  end if;
  return new;
end;
$$;
create trigger pet_record_event after update on public.pet
  for each row execute function public.on_pet_event();

-- Nettoyage d'un accident.
create function public.on_mess_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.cleaned_at is null and new.cleaned_at is not null then
    perform public.record_event(new.couple_id, 'clean');
  end if;
  return new;
end;
$$;
create trigger pet_messes_record_event after update on public.pet_messes
  for each row execute function public.on_mess_event();

-- Jeu : l'effort envoyé par l'app compte aussi pour les défis (même endormi, il a joué).
create or replace function public.pet_play(effort numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.pet;
begin
  select * into p from public.pet where couple_id = public.my_couple_id() for update;
  if not found then
    return;
  end if;
  perform public.record_event(p.couple_id, 'play', greatest(0, least(effort, 30))::integer);
  if p.nap_until is not null and p.nap_until > now() then
    return;
  end if;
  update public.pet
  set tiredness = least(100, public.pet_tiredness_now(p) + greatest(0, least(effort, 30))),
      tired_at = now(),
      nap_until = null
  where couple_id = p.couple_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC de l'app
-- ---------------------------------------------------------------------------

-- Défis du jour (les crée au besoin).
create function public.get_daily_challenges()
returns setof public.daily_challenges
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  perform public.ensure_daily_challenges(cid);
  return query
  select * from public.daily_challenges
  where couple_id = cid and day = (now() at time zone 'Europe/Paris')::date
  order by id;
end;
$$;

-- Ajoute de l'or au porte-monnaie du couple ; renvoie le nouveau solde.
create function public.add_gold(cid uuid, amount integer)
returns integer
language sql
security definer
set search_path = ''
as $$
  insert into public.wallets (couple_id, gold) values (cid, greatest(0, amount))
  on conflict (couple_id) do update set gold = public.wallets.gold + amount, updated_at = now()
  returning gold;
$$;
revoke execute on function public.add_gold(uuid, integer) from public, anon, authenticated;

-- Récupère la récompense d'un défi réussi. Renvoie le nouveau solde.
create function public.claim_challenge(challenge_id bigint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  ch public.daily_challenges;
  balance integer;
begin
  select * into ch from public.daily_challenges
  where id = challenge_id and couple_id = cid for update;
  if not found then
    raise exception 'Défi introuvable' using errcode = 'P0002';
  end if;
  if ch.completed_at is null then
    raise exception 'Ce défi n''est pas encore réussi' using errcode = 'P0001';
  end if;
  if ch.claimed_at is not null then
    raise exception 'Récompense déjà récupérée' using errcode = 'P0001';
  end if;

  update public.daily_challenges set claimed_at = now() where id = ch.id;
  balance := public.add_gold(cid, ch.reward);
  perform public.record_event(cid, 'challenge');
  if not exists (
    select 1 from public.daily_challenges
    where couple_id = cid and day = ch.day and claimed_at is null
  ) then
    perform public.record_event(cid, 'perfect_day');
  end if;
  return balance;
end;
$$;

-- Récupère la récompense d'un succès débloqué. Renvoie le nouveau solde.
create function public.claim_achievement(achievement_code text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  def public.achievement_defs;
  done integer;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  select * into def from public.achievement_defs where code = achievement_code;
  if not found then
    raise exception 'Succès introuvable' using errcode = 'P0002';
  end if;
  select coalesce((select count from public.couple_stats where couple_id = cid and kind = def.kind), 0) into done;
  if done < def.target then
    raise exception 'Ce succès n''est pas encore débloqué' using errcode = 'P0001';
  end if;
  insert into public.achievements_claimed (couple_id, code, claimed_by) values (cid, def.code, auth.uid())
  on conflict do nothing;
  if not found then
    raise exception 'Récompense déjà récupérée' using errcode = 'P0001';
  end if;
  return public.add_gold(cid, def.reward);
end;
$$;

-- Achète un article (et l'équipe). Renvoie le nouveau solde.
create function public.buy_item(item text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  it public.shop_items;
  balance integer;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  select * into it from public.shop_items where id = item;
  if not found then
    raise exception 'Article introuvable' using errcode = 'P0002';
  end if;
  if it.price = 0 or exists (select 1 from public.owned_items where couple_id = cid and item_id = it.id) then
    raise exception 'Vous l''avez déjà' using errcode = 'P0001';
  end if;

  insert into public.wallets (couple_id) values (cid) on conflict do nothing;
  update public.wallets set gold = gold - it.price, updated_at = now()
  where couple_id = cid and gold >= it.price
  returning gold into balance;
  if balance is null then
    raise exception 'Pas assez d''or' using errcode = 'P0001';
  end if;

  insert into public.owned_items (couple_id, item_id, bought_by) values (cid, it.id, auth.uid());
  perform public.record_event(cid, 'purchase');
  perform public.equip_item_for(cid, it);
  return balance;
end;
$$;

-- Met un article (un seul par emplacement, sauf la déco).
create function public.equip_item_for(cid uuid, it public.shop_items)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if it.slot <> 'deco' then
    delete from public.equipped where couple_id = cid and slot = it.slot;
  end if;
  insert into public.equipped (couple_id, item_id, slot) values (cid, it.id, it.slot) on conflict do nothing;
end;
$$;
revoke execute on function public.equip_item_for(uuid, public.shop_items) from public, anon, authenticated;

-- Met ou enlève un article possédé (les articles offerts sont toujours possédés).
create function public.toggle_item(item text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  it public.shop_items;
begin
  select * into it from public.shop_items where id = item;
  if not found or cid is null then
    raise exception 'Article introuvable' using errcode = 'P0002';
  end if;
  if it.price > 0 and not exists (select 1 from public.owned_items where couple_id = cid and item_id = it.id) then
    raise exception 'Achetez-le d''abord' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.equipped where couple_id = cid and item_id = it.id) then
    delete from public.equipped where couple_id = cid and item_id = it.id;
    return false;
  end if;
  perform public.equip_item_for(cid, it);
  return true;
end;
$$;

revoke execute on function public.get_daily_challenges() from public, anon;
revoke execute on function public.claim_challenge(bigint) from public, anon;
revoke execute on function public.claim_achievement(text) from public, anon;
revoke execute on function public.buy_item(text) from public, anon;
revoke execute on function public.toggle_item(text) from public, anon;
grant execute on function public.get_daily_challenges() to authenticated;
grant execute on function public.claim_challenge(bigint) to authenticated;
grant execute on function public.claim_achievement(text) to authenticated;
grant execute on function public.buy_item(text) to authenticated;
grant execute on function public.toggle_item(text) to authenticated;
