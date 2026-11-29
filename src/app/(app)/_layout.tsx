import { Stack } from 'expo-router';

import { colors, fonts } from '@/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.cream },
        headerStyle: { backgroundColor: colors.cream },
        headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
        headerTintColor: colors.terracotta,
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="send" options={{ headerShown: true, title: 'Envoyer', headerBackTitle: 'Accueil' }} />
      <Stack.Screen
        name="pet"
        options={{ headerShown: true, title: 'Votre compagnon', headerBackTitle: 'Accueil' }}
      />
      <Stack.Screen
        name="pet-choice"
        options={{ headerShown: true, title: 'Choisir le compagnon', headerBackTitle: 'Accueil' }}
      />
      <Stack.Screen
        name="question"
        options={{ headerShown: true, title: 'Question du jour', headerBackTitle: 'Accueil' }}
      />
      <Stack.Screen
        name="propose-question"
        options={{ headerShown: true, title: 'Proposer une question', presentation: 'modal' }}
      />
      <Stack.Screen
        name="photo"
        options={{ headerShown: true, title: 'Une photo', presentation: 'modal' }}
      />
      <Stack.Screen
        name="music"
        options={{ headerShown: true, title: 'Un morceau', presentation: 'modal' }}
      />
      <Stack.Screen
        name="note"
        options={{ headerShown: true, title: 'Un mot', presentation: 'modal' }}
      />
    </Stack>
  );
}
