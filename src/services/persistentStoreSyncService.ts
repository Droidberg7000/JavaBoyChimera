import {
  BlackBerryPersistentStoreProfile,
  idbGetAllFavorites,
  idbGetAllGameProgress,
  idbGetCloudProfile,
  idbSaveCloudProfile,
  idbSaveFavorites,
  idbSaveGameProgress,
} from './indexedDbStore';
import { SaveStateSnapshot, listAllSaveStates } from '../emulator/saveStateStore';
import { getFavoriteRomNames, saveFavoriteRomNames } from '../utils/favoriteRomsStore';

export const BLACKBERRY_PERSISTENT_STORE_KEY = '3A812B4C9E81001F';
export const DEFAULT_DEVICE_PIN = 'PIN:2A8F903B (Bold 9930)';

export interface SyncStatusSummary {
  storeKey: string;
  deviceId: string;
  cloudStatus: 'SYNCED' | 'PENDING' | 'OFFLINE_CACHED' | 'SYNCING';
  favoriteCount: number;
  progressCount: number;
  lastSyncedAt: number;
  version: string;
}

// Event listeners for sync state changes
type SyncListener = (status: SyncStatusSummary) => void;
const syncListeners: Set<SyncListener> = new Set();

export function subscribeSyncStatus(listener: SyncListener): () => void {
  syncListeners.add(listener);
  return () => syncListeners.delete(listener);
}

function notifySyncListeners(status: SyncStatusSummary) {
  syncListeners.forEach((fn) => {
    try {
      fn(status);
    } catch (e) {
      console.warn('Sync listener error:', e);
    }
  });
}

/**
 * Service Layer for synchronized persistence across:
 * - LocalStorage (Fast key-value cache)
 * - IndexedDB (JavaBoyChimeraDB - Large local binary/SRAM/SaveState store)
 * - Simulated BlackBerry PersistentStore Cloud Profile (/api/persistent-store)
 */
export class PersistentStoreSyncService {
  private static isInitialized = false;
  private static currentStatus: SyncStatusSummary = {
    storeKey: BLACKBERRY_PERSISTENT_STORE_KEY,
    deviceId: DEFAULT_DEVICE_PIN,
    cloudStatus: 'OFFLINE_CACHED',
    favoriteCount: 0,
    progressCount: 0,
    lastSyncedAt: Date.now(),
    version: '1.0.0',
  };

  /**
   * Initializes local stores (IndexedDB & LocalStorage) and performs an initial cloud sync check.
   */
  public static async init(): Promise<SyncStatusSummary> {
    if (this.isInitialized) {
      return this.currentStatus;
    }

    try {
      // 1. Load favorites from LocalStorage and push to IndexedDB
      const localFavs = getFavoriteRomNames();
      if (localFavs.length > 0) {
        await idbSaveFavorites(localFavs);
      } else {
        const idbFavs = await idbGetAllFavorites();
        if (idbFavs.length > 0) {
          saveFavoriteRomNames(idbFavs);
        }
      }

      // 2. Load Save States from LocalStorage and push to IndexedDB
      const localStates = listAllSaveStates();
      for (const snap of localStates) {
        await idbSaveGameProgress(snap);
      }

      // 3. Attempt cloud sync pull/merge
      await this.syncWithCloudEndpoint();

      this.isInitialized = true;
      return this.currentStatus;
    } catch (err) {
      console.warn('PersistentStoreSyncService init warning:', err);
      this.isInitialized = true;
      return this.currentStatus;
    }
  }

  /**
   * Synchronizes updated Favorite ROMs array to both LocalStorage and IndexedDB,
   * then schedules background sync to the Cloud Profile.
   */
  public static async syncFavorites(favorites: string[]): Promise<void> {
    // Save to LocalStorage
    saveFavoriteRomNames(favorites);

    // Save to IndexedDB
    await idbSaveFavorites(favorites);

    // Trigger background Cloud Sync
    this.scheduleCloudSync();
  }

  /**
   * Synchronizes a SaveStateSnapshot to IndexedDB and triggers Cloud Sync.
   */
  public static async syncGameProgress(snapshot: SaveStateSnapshot): Promise<void> {
    await idbSaveGameProgress(snapshot);
    this.scheduleCloudSync();
  }

  /**
   * Performs an immediate manual sync with the cloud profile endpoint (/api/persistent-store/sync).
   */
  public static async forceSync(): Promise<SyncStatusSummary> {
    this.updateStatus({ cloudStatus: 'SYNCING' });
    await this.syncWithCloudEndpoint();
    return this.currentStatus;
  }

