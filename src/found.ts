import type { FindKind, FindStatus, Found, FoundRequest, FoundResults, Part, PickedRelease, PickInfo, Release, VaultNote } from './api';

export const FIND_KINDS: FindKind[] = ['tv', 'movies', 'music', 'books', 'comics', 'manga'];

const SOURCE: Record<string, string> = { gutenberg: 'gutenberg', standardebooks: 'standard ebooks', openlibrary: 'open library' };
const typeName = (t?: string | null) => (t ? (SOURCE[t] ?? t) : null);

/** music says what it is; a book's type is its source, shown on its own line */
export const foundLine = (f: Pick<Found, 'kind' | 'type' | 'year' | 'creator'>) =>
  [f.kind === 'music' ? f.type : null, f.creator, f.year].filter(Boolean).join(' · ');

export const sourceLine = (f: Pick<Found, 'type' | 'source' | 'detail'>) => [f.detail, f.source ?? typeName(f.type)].filter(Boolean).join(' · ');

/** a book found as a work: adding it picks the edition */
export const isWork = (f: Pick<Found, 'kind' | 'type'>) => f.kind === 'books' && (f.type === 'openlibrary' || f.type === 'hardcover');

/** add on a work goes straight to its editions, unless ares has it or is getting it */
export const opensPicker = (f: Pick<Found, 'status' | 'in_library'>) => !f.in_library && f.status !== 'downloaded';

/** an empty edition list */
export const noEdition = (f: Pick<Found, 'kind' | 'type' | 'title' | 'in_library'>) =>
  `no edition of “${f.title}” right now.${isWork(f) && !f.in_library ? ' let ares choose, and it looks again every 6 hours, up to 5 tries.' : ''}`;

/** a request as the book its editions are for */
export const requestWork = (r: Pick<FoundRequest, 'kind' | 'id' | 'title' | 'creator' | 'type' | 'status' | 'detail'>): Found => ({ kind: r.kind, id: r.id, title: r.title, creator: r.creator, type: r.type, status: r.status, note: r.detail, in_library: false });

/** what "choose an edition" searches for; the api keys its shelfmark search on it */
export const editionsQuery = (f: Pick<Found, 'title' | 'creator'>) => [f.title, f.creator?.split(', ')[0]].filter(Boolean).join(' ').trim();

/** the top book of a search, when tapping it could ask for its editions: worth starting that search early */
export const prefetchEditions = (r: Pick<FoundResults, 'results'>) => {
  const top = r.results.find((f) => f.kind === 'books');
  return top && isWork(top) && !top.in_library ? editionsQuery(top) : null;
};

const percent = (p: number) => `${Math.min(99, Math.round(p * 100))}%`;

const STATUS: Partial<Record<FindStatus, string>> = {
  new: 'not added',
  wanted: 'waiting for a release',
  downloading: 'downloading',
  partial: 'partly in library',
  done: 'in library',
  failed: 'failed',
  removed: 'removed',
  unknown: "can't tell right now",
};

export const requestLine = (r: Pick<FoundRequest, 'kind' | 'status' | 'progress' | 'detail'>) => {
  if (r.status === 'downloading' && r.progress === 1) return 'downloaded, not in the library yet';
  if (r.status === 'downloading' && r.progress != null) return `downloading, ${percent(r.progress)}`;
  if (r.kind === 'books' && r.status === 'wanted') return r.detail === 'looking for an edition' ? r.detail : 'queued';
  if (r.kind === 'manga' && r.status === 'wanted') return 'waiting for chapters';
  return STATUS[r.status] ?? r.status;
};

const HERE: Partial<Record<FindStatus, string>> = {
  done: 'in the library',
  partial: 'partly in the library',
  downloading: 'downloading',
  downloaded: 'downloaded · not in the library yet',
  queued: 'asked for · waiting in the import queue',
  held: 'asked for · on hold, ares is holding these for now',
  paused: 'added · nothing is looking for it',
  failed: 'tried before · failed',
  trash: 'taken off ares · still in the trash',
  removed: 'was on ares before · taken off',
  unknown: "couldn't check what's already on ares",
};
const LOOKING: Partial<Record<FindKind, string>> = { books: 'asked for · looking for an edition', manga: 'asked for · waiting for chapters' };

/** what ares already has or does with a title, null when nothing */
export const hereLine = (f: Pick<Found, 'kind' | 'status' | 'progress' | 'note'>) => {
  const line = f.status === 'wanted' ? (LOOKING[f.kind] ?? 'asked for · looking for a release') : HERE[f.status];
  if (!line) return null;
  const note = f.kind === 'books' && f.status === 'wanted' ? null : f.note;
  return [line, f.status === 'downloading' && f.progress != null ? percent(f.progress) : null, note].filter(Boolean).join(' · ');
};

const WHERE: Partial<Record<FindStatus, string>> = { done: 'already in the library', partial: 'already partly in the library', paused: 'already added', trash: 'in the trash' };

/** the alert's title when there is nothing to add */
export const hereTitle = (f: Pick<Found, 'title' | 'status'>) => `${f.title} is ${WHERE[f.status] ?? 'already on its way'}`;

