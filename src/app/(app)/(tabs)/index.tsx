import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChallengesCard } from '@/components/challenges-card';
import { DailyQuestionCard } from '@/components/daily-question-card';
import { ItemCard } from '@/components/item-card';
import { PetCard } from '@/components/pet-card';
import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { useDailyQuestion } from '@/hooks/use-daily-question';
import { useLastPartnerItem } from '@/hooks/use-last-partner-item';
import { usePartner } from '@/hooks/use-partner';
import { usePet } from '@/hooks/use-pet';
import { useProgress } from '@/hooks/use-progress';
import { useAuth } from '@/lib/auth';
import { syncWidgetWithItem } from '@/lib/widget-sync';
import { colors, fonts, spacing } from '@/theme';

export default function HomeScreen() {
  const { profile, signOut } = useAuth();
  const coupleId = profile?.couple_id;
  const myId = profile?.id;
  const { partner, partnerName, inviteCode } = usePartner(coupleId, myId);
  const { item: lastItem, loading } = useLastPartnerItem(coupleId, myId);
  const { question } = useDailyQuestion(coupleId, myId);
  const { pet, messes } = usePet(coupleId);
  const { progress } = useProgress(partner ? coupleId : null, myId);

  // Le widget suit le dernier envoi reçu (à l'ouverture de l'app et en temps réel).
  useEffect(() => {
    if (!loading && partner) syncWidgetWithItem(lastItem, partnerName);
  }, [lastItem, loading, partner, partnerName]);

  const hello = profile?.display_name ? `Coucou ${profile.display_name}` : 'Coucou';

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Title>{hello} 💛</Title>

        {partner ? (
          <Body>Vous êtes reliés avec {partnerName} ✨</Body>
        ) : (
          <Card>
            <Body>Ta moitié ne vous a pas encore rejoints. Son code :</Body>
            <Text style={styles.code} selectable>
              {inviteCode ?? '······'}
            </Text>
          </Card>
        )}

        {pet && partner ? <PetCard pet={pet} messes={messes} /> : null}

        {progress && partner && pet?.species ? <ChallengesCard progress={progress} /> : null}

        {question ? <DailyQuestionCard question={question} partnerName={partnerName} /> : null}

        {lastItem ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/chat')}>
            <ItemCard item={lastItem} authorName={partnerName} />
          </Pressable>
        ) : loading ? null : (
          <View style={styles.empty}>
            <Text style={styles.emoji}>🌱</Text>
            <Body style={styles.center}>
              Rien reçu pour l’instant… bientôt ses photos, mots et morceaux ici.
            </Body>
          </View>
        )}
      </ScrollView>

      <Button label={partner ? `💬 Conversation avec ${partnerName}` : '💬 Conversation'} onPress={() => router.push('/chat')} />
      <Text style={styles.link} onPress={signOut}>
        Se déconnecter
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: spacing.md, flexGrow: 1 },
  code: { fontFamily: fonts.extraBold, fontSize: 32, letterSpacing: 6, color: colors.terracotta },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  emoji: { fontSize: 56 },
  center: { textAlign: 'center' },
  link: { fontFamily: fonts.bold, color: colors.inkSoft, textAlign: 'center' },
});
