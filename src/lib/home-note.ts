import { supabase } from './supabase';

/** « Un petit mot » sur l'accueil de sa moitié (aligné avec la contrainte en base). */
export const HOME_NOTE_MAX_LENGTH = 300;

/** Laisse (ou remplace) son petit mot ; la date est posée par la base. */
export async function setHomeNote(userId: string, text: string) {
  const note = text.trim().slice(0, HOME_NOTE_MAX_LENGTH) || null;
  const { error } = await supabase.from('profiles').update({ home_note: note }).eq('id', userId);
  if (error) throw error;
}
