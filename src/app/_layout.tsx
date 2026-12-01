import {
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { ThemeProvider, useColors, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold });

  return (
    <ThemeProvider>
      <AuthProvider>
        <ThemedStatusBar />
        {fontsLoaded ? <RootNavigator /> : null}
      </AuthProvider>
    </ThemeProvider>
  );
}

/** Heure, batterie… en clair sur le thème sombre, en foncé sur le clair. */
function ThemedStatusBar() {
  const { dark } = useTheme();
  return <StatusBar style={dark ? 'light' : 'dark'} />;
}

// Aiguillage : pas connecté → sign-in ; connecté sans couple → couple ; sinon → l'app.
function RootNavigator() {
  const colors = useColors();
  const { loading, session, profile } = useAuth();
  const inCouple = !!profile?.couple_id;

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream } }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !inCouple}>
        <Stack.Screen name="couple" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && inCouple}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}
