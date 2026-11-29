import type { RealtimeChannel } from '@supabase/supabase-js';

import type { Database } from './database.types';
import { supabase } from './supabase';

export type Item = Database['public']['Tables']['items']['Row'];

/** Morceau partagé (iTunes Search API), stocké dans items.music. */
export type MusicInfo = {
  trackName: string;
  artistName: string;
  artworkUrl?: string;
  previewUrl?: string;
  trackViewUrl?: string;
};

export const NOTE_MAX_LENGTH = 2000;
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** Envoie un mot / une citation à sa moitié. Lève une erreur si l'envoi échoue. */
export async function sendNote(params: { coupleId: string; authorId: string; text: string }) {
  const text = params.text.trim();
  if (!text) throw new Error('Le mot est vide.');

  const { error } = await supabase.from('items').insert({
    couple_id: params.coupleId,
    author_id: params.authorId,
    type: 'note',
    text: text.slice(0, NOTE_MAX_LENGTH),
  });
  if (error) throw error;
}

/** Dernier envoi reçu de sa moitié (null s'il n'y en a pas encore). */
export async function fetchLastPartnerItem(coupleId: string, myId: string): Promise<Item | null> {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('couple_id', coupleId)
    .neq('author_id', myId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** URL temporaire (1 h) pour afficher une photo du bucket privé "items". */
export async function getImageUrl(imagePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('items')
    .createSignedUrl(imagePath, SIGNED_URL_TTL_SECONDS);
  if (error) {
    console.warn('URL signée impossible', error.message);
    return null;
  }
  return data.signedUrl;
}

/**
 * Écoute les nouveaux envois du couple (Supabase Realtime, filtré par les RLS).
 * Retourne une fonction de désabonnement.
 */
export function subscribeToNewItems(coupleId: string, onInsert: (item: Item) => void): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`items:${coupleId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'items', filter: `couple_id=eq.${coupleId}` },
      (payload) => onInsert(payload.new as Item),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
