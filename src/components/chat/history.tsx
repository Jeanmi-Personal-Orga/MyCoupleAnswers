import { Image } from 'expo-image';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { MusicRow, openPhoto } from '@/components/chat/message-bubble';
import { useConversation } from '@/hooks/use-conversation';
import { useImageUrl } from '@/hooks/use-image-url';
import { usePreviewPlayer } from '@/hooks/use-preview-player';
import type { Item, MusicInfo } from '@/lib/items';
import { timeAgo } from '@/lib/time';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

// Historique de la conversation : toutes vos photos (grille) et toutes vos musiques.

export function Photos({ coupleId, myId, partnerName }: { coupleId?: string | null; myId?: string; partnerName: string }) {
  const styles = useStyles();
  const colors = useColors();
  const { items, loading, loadMore } = useConversation(coupleId, 'photo');
  if (loading) return <ActivityIndicator style={styles.flex} color={colors.terracotta} />;
  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      numColumns={3}
      columnWrapperStyle={styles.gridRow}
      contentContainerStyle={styles.grid}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      renderItem={({ item }) => <Thumb item={item} />}
      ListHeaderComponent={
        items.length > 0 ? (
          <Text style={styles.count}>
            {items.length} photo{items.length > 1 ? 's' : ''} · de toi et de {partnerName}
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>📷</Text>
          <Text style={styles.emptyText}>Vos photos s’afficheront ici.</Text>
        </View>
      }
    />
  );
}

function Thumb({ item }: { item: Item }) {
  const styles = useStyles();
  const uri = useImageUrl(item.image_path);
  return (
    <Pressable accessibilityRole="imagebutton" onPress={() => openPhoto(item)} style={styles.thumbWrap}>
      {uri ? (
        <Image source={{ uri }} style={styles.thumb} contentFit="cover" transition={150} />
      ) : (
        <View style={[styles.thumb, styles.placeholder]} />
      )}
    </Pressable>
  );
}

export function Musics({ coupleId, myId, partnerName }: { coupleId?: string | null; myId?: string; partnerName: string }) {
  const styles = useStyles();
  const colors = useColors();
  const { items, loading, loadMore } = useConversation(coupleId, 'music');
  const player = usePreviewPlayer();
  if (loading) return <ActivityIndicator style={styles.flex} color={colors.terracotta} />;
  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      contentContainerStyle={styles.musicList}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      renderItem={({ item }) => (
        <View style={styles.musicCard}>
          <Text style={styles.musicMeta}>
            {item.author_id === myId ? 'Toi' : partnerName} · {timeAgo(item.created_at)}
          </Text>
          <MusicRow music={item.music as MusicInfo} player={player} />
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🎵</Text>
          <Text style={styles.emptyText}>Les musiques que vous vous partagez s’afficheront ici.</Text>
        </View>
      }
    />
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  tabActive: { backgroundColor: colors.terracotta },
  tabText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  tabTextActive: { color: colors.onAccent },
  list: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  day: {
    alignSelf: 'center',
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.creamDark,
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.inkSoft,
    overflow: 'hidden',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.creamDark,
  },
  tool: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  toolIcon: { fontSize: 24 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: spacing.md,
    paddingTop: 11,
    paddingBottom: 11,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    fontFamily: fonts.regular,
    fontSize: 17,
    color: colors.ink,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: { opacity: 0.4 },
  sendIcon: { fontSize: 20, color: colors.onAccent },
  empty: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl },
  // la liste des messages est inversée : son contenu vide aussi, on le remet à l'endroit
  emptyFlipped: { transform: [{ scaleY: -1 }] },
  emptyEmoji: { fontSize: 48 },
  emptyText: { fontFamily: fonts.regular, fontSize: 16, color: colors.inkSoft, textAlign: 'center' },
  grid: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg, gap: 4 },
  gridRow: { gap: 4 },
  thumbWrap: { flex: 1 / 3, aspectRatio: 1 },
  thumb: { width: '100%', height: '100%', borderRadius: radius.sm },
  placeholder: { backgroundColor: colors.creamDark },
  count: { fontFamily: fonts.bold, fontSize: 14, color: colors.inkSoft, marginBottom: spacing.sm },
  musicList: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg, gap: spacing.sm },
  musicCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  musicMeta: { fontFamily: fonts.bold, fontSize: 13, color: colors.terracotta },
}));
