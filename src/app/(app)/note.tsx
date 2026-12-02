import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Text, TextInput } from 'react-native';

import { Body, Button, Screen } from '@/components/ui';
import { usePartner } from '@/hooks/use-partner';
import { useAuth } from '@/lib/auth';
import { HOME_NOTE_MAX_LENGTH, setHomeNote } from '@/lib/home-note';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

/**
 * « Un petit mot » : un mot laissé sur l'accueil de sa moitié (rien à voir avec la conversation).
 * Un seul à la fois : le nouveau remplace l'ancien. Le champ s'ouvre vide pour écrire tout de suite.
 */
export default function NoteScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile, refreshProfile } = useAuth();
  const { partnerName } = usePartner(profile?.couple_id, profile?.id);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSend() {
    if (!profile || busy) return;
    setBusy(true);
    try {
      await setHomeNote(profile.id, text);
      await refreshProfile();
      router.back();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Le mot n’a pas pu partir. Vérifie ta connexion et réessaie.');
      setBusy(false);
    }
  }

  const remaining = HOME_NOTE_MAX_LENGTH - text.length;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex} keyboardVerticalOffset={100}>
      <Screen>
        <Body>Il s’affichera sur l’accueil de {partnerName}, à l’ouverture de l’app 💌</Body>
        {profile?.home_note ? (
          <Text style={styles.previous} numberOfLines={2}>
            Il remplacera ton mot d’avant : « {profile.home_note} »
          </Text>
        ) : null}
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Bonne journée mon cœur, pense à moi…"
          placeholderTextColor={colors.inkSoft}
          multiline
          autoFocus
          maxLength={HOME_NOTE_MAX_LENGTH}
          style={styles.input}
        />
        {remaining < 60 ? <Text style={styles.counter}>{remaining}</Text> : null}
        <Button label="Laisser ce mot" onPress={onSend} loading={busy} disabled={!text.trim()} />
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
  previous: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, fontStyle: 'italic' },
  counter: { fontFamily: fonts.regular, color: colors.inkSoft, textAlign: 'right' },
}));
