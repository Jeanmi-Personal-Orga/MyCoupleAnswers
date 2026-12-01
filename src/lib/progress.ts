import * as Crypto from 'expo-crypto';

import type { Database } from './database.types';
import { supabase } from './supabase';

type Tables = Database['public']['Tables'];
export type EventKind = Database['public']['Enums']['event_kind'];
export type DailyChallenge = Tables['daily_challenges']['Row'];
export type ChallengeDef = Tables['challenge_defs']['Row'];
export type AchievementDef = Tables['achievement_defs']['Row'];
export type ShopItem = Tables['shop_items']['Row'];
export type Slot = 'tete' | 'cou' | 'yeux' | 'panier' | 'lieu' | 'deco';

/** Ce que porte le compagnon et comment est son coin (partagé par le couple). */
export type Outfit = {
  tete: string | null;
  cou: string | null;
  yeux: string | null;
  panier: string;
  lieu: string;
  deco: string[];
};

/** Bonus quand on récupère ses 3 défis du jour (aligné avec claim_challenge() en SQL). */
export const PERFECT_DAY_BONUS = 50;

export const DEFAULT_OUTFIT: Outfit = { tete: null, cou: null, yeux: null, panier: 'coussin', lieu: 'salon', deco: [] };

export const SLOTS: { id: Slot; label: string; emoji: string }[] = [
  { id: 'tete', label: 'Tête', emoji: '🎀' },
  { id: 'cou', label: 'Cou', emoji: '🧣' },
  { id: 'yeux', label: 'Lunettes', emoji: '👓' },
  { id: 'panier', label: 'Panier', emoji: '🧺' },
  { id: 'lieu', label: 'Lieu', emoji: '🏡' },
  { id: 'deco', label: 'Déco', emoji: '🪴' },
];

/** Tout ce qu'il faut pour les écrans Défis, Succès et Boutique. */
export type Progress = {
  /** Or du pot commun. */
  gold: number;
  /** Mes défis du jour. */
  challenges: (DailyChallenge & { title: string; emoji: string })[];
  /** Défis du jour de ma moitié (mêmes défis, sa progression). */
  partnerChallenges: DailyChallenge[];
  /** Mes succès (chacun a les siens, l'or va dans le pot commun). */
  achievements: (AchievementDef & { count: number; claimed: boolean })[];
  shop: (ShopItem & { owned: boolean; equipped: boolean })[];
  outfit: Outfit;
};

export function outfitFrom(equipped: { item_id: string; slot: string }[]): Outfit {
  const outfit: Outfit = { ...DEFAULT_OUTFIT, deco: [] };
  for (const e of equipped) {
    if (e.slot === 'deco') outfit.deco.push(e.item_id);
    else if (e.slot === 'tete' || e.slot === 'cou' || e.slot === 'yeux') outfit[e.slot] = e.item_id;
    else if (e.slot === 'panier' || e.slot === 'lieu') outfit[e.slot] = e.item_id;
  }
  return outfit;
}

/** Seulement la tenue (écran du compagnon, accueil). */
export async function fetchOutfit(coupleId: string): Promise<Outfit> {
  const { data, error } = await supabase.from('equipped').select('item_id, slot').eq('couple_id', coupleId);
  if (error) throw error;
  return outfitFrom(data ?? []);
}

export async function fetchProgress(coupleId: string, myId: string): Promise<Progress> {
  const [challenges, defs, achievements, stats, claimed, shop, owned, equipped, wallet] = await Promise.all([
    supabase.rpc('get_daily_challenges'),
    supabase.from('challenge_defs').select('*'),
    supabase.from('achievement_defs').select('*').order('sort'),
    supabase.from('couple_stats').select('kind, count').eq('user_id', myId),
    supabase.from('achievements_claimed').select('code').eq('user_id', myId),
    supabase.from('shop_items').select('*').order('sort'),
    supabase.from('owned_items').select('item_id').eq('couple_id', coupleId),
    supabase.from('equipped').select('item_id, slot').eq('couple_id', coupleId),
    supabase.from('wallets').select('gold').eq('couple_id', coupleId).maybeSingle(),
  ]);
  for (const r of [challenges, defs, achievements, stats, claimed, shop, owned, equipped, wallet]) {
    if (r.error) throw r.error;
  }
  const counts = new Map((stats.data ?? []).map((s) => [s.kind, s.count]));
  const claimedCodes = new Set((claimed.data ?? []).map((c) => c.code));
  const ownedIds = new Set((owned.data ?? []).map((o) => o.item_id));
  const equippedIds = new Set((equipped.data ?? []).map((e) => e.item_id));
  const outfit = outfitFrom(equipped.data ?? []);
  return {
    gold: wallet.data?.gold ?? 0,
    challenges: (challenges.data ?? [])
      .filter((c) => c.user_id === myId)
      .map((c) => {
        const def = defs.data?.find((d) => d.kind === c.kind);
        return { ...c, title: def?.title ?? c.kind, emoji: def?.emoji ?? '🎯' };
      }),
    partnerChallenges: (challenges.data ?? []).filter((c) => c.user_id !== myId),
    achievements: (achievements.data ?? []).map((a) => ({
      ...a,
      count: counts.get(a.kind) ?? 0,
      claimed: claimedCodes.has(a.code),
    })),
    shop: (shop.data ?? []).map((item) => ({
      ...item,
      owned: item.price === 0 || ownedIds.has(item.id),
      // les articles offerts sont « mis » tant qu'on n'a rien d'autre dans l'emplacement
      equipped: equippedIds.has(item.id) || (item.price === 0 && outfit[item.slot as 'panier' | 'lieu'] === item.id),
    })),
    outfit,
  };
}

/** Récompenses prêtes à récupérer (badge sur l'accueil). */
export function rewardsReady(p: Progress): number {
  return (
    p.challenges.filter((c) => c.completed_at && !c.claimed_at).length +
    p.achievements.filter((a) => !a.claimed && a.count >= a.target).length
  );
}

/** Renvoie le nouveau solde. */
export async function claimChallenge(id: number): Promise<number> {
  const { data, error } = await supabase.rpc('claim_challenge', { challenge_id: id });
  if (error) throw error;
  return data;
}

export async function claimAchievement(code: string): Promise<number> {
  const { data, error } = await supabase.rpc('claim_achievement', { achievement_code: code });
  if (error) throw error;
  return data;
}

export async function buyItem(id: string): Promise<number> {
  const { data, error } = await supabase.rpc('buy_item', { item: id });
  if (error) throw error;
  return data;
}

/** Met ou enlève un article. Renvoie true s'il est maintenant porté. */
export async function toggleItem(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('toggle_item', { item: id });
  if (error) throw error;
  return data;
}

/** Message lisible pour les erreurs levées par la base (« Pas assez d'or »…). */
export function friendlyProgressError(e: unknown): string {
  const message = (e as { message?: string })?.message ?? '';
  return message && !message.includes('fetch') ? message.replace(/'/g, '’') : 'Réessaie dans un instant.';
}

/** Prévient quand l'or, les défis, les succès ou la tenue changent (y compris côté moitié). */
export function subscribeToProgress(coupleId: string, onChange: () => void): () => void {
  const filter = `couple_id=eq.${coupleId}`;
  let channel = supabase.channel(`progress:${coupleId}:${Crypto.randomUUID()}`);
  for (const table of [
    'wallets',
    'couple_stats',
    'daily_challenges',
    'achievements_claimed',
    'owned_items',
    'equipped',
  ] as const) {
    channel = channel.on('postgres_changes', { event: '*', schema: 'public', table, filter }, onChange);
  }
  channel.subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
