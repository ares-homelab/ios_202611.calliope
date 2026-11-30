/** AO3 work ids in shared text: work, chapter and collection links, any host spelling */
export function workIds(text: string): number[] {
  const ids = [...text.matchAll(/(?:archiveofourown\.(?:org|com|net)|ao3\.org)\/(?:collections\/[^/\s]+\/)?works\/(\d+)/gi)].map((m) => Number(m[1]));
  return [...new Set(ids)].filter((n) => n > 0);
}

type Work = { state: string; error?: string | null; kindle_path?: string | null; new_chapters?: number };

export function stateText(w: Work) {
  if (w.error) return w.error;
  if (w.state === 'needs refresh') return 'changed on ao3, needs a refresh';
  return w.state === 'on kindle' && w.kindle_path ? 'on the kindle' : w.state;
}

/** add a new work; an already fetched one only gets its new chapters */
export const actionFor = (w?: Work) => (w && (w.state === 'in calibre' || w.state === 'on kindle') ? 'update' : 'add');
