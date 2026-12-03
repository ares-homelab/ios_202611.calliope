import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byFolder, playlistMeta, playlistSections } from '../src/playlists.ts';

const comment = 'folder: swift\nmy eras\nsection: Taylor Swift @ a1\nsection: Beautiful Eyes @ b1\nsection: Fearless @ c1';

test('playlistMeta reads the folder, the sections and the rest as the note', () => {
  assert.deepEqual(playlistMeta(comment), {
    folder: 'swift',
    note: 'my eras',
    sections: [
      { title: 'Taylor Swift', id: 'a1' },
      { title: 'Beautiful Eyes', id: 'b1' },
      { title: 'Fearless', id: 'c1' },
    ],
  });
  assert.deepEqual(playlistMeta(undefined), { folder: undefined, note: undefined, sections: [] });
  assert.deepEqual(playlistMeta('just a note'), { folder: undefined, note: 'just a note', sections: [] });
});

test('playlistSections splits the songs where each section starts', () => {
  const { sections } = playlistMeta(comment);
  assert.deepEqual(playlistSections(['a1', 'a2', 'b1', 'c1', 'c2'], sections), [
    { title: 'Taylor Swift', ids: ['a1', 'a2'] },
    { title: 'Beautiful Eyes', ids: ['b1'] },
    { title: 'Fearless', ids: ['c1', 'c2'] },
  ]);
});

test('songs before the first section stay untitled, missing starts are dropped', () => {
  const { sections } = playlistMeta(comment);
  assert.deepEqual(playlistSections(['x', 'a1', 'c1'], sections), [
    { title: '', ids: ['x'] },
    { title: 'Taylor Swift', ids: ['a1'] },
    { title: 'Fearless', ids: ['c1'] },
  ]);
  assert.equal(playlistSections(['a1'], []), undefined);
});

test('byFolder keeps loose playlists first and folders by name', () => {
  const ps = [
    { id: '1', name: 'b', comment: 'folder: swift' },
    { id: '2', name: 'a' },
    { id: '3', name: 'c', comment: 'folder: anos 2000' },
  ];
  assert.deepEqual(
    byFolder(ps).map(([f, xs]) => [f, xs.map((p) => p.id)]),
    [
      ['', ['2']],
      ['anos 2000', ['3']],
      ['swift', ['1']],
    ],
  );
});
