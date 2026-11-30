import { useSyncExternalStore } from 'react';
import type { VocabChange, VocabWord } from './api';
import { readJson, writeJson } from './files';
import { day, SESSIONS, type Intensity } from './review';
import { perform } from './store';

type Prefs = { intensity: Intensity; size: number; done: { day: string; n: number } };

let prefs: Prefs = { intensity: 'once', size: 10, done: { day: '', n: 0 }, ...readJson<Partial<Prefs>>('review.json', {}) };
const listeners = new Set<() => void>();

export function setPrefs(next: Partial<Prefs>) {
  prefs = { ...prefs, ...next };
  writeJson('review.json', prefs);
  listeners.forEach((fn) => fn());
}

export const usePrefs = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => prefs,
  );

export const sessionsToday = (p: Prefs) => (p.done.day === day() ? p.done.n : 0);
export const sessionsLeft = (p: Prefs) => Math.max(0, SESSIONS[p.intensity] - sessionsToday(p));
export const sessionDone = () => setPrefs({ done: { day: day(), n: sessionsToday(prefs) + 1 } });

export const changeWord = (w: VocabWord, change: VocabChange) => perform({ kind: 'vocab', id: w.id, label: `“${w.word}”`, change });
