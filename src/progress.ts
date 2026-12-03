/** progress shared with Familiar and the Kindle through ares: the most recent spot wins */
export type Stamped = { at: number };

/** ares's own write lands a few seconds after the phone takes the spot, so the phone keeps its spot that long */
export const SLACK = 60000;

/** the newest spot (ms timestamps); `local` wins ties and stays ahead within `slack` */
export function newest<L extends Stamped, R extends Stamped>(local: L | null | undefined, remote: (R | null | undefined)[], slack = 0): L | R | null {
  const best = remote.reduce<R | null>((a, r) => (r && (!a || r.at > a.at) ? r : a), null);
  if (local && (!best || local.at >= best.at - slack)) return local;
  return best;
}

/** an api time (iso string) as ms, 0 when missing */
export const stamp = (iso?: string | null) => (iso ? Date.parse(iso) || 0 : 0);
