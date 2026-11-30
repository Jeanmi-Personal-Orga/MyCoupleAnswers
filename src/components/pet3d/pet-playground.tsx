import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutRectangle,
  type ViewInstance,
} from 'react-native';

import type { MoodTier, PetSpecies, TreatKind } from '@/lib/pet';
import { colors, fonts, radius, spacing } from '@/theme';

import { createPetControls, PetScene, type PetReaction } from './pet-scene';

/** Friandise préférée de chaque animal. */
const FAVORITE: Record<PetSpecies, string> = {
  chat: '🐟',
  renard: '🫐',
  lapin: '🥕',
  panda_roux: '🎋',
  chien: '🦴',
  axolotl: '🦐',
};
const SNACKS: { emoji: string; kind: TreatKind }[] = [
  { emoji: '🍪', kind: 'sucre' },
  { emoji: '🧁', kind: 'sucre' },
  { emoji: '🍓', kind: 'fruit' },
];

const TAP_MAX_MS = 250;
const LONG_PRESS_MS = 500;
const MOVE_THRESHOLD = 6;
/** Distance parcourue sous le doigt entre deux cœurs pendant une caresse. */
const CARESS_HEART_EVERY_PX = 45;

type Heart = { id: number; x: number; y: number; progress: Animated.Value; emoji: string };

/**
 * Le compagnon en 3D, avec qui on joue :
 * - caresser : glisser le doigt sur lui ;
 * - le faire tourner : glisser sur les côtés de la scène ;
 * - câlin : appui long ; petite tape : toucher bref ;
 * - friandise : la glisser jusqu'à lui (le fait grossir, n'affecte pas son humeur).
 */
