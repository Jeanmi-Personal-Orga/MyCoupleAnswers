import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { fetchMesses, getPet, subscribeToPet, type Mess, type PetStatus } from '@/lib/pet';

/** État du compagnon et traces à nettoyer, rechargés au focus et en temps réel. */
export function usePet(coupleId: string | null | undefined) {
  const [pet, setPet] = useState<PetStatus | null>(null);
  const [messes, setMesses] = useState<Mess[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!coupleId) return;
    try {
      const [status, dirty] = await Promise.all([getPet(), fetchMesses(coupleId)]);
      setPet(status);
      setMesses(dirty);
    } catch (e) {
      console.warn('Compagnon indisponible', e);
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
    return subscribeToPet(coupleId, () => {
      load();
    });
  }, [coupleId, load]);

  return { pet, messes, loading, reload: load };
}
