import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  type TextProps,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

/**
 * Écran avec marges de sécurité de l'iPhone. Par défaut : pas en haut (un en-tête s'en charge) mais en bas
 * (barre d'accueil). Dans les onglets : `edges={['left', 'right']}` (la barre d'onglets s'en charge) ;
 * sans en-tête : ajouter 'top'.
 */
export function Screen({
  children,
  style,
  edges = ['bottom', 'left', 'right'],
}: {
  children: ReactNode;
  style?: ViewStyle;
  edges?: Edge[];
}) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <View style={[styles.content, style]}>{children}</View>
    </SafeAreaView>
  );
}

export function Title(props: TextProps) {
  const styles = useStyles();
  return <Text {...props} style={[styles.title, props.style]} />;
}

export function Body(props: TextProps) {
  const styles = useStyles();
  return <Text {...props} style={[styles.body, props.style]} />;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', loading, disabled }: ButtonProps) {
  const styles = useStyles();
  const colors = useColors();
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.buttonPrimary : styles.buttonSecondary,
        (pressed || disabled) && { opacity: 0.6 },
      ]}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.onAccent : colors.ink} />
      ) : (
        <Text style={[styles.buttonLabel, { color: isPrimary ? colors.onAccent : colors.ink }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.md },
  title: { fontFamily: fonts.extraBold, fontSize: 30, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, color: colors.inkSoft },
  button: {
    minHeight: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonPrimary: { backgroundColor: colors.terracotta },
  buttonSecondary: { backgroundColor: colors.sageLight },
  buttonLabel: { fontFamily: fonts.bold, fontSize: 17 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    shadowColor: colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
}));
