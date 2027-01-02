import { getConfig } from './config';
import type { Lyrics, Reason } from './lyrictext';
import type { MarkKind } from './marks';

export type Workflow = 'TBR' | 'ONGOING' | 'READ' | 'DNF';
export const WORKFLOWS: Workflow[] = ['TBR', 'ONGOING', 'READ', 'DNF'];

export type Book = {
  id: number;
  title: string;
  authors: string[];
  types: string[];
  workflow: string[];
  series: string | null;
  series_index: number | null;
  has_cover: boolean;
  lists?: string[];
  /** has a copy on the kindle; null or missing from an older api */
  kindle?: boolean | null;
  /** held by the quality check, reasons in plain words */
  review?: string[] | null;
};

export type FanficBook = {
  id: number;
  title: string;
  authors: string[];
  fandom?: string;
  series?: string | null;
  series_index?: number | null;
  workflow?: string[];
  lists?: string[];
  has_cover?: boolean;
};

export type Article = {
  id: number;
  title: string;
  domain?: string | null;
  url?: string | null;
  reading_time?: number | null;
  created?: string | null;
  archived?: boolean;
  starred?: boolean;
  preview?: string | null;
};
/** inline formatting of a block; older apis send none, so text is always there too */
export type Run = { t: string; i?: boolean | null; b?: boolean | null; sup?: boolean | null; href?: string | null; note?: string | null };
export type Note = { t: string; r?: Run[] | null };
export type ArticleBlock = { kind: string; text: string; runs?: Run[] | null };
export type ArticleText = Article & { blocks?: ArticleBlock[]; notes?: Record<string, Note> | null; html?: string | null };

export type Lib = 'calliope' | 'fanfic';
export type ReadBlock = { k: string; t: string; x?: string | null; s: number; src?: string | null; r?: Run[] | null };
export type ReadChapter = { n: number; title?: string | null; s: number; words: number; blocks?: ReadBlock[]; notes?: Record<string, Note> | null };
export type TocEntry = { title: string; doc: number; block: number; level: number };
export type Spot = { doc: number; block: number; xpointer?: string | null; share: number; page?: number | null };
export type ReadKosync = { percentage: number; progress?: string | null; device?: string | null; updated?: string | null; spot?: Spot | null };
export type ReadInfo = {
  lib: Lib;
  id: number;
  title: string;
  authors: string[];
  format: 'epub' | 'pdf' | null;
  source: 'kindle' | 'calibre' | string;
  version: string;
  md5?: string | null;
  sync?: boolean;
  words?: number;
  pages?: number | null;
  toc?: TocEntry[];
  chapters: ReadChapter[];
  kosync?: ReadKosync | null;
  /** the phone's place kept on ares while the kindle has no copy of the book */
  phone?: ReadKosync | null;
};
export type FanficDetail = FanficBook & { description?: string | null; tags?: string[]; formats?: string[] };

export type FanficGroup = { name: string; fandom?: string | null; works: number; finished: number; words: number; words_read: number; seconds: number; last_read?: string | null };
export type FanficStats = {
  works: number;
  finished: number;
  words_read: number;
  seconds: number;
  days: number;
  streak: number;
  longest_streak: number;
  days_30: number;
  fandoms: FanficGroup[];
  relationships: FanficGroup[];
};

export type ListInfo = { name: string; calliope?: number; fanfic?: number };

export type BookDetail = Book & {
  description: string | null;
  tags: string[];
  languages: string[];
  year: number | null;
  isbn: string | null;
  formats: string[];
  on_kindle?: boolean;
};

export type Send = { book_id: number; requested: string; sent: string | null };
export type Pins = { books: number[]; paths: string[] };

export type Progress = { progress: number; page: number | null; pages: number | null; source: string; updated: string };

export type Membership = { kind: 'path' | 'section'; number: number | null; name: string; title?: string | null; books: number };

export type BookFull = BookDetail & {
  pages?: number | null;
  language?: string | null;
  time_read?: number;
  last_read?: string | null;
  progress?: Progress | null;
  on_kindle?: boolean;
  sent?: Send | null;
  paths?: Membership[];
  highlight_count?: number;
};

