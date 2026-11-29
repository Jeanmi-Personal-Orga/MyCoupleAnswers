import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { supabase, type Profile } from '@/lib/supabase';

/** Profil de sa moitié (null tant qu'elle n'a pas rejoint) et code d'invitation du couple. */
export function usePartner(coupleId: string | null | undefined, myId: string | undefined) {
  const [partner, setPartner] = useState<Profile | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);

  // Recharge à chaque retour sur l'écran (ex. quand la moitié vient de rejoindre).
  useFocusEffect(
    useCallback(() => {
      if (!coupleId || !myId) return;
      supabase
        .from('profiles')
        .select('*')
        .eq('couple_id', coupleId)
        .neq('id', myId)
        .maybeSingle()
        .then(({ data }) => setPartner(data));
      supabase
        .from('couples')
        .select('invite_code')
        .eq('id', coupleId)
        .single()
        .then(({ data }) => setInviteCode(data?.invite_code ?? null));
    }, [coupleId, myId]),
  );

  return { partner, partnerName: partner?.display_name ?? 'Ta moitié', inviteCode };
}
