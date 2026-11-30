import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

/** Pastille de l'or du couple (touchable : ouvre la boutique, par exemple). */
export function GoldBadge({ gold, onPress }: { gold: number; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${gold} pièces d’or`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.gold, pressed && { opacity: 0.7 }]}>
      <Text style={styles.goldText}>🪙 {gold}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gold: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  goldText: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.ink },
});
