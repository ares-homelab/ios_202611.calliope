import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adLyrics } from '../src/adlyrics.ts';

test('a lone url in the lyrics tag is an ad, real lyrics are not', () => {
  assert.equal(adLyrics([{ value: 'www.t.me/pmedia_music' }]), true);
  assert.equal(adLyrics([{ value: 'ripped by https://example.org' }]), true);
  assert.equal(adLyrics([{ value: "I'm like the water when your ship rolled in that night" }, { value: 'Rough on the surface' }, { value: 'but you cut through like a knife' }]), false);
  assert.equal(adLyrics([{ value: 'Gleaming' }]), false);
});
