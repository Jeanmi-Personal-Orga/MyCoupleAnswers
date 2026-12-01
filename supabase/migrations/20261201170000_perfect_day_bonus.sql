-- Journée parfaite : qui récupère ses 3 défis du jour gagne un bonus de 50 pièces (dans le pot commun).
-- Garder PERFECT_DAY_BONUS (src/lib/progress.ts) aligné.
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
    balance := public.add_gold(cid, 50);
  end if;
  return balance;
end;
$$;