  /**
   * Internal routine to synchronize local IndexedDB state with the Cloud Profile server.
   */
  private static async syncWithCloudEndpoint(): Promise<void> {
    try {
      const favorites = await idbGetAllFavorites();
      const progress = await idbGetAllGameProgress();

      const payload = {
        storeKey: BLACKBERRY_PERSISTENT_STORE_KEY,
        deviceId: DEFAULT_DEVICE_PIN,
        favorites,
        gameProgress: progress,
        timestamp: Date.now(),
      };

      const response = await fetch('/api/persistent-store/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        const mergedFavs: string[] = data.profile?.favorites || favorites;
        const mergedProgress: SaveStateSnapshot[] = data.profile?.gameProgress || progress;

        // Update local caches with merged server profile
        saveFavoriteRomNames(mergedFavs);
        await idbSaveFavorites(mergedFavs);

        for (const p of mergedProgress) {
          await idbSaveGameProgress(p);
        }

        const profile: BlackBerryPersistentStoreProfile = {
          storeKey: BLACKBERRY_PERSISTENT_STORE_KEY,
          deviceId: DEFAULT_DEVICE_PIN,
          appTitle: 'JavaBoyChimera GBC',
          version: '1.0.0',
          favorites: mergedFavs,
          gameProgress: mergedProgress,
          sramMap: {},
          lastSyncedAt: Date.now(),
          syncVersion: data.profile?.syncVersion || 1,
          cloudStatus: 'SYNCED',
        };

        await idbSaveCloudProfile(profile);

        this.updateStatus({
          cloudStatus: 'SYNCED',
          favoriteCount: mergedFavs.length,
          progressCount: mergedProgress.length,
          lastSyncedAt: Date.now(),
        });
      } else {
        // API offline or fallback
        this.fallbackOfflineSync(favorites, progress);
      }
    } catch (err) {
      console.warn('Cloud sync endpoint error, switching to offline IndexedDB cache:', err);
      const favorites = await idbGetAllFavorites();
      const progress = await idbGetAllGameProgress();
      this.fallbackOfflineSync(favorites, progress);
    }
  }

  private static fallbackOfflineSync(favorites: string[], progress: SaveStateSnapshot[]) {
    const profile: BlackBerryPersistentStoreProfile = {
      storeKey: BLACKBERRY_PERSISTENT_STORE_KEY,
      deviceId: DEFAULT_DEVICE_PIN,
      appTitle: 'JavaBoyChimera GBC',
      version: '1.0.0',
      favorites,
      gameProgress: progress,
      sramMap: {},
      lastSyncedAt: Date.now(),
      syncVersion: 1,
      cloudStatus: 'OFFLINE_CACHED',
    };

    idbSaveCloudProfile(profile);

    this.updateStatus({
      cloudStatus: 'OFFLINE_CACHED',
      favoriteCount: favorites.length,
      progressCount: progress.length,
      lastSyncedAt: Date.now(),
    });
  }

  private static debounceTimer: any = null;
  private static scheduleCloudSync() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.updateStatus({ cloudStatus: 'PENDING' });
    this.debounceTimer = setTimeout(() => {
      this.syncWithCloudEndpoint();
    }, 1500);
  }

  private static updateStatus(partial: Partial<SyncStatusSummary>) {
    this.currentStatus = { ...this.currentStatus, ...partial };
    notifySyncListeners(this.currentStatus);
  }

  public static getStatus(): SyncStatusSummary {
    return this.currentStatus;
  }

  /**
   * Generates a native BlackBerry BBOS 7 Java source code snippet showing how to load this persistent store
   * on a physical device using RIM PersistentStore APIs.
   */
  public static generateBBOSPersistentObjectJavaCode(favorites: string[]): string {
    const favsStr = favorites.map(f => `"${f}"`).join(', ');
    return `package com.chimera.emulator;

import net.rim.device.api.system.PersistentObject;
import net.rim.device.api.system.PersistentStore;
import net.rim.device.api.util.Persistable;
import java.util.Vector;

/**
 * BlackBerry OS 7 Native PersistentStore Profile Connector
 * Key ID: ${BLACKBERRY_PERSISTENT_STORE_KEY}
 */
public class ChimeraPersistentStore implements Persistable {
    public static final long KEY = 0x3a812b4c9e81001fL;
    private Vector favoriteRoms;
    private long lastSyncedTimestamp;

    public ChimeraPersistentStore() {
        favoriteRoms = new Vector();
        lastSyncedTimestamp = System.currentTimeMillis();
        // Seeded Initial Favorites from Cloud Sync Service
        String[] defaultFavs = new String[] { ${favsStr} };
        for (int i = 0; i < defaultFavs.length; i++) {
            favoriteRoms.addElement(defaultFavs[i]);
        }
    }

    public static ChimeraPersistentStore load() {
        PersistentObject store = PersistentStore.getPersistentObject(KEY);
        synchronized (store) {
            if (store.getContents() == null) {
                store.setContents(new ChimeraPersistentStore());
                store.commit();
            }
            return (ChimeraPersistentStore) store.getContents();
        }
    }

    public void save() {
        PersistentObject store = PersistentStore.getPersistentObject(KEY);
        synchronized (store) {
            store.setContents(this);
            store.commit();
        }
    }

    public Vector getFavoriteRoms() {
        return favoriteRoms;
    }
}
`;
  }
}
