import { router, Tabs } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { MoodHearts, PetCard } from '@/components/pet-card';
import { StatBars } from '@/components/stat-bars';
import { PetPlayground } from '@/components/pet3d/pet-playground';
import { Card, Screen } from '@/components/ui';
import { useOutfit } from '@/hooks/use-outfit';
import { usePet } from '@/hooks/use-pet';
import { useAuth } from '@/lib/auth';
import {
  chubbyTier,
  cleanMess,
  currentEmotion,
  energyText,
  EXHAUSTED,
  giveTreat,
  isNapping,
  moodText,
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
  type TreatKind,
} from '@/lib/pet';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

export default function PetScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { pet, messes, look, loading, reload } = usePet(profile?.couple_id);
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

  async function onTreat(kind: TreatKind) {
    const result = await giveTreat(kind);
    reload();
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
      <Screen style={styles.centered}>
        {/* pas encore choisi : la carte invite à voter */}
        {pet && !loading ? <PetCard pet={pet} /> : <ActivityIndicator color={colors.terracotta} />}
      </Screen>
    );
  }

  const petName = pet.name || info.label;
  const tier = moodTier(pet);
  const roundness = chubbyTier(pet.chubby);
  const emotion = currentEmotion(pet, messes, new Date(), annoyed);
  const energy = energyText(pet);

  return (
    <Screen>
      <Tabs.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Comment ça marche"
              hitSlop={12}
              onPress={() => router.push('/pet-info')}
              style={styles.infoButton}>
              <Text style={styles.infoText}>i</Text>
            </Pressable>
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
          onTreat={onTreat}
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
          <StatBars stats={petStats(pet, messes, new Date())} />
        </Card>

        <Card>
          <View style={styles.row}>
            <Text style={styles.label}>Émotion du moment</Text>
            <Text style={styles.value}>
              {emotion.emoji} {emotion.label}
            </Text>
          </View>
          <Text style={styles.hint}>{emotion.text}</Text>
        </Card>

        <Card>
          <View style={styles.row}>
            <Text style={styles.label}>Humeur</Text>
            <Text style={styles.value}>{tier.label}</Text>
          </View>
          <MoodHearts pet={pet} size={22} />
          <Text style={styles.hint}>{moodText(pet, petName)}</Text>
        </Card>

        <Card>
          <View style={styles.row}>
            <Text style={styles.label}>Énergie</Text>
            <Text style={styles.value}>{energy.label}</Text>
          </View>
          <Text style={styles.hint}>{energy.text}</Text>
        </Card>

        <Card>
          <View style={styles.row}>
            <Text style={styles.label}>Rondeur</Text>
            <Text style={styles.value}>{roundness.label}</Text>
          </View>
          <Text style={styles.hint}>{roundness.text}</Text>
        </Card>

        <Card>
          <View style={styles.row}>
            <Text style={styles.label}>Série « vous deux »</Text>
            <Text style={styles.value}>⭐ {pet.streak} jour{pet.streak > 1 ? 's' : ''}</Text>
          </View>
          <Text style={styles.hint}>
            {pet.both_today
              ? 'Vous avez tous les deux donné signe de vie aujourd’hui ✨'
              : 'Envoyez-vous chacun quelque chose aujourd’hui pour gagner une étoile.'}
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
  hint: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  link: { fontFamily: fonts.bold, fontSize: 15, color: colors.terracotta, textAlign: 'center' },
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
  infoButton: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.terracotta },
}));
