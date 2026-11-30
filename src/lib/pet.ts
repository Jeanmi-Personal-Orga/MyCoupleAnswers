import * as Crypto from 'expo-crypto';

import type { Database } from './database.types';
import { supabase } from './supabase';

export type PetSpecies = Database['public']['Enums']['pet_species'];
export type PetStatus = Database['public']['Functions']['get_pet']['Returns'][number];
export type TreatKind = Database['public']['Enums']['treat_kind'];

/** Les 6 compagnons possibles (emojis en attendant des illustrations, cf. #11). */
export const SPECIES: { id: PetSpecies; emoji: string; label: string }[] = [
  { id: 'chat', emoji: '🐱', label: 'Chat' },
  { id: 'renard', emoji: '🦊', label: 'Renard' },
  { id: 'lapin', emoji: '🐰', label: 'Lapin' },
  { id: 'panda_roux', emoji: '🐼', label: 'Panda roux' },
  { id: 'chien', emoji: '🐶', label: 'Chien' },
  { id: 'axolotl', emoji: '🦎', label: 'Axolotl' },
];

export function speciesInfo(id: PetSpecies | null | undefined) {
  return SPECIES.find((s) => s.id === id) ?? null;
}

/** Points gagnés par interaction (doit rester aligné avec feed_pet() en SQL). */
export const FEED_RULES = [
  { emoji: '📷', label: 'Une photo', points: 15 },
  { emoji: '✍️', label: 'Un mot', points: 10 },
  { emoji: '🎵', label: 'Un morceau', points: 10 },
  { emoji: '💬', label: 'Une réponse à la question du jour', points: 20 },
  { emoji: '⭐', label: 'Vous deux le même jour (bonus + série)', points: 10 },
];

export async function getPet(): Promise<PetStatus | null> {
  const { data, error } = await supabase.rpc('get_pet');
  if (error) throw error;
  return data?.[0] ?? null;
}

/** Vote pour l'animal. Retourne l'espèce retenue si les deux ont voté, sinon null. */
export async function votePet(choice: PetSpecies): Promise<PetSpecies | null> {
  const { data, error } = await supabase.rpc('vote_pet', { choice });
  if (error) throw error;
  return data ?? null;
}

export async function renamePet(name: string) {
  const { error } = await supabase.rpc('rename_pet', { new_name: name });
  if (error) throw error;
}

/** Prévient quand le compagnon ou les votes changent. Retourne la fonction de désabonnement. */
export function subscribeToPet(coupleId: string, onChange: () => void): () => void {
  const filter = `couple_id=eq.${coupleId}`;
  const channel = supabase
    .channel(`pet:${coupleId}:${Crypto.randomUUID()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pet', filter }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pet_votes', filter }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------------------------------------------------------------------------
// Paliers d'humeur (jauge) et de rondeur (friandises) — affichés dans la fiche et l'écran ⓘ.
// ---------------------------------------------------------------------------

export type MoodTier = {
  id: 'anges' | 'content' | 'creux' | 'affame' | 'malade';
  min: number;
  emoji: string;
  label: string;
  behavior: string;
};

/** Du plus haut au plus bas. « malade » : jauge à 0 (ou pas encore soigné). */
export const MOOD_TIERS: MoodTier[] = [
  { id: 'anges', min: 80, emoji: '🥰', label: 'Aux anges', behavior: 'Il sautille de joie tout seul et remue la queue à toute vitesse.' },
  { id: 'content', min: 50, emoji: '😊', label: 'Content', behavior: 'Il respire tranquillement et remue la queue.' },
  { id: 'creux', min: 30, emoji: '🙂', label: 'Un petit creux', behavior: 'Il est plus calme et regarde un peu vers le sol.' },
  { id: 'affame', min: 0.1, emoji: '🥺', label: 'Affamé', behavior: 'Tête basse, il bouge lentement : envoyez-vous quelque chose !' },
  {
    id: 'malade',
    min: 0,
    emoji: '🤒',
    label: 'Malade',
    behavior: 'Yeux mi-clos, il ne bouge presque plus. Il guérit quand vous vous envoyez chacun quelque chose dans la même heure.',
  },
];

export function moodTier(pet: Pick<PetStatus, 'gauge' | 'state'>): MoodTier {
  if (pet.state === 'malade') return MOOD_TIERS[4];
  return MOOD_TIERS.find((t) => t.id !== 'malade' && pet.gauge >= t.min) ?? MOOD_TIERS[3];
}

export type ChubbyTier = { min: number; label: string; text: string };

export const CHUBBY_TIERS: ChubbyTier[] = [
  { min: 85, label: 'Trop gourmand !', text: 'Il est tout rond… au-delà de 95, il refuse les friandises le temps de digérer.' },
  { min: 60, label: 'Tout rond', text: 'Un ventre bien rebondi. Il adore ça, mais doucement sur les sucreries !' },
  { min: 25, label: 'Bien nourri', text: 'Joliment dodu, il a l’air bien.' },
  { min: 0, label: 'Svelte', text: 'Tout fin. Les friandises le font grossir, puis il s’affine tout seul en 2 jours environ.' },
];

export function chubbyTier(chubby: number): ChubbyTier {
  return CHUBBY_TIERS.find((t) => chubby >= t.min) ?? CHUBBY_TIERS[3];
}

/** Effet de chaque friandise sur la rondeur (aligné avec give_treat() en SQL). */
export const TREAT_RULES = [
  { emoji: '🍪 🧁', label: 'Sucreries', points: 6 },
  { emoji: '🍓', label: 'Fruits', points: 2 },
  { emoji: '⭐', label: 'Sa friandise préférée', points: 3 },
];

/** Donne une friandise (fait grossir, n'affecte pas l'humeur). */
export async function giveTreat(kind: TreatKind): Promise<{ chubby: number; refused: boolean }> {
  const { data, error } = await supabase.rpc('give_treat', { kind });
  if (error) throw error;
  return data?.[0] ?? { chubby: 0, refused: false };
}

/** Phrase d'humeur affichée sous le compagnon. */
export function moodText(pet: PetStatus, petName: string): string {
  const tier = moodTier(pet);
  switch (tier.id) {
    case 'malade':
      return `${petName} est malade 🤒 Envoyez-vous chacun quelque chose dans la même heure pour le soigner.`;
    case 'affame':
      return `${petName} a faim… envoyez-vous un petit quelque chose 🍪`;
    case 'creux':
      return `${petName} a un petit creux 🙂`;
    case 'anges':
      return `${petName} est aux anges 🥰`;
    default:
      return `${petName} va bien 😊`;
  }
}
