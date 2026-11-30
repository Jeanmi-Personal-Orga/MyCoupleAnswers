import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { fetchProgress, subscribeToProgress, type Progress } from '@/lib/progress';

/** Or, défis du jour, succès et boutique du couple : rechargés au focus et en temps réel. */
export function useProgress(coupleId: string | null | undefined, myId: string | null | undefined) {
  const [progress, setProgress] = useState<Progress | null>(null);

  const load = useCallback(async () => {
    if (!coupleId || !myId) return;
    try {
      setProgress(await fetchProgress(coupleId, myId));
    } catch (e) {
      console.warn('Défis indisponibles', e);
    }
  }, [coupleId, myId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (!coupleId) return;
    return subscribeToProgress(coupleId, () => {
      load();
    });
  }, [coupleId, load]);

  return { progress, reload: load };
}
