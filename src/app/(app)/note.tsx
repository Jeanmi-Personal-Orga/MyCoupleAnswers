import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Text, TextInput } from 'react-native';

import { Button, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { NOTE_MAX_LENGTH, sendNote } from '@/lib/items';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

export default function NoteScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSend() {
    if (!profile?.couple_id || busy) return;
    setBusy(true);
    try {
      await sendNote({ coupleId: profile.couple_id, authorId: profile.id, text });
      router.dismissTo('/chat');
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Le mot n’a pas pu partir. Vérifie ta connexion et réessaie.');
      setBusy(false);
    }
  }

  const remaining = NOTE_MAX_LENGTH - text.length;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex} keyboardVerticalOffset={100}>
      <Screen>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Un petit mot, une citation, une pensée…"
          placeholderTextColor={colors.inkSoft}
          multiline
          autoFocus
          maxLength={NOTE_MAX_LENGTH}
          style={styles.input}
        />
        {remaining < 200 ? <Text style={styles.counter}>{remaining}</Text> : null}
        <Button label="Envoyer" onPress={onSend} loading={busy} disabled={!text.trim()} />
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
  counter: { fontFamily: fonts.regular, color: colors.inkSoft, textAlign: 'right' },
}));
