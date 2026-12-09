import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { api, type FindKind, type FoundRequest } from '../api';
import { useFindRequests } from '../data';
import { dayMonth } from '../format';
import { editionsQuery, pickAction, pickedLine, pickNext, requestLine, requestSource, triesLine } from '../found';
import { refreshKeys } from '../store';
import { F, fs, useTheme } from '../theme';
import { Icon, type IconName } from './icon';
import { Marquee } from './marquee';
import { Sheet, type SheetItem } from './sheet';
import { Bar, Button, Empty, ErrorBox, useUi } from './ui';

const ICON: Record<FindKind, IconName> = { tv: 'play', movies: 'play', music: 'music', books: 'book', comics: 'book', manga: 'book' };
const key = (f: { kind: string; id: string }) => `${f.kind}/${f.id}`;

function Poster({ kind, uri }: { kind: FindKind; uri?: string | null }) {
  const { c } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <View style={{ width: 48, height: kind === 'music' ? 48 : 72, borderRadius: 6, overflow: 'hidden', backgroundColor: c.raised, borderWidth: 1, borderColor: c.coverEdge, alignItems: 'center', justifyContent: 'center' }}>
      {uri && !failed ? (
        <Image source={{ uri }} cachePolicy="disk" recyclingKey={uri} transition={120} contentFit="cover" onError={() => setFailed(true)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      ) : (
        <Icon name={ICON[kind]} size={20} color={c.muted} />
      )}
    </View>
  );
}

/** one request in full: the whole error, tries, the next automatic try, and what can be done about it */
function Detail({ r, onClose }: { r: FoundRequest | null; onClose: () => void }) {
  const u = useUi();
  const { c } = useTheme();
  const p = r?.pick;
  const error = p?.error ?? (r?.status === 'failed' ? r.detail : null);
  const act = pickAction(p);
  const retry = async () => {
    if (!r) return;
    try {
      await api.retryPick(r.id);
      refreshKeys('search/requests', 'missing');
    } catch (e) {
      Alert.alert('not tried again', (e as Error).message);
    }
  };
  const items: SheetItem[] = !r
    ? []
    : act === 'retry'
      ? [{ icon: 'sync', label: 'try again', onPress: retry }]
      : act === 'edition'
        ? [{ icon: 'find', label: 'choose an edition', onPress: () => router.navigate({ pathname: '/search', params: { q: editionsQuery(r), kind: 'books', editions: '1', at: String(Date.now()) } }) }]
        : [];
  return (
    <Sheet
      open={!!r}
      onClose={onClose}
      items={items}
      head={
        r ? (
          <View style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={{ fontFamily: F.sansBold, fontSize: fs(17), color: c.text }}>
              {r.title}
            </Text>
            <Text style={u.muted}>{[requestLine(r), requestSource(r), `added ${dayMonth(r.added)}`].join(' · ')}</Text>
            {error ? <Text selectable style={[u.soft, { color: c.warn }]}>{error}</Text> : r.detail && r.detail !== requestLine(r) ? <Text style={u.soft}>{r.detail}</Text> : null}
            {p ? <Text style={u.soft}>{[triesLine(p.tries), pickNext(p)].join(' · ')}</Text> : null}
            {r.releases?.map((x) => (
              <Text key={x.id} style={u.soft}>
                {[pickedLine(x), x.title].filter(Boolean).join(' · ')}
              </Text>
            ))}
          </View>
        ) : undefined
      }
    />
  );
}

/** what was added from find new, with its status; tap one for the whole story */
export function Requests() {
  const u = useUi();
  const { c } = useTheme();
  const res = useFindRequests();
  const [open, setOpen] = useState<FoundRequest | null>(null);
  const [clearing, setClearing] = useState(false);
  const clear = async () => {
    setClearing(true);
    try {
      const { dropped } = await api.clearRequests();
      await refreshKeys('search/requests');
      if (!dropped) Alert.alert('nothing to clear', 'nothing on the list is in the library yet.');
    } catch (e) {
      Alert.alert('not cleared', (e as Error).message);
    } finally {
      setClearing(false);
    }
  };
  const done = res.data?.some((r) => r.status === 'done');
  return (
    <View>
      {res.data?.length ? (
        <View style={[u.row, { justifyContent: 'space-between', paddingBottom: 6 }]}>
          <Text style={u.soft}>tap one for details</Text>
          <Button label="clear" kind="outline" busy={clearing} onPress={done ? clear : () => Alert.alert('nothing to clear', 'nothing on the list is in the library yet.')} />
        </View>
      ) : null}
      {res.error ? <ErrorBox error={res.error} stale={!!res.data} onRetry={res.refresh} /> : null}
      {res.data?.map((r) => (
        <Pressable
          key={key(r)}
          accessibilityRole="button"
          accessibilityLabel={`${r.title}, ${requestLine(r)}`}
          accessibilityHint="shows the details"
          onPress={() => setOpen(r)}
          style={[u.row, u.line, { gap: 14, paddingVertical: 10 }]}
        >
          <Poster kind={r.kind} uri={r.poster} />
          <View style={{ flex: 1, gap: 3 }}>
            <Marquee style={{ fontFamily: F.sansBold, fontSize: fs(15), color: c.text }}>{r.title}</Marquee>
            <Text numberOfLines={1} style={u.muted}>
              {[requestLine(r), requestSource(r), dayMonth(r.added)].join(' · ')}
            </Text>
            {r.status === 'downloading' && r.progress != null ? <Bar value={r.progress} /> : null}
            {r.detail && r.detail !== requestLine(r) ? (
              <Text numberOfLines={2} style={u.soft}>
                {r.detail}
              </Text>
            ) : null}
            {r.pick && pickAction(r.pick) ? (
              <Text numberOfLines={1} style={u.soft}>
                {pickNext(r.pick)}
              </Text>
            ) : null}
            {r.releases?.slice(0, 3).map((p) => (
              <Text key={p.id} numberOfLines={2} style={u.soft}>
                {[pickedLine(p), p.title].filter(Boolean).join(' · ')}
              </Text>
            ))}
          </View>
        </Pressable>
      ))}
      {res.data && !res.data.length ? <Empty>nothing added yet. what you add in search → find new shows up here with its status.</Empty> : null}
      <Detail r={open} onClose={() => setOpen(null)} />
    </View>
  );
}
