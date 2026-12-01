import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { rewardsReady, type Progress } from '@/lib/progress';
import { fonts, makeStyles, radius, spacing } from '@/theme';

/** Accueil : défis du jour, or du couple, accès à la boutique. */
export function ChallengesCard({ progress }: { progress: Progress }) {
  const styles = useStyles();
  const done = progress.challenges.filter((c) => c.completed_at).length;
  const ready = rewardsReady(progress);
  const next = progress.challenges.find((c) => !c.completed_at);
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/challenges')}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
        <View style={styles.row}>
          <Text style={styles.title}>🎯 Défis du jour</Text>
          <Text style={styles.count}>
            {done}/{progress.challenges.length}
          </Text>
        </View>
        <Text style={styles.sub} numberOfLines={1}>
          {ready > 0
            ? `🎁 ${ready} récompense${ready > 1 ? 's' : ''} à récupérer !`
            : next
              ? `${next.emoji} ${next.title}`
              : 'Tous réussis aujourd’hui 🌟'}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/shop')}
        style={({ pressed }) => [styles.shop, pressed && styles.pressed]}>
        <Text style={styles.shopEmoji}>🛍️</Text>
        <Text style={styles.gold}>🪙 {progress.gold}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { flexDirection: 'row', gap: spacing.sm },
  main: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.ink },
  count: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.terracotta },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkSoft },
  shop: {
    width: 84,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  shopEmoji: { fontSize: 26 },
  gold: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.ink },
  pressed: { opacity: 0.7 },
}));
