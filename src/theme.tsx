// Palette cosy : crème / terracotta / vert sauge, en clair et en sombre.
// Le widget ne peut pas importer ce fichier (runtime isolé) : il recopie les valeurs claires.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export type Colors = {
  /** Fond des écrans. */
  cream: string;
  /** Fond secondaire : puces, séparateurs, emplacements d'image. */
  creamDark: string;
  /** Cartes et champs. */
  card: string;
  /** Texte sur fond terracotta. */
  onAccent: string;
  terracotta: string;
  terracottaDark: string;
  sage: string;
  sageLight: string;
  ink: string;
  inkSoft: string;
  danger: string;
  gold: string;
  /** Jauges : mauvais → moyen → bon. */
  bad: string;
  warn: string;
  good: string;
};

export const lightColors: Colors = {
  cream: '#FBF5EC',
  creamDark: '#F2E8D9',
  card: '#FFFFFF',
  onAccent: '#FFFFFF',
  terracotta: '#C96F4A',
  terracottaDark: '#A9573A',
  sage: '#8FA98A',
  sageLight: '#DCE6D6',
  ink: '#4A3B33',
  inkSoft: '#8A7A70',
  danger: '#B4483C',
  gold: '#E2B43C',
  bad: '#D9534F',
  warn: '#E8A33D',
  good: '#5FAF6A',
};

/** Sombre chaleureux : brun profond plutôt que noir, mêmes accents un peu plus lumineux. */
export const darkColors: Colors = {
  cream: '#1C1714',
  creamDark: '#342A24',
  card: '#28201B',
  onAccent: '#FFFFFF',
  terracotta: '#D9825D',
  terracottaDark: '#C96F4A',
  sage: '#9DB898',
  sageLight: '#33402F',
  ink: '#F3E8DC',
  inkSoft: '#B5A598',
  danger: '#E07A6E',
  gold: '#E2B43C',
  bad: '#E5675F',
  warn: '#F0B04F',
  good: '#74C27E',
};

export const fonts = {
  regular: 'Nunito_400Regular',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
} as const;

export const radius = {
  sm: 12,
  md: 20,
  lg: 28,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
} as const;

// ---------------------------------------------------------------------------
// Thème : automatique (celui de l'iPhone), clair ou sombre — choix gardé sur le téléphone.
// ---------------------------------------------------------------------------
export type ThemeMode = 'auto' | 'light' | 'dark';
const STORAGE_KEY = 'theme-mode';

type ThemeState = { mode: ThemeMode; setMode: (mode: ThemeMode) => void; dark: boolean; colors: Colors };
const ThemeContext = createContext<ThemeState>({
  mode: 'auto',
  setMode: () => {},
  dark: false,
  colors: lightColors,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('auto');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'auto') setModeState(saved);
      })
      .catch(() => {});
  }, []);

  // Claviers, alertes et menus natifs suivent aussi le choix.
  useEffect(() => {
    Appearance.setColorScheme(mode === 'auto' ? 'unspecified' : mode);
  }, [mode]);

  const value = useMemo<ThemeState>(() => {
    const dark = mode === 'auto' ? system === 'dark' : mode === 'dark';
    return {
      mode,
      dark,
      colors: dark ? darkColors : lightColors,
      setMode: (next) => {
        setModeState(next);
        AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
      },
    };
  }, [mode, system]);

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme() {
  return use(ThemeContext);
}

/** Couleurs du thème courant. */
export function useColors(): Colors {
  return use(ThemeContext).colors;
}

/**
 * Styles qui dépendent du thème : `const useStyles = makeStyles((colors) => ({ … }))`,
 * puis `const styles = useStyles()` dans le composant. Calculés une fois par palette.
 */
export function makeStyles<S extends NamedStyles>(build: (colors: Colors) => S & NamedStyles) {
  const cache = new Map<Colors, S>();
  return function useStyles(): S {
    const colors = useColors();
    const cached = cache.get(colors);
    if (cached) return cached;
    const styles = StyleSheet.create(build(colors)) as S;
    cache.set(colors, styles);
    return styles;
  };
}
