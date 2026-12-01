import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';

import { usePartner } from '@/hooks/use-partner';
import { useAuth } from '@/lib/auth';
import { CATEGORY_LABELS, fetchQuestionHistory, type QuestionHistoryEntry } from '@/lib/questions';
import { dayLabel } from '@/lib/time';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

/** La question du jour reste secrète tant qu'on n'y a pas répondu ; les jours passés, tout est visible. */
function isToday(day: string) {
  return day === new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
}

/** Historique des questions du jour, avec vos deux réponses. */
export default function QuestionsHistoryScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { partnerName } = usePartner(profile?.couple_id, profile?.id);
  const [entries, setEntries] = useState<QuestionHistoryEntry[] | null>(null);

  useEffect(() => {
    if (!profile?.couple_id) return;
    fetchQuestionHistory(profile.couple_id)
      .then(setEntries)
      .catch((e) => {
        console.warn('Historique indisponible', e);
        setEntries([]);
      });
  }, [profile?.couple_id]);

  if (!entries) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator color={colors.terracotta} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.list}
      data={entries}
      keyExtractor={(e) => e.day}
      ListEmptyComponent={<Text style={styles.empty}>Vos questions s’afficheront ici, jour après jour 💬</Text>}
      renderItem={({ item }) => {
        const mine = item.answers.find((a) => a.user_id === profile?.id);
        const theirs = item.answers.find((a) => a.user_id !== profile?.id);
        return (
          <View style={styles.card}>
            <Text style={styles.meta}>
              {dayLabel(item.day)} · {CATEGORY_LABELS[item.category] ?? item.category}
            </Text>
            <Text style={styles.question}>{item.text}</Text>
            <View style={styles.answer}>
              <Text style={styles.who}>Toi</Text>
              <Text style={[styles.text, !mine && styles.missing]}>{mine?.answer ?? 'Pas de réponse'}</Text>
            </View>
            <View style={styles.answer}>
              <Text style={styles.who}>{partnerName}</Text>
              <Text style={[styles.text, !theirs && styles.missing]}>
                {theirs?.answer ?? (isToday(item.day) && !mine ? '🤫 Réponds à la question pour voir' : 'Pas de réponse')}
              </Text>
            </View>
          </View>
        );
      }}
    />
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  centered: { alignItems: 'center', justifyContent: 'center' },
  list: { padding: spacing.md, gap: spacing.sm },
  empty: { fontFamily: fonts.regular, fontSize: 15, color: colors.inkSoft, textAlign: 'center', marginTop: spacing.xl },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs },
  meta: { fontFamily: fonts.bold, fontSize: 12, color: colors.terracotta },
  question: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.ink, marginBottom: 4 },
  answer: { gap: 2, paddingLeft: spacing.sm, borderLeftWidth: 3, borderLeftColor: colors.creamDark },
  who: { fontFamily: fonts.bold, fontSize: 12, color: colors.inkSoft },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.ink },
  missing: { color: colors.inkSoft, fontStyle: 'italic' },
}));
