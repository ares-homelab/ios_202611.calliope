import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readKeys } from '../src/keys.ts';

const AFTER_FIRST_UNLOCK = 0;
const WHEN_UNLOCKED = 5;
const KEPT = { keychainService: 'calliope', keychainAccessible: AFTER_FIRST_UNLOCK };
const saved = { api_url: 'http://ares:8087', api_token: 'tok', nd_url: 'http://ares:4533', nd_user: 'mars', nd_salt: 'salt', nd_token: 'md5' };

/** like expo-secure-store on ios: a when-unlocked item throws while locked, writing over an item keeps its old access level */
function keychain(items = {}) {
  const id = (k, o = {}) => (o.keychainService ?? 'app') + '/' + k;
  const m = new Map(Object.entries(items).map(([k, value]) => [id(k), { value, access: WHEN_UNLOCKED }]));
  return {
    locked: false,
    getItem(k, o) {
      const i = m.get(id(k, o));
      if (!i) return null;
      if (this.locked && i.access === WHEN_UNLOCKED) throw new Error('User interaction is not allowed.');
      return i.value;
    },
    setItem(k, value, o = {}) {
      m.set(id(k, o), { value, access: m.get(id(k, o))?.access ?? o.keychainAccessible ?? WHEN_UNLOCKED });
    },
  };
}

test('a start while the phone is locked says the keys are unreadable, not missing', () => {
  const store = keychain(saved);
  store.locked = true;
  assert.equal(readKeys(store, KEPT), null);
  store.locked = false;
  assert.deepEqual(readKeys(store, KEPT), saved);
});

test('keys saved by an older version can be read while locked after one unlocked start', () => {
  const store = keychain(saved);
  readKeys(store, KEPT);
  store.locked = true;
  assert.deepEqual(readKeys(store, KEPT), saved);
});

test('no saved keys reads as empty, so the connection screen can ask', () => {
  assert.equal(readKeys(keychain(), KEPT).api_token, '');
});

test('keys changed later win over the older copy', () => {
  const store = keychain(saved);
  readKeys(store, KEPT);
  store.setItem('api_token', 'new', KEPT);
  assert.equal(readKeys(store, KEPT).api_token, 'new');
});

test('a move cut short halfway still reads every key and finishes on the next start', () => {
  const store = keychain(saved);
  const set = store.setItem;
  let n = 0;
  store.setItem = function (...a) {
    if (++n > 2) throw new Error('interrupted');
    return set.apply(this, a);
  };
  assert.deepEqual(readKeys(store, KEPT), saved);
  store.setItem = set;
  assert.deepEqual(readKeys(store, KEPT), saved);
  store.locked = true;
  assert.deepEqual(readKeys(store, KEPT), saved);
});
