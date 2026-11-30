import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerText, chunks, inside, tree } from '../src/amimport.ts';

const pl = (id, name, parent = '', folder = false, count = 1) => ({ id, name, parent, folder, count });

test('tree puts folders first and keeps their contents under them with the folder path', () => {
  const rows = tree([pl('1', 'zz loose'), pl('2', 'swift', '', true), pl('3', 'eras', '2'), pl('4', 'moods', '2', true), pl('5', 'sad', '4'), pl('6', 'a loose')]);
  assert.deepEqual(
    rows.map((r) => [r.p.name, r.depth, r.folder, r.isFolder]),
    [
      ['swift', 0, '', true],
      ['moods', 1, 'swift', true],
      ['sad', 2, 'swift / moods', false],
      ['eras', 1, 'swift', false],
      ['a loose', 0, '', false],
      ['zz loose', 0, '', false],
    ],
  );
});

test('tree treats a playlist with children as a folder, and an unknown parent as none', () => {
  const rows = tree([pl('1', 'f'), pl('2', 'in f', '1'), pl('3', 'orphan', '99')]);
  assert.deepEqual(rows.map((r) => [r.p.name, r.isFolder, r.folder]), [['f', true, ''], ['in f', false, 'f'], ['orphan', false, '']]);
});

test('tree survives a parent cycle', () => {
  assert.equal(tree([pl('1', 'a', '2'), pl('2', 'b', '1'), pl('3', 'c')]).length, 1);
});

test('inside lists the playlists of a folder and its subfolders', () => {
  const rows = tree([pl('2', 'swift', '', true), pl('3', 'eras', '2'), pl('4', 'moods', '2', true), pl('5', 'sad', '4'), pl('6', 'loose')]);
  assert.deepEqual(inside(rows, 0).sort(), ['3', '5']);
  assert.deepEqual(inside(rows, 1), ['5']);
});

test('chunks splits big playlists', () => {
  assert.deepEqual(chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunks([], 2), []);
});

test('answerText says what ares did', () => {
  assert.equal(answerText({ status: 'created', added: 3, pending: 2 }), 'imported · 3 in navidrome, 2 waiting for ares');
  assert.equal(answerText({ status: 'created', added: 5, pending: 0 }), 'imported · 5 songs');
  assert.equal(answerText({ status: 'kept' }), 'already imported, left as it is');
  assert.equal(answerText({ status: 'navidrome already had it, left alone' }), 'navidrome already has a playlist with this name, left alone');
});
