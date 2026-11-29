-- Compagnon : choix à deux (#8) et vie du compagnon (#9). Voir « Mécanique du compagnon » du brief.
-- Toute la logique est en base (triggers + fonctions SECURITY DEFINER) : l'app ne modifie
-- plus jamais la table pet directement.

-- ---------------------------------------------------------------------------
-- Choix de l'animal (#8)
-- ---------------------------------------------------------------------------
create table public.pet_votes (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  species public.pet_species not null,
  created_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

alter table public.pet_votes enable row level security;

create policy "pet_votes: lecture par le couple" on public.pet_votes
  for select to authenticated
  using (couple_id = public.my_couple_id());

grant select on public.pet_votes to authenticated;

-- Jour du dernier bonus « les deux » (pour la série).
alter table public.pet add column last_both_day date;

-- Plus de mise à jour directe du compagnon par l'app.
drop policy "pet: mise à jour par le couple" on public.pet;
revoke update on public.pet from authenticated;

-- Vote pour l'animal. Quand les deux ont voté : même choix → c'est lui ; sinon c'est
-- celle ou celui qui a rejoint le couple (joined_at le plus récent) qui tranche.
-- Retourne l'espèce retenue, ou null si on attend encore un vote.
create function public.vote_pet(choice public.pet_species)
returns public.pet_species
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  current_species public.pet_species;
  votes integer;
  agreed public.pet_species;
  joiner_choice public.pet_species;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;

  select species into current_species from public.pet where couple_id = cid for update;
  if current_species is not null then
    raise exception 'Votre compagnon est déjà choisi' using errcode = 'P0001';
  end if;

  insert into public.pet_votes (couple_id, user_id, species)
  values (cid, auth.uid(), choice)
  on conflict (couple_id, user_id) do update set species = excluded.species, created_at = now();

  select count(*), (case when count(distinct species) = 1 then min(species::text) end)::public.pet_species
  into votes, agreed
  from public.pet_votes where couple_id = cid;

  if votes < 2 then
    return null;
  end if;

  if agreed is null then
    select v.species into joiner_choice
    from public.pet_votes v
    join public.profiles p on p.id = v.user_id
    where v.couple_id = cid
    order by p.joined_at desc nulls last
    limit 1;
    agreed := joiner_choice;
  end if;

  -- (updated_at sert au calcul de la baisse de la jauge : on n'y touche pas ici)
  update public.pet set species = agreed where couple_id = cid;
  return agreed;
end;
$$;

-- Donner un nom au compagnon (facultatif).
create function public.rename_pet(new_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.my_couple_id();
  cleaned text := nullif(trim(new_name), '');
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;
  if char_length(cleaned) > 30 then
    raise exception 'Nom trop long (30 caractères max)' using errcode = 'P0001';
  end if;
  update public.pet set name = cleaned where couple_id = cid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Vie du compagnon (#9)
-- Jauge 0–100, −1,5 pt/h. Photo +15, mot +10, musique +10, réponse +20.
-- Les deux ont interagi dans la journée : +10 et une étoile de série.
-- À 0 : malade ; guérit quand chacun envoie quelque chose dans la même heure (repart à 40).
-- ---------------------------------------------------------------------------
create function public.feed_pet(cid uuid, uid uuid, points integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.pet;
  today date := (now() at time zone 'Europe/Paris')::date;
  g numeric;
  sick boolean;
  partner_active boolean;
  members_today integer;
begin
  select * into p from public.pet where couple_id = cid for update;
  if not found then
    return;
  end if;

  -- Jauge actuelle, baisse comprise depuis la dernière mise à jour.
  g := greatest(0, p.gauge - 1.5 * extract(epoch from (now() - p.updated_at)) / 3600);
  sick := p.state = 'malade' or g = 0;

  if sick then
    -- Guérison : l'autre a envoyé ou répondu dans la dernière heure.
    select exists (
      select 1 from public.items
      where couple_id = cid and author_id <> uid and created_at > now() - interval '1 hour'
      union all
      select 1 from public.answers
      where couple_id = cid and user_id <> uid and created_at > now() - interval '1 hour'
    ) into partner_active;

    if partner_active then
      sick := false;
      g := 40;
    else
      g := 0;
    end if;
  end if;

  if not sick then
    g := least(100, g + points);
  end if;

  -- Bonus « les deux » : une fois par jour, quand chacun a interagi aujourd'hui.
  if p.last_both_day is distinct from today then
    select count(distinct who) into members_today
    from (
      select author_id as who from public.items
      where couple_id = cid and (created_at at time zone 'Europe/Paris')::date = today
      union
      select user_id from public.answers
      where couple_id = cid and (created_at at time zone 'Europe/Paris')::date = today
    ) s;

    if members_today >= 2 then
      p.streak := case when p.last_both_day = today - 1 then p.streak + 1 else 1 end;
      p.last_both_day := today;
      if not sick then
        g := least(100, g + 10);
      end if;
    end if;
  end if;

  update public.pet
  set gauge = round(g, 2),
      state = case when sick then 'malade' when g < 30 then 'affame' else 'content' end::public.pet_state,
      streak = p.streak,
      last_both_day = p.last_both_day,
      last_fed_at = now(),
      updated_at = now()
  where couple_id = cid;
end;
$$;

revoke execute on function public.feed_pet(uuid, uuid, integer) from public, anon, authenticated;

create function public.feed_pet_on_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.feed_pet(
    new.couple_id,
    new.author_id,
    case new.type when 'photo' then 15 else 10 end
  );
  return new;
end;
$$;

create function public.feed_pet_on_answer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.feed_pet(new.couple_id, new.user_id, 20);
  return new;
end;
$$;

create trigger feed_pet_after_item
  after insert on public.items
  for each row execute function public.feed_pet_on_item();

create trigger feed_pet_after_answer
  after insert on public.answers
  for each row execute function public.feed_pet_on_answer();

-- État actuel du compagnon (jauge recalculée à l'instant) + votes.
create function public.get_pet()
returns table (
  species public.pet_species,
  name text,
  gauge numeric,
  state public.pet_state,
  stage smallint,
  streak integer,
  both_today boolean,
  my_vote public.pet_species,
  partner_vote public.pet_species,
  i_break_ties boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  cid uuid := public.my_couple_id();
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;

  return query
  with live as (
    select p.*, greatest(0, p.gauge - 1.5 * extract(epoch from (now() - p.updated_at)) / 3600) as g
    from public.pet p
    where p.couple_id = cid
  )
  select
    live.species,
    live.name,
    round(live.g, 1),
    case
      when live.state = 'malade' or live.g = 0 then 'malade'
      when live.g < 30 then 'affame'
      else 'content'
    end::public.pet_state,
    live.stage,
    case when live.last_both_day >= today - 1 then live.streak else 0 end,
    coalesce(live.last_both_day = today, false),
    (select v.species from public.pet_votes v where v.couple_id = cid and v.user_id = auth.uid()),
    (select v.species from public.pet_votes v where v.couple_id = cid and v.user_id <> auth.uid()),
    coalesce((
      select pr.id = auth.uid()
      from public.profiles pr
      where pr.couple_id = cid
      order by pr.joined_at desc nulls last
      limit 1
    ), false)
  from live;
end;
$$;

revoke execute on function public.vote_pet(public.pet_species) from public, anon;
revoke execute on function public.rename_pet(text) from public, anon;
revoke execute on function public.get_pet() from public, anon;
grant execute on function public.vote_pet(public.pet_species) to authenticated;
grant execute on function public.rename_pet(text) to authenticated;
grant execute on function public.get_pet() to authenticated;

alter publication supabase_realtime add table public.pet_votes;
