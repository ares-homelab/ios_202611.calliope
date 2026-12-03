/**
 * Folders and sections for navidrome playlists, kept in the playlist's comment
 * (navidrome has neither): a `folder: <name>` line and one `section: <title> @ <first song id>`
 * line per section; any other lines are the playlist's note.
 */
export type SectionStart = { title: string; id: string };
export type PlaylistMeta = { folder?: string; note?: string; sections: SectionStart[] };

export function playlistMeta(comment?: string): PlaylistMeta {
  let folder: string | undefined;
  const sections: SectionStart[] = [];
  const rest: string[] = [];
  for (const line of (comment ?? '').split('\n')) {
    const f = /^\s*folder:\s*(.+?)\s*$/i.exec(line);
    const s = /^\s*section:\s*(.*?)\s*@\s*(\S+)\s*$/i.exec(line);
    if (f) folder = f[1];
    else if (s) sections.push({ title: s[1], id: s[2] });
    else if (line.trim()) rest.push(line.trim());
  }
  return { folder, note: rest.join('\n') || undefined, sections };
}

/** the playlist's song ids cut where each section starts; undefined when it has no sections */
export function playlistSections(ids: string[], starts: SectionStart[]) {
  if (!starts.length) return undefined;
  const at = new Map(starts.map((s) => [s.id, s.title]));
  const out: { title: string; ids: string[] }[] = [];
  for (const id of ids) {
    const title = at.get(id);
    if (title !== undefined) at.delete(id);
    if (title !== undefined || !out.length) out.push({ title: title ?? '', ids: [] });
    out[out.length - 1].ids.push(id);
  }
  return out;
}

/** playlists grouped by folder: loose ones first (folder ''), then folders by name */
export function byFolder<P extends { comment?: string }>(ps: P[]): [string, P[]][] {
  const groups = new Map<string, P[]>();
  for (const p of ps) {
    const f = playlistMeta(p.comment).folder ?? '';
    groups.set(f, [...(groups.get(f) ?? []), p]);
  }
  return [...groups].sort(([a], [b]) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b)));
}
