import * as Haptics from 'expo-haptics';
import { router, Tabs } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { GoldBadge } from '@/components/gold-badge';
import { PetCard } from '@/components/pet-card';
import { createPetControls, PetScene } from '@/components/pet3d/pet-scene';
import { Screen } from '@/components/ui';
import { usePet } from '@/hooks/use-pet';
import { useProgress } from '@/hooks/use-progress';
import { useAuth } from '@/lib/auth';
import { SPECIES, speciesInfo, type PetSpecies } from '@/lib/pet';
import {
  buyItem,
  friendlyProgressError,
  SLOTS,
  toggleItem,
  type Outfit,
  type Progress,
  type Slot,
} from '@/lib/progress';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

type ShopEntry = Progress['shop'][number];

/** La tenue « essayée » : celle du moment, avec l'article choisi en plus (sans rien acheter). */
function tryOn(outfit: Outfit, item: ShopEntry | null): Outfit {
  if (!item) return outfit;
  switch (item.slot) {
    case 'tete':
    case 'cou':
    case 'yeux':
      return { ...outfit, [item.slot]: item.id };
    case 'panier':
    case 'lieu':
      return { ...outfit, [item.slot]: item.id };
    case 'deco':
      return outfit.deco.includes(item.id) ? outfit : { ...outfit, deco: [...outfit.deco, item.id] };
    default:
      return outfit;
  }
}

/** Ce que fait le bouton principal pour un article. */
function actionFor(item: ShopEntry, gold: number): { label: string; kind: 'buy' | 'toggle' | 'none' | 'poor' } {
  if (!item.owned) {
    return gold >= item.price
      ? { label: `Acheter · 🪙 ${item.price}`, kind: 'buy' }
      : { label: `Il manque 🪙 ${item.price - gold}`, kind: 'poor' };
  }
  const single = item.slot === 'panier' || item.slot === 'lieu';
  if (item.equipped) {
    if (single) return { label: 'Déjà choisi ✓', kind: 'none' };
    return { label: item.slot === 'deco' ? 'Ranger' : 'Lui enlever', kind: 'toggle' };
  }
  if (single) return { label: 'Choisir', kind: 'toggle' };
  return { label: item.slot === 'deco' ? 'Poser' : 'Lui mettre', kind: 'toggle' };
}

