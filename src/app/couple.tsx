import { useState } from 'react';
import { KeyboardAvoidingView, Share, Text, TextInput } from 'react-native';

import { HeartLogo } from '@/components/heart-logo';
import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

type Mode = 'choose' | 'join' | 'created';

/** Messages d'erreur de la base (create_couple / join_couple), avec l'apostrophe typographique. */
function friendlyError(message: string): string {
  return message.replace(/'/g, '’');
}

export default function CoupleScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { refreshProfile, signOut } = useAuth();
  const [mode, setMode] = useState<Mode>('choose');
  const [code, setCode] = useState('');
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createCouple() {
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.rpc('create_couple');
    setBusy(false);
    if (error) return setError(friendlyError(error.message));
    setInviteCode(data.invite_code);
    setMode('created');
  }

  async function joinCouple() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc('join_couple', { code });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    await refreshProfile(); // l'aiguillage du _layout bascule vers l'accueil
  }

  if (mode === 'created' && inviteCode) {
    return (
      <Screen edges={['top', 'bottom', 'left', 'right']} style={styles.centered}>
        <Title>Votre petit coin est prêt ✨</Title>
        <Body>Envoie ce code à ta moitié pour qu’elle vous rejoigne :</Body>
        <Card style={styles.codeCard}>
          <Text style={styles.code} selectable>
            {inviteCode}
          </Text>
        </Card>
        <Button
          label="Partager le code"
          variant="secondary"
          onPress={() => Share.share({ message: `Rejoins-moi sur MyCoupleAnswers 💛 Code : ${inviteCode}` })}
        />
        <Button label="C’est parti" onPress={refreshProfile} />
      </Screen>
    );
  }

  if (mode === 'join') {
    return (
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <Screen edges={['top', 'bottom', 'left', 'right']} style={styles.centered}>
          <Title>Rejoindre ta moitié</Title>
          <Body>Entre le code à 6 caractères qu’on t’a envoyé.</Body>
          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
            placeholder="ABC234"
            placeholderTextColor={colors.inkSoft}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            maxLength={6}
            style={styles.input}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button label="Rejoindre" onPress={joinCouple} loading={busy} disabled={code.length !== 6} />
          <Button label="Retour" variant="secondary" onPress={() => setMode('choose')} />
        </Screen>
      </KeyboardAvoidingView>
    );
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} style={styles.centered}>
      <HeartLogo size={130} />
      <Title>Bienvenue 💛</Title>
      <Body>Pour commencer, l’un de vous crée votre espace, l’autre le rejoint avec le code.</Body>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button label="Créer notre espace" onPress={createCouple} loading={busy} />
      <Button label="J’ai un code" variant="secondary" onPress={() => setMode('join')} />
      <Text style={styles.link} onPress={signOut}>
        Se déconnecter
      </Text>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  flex: { flex: 1 },
  centered: { justifyContent: 'center' },
  codeCard: { alignItems: 'center', paddingVertical: spacing.xl },
  code: { fontFamily: fonts.extraBold, fontSize: 44, letterSpacing: 8, color: colors.terracotta },
  input: {
    fontFamily: fonts.extraBold,
    fontSize: 32,
    letterSpacing: 8,
    textAlign: 'center',
    color: colors.ink,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
  },
  error: { fontFamily: fonts.bold, color: colors.danger, textAlign: 'center' },
  link: { fontFamily: fonts.bold, color: colors.inkSoft, textAlign: 'center', marginTop: spacing.md },
}));
