import { Pressable, Text } from 'react-native';

import { fonts, makeStyles, radius, spacing } from '@/theme';

/** Pastille de l'or du couple (touchable : ouvre la boutique, par exemple). */
/** `compact` : pour les en-têtes fins (moins haut, texte plus petit). */
export function GoldBadge({ gold, onPress, compact }: { gold: number; onPress?: () => void; compact?: boolean }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${gold} pièces d’or`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.gold, compact && styles.compact, pressed && { opacity: 0.7 }]}>
      <Text style={[styles.goldText, compact && styles.compactText]}>🪙 {gold}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  gold: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  goldText: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.ink },
  compact: { paddingHorizontal: spacing.sm + 2, paddingVertical: 1, borderWidth: 1.5 },
  compactText: { fontSize: 13, lineHeight: 18 },
}));
