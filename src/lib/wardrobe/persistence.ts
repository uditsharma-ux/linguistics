/**
 * Wardrobe persistence.
 *
 * A zustand-compatible async `StateStorage` that keeps wardrobe data in
 * IndexedDB (scales past the ~5MB localStorage quota) and falls back to
 * localStorage when IndexedDB is unavailable or errors. Values previously
 * written to localStorage are migrated into IndexedDB on first read.
 */
import type { StateStorage } from 'zustand/middleware';

export const WARDROBE_DB_NAME = 'linguistics-wardrobe';
const DB_VERSION = 1;
const OBJECT_STORE = 'kv';

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false; // access can throw in sandboxed iframes / blocked-cookie modes
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(WARDROBE_DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(OBJECT_STORE)) {
        req.result.createObjectStore(OBJECT_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
    req.onblocked = () => reject(new Error('IndexedDB open blocked'));
  });
}

async function idbRun<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDB();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(OBJECT_STORE, mode);
      const req = fn(tx.objectStore(OBJECT_STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
  } finally {
    db.close();
  }
}

const lsGet = (key: string): string | null => (hasLocalStorage() ? localStorage.getItem(key) : null);
const lsSet = (key: string, value: string): void => {
  if (hasLocalStorage()) localStorage.setItem(key, value);
};
const lsRemove = (key: string): void => {
  if (hasLocalStorage()) localStorage.removeItem(key);
};

/** Creates the IndexedDB-first, localStorage-fallback storage used by the wardrobe store. */
export function createWardrobeStorage(): StateStorage {
  return {
    async getItem(name) {
      if (hasIndexedDB()) {
        try {
          const value = await idbRun<unknown>('readonly', (s) => s.get(name));
          if (typeof value === 'string') return value;
          // One-time migration of a localStorage-era value.
          const legacy = lsGet(name);
          if (legacy !== null) {
            await idbRun('readwrite', (s) => s.put(legacy, name));
            lsRemove(name);
            return legacy;
          }
          return null;
        } catch {
          /* fall through to localStorage */
        }
      }
      return lsGet(name);
    },

    async setItem(name, value) {
      if (hasIndexedDB()) {
        try {
          await idbRun('readwrite', (s) => s.put(value, name));
          return;
        } catch {
          /* fall through to localStorage */
        }
      }
      lsSet(name, value);
    },

    async removeItem(name) {
      if (hasIndexedDB()) {
        try {
          await idbRun('readwrite', (s) => s.delete(name));
        } catch {
          /* ignore, still clear the fallback */
        }
      }
      lsRemove(name);
    },
  };
}
