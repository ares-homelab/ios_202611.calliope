import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, blank, isDue, modes, options, session, sm2 } from '../src/review.ts';

const w = (id, extra = {}) => ({ id, word: id, language: 'spanish', ...extra });
const first = () => 0;

test('sm2 steps 1, 6, then interval × ease; a miss starts over', () => {
  let c = w('a');
  c = { ...c, ...sm2(c, 4, '2026-12-01') };
  assert.deepEqual([c.reps, c.interval, c.due], [1, 1, '2026-12-02']);
  c = { ...c, ...sm2(c, 4, '2026-12-02') };
  assert.deepEqual([c.reps, c.interval, c.due], [2, 6, '2026-12-08']);
  c = { ...c, ...sm2(c, 5, '2026-12-08') };
  assert.equal(c.interval, Math.round(6 * c.ease));
  const miss = sm2(c, 1, '2026-12-30');
  assert.deepEqual([miss.reps, miss.interval, miss.due], [0, 1, '2026-12-31']);
  assert.ok(sm2({ ...c, ease: 1.3 }, 0, '2026-12-01').ease >= 1.3);
});

test('addDays crosses months and years', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
});

test('session takes due words before new ones and skips known and later ones', () => {
  const cards = [w('new1', { lookups: 1 }), w('new5', { lookups: 5 }), w('late', { due: '2026-11-01' }), w('soon', { due: '2026-12-20' }), w('known', { status: 'known' }), w('today', { due: '2026-12-01' })];
  assert.deepEqual(session(cards, 10, '2026-12-01').map((c) => c.id), ['late', 'today', 'new5', 'new1']);
  assert.equal(session(cards, 2, '2026-12-01').length, 2);
  assert.equal(isDue(cards[3], '2026-12-01'), false);
});

test('blank hides the whole word only', () => {
  assert.equal(blank(w('sol', { contexts: [{ text: 'una soledad' }, { text: 'Sol de la mañana' }] })), '_____ de la mañana');
  assert.equal(blank(w('sol', { contexts: [{ text: 'una soledad' }] })), null);
});

test('options need three distinct wrong answers from the same language', () => {
  const pool = [w('a', { translation: 'one' }), w('b', { translation: 'two' }), w('c', { translation: 'ONE' }), w('d', { translation: 'three', language: 'french' }), w('e', { translation: 'four' })];
  assert.equal(options(pool[0], pool, 'translation', first), null);
  const more = [...pool, w('f', { translation: 'five' })];
  assert.deepEqual([...options(pool[0], more, 'translation', first)].sort(), ['five', 'four', 'one', 'two']);
  assert.deepEqual(modes(pool[0], pool), ['flash']);
  assert.deepEqual(modes(w('a', { translation: 'one', contexts: [{ text: 'a b' }] }), more), ['flash', 'choice', 'blank']);
});
