import * as Notifications from 'expo-notifications';
import { router, Stack, type Href } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/lib/auth';
import { registerForPushNotifications, urlFromNotification } from '@/lib/notifications';
import { fonts, useColors } from '@/theme';

export default function AppLayout() {
  const colors = useColors();
  const { profile } = useAuth();
  const userId = profile?.id;
  const lastResponse = Notifications.useLastNotificationResponse();

  // Jeton push enregistré dès qu'on est dans un couple.
  useEffect(() => {
    if (userId) registerForPushNotifications(userId);
  }, [userId]);

  // Toucher une notification ouvre l'écran concerné (ex. la question du jour).
  useEffect(() => {
    const url = urlFromNotification(lastResponse);
    if (url && url !== '/') router.push(url as Href);
  }, [lastResponse]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.cream },
        headerStyle: { backgroundColor: colors.cream },
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
        headerTintColor: colors.terracotta,
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="chat-info" options={{ headerShown: true, title: 'Infos', headerBackTitle: 'Retour' }} />
      <Stack.Screen
        name="questions-history"
        options={{ headerShown: true, title: 'Nos questions', headerBackTitle: 'Retour' }}
      />
      <Stack.Screen name="settings" options={{ headerShown: true, title: 'Réglages', presentation: 'modal' }} />
      <Stack.Screen name="send" options={{ headerShown: true, title: 'Envoyer', headerBackTitle: 'Retour' }} />
      <Stack.Screen
        name="photo-view"
        options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <Stack.Screen name="pet-look" options={{ headerShown: true, title: 'Ses couleurs', presentation: 'modal' }} />
      <Stack.Screen name="listen" options={{ headerShown: true, title: 'En entier', headerBackTitle: 'Retour' }} />
      <Stack.Screen name="animals" options={{ headerShown: true, title: 'Les animaux', headerBackTitle: 'Retour' }} />
      <Stack.Screen
        name="pet-info"
        options={{ headerShown: true, title: 'Comment ça marche', presentation: 'modal' }}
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
        options={{ headerShown: true, title: 'Un petit mot', presentation: 'modal' }}
      />
    </Stack>
  );
}
