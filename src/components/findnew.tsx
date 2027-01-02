import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { api, ApiError, type Already, type FindKind, type Found, type FoundResults, type VaultNote } from '../api';
import { addNote, canPick, editionsQuery, existingAsk, existingNote, FIND_KINDS, foundLine, hereLine, hereTitle, isWork, mergeFound, prefetchEditions, sourceLine } from '../found';
import { refreshKeys } from '../store';
import { F, fs, useTheme } from '../theme';
import { Icon, type IconName } from './icon';
import { PickRelease } from './releases';
import { Button, Chips, Empty, ErrorBox, SectionHead, StatusPill, useUi } from './ui';
import { Marquee } from './marquee';
import { SectionSheet } from './missing';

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

function Title({ children }: { children: string }) {
  const { c } = useTheme();
  return (
    <Marquee style={{ fontFamily: F.sansBold, fontSize: fs(15), color: c.text }}>
      {children}
    </Marquee>
  );
}

function FoundRow({ f, busy, onAdd, onPick, onFindThis }: { f: Found; busy: boolean; onAdd: () => void; onPick?: () => void; onFindThis?: () => void }) {
  const u = useUi();
  const { c } = useTheme();
  const here = f.status === 'done' && !f.note ? null : hereLine(f);
  return (
    <View style={[u.row, u.line, { gap: 14, paddingVertical: 10 }]}>
      <Poster kind={f.kind} uri={f.poster} />
      <View style={{ flex: 1, gap: 2 }}>
        <Title>{f.title}</Title>
        <Text numberOfLines={1} style={u.muted}>
          {foundLine(f)}
        </Text>
        <Text numberOfLines={1} style={u.muted}>
          {sourceLine(f)}
        </Text>
        {here ? (
          <Text numberOfLines={2} style={[u.muted, { color: c.text }]}>
            {here}
          </Text>
        ) : null}
        {f.overview ? (
          <Text numberOfLines={2} style={u.soft}>
            {f.overview}
          </Text>
        ) : null}
        {onPick ? <Button label="pick release" kind="outline" onPress={onPick} style={{ alignSelf: 'flex-start', marginTop: 6 }} /> : null}
        {onFindThis ? <Button label="find this" kind="outline" icon="find" onPress={onFindThis} style={{ alignSelf: 'flex-start', marginTop: 6 }} /> : null}
      </View>
      {f.in_library ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${f.title}: ${hereLine(f) ?? 'added'}`} disabled={busy} hitSlop={12} onPress={onAdd} style={{ opacity: busy ? 0.5 : 1 }}>
          <StatusPill status={f.status === 'done' || f.status === 'partial' ? 'in library' : 'added'} />
        </Pressable>
      ) : (
        <Button label="add" kind="outline" busy={busy} onPress={onAdd} />
      )}
    </View>
  );
}

export type Finding = { q: string; loading: boolean; editions?: boolean; results?: FoundResults; error?: string };

/** one search at a time, run on return: the metadata servers turn away a search per letter */
export function useFind() {
  const [state, setState] = useState<Finding>({ q: '', loading: false });
  const latest = useRef(0);
  const typed = useRef('');
  /** `editions` lists what can be downloaded of one book, to choose by hand */
  /** `only` searches one kind (the missing screen's book search) */
  const run = (text: string, editions = false, only?: FindKind) => {
    const q = text.trim();
    const n = ++latest.current;
    if (!editions) typed.current = q;
    if (!q) return setState({ q: '', loading: false });
    setState({ q, loading: true, editions });
    api
      .find(q, editions ? 'books' : only, editions)
      .then((results) => latest.current === n && setState({ q, loading: false, editions, results }))
      .catch((e: Error) => latest.current === n && setState({ q, loading: false, editions, error: e.message }));
  };
  const { q, results, editions } = state;
  const asking = results?.pending?.[0];
  // musicbrainz takes seconds and shelfmark up to minutes: ask again until they're in, through an api restart too
  const misses = useRef(0);
  useEffect(() => {
    if (!asking) return;
    const n = latest.current;
    const timer = setTimeout(() => {
      api
        .find(q, asking, editions)
        .then((next) => {
          misses.current = 0;
          if (latest.current === n) setState((s) => (s.results ? { ...s, results: mergeFound(s.results, asking, next) } : s));
        })
        .catch((e: Error) => {
          const again = ++misses.current < 8;
          if (!again) misses.current = 0;
          if (latest.current === n)
            setState((s) => {
              if (!s.results) return s;
              const kept = s.results.results.filter((f) => f.kind === asking);
              return { ...s, results: mergeFound(s.results, asking, again ? { results: kept, errors: s.results.errors, pending: [asking] } : { results: kept, errors: { [asking]: e.message } }) };
            });
        });
    }, 3000);
    return () => clearTimeout(timer);
  }, [q, results, asking, editions]);
  // shelfmark's editions search takes minutes: start it for the top book while Mars looks, the tap reuses it (same query, same api key)
  const prefetched = useRef('');
  useEffect(() => {
    if (editions || !results || q !== typed.current || prefetched.current === q) return;
    const wanted = prefetchEditions(results);
    if (!wanted) return;
    prefetched.current = q;
    api.find(wanted, 'books', true).catch(() => {});
  }, [q, results, editions]);
  const update = (f: Found, now: Already) =>
    setState((s) => (s.results ? { ...s, results: { ...s.results, results: s.results.results.map((x) => (key(x) === key(f) ? { ...x, ...now } : x)) } } : s));
  const added = (f: Found) => update(f, { in_library: true, status: f.status, progress: null, note: null });
  return { ...state, run, update, added, back: () => run(typed.current) };
}

/** tv, movies, music, books, comics and manga that aren't on ares yet: results of the last search (what was added lives in missing → status) */
export function FindNew({ find, start = 'all' }: { find: ReturnType<typeof useFind>; start?: 'all' | FindKind }) {
  const u = useUi();
  const { c } = useTheme();
  const [kind, setKind] = useState<'all' | FindKind>(start);
  const [busy, setBusy] = useState<string | null>(null);
  const [picking, setPicking] = useState<{ q: string; f: Found } | null>(null);
  const [vaulting, setVaulting] = useState<{ f: Found; again: boolean } | null>(null);
  const author = (f: Found) => f.creator?.split(', ')[0];
  const workId = (f: Found) => (isWork(f) ? f.id : undefined);
  const reuseNote = async (n: VaultNote, f: Found) => {
    try {
      const r = await api.vaultUse(n.note, workId(f));
      refreshKeys('missing', 'search/requests');
      Alert.alert('using the note', r.picked ? `${n.title}: ares looks for an edition now (missing → status).` : r.requeued ? `${n.title}: the finder looks for it again on its next run.` : `${n.title} is already in calibre.`);
    } catch (e) {
      Alert.alert('not done', (e as Error).message);
    }
  };
  /** the book already has a note: use it, make a second one (section picker, or straight on when one was picked), or stop */
  const askExisting = (f: Found, n: VaultNote, section?: string, lang?: 'en' | 'pt') => {
    const [title, message] = existingAsk(n);
    Alert.alert(title, message, [
      { text: 'use it', onPress: () => reuseNote(n, f) },
      { text: 'create a new one', onPress: () => (section ? findThis(f, section, lang, true) : setVaulting({ f, again: true })) },
      { text: 'cancel', style: 'cancel' },
    ]);
  };
  /** asked again at the tap: the search may be minutes old. An older api has no such check */
  const check = async (f: Found): Promise<Found> => {
    setBusy(key(f));
    try {
      const now = await api.findAlready(f);
      if (now.status === 'unknown') return { ...f, status: 'unknown', note: now.note };
      find.update(f, now);
      return { ...f, ...now };
    } catch (e) {
      return e instanceof ApiError && e.status === 404 ? f : { ...f, status: 'unknown', note: null };
    } finally {
      setBusy(null);
    }
  };
  const startFindThis = async (f: Found) => {
    const now = await check(f);
    if (!now.in_library && now.status !== 'downloaded') return askVault(f);
    Alert.alert(hereTitle(now), hereLine(now) ?? undefined, [
      { text: 'find it anyway', onPress: () => askVault(f) },
      { text: 'cancel', style: 'cancel' },
    ]);
  };
  const askVault = async (f: Found) => {
    let n: VaultNote | null = null;
    try {
      n = (await api.vaultExisting(f.title, author(f))).existing;
    } catch {} // the api checks again when the note is sent
    if (n) askExisting(f, n);
    else setVaulting({ f, again: false });
  };
  const findThis = async (f: Found, section: string, lang?: 'en' | 'pt', again = false) => {
    try {
      const r = await api.vaultBook({ title: f.title, author: author(f), section, lang, id: workId(f) }, again);
      refreshKeys('missing', 'search/requests');
      Alert.alert('sent to the vault', `${r.book.title} goes to ${r.book.section}; ${r.picked ? 'ares looks for an edition now (missing → status).' : 'the finder looks for it on its next run.'}`);
    } catch (e) {
      const m = (e as Error).message;
      const n = e instanceof ApiError && e.status === 409 ? existingNote(e.detail) : null;
      if (n) askExisting(f, n, section, lang);
      else if (e instanceof ApiError && e.status === 422 && m.includes('which edition'))
        Alert.alert('which edition?', m.replace(/^422 /, '').replace(/: which edition.*$/, ''), [
          { text: 'english', onPress: () => findThis(f, section, 'en', again) },
          { text: 'portuguese', onPress: () => findThis(f, section, 'pt', again) },
          { text: 'cancel', style: 'cancel' },
        ]);
      else Alert.alert('not sent', m);
    }
  };

  const add = async (f: Found) => {
    setBusy(key(f));
    try {
      find.added(await api.findAdd(f));
      refreshKeys('search/requests');
    } catch (e) {
      Alert.alert('not added', (e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const confirm = async (f: Found) => {
    const now = await check(f);
    const edition = isWork(f) ? [{ text: 'choose an edition', onPress: () => find.run(editionsQuery(f), true) }] : [];
    if (now.in_library) Alert.alert(now.status === 'unknown' ? f.title : hereTitle(now), hereLine(now) ?? undefined, [...edition, { text: 'ok', style: 'cancel' }]);
    else Alert.alert(`add ${f.title}?`, [hereLine(now), addNote(f)].filter(Boolean).join('\n\n'), [{ text: 'add', onPress: () => add(f) }, ...edition, { text: 'cancel', style: 'cancel' }]);
  };

  if (!find.q) return <Empty>type a title and search: tv, movies, music, books, comics and manga that aren’t on ares yet. what you add shows up in missing → status.</Empty>;
  if (picking && picking.q === find.q) return <PickRelease key={key(picking.f)} f={picking.f} check={check} onBack={() => setPicking(null)} onGrabbed={find.added} />;
  const kinds = FIND_KINDS.filter((k) => (find.editions ? k === 'books' : kind === 'all' || k === kind));
  const all = find.results?.results ?? [];
  const errors = kinds.filter((k) => find.results?.errors?.[k]);
  const waiting = kinds.filter((k) => find.results?.pending?.includes(k));
  const needs = kind !== 'all' && !find.editions ? find.results?.needs?.[kind] : undefined;
  return (
    <>
      {find.editions ? <SectionHead title={`editions of ${find.q}`} right="all results" onPress={find.back} /> : <Chips<'all' | FindKind> items={['all', ...FIND_KINDS]} value={kind} onChange={setKind} />}
      {find.loading ? <ActivityIndicator accessibilityLabel="searching" color={c.muted} style={{ paddingVertical: 24 }} /> : null}
      {find.error ? <ErrorBox error={find.error} onRetry={() => find.run(find.q, find.editions)} /> : null}
      {errors.map((k) => (
        <Text key={k} style={[u.soft, { color: c.warn }]}>
          {k}: {find.results!.errors![k]}
        </Text>
      ))}
      {kinds.map((k) => {
        const of = all.filter((f) => f.kind === k);
        const shown = kind === 'all' && !find.editions ? of.slice(0, 5) : of;
        if (!of.length) return null;
        return (
          <View key={k}>
            {find.editions ? null : <SectionHead title={k} right={of.length > shown.length ? `all ${of.length}` : undefined} onPress={() => setKind(k)} />}
            {shown.map((f) => (
              <FoundRow
                key={key(f)}
                f={f}
                busy={busy === key(f)}
                onAdd={() => confirm(f)}
                onPick={canPick(f) ? () => setPicking({ q: find.q, f }) : undefined}
                onFindThis={f.kind === 'books' && !f.in_library ? () => startFindThis(f) : undefined}
              />
            ))}
          </View>
        );
      })}
      {needs ? <Empty>{needs}</Empty> : null}
      {waiting.length && !find.loading ? (
        <View style={[u.row, { gap: 10, paddingVertical: 8 }]}>
          <ActivityIndicator color={c.muted} />
          <Text style={u.soft}>{waiting.includes('books') ? 'asking shelfmark for books, up to a few minutes…' : 'asking musicbrainz…'}</Text>
        </View>
      ) : null}
      {find.results && !waiting.length && !needs && !errors.length && !all.some((f) => kinds.includes(f.kind)) ? <Empty>nothing found for “{find.q}”.</Empty> : null}
      <SectionSheet open={!!vaulting} title={vaulting ? `find ${vaulting.f.title}: add it to` : ''} onClose={() => setVaulting(null)} onPick={(s) => vaulting && findThis(vaulting.f, s, undefined, vaulting.again)} />
    </>
  );
}
