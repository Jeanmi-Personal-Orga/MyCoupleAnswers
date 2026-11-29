-- Question du jour : une question par couple et par jour (heure de Paris), la même pour les deux.
-- Tirée au premier appel de la journée : d'abord les questions proposées par le couple
-- (les plus anciennes), sinon une question de la banque jamais posée à ce couple.

create table public.daily_questions (
  couple_id uuid not null references public.couples (id) on delete cascade,
  day date not null,
  question_id bigint not null references public.questions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (couple_id, day)
);
create index daily_questions_question_idx on public.daily_questions (couple_id, question_id);

alter table public.daily_questions enable row level security;

create policy "daily_questions: lecture par le couple" on public.daily_questions
  for select to authenticated
  using (couple_id = public.my_couple_id());

grant select on public.daily_questions to authenticated;

-- Retourne la question du jour (vide si toutes les questions ont déjà été posées),
-- et si chacun y a déjà répondu, sans révéler le contenu de la réponse de l'autre.
create function public.get_daily_question()
returns table (
  question_id bigint,
  text text,
  category text,
  day date,
  i_answered boolean,
  partner_answered boolean
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  cid uuid := public.my_couple_id();
  today date := (now() at time zone 'Europe/Paris')::date;
  qid bigint;
begin
  if cid is null then
    raise exception 'Tu ne fais partie d''aucun couple' using errcode = 'P0001';
  end if;

  select dq.question_id into qid
  from public.daily_questions dq
  where dq.couple_id = cid and dq.day = today;

  if qid is null then
    -- 1. une question proposée par le couple, pas encore posée
    select q.id into qid
    from public.questions q
    where q.couple_id = cid
      and not exists (select 1 from public.daily_questions d where d.couple_id = cid and d.question_id = q.id)
    order by q.created_at
    limit 1;

    -- 2. sinon une question de la banque, pas encore posée
    if qid is null then
      select q.id into qid
      from public.questions q
      where q.couple_id is null
        and not exists (select 1 from public.daily_questions d where d.couple_id = cid and d.question_id = q.id)
      order by random()
      limit 1;
    end if;

    if qid is null then
      return; -- plus aucune question disponible
    end if;

    -- Si les deux ouvrent l'app en même temps, une seule question est retenue.
    insert into public.daily_questions (couple_id, day, question_id)
    values (cid, today, qid)
    on conflict (couple_id, day) do nothing;

    select dq.question_id into qid
    from public.daily_questions dq
    where dq.couple_id = cid and dq.day = today;
  end if;

  return query
  select
    q.id,
    q.text,
    q.category,
    today,
    exists (select 1 from public.answers a where a.couple_id = cid and a.question_id = q.id and a.user_id = auth.uid()),
    exists (select 1 from public.answers a where a.couple_id = cid and a.question_id = q.id and a.user_id <> auth.uid())
  from public.questions q
  where q.id = qid;
end;
$$;

revoke execute on function public.get_daily_question() from public, anon;
grant execute on function public.get_daily_question() to authenticated;
