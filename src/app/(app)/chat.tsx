import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MessageBubble, MusicRow, openPhoto } from '@/components/chat/message-bubble';
import { useConversation } from '@/hooks/use-conversation';
import { useImageUrl } from '@/hooks/use-image-url';
import { usePartner } from '@/hooks/use-partner';
import { usePreviewPlayer } from '@/hooks/use-preview-player';
import { useAuth } from '@/lib/auth';
import { NOTE_MAX_LENGTH, sendNote, type Item, type MusicInfo } from '@/lib/items';
import { dayLabel, sameDay, timeAgo } from '@/lib/time';
import { colors, fonts, radius, spacing } from '@/theme';

type Tab = 'tout' | 'photo' | 'music';
const TABS: { id: Tab; label: string }[] = [
  { id: 'tout', label: '💬 Messages' },
  { id: 'photo', label: '📷 Photos' },
  { id: 'music', label: '🎵 Musiques' },
];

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

function choosePhoto() {
  Alert.alert('Envoyer une photo', undefined, [
    { text: '📷 Prendre une photo', onPress: () => takePhoto() },
    { text: '🖼️ Choisir dans la galerie', onPress: () => pickPhoto() },
    { text: 'Annuler', style: 'cancel' },
  ]);
}

/** La conversation du couple : messages, photos et musiques, et l'historique de chaque. */
export default function ChatScreen() {
  const { profile } = useAuth();
  const coupleId = profile?.couple_id;
  const myId = profile?.id;
  const { partnerName } = usePartner(coupleId, myId);
  const [tab, setTab] = useState<Tab>('tout');

  return (
    <>
      <Stack.Screen options={{ title: partnerName ? `💬 ${partnerName}` : 'Conversation' }} />
      <View style={styles.screen}>
        <View style={styles.tabs}>
          {TABS.map((t) => (
            <Pressable
              key={t.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t.id }}
              onPress={() => setTab(t.id)}
              style={[styles.tab, tab === t.id && styles.tabActive]}>
              <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
        {tab === 'tout' ? <Messages coupleId={coupleId} myId={myId} /> : null}
        {tab === 'photo' ? <Photos coupleId={coupleId} myId={myId} partnerName={partnerName} /> : null}
        {tab === 'music' ? <Musics coupleId={coupleId} myId={myId} partnerName={partnerName} /> : null}
      </View>
    </>
  );
}

function Messages({ coupleId, myId }: { coupleId?: string | null; myId?: string }) {
  const { items, loading, loadingMore, loadMore, addLocal } = useConversation(coupleId);
  const player = usePreviewPlayer();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  async function send() {
    const message = text.trim();
    if (!message || !coupleId || !myId || sending) return;
    setSending(true);
    try {
      const item = await sendNote({ coupleId, authorId: myId, text: message });
      addLocal(item);
      setText('');
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Le message n’a pas pu partir. Vérifie ta connexion et réessaie.');
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex} keyboardVerticalOffset={insets.top + 44}>
      {loading ? (
        <ActivityIndicator style={styles.flex} color={colors.terracotta} />
      ) : (
        <FlatList
          inverted
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          renderItem={({ item, index }) => {
            // liste inversée : l'élément suivant est le plus ancien ; le jour s'affiche au-dessus du 1er message du jour
            const older = items[index + 1];
            const newDay = !older || !sameDay(older.created_at, item.created_at);
            return (
              <>
                <MessageBubble item={item} mine={item.author_id === myId} player={player} />
                {newDay ? <Text style={styles.day}>{dayLabel(item.created_at)}</Text> : null}
              </>
            );
          }}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.terracotta} /> : undefined}
          ListEmptyComponent={
            <View style={[styles.empty, styles.emptyFlipped]}>
              <Text style={styles.emptyEmoji}>💌</Text>
              <Text style={styles.emptyText}>Écris-lui le premier message ✨</Text>
            </View>
          }
        />
      )}
      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Envoyer une photo" onPress={choosePhoto} style={styles.tool}>
          <Text style={styles.toolIcon}>📷</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Partager une musique"
          onPress={() => router.push('/music')}
          style={styles.tool}>
          <Text style={styles.toolIcon}>🎵</Text>
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Ton message…"
          placeholderTextColor={colors.inkSoft}
          multiline
          maxLength={NOTE_MAX_LENGTH}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Envoyer"
          onPress={send}
          disabled={!text.trim() || sending}
          style={[styles.send, (!text.trim() || sending) && styles.sendOff]}>
          {sending ? <ActivityIndicator color={colors.white} /> : <Text style={styles.sendIcon}>➤</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Photos({ coupleId, myId, partnerName }: { coupleId?: string | null; myId?: string; partnerName: string }) {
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

function Musics({ coupleId, myId, partnerName }: { coupleId?: string | null; myId?: string; partnerName: string }) {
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  tabActive: { backgroundColor: colors.terracotta },
  tabText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  tabTextActive: { color: colors.white },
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
    paddingTop: spacing.sm,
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
    backgroundColor: colors.white,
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
  sendIcon: { fontSize: 20, color: colors.white },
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
  musicCard: { backgroundColor: colors.white, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  musicMeta: { fontFamily: fonts.bold, fontSize: 13, color: colors.terracotta },
});
