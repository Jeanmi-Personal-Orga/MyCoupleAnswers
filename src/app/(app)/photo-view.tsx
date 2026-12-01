import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useImageUrl } from '@/hooks/use-image-url';
import { dayLabel, hourLabel } from '@/lib/time';
import { fonts, makeStyles, radius, spacing } from '@/theme';

/** Une photo en grand (depuis la conversation ou la galerie). */
export default function PhotoViewScreen() {
  const styles = useStyles();
  const { path, caption, at } = useLocalSearchParams<{ path: string; caption?: string; at?: string }>();
  const uri = useImageUrl(path);
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      {uri ? <Image source={{ uri }} style={styles.image} contentFit="contain" transition={150} /> : null}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}>
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
        {at ? (
          <Text style={styles.date}>
            {dayLabel(at)} · {hourLabel(at)}
          </Text>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fermer"
        onPress={() => router.back()}
        hitSlop={12}
        style={[styles.close, { top: insets.top + spacing.sm }]}>
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.ink, justifyContent: 'center' },
  image: { flex: 1 },
  bottom: { paddingHorizontal: spacing.lg, gap: spacing.xs },
  caption: { fontFamily: fonts.regular, fontSize: 17, color: colors.onAccent },
  date: { fontFamily: fonts.regular, fontSize: 13, color: colors.creamDark },
  close: {
    position: 'absolute',
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontFamily: fonts.bold, fontSize: 18, color: colors.onAccent },
}));
