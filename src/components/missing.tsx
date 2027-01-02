import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, View } from 'react-native';
import { api, type FindKind, type MissingItem, type MissingKind } from '../api';
import { useSections, useVaultSections } from '../data';
import { actionLabel, groupBySection, isRisky, itemLine } from '../missing';
import { refreshKeys, useResource } from '../store';
import { F, fs, useTheme } from '../theme';
import { Icon, type IconName } from './icon';
import { Sheet, type SheetItem } from './sheet';
import { Bar, Button, Chips, Empty, ErrorBox, useUi } from './ui';

const ICON: Record<string, IconName> = { search: 'find', monitor: 'check', unmonitor: 'close', delete: 'close', delete_files: 'close', section: 'list', priority: 'pin', remove: 'close' };

const MISSING_TO_FIND_KIND: Record<MissingKind, FindKind | null> = { books: 'books', songs: 'music', tv: 'tv', movies: 'movies', comics: 'comics', manga: 'manga' };

type Menu = { title: string; items: SheetItem[] } | null;

/** pick one of the vault's sections (default inbox); used by missing books and find this */
export function SectionSheet({ open, onClose, onPick, title }: { open: boolean; onClose: () => void; onPick: (name: string) => void; title: string }) {
  const u = useUi();
  const sections = useVaultSections();
  const all = [{ name: 'inbox', title: 'inbox' }, ...(sections.data ?? []).filter((s) => s.name !== 'inbox')];
  return (
    <Sheet
      open={open}
      onClose={onClose}
      head={<Text style={u.h2}>{title}</Text>}
      items={all.map((s) => ({ icon: 'list' as IconName, label: s.name, detail: s.title !== s.name ? s.title : undefined, onPress: () => onPick(s.name) }))}
    />
  );
}

