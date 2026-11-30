/**
 * Apple Music playlist import: the on-device library (modules/apple-music-library) laid out by folder,
 * and what ares answers for each playlist (POST /applemusic/playlist).
 */
import type { LibraryPlaylist } from '../modules/apple-music-library';

/** folder is the path of folders above it ('a / b'), the playlist folder convention in src/playlists.ts */
export type Row = { p: LibraryPlaylist; depth: number; folder: string; isFolder: boolean };

/** folders first, then playlists, by name, each folder's contents right after it */
export function tree(all: LibraryPlaylist[]): Row[] {
  const ids = new Set(all.map((p) => p.id));
  const folders = new Set(all.filter((p) => p.folder || all.some((q) => q.parent === p.id)).map((p) => p.id));
  const kids = new Map<string, LibraryPlaylist[]>();
  for (const p of all) {
    const k = ids.has(p.parent) ? p.parent : '';
    kids.set(k, [...(kids.get(k) ?? []), p]);
  }
  const out: Row[] = [];
  const seen = new Set<string>();
  const walk = (parent: string, path: string[]) => {
    const ps = [...(kids.get(parent) ?? [])].sort((a, b) => Number(folders.has(b.id)) - Number(folders.has(a.id)) || a.name.localeCompare(b.name));
    for (const p of ps) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      const isFolder = folders.has(p.id);
      out.push({ p, depth: path.length, folder: path.join(' / '), isFolder });
      if (isFolder) walk(p.id, [...path, p.name]);
    }
  };
  walk('', []);
  return out;
}

/** ids of the playlists (not folders) anywhere inside the folder at rows[i] */
export function inside(rows: Row[], i: number) {
  const out: string[] = [];
  for (let j = i + 1; j < rows.length && rows[j].depth > rows[i].depth; j++) if (!rows[j].isFolder) out.push(rows[j].p.id);
  return out;
}

export function chunks<T>(xs: T[], size = 2000): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += size) out.push(xs.slice(i, i + size));
  return out;
}

export type ImportAnswer = { status?: string; added?: number; pending?: number };

export function answerText(r: ImportAnswer) {
  if (r.status === 'created') return r.pending ? `imported · ${r.added ?? 0} in navidrome, ${r.pending} waiting for ares` : `imported · ${r.added ?? 0} songs`;
  if (r.status === 'kept') return 'already imported, left as it is';
  if (r.status?.startsWith('navidrome already had')) return 'navidrome already has a playlist with this name, left alone';
  return r.status ?? 'sent';
}
