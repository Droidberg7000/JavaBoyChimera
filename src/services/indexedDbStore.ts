import { SaveStateSnapshot } from '../emulator/saveStateStore';

export interface FavoriteItem {
  name: string;
  addedAt: number;
  prioritySlot: number;
}

export interface BlackBerryPersistentStoreProfile {
  storeKey: string; // e.g. "3A812B4C9E81001F"
  deviceId: string; // e.g. "PIN:2A8F903B (Bold 9930)"
  appTitle: string;
  version: string;
  favorites: string[];
  gameProgress: SaveStateSnapshot[];
  sramMap: Record<string, number[]>;
  lastSyncedAt: number;
  syncVersion: number;
  cloudStatus: 'SYNCED' | 'PENDING' | 'OFFLINE_CACHED' | 'SYNCING';
}

const DB_NAME = 'JavaBoyChimeraDB';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;

      // 1. Favorites Store
      if (!db.objectStoreNames.contains('favorites')) {
        db.createObjectStore('favorites', { keyPath: 'name' });
      }

      // 2. Game Progress (Save States) Store
      if (!db.objectStoreNames.contains('gameProgress')) {
        const store = db.createObjectStore('gameProgress', { keyPath: 'id' });
        store.createIndex('romTitle', 'romTitle', { unique: false });
        store.createIndex('slot', 'slot', { unique: false });
      }

      // 3. SRAM Battery Memory Store
      if (!db.objectStoreNames.contains('sramData')) {
        db.createObjectStore('sramData', { keyPath: 'romTitle' });
      }

      // 4. Cloud Profile Cache Store
      if (!db.objectStoreNames.contains('cloudProfile')) {
        db.createObjectStore('cloudProfile', { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      console.error('Failed to open IndexedDB:', request.error);
      reject(request.error);
    };
  });

  return dbPromise;
}

// ------------------------------------------------------------------
// FAVORITES OPERATIONS
// ------------------------------------------------------------------

export async function idbSaveFavorites(favorites: string[]): Promise<void> {
  try {
    const db = await getDb();
    const tx = db.transaction('favorites', 'readwrite');
    const store = tx.objectStore('favorites');

    // Clear existing
    await new Promise((res, rej) => {
      const req = store.clear();
      req.onsuccess = res;
      req.onerror = rej;
    });

    // Write updated list
    for (let i = 0; i < favorites.length; i++) {
      const item: FavoriteItem = {
        name: favorites[i],
        addedAt: Date.now(),
        prioritySlot: i + 1,
      };
      store.put(item);
    }

    return new Promise((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (err) {
    console.warn('idbSaveFavorites error:', err);
  }
}

export async function idbGetAllFavorites(): Promise<string[]> {
  try {
    const db = await getDb();
    const tx = db.transaction('favorites', 'readonly');
    const store = tx.objectStore('favorites');

    const items: FavoriteItem[] = await new Promise((res, rej) => {
      const req = store.getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror = () => rej(req.error);
    });

    items.sort((a, b) => a.prioritySlot - b.prioritySlot);
    return items.map((i) => i.name);
  } catch (err) {
    console.warn('idbGetAllFavorites error:', err);
    return [];
  }
}

// ------------------------------------------------------------------
// GAME PROGRESS (SAVE STATES) OPERATIONS
// ------------------------------------------------------------------

export async function idbSaveGameProgress(snapshot: SaveStateSnapshot): Promise<void> {
  try {
    const db = await getDb();
    const tx = db.transaction('gameProgress', 'readwrite');
    const store = tx.objectStore('gameProgress');

    store.put(snapshot);

    return new Promise((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (err) {
    console.warn('idbSaveGameProgress error:', err);
  }
}

export async function idbGetAllGameProgress(): Promise<SaveStateSnapshot[]> {
  try {
    const db = await getDb();
    const tx = db.transaction('gameProgress', 'readonly');
    const store = tx.objectStore('gameProgress');

    return new Promise((res, rej) => {
      const req = store.getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror = () => rej(req.error);
    });
  } catch (err) {
    console.warn('idbGetAllGameProgress error:', err);
    return [];
  }
}

export async function idbDeleteGameProgress(id: string): Promise<void> {
  try {
    const db = await getDb();
    const tx = db.transaction('gameProgress', 'readwrite');
    const store = tx.objectStore('gameProgress');

    store.delete(id);

    return new Promise((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (err) {
    console.warn('idbDeleteGameProgress error:', err);
  }
}

// ------------------------------------------------------------------
// SRAM BATTERY OPERATIONS
// ------------------------------------------------------------------

export async function idbSaveSram(romTitle: string, sramData: number[]): Promise<void> {
  try {
    const db = await getDb();
    const tx = db.transaction('sramData', 'readwrite');
    const store = tx.objectStore('sramData');

    store.put({ romTitle, data: sramData, updatedAt: Date.now() });

    return new Promise((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (err) {
    console.warn('idbSaveSram error:', err);
  }
}

export async function idbGetSram(romTitle: string): Promise<number[] | null> {
  try {
    const db = await getDb();
    const tx = db.transaction('sramData', 'readonly');
    const store = tx.objectStore('sramData');

    const result: any = await new Promise((res, rej) => {
      const req = store.get(romTitle);
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });

    return result ? result.data : null;
  } catch (err) {
    console.warn('idbGetSram error:', err);
    return null;
  }
}

// ------------------------------------------------------------------
// CLOUD PROFILE CACHE OPERATIONS
// ------------------------------------------------------------------

export async function idbSaveCloudProfile(profile: BlackBerryPersistentStoreProfile): Promise<void> {
  try {
    const db = await getDb();
    const tx = db.transaction('cloudProfile', 'readwrite');
    const store = tx.objectStore('cloudProfile');

    store.put({ key: 'mainProfile', profile, cachedAt: Date.now() });

    return new Promise((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (err) {
    console.warn('idbSaveCloudProfile error:', err);
  }
}

export async function idbGetCloudProfile(): Promise<BlackBerryPersistentStoreProfile | null> {
  try {
    const db = await getDb();
    const tx = db.transaction('cloudProfile', 'readonly');
    const store = tx.objectStore('cloudProfile');

    const result: any = await new Promise((res, rej) => {
      const req = store.get('mainProfile');
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });

    return result ? result.profile : null;
  } catch (err) {
    console.warn('idbGetCloudProfile error:', err);
    return null;
  }
}
