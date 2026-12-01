import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Alert, Linking } from 'react-native';

// Choisir ou prendre une photo, puis l'aperçu avec légende (/photo) avant l'envoi.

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
    Alert.alert('Appareil photo bloqué', 'Autorise l’accès à l’appareil photo dans les Réglages pour envoyer une photo.', [
      { text: 'Plus tard', style: 'cancel' },
      { text: 'Ouvrir les Réglages', onPress: () => Linking.openSettings() },
    ]);
    return;
  }
  openPhotoPreview(await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 1 }));
}

async function pickPhoto() {
  openPhotoPreview(await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 1 }));
}

export function choosePhoto() {
  Alert.alert('Envoyer une photo', undefined, [
    { text: '📷 Prendre une photo', onPress: () => takePhoto() },
    { text: '🖼️ Choisir dans la galerie', onPress: () => pickPhoto() },
    { text: 'Annuler', style: 'cancel' },
  ]);
}

