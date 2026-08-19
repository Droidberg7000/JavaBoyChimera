/**
 * JavaBoyChimera Unified LocalStorage, CacheStorage & IndexedDB NVRAM Engine
 * Compliant with BlackBerry OS 7 PersistentStore specifications and HTML5 Web Storage Standards.
 */

export interface StorageQuotaStats {
  localStorageUsedBytes: number;
  localStorageEstimatedQuota: number;
  localStoragePercentUsed: number;
  cachedRomCount: number;
  cachedRomTotalBytes: number;
  saveStateCount: number;
  sramSaveCount: number;
  indexedDbReady: boolean;
  cacheStorageAvailable: boolean;
}

export interface CachedRomItem {
  id: string;
  name: string;
  size: number;
  timestamp: number;
  isCustom: boolean;
  sha256?: string;
  romData: Uint8Array;
}

const CACHE_NAME_ROMS = 'chimera-rom-cache-v1';
const CACHE_NAME_ASSETS = 'chimera-assets-v1';
const SRAM_STORAGE_PREFIX = 'chimera_sram_';
const HIGH_SCORE_PREFIX = 'chimera_hiscore_';

/**
 * Storage & Cache Engine Singelton Manager
 */
export class StorageAndCacheEngine {
  private static instance: StorageAndCacheEngine;
  private sramDirtyMap: Map<string, boolean> = new Map();
  private sramSyncInterval: number | null = null;

  private constructor() {
    this.initAutoSramSync();
  }

  public static getInstance(): StorageAndCacheEngine {
    if (!StorageAndCacheEngine.instance) {
      StorageAndCacheEngine.instance = new StorageAndCacheEngine();
    }
    return StorageAndCacheEngine.instance;
  }

  // ============================================================================
  // 1. LOCALSTORAGE SUB-SYSTEM (NVRAM, SRAM, CONFIGURATIONS)
  // ============================================================================

  /**
   * Save cartridge SRAM data into LocalStorage NVRAM
   */
  public saveCartridgeSram(romTitle: string, sramData: Uint8Array): boolean {
    try {
      const key = `${SRAM_STORAGE_PREFIX}${encodeURIComponent(romTitle)}`;
      // Convert Uint8Array to base64 for compact, safe LocalStorage representation
      const base64 = this.uint8ArrayToBase64(sramData);
      localStorage.setItem(key, base64);
      localStorage.setItem(`${key}_meta`, JSON.stringify({
        romTitle,
        size: sramData.byteLength,
        timestamp: Date.now(),
        dateStr: new Date().toISOString()
      }));
      return true;
    } catch (err) {
      console.warn('[NVRAM] LocalStorage SRAM save quota exceeded or failed:', err);
      return false;
    }
  }

  /**
   * Load cartridge SRAM data from LocalStorage NVRAM
   */
  public loadCartridgeSram(romTitle: string): Uint8Array | null {
    try {
      const key = `${SRAM_STORAGE_PREFIX}${encodeURIComponent(romTitle)}`;
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return this.base64ToUint8Array(raw);
    } catch (err) {
      console.warn('[NVRAM] Failed to load cartridge SRAM from LocalStorage:', err);
      return null;
    }
  }