/** what adding does, for the confirm */
export const addNote = (f: Pick<Found, 'kind' | 'type'>) => {
  if (f.kind === 'tv') return 'sonarr follows the whole series and looks for every missing episode.';
  if (f.kind === 'movies') return 'radarr follows the movie and looks for it.';
  if (f.type === 'shelfmark') return 'shelfmark downloads this edition and puts it in the calliope library.';
  if (f.kind === 'comics') return 'kapowarr follows the volume and looks for every issue.';
  if (f.kind === 'manga') return 'suwayomi looks for it in its sources and downloads every chapter.';
  if (isWork(f)) return 'add an edition below, or let ares choose: the free one when there is one, else the best on shelfmark.';
  if (f.kind === 'books') return 'ares downloads it and puts it in the calliope library.';
  if (f.type === 'song') return 'lidarr follows the album this song is on and looks for it.';
  return f.type === 'artist' ? 'lidarr follows the artist and looks for every album.' : 'lidarr follows only this album and looks for it.';
};

/** tv, movies and music can be had by picking a release */
export const canPick = (f: Pick<Found, 'kind'>) => f.kind === 'tv' || f.kind === 'movies' || f.kind === 'music';

export const bytes = (n?: number | null) => (n ? (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`) : 'size unknown');

const age = (days?: number | null) => (days == null ? null : days < 1 ? 'today' : days < 60 ? `${days}d` : days < 730 ? `${Math.round(days / 30)} months` : `${Math.floor(days / 365)} years`);

export const releaseLine = (r: Pick<Release, 'size' | 'seeders' | 'leechers' | 'quality'>) =>
  [bytes(r.size), `${r.seeders} seeding`, `${r.leechers} leeching`, r.quality].filter(Boolean).join(' · ');
export const releaseSource = (r: Pick<Release, 'indexer' | 'age_days'>) => [r.indexer, age(r.age_days)].filter(Boolean).join(' · ');

/** the badge says portuguese first, then how */
export const langBadge = (l?: string | null) => (!l ? null : l === 'pt-br' ? l : `pt-br ${l}`);

const numeral = (s: string) => (/^\d{1,4}$/.test(s.trim()) ? Number(s) : undefined);
export const partOf = (season: string, episode: string): Part => {
  const s = numeral(season);
  return s == null || s > 999 ? {} : { season: s, ...(numeral(episode) == null ? {} : { episode: numeral(episode) }) };
};

const QUEUE: Record<string, string> = { queued: 'release queued', working: 'release sent to qbittorrent', done: 'release finished' };
export const pickedLine = (p: Pick<PickedRelease, 'status' | 'error'>) => QUEUE[p.status] ?? `release failed: ${(p.error ?? p.status).replaceAll('_', ' ')}`;

/** where a request came from: the book source, else its kind */
export const requestSource = (r: Pick<FoundRequest, 'kind' | 'type'>) => (r.kind === 'books' ? (typeName(r.type) ?? r.kind) : r.kind);

/** a later answer for one kind replaces that kind's results and errors */
export function mergeFound(old: FoundResults, kind: FindKind, next: FoundResults): FoundResults {
  return {
    results: [...old.results.filter((f) => f.kind !== kind), ...next.results],
    errors: { ...old.errors, [kind]: next.errors?.[kind] },
    pending: [...(old.pending ?? []).filter((k) => k !== kind), ...(next.pending ?? [])],
    needs: old.needs,
  };
}

/** the existing note in a find this 409 (`ApiError.detail`), if that's what it was */
export const existingNote = (detail: unknown): VaultNote | null => {
  const e = (detail as { existing?: VaultNote } | null | undefined)?.existing;
  return e && typeof e.note === 'string' ? e : null;
};

/** the question find this asks when the book already has a note: [alert title, message] */
export const existingAsk = (n: Pick<VaultNote, 'title' | 'author' | 'sections' | 'in_calibre' | 'pending'>): [string, string] => {
  const where = n.sections.length ? n.sections.join(', ') : 'inbox';
  const state = n.pending ? 'not written to the vault yet' : n.in_calibre ? 'already in calibre' : 'not in calibre yet';
  return [`this book already has a note in ${where}`, `${n.title}${n.author ? ` by ${n.author}` : ''}, ${state}. use it?`];
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const when = (t: string) => {
  const d = new Date(t);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} at ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const triesLine = (n: number) => (n === 1 ? '1 try' : `${n} tries`);

/** a book pick in words, for the request's detail: what happens next */
export const pickNext = (p: Pick<PickInfo, 'state' | 'tries' | 'next' | 'rule'>) => {
  if (p.state === 'searching') return 'looking for an edition now';
  if (p.state === 'sent') return 'an edition was sent';
  if (p.state === 'done') return 'in the library';
  if (p.rule) return 'waits for you to choose an edition';
  if (p.state === 'gave up') return `gave up after ${triesLine(p.tries)}`;
  return p.next ? `tries again ${when(p.next)}` : 'not tried again by itself';
};

/** the pick failed for want of a good edition (none matched, or the language rule refused it): the api's `edition` flag,
 * else (an older api) the messages it writes then */
export const editionError = (p: Pick<PickInfo, 'rule' | 'edition' | 'error'>) =>
  p.edition ?? (!!p.rule || /choose (one|an edition) by hand$/.test(p.error ?? ''));

/** what can be done about a failed pick: always try again, and choose an edition when the edition was the problem */
export const pickActions = (p?: Pick<PickInfo, 'state' | 'rule' | 'edition' | 'error'> | null): ('retry' | 'edition')[] =>
  !p || (p.state !== 'failed' && p.state !== 'gave up') ? [] : editionError(p) ? ['retry', 'edition'] : ['retry'];
