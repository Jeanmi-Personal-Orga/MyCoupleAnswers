import { Image, Text, VStack } from '@expo/ui/swift-ui';
import {
  clipShape,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

// Données affichées par le widget. Écrites par l'app via updateLastItemWidget() (src/lib/widget.ts).
export type LastItemWidgetProps = {
  kind: 'photo' | 'note' | 'music' | 'empty';
  /** Texte du mot, titre du morceau ou légende de la photo. */
  text: string;
  /** Prénom de l'auteur·rice. */
  author: string;
  /** URI file:// d'une image copiée dans le dossier partagé (App Group). */
  imageUri?: string;
};

// ⚠️ Runtime isolé : pas de hooks, pas de constantes de module, pas d'import de src/.
// Les couleurs sont recopiées depuis src/theme.ts.
function LastItemWidget(props: LastItemWidgetProps) {
  'widget';
  const cream = '#FBF5EC';
  const ink = '#4A3B33';
  const terracotta = '#C96F4A';

  const emoji = props.kind === 'photo' ? '📷' : props.kind === 'music' ? '🎵' : '✍️';
  const header = props.kind === 'empty' ? 'MyCoupleAnswers' : `${emoji} ${props.author}`;

  return (
    <VStack
      spacing={6}
      modifiers={[containerBackground(cream, 'widget'), widgetURL('mycoupleanswers:///chat')]}>
      <Text
        modifiers={[
          font({ size: 13, weight: 'bold', design: 'rounded' }),
          foregroundStyle(terracotta),
          lineLimit(1),
        ]}>
        {header}
      </Text>
      {props.imageUri ? (
        <Image
          uiImage={props.imageUri}
          modifiers={[frame({ width: 120, height: 80 }), clipShape('roundedRectangle', 16)]}
        />
      ) : null}
      <Text
        modifiers={[
          font({ size: props.imageUri ? 12 : 15, design: 'rounded' }),
          foregroundStyle(ink),
          lineLimit(props.imageUri ? 1 : 4),
          padding({ horizontal: 2 }),
        ]}>
        {props.text}
      </Text>
    </VStack>
  );
}

export default createWidget<LastItemWidgetProps>('LastItemWidget', LastItemWidget, {
  kind: 'empty',
  text: 'En attente de votre premier envoi 💛',
  author: '',
});
