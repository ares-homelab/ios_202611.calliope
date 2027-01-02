import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { api, Book, BookFull, Entry as PathEntry, EntryStatus, net, OfflineError, onNet, Path, pathKey, Pins, Section, sectionKey, VocabChange, VocabWord, Workflow, type Highlight, type Highlights, type Lib, type NewMark } from './api';
import { LOOKUP } from './marks';
import { clearDir, readJson, writeJson } from './files';

type Entry = { data?: unknown; at?: number; error?: string; loading: boolean };
const entries = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();
const EMPTY: Entry = { loading: false };

const cacheName = (key: string) => `cache/${key.replace(/[^a-z0-9]+/gi, '_')}.json`;

const emit = (key: string) => listeners.get(key)?.forEach((fn) => fn());

function set(key: string, next: Partial<Entry>) {
  entries.set(key, { ...(entries.get(key) ?? EMPTY), ...next });
  emit(key);
}

function hydrate(key: string) {
  if (entries.has(key)) return;
  const saved = readJson<{ at: number; data: unknown } | null>(cacheName(key), null);
  entries.set(key, saved ? { data: saved.data, at: saved.at, loading: false } : { loading: false });
}

const inflight = new Map<string, Promise<void>>();

export function load(key: string, fetcher: () => Promise<unknown>) {
  const running = inflight.get(key);
  if (running) return running;
  hydrate(key);
  set(key, { loading: true });
  const p = fetcher()
    .then((data) => {
      const at = Date.now();
      set(key, { data, at, error: undefined, loading: false });
      writeJson(cacheName(key), { at, data });
    })
    .catch((e: Error) => set(key, { error: e.message || 'something went wrong', loading: false }))
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

const fetchers = new Map<string, () => Promise<unknown>>();

export function useResource<T>(key: string, fetcher: () => Promise<T>) {
  fetchers.set(key, fetcher);
  const subscribe = useCallback(
    (fn: () => void) => {
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key)!.add(fn);
      return () => {
        listeners.get(key)!.delete(fn);
      };
    },
    [key],
  );
  const entry = useSyncExternalStore(subscribe, () => {
    hydrate(key);
    return entries.get(key) ?? EMPTY;
  });
  useEffect(() => {
    load(key, () => fetchers.get(key)!());
  }, [key]);
  const refresh = useCallback(() => load(key, () => fetchers.get(key)!()), [key]);
  return { data: entry.data as T | undefined, at: entry.at, error: entry.error, loading: entry.loading, refresh };
}

export const refreshKeys = (...keys: string[]) =>
  Promise.all(keys.filter((k) => fetchers.has(k)).map((k) => load(k, fetchers.get(k)!)));

export const refreshPrefix = (prefix: string, except?: string) => refreshKeys(...[...fetchers.keys()].filter((k) => k.startsWith(prefix) && !(except && k.endsWith(except))));

export const refreshAll = () => flush().then(() => refreshKeys(...fetchers.keys()));

export const peek = <T>(key: string) => (hydrate(key), entries.get(key)?.data as T | undefined);

export function patch<T>(key: string, fn: (data: T) => T) {
  hydrate(key);
  const e = entries.get(key);
  if (e?.data === undefined) return;
  const data = fn(e.data as T);
  set(key, { data });
  writeJson(cacheName(key), { at: e.at, data });
}

export function clearCache() {
  entries.clear();
  clearDir('cache');
  for (const k of listeners.keys()) emit(k);
}

let netSnap = { ...net };
onNet(() => {
  netSnap = { ...net };
});
export const useNet = () => useSyncExternalStore(onNet, () => netSnap);

