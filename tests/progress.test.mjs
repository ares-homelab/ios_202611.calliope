import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newest, stamp } from '../src/progress.ts';

test('the most recent spot wins', () => {
  const local = { at: 1000, where: 'phone' };
  assert.equal(newest(local, [{ at: 2000, where: 'familiar' }]).where, 'familiar');
  assert.equal(newest(local, [{ at: 500, where: 'kindle' }]).where, 'phone');
  assert.equal(newest(null, [{ at: 1, where: 'a' }, { at: 3, where: 'b' }, null]).where, 'b');
  assert.equal(newest(undefined, []), null);
});

test('ties and the slack keep the local spot', () => {
  const local = { at: 1000 };
  assert.equal(newest(local, [{ at: 1000 }]), local);
  assert.equal(newest(local, [{ at: 50000 }], 60000), local);
  assert.notEqual(newest(local, [{ at: 62000 }], 60000), local);
});

test('api times', () => {
  assert.equal(stamp('2026-11-30T10:00:00Z'), Date.UTC(2026, 10, 30, 10));
  assert.equal(stamp(null), 0);
  assert.equal(stamp('nonsense'), 0);
});
