// Minimal IndexedDB key-value adapter with memory fallback.
// Keeps the existing browserStorage.ts (localStorage) API intact;
// use this for larger payloads and cross-session durability.
const DB_NAME = 'neural-connection';
const STORE_NAME = 'kv';
const DB_VERSION = 1;

const mem = new Map<string, string>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function supported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase | null> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      if (!supported()) {
        resolve(null);
        return;
      }
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(STORE_NAME)) {
            req.result.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        // STORE-008: a failed open must not be cached forever; drop the cached
        // promise so the next operation retries opening the database.
        req.onerror = () => { dbPromise = null; resolve(null); };
        req.onblocked = () => { dbPromise = null; resolve(null); };
      } catch {
        dbPromise = null;
        resolve(null);
      }
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return openDb().then((db) => {
    if (!db) return null;
    return new Promise<T | null>((resolve) => {
      let settled = false;
      const finish = (value: T | null) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      try {
        const t = db.transaction(STORE_NAME, mode);
        const store = t.objectStore(STORE_NAME);
        const req = run(store);
        req.onsuccess = () => finish(req.result ?? null);
        req.onerror = () => finish(null);
        // STORE-008: settle on transaction abort too, not only per-request errors.
        t.onabort = () => finish(null);
        t.oncomplete = () => { /* committed; the request already settled */ };
      } catch {
        finish(null);
      }
    });
  });
}

export async function idbGet(key: string): Promise<string | null> {
  const hit = await tx('readonly', (s) => s.get(key));
  if (typeof hit === 'string') return hit;
  return mem.get(key) ?? null;
}

export async function idbSet(key: string, value: string): Promise<boolean> {
  const db = await openDb();
  if (!db) {
    // IndexedDB unavailable in this environment: keep the in-memory fallback only.
    mem.set(key, value);
    return false;
  }
  const committed = await tx('readwrite', (s) => s.put(value, key));
  if (committed === null) {
    // STORE-008: roll back the in-memory copy when the write did not commit.
    mem.delete(key);
    return false;
  }
  mem.set(key, value);
  return true;
}

export async function idbRemove(key: string): Promise<void> {
  mem.delete(key);
  await tx('readwrite', (s) => s.delete(key));
}

export async function idbKeys(): Promise<string[]> {
  const keys = await tx('readonly', (s) => s.getAllKeys());
  const fromDb = Array.isArray(keys) ? keys.filter((k): k is string => typeof k === 'string') : [];
  return Array.from(new Set([...fromDb, ...mem.keys()]));
}
