import { supabase } from './supabase';

export const NOTE_MAX_LENGTH = 2000;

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
