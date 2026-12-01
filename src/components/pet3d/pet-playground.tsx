import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutRectangle,
  type ViewInstance,
} from 'react-native';

import { EMOTIONS, type EmotionId, type Mess, type MessKind, type MoodTier, type PetSpecies } from '@/lib/pet';
import { FAVORITE_FOOD, type FoodItem } from '@/lib/food';
import type { PetLook } from '@/lib/pet-look';
import { traitsOf } from '@/lib/traits';
import type { Outfit } from '@/lib/progress';
import { fonts, makeStyles, radius, spacing } from '@/theme';

import { createPetControls, PetScene, type PetReaction } from './pet-scene';
import { usePetSounds, VOICE_TEXT } from './pet-sounds';


const TAP_MAX_MS = 250;
const LONG_PRESS_MS = 500;
const MOVE_THRESHOLD = 6;
const DOUBLE_TAP_MS = 320;
/** Distance parcourue sous le doigt entre deux cœurs pendant une caresse. */
const CARESS_HEART_EVERY_PX = 45;
/** Ronron dans le téléphone : petite vibration douce à ce rythme pendant la caresse. */
const PURR_HAPTIC_MS = 110;
/** Distance max (px) entre l'outil lâché et une trace pour la nettoyer. */
const CLEAN_RADIUS_PX = 55;
/** Une caresse plus longue que ça compte comme un câlin (partagé). */
const CUDDLE_MIN_MS = 1500;
/** Rythme des bulles de pensée. */
const THOUGHT_EVERY_MS = 25000;
/** Tant de tapes en si peu de temps : il se fâche. */
const POKES_TO_ANNOY = 5;
const POKE_WINDOW_MS = 4000;
/** Caresse qui calme sa colère. */
const CALM_DOWN_MS = 2000;
/** Pendant la sieste : un « 💤 » qui s'envole, et un petit ronflement de temps en temps. */
const ZZZ_EVERY_MS = 2200;
const SNORE_EVERY_MS = 5500;
/** Effort des jeux (fatigue) : tape, pirouette, l'appeler. */
const EFFORT = { pat: 1, spin: 3, call: 2 };

type Heart = { id: number; x: number; y: number; progress: Animated.Value; emoji: string };
/** Bulle de BD : `left` = bord gauche (gardée dans la scène), `tail` = position de la pointe sous lui. */
type Bubble = { id: number; text: string; left: number; bottom: number; tail: number; align: 'flex-start' | 'center' | 'flex-end' };
/** Largeur max d'une bulle ; elle s'adapte au texte (jusqu'à 3 lignes). */
const BUBBLE_W = 230;
/** Hauteur réservée au-dessus du point d'ancrage pour qu'une bulle de 3 lignes tienne. */
const BUBBLE_ROOM = 110;

/** Place la bulle au-dessus de sa tête sans sortir de la scène (largeur `stageW`). */
function placeBubble(id: number, text: string, pet: { x: number; y: number; r: number }, stageW: number): Bubble {
  const x = pet.x;
  const left = Math.min(Math.max(8, x - BUBBLE_W / 2), Math.max(8, stageW - BUBBLE_W - 8));
  const align = x - BUBBLE_W / 2 < 8 ? 'flex-start' : x + BUBBLE_W / 2 > stageW - 8 ? 'flex-end' : 'center';
  const tail = Math.min(Math.max(16, x - left - 6), BUBBLE_W - 28);
  const bottom = Math.max(BUBBLE_ROOM - 30, pet.y - pet.r * 1.35);
  return { id, text, left, bottom, tail, align };
}

/** Durée d'affichage : plus longue pour un texte long. */
function bubbleMs(text: string, minMs: number) {
  return Math.max(minMs, 900 + text.length * 55);
}

/**
 * Le compagnon en 3D, avec qui on joue :
 * - il vit sa vie (se promène, s'assoit, renifle, dort…) ;
 * - caresser : glisser le doigt sur lui ; tape ; double tape = pirouette ; appui long = câlin ;
 * - l'appeler : toucher le sol (il suit le doigt) ;
 * - friandise : la glisser jusqu'à lui (le fait grossir, n'affecte pas son humeur).
 */