export function PetPlayground(props: {
  species: PetSpecies;
  mood: MoodTier['id'];
  chubby: number;
  /** Donne la friandise côté serveur ; refused = il n'a plus faim. */
  onTreat: (kind: TreatKind) => Promise<{ refused: boolean }>;
  /** Prévient le parent pour bloquer le défilement pendant qu'on joue. */
  onInteractionChange?: (active: boolean) => void;
}) {
  const controlsRef = useRef(createPetControls());
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [toast, setToast] = useState<string | null>(null);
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

  function say(message: string) {
    setToast(message);
    setTimeout(() => setToast((m) => (m === message ? null : m)), 1800);
  }

  // ---------------------------------------------------------------------------
  // Gestes sur la scène. Le calque des gestes n'a pas d'enfant : locationX/Y sont
  // donc toujours relatifs à la scène (les cœurs sont dans un calque à part).
  // ---------------------------------------------------------------------------
  const gesture = useRef({
    mode: 'none' as 'none' | 'caress' | 'rotate',
    width: 1,
    height: 1,
    startTime: 0,
    startX: 0,
    startY: 0,
    startRot: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    travelled: 0,
    moved: false,
    longPressed: false,
    purred: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  });

  function endStageGesture() {
    clearTimeout(gesture.current.timer);
    controlsRef.current.dragging = false;
    controlsRef.current.caressing = false;
    props.onInteractionChange?.(false);
  }

  /** L'animal occupe le centre de la scène : c'est là qu'on le caresse. */
  function isOnPet(x: number, y: number, width: number, height: number) {
    return Math.abs(x - width / 2) < width * 0.24 && y > height * 0.12 && y < height * 0.9;
  }

  const stageHandlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onLayout: (e: { nativeEvent: { layout: LayoutRectangle } }) => {
      gesture.current.width = e.nativeEvent.layout.width;
      gesture.current.height = e.nativeEvent.layout.height;
    },
    onResponderGrant: (e: GestureResponderEvent) => {
      const g = gesture.current;
      const { locationX, locationY, timestamp } = e.nativeEvent;
      Object.assign(g, {
        mode: isOnPet(locationX, locationY, g.width, g.height) ? 'caress' : 'rotate',
        startTime: timestamp,
        startX: locationX,
        startY: locationY,
        lastX: locationX,
        lastY: locationY,
        lastTime: timestamp,
        startRot: controlsRef.current.rotY,
        travelled: 0,
        moved: false,
        longPressed: false,
        purred: false,
      });
      controlsRef.current.velY = 0;
      props.onInteractionChange?.(true);
      g.timer = setTimeout(() => {
        if (g.moved) return;
        g.longPressed = true;
        react('love');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        burst(locationX, locationY, 7, '💕');
        say('Gros câlin 🤗');
      }, LONG_PRESS_MS);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const g = gesture.current;
      const c = controlsRef.current;
      const { locationX, locationY, timestamp } = e.nativeEvent;
      const dx = locationX - g.startX;
      const dy = locationY - g.startY;
      if (!g.moved && Math.hypot(dx, dy) > MOVE_THRESHOLD) {
        g.moved = true;
        clearTimeout(g.timer);
        if (g.mode === 'rotate') c.dragging = true;
        else c.caressing = true;
      }
      if (!g.moved) return;

      if (g.mode === 'rotate') {
        const vx = (locationX - g.lastX) / Math.max(1, timestamp - g.lastTime); // px/ms
        c.rotY = g.startRot + dx * 0.012;
        c.tilt = Math.max(-0.3, Math.min(0.3, dy * 0.003));
        c.velY = vx * 9;
      } else {
        // Caresse : un cœur et une petite vibration régulièrement le long du geste.
        g.travelled += Math.hypot(locationX - g.lastX, locationY - g.lastY);
        if (g.travelled >= CARESS_HEART_EVERY_PX) {
          g.travelled = 0;
          burst(locationX, locationY, 1);
          Haptics.selectionAsync().catch(() => {});
        }
        if (!g.purred) {
          g.purred = true;
          say('Il adore ça 😌');
        }
      }
      g.lastX = locationX;
      g.lastY = locationY;
      g.lastTime = timestamp;
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      const g = gesture.current;
      endStageGesture();
      if (!g.moved && !g.longPressed && e.nativeEvent.timestamp - g.startTime < TAP_MAX_MS) {
        react('pat');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        burst(e.nativeEvent.locationX, e.nativeEvent.locationY, 3);
      }
    },
    onResponderTerminate: endStageGesture,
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

  async function feed(kind: TreatKind, favorite: boolean): Promise<boolean> {
    const rect = stageRect.current;
    const cx = (rect?.width ?? 300) / 2;
    const cy = (rect?.height ?? 340) * 0.45;
    try {
      const { refused } = await props.onTreat(kind);
      if (refused) {
        react('refuse');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        say('Il n’a plus faim 🙅 Laisse-le digérer');
        return false;
      }
      react('eat');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      burst(cx, cy, favorite ? 8 : 4, favorite ? '💖' : '💛');
      say(favorite ? 'Miam ! C’est sa friandise préférée 😋' : kind === 'sucre' ? 'Miam… ça fait grossir 😋' : 'Miam 😋');
      return true;
    } catch (e) {
      console.warn('Friandise non enregistrée', e);
      say('Oups, réessaie 🙈');
      return false;
    }
  }

  const measureStage = () =>
    stage.current?.measureInWindow((x, y, width, height) => {
      stageRect.current = { x, y, width, height };
    });

  const favorite = FAVORITE[props.species];
  const tray: { emoji: string; kind: TreatKind; favorite: boolean }[] = [
    { emoji: favorite, kind: 'favori', favorite: true },
    ...SNACKS.map((s) => ({ ...s, favorite: false })),
  ];

  return (
    <View style={styles.wrap}>
      <View ref={stage} style={styles.stage} onLayout={measureStage}>
        <PetScene species={props.species} mood={props.mood} chubby={props.chubby} controlsRef={controlsRef} />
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
          {toast ? (
            <View style={styles.toast}>
              <Text style={styles.toastText}>{toast}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <Text style={styles.hint}>
        Caresse-le du doigt · glisse sur les côtés pour le faire tourner · appui long pour un câlin
      </Text>

      <View style={styles.tray}>
        {tray.map((t) => (
          <Snack
            key={t.emoji}
            emoji={t.emoji}
            favorite={t.favorite}
            onDragStart={() => {
              measureStage();
              props.onInteractionChange?.(true);
            }}
            onDrop={(x, y) => {
              props.onInteractionChange?.(false);
              return isOverStage(x, y) ? feed(t.kind, t.favorite) : Promise.resolve(false);
            }}
          />
        ))}
      </View>
      <Text style={styles.hint}>Glisse une friandise jusqu’à lui (ça le fait grossir 🍪)</Text>
    </View>
  );
}

function Snack(props: {
  emoji: string;
  favorite: boolean;
  onDragStart: () => void;
  /** Résout true si la friandise a été mangée. */
  onDrop: (pageX: number, pageY: number) => Promise<boolean>;
}) {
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
        // Mangée : elle disparaît, puis une nouvelle revient dans le plateau.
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

  return (
    <Animated.View
      {...handlers}
      style={[
        styles.snack,
        props.favorite && styles.snackFavorite,
        { transform: [{ translateX: position.x }, { translateY: position.y }, { scale }] },
      ]}>
      <Text style={styles.snackEmoji}>{props.emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  stage: { height: 340, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.cream },
  heart: { position: 'absolute', fontSize: 24 },
  toast: {
    position: 'absolute',
    top: spacing.md,
    alignSelf: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  toastText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  tray: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, zIndex: 10 },
  snack: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  snackFavorite: { borderWidth: 2, borderColor: colors.terracotta },
  snackEmoji: { fontSize: 30 },
});