export type EntryStatus = 'read' | 'ongoing' | 'tbr' | 'dnf' | 'to find';

export type Entry = {
  n: number;
  title: string;
  author: string;
  free?: boolean;
  blurb?: string;
  section?: string | null;
  sections?: string[];
  group?: string | null;
  note?: string;
  calibre_id: number | null;
  status: EntryStatus;
  year?: number | null;
  has_cover?: boolean;
};

export type Path = {
  section: string;
  name: string;
  read: number;
  books: Book[];
  number?: number | null;
  description?: string | null;
  sections?: string[];
  entries?: Entry[];
  in_library?: number;
  to_find?: number;
  pinned?: boolean;
  up_next?: Entry | null;
};

export type Section = {
  name: string;
  title: string;
  order?: number | null;
  summary?: string | null;
  description: string;
  crosses: string[];
  entries: Entry[];
  in_library: number;
  read: number;
  pinned?: boolean;
};

export type Reading = {
  title: string;
  authors: string | null;
  calibre_id: number | null;
  page: number;
  pages: number;
  progress: number;
  last_read: string;
  source?: 'session' | 'kosync' | string;
};

export type Highlight = {
  id: string;
  kind: string;
  chapter: string | null;
  page: number | null;
  text: string | null;
  note: string | null;
  color: string | null;
  created: string | null;
  /** reading mark: underline, circle, ?, !, summary, question (kindle note prefix or made on the phone) */
  mark?: string | null;
  doc?: number | null;
  block?: number | null;
  definition?: string | null;
  resolved?: boolean;
};
export type NewMark = { mark: MarkKind; text?: string | null; note?: string | null; chapter?: string | null; doc?: number | null; block?: number | null; xpointer?: string | null };

export type AnyHighlight = Highlight & { book_title?: string | null; authors?: string | null; calibre_id?: number | null };
export type Highlights = { total: number; books: number; highlights: AnyHighlight[] };

export type Month = { month: string; hours: number; pages: number; days: number };
export type Session = { title: string | null; calibre_id: number | null; date: string; seconds: number; pages: number };

export type Stats = {
  hours: number;
  pages: number;
  days: number;
  streak: number;
  longest_streak: number;
  months: Month[];
  year?: number | null;
  year_hours?: number | null;
  year_days?: number | null;
  year_months?: Month[];
  library?: Partial<Record<Workflow | 'none', number>>;
  recent?: Session[];
};

export type Issue = { id: number; title: string; date: string | null; added: string; has_cover: boolean; sent: string | null; opened: boolean; on_kindle?: boolean; progress?: number | null };
export type Issues = { issues: Issue[]; next_issue: string | null; keep: number };

export type Home = {
  books_read?: number;
  seconds_30?: number;
  reading_days_30?: number;
  reading_days?: number;
  reading?: Reading[];
  last_sync?: string | null;
  path?: Path | null;
  latest_issue?: Issue | null;
  next_issue?: string | null;
};

export type AudioTrack = { n: number; title: string; seconds: number };
export type Resume = { track: number; seconds: number; progress: number; source: string; updated?: string | null };
export type Audiobook = {
  id: number;
  title: string;
  authors: string[];
  source: string;
  page?: string | null;
  readers?: string[];
  complete?: boolean;
  seconds: number;
  tracks?: AudioTrack[];
  resume?: Resume | null;
  has_cover?: boolean;
  chapters_total?: number | null;
  track_count?: number;
};
export type QueueItem = { position: number; id: number; title: string | null; kind: string; chapters_ready: number };
export type Para = { start: number; text: string; p: number; kind?: string; r?: Run[] | null };
export type AudioText = { track: number; title: string; paras: Para[]; exact: boolean };
export type Position = { track: number; seconds: number; listened: number; at?: number };