export type Pending =
  | { kind: 'status'; book_id: number; title: string; workflow: Workflow }
  | { kind: 'pins'; pins: Pins; label: string }
  | { kind: 'position'; book_id: number; title: string; track: number; seconds: number; listened: number; at?: number }
  | { kind: 'readpos'; lib: Lib; book_id: number; title: string; xpointer?: string | null; page?: number | null; at?: number }
  | { kind: 'mark'; key: string; book_id: number; label: string; m: NewMark }
  | { kind: 'unmark'; id: string; book_id: number; label: string }
  | { kind: 'resolve'; item: string; book_id: number; label: string; definition: string | null; resolved: boolean }
  | { kind: 'vocab'; id: string; label: string; change: VocabChange }
  | { kind: 'quote'; id: string; label: string; tags: string[] }
  | { kind: 'ao3'; work_id: number; action: 'add' | 'update'; label: string };

// 'send' items queued by 0.4.0 and earlier are dropped: the mirror copies every book
let outbox: Pending[] = readJson<Pending[]>('outbox.json', []).filter((p) => (p.kind as string) !== 'send');
const outboxListeners = new Set<() => void>();
const saveOutbox = (next: Pending[]) => {
  outbox = next;
  writeJson('outbox.json', outbox);
  outboxListeners.forEach((fn) => fn());
};

export const useOutbox = () =>
  useSyncExternalStore(
    (fn) => {
      outboxListeners.add(fn);
      return () => {
        outboxListeners.delete(fn);
      };
    },
    () => outbox,
  );

const same = (a: Pending, b: Pending) =>
  a.kind === b.kind &&
  (a.kind === 'mark' ? b.kind === 'mark' && a.key === b.key : a.kind === 'unmark' ? b.kind === 'unmark' && a.id === b.id : a.kind === 'resolve' ? b.kind === 'resolve' && a.item === b.item : a.kind === 'pins' || (a.kind === 'ao3' && b.kind === 'ao3' && a.work_id === b.work_id) || ((a.kind === 'vocab' || a.kind === 'quote') && 'id' in b && a.id === b.id) || ('book_id' in a && 'book_id' in b && a.book_id === b.book_id && (a.kind !== 'readpos' || (b.kind === 'readpos' && a.lib === b.lib))));

const run = (p: Pending): Promise<unknown> =>
  p.kind === 'status'
    ? api.setStatus(p.book_id, p.workflow)
    : p.kind === 'pins'
      ? api.setPins(p.pins)
      : p.kind === 'position'
        ? api.position(p.book_id, { track: p.track, seconds: p.seconds, listened: p.listened, at: p.at && p.at / 1000 })
        : p.kind === 'readpos'
          ? api.readPosition(p.lib, p.book_id, { xpointer: p.xpointer, page: p.page, at: p.at && p.at / 1000 })
          : p.kind === 'mark'
            ? api.addMark(p.book_id, p.m)
            : p.kind === 'unmark'
              ? api.removeMark(p.id)
              : p.kind === 'resolve'
                ? api.resolve(p.book_id, p.item, { definition: p.definition, resolved: p.resolved })
                : p.kind === 'vocab'
                  ? api.setVocab(p.id, p.change)
                  : p.kind === 'quote'
                    ? api.setQuote(p.id, p.tags)
                    : p.kind === 'ao3'
                      ? api.fanficQueue([{ action: p.action, work_id: p.work_id }])
                      : Promise.resolve();

const marked = (p: Pending) => ('book_id' in p ? [`highlights/${p.book_id}`, `lookup/${p.book_id}`, 'highlights'] : []);

const AFTER: Record<Pending['kind'], (p: Pending) => string[]> = {
  status: (p) => ['books', 'paths', 'sections', 'home', 'reading', 'stats/', `book/${'book_id' in p ? p.book_id : ''}`],
  pins: () => ['pins', 'paths', 'sections', 'home'],
  position: () => [],
  readpos: () => [],
  mark: marked,
  unmark: marked,
  resolve: marked,
  vocab: () => [],
  quote: () => [],
  ao3: () => ['fanfic/status'],
};

type Pinnable = { section?: string; name: string; pinned?: boolean };
type WithEntries = { entries?: PathEntry[] };

