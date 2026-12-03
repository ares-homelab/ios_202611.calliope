import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { api, type ArtCandidate } from '../api';
import { F, fs, S, useTheme } from '../theme';
import { Art } from './art';
import { Icon } from './icon';
import { Empty, ErrorBox, useUi } from './ui';
import { Marquee } from './marquee';

/** sheet of album covers or artist pictures from ares; the pick is written into the music folder */
export function ArtPicker({ kind, id, title, open, onClose, onDone }: { kind: 'album' | 'artist'; id: string; title: string; open: boolean; onClose: () => void; onDone: () => void }) {
  const { c } = useTheme();
  const u = useUi();
  const { width } = useWindowDimensions();
  const size = Math.floor((width - S.page * 2 - 12) / 2);
  const [list, setList] = useState<ArtCandidate[] | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState<number | null>(null);
  const load = () => {
    setList(null);
    setError(undefined);
    (kind === 'album' ? api.albumArt(id) : api.artistArt(id)).then(setList, (e) => setError(String(e.message ?? e)));
  };
  const pick = async (x: ArtCandidate, i: number) => {
    setBusy(i);
    setError(undefined);
    try {
      if (kind === 'album') await api.setAlbumArt(id, x.url ?? null);
      else if (x.url) await api.setArtistArt(id, x.url);
      onDone();
      onClose();
    } catch (e) {
      setError(String((e as Error).message ?? e));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onShow={load} onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={{ fontFamily: F.heavy, fontSize: fs(18), color: c.text }}>
              {kind === 'album' ? 'choose cover' : 'choose picture'}
            </Text>
            <Marquee style={u.muted}>{title}</Marquee>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="close" onPress={onClose} hitSlop={8} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={18} color={c.text} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: S.page, paddingBottom: 40, gap: 12 }}>
          {error ? <ErrorBox error={error} onRetry={load} /> : null}
          {!list && !error ? <ActivityIndicator color={c.muted} style={{ marginTop: 40 }} /> : null}
          {list && !list.length ? <Empty>nothing found for this {kind}.</Empty> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {list?.map((x, i) => (
              <Pressable
                key={`${x.source}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={`${x.source}${x.label ? `, ${x.label}` : ''}`}
                disabled={busy !== null}
                onPress={() => pick(x, i)}
                style={({ pressed }) => ({ width: size, gap: 4, opacity: pressed || (busy !== null && busy !== i) ? 0.6 : 1 })}
              >
                <View style={{ width: size, height: size, borderRadius: kind === 'artist' ? size / 2 : 10, overflow: 'hidden', backgroundColor: c.raised }}>
                  {x.nd_cover ? (
                    <Art id={x.nd_cover} seed={id} size={size} radius={10} />
                  ) : (
                    <Image source={{ uri: x.thumb ?? x.url ?? undefined }} contentFit="cover" transition={120} style={{ flex: 1 }} />
                  )}
                  {busy === i ? (
                    <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: `${c.bg}B3` }}>
                      <ActivityIndicator color={c.text} />
                    </View>
                  ) : null}
                </View>
                <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: fs(13), color: c.text }}>{x.source}</Text>
                {x.label ? <Text numberOfLines={1} style={u.muted}>{x.label}</Text> : null}
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
