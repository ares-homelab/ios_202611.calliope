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

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const SUFFIX = new Set(['jr', 'junior', 'filho', 'neto', 'sobrinho', 'sr', 'ii', 'iii']);

/** sort key of a book's author: the first author's surname, folded ("Surname, First" keeps the part before the comma); '' with no author */
export function surname(author?: string | null): string {
  let a = (author ?? '').replace(/\([^)]*\)/g, ' ').split(/\s*(?:&|;|\band\b|\be\b)\s*/)[0].trim();
  const [head] = a.split(',');
  if (a.includes(',')) {
    if (!head.trim().includes(' ')) return fold(head);
    a = head;
  }
  const words = a.split(/\s+/).filter((w) => w && !SUFFIX.has(fold(w).replace(/\.$/, '')));
  return fold(words[words.length - 1] ?? '');
}

/** sort key of a title: folded, leading article dropped */
export const titleKey = (t: string) => fold(t).replace(/^(the|an|a|os|as|o)\s+/, '');

const cmp = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });

/** order inside a section: high priority first, then first author's surname A→Z (no author last), then title A→Z without leading article */
export function byBook(a: MissingItem, b: MissingItem): number {
  const sa = surname(a.subtitle), sb = surname(b.subtitle);
  return Number(b.priority === 'high') - Number(a.priority === 'high') || Number(!sa) - Number(!sb) || cmp(sa, sb) || cmp(titleKey(a.title), titleKey(b.title));
}

/** books grouped by their first vault section: inbox first, then the vault's home.md order, unknown sections A→Z; inside, byBook */
export function groupBySection(items: MissingItem[], sections: { name: string; order?: number | null }[] = []): SectionGroup[] {
  const order = new Map(sections.map((s, i) => [s.name, s.order ?? 1000 + i]));
  const groups = new Map<string, MissingItem[]>();
  for (const x of items) {
    const name = x.sections?.[0] || 'no section';
    groups.set(name, [...(groups.get(name) ?? []), x]);
  }
  const rank = (n: string) => (n === 'inbox' ? -1 : (order.get(n) ?? Infinity));
  return [...groups]
    .map(([name, xs]) => ({ name, items: xs.sort(byBook) }))
    .sort((a, b) => rank(a.name) - rank(b.name) || cmp(a.name, b.name));
}
