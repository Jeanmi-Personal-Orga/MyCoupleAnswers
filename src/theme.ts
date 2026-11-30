// Palette cosy : crème / terracotta / vert sauge.
// Le widget ne peut pas importer ce fichier (runtime isolé) : il recopie ces valeurs.
export const colors = {
  cream: '#FBF5EC',
  creamDark: '#F2E8D9',
  terracotta: '#C96F4A',
  terracottaDark: '#A9573A',
  sage: '#8FA98A',
  sageLight: '#DCE6D6',
  ink: '#4A3B33',
  inkSoft: '#8A7A70',
  white: '#FFFFFF',
  danger: '#B4483C',
  gold: '#E2B43C',
} as const;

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