export type RecapTop = { kind: 'artist' | 'author'; name: string; seconds: number; plays?: number; books?: number };
export type Recap = {
  month: string;
  music_seconds: number;
  audiobook_seconds: number;
  reading_seconds: number;
  books_finished: number;
  streak: number;
  today?: { reading: number; listening: number };
  top: RecapTop[];
  path?: { name: string; number?: number | null; read: number; total: number; eta?: string | null } | null;
};
export type MixSong = { id: string; line?: string | null };
export type MixSection = { title: string; sub?: string; songs: MixSong[] };
export type MixCard = { id?: string | null; name: string; numeral: string; how: string; meaning: string; reversed?: boolean };
export type Mix = { id: string; kind: string; title: string; sub: string; color?: string; sections: MixSection[]; cards?: MixCard[]; interpretation?: string | null };
export type Wanted = { total: number; items: { title: string; artist: string; album?: string | null; duration?: number | null; plays: number; source: string; sources?: string[] }[] };

export type MissingKind = 'books' | 'songs' | 'tv' | 'movies' | 'comics' | 'manga';
export type MissingItem = {
  id: string;
  title: string;
  subtitle?: string | null;
  actions: string[];
  children: MissingItem[];
  count?: number;
  status?: string;
  progress?: number | null;
  detail?: string | null;
  monitored?: boolean | null;
  poster?: string | null;
  priority?: string | null;
  sections?: string[];
  links?: Record<string, string>;
};
export type MissingPage = { kind: MissingKind; total: number; page: number; size: number; items: MissingItem[]; errors?: Record<string, string> };
export type MissingCounts = { kind: 'all'; counts: Partial<Record<MissingKind, number | null>>; errors?: Record<string, string> };
export type VaultSection = { name: string; title: string };
export type ImportBook = { title: string; author: string; lang: string; original?: string | null; section: string; note: string; tags: string[]; priority?: string | null; series?: string | null; series_index?: number | null };
export type ImportResult = { dry: boolean; section: string; books: ImportBook[]; skipped: { line: string; title: string; reason: string }[]; needs_check: { line: string; reason: string; note?: string }[]; write: string | null };
/** a book note find this would duplicate (or one still waiting to be written: pending) */
export type VaultNote = { note: string; title: string; author: string; sections: string[]; in_calibre: boolean; pending: boolean };
export type VaultHit = { kind: 'vault'; id: string; title: string; creator?: string | null; type?: string | null; detail?: string | null; in_library: boolean };
/** a playlist ares imported from apple music (GET /applemusic/playlists) */
export type ImportedPlaylist = { name: string; status?: string; songs?: number; added?: number; pending?: number; waiting?: string[]; tracking?: boolean; folder?: string | null };
export type ImportAnswer = { name: string; status?: string; songs?: number; added?: number; pending?: number; part?: number; parts?: number; received?: number };

export type FindKind = 'tv' | 'movies' | 'music' | 'books' | 'comics' | 'manga';
export type FindStatus = 'new' | 'wanted' | 'paused' | 'queued' | 'held' | 'downloading' | 'downloaded' | 'partial' | 'done' | 'failed' | 'trash' | 'removed' | 'unknown';
/** what ares has of a title, or how far getting it is; `in_library`: add has nothing to do */
export type Already = { status: FindStatus; progress?: number | null; note?: string | null; in_library: boolean };
export type Found = { kind: FindKind; id: string; title: string; creator?: string | null; type?: string | null; source?: string | null; year?: number | null; overview?: string | null; detail?: string | null; poster?: string | null } & Already;
export type FoundResults = { results: Found[]; errors?: Partial<Record<FindKind, string>>; pending?: FindKind[]; needs?: Partial<Record<FindKind, string>> };
export type FoundRequest = Pick<Found, 'kind' | 'id' | 'title' | 'creator' | 'type' | 'year' | 'poster' | 'status'> & { added: string; progress?: number | null; detail?: string | null; releases?: PickedRelease[]; pick?: PickInfo | null };
/** a book's automatic pick: full last error, tries so far, the next automatic try (none once it gave up, or `rule`: the language rule refused it; `edition`: no edition was good enough, choosing one by hand helps) */
export type PickInfo = { state: 'searching' | 'sent' | 'failed' | 'gave up' | 'done' | string; error?: string | null; tries: number; next?: string | null; rule?: boolean; edition?: boolean; note?: string | null };
/** a release sent to the import queue */
export type PickedRelease = { id: string; title?: string | null; status: string; error?: string | null };
export type ReleaseKind = 'tv' | 'movies' | 'music';
export type Release = { guid: string; title: string; size?: number | null; seeders: number; leechers: number; indexer: string; age_days?: number | null; quality?: string | null; resolution?: string | null; language?: string | null; score: number };
export type Releases = { title?: string | null; results: Release[]; pending?: boolean };
export type Part = { season?: number; episode?: number };
export type ArtCandidate = { source: string; url?: string | null; thumb?: string | null; label?: string | null; nd_cover?: string | null };
export type ArtistPage = { top: string[]; image?: string | null };
export type SimilarArtist = { name: string; id?: string | null; cover?: string | null };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** the api's `detail` when it isn't plain text (find this's existing note) */
    public detail?: unknown,
  ) {
    super(message);
  }
}

