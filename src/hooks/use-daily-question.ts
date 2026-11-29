import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  fetchAnswers,
  getDailyQuestion,
  subscribeToAnswers,
  type Answer,
  type DailyQuestion,
} from '@/lib/questions';

/**
 * Question du jour + réponses visibles. Rechargé à chaque retour sur l'écran
 * et à chaque nouvelle réponse dans le couple (temps réel → reveal en direct).
 */
export function useDailyQuestion(coupleId: string | null | undefined, myId: string | undefined) {
  const [question, setQuestion] = useState<DailyQuestion | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!coupleId) return;
    try {
      const q = await getDailyQuestion();
      setQuestion(q);
      setAnswers(q ? await fetchAnswers(coupleId, q.question_id) : []);
      setFailed(false);
    } catch (e) {
      console.warn('Question du jour indisponible', e);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [coupleId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (!coupleId) return;
    return subscribeToAnswers(coupleId, () => {
      load();
    });
  }, [coupleId, load]);

  const myAnswer = answers.find((a) => a.user_id === myId) ?? null;
  const partnerAnswer = answers.find((a) => a.user_id !== myId) ?? null;

  return { question, myAnswer, partnerAnswer, loading, failed, reload: load };
}
