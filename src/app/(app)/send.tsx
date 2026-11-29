import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Screen } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';

type Action = {
  emoji: string;
  label: string;
  onPress?: () => void; // absent = bientôt disponible
};

// Cible du tap sur le widget (mycoupleanswers:///send).
export default function SendScreen() {
  const actions: Action[] = [
    { emoji: '📷', label: 'Appareil photo' },
    { emoji: '🖼️', label: 'Galerie' },
    { emoji: '✍️', label: 'Un mot', onPress: () => router.push('/note') },
    { emoji: '🎵', label: 'Musique' },
  ];

  return (
    <Screen>
      <Body>Qu’est-ce que tu veux lui envoyer ?</Body>
      <View style={styles.grid}>
        {actions.map((action) => (
          <BigButton key={action.label} {...action} />
        ))}
      </View>
    </Screen>
  );
}

function BigButton({ emoji, label, onPress }: Action) {
  const soon = !onPress;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: soon }}
      disabled={soon}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, soon && styles.tileSoon, pressed && styles.tilePressed]}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.label}>{label}</Text>
      {soon ? <Text style={styles.soon}>Bientôt</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    shadowColor: colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  tileSoon: { opacity: 0.5 },
  tilePressed: { transform: [{ scale: 0.97 }], backgroundColor: colors.creamDark },
  emoji: { fontSize: 48 },
  label: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  soon: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
});
