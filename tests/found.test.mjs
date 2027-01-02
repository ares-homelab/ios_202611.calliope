import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addNote, bytes, canPick, editionsQuery, existingAsk, existingNote, foundLine, hereLine, hereTitle, isWork, noEdition, opensPicker, prefetchEditions, requestWork, langBadge, mergeFound, partOf, pickedLine, releaseLine, releaseSource, requestLine, requestSource, sourceLine } from '../src/found.ts';

test('foundLine leaves out what is missing and says what music is', () => {
  assert.equal(foundLine({ kind: 'tv', year: 2017, creator: 'Netflix' }), 'Netflix · 2017');
  assert.equal(foundLine({ kind: 'music', type: 'album', year: 2020, creator: 'Taylor Swift' }), 'album · Taylor Swift · 2020');
  assert.equal(foundLine({ kind: 'music', type: 'artist', creator: null }), 'artist');
  assert.equal(foundLine({ kind: 'books', type: 'openlibrary', creator: 'Mary Shelley' }), 'Mary Shelley');
});

test('every result names its source', () => {
  assert.equal(sourceLine({ source: 'musicbrainz', type: 'song', detail: 'on folklore' }), 'on folklore · musicbrainz');
  assert.equal(sourceLine({ source: 'shelfmark', type: 'shelfmark', detail: 'epub · en' }), 'epub · en · shelfmark');
  assert.equal(sourceLine({ type: 'standardebooks' }), 'standard ebooks');
});

test('requestLine shows progress only when there is one', () => {
  assert.equal(requestLine({ kind: 'tv', status: 'downloading', progress: 0.425 }), 'downloading, 43%');
  assert.equal(requestLine({ kind: 'tv', status: 'downloading', progress: null }), 'downloading');
  assert.equal(requestLine({ kind: 'movies', status: 'wanted' }), 'waiting for a release');
  assert.equal(requestLine({ kind: 'books', status: 'wanted' }), 'queued');
  assert.equal(requestLine({ kind: 'tv', status: 'something newer' }), 'something newer');
});

test('a download that ended is not at 100%', () => {
  assert.equal(requestLine({ kind: 'music', status: 'downloading', progress: 0.999 }), 'downloading, 99%');
  assert.equal(requestLine({ kind: 'music', status: 'downloading', progress: 1 }), 'downloaded, not in the library yet');
});

test('a title says what ares already has or does with it', () => {
  const at = (status, more = {}) => hereLine({ kind: 'movies', status, ...more });
  assert.equal(at('new'), null);
  assert.equal(at('something newer'), null);
  assert.equal(at('done'), 'in the library');
  assert.equal(at('partial', { note: '4 of 10 episodes' }), 'partly in the library · 4 of 10 episodes');
  assert.equal(at('downloading', { progress: 0.425 }), 'downloading · 43%');
  assert.equal(at('downloading', { progress: null }), 'downloading');
  assert.equal(at('wanted'), 'asked for · looking for a release');
  assert.equal(at('wanted', { kind: 'books', note: 'looking for an edition' }), 'asked for · looking for an edition');
  assert.equal(at('held', { note: 'x (2026)' }), 'asked for · on hold, ares is holding these for now · x (2026)');
  assert.equal(at('failed', { note: 'no seeders' }), 'tried before · failed · no seeders');
  assert.equal(at('unknown'), "couldn't check what's already on ares");
  assert.equal(hereTitle({ title: 'x', status: 'done' }), 'x is already in the library');
  assert.equal(hereTitle({ title: 'x', status: 'held' }), 'x is already on its way');
  assert.equal(hereTitle({ title: 'x', status: 'paused' }), 'x is already added');
});

test('the confirm says how much of the music is followed', () => {
  assert.match(addNote({ kind: 'music', type: 'artist' }), /every album/);
  assert.match(addNote({ kind: 'music', type: 'ep' }), /only this album/);
});

test('a book says where it comes from', () => {
  assert.match(addNote({ kind: 'books', type: 'shelfmark' }), /shelfmark/);
  assert.equal(requestSource({ kind: 'books', type: 'standardebooks' }), 'standard ebooks');
  assert.equal(requestSource({ kind: 'music', type: 'album' }), 'music');
});

