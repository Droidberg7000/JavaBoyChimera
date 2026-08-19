import { GameBoyCore } from './gbcCore';
import { PersistentStoreSyncService } from '../services/persistentStoreSyncService';

export interface SaveStateSnapshot {
  id: string;
  slot: string; // '1', '2', '3', or 'auto'
  romTitle: string;
  timestamp: number;
  dateFormatted: string;
  memory: number[];
  registers: {
    pc: number;
    sp: number;
    a: number;
    f: number;
    b: number;
    c: number;
    d: number;
    e: number;
    h: number;
    l: number;
    ime: boolean;
  };
  screenshotUrl?: string;
}

const STORAGE_PREFIX = 'chimera_bbos7_savestate_';

export function saveGameStateToSlot(
  slot: string,
  core: GameBoyCore,
  canvas: HTMLCanvasElement | null
): SaveStateSnapshot {
  const snapshot = core.serializeState();
  let screenshotUrl = '';
  if (canvas) {
    try {
      screenshotUrl = canvas.toDataURL('image/png', 0.8);
    } catch (e) {
      console.warn('Could not capture screenshot:', e);
    }
  }

  const now = new Date();
  const saveSnapshot: SaveStateSnapshot = {
    id: `sav_${slot}_${Date.now()}`,
    slot,
    romTitle: core.romTitle || 'Game Boy Game',
    timestamp: now.getTime(),
    dateFormatted: now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }),
    memory: snapshot.memory,
    registers: snapshot.registers,
    screenshotUrl
  };

  try {
    localStorage.setItem(`${STORAGE_PREFIX}${slot}`, JSON.stringify(saveSnapshot));
    // Asynchronously push to Cloud SQL backend & IndexedDB / PersistentStore
    syncSaveStateToCloudSql(saveSnapshot).catch(e => console.warn('Cloud SQL async sync failed:', e));
    PersistentStoreSyncService.syncGameProgress(saveSnapshot).catch(e => console.warn('IndexedDB PersistentStore sync failed:', e));
  } catch (err) {
    console.warn('LocalStorage save failed, snapshot might be large:', err);
  }

  return saveSnapshot;
}

export async function syncSaveStateToCloudSql(snapshot: SaveStateSnapshot): Promise<any> {
  try {
    const res = await fetch('/api/savestates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Cloud SQL Sync endpoint error:', err);
    return null;
  }
}

export async function fetchCloudSqlSaveStates(): Promise<SaveStateSnapshot[]> {
  try {
    const res = await fetch('/api/savestates');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.saveStates || [];
  } catch (err) {
    console.warn('Failed to fetch from Cloud SQL endpoint:', err);
    return [];
  }
}

export async function syncAllLocalSaveStatesToCloudSql(): Promise<any> {
  const allLocal = listAllSaveStates();
  if (allLocal.length === 0) return { count: 0 };
  try {
    const res = await fetch('/api/cloudsql/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ localSnapshots: allLocal })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Cloud SQL bulk sync failed:', err);
    return null;
  }
}

export function getSaveStateFromSlot(slot: string): SaveStateSnapshot | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${slot}`);
    if (!raw) return null;
    return JSON.parse(raw) as SaveStateSnapshot;
  } catch (err) {
    console.error('Failed to load save state:', err);
    return null;
  }
}

export function loadGameStateFromSlot(slot: string, core: GameBoyCore): boolean {
  const snapshot = getSaveStateFromSlot(slot);
  if (!snapshot) return false;
  core.deserializeState(snapshot);
  return true;
}

export function listAllSaveStates(): SaveStateSnapshot[] {
  const results: SaveStateSnapshot[] = [];
  const slots = ['auto', '1', '2', '3'];
  for (const slot of slots) {
    const state = getSaveStateFromSlot(slot);
    if (state) results.push(state);
  }
  return results;
}

export function deleteSaveStateSlot(slot: string) {
  localStorage.removeItem(`${STORAGE_PREFIX}${slot}`);
}

export function exportStateToJson(snapshot: SaveStateSnapshot): string {
  return JSON.stringify(snapshot, null, 2);
}

export function importStateFromJson(jsonStr: string, core: GameBoyCore, targetSlot: string = '1'): SaveStateSnapshot {
  const parsed = JSON.parse(jsonStr) as SaveStateSnapshot;
  if (!parsed.memory || !parsed.registers) {
    throw new Error('Invalid save state file format.');
  }
  parsed.slot = targetSlot;
  localStorage.setItem(`${STORAGE_PREFIX}${targetSlot}`, JSON.stringify(parsed));
  core.deserializeState(parsed);
  return parsed;
}
