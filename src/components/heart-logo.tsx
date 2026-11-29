import { Image } from 'expo-image';

/** Le cœur de l'icône, pour les écrans d'accueil (connexion, création du couple). */
export function HeartLogo({ size = 160 }: { size?: number }) {
  return (
    <Image
      source={require('@/assets/images/splash-icon.png')}
      style={{ width: size, height: size, alignSelf: 'center' }}
      contentFit="contain"
      accessibilityLabel="MyCoupleAnswers"
    />
  );
}