export default function ShopScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { progress, reload } = useProgress(profile?.couple_id, profile?.id);
  const { pet, look } = usePet(profile?.couple_id);
  const controlsRef = useRef(createPetControls());
  const [slot, setSlot] = useState<Slot>('tete');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Espèce de l'aperçu (null = la vôtre). */
  const [trySpecies, setTrySpecies] = useState<PetSpecies | null>(null);
  const info = speciesInfo(pet?.species);

  async function run(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try {
      await action();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await reload();
      if (success) Alert.alert(success);
    } catch (e) {
      Alert.alert('Oups', friendlyProgressError(e));
    } finally {
      setBusy(false);
    }
  }

  if (!progress || !pet || !info) {
    return (
      <Screen style={styles.centered}>
        {/* la boutique habille votre compagnon : il faut d'abord l'avoir choisi */}
        {pet && !info ? <PetCard pet={pet} /> : <ActivityIndicator color={colors.terracotta} />}
      </Screen>
    );
  }

  const items = progress.shop.filter((i) => i.slot === slot);
  const previewSpecies = trySpecies ?? info.id;
  const selected = progress.shop.find((i) => i.id === selectedId) ?? null;
  const action = selected ? actionFor(selected, progress.gold) : null;

  function onAction() {
    if (!selected || !action || !progress) return;
    if (action.kind === 'poor') {
      router.push('/challenges');
      return;
    }
    if (action.kind === 'buy') {
      run(() => buyItem(selected.id), `${selected.emoji} ${selected.name} est à vous deux !`);
      return;
    }
    if (action.kind === 'toggle') run(() => toggleItem(selected.id));
  }

  return (
    <Screen style={styles.screen}>
      {/* l'or est dans l'en-tête (à droite) : plus de place pour la boutique */}
      <Tabs.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerGold}>
              <GoldBadge compact gold={progress.gold} onPress={() => router.push('/challenges')} />
            </View>
          ),
        }}
      />

      {/* aperçu en direct : il essaie l'article touché */}
      <View style={styles.preview} pointerEvents="none">
        <PetScene
          key={previewSpecies}
          species={previewSpecies}
          mood="content"
          emotion="heureux"
          chubby={pet.chubby}
          messes={[]}
          needs={{ caca: false, pipi: false }}
          onRelieve={() => {}}
          sleeping={false}
          outfit={tryOn(progress.outfit, selected)}
          // ses couleurs seulement si c'est votre espèce
          look={previewSpecies === info.id ? look : undefined}
          controlsRef={controlsRef}
        />
        {selected && !selected.owned ? (
          <View style={styles.tryBadge}>
            <Text style={styles.tryText}>👀 Essayage</Text>
          </View>
        ) : null}
      </View>

      {/* essayer sur un autre animal (juste pour voir) */}
      <View style={styles.species}>
        {SPECIES.map((sp) => (
          <Pressable
            key={sp.id}
            accessibilityRole="button"
            accessibilityLabel={`Essayer sur : ${sp.label}`}
            onPress={() => setTrySpecies(sp.id === info.id ? null : sp.id)}
            style={[styles.speciesDot, sp.id === previewSpecies && styles.speciesDotOn]}>
            <Text style={styles.speciesEmoji}>{sp.emoji}</Text>
          </Pressable>
        ))}
      </View>

      {/* catégories : toujours visibles, en grille */}
      <View style={styles.categories}>
        {SLOTS.map((s) => {
          const on = slot === s.id;
          return (
            <Pressable
              key={s.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setSlot(s.id);
                setSelectedId(null);
              }}
              style={[styles.category, on && styles.categoryOn]}>
              <Text style={[styles.categoryText, on && styles.categoryTextOn]}>
                {s.emoji} {s.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {items.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.owned ? 'à vous' : `${item.price} pièces`}`}
              onPress={() => setSelectedId(isSelected ? null : item.id)}
              style={({ pressed }) => [
                styles.item,
                item.equipped && styles.itemEquipped,
                isSelected && styles.itemSelected,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.itemEmoji}>{item.emoji}</Text>
              <Text style={styles.itemName} numberOfLines={2}>
                {item.name}
              </Text>
              <Text
                style={[styles.itemState, !item.owned && progress.gold < item.price && styles.itemStateMuted]}>
                {item.equipped ? '✓ Porté' : item.owned ? 'À vous' : `🪙 ${item.price}`}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* fiche de l'article touché : acheter, mettre, enlever */}
      {selected && action ? (
        <View style={styles.sheet}>
          <Text style={styles.sheetEmoji}>{selected.emoji}</Text>
          <View style={styles.flex}>
            <Text style={styles.sheetName}>{selected.name}</Text>
            <Text style={styles.sheetHint}>
              {selected.owned ? 'À vous deux' : action.kind === 'poor' ? 'Relevez des défis pour en gagner' : 'Il l’essaie au-dessus 👆'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={busy || action.kind === 'none'}
            onPress={onAction}
            style={({ pressed }) => [
              styles.sheetButton,
              action.kind === 'poor' && styles.sheetButtonPoor,
              action.kind === 'none' && styles.sheetButtonNone,
              pressed && styles.pressed,
            ]}>
            {busy ? (
              <ActivityIndicator color={colors.onAccent} />
            ) : (
              <Text style={[styles.sheetButtonText, action.kind === 'none' && styles.sheetButtonTextNone]}>
                {action.label}
              </Text>
            )}
          </Pressable>
        </View>
      ) : (
        <Text style={styles.small}>Touche un article pour le lui faire essayer ✨</Text>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  centered: { justifyContent: 'center' },
  screen: { gap: spacing.sm, paddingTop: spacing.sm },
  flex: { flex: 1 },
  headerGold: { marginRight: spacing.md },
  preview: { height: 210, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.creamDark },
  tryBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  tryText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  species: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  speciesDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.card,
  },
  speciesDotOn: { borderColor: colors.terracotta },
  speciesEmoji: { fontSize: 17 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  category: {
    width: '32.5%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  categoryOn: { backgroundColor: colors.terracotta },
  categoryText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  categoryTextOn: { color: colors.onAccent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingBottom: spacing.sm },
  item: {
    width: '31.5%',
    minHeight: 112,
    padding: spacing.sm,
    gap: 4,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  itemEquipped: { backgroundColor: colors.sageLight, borderColor: colors.sageLight },
  itemSelected: { borderColor: colors.terracotta },
  itemEmoji: { fontSize: 30 },
  itemName: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, textAlign: 'center' },
  itemState: { fontFamily: fonts.extraBold, fontSize: 13, color: colors.terracotta },
  itemStateMuted: { color: colors.inkSoft },
  pressed: { opacity: 0.7 },
  sheet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.terracotta,
  },
  sheetEmoji: { fontSize: 22 },
  sheetName: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.ink },
  sheetHint: { fontFamily: fonts.regular, fontSize: 12, color: colors.inkSoft },
  sheetButton: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    minHeight: 28,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.terracotta,
  },
  sheetButtonPoor: { backgroundColor: colors.sage },
  sheetButtonNone: { backgroundColor: colors.creamDark },
  sheetButtonText: { fontFamily: fonts.extraBold, fontSize: 12, color: colors.onAccent },
  sheetButtonTextNone: { color: colors.inkSoft },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
}));
