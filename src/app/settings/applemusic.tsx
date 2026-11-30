import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import AppleMusic, { type Access, type LibraryPlaylist } from '../../../modules/apple-music-library';
import { answerText, chunks, inside, tree } from '../../amimport';
import { api } from '../../api';
import { Icon } from '../../components/icon';
import { BackBar, Button, Empty, ErrorBox, Screen, useUi } from '../../components/ui';
import { useImportedPlaylists } from '../../data';
import { count } from '../../format';
import { F, fs, useTheme } from '../../theme';

type Done = { ok: boolean; text: string };

/** apple music playlists from this iphone's library → navidrome through ares, keeping their folders */
export default function AppleMusicImport() {
  const u = useUi();
  const { c } = useTheme();
  const server = useImportedPlaylists();
  const [access, setAccess] = useState<Access | null>(AppleMusic ? AppleMusic.access() : null);
  const [all, setAll] = useState<LibraryPlaylist[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, Done>>({});

  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    if (access !== 'granted' || !AppleMusic) return;
    AppleMusic.playlists().then(setAll, (e: Error) => setError(e.message));
  }, [access, tick]);

  const rows = useMemo(() => tree(all ?? []), [all]);
  const imported = useMemo(() => new Map((server.data ?? []).map((p) => [p.name, p])), [server.data]);
  const waiting = (server.data ?? []).reduce((n, p) => n + (p.pending ?? 0), 0);
  const fresh = rows.filter((r) => !r.isFolder && !imported.has(r.p.name)).map((r) => r.p.id);

  const toggle = (ids: string[]) =>
    setPicked((s) => {
      const on = ids.some((id) => !s.has(id));
      const next = new Set(s);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });

  const run = async () => {
    if (!AppleMusic) return;
    const todo = rows.filter((r) => picked.has(r.p.id));
    for (const [i, r] of todo.entries()) {
      setBusy(`${i + 1} of ${todo.length} · ${r.p.name}`);
      let result: Done;
      try {
        const songs = (await AppleMusic.songs(r.p.id)).filter((s) => s.title).map(({ title, artist, album, duration }) => ({ title, artist, album, duration: Math.round(duration) }));
        if (!songs.length) result = { ok: false, text: 'no songs on this iphone, skipped' };
        else {
          const parts = chunks(songs);
          let last = await api.importPlaylist(r.p.name, r.folder, parts[0], parts.length > 1 ? 1 : undefined, parts.length > 1 ? parts.length : undefined);
          for (let k = 1; k < parts.length; k++) last = await api.importPlaylist(r.p.name, r.folder, parts[k], k + 1, parts.length);
          result = { ok: true, text: answerText(last) };
        }
      } catch (e) {
        result = { ok: false, text: (e as Error).message };
      }
      setDone((d) => ({ ...d, [r.p.id]: result }));
      setPicked((s) => {
        const next = new Set(s);
        next.delete(r.p.id);
        return next;
      });
    }
    setBusy(null);
    server.refresh();
  };

  const box = (on: boolean) => (
    <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: on ? c.accent : c.muted, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on ? <Icon name="check" size={14} color={c.onAccent} /> : null}
    </View>
  );

  let body;
  if (!AppleMusic) body = <Empty>this needs the new calliope build (0.6.0): reading apple music is native code, so it can’t come over the air. install it from ares and come back here.</Empty>;
  else if (access !== 'granted')
    body = (
      <View style={{ gap: 12 }}>
        <Text style={u.soft}>
          {access === 'denied' ? 'calliope can’t see your apple music library. turn on “media & apple music” for calliope in settings.' : 'calliope reads your playlists from the music app on this iphone. nothing leaves the phone until you pick playlists and tap import.'}
        </Text>
        {access === 'denied' ? (
          <Button label="open settings" icon="gear" onPress={() => Linking.openSettings()} />
        ) : (
          <Button label="allow apple music" icon="music" onPress={async () => setAccess((await AppleMusic?.requestAccess()) ?? null)} />
        )}
      </View>
    );
  else if (error) body = <ErrorBox error={error} onRetry={() => (setError(null), load())} />;
  else if (!all) body = <Text style={u.muted}>reading your playlists…</Text>;
  else if (!rows.length) body = <Empty>no playlists in your apple music library on this iphone. turn on sync library in settings → apps → music.</Empty>;
  else
    body = rows.map((r, i) => {
      const ids = r.isFolder ? inside(rows, i) : [r.p.id];
      const on = ids.length > 0 && ids.every((id) => picked.has(id));
      const was = imported.get(r.p.name);
      const d = done[r.p.id];
      const sub = r.isFolder
        ? `folder · ${count(ids.length, 'playlist')}`
        : d?.text ?? (was ? `on ares${was.folder ? ` in ${was.folder}` : ''}${was.pending ? ` · ${was.pending} waiting` : ''}` : count(r.p.count, 'song'));
      return (
        <Pressable
          key={r.p.id}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: on, disabled: !!busy || !ids.length }}
          accessibilityLabel={r.isFolder ? `folder ${r.p.name}` : r.p.name}
          disabled={!!busy || !ids.length}
          onPress={() => toggle(ids)}
          style={[u.row, u.line, { gap: 12, paddingVertical: 10, paddingLeft: r.depth * 18 }]}
        >
          {box(on)}
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: r.isFolder ? F.heavy : F.sansBold, fontSize: fs(15), color: c.text }}>{r.p.name}</Text>
            <Text numberOfLines={2} style={[u.muted, d && !d.ok ? { color: c.warn } : null]}>{sub}</Text>
          </View>
          {r.isFolder ? <Icon name="list" size={16} color={c.muted} /> : null}
        </Pressable>
      );
    });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <BackBar label="account" />
      <Screen top={false} gap={12} refreshing={server.loading && !!server.data} onRefresh={() => (server.refresh(), load())}>
        <Text accessibilityRole="header" style={u.h1}>apple music playlists</Text>
        <Text style={u.soft}>
          {server.data?.length
            ? `${count(server.data.length, 'playlist')} imported${waiting ? `, ${count(waiting, 'song')} waiting for ares (added to the end as they arrive)` : ''}. `
            : ''}
          picked playlists go to navidrome with the same name, order and folder. one already imported stays as it is.
        </Text>
        {waiting ? <Text style={u.link} onPress={() => router.push('/wanted')}>see what’s waiting</Text> : null}
        {server.error && !server.data ? <ErrorBox error={server.error} onRetry={server.refresh} /> : null}
        {access === 'granted' && rows.length ? (
          <View style={[u.row, { gap: 10 }]}>
            <Button kind="outline" label={fresh.length && fresh.every((id) => picked.has(id)) ? 'pick none' : 'pick all new'} onPress={() => (fresh.every((id) => picked.has(id)) ? setPicked(new Set()) : setPicked(new Set(fresh)))} style={{ flex: 1 }} />
            <Button label={busy ? 'importing' : `import ${picked.size || ''}`.trim()} icon="download" busy={!!busy} onPress={() => (picked.size ? run() : undefined)} style={{ flex: 1 }} />
          </View>
        ) : null}
        {busy ? <Text style={u.muted}>importing {busy}</Text> : null}
        {body}
      </Screen>
    </View>
  );
}
