import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { getPet, subscribeToPet, type PetStatus } from '@/lib/pet';

/** État du compagnon, rechargé au focus et dès que le compagnon ou les votes changent. */
export function usePet(coupleId: string | null | undefined) {
  const [pet, setPet] = useState<PetStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!coupleId) return;
    try {
      setPet(await getPet());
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

  return { pet, loading, reload: load };
}
