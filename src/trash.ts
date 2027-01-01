import type { Trashed, TrashPlan } from './api';

const DAY = 86400;

/** whole days until the files are deleted for good */
export const daysLeft = (x: Pick<Trashed, 'expires_at'>, now = Date.now() / 1000) => Math.max(0, Math.ceil((x.expires_at - now) / DAY));

export const leftLine = (x: Pick<Trashed, 'expires_at'>, now?: number) => {
  const n = daysLeft(x, now);
  return n > 1 ? `${n} days left` : n === 1 ? '1 day left' : 'goes today';
};

/** what else a removal does, in plain words */
export function effects(p: Pick<TrashPlan, 'kind' | 'audio'>): string[] {
  const out = ['it waits in the trash on ares for 30 days, then it’s deleted for good.'];
  if (p.kind === 'book') out.push(p.audio ? 'its audiobook goes with it, and it leaves the kindle at the next sync.' : 'it leaves the kindle at the next sync.');
  if (p.kind === 'fanfic') out.push('it leaves the kindle at the next sync.');
  if (p.kind === 'audiobook') out.push('the book itself stays.');
  if (p.kind === 'manga') out.push('put back returns the files, but suwayomi may not list the chapters as downloaded.');
  if (p.kind !== 'comic' && p.kind !== 'manga') out.push('what you downloaded to this iphone stays.');
  return out;
}

const LISTS: Record<string, string[]> = {
  album: ['nd/'],
  artist: ['nd/'],
  fanfic: ['fanfic/'],
  audiobook: ['audiobooks', 'books'],
  book: ['books', 'audiobooks', 'missing'],
};

/** cached answers that list titles of this kind, as key prefixes */
export const touched = (kind: string) => LISTS[kind] ?? ['missing'];
