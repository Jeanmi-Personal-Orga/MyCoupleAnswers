// Edge Function « notify » : prévient sa moitié d'un nouvel envoi ou d'une réponse (Expo Push).
// Appelée par le trigger public.notify_partner() avec { table, id } et l'en-tête x-notify-secret.
// On ne fait pas confiance au contenu reçu : la ligne est relue en base avec la clé secrète.
//
// Déploiement : npx supabase functions deploy notify --no-verify-jwt
// Secret      : npx supabase secrets set NOTIFY_SECRET=<même valeur que notify_secret du Vault>
import { createClient } from 'npm:@supabase/supabase-js@2';

const NOTIFY_SECRET = Deno.env.get('NOTIFY_SECRET');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;

function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  // Nouvelles clés : dictionnaire JSON { nom: clé }.
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
  return keys.default ?? Object.values(keys)[0];
}

const admin = createClient(SUPABASE_URL, serviceKey(), { auth: { persistSession: false } });

type Push = { title: string; body: string; url: string };

function truncate(text: string, max = 120): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

Deno.serve(async (req) => {
  if (!NOTIFY_SECRET || req.headers.get('x-notify-secret') !== NOTIFY_SECRET) {
    return new Response('forbidden', { status: 403 });
  }

  const { table, id } = (await req.json()) as { table?: string; id?: string };
  if ((table !== 'items' && table !== 'answers') || !id) {
    return new Response('bad request', { status: 400 });
  }

  // 1. La ligne, relue en base.
  let coupleId: string;
  let authorId: string;
  let questionId: number | null = null;
  let item: { type: string; text: string | null; music: { trackName?: string; artistName?: string } | null } | null =
    null;

  if (table === 'items') {
    const { data, error } = await admin
      .from('items')
      .select('couple_id, author_id, type, text, music')
      .eq('id', id)
      .single();
    if (error || !data) return new Response('not found', { status: 404 });
    coupleId = data.couple_id;
    authorId = data.author_id;
    item = data;
  } else {
    const { data, error } = await admin
      .from('answers')
      .select('couple_id, user_id, question_id')
      .eq('id', id)
      .single();
    if (error || !data) return new Response('not found', { status: 404 });
    coupleId = data.couple_id;
    authorId = data.user_id;
    questionId = data.question_id;
  }

  // 2. L'auteur et sa moitié (avec son jeton push).
  const { data: members } = await admin
    .from('profiles')
    .select('id, display_name, expo_push_token')
    .eq('couple_id', coupleId);
  const author = members?.find((m) => m.id === authorId);
  const partner = members?.find((m) => m.id !== authorId);
  if (!partner?.expo_push_token) {
    return Response.json({ skipped: 'pas de jeton push pour la moitié' });
  }
  const name = author?.display_name || 'Ta moitié';

  // 3. Le message.
  let push: Push;
  if (item?.type === 'photo') {
    push = { title: `${name} t’a envoyé une photo 📷`, body: item.text ? truncate(item.text) : 'Ouvre vite pour la voir 💛', url: '/chat' };
  } else if (item?.type === 'note') {
    push = { title: `${name} t’a écrit un mot ✍️`, body: truncate(item.text ?? ''), url: '/chat' };
  } else if (item?.type === 'music') {
    const m = item.music ?? {};
    push = { title: `${name} t’a envoyé un morceau 🎵`, body: `${m.trackName ?? ''} — ${m.artistName ?? ''}`, url: '/chat' };
  } else {
    const { count } = await admin
      .from('answers')
      .select('id', { count: 'exact', head: true })
      .eq('couple_id', coupleId)
      .eq('question_id', questionId!)
      .eq('user_id', partner.id);
    push = {
      title: `${name} a répondu à la question du jour 👀`,
      body: count ? 'Découvre sa réponse 💛' : 'Réponds pour découvrir sa réponse 🤫',
      url: '/question',
    };
  }

  // 4. Envoi via Expo Push.
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify([
      { to: partner.expo_push_token, title: push.title, body: push.body, sound: 'default', data: { url: push.url } },
    ]),
  });
  const result = await res.json();
  const ticket = result?.data?.[0];

  // Jeton périmé (app désinstallée…) : on l'oublie.
  if (ticket?.status === 'error' && ticket?.details?.error === 'DeviceNotRegistered') {
    await admin.from('profiles').update({ expo_push_token: null }).eq('id', partner.id);
  }

  return Response.json({ sent: ticket?.status === 'ok', push, ticket });
});
