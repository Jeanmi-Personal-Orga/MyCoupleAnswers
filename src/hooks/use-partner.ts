import { useFocusEffect } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { supabase, type Profile } from '@/lib/supabase';

/**
 * Profil de sa moitié (null tant qu'elle n'a pas rejoint), son nom à afficher (surnom donné, sinon prénom)
 * et code d'invitation du couple.
 */
export function usePartner(coupleId: string | null | undefined, myId: string | undefined) {
  const { profile } = useAuth();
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

  // En direct : son petit mot, son prénom, son cœur… changent dès qu'elle les modifie.
  useEffect(() => {
    if (!coupleId || !myId) return;
    const channel = supabase
      .channel(`partner:${coupleId}:${Crypto.randomUUID()}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `couple_id=eq.${coupleId}` }, (payload) => {
        const row = payload.new as Profile;
        if (row.id !== myId) setPartner(row);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [coupleId, myId]);

  // Le surnom qu'on lui a donné (Réglages) passe avant son prénom.
  const partnerName = profile?.partner_nickname?.trim() || partner?.display_name || 'Ta moitié';
  return { partner, partnerName, inviteCode };
}
