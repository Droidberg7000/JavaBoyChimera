import { KeyBindings } from '../types';

export interface ControlProfile {
  id: string;
  name: string;
  isBuiltIn?: boolean;
  description?: string;
  bindings: KeyBindings;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_BOLD_BINDINGS: KeyBindings = {
  up: 'W',
  left: 'A',
  down: 'S',
  right: 'D',
  a: 'O',
  b: 'K',
  start: 'ENTER',
  select: 'BACKSPACE',
  menu: 'M',
  back: 'ESCAPE',
  lBumper: 'DIAL',
  rBumper: 'END'
};

export const RIGHT_HANDED_BINDINGS: KeyBindings = {
  up: 'I',
  left: 'J',
  down: 'K',
  right: 'L',
  a: 'P',
  b: 'O',
  start: 'ENTER',
  select: 'BACKSPACE',
  menu: 'M',
  back: 'ESCAPE',
  lBumper: 'U',
  rBumper: 'Y'
};

export const MEBOY_NUMPAD_BINDINGS: KeyBindings = {
  up: '2',
  left: '4',
  down: '8',
  right: '6',
  a: 'Z',
  b: 'X',
  start: 'ENTER',
  select: 'SPACE',
  menu: 'M',
  back: 'ESCAPE',
  lBumper: 'DIAL',
  rBumper: 'END'
};

export const GAMER_ARROWS_BINDINGS: KeyBindings = {
  up: 'ARROWUP',
  left: 'ARROWLEFT',
  down: 'ARROWDOWN',
  right: 'ARROWRIGHT',
  a: 'Z',
  b: 'X',
  start: 'ENTER',
  select: 'SPACE',
  menu: 'M',
  back: 'ESCAPE',
  lBumper: 'Q',
  rBumper: 'E'
};

export const SSF_P1_BINDINGS: KeyBindings = {
  up: 'W',
  left: 'A',
  down: 'S',
  right: 'D',
  a: 'O', // Primary Attack
  b: 'P', // Special Move
  start: 'ENTER',
  select: '1', // Taunt
  menu: 'M',
  back: 'ESCAPE',
  lBumper: 'I', // Shield / Air Dodge
  rBumper: 'U'  // Grab / Throw
};

export const SSF_P2_BINDINGS: KeyBindings = {
  up: 'ARROWUP',
  left: 'ARROWLEFT',
  down: 'ARROWDOWN',
  right: 'ARROWRIGHT',
  a: '1', // Numpad 1 (Attack)
  b: '2', // Numpad 2 (Special)
  start: 'ENTER',
  select: '8', // Numpad 8 (Taunt)
  menu: 'M',
  back: 'ESCAPE',
  lBumper: '5', // Numpad 5 (Shield)
  rBumper: '4'  // Numpad 4 (Grab)
};

export const SMASH_20XX_FIGHTER_BINDINGS: KeyBindings = {
  up: 'SPACE', // Jump / Tap Jump
  left: 'A',
  down: 'S',   // Fast Fall / Crouch
  right: 'D',
  a: 'J',      // Jab / Smash Attack
  b: 'K',      // Special Recovery
  start: 'ENTER',
  select: 'BACKSPACE',
  menu: 'M',
  back: 'ESCAPE',
  lBumper: 'L', // L-Cancel / Wave-Dash Trigger
  rBumper: 'I'  // Grab / Z-Drop
};

export const BUILT_IN_PROFILES: ControlProfile[] = [
  {
    id: 'profile-default-bold',
    name: 'BlackBerry Ergonomic (Default)',
    isBuiltIn: true,
    description: 'Optimized QWERTY layout targeting thumb comfort on Bold 9900/9930 handsets.',
    bindings: DEFAULT_BOLD_BINDINGS,
    createdAt: 1700000000000,
    updatedAt: 1700000000000
  },
  {
    id: 'profile-ssf-p1',
    name: 'Super Smash Flash P1 (WASD + OP)',
    isBuiltIn: true,
    description: 'Authentic 2006 browser keyboard matrix: WASD movement, O (Attack), P (Special), I (Shield), U (Grab).',
    bindings: SSF_P1_BINDINGS,
    createdAt: 1700000000000,
    updatedAt: 1700000000000
  },
  {
    id: 'profile-ssf-p2',
    name: 'Super Smash Flash P2 (Arrows + Numpad)',
    isBuiltIn: true,
    description: 'Classic 2-player local split: Arrow keys with Numpad 1/2 attack, 5 shield, 4 grab.',
    bindings: SSF_P2_BINDINGS,
    createdAt: 1700000000000,
    updatedAt: 1700000000000
  },
  {
    id: 'profile-20xx-fighter',
    name: '20XX Competitive Platform Fighter',
    isBuiltIn: true,
    description: 'High-speed Smash layout: Space Jump, J Attack, K Special, L Wave-Dash/L-Cancel, I Grab.',
    bindings: SMASH_20XX_FIGHTER_BINDINGS,
    createdAt: 1700000000000,
    updatedAt: 1700000000000
  },
  {
    id: 'profile-right-handed',
    name: 'Right-Handed Precision (IJKL)',
    isBuiltIn: true,
    description: 'Right-hand directional IJKL navigation with P/O action triggers.',
    bindings: RIGHT_HANDED_BINDINGS,
    createdAt: 1700000000000,
    updatedAt: 1700000000000
  },
  {
    id: 'profile-meboy-numpad',
    name: 'MeBoy Classic Numpad',
    isBuiltIn: true,
    description: 'Retro J2ME numeric keypad mappings (2/4/8/6) from classic MIDP 2.0 emulators.',
    bindings: MEBOY_NUMPAD_BINDINGS,
    createdAt: 1700000000000,
    updatedAt: 1700000000000
  },
  {
    id: 'profile-gamer-arrows',
    name: 'Desktop Arrows & ZX',
    isBuiltIn: true,
    description: 'Standard PC keyboard layout with Arrow keys + Z/X action buttons.',
    bindings: GAMER_ARROWS_BINDINGS,
    createdAt: 1700000000000,
    updatedAt: 1700000000000
  }
];

const STORAGE_KEY_ACTIVE_BINDINGS = 'berrygbc_active_keybindings_v2';
const STORAGE_KEY_ACTIVE_PROFILE_ID = 'berrygbc_active_control_profile_id';
const STORAGE_KEY_CUSTOM_PROFILES = 'berrygbc_custom_control_profiles_v2';

/**
 * Loads the initial active keybindings from localStorage or returns default.
 */
export function loadInitialKeyBindings(): KeyBindings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVE_BINDINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.up) {
        return { ...DEFAULT_BOLD_BINDINGS, ...parsed };
      }
    }
  } catch (e) {
    console.warn('Failed to load keybindings from localStorage:', e);
  }
  return DEFAULT_BOLD_BINDINGS;
}

