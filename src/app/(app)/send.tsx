import { StyleSheet } from 'react-native';

import { Body, Screen } from '@/components/ui';

// Cible du tap sur le widget (mycoupleanswers:///send). Contenu à l'étape 2 du planning.
export default function SendScreen() {
  return (
    <Screen style={styles.centered}>
      <Body style={styles.center}>L’écran Envoyer arrive bientôt 📷 ✍️ 🎵</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: { justifyContent: 'center' },
  center: { textAlign: 'center' },
});
