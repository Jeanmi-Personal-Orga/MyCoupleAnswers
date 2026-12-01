import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  type ScrollViewInstance,
} from 'react-native';

import { Body, Button, Card, Screen } from '@/components/ui';
import { useDailyQuestion } from '@/hooks/use-daily-question';
import { usePartner } from '@/hooks/use-partner';
import { useAuth } from '@/lib/auth';
import { ANSWER_MAX_LENGTH, CATEGORY_LABELS, submitAnswer } from '@/lib/questions';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

export default function QuestionScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const coupleId = profile?.couple_id;
  const { partnerName } = usePartner(coupleId, profile?.id);
  const { question, myAnswer, partnerAnswer, loading, failed, reload } = useDailyQuestion(
    coupleId,
    profile?.id,
  );
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  // Le champ est en bas : on y fait défiler quand le clavier s'ouvre et à chaque ligne,
  // sinon le clavier le recouvre et on ne voit pas ce qu'on tape.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollToInput = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);

  async function onAnswer() {
    if (!coupleId || !profile || !question || busy) return;
    setBusy(true);
    try {
      await submitAnswer({
        coupleId,
        userId: profile.id,
        questionId: question.question_id,
        answer: draft,
      });
      setDraft('');
      await reload();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Ta réponse n’a pas pu partir. Vérifie ta connexion et réessaie.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.terracotta} />
      </Screen>
    );
  }

  if (failed || !question) {
    return (
      <Screen style={styles.centered}>
        <Body style={styles.center}>
          {failed
            ? 'La question du jour ne charge pas. Vérifie ta connexion.'
            : 'Vous avez répondu à toutes les questions 🎉 Proposez-en de nouvelles !'}
        </Body>
        {failed ? <Button label="Réessayer" variant="secondary" onPress={reload} /> : null}
        <ProposeLink />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex} keyboardVerticalOffset={100}>
      <Screen>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <Card>
            <Text style={styles.category}>
              {CATEGORY_LABELS[question.category] ?? question.category}
            </Text>
            <Text style={styles.question}>{question.text}</Text>
          </Card>

          {myAnswer ? (
            <>
              <AnswerCard label="Ta réponse" text={myAnswer.answer} />
              {partnerAnswer ? (
                <AnswerCard label={`La réponse de ${partnerName}`} text={partnerAnswer.answer} highlight />
              ) : (
                <Body style={styles.center}>
                  En attente de la réponse de {partnerName}… elle s’affichera ici dès qu’elle arrive 🤫
                </Body>
              )}
            </>
          ) : (
            <>
              {question.partner_answered ? (
                <Body style={styles.center}>
                  {partnerName} a déjà répondu 👀 Réponds pour découvrir sa réponse !
                </Body>
              ) : (
                <Body style={styles.center}>
                  Sa réponse restera cachée tant que tu n’as pas répondu, et inversement.
                </Body>
              )}
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onFocus={scrollToInput}
                onContentSizeChange={scrollToInput}
                placeholder="Ta réponse…"
                placeholderTextColor={colors.inkSoft}
                multiline
                maxLength={ANSWER_MAX_LENGTH}
                style={styles.input}
              />
            </>
          )}
        </ScrollView>

        {myAnswer ? (
          <ProposeLink />
        ) : (
          <Button label="Répondre" onPress={onAnswer} loading={busy} disabled={!draft.trim()} />
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function AnswerCard({ label, text, highlight }: { label: string; text: string; highlight?: boolean }) {
  const styles = useStyles();
  return (
    <Card style={highlight ? styles.highlight : undefined}>
      <Text style={styles.answerLabel}>{label}</Text>
      <Text style={styles.answer}>{text}</Text>
    </Card>
  );
}

function ProposeLink() {
  const styles = useStyles();
  return (
    <Link href="/propose-question" style={styles.link}>
      Proposer une question ✍️
    </Link>
  );
}

const useStyles = makeStyles((colors) => ({
  flex: { flex: 1 },
  centered: { justifyContent: 'center' },
  center: { textAlign: 'center' },
  scroll: { gap: spacing.md },
  category: { fontFamily: fonts.bold, fontSize: 14, color: colors.sage },
  question: { fontFamily: fonts.extraBold, fontSize: 24, lineHeight: 32, color: colors.ink },
  input: {
    minHeight: 140,
    fontFamily: fonts.regular,
    fontSize: 18,
    lineHeight: 26,
    color: colors.ink,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    textAlignVertical: 'top',
  },
  highlight: { backgroundColor: colors.sageLight },
  answerLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.terracotta },
  answer: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.ink },
  link: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.terracotta,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
}));
