import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { readKeys } from './keys';

export const DEFAULT_URL = 'http://ares:8087';
export const DEFAULT_ND = 'http://ares:4533';

export type Nd = { url: string; user: string; salt: string; token: string };
type Config = { url: string; token: string; nd: Nd };

/** readable from the first unlock after a restart, so a background start on a locked iphone has them */
const KEPT = { keychainService: 'calliope', keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

const toConfig = (k: ReturnType<typeof readKeys>): Config => ({
  url: k?.api_url || DEFAULT_URL,
  token: k?.api_token ?? '',
  nd: { url: k?.nd_url || DEFAULT_ND, user: k?.nd_user || 'mars', salt: k?.nd_salt ?? '', token: k?.nd_token ?? '' },
});

let keys = readKeys(SecureStore, KEPT);
let config = toConfig(keys);
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export const getConfig = () => config;
export const keysRead = () => keys !== null;

/** true when keys that couldn't be read at the start now could */
export function reread() {
  if (keys) return false;
  keys = readKeys(SecureStore, KEPT);
  if (!keys) return false;
  config = toConfig(keys);
  emit();
  return true;
}

const clean = (u: string, fallback: string) => u.trim().replace(/\/+$/, '') || fallback;

export async function saveConfig(next: { url: string; token: string }) {
  const url = clean(next.url, DEFAULT_URL);
  const token = next.token.trim();
  await SecureStore.setItemAsync('api_url', url, KEPT);
  await SecureStore.setItemAsync('api_token', token, KEPT);
  config = { ...config, url, token };
  emit();
}

/** subsonic login: only the salted md5 token is kept, never the password */
export async function ndLogin(url: string, user: string, password: string): Promise<Nd> {
  const salt = Math.random().toString(36).slice(2, 12);
  const token = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, password + salt);
  return { url: clean(url, DEFAULT_ND), user: user.trim(), salt, token };
}

export async function saveNd(nd: Nd) {
  await SecureStore.setItemAsync('nd_url', nd.url, KEPT);
  await SecureStore.setItemAsync('nd_user', nd.user, KEPT);
  await SecureStore.setItemAsync('nd_salt', nd.salt, KEPT);
  await SecureStore.setItemAsync('nd_token', nd.token, KEPT);
  config = { ...config, nd };
  emit();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export const useConfig = () => useSyncExternalStore(subscribe, getConfig);
