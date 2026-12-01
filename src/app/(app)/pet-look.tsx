import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { createPetControls, PetScene } from '@/components/pet3d/pet-scene';
import { Button, Screen } from '@/components/ui';
import { useOutfit } from '@/hooks/use-outfit';
import { usePet } from '@/hooks/use-pet';
import { useAuth } from '@/lib/auth';
import { savePetLook, speciesInfo } from '@/lib/pet';
import {
  ACCENT_LABEL,
  EYE_SWATCHES,
  FUR_SWATCHES,
  LOOK_PARTS,
  petColors,
  type LookPart,
  type PetLook,
} from '@/lib/pet-look';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

/** Changer les couleurs du compagnon (pour vous deux) : aperçu 3D en direct, puis « Enregistrer ». */
export default function PetLookScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { pet, look: saved, reload } = usePet(profile?.couple_id);
  const outfit = useOutfit(profile?.couple_id);
  const controlsRef = useRef(createPetControls());
  const [draft, setDraft] = useState<PetLook | null>(null);
  const [part, setPart] = useState<LookPart>('coat');
  const [saving, setSaving] = useState(false);
  const info = speciesInfo(pet?.species);

  if (!pet || !info) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.terracotta} />
      </Screen>
    );
  }

  const look = draft ?? saved;
  const current = petColors(info.id, look);
  const swatches = part === 'eyes' ? EYE_SWATCHES : FUR_SWATCHES;
  const changed = draft !== null && JSON.stringify(draft) !== JSON.stringify(saved);

  function pick(color: string | null) {
    Haptics.selectionAsync().catch(() => {});
    const next: PetLook = { ...look };
    if (color) next[part] = color;
    else delete next[part];
    setDraft(next);
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      await savePetLook(draft);
      await reload();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.back();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Les couleurs n’ont pas pu être enregistrées.');
      setSaving(false);
    }
  }

  return (
    <Screen style={styles.screen}>
      <View style={styles.preview} pointerEvents="none">
        <PetScene
          species={info.id}
          mood="content"
          emotion="heureux"
          chubby={pet.chubby}
          messes={[]}
          needs={{ caca: false, pipi: false }}
          onRelieve={() => {}}
          sleeping={false}
          outfit={outfit}
          look={look}
          controlsRef={controlsRef}
        />
      </View>

      <View style={styles.parts}>
        {LOOK_PARTS.map((p) => {
          const on = p.id === part;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setPart(p.id)}
              style={[styles.part, on && styles.partOn]}>
              <View style={[styles.partDot, { backgroundColor: current[p.id] }]} />
              <Text style={[styles.partText, on && styles.partTextOn]} numberOfLines={1}>
                {p.id === 'accent' ? ACCENT_LABEL[info.id] : p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.swatches}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Couleur d’origine"
          onPress={() => pick(null)}
          style={[styles.swatch, styles.reset, !look[part] && styles.swatchOn]}>
          <Text style={styles.resetText}>↺</Text>
        </Pressable>
        {swatches.map((color) => (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={`Couleur ${color}`}
            onPress={() => pick(color)}
            style={[styles.swatch, { backgroundColor: color }, look[part] === color && styles.swatchOn]}
          />
        ))}
      </ScrollView>

      <Text style={styles.hint}>↺ = couleur d’origine · les couleurs sont les mêmes pour vous deux</Text>
      <Button label="Enregistrer ses couleurs" onPress={save} loading={saving} disabled={!changed} />
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  centered: { justifyContent: 'center' },
  screen: { gap: spacing.sm, paddingTop: spacing.sm },
  flex: { flex: 1 },
  preview: { height: 240, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.creamDark },
  parts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  partOn: { backgroundColor: colors.terracotta },
  partDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.creamDark },
  partText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  partTextOn: { color: colors.onAccent },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingVertical: spacing.xs },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: colors.card },
  swatchOn: { borderColor: colors.terracotta, transform: [{ scale: 1.1 }] },
  reset: { backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.inkSoft, textAlign: 'center' },
}));
