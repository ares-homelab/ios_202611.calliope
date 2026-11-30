import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionFor, stateText, workIds } from '../src/ao3.ts';

test('workIds finds work ids in links and shared text', () => {
  assert.deepEqual(workIds('https://archiveofourown.org/works/12345'), [12345]);
  assert.deepEqual(workIds('read this! https://archiveofourown.org/works/678/chapters/9999#workskin'), [678]);
  assert.deepEqual(workIds('https://archiveofourown.org/collections/fest_2026/works/42'), [42]);
  assert.deepEqual(workIds('http://www.ao3.org/works/7?view_full_work=true and ARCHIVEOFOUROWN.ORG/works/7 again, also archiveofourown.org/works/8'), [7, 8]);
});

test('workIds ignores series, users and other sites', () => {
  assert.deepEqual(workIds('https://archiveofourown.org/series/123'), []);
  assert.deepEqual(workIds('https://archiveofourown.org/users/someone/works'), []);
  assert.deepEqual(workIds('https://example.com/works/5'), []);
  assert.deepEqual(workIds('12345'), []);
});

test('actionFor updates fetched works and adds the rest', () => {
  assert.equal(actionFor(undefined), 'add');
  assert.equal(actionFor({ state: 'error' }), 'add');
  assert.equal(actionFor({ state: 'in calibre' }), 'update');
  assert.equal(actionFor({ state: 'on kindle' }), 'update');
});

test('stateText prefers the error', () => {
  assert.equal(stateText({ state: 'queued', error: 'waiting for AO3 until 14:05' }), 'waiting for AO3 until 14:05');
  assert.equal(stateText({ state: 'on kindle', kindle_path: '/x.epub' }), 'on the kindle');
  assert.equal(stateText({ state: 'fetching' }), 'fetching');
});
