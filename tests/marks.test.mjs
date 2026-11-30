import assert from 'node:assert/strict';
import { test } from 'node:test';
import { marginOf, marksAt, paint, passage } from '../src/marks.ts';

const text = 'The general will is always right, says Rousseau.';

test('phone marks match by place, kindle marks by long enough text', () => {
  const marks = [
    { mark: 'circle', text: 'will', doc: 2, block: 3 },
    { mark: '!', text: 'is always right, says', doc: null },
    { mark: '?', text: 'will', doc: null },
    { mark: 'summary', doc: 2, block: 3 },
  ];
  assert.deepEqual(marksAt(marks, 2, 3, text).map((m) => m.mark), ['circle', '!']);
  assert.deepEqual(marksAt(marks, 2, 4, 'nothing here').map((m) => m.mark), []);
});

test('paint splits runs across underline and circle', () => {
  const runs = [{ t: 'The general ' }, { t: 'will is always right', i: true }, { t: ', says Rousseau.' }];
  const out = paint(runs, text, [{ mark: 'underline', text: 'general will is always' }, { mark: 'circle', text: 'will' }]);
  assert.deepEqual(
    out.map((r) => [r.t, r.m]),
    [['The ', undefined], ['general ', 'underline'], ['will', 'circle'], [' is always', 'underline'], [' right', undefined], [', says Rousseau.', undefined]],
  );
  assert.equal(out[2].i, true);
  assert.equal(paint(runs, text, [{ mark: '!' }]), runs);
  assert.ok(paint([{ t: text }], text, [{ mark: 'underline', text: 'not in it' }]).every((r) => r.m === 'underline'));
});

test('margin sign and picked passages', () => {
  assert.equal(marginOf([{ mark: '?' }, { mark: '!' }]), '!');
  assert.equal(marginOf([{ mark: 'question' }]), '?');
  assert.equal(marginOf([{ mark: 'underline' }]), null);
  assert.equal(passage(text, 2, 2), 'will');
  assert.equal(passage(text, 6, 5), 'right, says');
  assert.equal(passage(text, 7, 7), 'Rousseau');
});
