export type Card = { id: string; word: string; language: string; translation?: string | null; status?: string; ease?: number; interval?: number; reps?: number; due?: string | null; lookups?: number; contexts?: { text: string }[] };
export type Mode = 'flash' | 'choice' | 'blank';
export type Intensity = 'once' | 'three' | 'max';

export const SESSIONS: Record<Intensity, number> = { once: 1, three: 3, max: Infinity };

export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** SM-2: grade 0–5, below 3 starts the word over */
export function sm2(c: Card, grade: number, today: string) {
  const ease = Math.max(1.3, (c.ease ?? 2.5) + 0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
  const reps = grade < 3 ? 0 : (c.reps ?? 0) + 1;
  const interval = grade < 3 ? 1 : reps === 1 ? 1 : reps === 2 ? 6 : Math.round((c.interval || 1) * ease);
  return { ease: Math.round(ease * 100) / 100, reps, interval, due: addDays(today, interval) };
}

export const isDue = (c: Card, today: string) => c.status !== 'known' && (!c.due || c.due <= today);

/** due words first (oldest due), then new ones (most looked up) */
export function session<T extends Card>(cards: T[], size: number, today: string) {
  return cards
    .filter((c) => isDue(c, today))
    .sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || (a.due ?? '').localeCompare(b.due ?? '') || (b.lookups ?? 0) - (a.lookups ?? 0))
    .slice(0, size);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** a saved sentence with the word blanked, or null when no context holds it */
export function blank(c: Card) {
  const re = new RegExp(`(^|[^\\p{L}])${escape(c.word)}(?=$|[^\\p{L}])`, 'iu');
  const ctx = c.contexts?.find((x) => re.test(x.text));
  return ctx ? ctx.text.replace(re, '$1_____') : null;
}

function shuffle<T>(xs: T[], rand: () => number) {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const norm = (s?: string | null) => (s ?? '').trim().toLowerCase();

/** the answer plus three wrong options from the same language, closest in length first so they look plausible */
export function options(c: Card, pool: Card[], field: 'word' | 'translation', rand: () => number = Math.random) {
  const answer = c[field]?.trim();
  if (!answer) return null;
  const seen = new Set([norm(answer)]);
  const wrong: string[] = [];
  for (const o of shuffle(pool, rand).sort((a, b) => Math.abs((a[field]?.length ?? 0) - answer.length) - Math.abs((b[field]?.length ?? 0) - answer.length))) {
    const v = o[field]?.trim();
    if (o.language !== c.language || !v || seen.has(norm(v))) continue;
    seen.add(norm(v));
    wrong.push(v);
    if (wrong.length === 3) return shuffle([answer, ...wrong], rand);
  }
  return null;
}

export function modes(c: Card, pool: Card[]): Mode[] {
  return ['flash', ...(options(c, pool, 'translation') ? (['choice'] as const) : []), ...(blank(c) && options(c, pool, 'word') ? (['blank'] as const) : [])];
}

export const GRADES = [
  ['again', 1],
  ['hard', 3],
  ['good', 4],
  ['easy', 5],
] as const;
