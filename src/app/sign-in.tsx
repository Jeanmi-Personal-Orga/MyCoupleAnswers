import * as AppleAuthentication from 'expo-apple-authentication';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { HeartLogo } from '@/components/heart-logo';
import { Body, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { radius } from '@/theme';

export default function SignInScreen() {
  const { signInWithApple } = useAuth();
  const [busy, setBusy] = useState(false);

  async function onPress() {
    if (busy) return;
    setBusy(true);
    try {
      await signInWithApple();
    } catch (e: unknown) {
      // L'utilisateur a fermé la feuille Apple : pas d'erreur à afficher.
      if ((e as { code?: string }).code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Oups', 'La connexion n’a pas marché. Réessaie dans un instant.');
        console.warn(e);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} style={styles.container}>
      <View style={styles.hero}>
        <HeartLogo size={180} />
        <Title style={styles.center}>MyCoupleAnswers</Title>
        <Body style={styles.center}>Un petit coin rien qu’à vous deux, de Barcelone à La Rochelle 💛</Body>
      </View>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={radius.pill}
        style={styles.appleButton}
        onPress={onPress}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'space-between', paddingBottom: 48 },
  hero: { flex: 1, justifyContent: 'center', gap: 12 },
  center: { textAlign: 'center' },
  appleButton: { height: 56, width: '100%' },
});
