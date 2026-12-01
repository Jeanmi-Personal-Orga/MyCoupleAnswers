import { router, Tabs } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldBadge } from '@/components/gold-badge';
import { PetCard } from '@/components/pet-card';
import { StatBars } from '@/components/stat-bars';
import { traitsOf } from '@/lib/traits';
import { PetPlayground } from '@/components/pet3d/pet-playground';
import { Card, Screen } from '@/components/ui';
import { useOutfit } from '@/hooks/use-outfit';
import { useProgress } from '@/hooks/use-progress';
import { feedFood, fetchFoods, type FoodItem } from '@/lib/food';
import { toggleItem } from '@/lib/progress';
import { usePet } from '@/hooks/use-pet';
import { useAuth } from '@/lib/auth';
import {
  cleanMess,
  currentEmotion,
  EXHAUSTED,
  isNapping,
  moodTier,
  petStats,
  petCuddled,
  petNap,
  petPlay,
  petWake,
  relieve,
  renamePet,
  speciesInfo,
  type MessKind,
} from '@/lib/pet';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

export default function PetScreen() {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { pet, messes, look, traits, loading, reload } = usePet(profile?.couple_id);
  const outfit = useOutfit(profile?.couple_id);
  const lastCuddleSaved = useRef(0);
  // Colère passagère quand on l'embête trop (20 s, propre à ce téléphone).
  const [annoyed, setAnnoyed] = useState(false);
  const annoyedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function onAnnoyed() {
    setAnnoyed(true);
    clearTimeout(annoyedTimer.current);
    annoyedTimer.current = setTimeout(() => setAnnoyed(false), 20_000);
  }
  function onCalmed() {
    clearTimeout(annoyedTimer.current);
    setAnnoyed(false);
  }

  // Fatigue : l'effort des jeux est cumulé puis envoyé toutes les 15 s (et en quittant).
  const effort = useRef(0);
  function onEffort(points: number) {
    effort.current += points;
  }
  useEffect(() => {
    const flush = () => {
      if (effort.current <= 0) return;
      const points = effort.current;
      effort.current = 0;
      petPlay(points).catch((e) => console.warn('Fatigue non enregistrée', e));
    };
    const timer = setInterval(flush, 15_000);
    return () => {
      clearInterval(timer);
      flush();
    };
  }, []);

  function onWake() {
    petWake()
      .then(reload)
      .catch((e) => console.warn('Réveil non enregistré', e));
  }

  // Épuisé (ou la nuit), il part faire la sieste tout seul — une demande à la fois.
  const napAsked = useRef(false);
  const sleeping = !!pet && isNapping(pet);
  const night = new Date().getHours() >= 22 || new Date().getHours() < 7;
  const wantsNap = !!pet && !sleeping && (pet.tiredness >= EXHAUSTED || (night && pet.tiredness >= 10));
  useEffect(() => {
    if (!wantsNap || napAsked.current) return;
    napAsked.current = true;
    petNap()
      .then(reload)
      .catch((e) => console.warn('Sieste non enregistrée', e))
      .finally(() => {
        napAsked.current = false;
      });
  }, [wantsNap, reload]);
  const [name, setName] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const info = speciesInfo(pet?.species);


  async function saveName() {
    if (name === null || name.trim() === (pet?.name ?? '')) return;
    try {
      await renamePet(name);
      await reload();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Le nom n’a pas pu être enregistré.');
    } finally {
      setName(null);
    }
  }

  // Menu (payant) : chargé une fois ; l'or du pot commun vient des défis.
  const [foods, setFoods] = useState<FoodItem[]>([]);
  useEffect(() => {
    fetchFoods()
      .then(setFoods)
      .catch((e) => console.warn('Menu indisponible', e));
  }, []);
  const { progress, reload: reloadGold } = useProgress(profile?.couple_id, profile?.id);

  // Équipement : ce que vous avez acheté, à mettre / enlever d'un toucher
  const equipment = (progress?.shop ?? []).filter((item) => item.owned && item.price > 0);
  async function onToggleItem(id: string) {
    try {
      await toggleItem(id);
      await reloadGold();
    } catch (e) {
      console.warn('Équipement non changé', e);
    }
  }

  async function onFeed(food: FoodItem) {
    const result = await feedFood(food.id);
    reload();
    reloadGold();
    return result;
  }

  async function onRelieve(kind: MessKind, x: number, z: number) {
    try {
      await relieve(kind, x, z);
    } catch (e) {
      console.warn('Besoin non enregistré', e);
    }
    reload();
  }

  async function onClean(id: string) {
    const cleaned = await cleanMess(id);
    reload();
    return cleaned;
  }

  // Un câlin compte au plus une fois par minute (« il réclame des câlins » se calme pour les deux).
  function onCuddle() {
    if (Date.now() - lastCuddleSaved.current < 60_000) return;
    lastCuddleSaved.current = Date.now();
    petCuddled()
      .then(reload)
      .catch((e) => console.warn('Câlin non enregistré', e));
  }

  if (!pet || !info) {
    return (
      <Screen edges={['left', 'right']} style={styles.centered}>
        {/* pas encore choisi : la carte invite à voter */}
        {pet && !loading ? <PetCard pet={pet} /> : <ActivityIndicator color={colors.terracotta} />}
      </Screen>
    );
  }

  const tier = moodTier(pet);
  const emotion = currentEmotion(pet, messes, new Date(), annoyed);

  return (
    <Screen edges={['left', 'right']}>
      <Tabs.Screen
        options={{
          // en-tête minimal : ⓘ à gauche, l'or à droite, plus de place pour lui
          headerStyle: { backgroundColor: colors.cream, height: insets.top + 24 },
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Comment ça marche"
              hitSlop={12}
              onPress={() => router.push('/pet-info')}
              style={[styles.infoButton, styles.headerLeft]}>
              <Text style={styles.infoText}>i</Text>
            </Pressable>
          ),
          headerRight: () => (
            <View style={styles.headerRight}>
              <GoldBadge compact gold={progress?.gold ?? 0} onPress={() => router.push('/shop')} />
            </View>
          ),
        }}
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!playing}>
        <PetPlayground
          species={info.id}
          mood={tier.id}
          emotion={emotion.id}
          chubby={pet.chubby}
          messes={messes}
          needs={{ caca: pet.poop_due, pipi: pet.pee_due }}
          onFeed={onFeed}
          foods={foods}
          gold={progress?.gold ?? 0}
          equipment={equipment}
          onToggleItem={onToggleItem}
          onRelieve={onRelieve}
          onClean={onClean}
          onCuddle={onCuddle}
          onAnnoyed={onAnnoyed}
          onCalmed={onCalmed}
          calmable={annoyed}
          sleeping={sleeping}
          onWake={onWake}
          onEffort={onEffort}
          onInteractionChange={setPlaying}
          outfit={outfit}
          look={look}
          traits={traits}
        />

        <TextInput
          value={name ?? pet.name ?? ''}
          onChangeText={setName}
          onEndEditing={saveName}
          placeholder={`Donne-lui un nom (${info.label})`}
          placeholderTextColor={colors.inkSoft}
          maxLength={30}
          returnKeyType="done"
          style={styles.name}
        />

        {/* son caractère (tiré au hasard quand vous l'avez choisi) */}
        {traits.length > 0 ? (
          <View style={styles.traits}>
            {traitsOf(traits).map((trait) => (
              <Pressable
                key={trait.label}
                accessibilityRole="button"
                onPress={() => Alert.alert(`${trait.emoji} ${trait.label}`, trait.text)}
                style={styles.trait}>
                <Text style={styles.traitText}>
                  {trait.emoji} {trait.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.shortcuts}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/pet-look')}
            style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
            <Text style={styles.shortcutText}>🎨 Ses couleurs</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/animals')}
            style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
            <Text style={styles.shortcutText}>🐾 Les animaux</Text>
          </Pressable>
        </View>

        <Card>
          <View style={styles.row}>
            <Text style={styles.label}>Ses jauges</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/pet-info')} hitSlop={8}>
              <Text style={styles.value}>ⓘ</Text>
            </Pressable>
          </View>
          {/* émotion du moment et série, en une ligne chacune */}
          <Text style={styles.emotion}>
            {emotion.emoji} {emotion.label} <Text style={styles.hint}>· {emotion.text}</Text>
          </Text>
          <StatBars stats={petStats(pet, messes, new Date())} />
          <Text style={styles.hint}>
            ⭐ Série « vous deux » : {pet.streak} jour{pet.streak > 1 ? 's' : ''}
            {pet.both_today ? ' · vous avez tous les deux donné signe de vie ✨' : ' · envoyez-vous chacun quelque chose'}
          </Text>
        </Card>

        <Pressable onPress={() => router.push('/pet-info')}>
          <Text style={styles.link}>Comment le rendre heureux ? ⓘ</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  centered: { justifyContent: 'center' },
  scroll: { gap: spacing.md, paddingBottom: spacing.lg },
  name: {
    alignSelf: 'center',
    fontFamily: fonts.extraBold,
    fontSize: 26,
    color: colors.ink,
    textAlign: 'center',
    minWidth: 200,
    paddingVertical: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: colors.creamDark,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  value: { fontFamily: fonts.bold, fontSize: 15, color: colors.terracotta },
  hint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  emotion: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  link: { fontFamily: fonts.bold, fontSize: 15, color: colors.terracotta, textAlign: 'center' },
  traits: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  trait: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.sageLight,
  },
  traitText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  shortcuts: { flexDirection: 'row', gap: spacing.sm },
  shortcut: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  shortcutText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  pressed: { opacity: 0.7 },
  headerLeft: { marginLeft: spacing.md },
  headerRight: { marginRight: spacing.md },
  infoButton: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { fontFamily: fonts.extraBold, fontSize: 11, lineHeight: 14, color: colors.terracotta },
}));
