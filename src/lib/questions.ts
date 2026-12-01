import * as Crypto from 'expo-crypto';

import type { Database } from './database.types';
import { supabase } from './supabase';

export type DailyQuestion =
  Database['public']['Functions']['get_daily_question']['Returns'][number];
export type Answer = Database['public']['Tables']['answers']['Row'];

export const ANSWER_MAX_LENGTH = 2000;
export const QUESTION_MAX_LENGTH = 300;

export const CATEGORY_LABELS: Record<string, string> = {
  souvenirs: 'Souvenirs 📸',
  futur: 'Futur ✨',
  drole: 'Drôle 😄',
  profond: 'Profond 🌙',
  distance: 'Distance 🚆',
  tu_preferes: 'Tu préfères… 🤔',
  perso: 'Votre question 💛',
};

/** Question du jour du couple (null si toutes les questions ont été posées). */
export async function getDailyQuestion(): Promise<DailyQuestion | null> {
  const { data, error } = await supabase.rpc('get_daily_question');
  if (error) throw error;
  return data?.[0] ?? null;
}

/**
 * Réponses visibles à cette question : la sienne, et celle de l'autre seulement
 * si on a déjà répondu (garanti par la RLS de answers).
 */
export async function fetchAnswers(coupleId: string, questionId: number): Promise<Answer[]> {
  const { data, error } = await supabase
    .from('answers')
    .select('*')
    .eq('couple_id', coupleId)
    .eq('question_id', questionId);
  if (error) throw error;
  return data;
}

export async function submitAnswer(params: {
  coupleId: string;
  userId: string;
  questionId: number;
  answer: string;
}) {
  const answer = params.answer.trim();
  if (!answer) throw new Error('La réponse est vide.');
  const { error } = await supabase.from('answers').insert({
    couple_id: params.coupleId,
    user_id: params.userId,
    question_id: params.questionId,
    answer: answer.slice(0, ANSWER_MAX_LENGTH),
  });
  if (error) throw error;
}

/** Propose une question au couple : elle passera avant la banque commune. */
export async function proposeQuestion(params: { coupleId: string; userId: string; text: string }) {
  const text = params.text.trim();
  if (text.length < 3) throw new Error('La question est trop courte.');
  const { error } = await supabase.from('questions').insert({
    couple_id: params.coupleId,
    created_by: params.userId,
    text: text.slice(0, QUESTION_MAX_LENGTH),
    category: 'perso',
  });
  if (error) throw error;
}

/**
 * Prévient à chaque nouvelle réponse dans le couple. Retourne la fonction de désabonnement.
 * Nom de canal unique : plusieurs écrans peuvent écouter sans que l'un coupe l'autre.
 */
export function subscribeToAnswers(coupleId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`answers:${coupleId}:${Crypto.randomUUID()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'answers', filter: `couple_id=eq.${coupleId}` },
      onChange,
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export type QuestionHistoryEntry = {
  day: string;
  questionId: number;
  text: string;
  category: string;
  /** Mes réponses et, si j'ai répondu, celle de ma moitié (RLS). */
  answers: Answer[];
};

/** Toutes les questions du jour passées (la plus récente d'abord), avec vos réponses. */
export async function fetchQuestionHistory(coupleId: string): Promise<QuestionHistoryEntry[]> {
  const { data: days, error } = await supabase
    .from('daily_questions')
    .select('day, question_id, questions(text, category)')
    .eq('couple_id', coupleId)
    .order('day', { ascending: false })
    .limit(200);
  if (error) throw error;
  const ids = (days ?? []).map((d) => d.question_id);
  const { data: answers, error: answersError } = ids.length
    ? await supabase.from('answers').select('*').eq('couple_id', coupleId).in('question_id', ids)
    : { data: [] as Answer[], error: null };
  if (answersError) throw answersError;
  return (days ?? []).map((d) => {
    const q = d.questions as { text: string; category: string } | null;
    return {
      day: d.day,
      questionId: d.question_id,
      text: q?.text ?? '',
      category: q?.category ?? 'perso',
      answers: (answers ?? []).filter((a) => a.question_id === d.question_id),
    };
  });
}
