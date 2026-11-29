import * as Crypto from 'expo-crypto';

import type { Database } from './database.types';
import { supabase } from './supabase';

export type PetSpecies = Database['public']['Enums']['pet_species'];
export type PetStatus = Database['public']['Functions']['get_pet']['Returns'][number];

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

/** Phrase d'humeur affichée sous le compagnon. */
export function moodText(pet: PetStatus, petName: string): string {
  if (pet.state === 'malade') {
    return `${petName} est malade 🤒 Envoyez-vous chacun quelque chose dans la même heure pour le soigner.`;
  }
  if (pet.state === 'affame') return `${petName} a faim… envoyez-vous un petit quelque chose 🍪`;
  if (pet.gauge >= 80) return `${petName} est aux anges 💛`;
  return `${petName} va bien 🌿`;
}
