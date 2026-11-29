import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

import { supabase } from './supabase';

// Même app ouverte, on affiche la bannière (sans son) : « Valentin t'a envoyé une photo 📷 ».
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Demande la permission puis enregistre le jeton Expo Push dans le profil,
 * pour que l'Edge Function « notify » puisse prévenir l'autre.
 * Silencieux en cas d'échec (refus, Expo Go sans push, simulateur…).
 */
export async function registerForPushNotifications(userId: string): Promise<void> {
  try {
    const current = await Notifications.getPermissionsAsync();
    let granted = current.granted;
    if (!granted && current.canAskAgain) {
      granted = (await Notifications.requestPermissionsAsync()).granted;
    }
    if (!granted) return;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });

    const { error } = await supabase.from('profiles').update({ expo_push_token: token }).eq('id', userId);
    if (error) throw error;
  } catch (e) {
    console.warn('Notifications push indisponibles', e);
  }
}

/** Écran à ouvrir quand on touche une notification (envoyé par l'Edge Function dans data.url). */
export function urlFromNotification(response: Notifications.NotificationResponse | null | undefined) {
  const url = response?.notification.request.content.data?.url;
  return typeof url === 'string' && url.startsWith('/') ? url : null;
}