function applyLocally(p: Pending) {
  if (p.kind === 'status') {
    const st = p.workflow.toLowerCase() as EntryStatus;
    const book = (b: Book) => (b.id === p.book_id ? { ...b, workflow: [p.workflow] } : b);
    const entries = <T extends WithEntries>(x: T): T => ({
      ...x,
      entries: x.entries?.map((e) => (e.calibre_id === p.book_id ? { ...e, status: st } : e)),
    });
    patch<Book[]>('books', (bs) => bs.map(book));
    patch<BookFull>(`book/${p.book_id}`, (b) => ({ ...b, workflow: [p.workflow] }));
    patch<Path[]>('paths', (ps) => ps.map((x) => entries({ ...x, books: x.books.map(book) })));
    patch<Section[]>('sections', (ss) => ss.map(entries));
  }
  if (p.kind === 'pins') {
    const pinned = new Set(p.pins.paths);
    const mark = <T extends Pinnable>(x: T, key: string): T => ({ ...x, pinned: pinned.has(key) });
    patch<Pins>('pins', () => p.pins);
    patch<Path[]>('paths', (ps) => ps.map((x) => mark(x, pathKey(x))));
    patch<Section[]>('sections', (ss) => ss.map((x) => mark(x, sectionKey(x.name))));
  }
  if (p.kind === 'vocab') patch<VocabWord[]>('vocab', (ws) => ws.map((w) => (w.id === p.id ? { ...w, ...p.change } : w)));
  if (p.kind === 'quote') patch<Record<string, string[]>>('quotes', (q) => ({ ...q, [p.id]: p.tags }));
}

function applyMarks(p: Pending) {
  if (p.kind !== 'mark' && p.kind !== 'unmark' && p.kind !== 'resolve') return;
  const lists = [`highlights/${p.book_id}`, `lookup/${p.book_id}`];
  if (p.kind === 'mark') {
    const h: Highlight = { id: `local-${p.key}`, kind: 'phone', chapter: p.m.chapter ?? null, page: null, text: p.m.text ?? null, note: p.m.note ?? null, color: null, created: new Date().toISOString(), mark: p.m.mark, doc: p.m.doc, block: p.m.block };
    patch<Highlight[]>(lists[0], (hs) => [...hs, h]);
    if (LOOKUP.includes(p.m.mark)) patch<Highlight[]>(lists[1], (hs) => [h, ...hs]);
    return;
  }
  const edit = (h: Highlight) => (p.kind === 'resolve' && h.id === p.item ? { ...h, resolved: p.resolved, definition: p.resolved ? p.definition : null } : h);
  const keep = (h: Highlight) => p.kind !== 'unmark' || h.id !== p.id;
  for (const k of lists) patch<Highlight[]>(k, (hs) => hs.filter(keep).map(edit));
  patch<Highlights>('highlights', (x) => ({ ...x, highlights: x.highlights.filter(keep).map(edit) }));
}

/** Runs a change on ares; when ares can't be reached it is applied locally and kept until the next sync. */
export async function perform(p: Pending): Promise<'done' | 'queued'> {
  applyLocally(p);
  applyMarks(p);
  const waiting = p.kind === 'unmark' ? outbox.find((x) => x.kind === 'mark' && `local-${x.key}` === p.id) : undefined;
  if (waiting) {
    saveOutbox(outbox.filter((x) => x !== waiting));
    return 'done';
  }
  try {
    await run(p);
    await refreshKeys(...AFTER[p.kind](p));
    return 'done';
  } catch (e) {
    if (!(e instanceof OfflineError)) throw e;
    const old = outbox.find((x) => same(x, p));
    const merged =
      p.kind === 'position' && old?.kind === 'position'
        ? { ...p, listened: p.listened + old.listened }
        : p.kind === 'vocab' && old?.kind === 'vocab'
          ? { ...p, change: { ...old.change, ...p.change } }
          : p;
    saveOutbox([...outbox.filter((x) => !same(x, p)), merged]);
    return 'queued';
  }
}

export async function flush() {
  for (const p of [...outbox]) {
    try {
      await run(p);
      saveOutbox(outbox.filter((x) => x !== p));
    } catch (e) {
      if (e instanceof OfflineError) return;
      saveOutbox(outbox.filter((x) => x !== p));
    }
  }
}
