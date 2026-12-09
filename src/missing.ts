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
