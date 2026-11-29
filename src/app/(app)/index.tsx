import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { supabase, type Profile } from '@/lib/supabase';
import { colors, fonts, spacing } from '@/theme';

export default function HomeScreen() {
  const { profile, signOut } = useAuth();
  const [partner, setPartner] = useState<Profile | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const coupleId = profile?.couple_id;
  const myId = profile?.id;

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

  const hello = profile?.display_name ? `Coucou ${profile.display_name}` : 'Coucou';

  return (
    <Screen>
      <Title>{hello} 💛</Title>

      {partner ? (
        <Body>Vous êtes reliés avec {partner.display_name ?? 'ta moitié'} ✨</Body>
      ) : (
        <Card>
          <Body>Ta moitié ne vous a pas encore rejoints. Son code :</Body>
          <Text style={styles.code} selectable>
            {inviteCode ?? '······'}
          </Text>
        </Card>
      )}

      <View style={styles.empty}>
        <Text style={styles.emoji}>🌱</Text>
        <Body style={styles.center}>Rien pour l’instant… bientôt vos photos, mots et morceaux ici.</Body>
      </View>

      <Button label="Envoyer quelque chose 💌" onPress={() => router.push('/send')} />

      <Text style={styles.link} onPress={signOut}>
        Se déconnecter
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  code: { fontFamily: fonts.extraBold, fontSize: 32, letterSpacing: 6, color: colors.terracotta },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  emoji: { fontSize: 56 },
  center: { textAlign: 'center' },
  link: { fontFamily: fonts.bold, color: colors.inkSoft, textAlign: 'center' },
});
