-- Notifications push (#7) : à chaque envoi ou réponse, on appelle l'Edge Function « notify »
-- qui prévient l'autre via Expo Push.
-- L'URL de la fonction et le secret partagé vivent dans le Vault (jamais dans le repo) :
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1/notify', 'notify_url');
--   select vault.create_secret('<secret>', 'notify_secret');
-- Sans ces secrets (ex. base locale), le trigger ne fait rien.

create extension if not exists pg_net with schema extensions;

create function public.notify_partner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  fn_url text;
  fn_secret text;
begin
  select decrypted_secret into fn_url from vault.decrypted_secrets where name = 'notify_url';
  select decrypted_secret into fn_secret from vault.decrypted_secrets where name = 'notify_secret';
  if fn_url is null or fn_secret is null then
    return new;
  end if;

  -- Appel asynchrone : n'empêche jamais l'envoi ou la réponse d'être enregistré.
  perform net.http_post(
    url := fn_url,
    body := jsonb_build_object('table', tg_table_name, 'id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', fn_secret),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;

revoke execute on function public.notify_partner() from public, anon, authenticated;

create trigger notify_partner_after_item
  after insert on public.items
  for each row execute function public.notify_partner();

create trigger notify_partner_after_answer
  after insert on public.answers
  for each row execute function public.notify_partner();
