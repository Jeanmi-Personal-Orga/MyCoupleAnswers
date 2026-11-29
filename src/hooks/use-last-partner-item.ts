import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { fetchLastPartnerItem, subscribeToNewItems, type Item } from '@/lib/items';

/**
 * Dernier envoi de sa moitié : chargé à chaque retour sur l'écran,
 * puis mis à jour en direct quand un nouvel envoi arrive.
 */
export function useLastPartnerItem(coupleId: string | null | undefined, myId: string | undefined) {
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!coupleId || !myId) return;
      let cancelled = false;
      fetchLastPartnerItem(coupleId, myId)
        .then((last) => !cancelled && setItem(last))
        .catch((e) => console.warn('Dernier envoi introuvable', e))
        .finally(() => !cancelled && setLoading(false));
      return () => {
        cancelled = true;
      };
    }, [coupleId, myId]),
  );

  useEffect(() => {
    if (!coupleId || !myId) return;
    return subscribeToNewItems(coupleId, (newItem) => {
      if (newItem.author_id !== myId) setItem(newItem);
    });
  }, [coupleId, myId]);

  return { item, loading };
}