/**
 * Loads the stored active profile ID or returns default profile ID.
 */
export function loadActiveProfileId(): string {
  try {
    const id = localStorage.getItem(STORAGE_KEY_ACTIVE_PROFILE_ID);
    if (id) return id;
  } catch (e) {
    console.warn('Failed to load active profile ID:', e);
  }
  return 'profile-default-bold';
}

/**
 * Gets all custom profiles stored in localStorage.
 */
export function getCustomControlProfiles(): ControlProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_PROFILES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to load custom profiles from localStorage:', e);
  }
  return [];
}

/**
 * Gets all available profiles (built-in + custom).
 */
export function getAllControlProfiles(): ControlProfile[] {
  const custom = getCustomControlProfiles();
  return [...BUILT_IN_PROFILES, ...custom];
}

/**
 * Saves current active keybindings to localStorage.
 * If activeProfileId points to a custom profile, also updates that custom profile's bindings.
 */
export function saveActiveKeyBindings(bindings: KeyBindings, activeProfileId?: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_BINDINGS, JSON.stringify(bindings));
    if (activeProfileId) {
      localStorage.setItem(STORAGE_KEY_ACTIVE_PROFILE_ID, activeProfileId);

      const customProfiles = getCustomControlProfiles();
      const existingIdx = customProfiles.findIndex(p => p.id === activeProfileId);
      if (existingIdx !== -1) {
        customProfiles[existingIdx].bindings = bindings;
        customProfiles[existingIdx].updatedAt = Date.now();
        localStorage.setItem(STORAGE_KEY_CUSTOM_PROFILES, JSON.stringify(customProfiles));
      }
    }
  } catch (e) {
    console.error('Error saving keybindings to localStorage:', e);
  }
}

