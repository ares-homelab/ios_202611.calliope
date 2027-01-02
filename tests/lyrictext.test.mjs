import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outcome, reasons, translated } from '../src/lyrictext.ts';

const line = (value) => ({ value });
const song = { synced: true, id: 'a', lines: [line('paper boats'), line('on a kitchen floor')] };

test('the one translation there is wins over the setting, the setting picks between two', () => {
  const pt = { lines: ['barcos de papel', 'no chão da cozinha'] };
  const en = { lines: ['paper boats', 'on a kitchen floor'] };
  assert.equal(translated({ ...song, translations: { pt } }, 'en'), pt.lines);
  assert.equal(translated({ ...song, translations: { en } }, 'pt'), en.lines);
  assert.equal(translated({ ...song, translations: { pt, en } }, 'en'), en.lines);
  assert.equal(translated({ ...song, translations: {} }, 'pt'), undefined);
  assert.equal(translated(song, 'pt'), undefined);
  assert.equal(translated(null, 'pt'), undefined);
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
