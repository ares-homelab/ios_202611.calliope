export type Lang = 'pt' | 'en';
export type Reason = 'wrong song' | 'wrong version' | 'out of sync' | 'wrong format';
export type Lyrics = {
  synced: boolean;
  lines: { start?: number; value: string }[];
  /** these only come from ares; lyrics read straight from the tags or LRCLIB can't be reported */
  id?: string;
  source?: string;
  translations?: Partial<Record<Lang, { lang?: string; lines: string[] }>>;
  reports?: { reason: Reason; source?: string; at: number }[];
};

export const LANGS: Record<Lang, string> = { pt: 'português', en: 'english' };

/** english songs only have português and the other way round; a song in any other language has both, and `to` picks */
export const translated = (l: Lyrics | null | undefined, to: Lang) => l?.translations?.[to]?.lines ?? l?.translations?.[to === 'pt' ? 'en' : 'pt']?.lines;

export const reasons = (synced: boolean): [Reason, string][] => [
  ['wrong song', 'another song’s'],
  ['wrong version', 'clean, live or remix'],
  ...(synced ? [['out of sync', 'wrong times'] as [Reason, string]] : []),
  ['wrong format', 'a link or an ad'],
];

export const outcome = (before: Lyrics, after: Lyrics) =>
  !after.lines.length ? 'nothing else found' : before.synced && !after.synced ? 'replaced, without times' : 'replaced';
