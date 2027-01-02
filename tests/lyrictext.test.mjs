import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outcome, reasons, translated } from '../src/lyrictext.ts';

const line = (value) => ({ value });
const song = { synced: true, id: 'a', lines: [line('paper boats'), line('on a kitchen floor')] };

test('only an english translation is shown', () => {
  const es = { ...song, lines: [line('barcos de papel')] };
  const en = { lang: 'es', lines: ['paper boats'] };
  assert.equal(translated({ ...es, translations: { en } }), en.lines);
  assert.equal(translated({ ...song, translations: { pt: { lines: ['barcos de papel'] } } }), undefined);
  assert.equal(translated({ ...song, translations: {} }), undefined);
  assert.equal(translated(song), undefined);
  assert.equal(translated(null), undefined);
});

test('only lyrics with times can be out of sync', () => {
  assert.deepEqual(reasons(true).map(([r]) => r), ['wrong song', 'wrong version', 'out of sync', 'wrong format']);
  assert.ok(!reasons(false).some(([r]) => r === 'out of sync'));
});

test('a report says what came of it', () => {
  assert.equal(outcome(song, { ...song, id: 'b' }), 'replaced');
  assert.equal(outcome(song, { ...song, id: 'b', synced: false }), 'replaced, without times');
  assert.equal(outcome(song, { synced: false, lines: [] }), 'nothing else found');
});
