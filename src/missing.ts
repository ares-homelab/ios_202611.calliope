import type { MissingItem, MissingKind } from './api';

export const MISSING_KINDS: MissingKind[] = ['books', 'songs', 'tv', 'movies', 'comics', 'manga'];

const LABEL: Record<string, string> = {
  search: 'search again',
  monitor: 'monitor',
  unmonitor: 'unmonitor',
  delete: 'remove',
  delete_files: 'remove with files',
  section: 'move to a section',
  priority: 'priority',
  remove: 'remove the note',
};

export const actionLabel = (kind: MissingKind, action: string) =>
  kind === 'manga' && action === 'search' ? 'download missing chapters' : kind === 'manga' && action === 'delete' ? 'remove from the library' : (LABEL[action] ?? action);

/** actions that lose something: asked once more before they run */
export const isRisky = (action: string) => ['delete', 'delete_files', 'remove'].includes(action);

export const countLine = (counts: Partial<Record<MissingKind, number | null>>, kinds: MissingKind[] = MISSING_KINDS) =>
  kinds
    .filter((k) => counts[k])
    .map((k) => `${counts[k]} ${k === 'tv' ? 'episodes' : k === 'manga' ? 'chapters' : k}`)
    .join(' · ');

export const itemLine = (x: MissingItem) =>
  [x.subtitle, x.priority === 'high' ? 'priority' : null, x.monitored === false ? 'unmonitored' : null, x.status && x.status !== 'wanted' ? x.status : null, x.detail]
    .filter(Boolean)
    .join(' · ');

export type SectionGroup = { name: string; items: MissingItem[] };

/** books grouped by their first vault section: inbox first, then the vault's home.md order, unknown sections A→Z; high priority first, then title */
export function groupBySection(items: MissingItem[], sections: { name: string; order?: number | null }[] = []): SectionGroup[] {
  const order = new Map(sections.map((s, i) => [s.name, s.order ?? 1000 + i]));
  const groups = new Map<string, MissingItem[]>();
  for (const x of items) {
    const name = x.sections?.[0] || 'no section';
    groups.set(name, [...(groups.get(name) ?? []), x]);
  }
  const rank = (n: string) => (n === 'inbox' ? -1 : (order.get(n) ?? Infinity));
  const byTitle = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });
  return [...groups]
    .map(([name, xs]) => ({ name, items: xs.sort((a, b) => Number(b.priority === 'high') - Number(a.priority === 'high') || byTitle(a.title, b.title)) }))
    .sort((a, b) => rank(a.name) - rank(b.name) || byTitle(a.name, b.name));
}
