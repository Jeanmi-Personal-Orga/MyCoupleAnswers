import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, TextInput, type ScrollViewInstance } from 'react-native';

import { Button, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { CAPTION_MAX_LENGTH, sendPhoto } from '@/lib/items';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

export default function PhotoScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { uri, width, height } = useLocalSearchParams<{ uri: string; width: string; height: string }>();
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  // La légende est sous la photo : on y fait défiler pour qu'elle reste visible au-dessus du clavier.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollToInput = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);

  async function onSend() {
    if (!profile?.couple_id || !uri || busy) return;
    setBusy(true);
    try {
      await sendPhoto({
        coupleId: profile.couple_id,
        authorId: profile.id,
        localUri: uri,
        width: Number(width),
        height: Number(height),
        caption,
      });
      router.dismissTo('/chat');
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'La photo n’a pas pu partir. Vérifie ta connexion et réessaie.');
      setBusy(false);
    }
  }

  const ratio = Number(width) / Number(height) || 3 / 4;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex} keyboardVerticalOffset={100}>
      <Screen>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <Image
            source={{ uri }}
            style={[styles.preview, { aspectRatio: ratio }]}
            contentFit="cover"
          />
          <TextInput
            value={caption}
            onChangeText={setCaption}
            onFocus={scrollToInput}
            placeholder="Une légende ? (facultatif)"
            placeholderTextColor={colors.inkSoft}
            maxLength={CAPTION_MAX_LENGTH}
            style={styles.input}
          />
        </ScrollView>
        <Button label="Envoyer" onPress={onSend} loading={busy} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  flex: { flex: 1 },
  scroll: { gap: spacing.md },
  preview: { width: '100%', maxHeight: 420, borderRadius: radius.lg, backgroundColor: colors.creamDark },
  input: {
    fontFamily: fonts.regular,
    fontSize: 17,
    color: colors.ink,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
}));
