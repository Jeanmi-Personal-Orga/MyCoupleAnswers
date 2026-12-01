import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ChallengesCard } from '@/components/challenges-card';
import { DailyQuestionCard } from '@/components/daily-question-card';
import { GoldBadge } from '@/components/gold-badge';
import { PetCard } from '@/components/pet-card';
import { Screen } from '@/components/ui';
import { useDailyQuestion } from '@/hooks/use-daily-question';
import { useLastPartnerItem } from '@/hooks/use-last-partner-item';
import { usePartner } from '@/hooks/use-partner';
import { usePet } from '@/hooks/use-pet';
import { useProgress } from '@/hooks/use-progress';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/time';
import { syncWidgetWithItem } from '@/lib/widget-sync';
import { fonts, makeStyles, radius, spacing } from '@/theme';

/** Nombre de jours depuis que vous êtes reliés (arrivée du 2e dans le couple). */
function daysTogether(a: string | null | undefined, b: string | null | undefined, now: Date): number | null {
  if (!a || !b) return null;
  const since = Math.max(new Date(a).getTime(), new Date(b).getTime());
  return Math.max(0, Math.floor((now.getTime() - since) / 86_400_000));
}

export default function HomeScreen() {
  const styles = useStyles();
  const { profile } = useAuth();
  const coupleId = profile?.couple_id;
  const myId = profile?.id;
  const { partner, partnerName, inviteCode } = usePartner(coupleId, myId);
  const { item: lastItem, loading } = useLastPartnerItem(coupleId, myId);
  const { question } = useDailyQuestion(coupleId, myId);
  const { pet, messes, changeRequestedBy } = usePet(coupleId);
  const { progress } = useProgress(partner ? coupleId : null, myId);

  // Le widget suit le dernier envoi reçu (à l'ouverture de l'app et en temps réel).
  useEffect(() => {
    if (!loading && partner) syncWidgetWithItem(lastItem, partnerName);
  }, [lastItem, loading, partner, partnerName]);

  const myHeart = profile?.heart ?? '💛';
  const days = daysTogether(profile?.joined_at, partner?.joined_at, new Date());

  return (
    <Screen edges={['top', 'left', 'right']} style={styles.screen}>
      {/* barre du haut : réglages à gauche, or du couple à droite */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Réglages"
          hitSlop={8}
          onPress={() => router.push('/settings')}
          style={({ pressed }) => [styles.settings, pressed && styles.pressed]}>
          <Text style={styles.settingsIcon}>⚙️</Text>
        </Pressable>
        {progress && pet?.species ? <GoldBadge gold={progress.gold} onPress={() => router.push('/shop')} /> : null}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* en-tête : bonjour + vous deux */}
        <View style={styles.hero}>
          <Text style={styles.hello}>
            Coucou {profile?.display_name ?? ''} {myHeart}
          </Text>
          {partner ? (
            <>
              <Text style={styles.couple}>
                Toi {myHeart} & {partnerName} {partner.heart}
              </Text>
              <Text style={styles.heroSub}>
                {days === null || days === 0
                  ? 'Reliés depuis aujourd’hui ✨'
                  : `Reliés depuis ${days} jour${days > 1 ? 's' : ''} ✨`}
                {lastItem ? ` · dernier signe ${timeAgo(lastItem.created_at)}` : ''}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.heroSub}>Ta moitié ne vous a pas encore rejoints. Donne-lui ce code :</Text>
              <Text style={styles.code} selectable>
                {inviteCode ?? '······'}
              </Text>
            </>
          )}
        </View>

        {/* ta moitié veut changer d'animal : il faut ton accord */}
        {changeRequestedBy && changeRequestedBy !== myId ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} style={styles.banner}>
            <Text style={styles.bannerText}>💬 {partnerName} aimerait changer d’animal · réponds dans les Réglages ›</Text>
          </Pressable>
        ) : null}

        {/* envoyer en un geste */}
        {partner ? (
          <View style={styles.actions}>
            <QuickAction emoji="✍️" label="Un petit mot" onPress={() => router.push('/note')} />
          </View>
        ) : null}
        {partner && profile?.home_note ? (
          <Text style={styles.myNote} numberOfLines={2}>
            Ton mot pour {partnerName} : « {profile.home_note} »
          </Text>
        ) : null}

        {/* son petit mot (rien à voir avec la conversation) */}
        {partner ? (
          <View style={styles.noteCard}>
            <Text style={styles.noteFrom}>
              💌 De {partnerName}
              {partner.home_note_at ? <Text style={styles.noteWhen}> · {timeAgo(partner.home_note_at)}</Text> : null}
            </Text>
            <Text style={[styles.noteText, !partner.home_note && styles.noteEmpty]}>
              {partner.home_note ?? `Pas encore de petit mot de ${partnerName}…`}
            </Text>
          </View>
        ) : null}

        {question || (progress && pet?.species) ? <Text style={styles.section}>Aujourd’hui</Text> : null}
        {question ? <DailyQuestionCard question={question} partnerName={partnerName} /> : null}
        {partner ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/questions-history')}>
            <Text style={styles.history}>📚 Toutes nos questions ›</Text>
          </Pressable>
        ) : null}
        {progress && partner && pet?.species ? <ChallengesCard progress={progress} /> : null}

        {pet && partner ? (
          <>
            <Text style={styles.section}>Votre compagnon</Text>
            <PetCard pet={pet} messes={messes} />
          </>
        ) : null}

        {!lastItem && !loading && partner ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyText}>Rien reçu pour l’instant… écris-lui le premier mot !</Text>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function QuickAction({ emoji, label, onPress }: { emoji: string; label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
      <Text style={styles.actionEmoji}>{emoji}</Text>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { paddingTop: spacing.sm, gap: spacing.sm },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  settings: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: { fontSize: 22 },
  pressed: { opacity: 0.7 },
  scroll: { gap: spacing.md, paddingBottom: spacing.lg },
  hero: {
    backgroundColor: colors.terracotta,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  hello: { fontFamily: fonts.extraBold, fontSize: 30, color: colors.onAccent },
  couple: { fontFamily: fonts.bold, fontSize: 18, color: colors.onAccent },
  heroSub: { fontFamily: fonts.regular, fontSize: 15, color: colors.onAccent, opacity: 0.9 },
  code: { fontFamily: fonts.extraBold, fontSize: 34, letterSpacing: 6, color: colors.onAccent, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.card,
  },
  actionEmoji: { fontSize: 24 },
  actionLabel: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  banner: { backgroundColor: colors.sageLight, borderRadius: radius.md, padding: spacing.md },
  bannerText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  noteCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
    borderLeftWidth: 4,
    borderLeftColor: colors.terracotta,
  },
  noteFrom: { fontFamily: fonts.bold, fontSize: 14, color: colors.terracotta },
  noteWhen: { fontFamily: fonts.regular, color: colors.inkSoft },
  noteText: { fontFamily: fonts.regular, fontSize: 19, lineHeight: 26, color: colors.ink },
  noteEmpty: { fontSize: 15, color: colors.inkSoft, fontStyle: 'italic' },
  myNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  history: { fontFamily: fonts.bold, fontSize: 14, color: colors.terracotta, textAlign: 'right' },
  section: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.ink, marginTop: spacing.xs },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  emptyEmoji: { fontSize: 48 },
  emptyText: { fontFamily: fonts.regular, fontSize: 16, color: colors.inkSoft, textAlign: 'center' },
}));
