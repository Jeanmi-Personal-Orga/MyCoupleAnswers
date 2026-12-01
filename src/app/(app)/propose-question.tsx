import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, TextInput } from 'react-native';

import { Body, Button, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { proposeQuestion, QUESTION_MAX_LENGTH } from '@/lib/questions';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

export default function ProposeQuestionScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSend() {
    if (!profile?.couple_id || busy) return;
    setBusy(true);
    try {
      await proposeQuestion({ coupleId: profile.couple_id, userId: profile.id, text });
      router.back();
      Alert.alert('Merci 💛', 'Ta question passera en priorité dans les prochaines questions du jour.');
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'La question n’a pas pu être enregistrée. Réessaie dans un instant.');
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex} keyboardVerticalOffset={100}>
      <Screen>
        <Body>Une question que vous vous poserez tous les deux, un prochain jour.</Body>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Ex. : Quel est ton plat préféré de ma cuisine ?"
          placeholderTextColor={colors.inkSoft}
          multiline
          autoFocus
          maxLength={QUESTION_MAX_LENGTH}
          style={styles.input}
        />
        <Button label="Proposer" onPress={onSend} loading={busy} disabled={text.trim().length < 3} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  flex: { flex: 1 },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 20,
    lineHeight: 28,
    color: colors.ink,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    textAlignVertical: 'top',
  },
}));
