/** reading marks (kindle note prefix or made on the phone): which apply to a block and how its text is painted */
export type MarkKind = 'underline' | 'circle' | '?' | '!' | 'summary' | 'question';
export const MARKS: { kind: MarkKind; label: string; hint: string }[] = [
  { kind: 'underline', label: 'underline', hint: 'a claim or argument' },
  { kind: 'circle', label: 'circle', hint: 'a term to look up' },
  { kind: '?', label: '?', hint: 'confusing, come back to it' },
  { kind: '!', label: '!', hint: 'important or surprising' },
  { kind: 'question', label: 'question', hint: 'an open question' },
  { kind: 'summary', label: 'summary', hint: 'the chapter in short' },
];
export const LOOKUP: (string | null | undefined)[] = ['circle', '?'];

type MarkLike = { mark?: string | null; text?: string | null; doc?: number | null; block?: number | null };
type RunLike = { t: string };
export type Painted<R> = R & { m?: 'underline' | 'circle' };

/** marks on block i of chapter n: the phone's by place, the kindle's by their text (long enough not to match by chance) */
export function marksAt<M extends MarkLike>(marks: M[], n: number, i: number, text: string): M[] {
  return marks.filter((m) => m.mark && m.mark !== 'summary' && (m.doc != null ? m.doc === n && m.block === i : !!m.text && m.text.trim().length >= 12 && text.includes(m.text.trim())));
}

/** splits a block's runs so underlined and circled passages get their own style; an unfound passage marks the whole block */
export function paint<R extends RunLike>(runs: R[], text: string, marks: MarkLike[]): Painted<R>[] {
  const ranges = marks
    .filter((m) => m.mark === 'underline' || m.mark === 'circle')
    .map((m) => {
      const t = m.text?.trim() ?? '';
      const at = t ? text.indexOf(t) : -1;
      return { m: m.mark as 'underline' | 'circle', from: at < 0 ? 0 : at, to: at < 0 ? text.length : at + t.length };
    });
  if (!ranges.length) return runs;
  const cuts = new Set<number>(ranges.flatMap((r) => [r.from, r.to]));
  const out: Painted<R>[] = [];
  let pos = 0;
  for (const r of runs) {
    const end = pos + r.t.length;
    const inner = [...cuts].filter((c) => c > pos && c < end).sort((a, b) => a - b);
    let from = pos;
    for (const c of [...inner, end]) {
      if (c > from) {
        const hit = ranges.filter((x) => x.from <= from && x.to >= c);
        const m = hit.some((x) => x.m === 'circle') ? 'circle' : hit.length ? 'underline' : undefined;
        out.push({ ...r, t: r.t.slice(from - pos, c - pos), m });
      }
      from = c;
    }
    pos = end;
  }
  return out;
}

/** the margin sign for a block: ! wins over ?, a question shows as ? too */
export function marginOf(marks: MarkLike[]): string | null {
  return marks.some((m) => m.mark === '!') ? '!' : marks.some((m) => m.mark === '?' || m.mark === 'question') ? '?' : null;
}

/** words of a passage with where each starts, for picking a range by tapping */
export function words(text: string): { w: string; at: number }[] {
  return [...text.matchAll(/\S+/g)].map((x) => ({ w: x[0], at: x.index ?? 0 }));
}

/** the passage from word a to word b (either order), punctuation trimmed when it's a single word */
export function passage(text: string, a: number, b: number): string {
  const ws = words(text);
  const [x, y] = [Math.min(a, b), Math.max(a, b)];
  if (!ws[x] || !ws[y]) return text;
  const out = text.slice(ws[x].at, ws[y].at + ws[y].w.length);
  return x === y ? out.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || out : out;
}
