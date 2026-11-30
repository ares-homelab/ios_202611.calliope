import assert from 'node:assert/strict';
import { test } from 'node:test';
import { milestone, short } from '../src/milestones.ts';

test('milestone before the first one', () => {
  assert.deepEqual(milestone(0), { last: null, next: 10_000, share: 0 });
  assert.deepEqual(milestone(5_000), { last: null, next: 10_000, share: 0.5 });
});

test('milestone counts from the last one passed', () => {
  assert.deepEqual(milestone(100_000), { last: 100_000, next: 250_000, share: 0 });
  assert.deepEqual(milestone(400_000), { last: 250_000, next: 500_000, share: 0.6 });
});

test('past the list, milestones go on every 5m', () => {
  assert.deepEqual(milestone(12_500_000), { last: 10_000_000, next: 15_000_000, share: 0.5 });
  assert.equal(milestone(16_000_000).next, 20_000_000);
});

test('short word counts', () => {
  assert.equal(short(950), '950');
  assert.equal(short(12_400), '12k');
  assert.equal(short(1_000_000), '1m');
  assert.equal(short(1_250_000), '1.3m');
});