export type TrashKind = 'album' | 'artist' | 'audiobook' | 'book' | 'fanfic' | 'comic' | 'manga';
export type TrashPlan = { kind: string; ref: string; title: string; subtitle?: string | null; size: number; songs?: number | null; audio?: boolean };
export type Trashed = { id: string; kind: string; title: string; subtitle?: string | null; size: number; by?: string | null; app?: string | null; removed_at: number; expires_at: number; warning?: string | null };
export type TrashShelf = { titles: { kind: TrashKind; ref: string; title: string; detail: string }[]; errors: string[] };

export class OfflineError extends Error {}

type Listener = () => void;
export const net = { online: null as boolean | null, syncedAt: null as number | null };
const netListeners = new Set<Listener>();
export const onNet = (fn: Listener) => {
  netListeners.add(fn);
  return () => {
    netListeners.delete(fn);
  };
};
const setNet = (online: boolean) => {
  net.online = online;
  if (online) net.syncedAt = Date.now();
  netListeners.forEach((fn) => fn());
};

export type DayStat = { date: string; read: number; heard: number; pages: number };
export type DayBook = { calibre_id: number | null; title: string; read: number; heard: number; pages: number };
export type Insights = {
  year: number;
  days: DayStat[];
  streak: number;
  best_streak: number;
  active_30: number;
  pages_per_day: number;
  books: number;
  pages: number;
  hours: number;
  finished: { month: number; calibre_id: number | null; title: string }[];
  sections: { name: string; books: number }[];
  hours_of_day: { read: number; heard: number }[];
  avg_session_min: number;
  pages_per_hour: number;
  heard_share: number;
  pace: { calibre_id: number | null; title: string; kind: 'read' | 'heard'; pages_per_hour: number | null; hours_left: number | null }[];
};

