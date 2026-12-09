import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionLabel, countLine, isRisky, itemLine } from '../src/missing.ts';

test('countLine names each kind and skips empty ones', () => {
  assert.equal(countLine({ books: 143, songs: 0, tv: 450, manga: 502, comics: null }), '143 books · 450 episodes · 502 chapters');
  assert.equal(countLine({ books: 3, songs: 9 }, ['songs']), '9 songs');
});

test('actionLabel and isRisky', () => {
  assert.equal(actionLabel('manga', 'search'), 'download missing chapters');
  assert.equal(actionLabel('tv', 'delete_files'), 'remove with files');
  assert.ok(isRisky('remove') && isRisky('delete') && !isRisky('search'));
});

test('itemLine leaves out the plain wanted status', () => {
  assert.equal(itemLine({ id: 'x', title: 't', actions: [], children: [], subtitle: '2 missing', status: 'wanted', monitored: false }), '2 missing · unmonitored');
  assert.equal(itemLine({ id: 'x', title: 't', actions: [], children: [], status: 'downloading', priority: 'high' }), 'priority · downloading');
});
