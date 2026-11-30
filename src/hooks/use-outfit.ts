import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { DEFAULT_OUTFIT, fetchOutfit, subscribeToProgress, type Outfit } from '@/lib/progress';

/** Tenue du compagnon et décor de son coin (partagés, en temps réel). */
export function useOutfit(coupleId: string | null | undefined) {
  const [outfit, setOutfit] = useState<Outfit>(DEFAULT_OUTFIT);

  const load = useCallback(async () => {
    if (!coupleId) return;
    try {
      setOutfit(await fetchOutfit(coupleId));
    } catch (e) {
      console.warn('Tenue indisponible', e);
    }
  }, [coupleId]);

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

  return outfit;
}
