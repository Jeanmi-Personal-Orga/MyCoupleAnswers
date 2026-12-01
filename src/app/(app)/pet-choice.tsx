import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { Body, Screen } from '@/components/ui';
import { usePartner } from '@/hooks/use-partner';
import { usePet } from '@/hooks/use-pet';
import { useAuth } from '@/lib/auth';
import { SPECIES, speciesInfo, votePet, type PetSpecies } from '@/lib/pet';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

export default function PetChoiceScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const { partnerName } = usePartner(profile?.couple_id, profile?.id);
  const { pet, loading, reload } = usePet(profile?.couple_id);
  const [busy, setBusy] = useState<PetSpecies | null>(null);

  // Dès que l'animal est choisi (par son vote ou celui de l'autre), on passe à sa fiche.
  const chosen = speciesInfo(pet?.species);
  useEffect(() => {
    if (chosen) router.dismissTo('/pet');
  }, [chosen]);

  async function onVote(species: PetSpecies) {
    if (busy) return;
    setBusy(species);
    try {
      const result = await votePet(species);
      await reload();
      const info = speciesInfo(result);
      if (info) Alert.alert(`Bienvenue ${info.emoji}`, `Votre compagnon est un ${info.label.toLowerCase()} !`);
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Ton vote n’a pas pu être enregistré. Réessaie dans un instant.');
    } finally {
      setBusy(null);
    }
  }

  if (loading || !pet) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.terracotta} />
      </Screen>
    );
  }

  const tieBreaker = pet.i_break_ties ? 'toi' : partnerName;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Body>
          Chacun vote pour son préféré. Si vous êtes d’accord, c’est lui ! Sinon, c’est {tieBreaker} qui
          tranche (la personne qui a rejoint le couple).
        </Body>
        <Pressable accessibilityRole="button" onPress={() => router.push('/animals')}>
          <Text style={styles.see3d}>👀 Les voir en 3D avant de voter</Text>
        </Pressable>
        <View style={styles.grid}>
          {SPECIES.map((s) => {
            const mine = pet.my_vote === s.id;
            const theirs = pet.partner_vote === s.id;
            return (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityState={{ selected: mine }}
                onPress={() => onVote(s.id)}
                style={({ pressed }) => [
                  styles.tile,
                  mine && styles.tileMine,
                  pressed && styles.tilePressed,
                ]}>
                {busy === s.id ? (
                  <ActivityIndicator color={colors.terracotta} />
                ) : (
                  <Text style={styles.emoji}>{s.emoji}</Text>
                )}
                <Text style={styles.label}>{s.label}</Text>
                {mine || theirs ? (
                  <Text style={styles.vote}>
                    {mine && theirs ? 'Vous deux 💛' : mine ? 'Ton vote' : `Vote de ${partnerName}`}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        {pet.my_vote && !pet.partner_vote ? (
          <Body style={styles.center}>En attente du vote de {partnerName} 🤞 Tu peux encore changer d’avis.</Body>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  see3d: { fontFamily: fonts.bold, fontSize: 16, color: colors.terracotta, textAlign: 'center' },
  centered: { justifyContent: 'center' },
  center: { textAlign: 'center' },
  scroll: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, justifyContent: 'space-between' },
  tile: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  tileMine: { borderColor: colors.terracotta, backgroundColor: colors.cream },
  tilePressed: { transform: [{ scale: 0.97 }] },
  emoji: { fontSize: 56 },
  label: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  vote: { fontFamily: fonts.bold, fontSize: 13, color: colors.terracotta },
}));
