import assert from 'node:assert/strict';
import { test } from 'node:test';
import { effects, leftLine, touched } from '../src/trash.ts';

test('days left round up, and the last day says so', () => {
  const now = 1000;
  assert.equal(leftLine({ expires_at: now + 30 * 86400 }, now), '30 days left');
  assert.equal(leftLine({ expires_at: now + 90000 }, now), '2 days left');
  assert.equal(leftLine({ expires_at: now + 60 }, now), '1 day left');
  assert.equal(leftLine({ expires_at: now - 5 }, now), 'goes today');
});

test('a book says its audiobook goes too only when it has one', () => {
  assert.match(effects({ kind: 'book', audio: true }).join(' '), /audiobook goes with it/);
  assert.doesNotMatch(effects({ kind: 'book', audio: false }).join(' '), /audiobook/);
});

test('every kind says how long it waits', () => {
  for (const kind of ['album', 'artist', 'audiobook', 'book', 'fanfic', 'comic', 'manga']) assert.match(effects({ kind, audio: false })[0], /30 days/);
});

test('music refreshes navidrome lists only', () => assert.deepEqual(touched('artist'), ['nd/']));