/**
 * Creates and saves a new custom control profile to localStorage.
 */
export function createCustomControlProfile(name: string, bindings: KeyBindings): ControlProfile {
  const newProfile: ControlProfile = {
    id: `custom-profile-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: name.trim() || `Custom Profile ${new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })}`,
    isBuiltIn: false,
    bindings: { ...bindings },
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  try {
    const custom = getCustomControlProfiles();
    custom.push(newProfile);
    localStorage.setItem(STORAGE_KEY_CUSTOM_PROFILES, JSON.stringify(custom));
    localStorage.setItem(STORAGE_KEY_ACTIVE_PROFILE_ID, newProfile.id);
    localStorage.setItem(STORAGE_KEY_ACTIVE_BINDINGS, JSON.stringify(newProfile.bindings));
  } catch (e) {
    console.error('Error creating custom control profile:', e);
  }

  return newProfile;
}

/**
 * Deletes a custom control profile by ID from localStorage.
 */
export function deleteCustomControlProfile(profileId: string): void {
  try {
    const custom = getCustomControlProfiles().filter(p => p.id !== profileId);
    localStorage.setItem(STORAGE_KEY_CUSTOM_PROFILES, JSON.stringify(custom));

    const currentActiveId = loadActiveProfileId();
    if (currentActiveId === profileId) {
      localStorage.setItem(STORAGE_KEY_ACTIVE_PROFILE_ID, 'profile-default-bold');
      localStorage.setItem(STORAGE_KEY_ACTIVE_BINDINGS, JSON.stringify(DEFAULT_BOLD_BINDINGS));
    }
  } catch (e) {
    console.error('Error deleting custom control profile:', e);
  }
}

/**
 * Export profiles array to JSON downloadable string.
 */
export function exportControlProfilesJson(): string {
  const all = getAllControlProfiles();
  return JSON.stringify(all, null, 2);
}

/**
 * Import profiles from JSON string into custom profiles storage.
 */
export function importControlProfilesJson(jsonStr: string): number {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) return 0;

    const existing = getCustomControlProfiles();
    let importedCount = 0;

    for (const item of parsed) {
      if (item && item.bindings && item.bindings.up) {
        const id = item.id && !item.id.startsWith('profile-') ? item.id : `imported-profile-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const name = item.name || 'Imported Profile';
        
        // Don't duplicate if already exists
        if (!existing.some(p => p.id === id)) {
          existing.push({
            id,
            name,
            isBuiltIn: false,
            description: item.description || 'Imported user control profile',
            bindings: { ...DEFAULT_BOLD_BINDINGS, ...item.bindings },
            createdAt: item.createdAt || Date.now(),
            updatedAt: Date.now()
          });
          importedCount++;
        }
      }
    }

    if (importedCount > 0) {
      localStorage.setItem(STORAGE_KEY_CUSTOM_PROFILES, JSON.stringify(existing));
    }
    return importedCount;
  } catch (e) {
    console.error('Error importing control profiles:', e);
    return 0;
  }
}