test('a late book answer replaces only the books', () => {
  const tv = { kind: 'tv', id: '1' };
  const old = { results: [tv, { kind: 'books', id: 'weak' }], errors: { books: 'gutenberg down', music: 'lidarr down' }, pending: ['books'] };
  const now = mergeFound(old, 'books', { results: [{ kind: 'books', id: 'shelfmark:a/1' }], errors: {}, pending: [] });
  assert.deepEqual(now.results.map((f) => f.id), ['1', 'shelfmark:a/1']);
  assert.deepEqual(now.pending, []);
  assert.equal(now.errors.books, undefined);
  assert.equal(now.errors.music, 'lidarr down');
});

test('works are added by picking an edition, editions are not', () => {
  assert.ok(isWork({ kind: 'books', type: 'openlibrary' }) && isWork({ kind: 'books', type: 'hardcover' }));
  assert.ok(!isWork({ kind: 'books', type: 'shelfmark' }) && !isWork({ kind: 'music', type: 'album' }));
  assert.match(addNote({ kind: 'books', type: 'hardcover' }), /let ares choose: the free one/);
  assert.match(addNote({ kind: 'music', type: 'song' }), /album this song is on/);
  assert.match(addNote({ kind: 'comics' }), /kapowarr/);
  assert.match(addNote({ kind: 'manga' }), /suwayomi/);
  assert.equal(requestLine({ kind: 'manga', status: 'wanted' }), 'waiting for chapters');
  assert.equal(requestLine({ kind: 'books', status: 'wanted', detail: 'looking for an edition' }), 'looking for an edition');
});

test('add on a book opens its editions unless ares has it or is getting it', () => {
  for (const status of ['new', 'failed', 'trash', 'removed', 'unknown']) assert.ok(opensPicker({ status, in_library: false }), status);
  for (const status of ['done', 'downloading', 'wanted']) assert.ok(!opensPicker({ status, in_library: true }), status);
  assert.ok(!opensPicker({ status: 'downloaded', in_library: false }));
});

test('an empty edition list offers the retries only when ares can choose', () => {
  const work = { kind: 'books', type: 'hardcover', title: 'Frankenstein', in_library: false };
  assert.match(noEdition(work), /let ares choose/);
  assert.equal(noEdition({ ...work, in_library: true }), 'no edition of “Frankenstein” right now.');
  assert.equal(noEdition({ ...work, type: 'note' }), 'no edition of “Frankenstein” right now.');
});

test('a failed request keeps its book when choosing an edition', () => {
  const f = requestWork({ kind: 'books', id: 'note:frankenstein', title: 'Frankenstein', creator: 'Mary Shelley', type: 'note', status: 'failed', detail: 'no edition matches well', added: 'x' });
  assert.deepEqual([f.id, f.in_library, hereLine(f)], ['note:frankenstein', false, 'tried before · failed · no edition matches well']);
});

test('a late music answer keeps what comics need', () => {
  const now = mergeFound({ results: [], pending: ['music'], needs: { comics: 'needs comicvine key' } }, 'music', { results: [], pending: ['music'] });
  assert.deepEqual([now.pending, now.needs], [['music'], { comics: 'needs comicvine key' }]);
});

test('a release says its size, peers and quality', () => {
  assert.equal(releaseLine({ size: 4_200_000_000, seeders: 12, leechers: 3, quality: 'web 1080p' }), '4.2 GB · 12 seeding · 3 leeching · web 1080p');
  assert.equal(releaseLine({ size: 350_000_000, seeders: 0, leechers: 0, quality: null }), '350 MB · 0 seeding · 0 leeching');
  assert.equal(bytes(null), 'size unknown');
  assert.equal(releaseSource({ indexer: 'x', age_days: 0 }), 'x · today');
  assert.equal(releaseSource({ indexer: 'x', age_days: 800 }), 'x · 2 years');
});

test('the badge is only for portuguese', () => {
  assert.deepEqual([null, undefined, 'pt-br', 'dublado', 'legendado'].map(langBadge), [null, null, 'pt-br', 'pt-br dublado', 'pt-br legendado']);
});

test('an episode needs its season', () => {
  assert.deepEqual(partOf('', ''), {});
  assert.deepEqual(partOf('', '2'), {});
  assert.deepEqual(partOf('0', ''), { season: 0 });
  assert.deepEqual(partOf(' 1 ', '2'), { season: 1, episode: 2 });
  assert.deepEqual(partOf('1a', '2'), {});
});

