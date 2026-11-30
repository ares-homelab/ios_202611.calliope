import { router } from 'expo-router';
import { Alert, AppState } from 'react-native';
import { api, type Audiobook, type Mix } from './api';
import { download, removeKeys, savedDownloads } from './downloads';
import { staleDownloads } from './fresh';
import { nd, type Album, type Song } from './navidrome';
import { bookTracks, current, getPlayer, play, playQueue, refreshSongs, saveSpot, seek, songTrack, spotOf, type Context } from './player';
import { newest, SLACK, stamp } from './progress';

export function playSongs(songs: Song[], index = 0, ctx?: Context, shuffle = false) {
  if (!songs.length) return;
  const start = shuffle ? Math.floor(Math.random() * songs.length) : index;
  playQueue(songs.map(songTrack), start, 0, ctx, shuffle || undefined);
}

export const albumContext = (a: Album): Context => ({ kind: 'album', id: a.id, title: a.name, sub: a.artist, coverArt: a.coverArt });

export async function playAlbum(a: Album, index = 0, shuffle = false) {
  const full = a.song ? a : await nd.album(a.id);
  playSongs(full.song ?? [], index, albumContext(full), shuffle);
}

export async function playMix(m: Mix, shuffle = false) {
  const ids = m.sections.flatMap((s) => s.songs.map((x) => x.id));
  const songs = await songsById(ids);
  playSongs(songs, 0, { kind: 'mix', id: m.id, title: m.title, sub: m.sub }, shuffle);
}

const songCache = new Map<string, Song>();
let cachedAt = 0;
export async function songsById(ids: string[]): Promise<Song[]> {
  const missing = ids.filter((id) => !songCache.has(id));
  if (missing.length && Date.now() - cachedAt > 60000) {
    cachedAt = Date.now();
    const all = await nd.songs(5000);
    all.forEach((s) => songCache.set(s.id, s));
  }
  return ids.map((id) => songCache.get(id)).filter((s): s is Song => !!s);
}

let checkedAt = 0;
/** re-reads navidrome's songs (at most every 6 h): queued songs take the current length, and downloads whose file lidarr
 * replaced in place are fetched again */
export async function checkLibrary(force = false) {
  if (!nd.ready() || (!force && Date.now() - checkedAt < 6 * 3600e3)) return;
  checkedAt = Date.now();
  let all: Song[];
  try {
    all = await nd.songs(5000);
  } catch {
    checkedAt = 0;
    return;
  }
  cachedAt = Date.now();
  all.forEach((s) => songCache.set(s.id, s));
  refreshSongs(all);
  const saved = savedDownloads();
  const stale = staleDownloads(saved, all);
  if (!stale.length) return;
  const keep = stale.map((k) => saved[k]);
  removeKeys(stale);
  for (const d of keep) {
    const s = songCache.get(d.key.slice(2))!;
    await download(d.key, nd.downloadUrl(s.id), s.suffix ?? 'mp3', d.group, d.label).catch(() => {});
  }
}

/** the newer of this iphone's spot and ares's (kosync: Familiar, the Kindle, the reader) */
const resumeOf = (id: number, b?: Audiobook) => {
  const r = b?.resume && b.resume.source !== 'start' ? { track: b.resume.track, seconds: b.resume.seconds, at: stamp(b.resume.updated) } : null;
  return newest(spotOf(id), [r], SLACK);
};

/** plays a book from where it stands: the most recent spot from this iphone, Familiar or the Kindle */
export async function playBook(id: number, from?: { track: number; seconds: number }) {
  const s = getPlayer();
  const t = current(s);
  const loaded = !from && t?.kind === 'book' && t.bookId === id;
  let b: Audiobook | undefined;
  try {
    b = await api.audiobook(id);
  } catch (e) {
    if (!loaded) {
      Alert.alert("can't start the audiobook", (e as Error).message);
      return;
    }
  }
  if (loaded) {
    const win = resumeOf(id, b);
    if (win && win !== spotOf(id) && (win.track !== t.n || Math.abs(win.seconds - s.time) > 5)) {
      saveSpot(id, win);
      if (win.track === t.n) seek(win.seconds);
      else if (b) return startBook(b, win);
    }
    return play();
  }
  if (b) startBook(b, from ?? resumeOf(id, b) ?? { track: 1, seconds: 0 });
}

function startBook(b: Audiobook, at: { track: number; seconds: number }, autoplay = true) {
  const id = b.id;
  const tracks = bookTracks(b);
  if (!tracks.length) return;
  playQueue(tracks, Math.max(0, Math.min(tracks.length - 1, at.track - 1)), at.seconds, { kind: 'book', id: String(id), title: b.title, sub: b.authors.join(', '), bookId: id }, undefined, autoplay);
}

/** back in the foreground with a book paused: catch up with a newer spot from Familiar or the Kindle */
AppState.addEventListener('change', (a) => {
  const t = current(getPlayer());
  if (a === 'active' && t?.kind === 'book' && !getPlayer().playing) {
    api.audiobook(t.bookId!).then((b) => {
      const win = resumeOf(t.bookId!, b);
      const now = current(getPlayer());
      if (!win || win === spotOf(t.bookId!) || now?.key !== t.key || getPlayer().playing) return;
      saveSpot(t.bookId!, win);
      if (win.track === t.n) seek(win.seconds);
      else startBook(b, win, false);
    }, () => {});
  }
});

export async function listen(id: number) {
  await playBook(id);
  router.push('/player');
}

export function openContext(h: Context) {
  if (h.kind === 'album') router.push({ pathname: '/album/[id]', params: { id: h.id } });
  else if (h.kind === 'playlist') router.push({ pathname: '/playlist/[id]', params: { id: h.id } });
  else if (h.kind === 'mix') router.push({ pathname: '/mix/[id]', params: { id: h.id } });
  else if (h.kind === 'artist') router.push({ pathname: '/artist/[id]', params: { id: h.id } });
  else if (h.kind === 'book' && h.bookId) router.push({ pathname: '/audiobook/[id]', params: { id: String(h.bookId) } });
}
