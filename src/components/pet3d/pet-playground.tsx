import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
  type LayoutRectangle,
  type GestureResponderEvent,
  type ViewInstance,
} from 'react-native';

import type { PetSpecies, PetStatus } from '@/lib/pet';
import { colors, fonts, radius, spacing } from '@/theme';

import { createPetControls, PetScene, type PetReaction } from './pet-scene';

/** Friandise préférée de chaque animal (réaction plus forte). */
const FAVORITE: Record<PetSpecies, string> = {
  chat: '🐟',
  renard: '🫐',
  lapin: '🥕',
  panda_roux: '🎋',
  chien: '🦴',
  axolotl: '🦐',
};
const SNACKS = ['🍪', '🍓', '🧁'];

const TAP_MAX_MS = 250;
const LONG_PRESS_MS = 450;
const MOVE_THRESHOLD = 6;

type Heart = { id: number; x: number; y: number; progress: Animated.Value; emoji: string };

/**
 * Le compagnon en 3D, avec qui on joue : glisser pour le faire tourner, toucher pour une caresse,
 * appui long pour un câlin, glisser une friandise sur lui pour le nourrir (pour le plaisir :
 * la jauge ne monte qu'avec vos vrais échanges).
 */
export function PetPlayground(props: {
  species: PetSpecies;
  mood: PetStatus['state'];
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
      x: x + (Math.random() - 0.5) * 70,
      y: y + (Math.random() - 0.5) * 30,
      progress: new Animated.Value(0),
      emoji: i % 3 === 2 ? '✨' : emoji,
    }));
    setHearts((h) => [...h, ...created]);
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

  // Gestes sur la scène (système de « responder » de React Native) :
  // glisser = rotation, tap = caresse, appui long = câlin.
  const gesture = useRef({
    startTime: 0,
    startX: 0,
    startY: 0,
    startRot: 0,
    lastX: 0,
    lastTime: 0,
    moved: false,
    longPressed: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  });

  function endStageGesture() {
    clearTimeout(gesture.current.timer);
    controlsRef.current.dragging = false;
    props.onInteractionChange?.(false);
  }

  const stageHandlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      const g = gesture.current;
      const { pageX, pageY, locationX, locationY, timestamp } = e.nativeEvent;
      Object.assign(g, {
        startTime: timestamp,
        startX: pageX,
        startY: pageY,
        lastX: pageX,
        lastTime: timestamp,
        startRot: controlsRef.current.rotY,
        moved: false,
        longPressed: false,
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
      const { pageX, pageY, timestamp } = e.nativeEvent;
      const dx = pageX - g.startX;
      const dy = pageY - g.startY;
      if (!g.moved && Math.hypot(dx, dy) > MOVE_THRESHOLD) {
        g.moved = true;
        clearTimeout(g.timer);
        c.dragging = true;
      }
      if (g.moved) {
        const vx = (pageX - g.lastX) / Math.max(1, timestamp - g.lastTime); // px/ms
        c.rotY = g.startRot + dx * 0.012;
        c.tilt = Math.max(-0.3, Math.min(0.3, dy * 0.003));
        c.velY = vx * 9;
        g.lastX = pageX;
        g.lastTime = timestamp;
      }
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

  function onSnackDropped(emoji: string, pageX: number, pageY: number): boolean {
    const rect = stageRect.current;
    if (!rect) return false;
    const inside =
      pageX >= rect.x && pageX <= rect.x + rect.width && pageY >= rect.y && pageY <= rect.y + rect.height;
    if (!inside) return false;
    const favorite = emoji === FAVORITE[props.species];
    react('eat');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    burst(rect.width / 2, rect.height * 0.45, favorite ? 8 : 4, favorite ? '💖' : '💛');
    say(favorite ? 'Miam ! C’est sa friandise préférée 😋' : 'Miam 😋');
    return true;
  }

  const measureStage = () =>
    stage.current?.measureInWindow((x, y, width, height) => {
      stageRect.current = { x, y, width, height };
    });

  return (
    <View style={styles.wrap}>
      <View ref={stage} style={styles.stage} onLayout={measureStage}>
        <PetScene species={props.species} mood={props.mood} controlsRef={controlsRef} />
        <View style={StyleSheet.absoluteFill} {...stageHandlers}>
          {hearts.map((h) => (
            <Animated.Text
              key={h.id}
              style={[
                styles.heart,
                {
                  left: h.x - 12,
                  top: h.y - 12,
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
        </View>
        {toast ? (
          <View pointerEvents="none" style={styles.toast}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.hint}>
        Fais-le tourner du doigt, touche-le pour une caresse, appuie longtemps pour un câlin.
      </Text>

      <View style={styles.tray}>
        {[FAVORITE[props.species], ...SNACKS].map((emoji) => (
          <Snack
            key={emoji}
            emoji={emoji}
            onDragStart={() => {
              measureStage();
              props.onInteractionChange?.(true);
            }}
            onDrop={(x, y) => {
              props.onInteractionChange?.(false);
              return onSnackDropped(emoji, x, y);
            }}
          />
        ))}
      </View>
      <Text style={styles.hint}>Glisse une friandise jusqu’à lui 🍪</Text>
    </View>
  );
}

function Snack(props: { emoji: string; onDragStart: () => void; onDrop: (pageX: number, pageY: number) => boolean }) {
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
      const eaten = props.onDrop(e.nativeEvent.pageX, e.nativeEvent.pageY);
      if (eaten) {
        // La friandise « disparaît » dans sa bouche, puis revient dans le plateau.
        Animated.timing(scale, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
          position.setValue({ x: 0, y: 0 });
          Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
        });
      } else {
        springBack();
      }
    },
    onResponderTerminate: () => {
      props.onDrop(-1, -1);
      springBack();
    },
  };

  return (
    <Animated.View
      {...handlers}
      style={[styles.snack, { transform: [{ translateX: position.x }, { translateY: position.y }, { scale }] }]}>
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
  snackEmoji: { fontSize: 30 },
});
