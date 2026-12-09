import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionLabel, countLine, groupBySection, isRisky, itemLine, surname, titleKey } from '../src/missing.ts';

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

test('groupBySection: first section only, inbox then home.md order then unknown A→Z, high priority then surname then title', () => {
  const b = (title, sections, priority) => ({ id: title, title, actions: [], children: [], sections, priority });
  const items = [b('zeta', ['racism']), b('alpha', ['racism'], 'high'), b('beta', ['racism', 'inbox']), b('in', ['inbox']), b('m', ['marxism-leninism']), b('x', ['zoo']), b('y', ['astro']), b('h', ['homelab']), b('n', [])];
  const sections = [{ name: 'marxism-leninism', order: 1 }, { name: 'racism', order: 8 }, { name: 'homelab', order: 999 }, { name: 'inbox', order: 999 }];
  const g = groupBySection(items, sections);
  assert.deepEqual(g.map((s) => s.name), ['inbox', 'marxism-leninism', 'racism', 'homelab', 'astro', 'no section', 'zoo']);
  assert.deepEqual(g[2].items.map((x) => x.title), ['alpha', 'beta', 'zeta']); // no authors: title order
  assert.deepEqual(g[0].items.map((x) => x.title), ['in']);
  assert.equal(g.reduce((n, s) => n + s.items.length, 0), items.length);
});

test('surname: first author, accent-folded, suffixes and parentheses dropped, "Surname, First" kept', () => {
  assert.equal(surname('Karl Marx & Friedrich Engels'), 'marx');
  assert.equal(surname('Cinzia Arruzza, Tithi Bhattacharya & Nancy Fraser'), 'arruzza');
  assert.equal(surname('Caio Prado Jr.'), 'prado');
  assert.equal(surname('Itamar Vieira Junior'), 'vieira');
  assert.equal(surname('Mário de Andrade Filho'), 'andrade');
  assert.equal(surname('W. B. Yeats (ed.)'), 'yeats');
  assert.equal(surname('Ángel, José'), 'angel');
  assert.equal(surname(null), '');
  assert.equal(titleKey('The Wretched of the Earth'), 'wretched of the earth');
  assert.equal(titleKey('O Ébano'), 'ebano');
  assert.equal(titleKey('Antigone'), 'antigone');
});

test('groupBySection: inside a section, priority, then surname (none last), then title without article', () => {
  const b = (title, subtitle, priority) => ({ id: title, title, subtitle, actions: [], children: [], sections: ['s'], priority });
  const items = [b('No author', null), b('Zebra', 'Ana Zíngaro', 'high'), b('The Capital', 'Karl Marx'), b('A Brief One', 'Karl Marx'), b('Torto Arado', 'Itamar Vieira Junior'), b('Quarto', 'Carolina Maria de Jesus'), b('Ébano', 'Émile Ávila')];
  assert.deepEqual(groupBySection(items)[0].items.map((x) => x.title), ['Zebra', 'Ébano', 'Quarto', 'A Brief One', 'The Capital', 'Torto Arado', 'No author']);
});
