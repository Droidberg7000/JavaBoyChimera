import { RomInfo } from '../types';
import { PersistentStoreSyncService } from '../services/persistentStoreSyncService';

export const FAVORITES_STORAGE_KEY = 'berrygbc_favorite_roms';

/**
 * Retrieves the list of favorited ROM names from localStorage.
 */
export function getFavoriteRomNames(): string[] {
  try {
    const data = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    }
  } catch (err) {
    console.warn('Failed to load favorite ROMs from localStorage:', err);
  }
  return [];
}

/**
 * Saves the list of favorited ROM names to localStorage, IndexedDB, and triggers Cloud Sync.
 */
export function saveFavoriteRomNames(favorites: string[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch (err) {
    console.warn('Failed to save favorite ROMs to localStorage:', err);
  }
}

/**
 * Toggles a ROM's favorite status. Returns the updated array of favorite names.
 */
export function toggleFavoriteRomName(romName: string): string[] {
  const current = getFavoriteRomNames();
  const index = current.indexOf(romName);
  let updated: string[];
  if (index >= 0) {
    // Remove from favorites
    updated = current.filter((name) => name !== romName);
  } else {
    // Add to favorites
    updated = [...current, romName];
  }
  saveFavoriteRomNames(updated);
  PersistentStoreSyncService.syncFavorites(updated).catch(e => console.warn('Sync favorites error:', e));
  return updated;
}

/**
 * Checks if a ROM name is currently in the favorites list.
 */
export function isRomFavorite(romName: string, favorites: string[]): boolean {
  return favorites.includes(romName);
}

/**
 * Returns the 1-based favorite slot number for a given ROM, or -1 if not favorited.
 */
export function getFavoriteSlotNumber(romName: string, favorites: string[]): number {
  const idx = favorites.indexOf(romName);
  return idx >= 0 ? idx + 1 : -1;
}

/**
 * Sorts an array of ROMs such that favorited ROMs appear first (in order of preference),
 * followed by remaining non-favorited ROMs in their default sequence.
 */
export function getPrioritizedRoms(roms: RomInfo[], favorites: string[]): RomInfo[] {
  return [...roms].sort((a, b) => {
    const slotA = getFavoriteSlotNumber(a.name, favorites);
    const slotB = getFavoriteSlotNumber(b.name, favorites);

    if (slotA !== -1 && slotB !== -1) {
      return slotA - slotB; // Order by favorite slot sequence
    }
    if (slotA !== -1) return -1; // Favorited A comes before non-favorited B
    if (slotB !== -1) return 1;  // Favorited B comes before non-favorited A
    return 0; // Maintain natural relative order for non-favorited ROMs
  });
}

/**
 * Selects the top-priority ROM for the emulator initialization sequence.
 * If any favorited ROM exists in the collection, the #1 slot favorite is loaded.
 * Otherwise, returns the first ROM in the default list.
 */
export function getInitialPrioritizedRom(roms: RomInfo[]): RomInfo | null {
  if (!roms || roms.length === 0) return null;
  const favorites = getFavoriteRomNames();
  if (favorites.length > 0) {
    const sorted = getPrioritizedRoms(roms, favorites);
    return sorted[0] || roms[0];
  }
  return roms[0];
}