function Row({ kind, x, depth, onMenu }: { kind: MissingKind; x: MissingItem; depth: number; onMenu: (x: MissingItem) => void }) {
  const u = useUi();
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const kids = x.children ?? [];
  const line = itemLine(x);
  return (
    <View>
      <View style={[u.row, u.line, { gap: 10, paddingVertical: 10, paddingLeft: depth * 16 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={kids.length ? `${x.title}, ${open ? 'collapse' : 'expand'}` : x.title}
          disabled={!kids.length}
          onPress={() => setOpen(!open)}
          style={[u.row, { flex: 1, gap: 10 }]}
        >
          {kids.length ? <Icon name={open ? 'down' : 'next'} size={16} color={c.muted} /> : null}
          <View style={{ flex: 1, gap: 2 }}>
            <Text numberOfLines={2} style={{ fontFamily: depth ? F.sansMedium : F.sansBold, fontSize: fs(depth ? 14 : 15), color: c.text }}>
              {x.title}
            </Text>
            {line ? (
              <Text numberOfLines={2} style={u.muted}>
                {line}
              </Text>
            ) : null}
            {x.status === 'downloading' && x.progress != null ? <Bar value={x.progress} /> : null}
          </View>
        </Pressable>
        {x.actions.length || x.links ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`actions for ${x.title}`} hitSlop={8} onPress={() => onMenu(x)} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="more" size={20} color={c.muted} />
          </Pressable>
        ) : null}
      </View>
      {open ? kids.map((k) => <Row key={k.id} kind={kind} x={k} depth={depth + 1} onMenu={onMenu} />) : null}
    </View>
  );
}

/** missing books by vault section, folded until tapped */
function SectionGroups({ items, onMenu }: { items: MissingItem[]; onMenu: (x: MissingItem) => void }) {
  const u = useUi();
  const { c } = useTheme();
  const sections = useSections();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return groupBySection(items, sections.data ?? []).map((g) => {
    const on = !!open[g.name];
    return (
      <View key={g.name}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${g.name}, ${g.items.length} books`}
          accessibilityState={{ expanded: on }}
          onPress={() => setOpen({ ...open, [g.name]: !on })}
          style={[u.row, u.line, { gap: 10, paddingVertical: 12 }]}
        >
          <Icon name={on ? 'down' : 'next'} size={16} color={c.muted} />
          <Text style={[u.h2, { flex: 1 }]}>
            {g.name} · {g.items.length}
          </Text>
        </Pressable>
        {on ? g.items.map((x) => <Row key={x.id} kind="books" x={x} depth={0} onMenu={onMenu} />) : null}
      </View>
    );
  });
}

export const MISSING_BOOKS_KEY = 'missing/books/all';

function KindList({ kind }: { kind: MissingKind }) {
  const u = useUi();
  const { c } = useTheme();
  const all = kind === 'books';
  const [size, setSize] = useState(all ? 1000 : 50);
  const key = all ? MISSING_BOOKS_KEY : `missing/${kind}/${size}`;
  const res = useResource(key, () => api.missing(kind, 1, size));
  const [menu, setMenu] = useState<Menu>(null);
  const [picking, setPicking] = useState<MissingItem | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (x: MissingItem, action: string, value?: string | null) => {
    setBusy(true);
    try {
      const r = await api.missingAction(kind, x.id, action, value);
      if (r.write) Alert.alert('sent to the vault', 'the change lands in the vault within a minute.');
      refreshKeys(key, 'missing', 'trash');
    } catch (e) {
      Alert.alert("that didn't work", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const ask = (x: MissingItem, action: string) =>
    isRisky(action)
      ? Alert.alert(`${actionLabel(kind, action)}?`, action === 'delete_files' ? `${x.title}\nits files wait in the trash on ares for 30 days.` : x.title, [
          { text: actionLabel(kind, action), style: 'destructive', onPress: () => run(x, action) },
          { text: 'cancel', style: 'cancel' },
        ])
      : run(x, action);
  const open = (x: MissingItem) => {
    const items: SheetItem[] = x.actions.map((a) => ({
      icon: ICON[a] ?? 'more',
      label: actionLabel(kind, a),
      onPress: () =>
        a === 'section'
          ? setPicking(x)
          : a === 'priority'
            ? setMenu({
                title: `priority of ${x.title}`,
                items: (['high', 'low', ''] as const).map((p) => ({ icon: 'pin' as IconName, label: p || 'none', on: (x.priority ?? '') === p, onPress: () => run(x, 'priority', p) })),
              })
            : ask(x, a),
    }));
    const findKind = MISSING_TO_FIND_KIND[kind];
    if (findKind)
      items.unshift({
        icon: 'find',
        label: 'find this',
        onPress: () => router.navigate({ pathname: '/search', params: { q: [x.title, x.subtitle].filter(Boolean).join(' '), kind: findKind, at: String(Date.now()) } }),
      });
    if (kind === 'books')
      items.push({
        icon: 'search',
        label: 'search for an edition',
        onPress: () => router.navigate({ pathname: '/search', params: { q: [x.title, x.subtitle].filter(Boolean).join(' '), kind: 'books', at: String(Date.now()) } }),
      });
    Object.entries(x.links ?? {}).forEach(([label, url]) => items.push({ icon: 'share', label: `look on ${label}`, onPress: () => Linking.openURL(url) }));
    setMenu({ title: x.title, items });
  };

  const d = res.data;
  return (
    <View>
      {res.error ? <ErrorBox error={res.error} stale={!!d} onRetry={res.refresh} /> : null}
      {Object.values(d?.errors ?? {}).map((e) => (
        <Text key={e} style={[u.soft, { color: c.warn }]}>
          {e}
        </Text>
      ))}
      {busy || (res.loading && !d) ? <ActivityIndicator accessibilityLabel="loading" color={c.muted} style={{ paddingVertical: 16 }} /> : null}
      {d && all ? <SectionGroups items={d.items} onMenu={open} /> : d?.items.map((x) => <Row key={x.id} kind={kind} x={x} depth={0} onMenu={open} />)}
      {d && !d.items.length ? <Empty>nothing missing here.</Empty> : null}
      {d && d.total > d.items.length ? <Button label={`show more (${d.total - d.items.length} left)`} kind="outline" onPress={() => setSize(size + 50)} style={{ marginTop: 12 }} /> : null}
      <Sheet open={!!menu} onClose={() => setMenu(null)} head={menu ? <Text style={u.h2}>{menu.title}</Text> : null} items={menu?.items ?? []} />
      <SectionSheet open={!!picking} title={picking ? `move ${picking.title}` : ''} onClose={() => setPicking(null)} onPick={(s) => picking && run(picking, 'section', s)} />
    </View>
  );
}

/** what isn't in the libraries yet, for some kinds; one chip per kind when there are several */
export function MissingBody({ kinds }: { kinds: MissingKind[] }) {
  const [kind, setKind] = useState<MissingKind>(kinds[0]);
  if (!kinds.length) return <Empty>nothing to show here yet.</Empty>;
  return (
    <View style={{ gap: 12 }}>
      {kinds.length > 1 ? <Chips<MissingKind> items={kinds} value={kind} onChange={setKind} /> : null}
      <KindList key={kind} kind={kind} />
    </View>
  );
}
