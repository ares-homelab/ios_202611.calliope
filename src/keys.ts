const KEYS = ['api_url', 'api_token', 'nd_url', 'nd_user', 'nd_salt', 'nd_token'] as const;
export type Keys = Record<(typeof KEYS)[number], string>;
type Options = { keychainService?: string; keychainAccessible?: number };
export type Store = { getItem: (key: string, o?: Options) => string | null; setItem: (key: string, value: string, o?: Options) => void };

/** null = ios holds the keys back (the iphone is locked), which is not the same as none saved.
 * keys saved up to december 2026 are readable only while unlocked, and ios never changes that on an item already there,
 * so they are copied to `kept`; the old copy stays for an update that gets rolled back */
export function readKeys(store: Store, kept: Options): Keys | null {
  const read = (key: string) => {
    const now = store.getItem(key, kept);
    if (now !== null) return now;
    const old = store.getItem(key);
    if (old === null) return '';
    try {
      store.setItem(key, old, kept);
    } catch {}
    return old;
  };
  try {
    return Object.fromEntries(KEYS.map((k) => [k, read(k)])) as Keys;
  } catch {
    return null;
  }
}
