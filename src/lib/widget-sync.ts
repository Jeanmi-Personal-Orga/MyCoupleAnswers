import { isRunningInExpoGo } from 'expo';

import { getImageUrl, type Item, type MusicInfo } from './items';

/**
 * expo-widgets n'existe pas dans Expo Go : on ne touche au widget que dans un vrai build.
 * (Pas Constants.executionEnvironment : « storeClient » couvre aussi les development builds.)
 */
const WIDGETS_AVAILABLE = !isRunningInExpoGo();

/**
 * Affiche dans le widget le dernier envoi reçu de sa moitié.
 * Sans effet (et sans erreur) dans Expo Go.
 */
export async function syncWidgetWithItem(item: Item | null, authorName: string): Promise<void> {
  if (!WIDGETS_AVAILABLE) return;
  try {
    // Import dynamique : le module natif n'est chargé que s'il existe.
    const { updateLastItemWidget } = await import('./widget');

    if (!item) {
      await updateLastItemWidget({ kind: 'empty', text: 'En attente de votre premier envoi 💛', author: '' });
      return;
    }

    if (item.type === 'note') {
      await updateLastItemWidget({ kind: 'note', text: item.text ?? '', author: authorName });
    } else if (item.type === 'photo' && item.image_path) {
      const url = await getImageUrl(item.image_path);
      await updateLastItemWidget({
        kind: 'photo',
        text: item.text || 'Une photo pour toi',
        author: authorName,
        imageSource: url ?? undefined,
      });
    } else if (item.type === 'music' && item.music) {
      const music = item.music as MusicInfo;
      await updateLastItemWidget({
        kind: 'music',
        text: `${music.trackName} — ${music.artistName}`,
        author: authorName,
        imageSource: music.artworkUrl,
      });
    }
  } catch (e) {
    console.warn('Widget non mis à jour', e);
  }
}