test('only tv, movies and music have releases to pick', () => {
  assert.deepEqual(['tv', 'movies', 'music', 'books', 'comics'].filter((kind) => canPick({ kind })), ['tv', 'movies', 'music']);
});

test('a picked release shows how the import queue is doing', () => {
  assert.equal(pickedLine({ status: 'queued' }), 'release queued');
  assert.equal(pickedLine({ status: 'add_failed', error: 'add_failed' }), 'release failed: add failed');
  assert.equal(pickedLine({ status: 'failed' }), 'release failed: failed');
});

test('the editions prefetch asks exactly what choose an edition asks, only for the top book when it is a work', () => {
  const work = { kind: 'books', type: 'openlibrary', id: 'openlibrary:1', title: 'Frankenstein ', creator: 'Mary Shelley, Percy Shelley' };
  assert.equal(editionsQuery(work), 'Frankenstein  Mary Shelley');
  assert.equal(prefetchEditions({ results: [{ kind: 'tv', id: '1', title: 'x' }, work, { ...work, title: 'Other' }] }), editionsQuery(work));
  assert.equal(editionsQuery({ title: 'Untitled', creator: null }), 'Untitled');
  assert.equal(prefetchEditions({ results: [{ ...work, in_library: true }] }), null);
  assert.equal(prefetchEditions({ results: [{ kind: 'books', type: 'shelfmark', id: 'a/1', title: 'Frankenstein' }, work] }), null);
  assert.equal(prefetchEditions({ results: [{ kind: 'music', id: '1', title: 'x' }] }), null);
});

test('find this knows an existing note from the 409 and asks about it', () => {
  const n = { note: 'black reconstruction in america', title: 'Black Reconstruction in America', author: 'W. E. B. Du Bois', sections: ['racism'], in_calibre: false, pending: false };
  assert.deepEqual(existingNote({ message: 'x', existing: n }), n);
  assert.equal(existingNote(undefined), null);
  assert.equal(existingNote({ message: 'x' }), null);
  assert.deepEqual(existingAsk(n), ['this book already has a note in racism', 'Black Reconstruction in America by W. E. B. Du Bois, not in calibre yet. use it?']);
  assert.equal(existingAsk({ ...n, sections: [], pending: true })[0], 'this book already has a note in inbox');
  assert.match(existingAsk({ ...n, in_calibre: true })[1], /already in calibre/);
});

test('a book pick says what happens next', async () => {
  const { pickNext, pickActions, triesLine } = await import('../src/found.ts');
  const next = '2026-12-09T15:30:00';
  assert.equal(pickNext({ state: 'failed', tries: 2, next, rule: false }), 'tries again 9 dec at 15:30');
  assert.equal(pickNext({ state: 'gave up', tries: 5, next: null, rule: false }), 'gave up after 5 tries');
  assert.equal(pickNext({ state: 'failed', tries: 1, next: null, rule: true }), 'waits for you to choose an edition');
  assert.equal(pickNext({ state: 'searching', tries: 1 }), 'looking for an edition now');
  const both = ['retry', 'edition'];
  assert.deepEqual(pickActions({ state: 'failed', rule: true, edition: true }), both);
  assert.deepEqual(pickActions({ state: 'gave up', rule: false, edition: true, error: 'no edition matches well, choose one by hand' }), both);
  assert.deepEqual(pickActions({ state: 'gave up', rule: false, edition: false, error: 'shelfmark is down' }), ['retry']);
  // an older api without the flag: the messages
  for (const error of ['original language is spanish, choose an edition by hand', 'original language unknown, choose an edition by hand', 'no english edition matches well (found other languages), choose one by hand', 'no edition matches well, choose one by hand'])
    assert.deepEqual(pickActions({ state: 'failed', error }), both, error);
  assert.deepEqual(pickActions({ state: 'failed', rule: true }), both);
  assert.deepEqual(pickActions({ state: 'failed', error: 'original language not checked (open library is busy)' }), ['retry']);
  assert.deepEqual(pickActions({ state: 'sent' }), []);
  assert.deepEqual(pickActions(null), []);
  assert.equal(triesLine(1), '1 try');
});
