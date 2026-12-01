-- « Un petit mot » : un mot que chacun laisse sur l'accueil de sa moitié (indépendant de la conversation).
-- Un seul à la fois par personne ; le nouveau remplace l'ancien.
alter table public.profiles
  add column home_note text check (char_length(home_note) <= 300),
  add column home_note_at timestamptz;

grant update (home_note) on public.profiles to authenticated;

-- La date est posée par la base (pas par l'app).
create function public.stamp_home_note()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.home_note is distinct from old.home_note then
    new.home_note_at := case when new.home_note is null then null else now() end;
  end if;
  return new;
end;
$$;
create trigger profiles_stamp_home_note before update on public.profiles
  for each row execute function public.stamp_home_note();

-- Historique « Nos questions » : une fois la journée passée, on voit la réponse de l'autre même sans avoir
-- répondu. La question du jour reste cachée tant qu'on n'y a pas répondu (la surprise du reveal).
create function public.is_past_daily_question(q_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.daily_questions d
    where d.couple_id = public.my_couple_id()
      and d.question_id = q_id
      and d.day < (now() at time zone 'Europe/Paris')::date
  );
$$;

drop policy "answers: lecture avec reveal" on public.answers;
create policy "answers: lecture avec reveal" on public.answers
  for select to authenticated
  using (
    couple_id = public.my_couple_id()
    and (user_id = auth.uid() or public.has_answered(question_id) or public.is_past_daily_question(question_id))
  );
