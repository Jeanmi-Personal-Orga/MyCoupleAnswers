import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef } from 'react';

import type { PetSpecies } from '@/lib/pet';

// Sons synthétisés par scripts/generate-sounds.py (aucun fichier sous licence).
const SOUNDS = {
  purr: require('@/assets/sounds/purr.wav'),
  crunch: require('@/assets/sounds/crunch.wav'),
  nope: require('@/assets/sounds/nope.wav'),
  pop: require('@/assets/sounds/pop.wav'),
  whoosh: require('@/assets/sounds/whoosh.wav'),
  plop: require('@/assets/sounds/plop.wav'),
  swish: require('@/assets/sounds/swish.wav'),
  trash: require('@/assets/sounds/trash.wav'),
  grr: require('@/assets/sounds/grr.wav'),
  snore: require('@/assets/sounds/snore.wav'),
};
const VOICES: Record<PetSpecies, number> = {
  chat: require('@/assets/sounds/voice-chat.wav'),
  renard: require('@/assets/sounds/voice-renard.wav'),
  lapin: require('@/assets/sounds/voice-lapin.wav'),
  panda_roux: require('@/assets/sounds/voice-panda_roux.wav'),
  chien: require('@/assets/sounds/voice-chien.wav'),
  axolotl: require('@/assets/sounds/voice-axolotl.wav'),
  panda: require('@/assets/sounds/voice-panda.wav'),
  koala: require('@/assets/sounds/voice-koala.wav'),
  ours: require('@/assets/sounds/voice-ours.wav'),
  hamster: require('@/assets/sounds/voice-hamster.wav'),
  cochon: require('@/assets/sounds/voice-cochon.wav'),
  mouton: require('@/assets/sounds/voice-mouton.wav'),
  herisson: require('@/assets/sounds/voice-herisson.wav'),
  tigre: require('@/assets/sounds/voice-tigre.wav'),
  souris: require('@/assets/sounds/voice-souris.wav'),
  dino: require('@/assets/sounds/voice-dino.wav'),
};

export type PetSound = keyof typeof SOUNDS | 'voice';

/** Ce que dit chaque animal dans ses bulles. */
export const VOICE_TEXT: Record<PetSpecies, { hello: string; happy: string; purr: string }> = {
  chat: { hello: 'Miaou !', happy: 'Miaou ♡', purr: 'Rrrrr…' },
  renard: { hello: 'Yip yip !', happy: 'Yip ♡', purr: 'Rrr… ♡' },
  lapin: { hello: 'Pouic !', happy: 'Pouic ♡', purr: '*frétille* ♡' },
  panda_roux: { hello: 'Hiii !', happy: 'Hii ♡', purr: 'Mmmh… ♡' },
  chien: { hello: 'Wouf !', happy: 'Wouf wouf ♡', purr: 'Hmmm… ♡' },
  axolotl: { hello: 'Blub !', happy: 'Blub ♡', purr: 'Blub blub… ♡' },
  panda: { hello: 'Mmmh ?', happy: 'Hmm hmm ♡', purr: '*mâchouille* ♡' },
  koala: { hello: 'Grmmh…', happy: 'Mmmh ♡', purr: 'Zzz… ♡' },
  ours: { hello: 'Grrrou !', happy: 'Grou ♡', purr: 'Mmmmh… ♡' },
  hamster: { hello: 'Couic !', happy: 'Couic couic ♡', purr: '*grignote* ♡' },
  cochon: { hello: 'Groin !', happy: 'Groin groin ♡', purr: 'Grou-grou… ♡' },
  mouton: { hello: 'Bêêê !', happy: 'Bêê ♡', purr: 'Mêêê… ♡' },
  herisson: { hello: 'Pfff !', happy: 'Snif snif ♡', purr: '*se roule en boule* ♡' },
  tigre: { hello: 'Roaar !', happy: 'Rrrr ♡', purr: 'Rrrrrrr… ♡' },
  souris: { hello: 'Hiii !', happy: 'Couiii ♡', purr: '*frotte son museau* ♡' },
  dino: { hello: 'Raawr !', happy: 'Rawr ♡', purr: 'Grrrou… ♡' },
};

/**
 * Petits sons du compagnon. Les lecteurs sont créés une fois par animal et libérés ensuite.
 * Suit le bouton « silencieux » de l'iPhone.
 */
export function usePetSounds(species: PetSpecies, enabled: boolean) {
  const players = useRef<Partial<Record<PetSound, AudioPlayer>>>({});
  // Lu au moment de jouer : un minuteur lancé avant de couper le son (ronflement) voit aussi la coupure.
  const enabledRef = useRef(enabled);

  useEffect(() => {
    const created: Partial<Record<PetSound, AudioPlayer>> = {
      purr: createAudioPlayer(SOUNDS.purr),
      crunch: createAudioPlayer(SOUNDS.crunch),
      nope: createAudioPlayer(SOUNDS.nope),
      pop: createAudioPlayer(SOUNDS.pop),
      whoosh: createAudioPlayer(SOUNDS.whoosh),
      plop: createAudioPlayer(SOUNDS.plop),
      swish: createAudioPlayer(SOUNDS.swish),
      trash: createAudioPlayer(SOUNDS.trash),
      grr: createAudioPlayer(SOUNDS.grr),
      snore: createAudioPlayer(SOUNDS.snore),
      voice: createAudioPlayer(VOICES[species]),
    };
    if (created.purr) {
      created.purr.loop = true;
      created.purr.volume = 0.8;
    }
    players.current = created;
    return () => {
      Object.values(created).forEach((p) => p?.remove());
      players.current = {};
    };
  }, [species]);

  // Couper le son arrête aussi tout ce qui est en cours (ronron, ronflement, voix…).
  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) Object.values(players.current).forEach((p) => p?.pause());
  }, [enabled]);

  function play(name: PetSound) {
    const player = players.current[name];
    if (!enabledRef.current || !player) return;
    player.seekTo(0).catch(() => {});
    player.play();
  }

  function purr(on: boolean) {
    const player = players.current.purr;
    if (!player) return;
    if (on && enabledRef.current) {
      if (!player.playing) player.play();
    } else if (player.playing) {
      player.pause();
    }
  }

  return { play, purr };
}