export const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${getConfig().token}` });

async function request<T>(path: string, init: RequestInit = {}, cfg: { url: string; token: string } = getConfig(), wait = 10000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), wait);
  let res: Response;
  try {
    res = await fetch(cfg.url + path, {
      ...init,
      signal: ctl.signal,
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json', ...init.headers },
    });
  } catch {
    setNet(false);
    throw new OfflineError("can't reach ares");
  } finally {
    clearTimeout(timer);
  }
  setNet(true);
  if (!res.ok) {
    let detail = res.statusText;
    let extra: unknown;
    try {
      const body = await res.json();
      if (typeof body.detail === 'string') detail = body.detail;
      else if (typeof body.detail?.message === 'string') [detail, extra] = [body.detail.message, body.detail];
    } catch {}
    throw new ApiError(res.status, res.status === 401 || res.status === 403 ? 'the token was refused' : `${res.status} ${detail}`, extra);
  }
  return (await res.json()) as T;
}

const put = <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) });

const q = (params: Record<string, string | number | boolean | undefined | null>) => {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

export const api = {
  hello: (cfg?: { url: string; token: string }) => request<{ hello: string }>('/hello', {}, cfg),
  home: () => request<Home>('/home'),
  books: () => request<Book[]>('/books'),
  fanficBooks: () => request<FanficBook[]>('/fanfic/books'),
  fanficStats: () => request<FanficStats>('/fanfic/stats'),
  lists: () => request<ListInfo[]>('/lists'),
  articles: () => request<Article[]>('/articles'),
  article: (id: number) => request<ArticleText>(`/articles/${id}`),
  book: (id: number) => request<BookFull>(`/books/${id}`),
  coverUrl: (id: number) => `${getConfig().url}/books/${id}/cover`,
  setStatus: (id: number, workflow: Workflow) => put<BookFull>(`/books/${id}/status`, { workflow }),
  pins: () => request<Pins>('/pins'),
  setPins: (pins: Pins) => put<Pins>('/pins', pins),
  paths: () => request<Path[]>('/paths'),
  path: (n: number) => request<Path>(`/paths/${n}`),
  sections: () => request<Section[]>('/sections'),
  section: (name: string) => request<Section>(`/sections/${encodeURIComponent(name)}`),
  reading: () => request<Reading[]>('/reading'),
  bookHighlights: (id: number) => request<Highlight[]>(`/books/${id}/highlights`),
  highlights: (p: { q?: string; book_id?: number; notes?: boolean } = {}) => request<Highlights>(`/highlights${q(p)}`),
  addMark: (id: number, m: NewMark) => request<Highlight>(`/books/${id}/marks`, { method: 'POST', body: JSON.stringify(m) }),
  removeMark: (id: string) => request<{ ok: boolean }>(`/marks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  lookup: (id: number) => request<Highlight[]>(`/books/${id}/lookup`),
  resolve: (id: number, item: string, r: { definition?: string | null; resolved: boolean }) => put<Highlight>(`/books/${id}/lookup/${encodeURIComponent(item)}`, r),
  stats: (year?: number) => request<Stats>(`/stats${q({ year })}`),
  insights: (year?: number) => request<Insights>(`/stats/insights${q({ year })}`),
  statsDay: (date: string) => request<DayBook[]>(`/stats/day/${date}`),
  issues: () => request<Issues>('/issues'),
  vocab: () => request<VocabWord[]>('/vocab'),
  setVocab: (id: string, change: VocabChange) => put<VocabWord>(`/vocab/${encodeURIComponent(id)}`, change),
  quotes: () => request<Record<string, string[]>>('/quotes'),
  setQuote: (id: string, tags: string[]) => put<{ tags: string[] }>(`/quotes/${encodeURIComponent(id)}`, { tags }),
  audiobooks: () => request<Audiobook[]>('/audiobooks'),
  audiobook: (id: number) => request<Audiobook>(`/audiobooks/${id}`),
  audioText: (id: number, n: number) => request<AudioText>(`/audiobooks/${id}/text/${n}`),
  trackUrl: (id: number, n: number) => `${getConfig().url}/audiobooks/${id}/tracks/${n}`,
  /** a song as a cached m4a with byte ranges, so length and seeking are exact (navidrome's own transcodes aren't) */
  musicStreamUrl: (id: string, kbps: number) => `${getConfig().url}/music/stream/${encodeURIComponent(id)}?kbps=${kbps}`,
  position: (id: number, p: Position) => put<{ applied: boolean; resume?: Resume }>(`/audiobooks/${id}/position`, p),
  audioQueue: () => request<QueueItem[]>('/audioqueue'),
  recap: (month?: string) => request<Recap>(`/recap${q({ month })}`),
  mixes: () => request<Mix[]>('/mixes'),
  mix: (id: string) => request<Mix>(`/mixes/${encodeURIComponent(id)}`),
  played: (songs: { id: string; at: string; seconds: number; title?: string; artist?: string; album?: string }[]) => request<{ ok: boolean }>('/plays', { method: 'POST', body: JSON.stringify(songs) }),
  find: (text: string, kind?: FindKind, editions?: boolean) => request<FoundResults>(`/search${q({ q: text, kind, editions })}`, {}, undefined, 60000),
  findAlready: ({ kind, id, title, creator, type, year }: Found) => request<Already>(`/search/already${q({ kind, id, title, creator, type, year })}`, {}, undefined, 20000),
  /** `work`: the book an edition was picked for; it gets the vault note */
  findAdd: ({ kind, id, title, creator }: Found, work?: Found) =>
    request<Found>('/search/add', { method: 'POST', body: JSON.stringify({ kind, id, title, creator, work: work && { id: work.id, title: work.title, creator: work.creator } }) }, undefined, 60000),
  releases: (f: Pick<Found, 'kind' | 'id'>, part: Part) => request<Releases>(`/search/releases${q({ kind: f.kind, id: f.id, ...part })}`, {}, undefined, 60000),
  grabRelease: (f: Pick<Found, 'kind' | 'id'>, guid: string, part: Part) => request<FoundRequest>('/search/releases/grab', { method: 'POST', body: JSON.stringify({ kind: f.kind, id: f.id, guid, ...part }) }, undefined, 200000),
  findRequests: () => request<FoundRequest[]>('/search/requests', {}, undefined, 30000),
  retryPick: (id: string) => request<PickInfo>('/search/picks/retry', { method: 'POST', body: JSON.stringify({ id }) }),
  clearRequests: () => request<{ dropped: number }>('/search/requests/clear', { method: 'POST' }, undefined, 60000),
  wanted: () => request<Wanted>('/wanted'),
  missingCounts: () => request<MissingCounts>('/missing?kind=all', {}, undefined, 60000),
  missing: (kind: MissingKind, page = 1, size = 50) => request<MissingPage>(`/missing${q({ kind, page, size })}`, {}, undefined, 60000),
  missingAction: (kind: MissingKind, id: string, action: string, value?: string | null) =>
    request<{ ok: boolean; write?: string }>('/missing/action', { method: 'POST', body: JSON.stringify({ kind, id, action, value }) }, undefined, action === 'delete_files' ? 600000 : 60000),
  trash: () => request<Trashed[]>('/trash', {}, undefined, 20000),
  trashShelf: () => request<TrashShelf>('/trash/shelf', {}, undefined, 30000),
  trashPlan: (kind: TrashKind, ref: string) => request<TrashPlan>('/trash/plan', { method: 'POST', body: JSON.stringify({ kind, ref }) }, undefined, 60000),
  trashRemove: (kind: TrashKind, ref: string) => request<Trashed>('/trash/remove', { method: 'POST', body: JSON.stringify({ kind, ref }) }, undefined, 600000),
  trashRestore: (id: string) => request<Trashed>(`/trash/${encodeURIComponent(id)}/restore`, { method: 'POST' }, undefined, 600000),
  vaultSections: () => request<VaultSection[]>('/vault/sections'),
  vaultImport: (text: string, dry: boolean, section?: string | null) =>
    request<ImportResult>(`/vault/import${q({ dry })}`, { method: 'POST', body: JSON.stringify({ text, section }) }, undefined, 300000),
  vaultBook: (b: { title: string; author?: string | null; section?: string | null; lang?: 'en' | 'pt'; id?: string }, again = false) =>
    request<{ book: ImportBook; write: string | null; picked?: boolean }>(`/vault/books${q({ again })}`, { method: 'POST', body: JSON.stringify(b) }, undefined, 60000),
  vaultExisting: (title: string, author?: string | null) => request<{ existing: VaultNote | null }>(`/vault/books/existing${q({ title, author })}`, {}, undefined, 30000),
  vaultUse: (note: string, id?: string) =>
    request<{ note: string; requeued: boolean; picked?: boolean }>(`/vault/books/${encodeURIComponent(note)}/use`, { method: 'POST', body: JSON.stringify({ id }) }),
  vaultSearch: (text: string) => request<{ results: VaultHit[] }>(`/search${q({ q: text, kind: 'vault' })}`),
  note: (n: { book_id: number; track: number; seconds: number; text: string; quote: string; voice?: boolean }) => request<{ id: string }>('/notes', { method: 'POST', body: JSON.stringify(n) }),
  voiceState: (id: string) => request<{ state: 'pending' | 'done' | 'failed'; text: string; language?: string }>(`/notes/${id}/voice`),
  fanficBook: (id: number) => request<FanficDetail>(`/fanfic/books/${id}`),
  fanficQueue: (items: { action: 'add' | 'update' | 'refresh'; work_id: number }[]) => request<{ accepted: number }>('/fanfic/queue', { method: 'POST', body: JSON.stringify({ items }) }),
  fanficQueueStatus: () => request<FanficQueue>('/fanfic/status'),
  setFanficStatus: (id: number, workflow: Workflow) => put<{ id: number; workflow: string }>(`/fanfic/books/${id}/status`, { workflow }),
  readInfo: (lib: Lib, id: number) => request<ReadInfo>(`/read/${lib}/${id}`),
  readChapter: (lib: Lib, id: number, n: number) => request<ReadChapter>(`/read/${lib}/${id}/chapters/${n}`),
  readBookUrl: (lib: Lib, id: number) => `${getConfig().url}/read/${lib}/${id}/book`,
  readImageUrl: (lib: Lib, id: number, src: string) => `${getConfig().url}/read/${lib}/${id}/images/${src.split('/').map(encodeURIComponent).join('/')}`,
  readPageUrl: (lib: Lib, id: number, n: number) => `${getConfig().url}/read/${lib}/${id}/pages/${n}?width=1200`,
  readPosition: (lib: Lib, id: number, p: { xpointer?: string | null; page?: number | null; at?: number }) => put<{ applied: boolean; progress: string }>(`/read/${lib}/${id}/position`, p),
  readToAudio: (id: number, xpointer: string) => request<{ track: number; seconds: number }>(`/read/calliope/${id}/audio${q({ xpointer })}`),
  audioToRead: (id: number, track: number, seconds: number) => request<Spot>(`/read/calliope/${id}/spot${q({ track, seconds })}`),
  albumArt: (id: string) => request<ArtCandidate[]>(`/artwork/album/${encodeURIComponent(id)}/candidates`, {}, undefined, 30000),
  artistArt: (id: string) => request<ArtCandidate[]>(`/artwork/artist/${encodeURIComponent(id)}/candidates`, {}, undefined, 30000),
  setAlbumArt: (id: string, url: string | null) => request<{ ok: boolean }>(`/artwork/album/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ url }) }, undefined, 60000),
  setArtistArt: (id: string, url: string) => request<{ ok: boolean; image?: string | null }>(`/artwork/artist/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ url }) }, undefined, 60000),
  artistPage: (id: string) => request<ArtistPage>(`/artwork/artist/${encodeURIComponent(id)}`),
  lyrics: (id: string, tags_only: boolean) => request<Lyrics>(`/lyrics/${encodeURIComponent(id)}${q({ tags_only })}`, {}, undefined, 40000),
  reportLyrics: (id: string, shown: string, reason: Reason) => request<Lyrics>(`/lyrics/${encodeURIComponent(id)}/report`, { method: 'POST', body: JSON.stringify({ id: shown, reason }) }, undefined, 60000),
  undoLyrics: (id: string) => request<Lyrics>(`/lyrics/${encodeURIComponent(id)}/report`, { method: 'DELETE' }, undefined, 60000),
  similarArtists: (id: string) => request<{ artists: SimilarArtist[] }>(`/artwork/artist/${encodeURIComponent(id)}/similar`, {}, undefined, 40000),
  importedPlaylists: () => request<ImportedPlaylist[]>('/applemusic/playlists'),
  importPlaylist: (name: string, folder: string, songs: unknown[], part?: number, parts?: number) =>
    request<ImportAnswer>(`/applemusic/playlist${q({ name, folder, part, parts })}`, { method: 'POST', body: JSON.stringify({ songs }) }, undefined, 120000),
  queueBook: (id: number) => request<{ queued: boolean; position: number; of: number }>(`/audiobooks/${id}/queue`, { method: 'POST' }),
};

export const pathKey = (p: { section: string; name: string }) => `${p.section}/${p.name}`;
export const sectionKey = (name: string) => `sections/${name}`;

export type FanficWork = {
  work_id: number;
  state: string;
  title?: string | null;
  kindle_path?: string | null;
  new_chapters?: number;
  error?: string | null;
  requested?: string | null;
  checked?: string | null;
};
export type FanficQueue = { works: FanficWork[]; queue: number };

export type VocabWord = {
  id: string;
  word: string;
  language: string;
  translation?: string | null;
  status?: 'learning' | 'known';
  ease?: number;
  interval?: number;
  reps?: number;
  due?: string | null;
  lookups?: number;
  first_seen?: string | null;
  last_seen?: string | null;
  contexts?: { text: string; book?: string | null }[];
};
export type VocabChange = Partial<Pick<VocabWord, 'translation' | 'status' | 'ease' | 'interval' | 'reps' | 'due'>>;
