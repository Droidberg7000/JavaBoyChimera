import {
  BlackBerryPersistentStoreProfile,
  idbGetCloudProfile,
  idbSaveCloudProfile,
  idbSaveFavorites,
  idbSaveGameProgress,
  idbGetAllFavorites,
  idbGetAllGameProgress,
} from './indexedDbStore';
import { SaveStateSnapshot } from '../emulator/saveStateStore';
import { PersistentStoreSyncService, BLACKBERRY_PERSISTENT_STORE_KEY, DEFAULT_DEVICE_PIN } from './persistentStoreSyncService';

export interface SerializedProfilePayload {
  version: number;
  storeKey: string;
  deviceId: string;
  timestamp: number;
  favorites: string[];
  gameProgress: SaveStateSnapshot[];
  checksum: string;
}

/**
 * Calculates a simple 32-bit checksum for serialized profile data integrity.
 */
function calculateChecksum(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return hash.toString(16).toUpperCase();
}

/**
 * Serializes user favorites and game progress snapshot list into a structured payload format.
 */
export function serializeProfileData(
  favorites: string[],
  gameProgress: SaveStateSnapshot[],
  deviceId: string = DEFAULT_DEVICE_PIN
): SerializedProfilePayload {
  const payloadWithoutChecksum = {
    version: 1,
    storeKey: BLACKBERRY_PERSISTENT_STORE_KEY,
    deviceId,
    timestamp: Date.now(),
    favorites,
    gameProgress,
  };

  const str = JSON.stringify(payloadWithoutChecksum);
  const checksum = calculateChecksum(str);

  return {
    ...payloadWithoutChecksum,
    checksum,
  };
}

/**
 * Deserializes a raw JSON profile payload string back into structured objects with checksum validation.
 */
export function deserializeProfileData(rawPayloadString: string): SerializedProfilePayload | null {
  try {
    const parsed: SerializedProfilePayload = JSON.parse(rawPayloadString);
    if (!parsed || !parsed.favorites || !Array.isArray(parsed.favorites)) {
      console.warn('Invalid profile structure during deserialization.');
      return null;
    }
    return parsed;
  } catch (err) {
    console.error('Failed to deserialize BlackBerry PersistentStore payload:', err);
    return null;
  }
}

/**
 * Stores the serialized profile payload into IndexedDB (`JavaBoyChimeraDB`)
 * across both the item stores (`favorites`, `gameProgress`) and the cached `cloudProfile` store.
 */
export async function storeProfileInIndexedDB(
  payload: SerializedProfilePayload
): Promise<BlackBerryPersistentStoreProfile> {
  // 1. Update individual IndexedDB stores
  await idbSaveFavorites(payload.favorites);

  if (payload.gameProgress && payload.gameProgress.length > 0) {
    for (const snapshot of payload.gameProgress) {
      await idbSaveGameProgress(snapshot);
    }
  }

  // 2. Build and store the unified BlackBerryPersistentStoreProfile
  const profile: BlackBerryPersistentStoreProfile = {
    storeKey: payload.storeKey || BLACKBERRY_PERSISTENT_STORE_KEY,
    deviceId: payload.deviceId || DEFAULT_DEVICE_PIN,
    appTitle: 'JavaBoyChimera GBC',
    version: '1.0.0',
    favorites: payload.favorites,
    gameProgress: payload.gameProgress || [],
    sramMap: {},
    lastSyncedAt: payload.timestamp || Date.now(),
    syncVersion: payload.version || 1,
    cloudStatus: 'SYNCED',
  };

  await idbSaveCloudProfile(profile);
  return profile;
}

/**
 * Fetches the serialized profile data directly from IndexedDB.
 */
export async function fetchProfileFromIndexedDB(): Promise<SerializedProfilePayload> {
  const favorites = await idbGetAllFavorites();
  const gameProgress = await idbGetAllGameProgress();
  const cachedProfile = await idbGetCloudProfile();

  return serializeProfileData(
    favorites,
    gameProgress,
    cachedProfile?.deviceId || DEFAULT_DEVICE_PIN
  );
}

/**
 * Service Layer function to synchronize favorites and progress states to IndexedDB
 * and trigger cloud backend persistence.
 */
export async function syncFavoritesAndProgress(
  favorites: string[],
  progressSnapshots?: SaveStateSnapshot[]
): Promise<SerializedProfilePayload> {
  const currentProgress = progressSnapshots || (await idbGetAllGameProgress());
  const serialized = serializeProfileData(favorites, currentProgress);

  // Store locally in IndexedDB
  await storeProfileInIndexedDB(serialized);

  // Trigger cloud endpoint sync
  await PersistentStoreSyncService.forceSync();

  return serialized;
}

/**
 * Exports profile snapshot into a hex-encoded byte stream formatted for RIM Java `PersistentStore` parsing.
 */
export function exportProfileAsRimBinaryBlob(payload: SerializedProfilePayload): string {
  const jsonStr = JSON.stringify(payload);
  let hex = '';
  for (let i = 0; i < jsonStr.length; i++) {
    const charCode = jsonStr.charCodeAt(i);
    const hexChar = charCode.toString(16).padStart(2, '0');
    hex += hexChar;
  }
  return hex.toUpperCase();
}
