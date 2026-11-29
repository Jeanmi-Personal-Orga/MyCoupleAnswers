import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useState } from 'react';

/**
 * Lecteur d'extraits 30 s : un seul extrait à la fois.
 * toggle(url) lance l'extrait, ou le met en pause si c'est déjà lui qui joue.
 */
export function usePreviewPlayer() {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);

  useEffect(() => {
    // Joue même si l'iPhone est en mode silencieux (c'est un geste volontaire).
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  // Extrait terminé : on revient au début pour pouvoir le relancer (le bouton repasse à ▶️
  // tout seul puisque status.playing redevient false).
  useEffect(() => {
    if (status.didJustFinish) player.seekTo(0);
  }, [status.didJustFinish, player]);

  const toggle = useCallback(
    (url: string) => {
      if (currentUrl === url) {
        if (status.playing) player.pause();
        else player.play();
        return;
      }
      player.replace({ uri: url });
      player.play();
      setCurrentUrl(url);
    },
    [currentUrl, player, status.playing],
  );

  const stop = useCallback(() => {
    player.pause();
    setCurrentUrl(null);
  }, [player]);

  const isPlaying = (url: string | undefined) => !!url && url === currentUrl && status.playing;

  return { toggle, stop, isPlaying };
}
