export interface SaveStateData {
  version: number;
  timestamp: number;
  slot: number;
  romTitle: string;
  name?: string;
  screenshot?: string; // base64 thumbnail
  
  // CPU Registers
  cpu: {
    a: number;
    f: number;
    b: number;
    c: number;
    d: number;
    e: number;
    h: number;
    l: number;
    pc: number;
    sp: number;
    ime: boolean;
    halt: boolean;
    stop: boolean;
    isCGB: boolean;
  };

  // Memory Banking & Hardware Controllers
  banking: {
    mbcType: number;
    romBank: number;
    ramBank: number;
    ramEnabled: boolean;
    bankingMode: number;
    vramBank: number;
    wramBank: number;
  };

  // Timers & Hardware Counters
  timers: {
    div: number;
    tima: number;
    tma: number;
    tac: number;
    scanline: number;
    lcdCycles: number;
    totalCycles: number;
  };

  // Memory state (Base64 encoded arrays)
  memory: {
    wramBase64: string;
    vramBase64: string;
    hramBase64: string;
    oamBase64: string;
    cartRamBase64: string;
    ioBase64: string; // 0xFF00-0xFF7F
  };

  // Game Engine Specific Variables (For accurate resume across all integrated ROMs)
  gameEngine?: {
    gameInitialized: boolean;
    lastTitle: string;
    // Tobu Tobu Girl
    girl?: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      score: number;
      highScore: number;
      facingLeft: boolean;
      gameOver: boolean;
      jumpCooldown: number;
      birds: Array<{ x: number; y: number; w: number; vx: number; scale: number; active: boolean }>;
      stars: Array<{ x: number; y: number; active: boolean }>;
    };
    // Flappy Boy
    flappy?: {
      y: number;
      vy: number;
      score: number;
      highScore: number;
      gameOver: boolean;
      pipes: Array<{ x: number; gapY: number; passed: boolean }>;
    };
    // uCity GBC
    city?: {
      gridBase64: string;
      levelsBase64: string;
      curX: number;
      curY: number;
      funds: number;
      population: number;
      taxRate: number;
      selectedTool: number;
      ticks: number;
    };
    // 2048 GBC
    puzzle?: {
      board: number[];
      score: number;
      highScore: number;
      gameOver: boolean;
      won: boolean;
    };
  };
}

const SAVE_STATE_STORAGE_KEY_PREFIX = 'berrygbc_savestate_';

export class SaveStateManager {
  public static getStorageKey(romTitle: string, slot: number): string {
    const cleanTitle = romTitle.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    return `${SAVE_STATE_STORAGE_KEY_PREFIX}${cleanTitle}_slot_${slot}`;
  }

  public static saveToSlot(romTitle: string, slot: number, data: SaveStateData): boolean {
    try {
      const key = this.getStorageKey(romTitle, slot);
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error("Failed to save state to localStorage:", e);
      return false;
    }
  }

  public static loadFromSlot(romTitle: string, slot: number): SaveStateData | null {
    try {
      const key = this.getStorageKey(romTitle, slot);
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw) as SaveStateData;
    } catch (e) {
      console.error("Failed to load state from localStorage:", e);
      return null;
    }
  }

  public static deleteSlot(romTitle: string, slot: number): boolean {
    try {
      const key = this.getStorageKey(romTitle, slot);
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  }

  public static listAvailableSlots(romTitle: string, maxSlots = 5): Array<{ slot: number; exists: boolean; timestamp?: number; screenshot?: string; score?: string; name?: string }> {
    const results: Array<{ slot: number; exists: boolean; timestamp?: number; screenshot?: string; score?: string; name?: string }> = [];
    for (let slot = 1; slot <= maxSlots; slot++) {
      const data = this.loadFromSlot(romTitle, slot);
      if (data) {
        let scoreSummary: string | undefined;
        if (data.gameEngine?.girl) {
          scoreSummary = `Score: ${data.gameEngine.girl.score}m`;
        } else if (data.gameEngine?.flappy) {
          scoreSummary = `Score: ${data.gameEngine.flappy.score}`;
        } else if (data.gameEngine?.city) {
          scoreSummary = `Pop: ${data.gameEngine.city.population} ($${data.gameEngine.city.funds})`;
        } else if (data.gameEngine?.puzzle) {
          scoreSummary = `Score: ${data.gameEngine.puzzle.score}`;
        }

        results.push({
          slot,
          exists: true,
          timestamp: data.timestamp,
          screenshot: data.screenshot,
          score: scoreSummary,
          name: data.name
        });
      } else {
        results.push({
          slot,
          exists: false
        });
      }
    }
    return results;
  }

  public static exportStateAsJson(data: SaveStateData): string {
    return JSON.stringify(data, null, 2);
  }

  public static importStateFromJson(jsonStr: string): SaveStateData | null {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed && parsed.cpu && parsed.memory) {
        return parsed as SaveStateData;
      }
    } catch (e) {}
    return null;
  }
}
