-- Défis et succès personnels, or commun.
-- Chacun a ses 3 défis du jour (les mêmes pour les deux) et ses propres succès ; chaque récompense
-- récupérée va dans le porte-monnaie du couple. Les compteurs, défis et succès déjà enregistrés
-- (au niveau du couple) repartent de zéro ; l'or et les achats sont conservés.

-- get_daily_challenges() renvoie des lignes de daily_challenges : à recréer après la table.
drop function public.get_daily_challenges();
drop table public.daily_challenges;
drop table public.achievements_claimed;
drop table public.couple_stats;

-- Compteurs à vie par personne (pour les succès).
create table public.couple_stats (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.event_kind not null,
  count integer not null default 0,
  primary key (user_id, kind)
);
create index couple_stats_couple_idx on public.couple_stats (couple_id);

create table public.daily_challenges (
  id bigint generated always as identity primary key,
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  kind public.event_kind not null references public.challenge_defs (kind),
  target integer not null,
  reward integer not null,
  progress integer not null default 0,
  completed_at timestamptz,
  claimed_at timestamptz,
  unique (user_id, day, kind)
);
create index daily_challenges_couple_day_idx on public.daily_challenges (couple_id, day);

create table public.achievements_claimed (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text not null references public.achievement_defs (code),
  claimed_at timestamptz not null default now(),
  primary key (user_id, code)
);
create index achievements_claimed_couple_idx on public.achievements_claimed (couple_id);

-- Lecture par le couple (chacun voit aussi la progression de sa moitié) ; écriture par les fonctions.
alter table public.couple_stats enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.achievements_claimed enable row level security;
create policy "couple_stats: lecture par le couple" on public.couple_stats
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "daily_challenges: lecture par le couple" on public.daily_challenges
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "achievements_claimed: lecture par le couple" on public.achievements_claimed
  for select to authenticated using (couple_id = public.my_couple_id());
grant select on public.couple_stats, public.daily_challenges, public.achievements_claimed to authenticated;
alter publication supabase_realtime add table public.couple_stats, public.daily_challenges, public.achievements_claimed;

-- Textes des défis : à la 2e personne, puisque chacun a les siens.
update public.challenge_defs set title = case kind
  when 'note' then 'Envoie un petit mot'
  when 'photo' then 'Partage une photo'
  when 'music' then 'Partage une musique'
  when 'answer' then 'Réponds à la question du jour'
  when 'answered_both' then 'Répondez tous les deux à la question'
  when 'cuddle' then 'Fais-lui 2 câlins'
  when 'treat' then 'Donne-lui 3 friandises'
  when 'play' then 'Joue avec lui'
  else title end;

-- ---------------------------------------------------------------------------
-- Moteur
-- ---------------------------------------------------------------------------
drop function public.record_event(uuid, public.event_kind, integer);
drop function public.ensure_daily_challenges(uuid);

-- Crée les 3 défis du jour de chaque membre du couple (les mêmes pour les deux, heure de Paris).
create function public.ensure_daily_challenges(cid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  insert into public.daily_challenges (couple_id, user_id, day, kind, target, reward)
  select cid, p.id, today, d.kind, d.target, d.reward
  from public.profiles p
  cross join lateral (
    select * from public.challenge_defs
    order by md5(cid::text || today::text || kind::text)
    limit 3
  ) d
  where p.couple_id = cid
  on conflict do nothing;
end;
$$;

-- Enregistre `n` actions de type `k` faites par `uid`.
create function public.record_event(cid uuid, uid uuid, k public.event_kind, n integer default 1)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if cid is null or uid is null or n <= 0 then
    return;
  end if;
  insert into public.couple_stats (couple_id, user_id, kind, count) values (cid, uid, k, n)
  on conflict (user_id, kind) do update set count = public.couple_stats.count + excluded.count;

  perform public.ensure_daily_challenges(cid);
  update public.daily_challenges
  set progress = least(target, progress + n),
      completed_at = coalesce(completed_at, case when progress + n >= target then now() end)
  where user_id = uid and day = today and kind = k;
end;
$$;

revoke execute on function public.ensure_daily_challenges(uuid) from public, anon, authenticated;
revoke execute on function public.record_event(uuid, uuid, public.event_kind, integer) from public, anon, authenticated;

create or replace function public.on_item_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.record_event(new.couple_id, new.author_id, new.type::text::public.event_kind);
  return new;
end;
$$;

-- Une réponse compte pour son auteur ; « tous les deux » compte pour les deux quand la 2e arrive.
create or replace function public.on_answer_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid;
begin
  perform public.record_event(new.couple_id, new.user_id, 'answer');
  if (select count(distinct a.user_id) from public.answers a
      where a.couple_id = new.couple_id and a.question_id = new.question_id) = 2 then
    for uid in
      select distinct a.user_id from public.answers a
      where a.couple_id = new.couple_id and a.question_id = new.question_id
    loop
      perform public.record_event(new.couple_id, uid, 'answered_both');
    end loop;
  end if;
  return new;
end;
$$;

-- Câlin et friandise : comptent pour celui qui les fait (auth.uid()).
create or replace function public.on_pet_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.last_cuddle_at is distinct from old.last_cuddle_at and new.last_cuddle_at is not null then
    perform public.record_event(new.couple_id, auth.uid(), 'cuddle');
  end if;
  if new.chubby_at is distinct from old.chubby_at then
    perform public.record_event(new.couple_id, auth.uid(), 'treat');
  end if;
  return new;
end;
$$;

create or replace function public.on_mess_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.cleaned_at is null and new.cleaned_at is not null then
    perform public.record_event(new.couple_id, coalesce(new.cleaned_by, auth.uid()), 'clean');
  end if;
  return new;
end;
$$;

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
  perform public.record_event(p.couple_id, auth.uid(), 'play', greatest(0, least(effort, 30))::integer);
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
-- RPC
-- ---------------------------------------------------------------------------
-- Défis du jour des deux membres (les siens d'abord).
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
  order by (user_id <> auth.uid()), id;
end;
$$;
revoke execute on function public.get_daily_challenges() from public, anon;
grant execute on function public.get_daily_challenges() to authenticated;

-- Récupère la récompense d'un de SES défis ; l'or va dans le pot commun.
create or replace function public.claim_challenge(challenge_id bigint)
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
  where id = challenge_id and couple_id = cid and user_id = auth.uid() for update;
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
  perform public.record_event(cid, auth.uid(), 'challenge');
  if not exists (
    select 1 from public.daily_challenges
    where user_id = auth.uid() and day = ch.day and claimed_at is null
  ) then
    perform public.record_event(cid, auth.uid(), 'perfect_day');
  end if;
  return balance;
end;
$$;

-- Récupère la récompense d'un de SES succès ; l'or va dans le pot commun.
create or replace function public.claim_achievement(achievement_code text)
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
  select coalesce((select count from public.couple_stats where user_id = auth.uid() and kind = def.kind), 0)
  into done;
  if done < def.target then
    raise exception 'Ce succès n''est pas encore débloqué' using errcode = 'P0001';
  end if;
  insert into public.achievements_claimed (couple_id, user_id, code) values (cid, auth.uid(), def.code)
  on conflict do nothing;
  if not found then
    raise exception 'Récompense déjà récupérée' using errcode = 'P0001';
  end if;
  return public.add_gold(cid, def.reward);
end;
$$;

create or replace function public.buy_item(item text)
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
  perform public.record_event(cid, auth.uid(), 'purchase');
  perform public.equip_item_for(cid, it);
  return balance;
end;
$$;
