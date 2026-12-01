import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import type { DailyQuestion } from '@/lib/questions';
import { fonts, makeStyles, radius, spacing } from '@/theme';

export function DailyQuestionCard(props: { question: DailyQuestion; partnerName: string }) {
  const styles = useStyles();
  const { question, partnerName } = props;

  let status: string;
  if (question.i_answered && question.partner_answered) status = 'Vous avez répondu tous les deux ✨ Voir les réponses';
  else if (question.i_answered) status = `En attente de ${partnerName} 🤫`;
  else if (question.partner_answered) status = `${partnerName} a répondu 👀 À toi !`;
  else status = 'Réponds en premier ✍️';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/question')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Text style={styles.label}>Question du jour</Text>
      <Text style={styles.question} numberOfLines={3}>
        {question.text}
      </Text>
      <Text style={styles.status}>{status}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.sageLight,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  pressed: { opacity: 0.8 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.sage },
  question: { fontFamily: fonts.extraBold, fontSize: 20, lineHeight: 27, color: colors.ink },
  status: { fontFamily: fonts.bold, fontSize: 15, color: colors.terracotta },
}));