export function PetPlayground(props: {
  species: PetSpecies;
  mood: MoodTier['id'];
  emotion: EmotionId;
  chubby: number;
  messes: Mess[];
  needs: { caca: boolean; pipi: boolean };
  /** Donne la friandise côté serveur ; refused = il n'a plus faim. */
  onFeed: (food: FoodItem) => Promise<{ refused: boolean; favorite: boolean }>;
  /** Le menu (payant) et l'or du pot commun. */
  foods: FoodItem[];
  gold: number;
  /** Ce qui a été acheté à la boutique (onglet Équipement) et comment le mettre / l'enlever. */
  equipment?: { id: string; emoji: string; name: string; equipped: boolean }[];
  onToggleItem?: (id: string) => Promise<void>;
  /** Il a fait ses besoins à cet endroit. */
  onRelieve: (kind: MessKind, x: number, z: number) => void;
  /** Nettoie une trace côté serveur. */
  onClean: (id: string) => Promise<boolean>;
  /** Une vraie caresse vient d'avoir lieu. */
  onCuddle: () => void;
  /** On l'a trop embêté (tapes répétées) / une caresse l'a calmé. */
  onAnnoyed: () => void;
  onCalmed: () => void;
  /** Sa colère vient-elle des tapes (une caresse la calme) ? Sinon, il faut faire le ménage. */
  calmable: boolean;
  /** Il fait la sieste (partagé). */
  sleeping: boolean;
  /** Une tape le réveille. */
  onWake: () => void;
  /** Effort de jeu, qui le fatigue. */
  onEffort: (points: number) => void;
  /** Prévient le parent pour bloquer le défilement pendant qu'on joue. */
  onInteractionChange?: (active: boolean) => void;
  /** Tenue et décor achetés à la boutique. */
  outfit?: Outfit;
  /** Ses couleurs. */
  look?: PetLook;
  /** Son caractère (identifiants de traits). */
  traits?: string[];
}) {
  const styles = useStyles();
  const controlsRef = useRef(createPetControls());
  const [trayTab, setTrayTab] = useState<'food' | 'care' | 'gear'>('food');
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const sounds = usePetSounds(props.species, soundOn);
  const voice = VOICE_TEXT[props.species];
  const purrTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const bubbleId = useRef(0);
  const purring = useRef(false);
  /** Largeur de la scène (pour garder les bulles dedans). */
  const stageWidth = useRef(360);

  const [bagFull, setBagFull] = useState(false);
  const bin = useRef<ViewInstance>(null);
  const binRect = useRef<LayoutRectangle | null>(null);
  const caressStartedAt = useRef<number | null>(null);
  const pokes = useRef<number[]>([]);
  const calmedThisCaress = useRef(false);
  const angry = props.emotion === 'colere';

  // Bulles de pensée selon l'émotion du moment et son caractère (« 💭 Un câlin ? »).
  const traitKey = (props.traits ?? []).join(',');
  useEffect(() => {
    const traits = traitsOf(traitKey ? traitKey.split(',') : []);
    // pensées du caractère : une fois sur trois environ
    const thoughts = [...EMOTIONS[props.emotion].thoughts, ...traits.flatMap((t) => t.thoughts)];
    const chatter = traits.reduce((f, t) => f * t.chatter, 1);
    const timer = setInterval(() => {
      const { petScreen, caressing } = controlsRef.current;
      if (caressing || petScreen.r <= 0) return;
      const id = ++bubbleId.current;
      const text = thoughts[Math.floor(Math.random() * thoughts.length)];
      setBubble(placeBubble(id, text, petScreen, stageWidth.current));
      setTimeout(() => setBubble((b) => (b?.id === id ? null : b)), bubbleMs(text, 2200));
    }, THOUGHT_EVERY_MS / chatter);
    return () => clearInterval(timer);
  }, [props.emotion, traitKey]);

  // Sieste : des « 💤 » qui s'envolent de sa tête et un petit ronflement.
  const { sleeping } = props;
  useEffect(() => {
    if (!sleeping) return;
    let tick = 0;
    const timer = setInterval(() => {
      const { petScreen } = controlsRef.current;
      if (petScreen.r <= 0) return;
      const id = heartId.current++;
      const heart: Heart = {
        id,
        x: petScreen.x + petScreen.r * 0.3,
        y: petScreen.y - petScreen.r * 0.6,
        progress: new Animated.Value(0),
        emoji: '💤',
      };
      setHearts((h) => [...h.slice(-24), heart]);
      Animated.timing(heart.progress, { toValue: 1, duration: 2000, useNativeDriver: true }).start(() =>
        setHearts((h) => h.filter((x) => x.id !== id)),
      );
      tick += ZZZ_EVERY_MS;
      if (tick >= SNORE_EVERY_MS) {
        tick = 0;
        sounds.play('snore');
      }
    }, ZZZ_EVERY_MS);
    return () => clearInterval(timer);
    // sounds change à chaque rendu ; seul l'état de sieste compte ici.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleeping]);

  // Quitter l'écran en pleine caresse : on arrête les vibrations du ronron.
  useEffect(() => {
    const timer = purrTimer;
    return () => clearInterval(timer.current);
  }, []);
  const stage = useRef<ViewInstance>(null);
  const stageRect = useRef<LayoutRectangle | null>(null);
  const heartId = useRef(0);

  function react(kind: PetReaction) {
    controlsRef.current.pending = kind;
  }

  function burst(x: number, y: number, count: number, emoji = '💛') {
    const created: Heart[] = Array.from({ length: count }, (_, i) => ({
      id: heartId.current++,
      x: x + (count > 1 ? (Math.random() - 0.5) * 70 : 0),
      y: y + (count > 1 ? (Math.random() - 0.5) * 30 : 0),
      progress: new Animated.Value(0),
      emoji: count > 2 && i % 3 === 2 ? '✨' : emoji,
    }));
    setHearts((h) => [...h.slice(-24), ...created]);
    created.forEach((heart, i) => {
      Animated.timing(heart.progress, {
        toValue: 1,
        duration: 1000 + i * 60,
        delay: i * 50,
        useNativeDriver: true,
      }).start(() => setHearts((h) => h.filter((x) => x.id !== heart.id)));
    });
  }

  /** Bulle de BD au-dessus de sa tête (« Miaou ! », « Rrrrr… »…). */
  function speak(text: string) {
    const id = ++bubbleId.current;
    const stageW = stageWidth.current;
    setBubble(placeBubble(id, text, controlsRef.current.petScreen, stageW));
    setTimeout(() => setBubble((b) => (b?.id === id ? null : b)), bubbleMs(text, 1500));
  }

  /** Ronron : son en boucle + petites vibrations douces dans le téléphone. */
  function setPurring(on: boolean) {
    // appelé à chaque mouvement du doigt : on ne touche au son et aux vibrations que si ça change
    if (purring.current === on) return;
    purring.current = on;
    sounds.purr(on);
    if (on && !purrTimer.current) {
      purrTimer.current = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
      }, PURR_HAPTIC_MS);
    } else if (!on && purrTimer.current) {
      clearInterval(purrTimer.current);
      purrTimer.current = undefined;
    }
  }

  function say(message: string) {
    setToast(message);
    setTimeout(() => setToast((m) => (m === message ? null : m)), 1800);
  }

  // ---------------------------------------------------------------------------
  // Gestes sur la scène. Le calque des gestes n'a pas d'enfant : locationX/Y sont
  // donc toujours relatifs à la scène (les cœurs sont dans un calque à part).
  // Sur lui : tape, double tape (pirouette), caresse, appui long (câlin).
  // Sur le sol : on l'appelle, il vient (et suit le doigt).
  // ---------------------------------------------------------------------------
  const gesture = useRef({
    mode: 'none' as 'none' | 'pet' | 'call',
    width: 1,
    height: 1,
    startTime: 0,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTapAt: -1000,
    travelled: 0,
    moved: false,
    longPressed: false,
    purred: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  });

  function endStageGesture(timestamp?: number) {
    clearTimeout(gesture.current.timer);
    controlsRef.current.caressing = false;
    setPurring(false);
    if (caressStartedAt.current !== null && timestamp !== undefined && timestamp - caressStartedAt.current > CUDDLE_MIN_MS) {
      props.onCuddle();
    }
    caressStartedAt.current = null;
    calmedThisCaress.current = false;
    props.onInteractionChange?.(false);
  }

  /** Le doigt est-il vraiment sur l'animal ? (rayon lancé sur ses formes 3D) */
  function isOnPet(x: number, y: number, quick = false) {
    return controlsRef.current.hitTest?.(x, y, quick) ?? false;
  }

  function callTo(x: number, y: number) {
    const g = gesture.current;
    controlsRef.current.callTo = { x: (x / g.width) * 2 - 1, y: -(y / g.height) * 2 + 1 };
  }

  const stageHandlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onLayout: (e: { nativeEvent: { layout: LayoutRectangle } }) => {
      gesture.current.width = e.nativeEvent.layout.width;
      stageWidth.current = e.nativeEvent.layout.width;
      gesture.current.height = e.nativeEvent.layout.height;
    },
    onResponderGrant: (e: GestureResponderEvent) => {
      const g = gesture.current;
      const { locationX, locationY, timestamp } = e.nativeEvent;
      Object.assign(g, {
        mode: isOnPet(locationX, locationY) ? 'pet' : 'call',
        startTime: timestamp,
        startX: locationX,
        startY: locationY,
        lastX: locationX,
        lastY: locationY,
        travelled: 0,
        moved: false,
        longPressed: false,
        purred: false,
      });
      props.onInteractionChange?.(true);
      if (g.mode === 'call') {
        if (props.sleeping) {
          speak('💤 Zzz…');
          return;
        }
        callTo(locationX, locationY);
        speak(voice.hello);
        sounds.play('voice');
        props.onEffort(EFFORT.call);
        return;
      }
      g.timer = setTimeout(() => {
        if (g.moved) return;
        g.longPressed = true;
        react('love');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        burst(locationX, locationY, 7, '💕');
        speak(voice.happy);
        sounds.play('voice');
        setPurring(true);
      }, LONG_PRESS_MS);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const g = gesture.current;
      const c = controlsRef.current;
      const { locationX, locationY } = e.nativeEvent;
      if (!g.moved && Math.hypot(locationX - g.startX, locationY - g.startY) > MOVE_THRESHOLD) {
        g.moved = true;
        clearTimeout(g.timer);
      }
      if (!g.moved) return;

      if (g.mode === 'call') {
        // Il suit le doigt sur le sol.
        callTo(locationX, locationY);
      } else if (isOnPet(locationX, locationY, c.caressing)) {
        // Caresse (seulement si le doigt est vraiment sur lui) : cœurs le long du geste + ronron.
        c.caressing = true;
        caressStartedAt.current ??= e.nativeEvent.timestamp;
        if (
          angry &&
          props.calmable &&
          !calmedThisCaress.current &&
          e.nativeEvent.timestamp - caressStartedAt.current > CALM_DOWN_MS
        ) {
          calmedThisCaress.current = true;
          props.onCalmed();
          speak('…bon, d’accord ♡');
        }
        setPurring(true);
        const r = c.petScreen.r || 1;
        c.caressX = Math.max(-1, Math.min(1, (locationX - c.petScreen.x) / r));
        g.travelled += Math.hypot(locationX - g.lastX, locationY - g.lastY);
        if (g.travelled >= CARESS_HEART_EVERY_PX) {
          g.travelled = 0;
          burst(locationX, locationY, 1);
        }
        if (!g.purred) {
          g.purred = true;
          speak(voice.purr);
        }
      } else {
        // Le doigt a glissé dans le vide : la caresse s'arrête.
        c.caressing = false;
        setPurring(false);
      }
      g.lastX = locationX;
      g.lastY = locationY;
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      const g = gesture.current;
      const { locationX, locationY, timestamp } = e.nativeEvent;
      endStageGesture(timestamp);
      if (g.mode !== 'pet' || g.moved || g.longPressed || timestamp - g.startTime >= TAP_MAX_MS) return;
      if (props.sleeping) {
        // Une tape le réveille : il bâille, encore un peu dans le coltard.
        props.onWake();
        speak('Hmm ? 😪');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        return;
      }
      if (timestamp - g.lastTapAt < DOUBLE_TAP_MS) {
        // Double tape : pirouette !
        g.lastTapAt = -1000;
        react('spin');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        burst(locationX, locationY, 5, '✨');
        speak('Youpi ! 🌀');
        sounds.play('whoosh');
        props.onEffort(EFFORT.spin);
      } else {
        g.lastTapAt = timestamp;
        pokes.current = [...pokes.current.filter((p) => timestamp - p < POKE_WINDOW_MS), timestamp];
        if (angry || pokes.current.length >= POKES_TO_ANNOY) {
          // Trop embêté (ou déjà fâché) : il grogne et secoue la tête.
          if (!angry) props.onAnnoyed();
          pokes.current = [];
          react('refuse');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
          speak('Grrr ! 😠');
          sounds.play('grr');
          return;
        }
        react('pat');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        burst(locationX, locationY, 3);
        speak(voice.happy);
        sounds.play('voice');
        props.onEffort(EFFORT.pat);
      }
    },
    onResponderTerminate: () => endStageGesture(),
  };

  // ---------------------------------------------------------------------------
  // Friandises
  // ---------------------------------------------------------------------------
  function isOverStage(pageX: number, pageY: number) {
    const rect = stageRect.current;
    return (
      !!rect && pageX >= rect.x && pageX <= rect.x + rect.width && pageY >= rect.y && pageY <= rect.y + rect.height
    );
  }

  async function feed(food: FoodItem): Promise<boolean> {
    const rect = stageRect.current;
    const cx = (rect?.width ?? 300) / 2;
    const cy = (rect?.height ?? 340) * 0.45;
    if (props.gold < food.price) {
      speak('🪙 ?');
      say(`Il manque 🪙 ${food.price - props.gold} : relevez des défis !`);
      return false;
    }
    try {
      const { refused, favorite } = await props.onFeed(food);
      if (refused) {
        react('refuse');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        speak('Hmm-mm… 🙅');
        sounds.play('nope');
        say('Il n’a plus faim, laisse-le digérer');
        return false;
      }
      react('eat');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      burst(cx, cy, favorite ? 8 : 4, favorite ? '💖' : '💛');
      speak(favorite ? 'Miam miam ! 😋' : 'Miam !');
      sounds.play('crunch');
      if (favorite) say(`C’est son plat préféré 💖 (−🪙 ${food.price})`);
      else if (food.kind === 'sucre') say(`Miam, mais ça fait grossir 🍪 (−🪙 ${food.price})`);
      else say(`−🪙 ${food.price}`);
      return true;
    } catch (e) {
      console.warn('Friandise non enregistrée', e);
      say('Oups, réessaie 🙈');
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Ménage : sac à caca → poubelle, balai pour le pipi
  // ---------------------------------------------------------------------------
  function messUnder(pageX: number, pageY: number) {
    const rect = stageRect.current;
    if (!rect) return null;
    const x = pageX - rect.x;
    const y = pageY - rect.y;
    let best: { id: string; kind: MessKind; d: number } | null = null;
    for (const m of controlsRef.current.messScreens) {
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < CLEAN_RADIUS_PX && (!best || d < best.d)) best = { id: m.id, kind: m.kind, d };
    }
    return best;
  }

  function isOverBin(pageX: number, pageY: number) {
    const r = binRect.current;
    return !!r && pageX >= r.x - 10 && pageX <= r.x + r.width + 10 && pageY >= r.y - 10 && pageY <= r.y + r.height + 10;
  }

  async function applyTool(tool: 'sac' | 'balai', pageX: number, pageY: number): Promise<boolean> {
    // Sac plein lâché sur la poubelle : on le jette.
    if (tool === 'sac' && bagFull && isOverBin(pageX, pageY)) {
      setBagFull(false);
      sounds.play('trash');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      say('Hop, à la poubelle ! ✨');
      return true;
    }
    const mess = messUnder(pageX, pageY);
    if (!mess) return false;
    if (tool === 'sac' && mess.kind === 'pipi') {
      say('Pour le pipi, prends le balai 🧹');
      return false;
    }
    if (tool === 'balai' && mess.kind === 'caca') {
      say('Pour le caca, prends un sac 🛍️');
      return false;
    }
    if (tool === 'sac' && bagFull) {
      say('Jette d’abord le sac plein à la poubelle 🗑️');
      return false;
    }
    try {
      const cleaned = await props.onClean(mess.id);
      if (!cleaned) return false;
      sounds.play('swish');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const rect = stageRect.current;
      if (rect) burst(pageX - rect.x, pageY - rect.y, 4, '✨');
      if (tool === 'sac') {
        setBagFull(true);
        say('Ramassé ! Maintenant, à la poubelle 🗑️');
      } else {
        say('Tout propre ✨');
      }
      react('pat');
      speak('Merci ♡');
      return true;
    } catch (e) {
      console.warn('Nettoyage non enregistré', e);
      say('Oups, réessaie 🙈');
      return false;
    }
  }

  const measureBin = () =>
    bin.current?.measureInWindow((x, y, width, height) => {
      binRect.current = { x, y, width, height };
    });

  const measureStage = () =>
    stage.current?.measureInWindow((x, y, width, height) => {
      stageRect.current = { x, y, width, height };
    });

  const favoriteFood = FAVORITE_FOOD[props.species];

  return (
    <View style={styles.wrap}>
      <View ref={stage} style={styles.stage} onLayout={measureStage}>
        <PetScene
          outfit={props.outfit}
          look={props.look}
          traits={props.traits}
          species={props.species}
          mood={props.mood}
          emotion={props.emotion}
          chubby={props.chubby}
          messes={props.messes}
          needs={props.needs}
          sleeping={props.sleeping}
          onRelieve={(kind, x, z) => {
            props.onRelieve(kind, x, z);
            sounds.play(kind === 'caca' ? 'plop' : 'swish');
            speak(kind === 'caca' ? 'Oups… 💩' : 'Oups… 💦');
          }}
          controlsRef={controlsRef}
        />
        {/* calque des gestes (sans enfant) */}
        <View style={StyleSheet.absoluteFill} {...stageHandlers} />
        {/* calque des cœurs : ne capte aucun toucher */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {hearts.map((h) => (
            <Animated.Text
              key={h.id}
              style={[
                styles.heart,
                {
                  left: h.x - 12,
                  top: h.y - 14,
                  opacity: h.progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
                  transform: [
                    { translateY: h.progress.interpolate({ inputRange: [0, 1], outputRange: [0, -90] }) },
                    { scale: h.progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.5, 1.2, 1] }) },
                  ],
                },
              ]}>
              {h.emoji}
            </Animated.Text>
          ))}
          {bubble ? (
            <View
              pointerEvents="none"
              style={[styles.bubbleRoom, { left: bubble.left, top: bubble.bottom - BUBBLE_ROOM, alignItems: bubble.align }]}>
              <View style={styles.bubble}>
                <Text style={styles.bubbleText} numberOfLines={3}>
                  {bubble.text}
                </Text>
              </View>
              <View style={[styles.bubbleTail, { left: bubble.tail }]} />
            </View>
          ) : null}
          {toast ? (
            <View style={styles.toast}>
              <Text style={styles.toastText}>{toast}</Text>
            </View>
          ) : null}
        </View>
        {/* son : activé / coupé */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={soundOn ? 'Couper le son' : 'Activer le son'}
          hitSlop={10}
          onPress={() => setSoundOn((on) => !on)}
          style={styles.soundButton}>
          <Text style={styles.soundIcon}>{soundOn ? '🔊' : '🔇'}</Text>
        </Pressable>
      </View>

      <Text style={styles.hint}>
        Caresse-le du doigt · double-tape pour une pirouette · touche le sol pour l’appeler
      </Text>

      {/* plateau : nourriture (payante) ou entretien */}
      <View style={styles.categories}>
        {(
          [
            ['food', '🍽️ Manger'],
            ['care', '🧹 Entretien'],
            ['gear', '🎀 Équipement'],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: trayTab === id }}
            onPress={() => setTrayTab(id)}
            style={[styles.category, trayTab === id && styles.categoryOn]}>
            <Text style={[styles.categoryText, trayTab === id && styles.categoryTextOn]}>{label}</Text>
          </Pressable>
        ))}
        <Text style={styles.gold}>🪙 {props.gold}</Text>
      </View>
      {trayTab === 'gear' ? (
        <View style={styles.menu}>
          {(props.equipment ?? []).length === 0 ? (
            <Text style={styles.hint}>Rien encore : achetez des tenues et des décos dans la Boutique 🛍️</Text>
          ) : (
            (props.equipment ?? []).map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}${item.equipped ? ', porté' : ''}`}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  props.onToggleItem?.(item.id);
                }}
                style={styles.snackWrap}>
                <View style={[styles.snack, styles.snackSmall, item.equipped && styles.snackFavorite]}>
                  <Text style={[styles.snackEmoji, styles.snackEmojiSmall]}>{item.emoji}</Text>
                </View>
                <Text style={styles.caption}>{item.equipped ? '✓ porté' : 'mettre'}</Text>
              </Pressable>
            ))
          )}
        </View>
      ) : trayTab === 'food' ? (
        <>
          <View style={styles.menu}>
            {props.foods.map((food) => (
              <Draggable
                key={food.id}
                small
                emoji={food.emoji}
                caption={`${food.price}`}
                highlighted={food.id === favoriteFood}
                dimmed={props.gold < food.price}
                onDragStart={() => {
                  measureStage();
                  props.onInteractionChange?.(true);
                }}
                onDrop={(x, y) => {
                  props.onInteractionChange?.(false);
                  return isOverStage(x, y) ? feed(food) : Promise.resolve(false);
                }}
              />
            ))}
          </View>
          <Text style={styles.hint}>
            Glisse un aliment jusqu’à lui : payé s’il le mange · 💖 entouré = son plat préféré
          </Text>
        </>
      ) : (
        <>
      <View style={styles.tray}>
          <Draggable
            emoji={bagFull ? '💩' : '🛍️'}
            highlighted={bagFull}
            onDragStart={() => {
              measureStage();
              measureBin();
              props.onInteractionChange?.(true);
            }}
            onDrop={(x, y) => {
              props.onInteractionChange?.(false);
              return applyTool('sac', x, y);
            }}
          />
          <Draggable
            emoji="🧹"
            highlighted={false}
            onDragStart={() => {
              measureStage();
              props.onInteractionChange?.(true);
            }}
            onDrop={(x, y) => {
              props.onInteractionChange?.(false);
              return applyTool('balai', x, y);
            }}
          />
          <View ref={bin} style={[styles.snack, styles.bin, bagFull && styles.binActive]} onLayout={measureBin}>
            <Text style={styles.snackEmoji}>🗑️</Text>
          </View>
        </View>
        <Text style={styles.hint}>
          {bagFull
            ? 'Sac plein : glisse-le dans la poubelle 🗑️'
            : props.messes.length > 0
              ? 'Un petit accident ! Sac 🛍️ pour le caca, balai 🧹 pour le pipi'
              : 'Sac 🛍️ pour le caca, balai 🧹 pour le pipi'}
        </Text>
        </>
      )}
    </View>
  );
}

/** Objet du plateau qu'on glisse dans la scène (friandise, sac, balai). */
function Draggable(props: {
  emoji: string;
  highlighted: boolean;
  /** Petite pastille (menu) avec une légende (prix) dessous. */
  small?: boolean;
  caption?: string;
  /** Trop cher pour l'instant. */
  dimmed?: boolean;
  onDragStart: () => void;
  /** Résout true si l'objet a servi (mangé, ramassé, jeté…). */
  onDrop: (pageX: number, pageY: number) => Promise<boolean>;
}) {
  const styles = useStyles();
  const [position] = useState(() => new Animated.ValueXY());
  const [scale] = useState(() => new Animated.Value(1));
  const start = useRef({ x: 0, y: 0 });

  function springBack() {
    Animated.parallel([
      Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
    ]).start();
  }

  const handlers = {
    onStartShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      props.onDragStart();
      Haptics.selectionAsync().catch(() => {});
      Animated.spring(scale, { toValue: 1.4, useNativeDriver: true }).start();
    },
    onResponderMove: (e: GestureResponderEvent) => {
      position.setValue({
        x: e.nativeEvent.pageX - start.current.x,
        y: e.nativeEvent.pageY - start.current.y,
      });
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      props.onDrop(e.nativeEvent.pageX, e.nativeEvent.pageY).then((eaten) => {
        if (!eaten) return springBack();
        // A servi : il disparaît, puis revient dans le plateau.
        Animated.timing(scale, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
          position.setValue({ x: 0, y: 0 });
          Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
        });
      });
    },
    onResponderTerminate: () => {
      props.onDrop(-1, -1);
      springBack();
    },
  };

  // La pastille reste dans le plateau : seul l'emoji suit le doigt jusqu'à lui.
  return (
    <View {...handlers} style={[styles.snackWrap, props.dimmed && styles.dimmed]}>
    <View style={[styles.snack, props.small && styles.snackSmall, props.highlighted && styles.snackFavorite]}>
      <Animated.Text
        style={[
          styles.snackEmoji,
          props.small && styles.snackEmojiSmall,
          styles.dragged,
          { transform: [{ translateX: position.x }, { translateY: position.y }, { scale }] },
        ]}>
        {props.emoji}
      </Animated.Text>
    </View>
    {props.caption ? <Text style={styles.caption}>🪙 {props.caption}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: spacing.sm },
  stage: { height: 340, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.cream },
  heart: { position: 'absolute', fontSize: 24 },
  toast: {
    position: 'absolute',
    top: spacing.md,
    alignSelf: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  toastText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  bubbleRoom: {
    position: 'absolute',
    width: BUBBLE_W,
    height: BUBBLE_ROOM,
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: BUBBLE_W,
    minWidth: 44,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  bubbleText: { fontFamily: fonts.extraBold, fontSize: 15, lineHeight: 20, color: colors.ink, textAlign: 'center' },
  bubbleTail: {
    position: 'absolute',
    bottom: -6,
    width: 12,
    height: 12,
    backgroundColor: colors.card,
    transform: [{ rotate: '45deg' }],
  },
  soundButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.9,
  },
  soundIcon: { fontSize: 18 },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  tray: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, zIndex: 10 },
  snack: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  snackFavorite: { borderWidth: 2, borderColor: colors.terracotta },
  snackWrap: { alignItems: 'center', gap: 2 },
  snackSmall: { width: 42, height: 42 },
  snackEmojiSmall: { fontSize: 22 },
  caption: { fontFamily: fonts.bold, fontSize: 10, color: colors.inkSoft },
  dimmed: { opacity: 0.4 },
  menu: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, zIndex: 10 },
  categories: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  category: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.card },
  categoryOn: { backgroundColor: colors.terracotta },
  categoryText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  categoryTextOn: { color: colors.onAccent },
  gold: { marginLeft: 'auto', fontFamily: fonts.extraBold, fontSize: 14, color: colors.ink },
  snackEmoji: { fontSize: 30 },
  // l'emoji tiré passe au-dessus de tout (scène, autres pastilles)
  dragged: { zIndex: 20 },
  bin: { backgroundColor: colors.creamDark },
  binActive: { borderWidth: 2, borderColor: colors.sage, transform: [{ scale: 1.08 }] },
}));
