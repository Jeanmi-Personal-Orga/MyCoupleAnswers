import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { GoldBadge } from '@/components/gold-badge';
import { Card, Screen } from '@/components/ui';
import { usePartner } from '@/hooks/use-partner';
import { useProgress } from '@/hooks/use-progress';
import { useAuth } from '@/lib/auth';
import { claimAchievement, claimChallenge, friendlyProgressError, PERFECT_DAY_BONUS } from '@/lib/progress';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

/** Barre de progression arrondie. */
function ProgressBar({ value, max }: { value: number; max: number }) {
  const styles = useStyles();
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  return (
    <View style={styles.bar}>
      <View style={[styles.barFill, { width: `${ratio * 100}%` }]} />
    </View>
  );
}

export default function ChallengesScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { progress, reload } = useProgress(profile?.couple_id, profile?.id);
  const { partnerName } = usePartner(profile?.couple_id, profile?.id);
  const [busy, setBusy] = useState<string | null>(null);

  async function claim(key: string, run: () => Promise<number>, celebrate?: string) {
    setBusy(key);
    try {
      await run();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await reload();
      if (celebrate) Alert.alert(celebrate);
    } catch (e) {
      Alert.alert('Oups', friendlyProgressError(e));
      reload();
    } finally {
      setBusy(null);
    }
  }

  if (!progress) {
    return (
      <Screen edges={['left', 'right']} style={styles.centered}>
        <ActivityIndicator color={colors.terracotta} />
      </Screen>
    );
  }

  const done = progress.challenges.filter((c) => c.completed_at).length;
  // Succès : à récupérer d'abord, puis en cours, puis obtenus.
  const achievements = [...progress.achievements].sort((a, b) => {
    const rank = (x: typeof a) => (x.claimed ? 2 : x.count >= x.target ? 0 : 1);
    return rank(a) - rank(b) || a.sort - b.sort;
  });

  return (
    <Screen edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={styles.title}>Tes défis du jour</Text>
            <Text style={styles.hint}>
              {done}/{progress.challenges.length} réussis · l’or va dans votre pot commun
            </Text>
          </View>
          <GoldBadge gold={progress.gold} onPress={() => router.push('/shop')} />
        </View>

        {progress.challenges.map((c) => {
          const ready = !!c.completed_at && !c.claimed_at;
          return (
            <Card key={c.id} style={c.claimed_at ? styles.dim : undefined}>
              <View style={styles.row}>
                <Text style={styles.emoji}>{c.emoji}</Text>
                <View style={styles.flex}>
                  <Text style={styles.label}>{c.title}</Text>
                  <ProgressBar value={c.progress} max={c.target} />
                  <Text style={styles.hint}>
                    {Math.min(c.progress, c.target)}/{c.target} · 🪙 {c.reward}
                  </Text>
                </View>
                {c.claimed_at ? (
                  <Text style={styles.check}>✓</Text>
                ) : ready ? (
                  <ClaimButton
                    label={`+${c.reward} 🪙`}
                    loading={busy === `c${c.id}`}
                    onPress={() =>
                      claim(
                        `c${c.id}`,
                        () => claimChallenge(c.id),
                        // dernier des 3 : bonus de la journée parfaite
                        progress.challenges.every((o) => o.id === c.id || o.claimed_at)
                          ? `🌟 Journée parfaite ! +${c.reward} 🪙 et +${PERFECT_DAY_BONUS} 🪙 de bonus`
                          : undefined,
                      )
                    }
                  />
                ) : null}
              </View>
            </Card>
          );
        })}
        {progress.partnerChallenges.length > 0 ? (
          <Card>
            <View style={styles.row}>
              <Text style={styles.label}>{partnerName}</Text>
              <Text style={styles.partnerDone}>
                {progress.partnerChallenges.filter((c) => c.completed_at).length}/{progress.partnerChallenges.length}{' '}
                réussis
              </Text>
            </View>
            <Text style={styles.hint}>
              {progress.partnerChallenges
                .map((c) => {
                  const mine = progress.challenges.find((m) => m.kind === c.kind);
                  return `${mine?.emoji ?? '🎯'} ${c.completed_at ? '✓' : `${c.progress}/${c.target}`}`;
                })
                .join('   ')}
            </Text>
          </Card>
        ) : null}
        <Text style={styles.small}>
          Chacun ses défis, les mêmes pour vous deux. Réussis tes 3 pour une « journée parfaite » 🌟 : +
          {PERFECT_DAY_BONUS} 🪙 de bonus · nouveaux défis à minuit.
        </Text>

        <Text style={[styles.title, styles.section]}>Tes succès</Text>
        {achievements.map((a) => {
          const unlocked = a.count >= a.target;
          return (
            <Card key={a.code} style={a.claimed ? styles.dim : undefined}>
              <View style={styles.row}>
                <Text style={[styles.emoji, !unlocked && styles.locked]}>{a.emoji}</Text>
                <View style={styles.flex}>
                  <Text style={styles.label}>{a.title}</Text>
                  <Text style={styles.hint}>{a.description}</Text>
                  {!a.claimed && !unlocked ? (
                    <>
                      <ProgressBar value={a.count} max={a.target} />
                      <Text style={styles.hint}>
                        {a.count}/{a.target} · 🪙 {a.reward}
                      </Text>
                    </>
                  ) : null}
                </View>
                {a.claimed ? (
                  <Text style={styles.check}>✓</Text>
                ) : unlocked ? (
                  <ClaimButton
                    label={`+${a.reward} 🪙`}
                    loading={busy === a.code}
                    onPress={() => claim(a.code, () => claimAchievement(a.code))}
                  />
                ) : null}
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

function ClaimButton({ label, loading, onPress }: { label: string; loading: boolean; onPress: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [styles.claim, pressed && styles.pressed]}>
      {loading ? <ActivityIndicator color={colors.onAccent} /> : <Text style={styles.claimText}>{label}</Text>}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  centered: { justifyContent: 'center' },
  scroll: { gap: spacing.md, paddingBottom: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { fontFamily: fonts.extraBold, fontSize: 24, color: colors.ink },
  section: { marginTop: spacing.md },
  flex: { flex: 1, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  emoji: { fontSize: 30 },
  locked: { opacity: 0.35 },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkSoft },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  partnerDone: { fontFamily: fonts.bold, fontSize: 15, color: colors.terracotta },
  check: { fontFamily: fonts.extraBold, fontSize: 22, color: colors.sage },
  dim: { opacity: 0.6 },
  bar: { height: 8, borderRadius: radius.pill, backgroundColor: colors.creamDark, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.sage },
  claim: {
    minWidth: 76,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
  },
  claimText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.onAccent },
  pressed: { opacity: 0.7 },
}));