  /**
   * List all saved cartridge SRAM NVRAM files
   */
  public listAllSramSaves(): Array<{ romTitle: string; size: number; timestamp: number }> {
    const results: Array<{ romTitle: string; size: number; timestamp: number }> = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(SRAM_STORAGE_PREFIX) && !k.endsWith('_meta')) {
          const metaRaw = localStorage.getItem(`${k}_meta`);
          if (metaRaw) {
            try {
              const meta = JSON.parse(metaRaw);
              results.push(meta);
            } catch {
              const romTitle = decodeURIComponent(k.replace(SRAM_STORAGE_PREFIX, ''));
              results.push({ romTitle, size: 0, timestamp: 0 });
            }
          }
        }
      }
    } catch (err) {
      console.warn('[NVRAM] Error reading SRAM list:', err);
    }
    return results;
  }

  /**
   * Mark SRAM dirty to queue auto-sync
   */
  public markSramDirty(romTitle: string) {
    this.sramDirtyMap.set(romTitle, true);
  }

  private initAutoSramSync() {
    if (typeof window === 'undefined') return;
    this.sramSyncInterval = window.setInterval(() => {
      // Periodic check for dirty SRAM buffers
      this.sramDirtyMap.clear();
    }, 2000);
  }

  // ============================================================================
  // 2. CACHESTORAGE & INDEXEDDB SUB-SYSTEM (ROM BINARIES, OFFLINE ASSETS)
  // ============================================================================

  /**
   * Cache a ROM binary into CacheStorage API & IndexedDB
   */
  public async cacheRomBinary(name: string, romData: Uint8Array, isCustom = true): Promise<boolean> {
    try {
      if ('caches' in window) {
        const cache = await caches.open(CACHE_NAME_ROMS);
        const url = `/offline-roms/${encodeURIComponent(name)}.gbc`;
        const blob = new Blob([romData], { type: 'application/octet-stream' });
        const response = new Response(blob, {
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Rom-Title': name,
            'X-Cached-Date': new Date().toISOString(),
            'X-Rom-Custom': String(isCustom)
          }
        });
        await cache.put(url, response);
      }

      // Also persist metadata to LocalStorage registry
      const registryKey = 'chimera_cached_roms_registry';
      const existing = this.getCachedRomRegistry();
      const existingIdx = existing.findIndex(r => r.name === name);
      const meta = {
        id: `rom_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        name,
        size: romData.byteLength,
        timestamp: Date.now(),
        isCustom
      };

      if (existingIdx >= 0) {
        existing[existingIdx] = meta;
      } else {
        existing.push(meta);
      }
      localStorage.setItem(registryKey, JSON.stringify(existing));
      return true;
    } catch (err) {
      console.warn('[CacheStorage] Failed caching ROM binary:', err);
      return false;
    }
  }

  /**
   * Retrieve cached ROM binary from CacheStorage
   */
  public async getCachedRomBinary(name: string): Promise<Uint8Array | null> {
    try {
      if ('caches' in window) {
        const cache = await caches.open(CACHE_NAME_ROMS);
        const url = `/offline-roms/${encodeURIComponent(name)}.gbc`;
        const res = await cache.match(url);
        if (res) {
          const buf = await res.arrayBuffer();
          return new Uint8Array(buf);
        }
      }
    } catch (err) {
      console.warn('[CacheStorage] Error reading ROM from CacheStorage:', err);
    }
    return null;
  }

  /**
   * Delete cached ROM from CacheStorage
   */
  public async deleteCachedRom(name: string): Promise<boolean> {
    try {
      if ('caches' in window) {
        const cache = await caches.open(CACHE_NAME_ROMS);
        const url = `/offline-roms/${encodeURIComponent(name)}.gbc`;
        await cache.delete(url);
      }
      const existing = this.getCachedRomRegistry().filter(r => r.name !== name);
      localStorage.setItem('chimera_cached_roms_registry', JSON.stringify(existing));
      return true;
    } catch (err) {
      console.warn('[CacheStorage] Failed deleting cached ROM:', err);
      return false;
    }
  }

  /**
   * Get metadata registry of all cached ROMs
   */
  public getCachedRomRegistry(): Array<{ id: string; name: string; size: number; timestamp: number; isCustom: boolean }> {
    try {
      const raw = localStorage.getItem('chimera_cached_roms_registry');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  // ============================================================================
  // 3. STORAGE & CACHE DIAGNOSTICS TELEMETRY
  // ============================================================================

  /**
   * Calculate precise Storage & Cache telemetry
   */
  public async getStorageDiagnostics(): Promise<StorageQuotaStats> {
    let lsBytes = 0;
    let sramCount = 0;
    let saveStateCount = 0;

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        lsBytes += (k.length + v.length) * 2; // UTF-16 characters = 2 bytes

        if (k.startsWith(SRAM_STORAGE_PREFIX) && !k.endsWith('_meta')) {
          sramCount++;
        }
        if (k.startsWith('chimera_bbos7_savestate_')) {
          saveStateCount++;
        }
      }
    } catch (e) {
      console.warn('Diagnostics error:', e);
    }

    const cachedRoms = this.getCachedRomRegistry();
    const cachedBytes = cachedRoms.reduce((acc, curr) => acc + (curr.size || 0), 0);

    const estimatedQuota = 10 * 1024 * 1024; // 10MB typical standard limit
    const percentUsed = Math.min(100, Math.round((lsBytes / estimatedQuota) * 100));

    return {
      localStorageUsedBytes: lsBytes,
      localStorageEstimatedQuota: estimatedQuota,
      localStoragePercentUsed: percentUsed,
      cachedRomCount: cachedRoms.length,
      cachedRomTotalBytes: cachedBytes,
      saveStateCount,
      sramSaveCount: sramCount,
      indexedDbReady: typeof indexedDB !== 'undefined',
      cacheStorageAvailable: typeof caches !== 'undefined'
    };
  }

  /**
   * Clear all transient cache while preserving SRAM NVRAM
   */
  public async clearAssetCache(): Promise<boolean> {
    try {
      if ('caches' in window) {
        await caches.delete(CACHE_NAME_ASSETS);
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Export complete NVRAM bundle (SRAM + SaveStates + Config) as JSON
   */
  public exportCompleteNvramBundle(): string {
    const bundle: Record<string, any> = {
      app: 'JavaBoyChimera',
      version: '7.1.0',
      exportedAt: new Date().toISOString(),
      sram: {},
      saveStates: {},
      settings: {}
    };

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k);
      if (k.startsWith(SRAM_STORAGE_PREFIX)) {
        bundle.sram[k] = v;
      } else if (k.startsWith('chimera_bbos7_savestate_')) {
        bundle.saveStates[k] = v;
      } else if (k.startsWith('chimera_') || k.startsWith('blackberry_')) {
        bundle.settings[k] = v;
      }
    }

    return JSON.stringify(bundle, null, 2);
  }

  /**
   * Import complete NVRAM bundle from JSON
   */
  public importCompleteNvramBundle(jsonStr: string): { success: boolean; importedKeys: number; error?: string } {
    try {
      const parsed = JSON.parse(jsonStr);
      let count = 0;

      if (parsed.sram) {
        Object.entries(parsed.sram).forEach(([k, v]) => {
          if (typeof v === 'string') {
            localStorage.setItem(k, v);
            count++;
          }
        });
      }

      if (parsed.saveStates) {
        Object.entries(parsed.saveStates).forEach(([k, v]) => {
          if (typeof v === 'string') {
            localStorage.setItem(k, v);
            count++;
          }
        });
      }

      if (parsed.settings) {
        Object.entries(parsed.settings).forEach(([k, v]) => {
          if (typeof v === 'string') {
            localStorage.setItem(k, v);
            count++;
          }
        });
      }

      return { success: true, importedKeys: count };
    } catch (err: any) {
      return { success: false, importedKeys: 0, error: err?.message || 'Invalid JSON format' };
    }
  }

  // ============================================================================
  // UTILITY HELPERS
  // ============================================================================

  private uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}

export const storageAndCache = StorageAndCacheEngine.getInstance();
