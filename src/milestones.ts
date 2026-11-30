export const MILESTONES = [10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000, 2_500_000, 5_000_000, 10_000_000];

/** the last word milestone passed, the next one and how far along to it */
export function milestone(words: number) {
  const last = MILESTONES.filter((m) => m <= words).at(-1) ?? null;
  const next = MILESTONES.find((m) => m > words) ?? (Math.floor(words / 5_000_000) + 1) * 5_000_000;
  const from = last ?? 0;
  return { last, next, share: (words - from) / (next - from) };
}

/** 950 → "950", 12_400 → "12k", 1_250_000 → "1.3m" */
export const short = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}m` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
