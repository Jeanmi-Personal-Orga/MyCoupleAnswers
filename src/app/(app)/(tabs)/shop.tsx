import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { GoldBadge } from '@/components/gold-badge';
import { PetCard } from '@/components/pet-card';
import { createPetControls, PetScene } from '@/components/pet3d/pet-scene';
import { Screen } from '@/components/ui';
import { usePet } from '@/hooks/use-pet';
import { useProgress } from '@/hooks/use-progress';
import { useAuth } from '@/lib/auth';
import { speciesInfo } from '@/lib/pet';
import { buyItem, friendlyProgressError, SLOTS, toggleItem, type Progress, type Slot } from '@/lib/progress';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

type ShopEntry = Progress['shop'][number];

export default function ShopScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { progress, reload } = useProgress(profile?.couple_id, profile?.id);
  const { pet } = usePet(profile?.couple_id);
  const controlsRef = useRef(createPetControls());
  const [slot, setSlot] = useState<Slot>('tete');
  const [busy, setBusy] = useState<string | null>(null);
  const info = speciesInfo(pet?.species);

  async function run(id: string, action: () => Promise<unknown>) {
    setBusy(id);
    try {
      await action();
      Haptics.selectionAsync().catch(() => {});
      await reload();
    } catch (e) {
      Alert.alert('Oups', friendlyProgressError(e));
    } finally {
      setBusy(null);
    }
  }

  function onPressItem(item: ShopEntry) {
    if (!progress) return;
    if (item.owned) {
      // panier et lieu : on en choisit un autre, on ne l'enlève pas
      if (item.equipped && (item.slot === 'panier' || item.slot === 'lieu')) return;
      run(item.id, () => toggleItem(item.id));
      return;
    }
    if (progress.gold < item.price) {
      Alert.alert(
        'Pas encore assez d’or',
        `Il vous manque ${item.price - progress.gold} 🪙. Relevez les défis du jour pour en gagner !`,
        [
          { text: 'Plus tard', style: 'cancel' },
          { text: 'Voir les défis', onPress: () => router.push('/challenges') },
        ],
      );
      return;
    }
    Alert.alert(`${item.emoji} ${item.name}`, `L’acheter pour ${item.price} 🪙 ? Il sera à vous deux.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Acheter', onPress: () => run(item.id, () => buyItem(item.id)) },
    ]);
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

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Boutique</Text>
        <GoldBadge gold={progress.gold} onPress={() => router.push('/challenges')} />
      </View>

      {/* aperçu en direct : il essaie ce que vous achetez */}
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
          outfit={progress.outfit}
          controlsRef={controlsRef}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {SLOTS.map((s) => (
          <Pressable
            key={s.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: slot === s.id }}
            onPress={() => setSlot(s.id)}
            style={[styles.tab, slot === s.id && styles.tabActive]}>
            <Text style={[styles.tabText, slot === s.id && styles.tabTextActive]}>
              {s.emoji} {s.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {items.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => onPressItem(item)}
            disabled={busy !== null}
            style={({ pressed }) => [styles.item, item.equipped && styles.itemOn, pressed && styles.pressed]}>
            <Text style={styles.itemEmoji}>{item.emoji}</Text>
            <Text style={styles.itemName} numberOfLines={2}>
              {item.name}
            </Text>
            {busy === item.id ? (
              <ActivityIndicator color={colors.terracotta} />
            ) : (
              <Text style={[styles.itemState, !item.owned && progress.gold < item.price && styles.tooExpensive]}>
                {item.equipped
                  ? item.slot === 'panier' || item.slot === 'lieu'
                    ? 'Choisi ✓'
                    : 'Porté ✓'
                  : item.owned
                    ? item.slot === 'deco'
                      ? 'Poser'
                      : item.slot === 'panier' || item.slot === 'lieu'
                        ? 'Choisir'
                        : 'Mettre'
                    : `🪙 ${item.price}`}
              </Text>
            )}
          </Pressable>
        ))}
      </ScrollView>
      <Text style={styles.small}>
        {slot === 'deco'
          ? 'Les décorations se cumulent. Touchez-en une posée pour la ranger.'
          : slot === 'panier' || slot === 'lieu'
            ? 'Un seul à la fois : touchez-en un autre pour changer.'
            : 'Touchez un article porté pour le lui enlever.'}
      </Text>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  centered: { justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.extraBold, fontSize: 28, color: colors.ink },
  preview: { height: 230, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.creamDark },
  tabs: { gap: spacing.sm, paddingVertical: 2 },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  tabActive: { backgroundColor: colors.terracotta },
  tabText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  tabTextActive: { color: colors.onAccent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingBottom: spacing.md },
  item: {
    width: '31.5%',
    minHeight: 120,
    padding: spacing.sm,
    gap: 4,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  itemOn: { borderColor: colors.sage, backgroundColor: colors.sageLight },
  itemEmoji: { fontSize: 32 },
  itemName: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, textAlign: 'center' },
  itemState: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.terracotta },
  tooExpensive: { color: colors.inkSoft },
  pressed: { opacity: 0.7 },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
}));
