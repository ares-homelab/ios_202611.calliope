import { api, ApiError } from './api';
import type { Lyrics, Reason } from './lyrictext';
import { lrclib, nd, type Song } from './navidrome';
import { patch, peek } from './store';
import { getPrefs } from './theme';

export const lyricsKey = (id?: string) => `lyrics/${id ?? 'none'}`;

/** ares decides (reports, translations); without it, or before its api knows lyrics, the tags and LRCLIB as before */
export async function getLyrics(song?: Song): Promise<Lyrics | null> {
  if (!song) return null;
  const online = getPrefs().lrclib;
  try {
    return await api.lyrics(song.id, !online);
  } catch (e) {
    if (peek<Lyrics | null>(lyricsKey(song.id))?.reports && !(e instanceof ApiError && e.status === 404)) throw e;
    return (await nd.lyrics(song.id)) ?? (online ? await lrclib(song) : null);
  }
}

const keep = (id: string, l: Lyrics) => (patch<Lyrics | null>(lyricsKey(id), () => l), l);
export const reportLyrics = (id: string, shown: string, reason: Reason) => api.reportLyrics(id, shown, reason).then((l) => keep(id, l));
export const undoReport = (id: string) => api.undoLyrics(id).then((l) => keep(id, l));
