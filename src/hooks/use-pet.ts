import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { fetchMesses, fetchPetExtras, getPet, subscribeToPet, type Mess, type PetStatus } from '@/lib/pet';
import type { PetLook } from '@/lib/pet-look';

/** État du compagnon, traces à nettoyer et ses couleurs, rechargés au focus et en temps réel. */
export function usePet(coupleId: string | null | undefined) {
  const [pet, setPet] = useState<PetStatus | null>(null);
  const [messes, setMesses] = useState<Mess[]>([]);
  const [look, setLook] = useState<PetLook>({});
  const [traits, setTraits] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!coupleId) return;
    try {
      const [status, dirty, extras] = await Promise.all([getPet(), fetchMesses(coupleId), fetchPetExtras(coupleId)]);
      setPet(status);
      setMesses(dirty);
      setLook(extras.look);
      setTraits(extras.traits);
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

  return { pet, messes, look, traits, loading, reload: load };
}
