import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Alert, Linking, Pressable, Text, View } from 'react-native';

import { Body, Screen } from '@/components/ui';
import { fonts, makeStyles, radius, spacing } from '@/theme';

type Action = {
  emoji: string;
  label: string;
  onPress?: () => void; // absent = bientôt disponible
};

function openPhotoPreview(result: ImagePicker.ImagePickerResult) {
  if (result.canceled) return;
  const asset = result.assets[0];
  router.push({
    pathname: '/photo',
    params: { uri: asset.uri, width: String(asset.width), height: String(asset.height) },
  });
}

async function takePhoto() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      'Appareil photo bloqué',
      'Autorise l’accès à l’appareil photo dans les Réglages pour envoyer une photo.',
      [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Ouvrir les Réglages', onPress: () => Linking.openSettings() },
      ],
    );
    return;
  }
  openPhotoPreview(await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 1 }));
}

async function pickPhoto() {
  // Le sélecteur iOS ne demande pas d'autorisation : il ne donne accès qu'à la photo choisie.
  openPhotoPreview(await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 1 }));
}

// Cible du tap sur le widget (mycoupleanswers:///send).
export default function SendScreen() {
  const styles = useStyles();
  const actions: Action[] = [
    { emoji: '📷', label: 'Appareil photo', onPress: takePhoto },
    { emoji: '🖼️', label: 'Galerie', onPress: pickPhoto },
    { emoji: '✍️', label: 'Un mot', onPress: () => router.push('/note') },
    { emoji: '🎵', label: 'Musique', onPress: () => router.push('/music') },
  ];

  return (
    <Screen>
      <Body>Qu’est-ce que tu veux lui envoyer ?</Body>
      <View style={styles.grid}>
        {actions.map((action) => (
          <BigButton key={action.label} {...action} />
        ))}
      </View>
    </Screen>
  );
}

function BigButton({ emoji, label, onPress }: Action) {
  const styles = useStyles();
  const soon = !onPress;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: soon }}
      disabled={soon}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, soon && styles.tileSoon, pressed && styles.tilePressed]}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.label}>{label}</Text>
      {soon ? <Text style={styles.soon}>Bientôt</Text> : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    shadowColor: colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  tileSoon: { opacity: 0.5 },
  tilePressed: { transform: [{ scale: 0.97 }], backgroundColor: colors.creamDark },
  emoji: { fontSize: 48 },
  label: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  soon: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
}));
