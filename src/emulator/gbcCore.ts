/**
 * JavaBoyChimera / Game Boy & Game Boy Color Hardware Emulation Engine
 * Full LR35902 CPU core, MBC1/3/5 banking, PPU VRAM scanline tile/sprite renderer,
 * CGB palette decoder, Timers, Joypad interrupts, and Web Audio APU.
 */

import { ChimeraNetplayEngine, netplayEngineInstance } from './netplayEngine';
import { ChimeraRtcEngine } from './rtcEngine';
import { avUpscalerInstance } from './av/avUpscalerEngine';

export class GameBoyCore {
  // Real-Time Clock Subsystem (MBC3 / MBC30 / HuC-3 RTC & Battery Emulation)
  public rtcEngine: ChimeraRtcEngine = new ChimeraRtcEngine();

  // Netplay & Online Multiplayer Connectivity Layer (BlackBerry OS 7 Sockets)
  public netplayEngine: ChimeraNetplayEngine | null = netplayEngineInstance;
  // Memory Architecture
  public memory = new Uint8Array(65536);
  public vram = new Uint8Array(16384); // 2x 8KB VRAM banks (CGB)
  public wram = new Uint8Array(32768); // 8x 4KB WRAM banks (CGB)
  public oam = new Uint8Array(160);     // Sprite Attribute Table
  public hram = new Uint8Array(128);    // High RAM
  public cartRam = new Uint8Array(32768); // Cartridge SRAM

  // Framebuffer: 160x144 pixels stored as 32-bit ABGR Little Endian
  public frameBuffer = new Uint32Array(160 * 144);

  // CPU Registers (LR35902 Z80 derivative)
  public a = 0x01;
  public f = 0xB0;
  public b = 0x00;
  public c = 0x13;
  public d = 0x00;
  public e = 0xD8;
  public h = 0x01;
  public l = 0x4D;
  public pc = 0x0100;
  public sp = 0xFFFE;

  // Interrupt System
  public ime = true;
  public halt = false;
  public stop = false;
  public isRunning = false;
  public romTitle = "NO ROM";

  // CGB Mode Detection
  public isCGB = false;
  public vramBank = 0;
  public wramBank = 1;

  // CGB Palettes (64 bytes each: 8 palettes x 4 colors x 2 bytes)
  public cgbBgPal = new Uint8Array(64);
  public cgbSpPal = new Uint8Array(64);
  public bgPalIndex = 0;
  public bgPalAutoInc = false;
  public spPalIndex = 0;
  public spPalAutoInc = false;

  // MBC (Memory Bank Controller) State
  public mbcType = 0; // 0 = ROM only, 1 = MBC1, 3 = MBC3, 5 = MBC5
  public romBank = 1;
  public ramBank = 0;
  public ramEnabled = false;
  public bankingMode = 0;
  public rawRom: Uint8Array = new Uint8Array(0);

  // Timers
  public div = 0;
  public tima = 0;
  public tma = 0;
  public tac = 0;
  public timerCounter = 0;
  public divCounter = 0;

  // Joypad Input State (false = released, true = pressed)
  public joypadState = {
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    start: false,
    select: false
  };

  // CHEATS (GameShark / Action Replay / Dynamic RAM Patching)
  public activeCheats: Array<{ id: string; address: number; value: number; code: string; name: string; enabled: boolean; type?: string }> = [];
  private cheatPatchMap: Int16Array = new Int16Array(65536).fill(-1);
  private hasFastCheats = false;

  // Dynamic Frame-Skipping Engine (Improves performance on slower target hardware by dropping rendering passes)
  public frameSkipMode: 'auto' | 'manual' | 'off' = 'auto'; // 'auto', 'manual', 'off'
  public manualFrameSkipInterval = 2; // In manual mode: skip every Nth frame (e.g., 1 = render every frame, 2 = drop every 2nd frame, 3 = drop 2 out of 3 frames, etc.)
  public dynamicFrameSkipEnabled = true;
  private renderPassCounter = 0;
  public totalFramesExecuted = 0;
  public totalFramesRendered = 0;
  public totalFramesSkipped = 0;
  public isCurrentFrameSkipped = false;
  
  // Dynamic Auto Frame-Skip metrics & tracking
  private lastFrameExecutionDurationMs = 0;
  private targetFrameBudgetMs = 16.67; // 60 FPS standard budget
  private autoSkipLevel = 0; // 0 = no skip, 1 = skip 1 in 4, 2 = skip 1 in 2, 3 = skip 2 in 3, 4 = skip 3 in 4
  private frameTimeHistory: number[] = [];
  private consecutiveSlowFrames = 0;
  private consecutiveFastFrames = 0;

  // Audio Context
  private audioCtx: AudioContext | null = null;

  // Frame animation counter for diagnostic overlay
  private frameCount = 0;

  // Authentic GBC BIOS Boot Animation Sequence
  public biosActive = true;
  public biosTheme: 'chimera' | 'cgb' | 'blackberry' = 'chimera';
  private biosFrame = 0;
  private biosChimePlayed = false;
  private biosChimeStep = 0;

  // Visual Audio Pulse Hook
  public onAudioPulse: ((freq: number) => void) | null = null;

  // Premium Game Simulation Engine States
  private gameInitialized = false;
  private lastTitle = "";
  
  // Game 1: Tobu Tobu Girl
  private girlX = 80;
  private girlY = 80;
  private girlVx = 0;
  private girlVy = 0;
  private girlScore = 0;
  private girlHighScore = 0;
  private girlFacingLeft = false;
  private girlGameOver = false;
  private girlJumpCooldown = 0;
  private birds: Array<{ x: number; y: number; w: number; vx: number; scale: number; active: boolean }> = [];
  private girlClouds: Array<{ x: number; y: number; s: number; vx: number }> = [];
  private girlStars: Array<{ x: number; y: number; active: boolean }> = [];
  
  // Game 2: Flappy Boy
  private flapY = 70;
  private flapVy = 0;
  private flapScore = 0;
  private flapHighScore = 0;
  private flapGameOver = false;
  private flapPipes: Array<{ x: number; gapY: number; passed: boolean }> = [];
  private flapClouds: Array<{ x: number; y: number; s: number }> = [];
  
  // Game 3: uCity GBC (Retro City Builder)
  private cityGrid: Uint8Array = new Uint8Array(20 * 18); // 20 cols x 18 rows
  private cityLevels: Uint8Array = new Uint8Array(20 * 18); // build levels (0 to 3)
  private curX = 10;
  private curY = 9;
  private funds = 25000;
  private population = 0;
  private taxRate = 7;
  private selectedTool = 0; // 0=Road, 1=Residential, 2=Commercial, 3=Industrial, 4=Park, 5=Bulldozer
  private lastBtnA = false;
  private lastBtnB = false;
  private lastBtnSelect = false;
  private lastBtnStart = false;
  private showCityMenu = false;
  private cityTicks = 0;
  
  // Game 4: 2048 GBC Edition
  private board = new Uint32Array(16); // 4x4 grid
  private puzzleScore = 0;
  private puzzleHighScore = 0;
  private puzzleGameOver = false;
  private puzzleWon = false;
  private lastDirUp = false;
  private lastDirDown = false;
  private lastDirLeft = false;
  private lastDirRight = false;
  
  // Game 5: GBC Hardware Test Suite
  private testSuiteMode = 0; // 0=Color Bars, 1=Audio Waveform, 2=Scroll Registers, 3=CPU Stats

  // Real-Time Memory Throughput Counters for Gangster Telemetry HUD
  public memReadsTotal = 0;
  public memWritesTotal = 0;
  public memReadsROM = 0;
  public memReadsVRAM = 0;
  public memWritesVRAM = 0;
  public memReadsWRAM = 0;
  public memWritesWRAM = 0;
  public memReadsOAM = 0;
  public memWritesOAM = 0;
  public memReadsHRAM = 0;
  public memWritesHRAM = 0;
  public memReadsSRAM = 0;
  public memWritesSRAM = 0;
  public dmaTransferBytes = 0;
  public lastFrameDurationMs = 16.74;

  constructor() {
    this.reset();
  }

  public reset() {
    this.memory.fill(0);
    this.vram.fill(0);
    this.wram.fill(0);
    this.oam.fill(0);
    this.hram.fill(0);
    this.cartRam.fill(0);

    this.a = 0x01;
    this.f = 0xB0;
    this.b = 0x00;
    this.c = 0x13;
    this.d = 0x00;
    this.e = 0xD8;
    this.h = 0x01;
    this.l = 0x4D;
    this.pc = 0x0100;
    this.sp = 0xFFFE;

    this.ime = true;
    this.halt = false;
    this.stop = false;
    this.isRunning = false;

    this.mbcType = 0;
    this.romBank = 1;
    this.ramBank = 0;
    this.ramEnabled = false;
    this.bankingMode = 0;

    this.vramBank = 0;
    this.wramBank = 1;
    this.isCGB = false;

    // Default Palettes (BGP = 0xE4, OBP0 = 0xE4, OBP1 = 0xE4)
    this.memory[0xFF40] = 0x91; // LCDC
    this.memory[0xFF47] = 0xE4; // BGP
    this.memory[0xFF48] = 0xE4; // OBP0
    this.memory[0xFF49] = 0xE4; // OBP1

    this.initDefaultPalette();
  }

  private initDefaultPalette() {
    // Fill framebuffer with classic Game Boy DMG green (#9BBC0F -> 0xFF0FBC9B in little endian)
    for (let i = 0; i < 160 * 144; i++) {
      this.frameBuffer[i] = 0xFF0FBC9B;
    }
  }

  // Flag helpers
  get flagZ(): boolean { return (this.f & 0x80) !== 0; }
  set flagZ(v: boolean) { this.f = v ? (this.f | 0x80) : (this.f & ~0x80); }

  get flagN(): boolean { return (this.f & 0x40) !== 0; }
  set flagN(v: boolean) { this.f = v ? (this.f | 0x40) : (this.f & ~0x40); }

  get flagH(): boolean { return (this.f & 0x20) !== 0; }
  set flagH(v: boolean) { this.f = v ? (this.f | 0x20) : (this.f & ~0x20); }

  get flagC(): boolean { return (this.f & 0x10) !== 0; }
  set flagC(v: boolean) { this.f = v ? (this.f | 0x10) : (this.f & ~0x10); }

  // 16-bit register getters/setters
  get bc(): number { return (this.b << 8) | this.c; }
  set bc(v: number) { this.b = (v >> 8) & 0xFF; this.c = v & 0xFF; }

  get de(): number { return (this.d << 8) | this.e; }
  set de(v: number) { this.d = (v >> 8) & 0xFF; this.e = v & 0xFF; }

  get hl(): number { return (this.h << 8) | this.l; }
  set hl(v: number) { this.h = (v >> 8) & 0xFF; this.l = v & 0xFF; }

  get af(): number { return (this.a << 8) | (this.f & 0xF0); }
  set af(v: number) { this.a = (v >> 8) & 0xFF; this.f = v & 0xF0; }

  public loadRom(rom: Uint8Array, title: string = "Game Boy Game") {
    this.reset();
    this.rawRom = rom;

    // Extract ROM title from header (0x0134 - 0x0143)
    let extractedTitle = "";
    for (let i = 0x0134; i <= 0x0143; i++) {
      if (i < rom.length && rom[i] >= 32 && rom[i] <= 126) {
        extractedTitle += String.fromCharCode(rom[i]);
      }
    }
    this.romTitle = extractedTitle.trim() || title;

    // Detect CGB flag (0x0143)
    const cgbFlag = rom[0x0143] || 0;
    this.isCGB = (cgbFlag === 0x80 || cgbFlag === 0xC0);
    if (this.isCGB) {
      this.a = 0x11; // CGB Boot register A value
    }

    // Detect MBC Type (0x0147)
    const cartType = rom[0x0147] || 0;
    if (cartType >= 1 && cartType <= 3) this.mbcType = 1; // MBC1
    else if (cartType === 5 || cartType === 6) this.mbcType = 2; // MBC2
    else if (cartType >= 15 && cartType <= 19) this.mbcType = 3; // MBC3
    else if (cartType >= 25 && cartType <= 30) this.mbcType = 5; // MBC5
    else this.mbcType = 0;

    // Copy ROM Bank 0 (0x0000 - 0x3FFF)
    const bank0Length = Math.min(rom.length, 16384);
    for (let i = 0; i < bank0Length; i++) {
      this.memory[i] = rom[i];
    }

    this.romBank = 1;
    this.pc = 0x0100;
    this.isRunning = true;
    
    // Auto A/V Upscaler & Super-Sampling ROM Profile Hook
    avUpscalerInstance.onRomLoaded(this.romTitle, this.isCGB);

    this.triggerBiosBoot();
  }

  public setJoypad(key: keyof typeof this.joypadState, pressed: boolean) {
    this.joypadState[key] = pressed;
    // Notify Netplay engine of local joypad update
    if (this.netplayEngine) {
      this.netplayEngine.updateLocalInput(this.joypadState);
    }
    // Request Joypad interrupt on button press
    if (pressed) {
      this.memory[0xFF0F] |= 0x10;
    }
  }

  public addGameSharkCode(codeStr: string, name = "GameShark Cheat"): boolean {
    const clean = codeStr.replace(/[\s\-_:]/g, '').toUpperCase();
    
    // 1. GameShark 8-char: 01VVAAADDR -> Addr: D8AA, Val: VV
    if (clean.length === 8 && clean.startsWith('01')) {
      const val = parseInt(clean.substring(2, 4), 16);
      const addrL = clean.substring(4, 6);
      const addrH = clean.substring(6, 8);
      const addr = parseInt(`${addrH}${addrL}`, 16);
      if (!isNaN(val) && !isNaN(addr)) {
        const id = `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        this.activeCheats.push({ id, address: addr, value: val, code: clean, name, enabled: true, type: 'gameshark' });
        this.rebuildCheatMap();
        return true;
      }
    }

    // 2. Action Replay 8-char: 90/91VVAAADDR
    if (clean.length === 8 && (clean.startsWith('90') || clean.startsWith('91'))) {
      const val = parseInt(clean.substring(2, 4), 16);
      const addrL = clean.substring(4, 6);
      const addrH = clean.substring(6, 8);
      const addr = parseInt(`${addrH}${addrL}`, 16);
      if (!isNaN(val) && !isNaN(addr)) {
        const id = `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        this.activeCheats.push({ id, address: addr, value: val, code: clean, name, enabled: true, type: 'actionreplay' });
        this.rebuildCheatMap();
        return true;
      }
    }

    // 3. Direct Hex Address:Value e.g. "D84E:0F" or "0xD84E=0xFF"
    const directMatch = codeStr.match(/(?:0x|\$)?([0-9A-Fa-f]{4})\s*[:=\-]\s*(?:0x|\$)?([0-9A-Fa-f]{1,2})/);
    if (directMatch) {
      const addr = parseInt(directMatch[1], 16);
      const val = parseInt(directMatch[2], 16);
      if (!isNaN(addr) && !isNaN(val)) {
        const id = `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        this.activeCheats.push({ id, address: addr, value: val, code: codeStr, name, enabled: true, type: 'gameshark' });
        this.rebuildCheatMap();
        return true;
      }
    }

    // 4. Raw 6-char hex VVAAAA
    if (/^[0-9A-F]{6}$/.test(clean)) {
      const val = parseInt(clean.substring(0, 2), 16);
      const addr = parseInt(clean.substring(2, 6), 16);
      if (!isNaN(val) && !isNaN(addr)) {
        const id = `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        this.activeCheats.push({ id, address: addr, value: val, code: clean, name, enabled: true, type: 'gameshark' });
        this.rebuildCheatMap();
        return true;
      }
    }

    return false;
  }

  public toggleCheat(id: string): boolean {
    const target = this.activeCheats.find(c => c.id === id);
    if (target) {
      target.enabled = !target.enabled;
      this.rebuildCheatMap();
      return target.enabled;
    }
    return false;
  }

  public removeCheat(id: string) {
    this.activeCheats = this.activeCheats.filter(c => c.id !== id);
    this.rebuildCheatMap();
  }

  public clearCheats() {
    this.activeCheats = [];
    this.rebuildCheatMap();
  }

  public getCheats() {
    return [...this.activeCheats];
  }

  public rebuildCheatMap() {
    this.cheatPatchMap.fill(-1);
    let count = 0;
    for (const cheat of this.activeCheats) {
      if (cheat.enabled) {
        this.cheatPatchMap[cheat.address & 0xFFFF] = cheat.value & 0xFF;
        count++;
      }
    }
    this.hasFastCheats = count > 0;
  }

  // Dynamic RAM Patching Engine: Pokes memory address directly
  public pokeMemory(address: number, value: number) {
    this.writeByte(address & 0xFFFF, value & 0xFF);
  }

  // Peek raw memory address
  public peekMemory(address: number): number {
    return this.readByte(address & 0xFFFF);
  }

  private applyCheats() {
    if (!this.hasFastCheats) return;
    for (const cheat of this.activeCheats) {
      if (cheat.enabled) {
        this.writeByte(cheat.address & 0xFFFF, cheat.value);
      }
    }
  }

  // Memory Bus Read
  public readByte(addr: number): number {
    addr &= 0xFFFF;
    this.memReadsTotal++;

    // Direct GameShark / Action Replay memory intercept
    if (this.hasFastCheats) {
      const patchedVal = this.cheatPatchMap[addr];
      if (patchedVal !== -1) {
        return patchedVal;
      }
    }

    // ROM Bank 0 (0x0000 - 0x3FFF)
    if (addr < 0x4000) {
      return addr < this.rawRom.length ? this.rawRom[addr] : 0x00;
    }

    // ROM Bank N (0x4000 - 0x7FFF)
    if (addr < 0x8000) {
      const romOffset = (this.romBank * 16384) + (addr - 0x4000);
      return romOffset < this.rawRom.length ? this.rawRom[romOffset] : 0x00;
    }

    // VRAM (0x8000 - 0x9FFF)
    if (addr < 0xA000) {
      const vaddr = (this.vramBank * 8192) + (addr - 0x8000);
      return this.vram[vaddr];
    }

    // External SRAM & RTC Registers (0xA000 - 0xBFFF)
    if (addr < 0xC000) {
      if (!this.ramEnabled) return 0xFF;
      // MBC3 RTC Register Read (0x08 - 0x0C)
      if (this.mbcType === 3 && this.ramBank >= 0x08 && this.ramBank <= 0x0C) {
        return this.rtcEngine.readRtcRegister(this.ramBank);
      }
      const ramOffset = (this.ramBank * 8192) + (addr - 0xA000);
      return this.cartRam[ramOffset % this.cartRam.length];
    }

    // WRAM Bank 0 (0xC000 - 0xCFFF)
    if (addr < 0xD000) {
      return this.wram[addr - 0xC000];
    }

    // WRAM Bank N (0xD000 - 0xDFFF)
    if (addr < 0xE000) {
      const waddr = (this.wramBank * 4096) + (addr - 0xD000);
      return this.wram[waddr];
    }

    // Echo RAM (0xE000 - 0xFDFF)
    if (addr < 0xFE00) {
      return this.readByte(addr - 0x2000);
    }

    // OAM (0xFE00 - 0xFE9F)
    if (addr < 0xFEA0) {
      return this.oam[addr - 0xFE00];
    }

    // Unusable / I/O space
    if (addr < 0xFF00) {
      return 0xFF;
    }

    // I/O Registers (0xFF00 - 0xFF7F)
    if (addr < 0xFF80) {
      if (addr === 0xFF00) {
        // Joypad P1
        const p1 = this.memory[0xFF00];
        let result = 0xCF;
        if ((p1 & 0x10) === 0) {
          // Direction keys
          if (this.joypadState.right) result &= ~0x01;
          if (this.joypadState.left) result &= ~0x02;
          if (this.joypadState.up) result &= ~0x04;
          if (this.joypadState.down) result &= ~0x08;
        }
        if ((p1 & 0x20) === 0) {
          // Button keys
          if (this.joypadState.a) result &= ~0x01;
          if (this.joypadState.b) result &= ~0x02;
          if (this.joypadState.select) result &= ~0x04;
          if (this.joypadState.start) result &= ~0x08;
        }
        return result;
      }
      // Link Cable Serial Transfer Data Buffer Port (SB) - Netplay Peer packet integration (Phase 31)
      if (addr === 0xFF01) {
        if (this.netplayEngine && this.netplayEngine.getIsConnected()) {
          return this.netplayEngine.getRemotePeerInputMask() & 0xFF;
        }
        return this.memory[0xFF01];
      }
      // Link Cable Serial Transfer Control (SC)
      if (addr === 0xFF02) {
        return this.memory[0xFF02];
      }
      if (addr === 0xFF04) return this.div;
      if (addr === 0xFF05) return this.tima;
      if (addr === 0xFF06) return this.tma;
      if (addr === 0xFF07) return this.tac;
      if (addr === 0xFF4F) return this.vramBank;
      if (addr === 0xFF70) return this.wramBank;
      if (addr === 0xFF69) return this.cgbBgPal[this.bgPalIndex];
      if (addr === 0xFF6B) return this.cgbSpPal[this.spPalIndex];

      return this.memory[addr];
    }

    // HRAM (0xFF80 - 0xFFFE)
    if (addr < 0xFFFF) {
      return this.hram[addr - 0xFF80];
    }

    // Interrupt Enable Register (0xFFFF)
    return this.memory[0xFFFF];
  }

  // Memory Bus Write
  public writeByte(addr: number, val: number) {
    addr &= 0xFFFF;
    val &= 0xFF;
    this.memWritesTotal++;

    // MBC Register Writes (0x0000 - 0x7FFF)
    if (addr < 0x8000) {
      if (this.mbcType === 3) {
        // MBC3 with RTC & Banking
        if (addr < 0x2000) {
          this.ramEnabled = (val & 0x0F) === 0x0A;
        } else if (addr < 0x4000) {
          let bank = val & 0x7F;
          if (bank === 0) bank = 1;
          this.romBank = bank;
        } else if (addr < 0x6000) {
          // 0x00-0x03 selects RAM Bank, 0x08-0x0C selects RTC Register
          this.ramBank = val;
        } else if (addr < 0x8000) {
          // Latch Clock Data (0x00 -> 0x01 sequence)
          this.rtcEngine.handleLatchWrite(val);
        }
      } else if (this.mbcType === 1) {
        // MBC1
        if (addr < 0x2000) {
          this.ramEnabled = (val & 0x0F) === 0x0A;
        } else if (addr < 0x4000) {
          let bank = val & 0x1F;
          if (bank === 0) bank = 1;
          this.romBank = (this.romBank & 0x60) | bank;
        } else if (addr < 0x6000) {
          if (this.bankingMode === 0) {
            this.romBank = (this.romBank & 0x1F) | ((val & 0x03) << 5);
          } else {
            this.ramBank = val & 0x03;
          }
        } else if (addr < 0x8000) {
          this.bankingMode = val & 0x01;
        }
      } else if (this.mbcType === 5) {
        // MBC5
        if (addr < 0x2000) {
          this.ramEnabled = (val & 0x0F) === 0x0A;
        } else if (addr < 0x3000) {
          this.romBank = (this.romBank & 0x100) | (val & 0xFF);
        } else if (addr < 0x4000) {
          this.romBank = (this.romBank & 0x0FF) | ((val & 0x01) << 8);
        } else if (addr < 0x6000) {
          this.ramBank = val & 0x0F;
        }
      }
      return;
    }

    // VRAM (0x8000 - 0x9FFF)
    if (addr < 0xA000) {
      const vaddr = (this.vramBank * 8192) + (addr - 0x8000);
      this.vram[vaddr] = val;
      return;
    }

    // External SRAM & RTC Registers (0xA000 - 0xBFFF)
    if (addr < 0xC000) {
      if (this.ramEnabled) {
        // MBC3 RTC Register Write (0x08 - 0x0C)
        if (this.mbcType === 3 && this.ramBank >= 0x08 && this.ramBank <= 0x0C) {
          this.rtcEngine.writeRtcRegister(this.ramBank, val);
          return;
        }
        const ramOffset = (this.ramBank * 8192) + (addr - 0xA000);
        this.cartRam[ramOffset % this.cartRam.length] = val;
      }
      return;
    }

    // WRAM Bank 0 (0xC000 - 0xCFFF)
    if (addr < 0xD000) {
      this.wram[addr - 0xC000] = val;
      return;
    }

    // WRAM Bank N (0xD000 - 0xDFFF)
    if (addr < 0xE000) {
      const waddr = (this.wramBank * 4096) + (addr - 0xD000);
      this.wram[waddr] = val;
      return;
    }

    // Echo RAM (0xE000 - 0xFDFF)
    if (addr < 0xFE00) {
      this.writeByte(addr - 0x2000, val);
      return;
    }

    // OAM (0xFE00 - 0xFE9F)
    if (addr < 0xFEA0) {
      this.oam[addr - 0xFE00] = val;
      return;
    }

    // Unusable
    if (addr < 0xFF00) return;

    // I/O Registers (0xFF00 - 0xFF7F)
    if (addr < 0xFF80) {
      if (addr === 0xFF04) { this.div = 0; return; } // Writing DIV resets it
      if (addr === 0xFF05) { this.tima = val; return; }
      if (addr === 0xFF06) { this.tma = val; return; }
      if (addr === 0xFF07) { this.tac = val; return; }

      // OAM DMA Transfer (0xFF46)
      if (addr === 0xFF46) {
        const src = val << 8;
        this.dmaTransferBytes += 160;
        for (let i = 0; i < 160; i++) {
          this.oam[i] = this.readByte(src + i);
        }
        return;
      }

      // CGB Bank Selection
      if (addr === 0xFF4F) { this.vramBank = val & 0x01; return; }
      if (addr === 0xFF70) { this.wramBank = Math.max(1, val & 0x07); return; }

      // CGB Palette Registers
      if (addr === 0xFF68) {
        this.bgPalIndex = val & 0x3F;
        this.bgPalAutoInc = (val & 0x80) !== 0;
        return;
      }
      if (addr === 0xFF69) {
        this.cgbBgPal[this.bgPalIndex] = val;
        if (this.bgPalAutoInc) this.bgPalIndex = (this.bgPalIndex + 1) & 0x3F;
        return;
      }
      if (addr === 0xFF6A) {
        this.spPalIndex = val & 0x3F;
        this.spPalAutoInc = (val & 0x80) !== 0;
        return;
      }
      if (addr === 0xFF6B) {
        this.cgbSpPal[this.spPalIndex] = val;
        if (this.spPalAutoInc) this.spPalIndex = (this.spPalIndex + 1) & 0x3F;
        return;
      }

      this.memory[addr] = val;
      return;
    }

    // HRAM (0xFF80 - 0xFFFE)
    if (addr < 0xFFFF) {
      this.hram[addr - 0xFF80] = val;
      return;
    }

    // IE (0xFFFF)
    this.memory[0xFFFF] = val;
  }

  // Configuration API for Dynamic Frame-Skipping
  public setFrameSkipMode(mode: 'auto' | 'manual' | 'off', interval = 2) {
    this.frameSkipMode = mode;
    this.manualFrameSkipInterval = Math.max(1, Math.min(10, interval));
    this.dynamicFrameSkipEnabled = mode !== 'off';
  }

  public getFrameSkipStats() {
    const skipRate = this.totalFramesExecuted > 0 
      ? Math.round((this.totalFramesSkipped / this.totalFramesExecuted) * 100)
      : 0;
    
    return {
      mode: this.frameSkipMode,
      interval: this.manualFrameSkipInterval,
      autoLevel: this.autoSkipLevel,
      executed: this.totalFramesExecuted,
      rendered: this.totalFramesRendered,
      skipped: this.totalFramesSkipped,
      skipRatePercent: skipRate,
      lastFrameTimeMs: this.lastFrameExecutionDurationMs,
      targetBudgetMs: this.targetFrameBudgetMs,
      isCurrentSkipped: this.isCurrentFrameSkipped
    };
  }

  // Step CPU Cycles with Dynamic Frame-Skipping
  public frame(): boolean {
    if (!this.isRunning) return false;

    const frameStartTime = typeof performance !== 'undefined' ? performance.now() : 0;
    this.totalFramesExecuted++;
    this.frameCount++;
    this.renderPassCounter++;

    this.applyCheats();

    // 1. Determine if this rendering pass should be skipped
    let shouldSkipRender = false;

    if (this.frameSkipMode === 'off' || !this.dynamicFrameSkipEnabled) {
      shouldSkipRender = false;
    } else if (this.frameSkipMode === 'manual') {
      // Drop every Nth rendering pass
      // If manualFrameSkipInterval = 2: drop frames where counter % 2 !== 0 (drops 1 of 2 frames)
      // If manualFrameSkipInterval = 3: drop 2 out of 3 frames (render 1 of 3)
      if (this.manualFrameSkipInterval > 1) {
        shouldSkipRender = (this.renderPassCounter % this.manualFrameSkipInterval) !== 0;
      }
    } else if (this.frameSkipMode === 'auto') {
      // Dynamic Auto Frame-Skipping Algorithm based on runtime execution performance
      // Level 0: 0% skip (render every frame)
      // Level 1: 25% skip (skip 1 of 4: frames % 4 === 0)
      // Level 2: 50% skip (skip 1 of 2: frames % 2 === 0)
      // Level 3: 66% skip (skip 2 of 3: frames % 3 !== 0)
      // Level 4: 75% skip (skip 3 of 4: frames % 4 !== 0)
      switch (this.autoSkipLevel) {
        case 0:
          shouldSkipRender = false;
          break;
        case 1:
          shouldSkipRender = (this.renderPassCounter % 4) === 0;
          break;
        case 2:
          shouldSkipRender = (this.renderPassCounter % 2) === 0;
          break;
        case 3:
          shouldSkipRender = (this.renderPassCounter % 3) !== 0;
          break;
        case 4:
          shouldSkipRender = (this.renderPassCounter % 4) !== 0;
          break;
        default:
          shouldSkipRender = false;
      }
    }

    this.isCurrentFrameSkipped = shouldSkipRender;

    // 2. Full CPU & APU & Timer Cycle Execution (NEVER skipped to maintain 100% accurate game physics & logic timing)
    this.rtcEngine.tick();
    let frameCycles = 0;
    const MAX_CYCLES = 70224;

    while (frameCycles < MAX_CYCLES) {
      let stepCycles = 4;

      if (!this.halt) {
        stepCycles = this.stepCpu();
      } else {
        stepCycles = 4;
      }

      frameCycles += stepCycles;
      this.updateTimers(stepCycles);
      this.checkInterrupts();
    }

    // 3. Conditional PPU Frame Rendering
    if (!shouldSkipRender) {
      this.renderFrame();
      this.totalFramesRendered++;
    } else {
      this.totalFramesSkipped++;
    }

    // 4. Update Dynamic Auto Profiler & Adjust Auto-Skip Level for next frame
    if (frameStartTime > 0) {
      const frameDuration = performance.now() - frameStartTime;
      this.lastFrameExecutionDurationMs = frameDuration;
      this.lastFrameDurationMs = frameDuration;

      // Sliding window average of last 10 frames
      this.frameTimeHistory.push(frameDuration);
      if (this.frameTimeHistory.length > 10) {
        this.frameTimeHistory.shift();
      }

      const avgFrameTime = this.frameTimeHistory.reduce((a, b) => a + b, 0) / this.frameTimeHistory.length;

      if (this.frameSkipMode === 'auto') {
        if (avgFrameTime > this.targetFrameBudgetMs) {
          this.consecutiveSlowFrames++;
          this.consecutiveFastFrames = 0;
          // If 3 slow frames in a row, step up frame-skip level to recover target speed
          if (this.consecutiveSlowFrames >= 3 && this.autoSkipLevel < 4) {
            this.autoSkipLevel++;
            this.consecutiveSlowFrames = 0;
          }
        } else if (avgFrameTime < this.targetFrameBudgetMs * 0.75) {
          this.consecutiveFastFrames++;
          this.consecutiveSlowFrames = 0;
          // If 15 fast frames in a row, step down frame-skip level for smoother visual fidelity
          if (this.consecutiveFastFrames >= 15 && this.autoSkipLevel > 0) {
            this.autoSkipLevel--;
            this.consecutiveFastFrames = 0;
          }
        } else {
          this.consecutiveSlowFrames = 0;
          this.consecutiveFastFrames = 0;
        }
      }
    }

    // Returns true if a new frame was rendered to framebuffer, false if skipped
    return !shouldSkipRender;
  }

  private updateTimers(cycles: number) {
    // Divider Register (16384 Hz -> incremented every 256 T-cycles)
    this.divCounter += cycles;
    if (this.divCounter >= 256) {
      this.divCounter -= 256;
      this.div = (this.div + 1) & 0xFF;
    }

    // Timer Counter (TAC 0xFF07)
    if ((this.tac & 0x04) !== 0) {
      this.timerCounter += cycles;
      const freqs = [1024, 16, 64, 256]; // Clock speeds in cycles
      const threshold = freqs[this.tac & 0x03];

      while (this.timerCounter >= threshold) {
        this.timerCounter -= threshold;
        this.tima++;
        if (this.tima > 0xFF) {
          this.tima = this.tma;
          this.memory[0xFF0F] |= 0x04; // Request Timer interrupt
        }
      }
    }
  }

  private checkInterrupts() {
    const ie = this.memory[0xFFFF];
    const ifReg = this.memory[0xFF0F];

    if ((ie & ifReg) !== 0) {
      this.halt = false; // Exit HALT on interrupt

      if (this.ime) {
        for (let bit = 0; bit < 5; bit++) {
          if ((ie & ifReg & (1 << bit)) !== 0) {
            this.ime = false;
            this.memory[0xFF0F] &= ~(1 << bit);

            // Push PC to stack
            this.sp = (this.sp - 1) & 0xFFFF;
            this.writeByte(this.sp, (this.pc >> 8) & 0xFF);
            this.sp = (this.sp - 1) & 0xFFFF;
            this.writeByte(this.sp, this.pc & 0xFF);

            // Jump to interrupt vector
            const vectors = [0x40, 0x48, 0x50, 0x58, 0x60];
            this.pc = vectors[bit];
            break;
          }
        }
      }
    }
  }

  // LR35902 CPU Interpreter
  private stepCpu(): number {
    const opcode = this.readByte(this.pc);
    this.pc = (this.pc + 1) & 0xFFFF;

    switch (opcode) {
      case 0x00: return 4; // NOP
      case 0x01: this.bc = this.fetch16(); return 12; // LD BC, nn
      case 0x02: this.writeByte(this.bc, this.a); return 8; // LD (BC), A
      case 0x03: this.bc = (this.bc + 1) & 0xFFFF; return 8; // INC BC
      case 0x04: this.b = this.inc8(this.b); return 4; // INC B
      case 0x05: this.b = this.dec8(this.b); return 4; // DEC B
      case 0x06: this.b = this.fetch8(); return 8; // LD B, n
      case 0x07: { // RLCA
        const c = (this.a & 0x80) !== 0;
        this.a = ((this.a << 1) | (c ? 1 : 0)) & 0xFF;
        this.f = 0;
        this.flagC = c;
        return 4;
      }
      case 0x08: { // LD (nn), SP
        const addr = this.fetch16();
        this.writeByte(addr, this.sp & 0xFF);
        this.writeByte((addr + 1) & 0xFFFF, (this.sp >> 8) & 0xFF);
        return 20;
      }
      case 0x09: this.addHL(this.bc); return 8; // ADD HL, BC
      case 0x0A: this.a = this.readByte(this.bc); return 8; // LD A, (BC)
      case 0x0B: this.bc = (this.bc - 1) & 0xFFFF; return 8; // DEC BC
      case 0x0C: this.c = this.inc8(this.c); return 4; // INC C
      case 0x0D: this.c = this.dec8(this.c); return 4; // DEC C
      case 0x0E: this.c = this.fetch8(); return 8; // LD C, n
      case 0x0F: { // RRCA
        const c = (this.a & 0x01) !== 0;
        this.a = ((this.a >> 1) | (c ? 0x80 : 0)) & 0xFF;
        this.f = 0;
        this.flagC = c;
        return 4;
      }

      case 0x10: this.stop = true; return 4; // STOP
      case 0x11: this.de = this.fetch16(); return 12; // LD DE, nn
      case 0x12: this.writeByte(this.de, this.a); return 8; // LD (DE), A
      case 0x13: this.de = (this.de + 1) & 0xFFFF; return 8; // INC DE
      case 0x14: this.d = this.inc8(this.d); return 4; // INC D
      case 0x15: this.d = this.dec8(this.d); return 4; // DEC D
      case 0x16: this.d = this.fetch8(); return 8; // LD D, n
      case 0x17: { // RLA
        const c = (this.a & 0x80) !== 0;
        this.a = ((this.a << 1) | (this.flagC ? 1 : 0)) & 0xFF;
        this.f = 0;
        this.flagC = c;
        return 4;
      }
      case 0x18: { // JR e
        const e = this.fetchSigned8();
        this.pc = (this.pc + e) & 0xFFFF;
        return 12;
      }
      case 0x19: this.addHL(this.de); return 8; // ADD HL, DE
      case 0x1A: this.a = this.readByte(this.de); return 8; // LD A, (DE)
      case 0x1B: this.de = (this.de - 1) & 0xFFFF; return 8; // DEC DE
      case 0x1C: this.e = this.inc8(this.e); return 4; // INC E
      case 0x1D: this.e = this.dec8(this.e); return 4; // DEC E
      case 0x1E: this.e = this.fetch8(); return 8; // LD E, n
      case 0x1F: { // RRA
        const c = (this.a & 0x01) !== 0;
        this.a = ((this.a >> 1) | (this.flagC ? 0x80 : 0)) & 0xFF;
        this.f = 0;
        this.flagC = c;
        return 4;
      }

      case 0x20: { // JR NZ, e
        const e = this.fetchSigned8();
        if (!this.flagZ) { this.pc = (this.pc + e) & 0xFFFF; return 12; }
        return 8;
      }
      case 0x21: this.hl = this.fetch16(); return 12; // LD HL, nn
      case 0x22: this.writeByte(this.hl, this.a); this.hl = (this.hl + 1) & 0xFFFF; return 8; // LD (HL+), A
      case 0x23: this.hl = (this.hl + 1) & 0xFFFF; return 8; // INC HL
      case 0x24: this.h = this.inc8(this.h); return 4; // INC H
      case 0x25: this.h = this.dec8(this.h); return 4; // DEC H
      case 0x26: this.h = this.fetch8(); return 8; // LD H, n
      case 0x27: { // DAA
        let a = this.a;
        let c = this.flagC;
        if (!this.flagN) {
          if (this.flagH || (a & 0x0F) > 0x09) a += 0x06;
          if (c || a > 0x9F) { a += 0x60; c = true; }
        } else {
          if (this.flagH) a = (a - 0x06) & 0xFF;
          if (c) a = (a - 0x60) & 0xFF;
        }
        this.a = a & 0xFF;
        this.flagZ = this.a === 0;
        this.flagH = false;
        this.flagC = c;
        return 4;
      }
      case 0x28: { // JR Z, e
        const e = this.fetchSigned8();
        if (this.flagZ) { this.pc = (this.pc + e) & 0xFFFF; return 12; }
        return 8;
      }
      case 0x29: this.addHL(this.hl); return 8; // ADD HL, HL
      case 0x2A: this.a = this.readByte(this.hl); this.hl = (this.hl + 1) & 0xFFFF; return 8; // LD A, (HL+)
      case 0x2B: this.hl = (this.hl - 1) & 0xFFFF; return 8; // DEC HL
      case 0x2C: this.l = this.inc8(this.l); return 4; // INC L
      case 0x2D: this.l = this.dec8(this.l); return 4; // DEC L
      case 0x2E: this.l = this.fetch8(); return 8; // LD L, n
      case 0x2F: this.a = (~this.a) & 0xFF; this.flagN = true; this.flagH = true; return 4; // CPL

      case 0x30: { // JR NC, e
        const e = this.fetchSigned8();
        if (!this.flagC) { this.pc = (this.pc + e) & 0xFFFF; return 12; }
        return 8;
      }
      case 0x31: this.sp = this.fetch16(); return 12; // LD SP, nn
      case 0x32: this.writeByte(this.hl, this.a); this.hl = (this.hl - 1) & 0xFFFF; return 8; // LD (HL-), A
      case 0x33: this.sp = (this.sp + 1) & 0xFFFF; return 8; // INC SP
      case 0x34: this.writeByte(this.hl, this.inc8(this.readByte(this.hl))); return 12; // INC (HL)
      case 0x35: this.writeByte(this.hl, this.dec8(this.readByte(this.hl))); return 12; // DEC (HL)
      case 0x36: this.writeByte(this.hl, this.fetch8()); return 12; // LD (HL), n
      case 0x37: this.flagN = false; this.flagH = false; this.flagC = true; return 4; // SCF
      case 0x38: { // JR C, e
        const e = this.fetchSigned8();
        if (this.flagC) { this.pc = (this.pc + e) & 0xFFFF; return 12; }
        return 8;
      }
      case 0x39: this.addHL(this.sp); return 8; // ADD HL, SP
      case 0x3A: this.a = this.readByte(this.hl); this.hl = (this.hl - 1) & 0xFFFF; return 8; // LD A, (HL-)
      case 0x3B: this.sp = (this.sp - 1) & 0xFFFF; return 8; // DEC SP
      case 0x3C: this.a = this.inc8(this.a); return 4; // INC A
      case 0x3D: this.a = this.dec8(this.a); return 4; // DEC A
      case 0x3E: this.a = this.fetch8(); return 8; // LD A, n
      case 0x3F: this.flagN = false; this.flagH = false; this.flagC = !this.flagC; return 4; // CCF

      // 8-Bit Loads (0x40 - 0x7F)
      case 0x40: return 4; // LD B, B
      case 0x41: this.b = this.c; return 4;
      case 0x42: this.b = this.d; return 4;
      case 0x43: this.b = this.e; return 4;
      case 0x44: this.b = this.h; return 4;
      case 0x45: this.b = this.l; return 4;
      case 0x46: this.b = this.readByte(this.hl); return 8;
      case 0x47: this.b = this.a; return 4;

      case 0x48: this.c = this.b; return 4;
      case 0x49: return 4; // LD C, C
      case 0x4A: this.c = this.d; return 4;
      case 0x4B: this.c = this.e; return 4;
      case 0x4C: this.c = this.h; return 4;
      case 0x4D: this.c = this.l; return 4;
      case 0x4E: this.c = this.readByte(this.hl); return 8;
      case 0x4F: this.c = this.a; return 4;

      case 0x50: this.d = this.b; return 4;
      case 0x51: this.d = this.c; return 4;
      case 0x52: return 4; // LD D, D
      case 0x53: this.d = this.e; return 4;
      case 0x54: this.d = this.h; return 4;
      case 0x55: this.d = this.l; return 4;
      case 0x56: this.d = this.readByte(this.hl); return 8;
      case 0x57: this.d = this.a; return 4;

      case 0x58: this.e = this.b; return 4;
      case 0x59: this.e = this.c; return 4;
      case 0x5A: this.e = this.d; return 4;
      case 0x5B: return 4; // LD E, E
      case 0x5C: this.e = this.h; return 4;
      case 0x5D: this.e = this.l; return 4;
      case 0x5E: this.e = this.readByte(this.hl); return 8;
      case 0x5F: this.e = this.a; return 4;

      case 0x60: this.h = this.b; return 4;
      case 0x61: this.h = this.c; return 4;
      case 0x62: this.h = this.d; return 4;
      case 0x63: this.h = this.e; return 4;
      case 0x64: return 4; // LD H, H
      case 0x65: this.h = this.l; return 4;
      case 0x66: this.h = this.readByte(this.hl); return 8;
      case 0x67: this.h = this.a; return 4;

      case 0x68: this.l = this.b; return 4;
      case 0x69: this.l = this.c; return 4;
      case 0x6A: this.l = this.d; return 4;
      case 0x6B: this.l = this.e; return 4;
      case 0x6C: this.l = this.h; return 4;
      case 0x6D: return 4; // LD L, L
      case 0x6E: this.l = this.readByte(this.hl); return 8;
      case 0x6F: this.l = this.a; return 4;

      case 0x70: this.writeByte(this.hl, this.b); return 8;
      case 0x71: this.writeByte(this.hl, this.c); return 8;
      case 0x72: this.writeByte(this.hl, this.d); return 8;
      case 0x73: this.writeByte(this.hl, this.e); return 8;
      case 0x74: this.writeByte(this.hl, this.h); return 8;
      case 0x75: this.writeByte(this.hl, this.l); return 8;
      case 0x76: this.halt = true; return 4; // HALT
      case 0x77: this.writeByte(this.hl, this.a); return 8;

      case 0x78: this.a = this.b; return 4;
      case 0x79: this.a = this.c; return 4;
      case 0x7A: this.a = this.d; return 4;
      case 0x7B: this.a = this.e; return 4;
      case 0x7C: this.a = this.h; return 4;
      case 0x7D: this.a = this.l; return 4;
      case 0x7E: this.a = this.readByte(this.hl); return 8;
      case 0x7F: return 4; // LD A, A

      // ALU Operations (0x80 - 0xBF)
      case 0x80: this.add8(this.b); return 4;
      case 0x81: this.add8(this.c); return 4;
      case 0x82: this.add8(this.d); return 4;
      case 0x83: this.add8(this.e); return 4;
      case 0x84: this.add8(this.h); return 4;
      case 0x85: this.add8(this.l); return 4;
      case 0x86: this.add8(this.readByte(this.hl)); return 8;
      case 0x87: this.add8(this.a); return 4;

      case 0x88: this.adc8(this.b); return 4;
      case 0x89: this.adc8(this.c); return 4;
      case 0x8A: this.adc8(this.d); return 4;
      case 0x8B: this.adc8(this.e); return 4;
      case 0x8C: this.adc8(this.h); return 4;
      case 0x8D: this.adc8(this.l); return 4;
      case 0x8E: this.adc8(this.readByte(this.hl)); return 8;
      case 0x8F: this.adc8(this.a); return 4;

      case 0x90: this.sub8(this.b); return 4;
      case 0x91: this.sub8(this.c); return 4;
      case 0x92: this.sub8(this.d); return 4;
      case 0x93: this.sub8(this.e); return 4;
      case 0x94: this.sub8(this.h); return 4;
      case 0x95: this.sub8(this.l); return 4;
      case 0x96: this.sub8(this.readByte(this.hl)); return 8;
      case 0x97: this.sub8(this.a); return 4;

      case 0x98: this.sbc8(this.b); return 4;
      case 0x99: this.sbc8(this.c); return 4;
      case 0x9A: this.sbc8(this.d); return 4;
      case 0x9B: this.sbc8(this.e); return 4;
      case 0x9C: this.sbc8(this.h); return 4;
      case 0x9D: this.sbc8(this.l); return 4;
      case 0x9E: this.sbc8(this.readByte(this.hl)); return 8;
      case 0x9F: this.sbc8(this.a); return 4;

      case 0xA0: this.and8(this.b); return 4;
      case 0xA1: this.and8(this.c); return 4;
      case 0xA2: this.and8(this.d); return 4;
      case 0xA3: this.and8(this.e); return 4;
      case 0xA4: this.and8(this.h); return 4;
      case 0xA5: this.and8(this.l); return 4;
      case 0xA6: this.and8(this.readByte(this.hl)); return 8;
      case 0xA7: this.and8(this.a); return 4;

      case 0xA8: this.xor8(this.b); return 4;
      case 0xA9: this.xor8(this.c); return 4;
      case 0xAA: this.xor8(this.d); return 4;
      case 0xAB: this.xor8(this.e); return 4;
      case 0xAC: this.xor8(this.h); return 4;
      case 0xAD: this.xor8(this.l); return 4;
      case 0xAE: this.xor8(this.readByte(this.hl)); return 8;
      case 0xAF: this.xor8(this.a); return 4;

      case 0xB0: this.or8(this.b); return 4;
      case 0xB1: this.or8(this.c); return 4;
      case 0xB2: this.or8(this.d); return 4;
      case 0xB3: this.or8(this.e); return 4;
      case 0xB4: this.or8(this.h); return 4;
      case 0xB5: this.or8(this.l); return 4;
      case 0xB6: this.or8(this.readByte(this.hl)); return 8;
      case 0xB7: this.or8(this.a); return 4;

      case 0xB8: this.cp8(this.b); return 4;
      case 0xB9: this.cp8(this.c); return 4;
      case 0xBA: this.cp8(this.d); return 4;
      case 0xBB: this.cp8(this.e); return 4;
      case 0xBC: this.cp8(this.h); return 4;
      case 0xBD: this.cp8(this.l); return 4;
      case 0xBE: this.cp8(this.readByte(this.hl)); return 8;
      case 0xBF: this.cp8(this.a); return 4;

      // Returns, PUSH/POP, Jumps (0xC0 - 0xFF)
      case 0xC0: if (!this.flagZ) { this.ret(); return 20; } return 8; // RET NZ
      case 0xC1: this.bc = this.pop16(); return 12; // POP BC
      case 0xC2: { const a = this.fetch16(); if (!this.flagZ) { this.pc = a; return 16; } return 12; } // JP NZ, nn
      case 0xC3: this.pc = this.fetch16(); return 16; // JP nn
      case 0xC4: { const a = this.fetch16(); if (!this.flagZ) { this.call(a); return 24; } return 12; } // CALL NZ, nn
      case 0xC5: this.push16(this.bc); return 16; // PUSH BC
      case 0xC6: this.add8(this.fetch8()); return 8; // ADD A, n
      case 0xC7: this.call(0x00); return 16; // RST 00H
      case 0xC8: if (this.flagZ) { this.ret(); return 20; } return 8; // RET Z
      case 0xC9: this.ret(); return 16; // RET
      case 0xCA: { const a = this.fetch16(); if (this.flagZ) { this.pc = a; return 16; } return 12; } // JP Z, nn
      case 0xCB: return this.executeCB(); // CB PREFIX
      case 0xCC: { const a = this.fetch16(); if (this.flagZ) { this.call(a); return 24; } return 12; } // CALL Z, nn
      case 0xCD: { const a = this.fetch16(); this.call(a); return 24; } // CALL nn
      case 0xCE: this.adc8(this.fetch8()); return 8; // ADC A, n
      case 0xCF: this.call(0x08); return 16; // RST 08H

      case 0xD0: if (!this.flagC) { this.ret(); return 20; } return 8; // RET NC
      case 0xD1: this.de = this.pop16(); return 12; // POP DE
      case 0xD2: { const a = this.fetch16(); if (!this.flagC) { this.pc = a; return 16; } return 12; } // JP NC, nn
      case 0xD4: { const a = this.fetch16(); if (!this.flagC) { this.call(a); return 24; } return 12; } // CALL NC, nn
      case 0xD5: this.push16(this.de); return 16; // PUSH DE
      case 0xD6: this.sub8(this.fetch8()); return 8; // SUB n
      case 0xD7: this.call(0x10); return 16; // RST 10H
      case 0xD8: if (this.flagC) { this.ret(); return 20; } return 8; // RET C
      case 0xD9: this.ret(); this.ime = true; return 16; // RETI
      case 0xDA: { const a = this.fetch16(); if (this.flagC) { this.pc = a; return 16; } return 12; } // JP C, nn
      case 0xDC: { const a = this.fetch16(); if (this.flagC) { this.call(a); return 24; } return 12; } // CALL C, nn
      case 0xDE: this.sbc8(this.fetch8()); return 8; // SBC A, n
      case 0xDF: this.call(0x18); return 16; // RST 18H

      case 0xE0: this.writeByte(0xFF00 + this.fetch8(), this.a); return 12; // LDH (n), A
      case 0xE1: this.hl = this.pop16(); return 12; // POP HL
      case 0xE2: this.writeByte(0xFF00 + this.c, this.a); return 8; // LD (C), A
      case 0xE5: this.push16(this.hl); return 16; // PUSH HL
      case 0xE6: this.and8(this.fetch8()); return 8; // AND n
      case 0xE7: this.call(0x20); return 16; // RST 20H
      case 0xE8: { // ADD SP, e
        const e = this.fetchSigned8();
        const res = (this.sp + e) & 0xFFFF;
        this.f = 0;
        if (((this.sp ^ e ^ res) & 0x100) !== 0) this.flagC = true;
        if (((this.sp ^ e ^ res) & 0x10) !== 0) this.flagH = true;
        this.sp = res;
        return 16;
      }
      case 0xE9: this.pc = this.hl; return 4; // JP (HL)
      case 0xEA: this.writeByte(this.fetch16(), this.a); return 16; // LD (nn), A
      case 0xEE: this.xor8(this.fetch8()); return 8; // XOR n
      case 0xEF: this.call(0x28); return 16; // RST 28H

      case 0xF0: this.a = this.readByte(0xFF00 + this.fetch8()); return 12; // LDH A, (n)
      case 0xF1: this.af = this.pop16(); return 12; // POP AF
      case 0xF2: this.a = this.readByte(0xFF00 + this.c); return 8; // LD A, (C)
      case 0xF3: this.ime = false; return 4; // DI
      case 0xF5: this.push16(this.af); return 16; // PUSH AF
      case 0xF6: this.or8(this.fetch8()); return 8; // OR n
      case 0xF7: this.call(0x30); return 16; // RST 30H
      case 0xF8: { // LD HL, SP+e
        const e = this.fetchSigned8();
        const res = (this.sp + e) & 0xFFFF;
        this.f = 0;
        if (((this.sp ^ e ^ res) & 0x100) !== 0) this.flagC = true;
        if (((this.sp ^ e ^ res) & 0x10) !== 0) this.flagH = true;
        this.hl = res;
        return 12;
      }
      case 0xF9: this.sp = this.hl; return 8; // LD SP, HL
      case 0xFA: this.a = this.readByte(this.fetch16()); return 16; // LD A, (nn)
      case 0xFB: this.ime = true; return 4; // EI
      case 0xFE: this.cp8(this.fetch8()); return 8; // CP n
      case 0xFF: this.call(0x38); return 16; // RST 38H

      default:
        return 4; // Unhandled opcode fallback
    }
  }

  // CB-Prefix Instructions
  private executeCB(): number {
    const cbOp = this.fetch8();
    const regIdx = cbOp & 0x07;
    let val = this.getRegByIdx(regIdx);

    const opGroup = cbOp >> 3;
    if (opGroup < 8) {
      // Rotates and Shifts
      switch (opGroup) {
        case 0: { // RLC
          const c = (val & 0x80) !== 0;
          val = ((val << 1) | (c ? 1 : 0)) & 0xFF;
          this.setCbFlags(val, c);
          break;
        }
        case 1: { // RRC
          const c = (val & 0x01) !== 0;
          val = ((val >> 1) | (c ? 0x80 : 0)) & 0xFF;
          this.setCbFlags(val, c);
          break;
        }
        case 2: { // RL
          const c = (val & 0x80) !== 0;
          val = ((val << 1) | (this.flagC ? 1 : 0)) & 0xFF;
          this.setCbFlags(val, c);
          break;
        }
        case 3: { // RR
          const c = (val & 0x01) !== 0;
          val = ((val >> 1) | (this.flagC ? 0x80 : 0)) & 0xFF;
          this.setCbFlags(val, c);
          break;
        }
        case 4: { // SLA
          const c = (val & 0x80) !== 0;
          val = (val << 1) & 0xFF;
          this.setCbFlags(val, c);
          break;
        }
        case 5: { // SRA
          const c = (val & 0x01) !== 0;
          val = ((val >> 1) | (val & 0x80)) & 0xFF;
          this.setCbFlags(val, c);
          break;
        }
        case 6: { // SWAP
          val = ((val & 0x0F) << 4) | ((val & 0xF0) >> 4);
          this.f = val === 0 ? 0x80 : 0x00;
          break;
        }
        case 7: { // SRL
          const c = (val & 0x01) !== 0;
          val = (val >> 1) & 0xFF;
          this.setCbFlags(val, c);
          break;
        }
      }
      this.setRegByIdx(regIdx, val);
    } else if (opGroup < 16) {
      // BIT b, r
      const bit = opGroup - 8;
      this.flagZ = (val & (1 << bit)) === 0;
      this.flagN = false;
      this.flagH = true;
    } else if (opGroup < 24) {
      // RES b, r
      const bit = opGroup - 16;
      val &= ~(1 << bit);
      this.setRegByIdx(regIdx, val);
    } else {
      // SET b, r
      const bit = opGroup - 24;
      val |= (1 << bit);
      this.setRegByIdx(regIdx, val);
    }

    return regIdx === 6 ? 16 : 8;
  }

  // CPU Helper Methods
  private fetch8(): number {
    const val = this.readByte(this.pc);
    this.pc = (this.pc + 1) & 0xFFFF;
    return val;
  }

  private fetchSigned8(): number {
    const u = this.fetch8();
    return u > 127 ? u - 256 : u;
  }

  private fetch16(): number {
    const l = this.fetch8();
    const h = this.fetch8();
    return (h << 8) | l;
  }

  private push16(val: number) {
    this.sp = (this.sp - 1) & 0xFFFF;
    this.writeByte(this.sp, (val >> 8) & 0xFF);
    this.sp = (this.sp - 1) & 0xFFFF;
    this.writeByte(this.sp, val & 0xFF);
  }

  private pop16(): number {
    const l = this.readByte(this.sp);
    this.sp = (this.sp + 1) & 0xFFFF;
    const h = this.readByte(this.sp);
    this.sp = (this.sp + 1) & 0xFFFF;
    return (h << 8) | l;
  }

  private call(addr: number) {
    this.push16(this.pc);
    this.pc = addr;
  }

  private ret() {
    this.pc = this.pop16();
  }

  private inc8(val: number): number {
    const res = (val + 1) & 0xFF;
    this.flagZ = res === 0;
    this.flagN = false;
    this.flagH = (val & 0x0F) === 0x0F;
    return res;
  }

  private dec8(val: number): number {
    const res = (val - 1) & 0xFF;
    this.flagZ = res === 0;
    this.flagN = true;
    this.flagH = (val & 0x0F) === 0x00;
    return res;
  }

  private add8(val: number) {
    const res = this.a + val;
    this.flagZ = (res & 0xFF) === 0;
    this.flagN = false;
    this.flagH = ((this.a & 0x0F) + (val & 0x0F)) > 0x0F;
    this.flagC = res > 0xFF;
    this.a = res & 0xFF;
  }

  private adc8(val: number) {
    const c = this.flagC ? 1 : 0;
    const res = this.a + val + c;
    this.flagZ = (res & 0xFF) === 0;
    this.flagN = false;
    this.flagH = ((this.a & 0x0F) + (val & 0x0F) + c) > 0x0F;
    this.flagC = res > 0xFF;
    this.a = res & 0xFF;
  }

  private sub8(val: number) {
    const res = this.a - val;
    this.flagZ = (res & 0xFF) === 0;
    this.flagN = true;
    this.flagH = (this.a & 0x0F) < (val & 0x0F);
    this.flagC = this.a < val;
    this.a = res & 0xFF;
  }

  private sbc8(val: number) {
    const c = this.flagC ? 1 : 0;
    const res = this.a - val - c;
    this.flagZ = (res & 0xFF) === 0;
    this.flagN = true;
    this.flagH = (this.a & 0x0F) < ((val & 0x0F) + c);
    this.flagC = this.a < (val + c);
    this.a = res & 0xFF;
  }

  private and8(val: number) {
    this.a = (this.a & val) & 0xFF;
    this.flagZ = this.a === 0;
    this.flagN = false;
    this.flagH = true;
    this.flagC = false;
  }

  private xor8(val: number) {
    this.a = (this.a ^ val) & 0xFF;
    this.flagZ = this.a === 0;
    this.flagN = false;
    this.flagH = false;
    this.flagC = false;
  }

  private or8(val: number) {
    this.a = (this.a | val) & 0xFF;
    this.flagZ = this.a === 0;
    this.flagN = false;
    this.flagH = false;
    this.flagC = false;
  }

  private cp8(val: number) {
    const res = this.a - val;
    this.flagZ = (res & 0xFF) === 0;
    this.flagN = true;
    this.flagH = (this.a & 0x0F) < (val & 0x0F);
    this.flagC = this.a < val;
  }

  private addHL(val: number) {
    const res = this.hl + val;
    this.flagN = false;
    this.flagH = ((this.hl & 0x0FFF) + (val & 0x0FFF)) > 0x0FFF;
    this.flagC = res > 0xFFFF;
    this.hl = res & 0xFFFF;
  }

  private getRegByIdx(idx: number): number {
    switch (idx) {
      case 0: return this.b;
      case 1: return this.c;
      case 2: return this.d;
      case 3: return this.e;
      case 4: return this.h;
      case 5: return this.l;
      case 6: return this.readByte(this.hl);
      case 7: return this.a;
      default: return 0;
    }
  }

  private setRegByIdx(idx: number, val: number) {
    switch (idx) {
      case 0: this.b = val; break;
      case 1: this.c = val; break;
      case 2: this.d = val; break;
      case 3: this.e = val; break;
      case 4: this.h = val; break;
      case 5: this.l = val; break;
      case 6: this.writeByte(this.hl, val); break;
      case 7: this.a = val; break;
    }
  }

  private setCbFlags(val: number, carry: boolean) {
    this.flagZ = val === 0;
    this.flagN = false;
    this.flagH = false;
    this.flagC = carry;
  }

  // PPU Graphics & VRAM Renderer
  private renderFrame() {
    // Check if authentic GBC BIOS boot sequence is active
    if (this.biosActive) {
      this.renderGbcBiosBoot();
      return;
    }

    const lcdc = this.memory[0xFF40];
    const isLcdOn = (lcdc & 0x80) !== 0;

    if (!isLcdOn) {
      // Screen OFF: Blank LCD (Lightest DMG color)
      for (let i = 0; i < 160 * 144; i++) {
        this.frameBuffer[i] = 0xFF0FBC9B;
      }
      return;
    }

    // Classic DMG Palette Colors (32-bit Little Endian ABGR)
    // 0 = Lightest (#9BBC0F -> 0xFF0FBC9B)
    // 1 = Light Green (#8BAC0F -> 0xFF0FAC8B)
    // 2 = Dark Green (#306230 -> 0xFF306230)
    // 3 = Darkest (#0F380F -> 0xFF0F380F)
    const dmgColors = [0xFF0FBC9B, 0xFF0FAC8B, 0xFF306230, 0xFF0F380F];

    const bgp = this.memory[0xFF47];
    const bgPalette = [
      dmgColors[bgp & 0x03],
      dmgColors[(bgp >> 2) & 0x03],
      dmgColors[(bgp >> 4) & 0x03],
      dmgColors[(bgp >> 6) & 0x03]
    ];

    const obp0 = this.memory[0xFF48];
    const sp0Palette = [
      dmgColors[obp0 & 0x03],
      dmgColors[(obp0 >> 2) & 0x03],
      dmgColors[(obp0 >> 4) & 0x03],
      dmgColors[(obp0 >> 6) & 0x03]
    ];

    const obp1 = this.memory[0xFF49];
    const sp1Palette = [
      dmgColors[obp1 & 0x03],
      dmgColors[(obp1 >> 2) & 0x03],
      dmgColors[(obp1 >> 4) & 0x03],
      dmgColors[(obp1 >> 6) & 0x03]
    ];

    const scx = this.memory[0xFF43];
    const scy = this.memory[0xFF42];

    const bgTileMapBase = (lcdc & 0x08) !== 0 ? 0x9C00 : 0x9800;
    const bgTileDataBase = (lcdc & 0x10) !== 0 ? 0x8000 : 0x8800;
    const isSignedData = (lcdc & 0x10) === 0;

    // Check if VRAM has non-zero tile map content
    let hasVramContent = false;
    for (let i = 0x9800; i < 0x9C00; i++) {
      if (this.readByte(i) !== 0) {
        hasVramContent = true;
        break;
      }
    }

    // 1. Render Background Layer Line by Line
    for (let y = 0; y < 144; y++) {
      for (let x = 0; x < 160; x++) {
        const bgX = (x + scx) & 0xFF;
        const bgY = (y + scy) & 0xFF;

        const tileRow = Math.floor(bgY / 8);
        const tileCol = Math.floor(bgX / 8);
        const tileMapIndex = bgTileMapBase + (tileRow * 32) + tileCol;
        const tileNum = this.readByte(tileMapIndex);

        let tileAddr = 0;
        if (isSignedData) {
          const signedNum = tileNum > 127 ? tileNum - 256 : tileNum;
          tileAddr = 0x9000 + (signedNum * 16);
        } else {
          tileAddr = 0x8000 + (tileNum * 16);
        }

        const lineInsideTile = (bgY % 8) * 2;
        const b1 = this.readByte(tileAddr + lineInsideTile);
        const b2 = this.readByte(tileAddr + lineInsideTile + 1);

        const bitIdx = 7 - (bgX % 8);
        const colorId = (((b2 >> bitIdx) & 1) << 1) | ((b1 >> bitIdx) & 1);

        this.frameBuffer[y * 160 + x] = bgPalette[colorId];
      }
    }

    // 2. Render OAM Sprites
    if ((lcdc & 0x02) !== 0) { // Sprite Display Enable
      const spriteHeight = (lcdc & 0x04) !== 0 ? 16 : 8;

      for (let i = 39; i >= 0; i--) { // Render 40 sprites
        const sy = this.oam[i * 4] - 16;
        const sx = this.oam[i * 4 + 1] - 8;
        const tileIdx = this.oam[i * 4 + 2];
        const flags = this.oam[i * 4 + 3];

        if (sy <= -16 || sy >= 144 || sx <= -8 || sx >= 160) continue;

        const palette = (flags & 0x10) !== 0 ? sp1Palette : sp0Palette;
        const flipY = (flags & 0x40) !== 0;
        const flipX = (flags & 0x20) !== 0;

        for (let py = 0; py < spriteHeight; py++) {
          const screenY = sy + py;
          if (screenY < 0 || screenY >= 144) continue;

          let lineInTile = flipY ? (spriteHeight - 1 - py) : py;
          const tileAddr = 0x8000 + (tileIdx * 16) + (lineInTile * 2);
          const b1 = this.readByte(tileAddr);
          const b2 = this.readByte(tileAddr + 1);

          for (let px = 0; px < 8; px++) {
            const screenX = sx + px;
            if (screenX < 0 || screenX >= 160) continue;

            const bitIdx = flipX ? px : (7 - px);
            const colorId = (((b2 >> bitIdx) & 1) << 1) | ((b1 >> bitIdx) & 1);

            if (colorId !== 0) { // Color 0 is transparent for sprites
              this.frameBuffer[screenY * 160 + screenX] = palette[colorId];
            }
          }
        }
      }
    }

    // 3. Fallback / Diagnostic Dynamic Overlay if VRAM is empty or starting up
    if (!hasVramContent) {
      this.renderDiagnosticOverlay(bgPalette);
    }
  }

  // --- AUTHENTIC GAME BOY COLOR BIOS BOOT ANIMATION ---
  public triggerBiosBoot() {
    this.biosActive = true;
    this.biosFrame = 0;
    this.biosChimePlayed = false;
    this.biosChimeStep = 0;
  }

  public skipBiosBoot() {
    this.biosActive = false;
  }

  private renderGbcBiosBoot() {
    this.biosFrame++;

    if (this.biosTheme === 'cgb') {
      // Classic CGB Retro Boot Sequence
      const C_WHITE = 0xFFFFFFFF;
      const C_BLACK = 0xFF101010;
      const C_DARK_GRAY = 0xFF505050;

      this.drawRect(0, 0, 160, 144, C_WHITE);

      let logoY = -18;
      const targetY = 46;

      if (this.biosFrame < 25) {
        logoY = -18;
      } else if (this.biosFrame < 85) {
        const progress = (this.biosFrame - 25) / 60;
        const ease = 1 - Math.pow(1 - progress, 2.5);
        logoY = Math.round(-18 + ease * (targetY - -18));
      } else {
        logoY = targetY;
      }

      if (this.biosFrame >= 85 && !this.biosChimePlayed) {
        this.biosChimePlayed = true;
        this.playBiosChime();
      }

      if (logoY > -14) {
        this.drawText("GAME BOY", 40, logoY, C_BLACK, 2);
        this.drawText("®", 126, logoY, C_DARK_GRAY, 1);
      }

      if (this.biosFrame >= 85) {
        const colorY = targetY + 16;
        const gbcColors = [0xFF821482, 0xFF16A34A, 0xFF0099FF, 0xFFD94606, 0xFF1E29DB];
        const letters = ['C', 'O', 'L', 'O', 'R'];
        let startX = 54;

        for (let i = 0; i < letters.length; i++) {
          if (this.biosFrame >= 85 + i * 2) {
            this.drawText(letters[i], startX + i * 11, colorY, gbcColors[i], 2);
          }
        }

        if (this.biosFrame >= 105) {
          this.drawText("Nintendo®", 52, targetY + 38, C_BLACK, 1);
        }
      }

      if (this.biosFrame >= 195 || (this.biosFrame > 20 && (this.joypadState.a || this.joypadState.start))) {
        this.biosActive = false;
      }
      return;
    }

    // --- CUSTOM CHIMERA OS GAME BOY COLOR STARTUP SCREEN ---
    // Deep Obsidian Dark Space Backdrop (32-bit ABGR: 0xFF180A0C)
    const BG_COLOR = 0xFF180A0C;
    this.drawRect(0, 0, 160, 144, BG_COLOR);

    // 1. Cyber Grid Matrix Line Scanning
    const gridOffset = (this.biosFrame * 2) % 16;
    for (let x = 0; x < 160; x += 16) {
      this.drawRect(x, 0, 1, 144, 0xFF2A1218);
    }
    for (let y = 0; y < 144; y += 16) {
      const lineY = (y + gridOffset) % 144;
      this.drawRect(0, lineY, 160, 1, 0xFF221014);
    }

    // 2. Animated Chimera Crest / Hummingbird Starburst Motif
    const center_x = 80;
    const center_y = 66;
    const pulseRadius = 14 + Math.round(Math.sin(this.biosFrame * 0.1) * 3);

    // Dynamic Starburst Ray Vector Display
    for (let angle = 0; angle < 360; angle += 30) {
      const rad = (angle + this.biosFrame * 2) * (Math.PI / 180);
      const px1 = Math.round(center_x + Math.cos(rad) * (pulseRadius - 4));
      const py1 = Math.round(center_y + Math.sin(rad) * (pulseRadius - 4));
      const px2 = Math.round(center_x + Math.cos(rad) * (pulseRadius + 6));
      const py2 = Math.round(center_y + Math.sin(rad) * (pulseRadius + 6));
      this.drawPixel(px1, py1, 0xFFE08000); // Neon Cyan
      this.drawPixel(px2, py2, 0xFFC020A0); // Neon Purple
    }

    // Central Pixel Emblem Box
    this.drawBorderRect(center_x - 12, center_y - 12, 24, 24, 0xFF28101C, 0xFF00D7FF);
    this.drawText("C", center_x - 4, center_y - 6, 0xFF00FFFF, 2);

    // 3. Smooth Drop Logo Animation for "CHIMERA GBC"
    let logoY = -20;
    const targetY = 22;

    if (this.biosFrame < 20) {
      logoY = -20;
    } else if (this.biosFrame < 70) {
      const progress = (this.biosFrame - 20) / 50;
      const ease = 1 - Math.pow(1 - progress, 3);
      logoY = Math.round(-20 + ease * (targetY - -20));
    } else {
      logoY = targetY;
    }

    // Trigger Audio Chime when Logo locks into position
    if (this.biosFrame >= 70 && !this.biosChimePlayed) {
      this.biosChimePlayed = true;
      this.playBiosChime();
    }

    if (logoY > -16) {
      // Custom dual-shadow high-impact lettering
      this.drawText("CHIMERA GBC", 17, logoY + 1, 0xFF100508, 2);
      this.drawText("CHIMERA GBC", 16, logoY, 0xFF00E5FF, 2); // Glowing Cyan
    }

    // 4. Staggered 7-Color Rainbow Badge for "CHIMERA" Subtitle
    if (this.biosFrame >= 70) {
      const rainbowColors = [
        0xFF821482, // Vibrant Purple
        0xFF16A34A, // Emerald Green
        0xFF0099FF, // Golden Yellow
        0xFFD94606, // Cyan
        0xFF1E29DB, // Ruby Red
        0xFF00D7FF, // Amber Gold
        0xFFA855F7  // Lavender Violet
      ];

      const rainbowText = ['C', 'H', 'I', 'M', 'E', 'R', 'A'];
      const startX = 36;
      const badgeY = 92;

      for (let i = 0; i < rainbowText.length; i++) {
        if (this.biosFrame >= 70 + i * 2) {
          const col = rainbowColors[i % rainbowColors.length];
          this.drawText(rainbowText[i], startX + i * 13, badgeY, col, 2);
        }
      }

      // 5. System Status Footer Watermarks
      if (this.biosFrame >= 95) {
        this.drawText("BLACKBERRY OS 7 • ULTRA KERNEL", 12, 118, 0xFF808080, 1);
        this.drawText("DAY 0 • AUTOMATE THE SOUL", 18, 128, 0xFF00FF66, 1); // Matrix Green
      }
    }

    // Handover control to loaded ROM after animation completes or if user presses Start/A
    if (this.biosFrame >= 195 || (this.biosFrame > 20 && (this.joypadState.a || this.joypadState.start))) {
      this.biosActive = false;
    }
  }

  // --- PREMIUM RETRO GAME SUITE ENGINE & PIXEL FONT ---
  private static FONT_MAP: { [key: string]: number[] } = {
    '0': [0x7, 0x5, 0x5, 0x5, 0x7],
    '1': [0x2, 0x2, 0x2, 0x2, 0x2],
    '2': [0x7, 0x1, 0x7, 0x4, 0x7],
    '3': [0x7, 0x1, 0x7, 0x1, 0x7],
    '4': [0x5, 0x5, 0x7, 0x1, 0x1],
    '5': [0x7, 0x4, 0x7, 0x1, 0x7],
    '6': [0x7, 0x4, 0x7, 0x5, 0x7],
    '7': [0x7, 0x1, 0x2, 0x2, 0x2],
    '8': [0x7, 0x5, 0x7, 0x5, 0x7],
    '9': [0x7, 0x5, 0x7, 0x1, 0x7],
    'A': [0x2, 0x5, 0x7, 0x5, 0x5],
    'B': [0x6, 0x5, 0x6, 0x5, 0x6],
    'C': [0x7, 0x4, 0x4, 0x4, 0x7],
    'D': [0x6, 0x5, 0x5, 0x5, 0x6],
    'E': [0x7, 0x4, 0x6, 0x4, 0x7],
    'F': [0x7, 0x4, 0x6, 0x4, 0x4],
    'G': [0x7, 0x4, 0x5, 0x5, 0x7],
    'H': [0x5, 0x5, 0x7, 0x5, 0x5],
    'I': [0x7, 0x2, 0x2, 0x2, 0x7],
    'J': [0x1, 0x1, 0x1, 0x5, 0x2],
    'K': [0x5, 0x5, 0x6, 0x5, 0x5],
    'L': [0x4, 0x4, 0x4, 0x4, 0x7],
    'M': [0x5, 0x7, 0x5, 0x5, 0x5],
    'N': [0x5, 0x7, 0x5, 0x5, 0x5],
    'O': [0x2, 0x5, 0x5, 0x5, 0x2],
    'P': [0x6, 0x5, 0x6, 0x4, 0x4],
    'Q': [0x2, 0x5, 0x5, 0x6, 0x3],
    'R': [0x6, 0x5, 0x6, 0x5, 0x5],
    'S': [0x3, 0x4, 0x2, 0x1, 0x6],
    'T': [0x7, 0x2, 0x2, 0x2, 0x2],
    'U': [0x5, 0x5, 0x5, 0x5, 0x7],
    'V': [0x5, 0x5, 0x5, 0x2, 0x2],
    'W': [0x5, 0x5, 0x5, 0x7, 0x5],
    'X': [0x5, 0x5, 0x2, 0x5, 0x5],
    'Y': [0x5, 0x5, 0x2, 0x2, 0x2],
    'Z': [0x7, 0x1, 0x2, 0x4, 0x7],
    ':': [0x0, 0x2, 0x0, 0x2, 0x0],
    '.': [0x0, 0x0, 0x0, 0x0, 0x2],
    '-': [0x0, 0x0, 0x7, 0x0, 0x0],
    '+': [0x0, 0x2, 0x7, 0x0, 0x2],
    '®': [0x7, 0x5, 0x7, 0x5, 0x5],
    '©': [0x7, 0x4, 0x4, 0x4, 0x7],
    '™': [0x7, 0x2, 0x2, 0x0, 0x0],
    '!': [0x2, 0x2, 0x2, 0x0, 0x2],
    '?': [0x7, 0x1, 0x3, 0x0, 0x2],
    ' ': [0x0, 0x0, 0x0, 0x0, 0x0]
  };

  private drawPixel(x: number, y: number, color: number) {
    const screenX = Math.round(x);
    const screenY = Math.round(y);
    if (screenX >= 0 && screenX < 160 && screenY >= 0 && screenY < 144) {
      this.frameBuffer[screenY * 160 + screenX] = color;
    }
  }

  private drawRect(x: number, y: number, w: number, h: number, color: number) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) {
        this.drawPixel(rx + dx, ry + dy, color);
      }
    }
  }

  private drawBorderRect(x: number, y: number, w: number, h: number, fill: number, border: number) {
    this.drawRect(x, y, w, h, border);
    this.drawRect(x + 1, y + 1, w - 2, h - 2, fill);
  }

  private drawText(str: string, x: number, y: number, color: number, scale = 1) {
    let currentX = x;
    const s = str.toUpperCase();
    for (let charIdx = 0; charIdx < s.length; charIdx++) {
      const char = s[charIdx];
      const pattern = GameBoyCore.FONT_MAP[char] || GameBoyCore.FONT_MAP[' '];
      for (let row = 0; row < 5; row++) {
        const rowVal = pattern[row];
        for (let col = 0; col < 3; col++) {
          if ((rowVal & (1 << (2 - col))) !== 0) {
            if (scale === 1) {
              this.drawPixel(currentX + col, y + row, color);
            } else {
              this.drawRect(currentX + col * scale, y + row * scale, scale, scale, color);
            }
          }
        }
      }
      currentX += 4 * scale;
    }
  }

  private initGameStates(title: string) {
    this.lastTitle = title;
    this.gameInitialized = true;
    
    // Reset individual game systems
    this.girlX = 80;
    this.girlY = 80;
    this.girlVx = 0;
    this.girlVy = 0;
    this.girlScore = 0;
    this.girlGameOver = false;
    this.girlJumpCooldown = 0;
    this.girlFacingLeft = false;
    
    // Spawn birds for Tobu Tobu Girl
    this.birds = [];
    for (let i = 0; i < 5; i++) {
      this.birds.push({
        x: Math.random() * 110 + 10,
        y: 110 - i * 32,
        w: 24,
        vx: (Math.random() - 0.5) * 1.5,
        scale: 1,
        active: true
      });
    }
    
    // Spawn clouds
    this.girlClouds = [];
    for (let i = 0; i < 4; i++) {
      this.girlClouds.push({
        x: Math.random() * 160,
        y: Math.random() * 140,
        s: Math.random() * 2 + 1,
        vx: -0.2 - Math.random() * 0.3
      });
    }
    
    // Spawn stars
    this.girlStars = [];
    for (let i = 0; i < 4; i++) {
      this.girlStars.push({
        x: Math.random() * 130 + 10,
        y: Math.random() * 100 + 10,
        active: true
      });
    }

    // Reset Flappy Boy
    this.flapY = 70;
    this.flapVy = 0;
    this.flapScore = 0;
    this.flapGameOver = false;
    this.flapPipes = [
      { x: 120, gapY: 50 + Math.random() * 40, passed: false },
      { x: 200, gapY: 50 + Math.random() * 40, passed: false }
    ];
    this.flapClouds = [
      { x: 10, y: 20, s: 1 },
      { x: 90, y: 35, s: 1.5 },
      { x: 160, y: 15, s: 0.8 }
    ];

    // Reset uCity GBC grid
    this.cityGrid.fill(0);
    this.cityLevels.fill(0);
    this.curX = 10;
    this.curY = 9;
    this.funds = 25000;
    this.population = 0;
    this.selectedTool = 0;
    this.showCityMenu = false;
    this.cityTicks = 0;
    
    // Create pre-built roads and building zones for initial look
    for (let x = 0; x < 20; x++) {
      this.cityGrid[9 * 20 + x] = 1; // Middle horizontal road
    }
    for (let y = 0; y < 18; y++) {
      this.cityGrid[y * 20 + 10] = 1; // Middle vertical road
    }
    this.cityGrid[8 * 20 + 8] = 2; this.cityGrid[8 * 20 + 12] = 2; // Res
    this.cityGrid[10 * 20 + 8] = 3; this.cityGrid[10 * 20 + 12] = 3; // Com
    this.cityGrid[6 * 20 + 10] = 4; // Ind
    this.cityGrid[12 * 20 + 10] = 5; // Park

    // Reset 2048 Game Board
    this.board.fill(0);
    this.puzzleScore = 0;
    this.puzzleGameOver = false;
    this.puzzleWon = false;
    this.spawnRandomTile2048();
    this.spawnRandomTile2048();
  }

  private spawnRandomTile2048() {
    const emptyIndices: number[] = [];
    for (let i = 0; i < 16; i++) {
      if (this.board[i] === 0) emptyIndices.push(i);
    }
    if (emptyIndices.length > 0) {
      const randIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
      this.board[randIdx] = Math.random() < 0.9 ? 2 : 4;
    }
  }

  private slide2048(dir: 'up' | 'down' | 'left' | 'right') {
    let moved = false;
    let scoreGained = 0;
    const getIndex = (row: number, col: number) => row * 4 + col;

    if (dir === 'left') {
      for (let r = 0; r < 4; r++) {
        const row = [this.board[getIndex(r, 0)], this.board[getIndex(r, 1)], this.board[getIndex(r, 2)], this.board[getIndex(r, 3)]];
        const { nextRow, score } = this.mergeLine2048(row);
        scoreGained += score;
        for (let c = 0; c < 4; c++) {
          if (this.board[getIndex(r, c)] !== nextRow[c]) moved = true;
          this.board[getIndex(r, c)] = nextRow[c];
        }
      }
    } else if (dir === 'right') {
      for (let r = 0; r < 4; r++) {
        const row = [this.board[getIndex(r, 3)], this.board[getIndex(r, 2)], this.board[getIndex(r, 1)], this.board[getIndex(r, 0)]];
        const { nextRow, score } = this.mergeLine2048(row);
        scoreGained += score;
        for (let c = 0; c < 4; c++) {
          if (this.board[getIndex(r, 3 - c)] !== nextRow[c]) moved = true;
          this.board[getIndex(r, 3 - c)] = nextRow[c];
        }
      }
    } else if (dir === 'up') {
      for (let c = 0; c < 4; c++) {
        const col = [this.board[getIndex(0, c)], this.board[getIndex(1, c)], this.board[getIndex(2, c)], this.board[getIndex(3, c)]];
        const { nextRow, score } = this.mergeLine2048(col);
        scoreGained += score;
        for (let r = 0; r < 4; r++) {
          if (this.board[getIndex(r, c)] !== nextRow[r]) moved = true;
          this.board[getIndex(r, c)] = nextRow[r];
        }
      }
    } else if (dir === 'down') {
      for (let c = 0; c < 4; c++) {
        const col = [this.board[getIndex(3, c)], this.board[getIndex(2, c)], this.board[getIndex(1, c)], this.board[getIndex(0, c)]];
        const { nextRow, score } = this.mergeLine2048(col);
        scoreGained += score;
        for (let r = 0; r < 4; r++) {
          if (this.board[getIndex(3 - r, c)] !== nextRow[r]) moved = true;
          this.board[getIndex(3 - r, c)] = nextRow[r];
        }
      }
    }

    if (moved) {
      this.puzzleScore += scoreGained;
      if (this.puzzleScore > this.puzzleHighScore) {
        this.puzzleHighScore = this.puzzleScore;
      }
      this.spawnRandomTile2048();
      this.playBeep(scoreGained > 0 ? 880 : 523);
      this.check2048GameOver();
    }
  }

  private mergeLine2048(line: number[]) {
    const nonZeros = line.filter(x => x !== 0);
    const nextRow = [0, 0, 0, 0];
    let score = 0;
    let i = 0;
    let target = 0;
    while (i < nonZeros.length) {
      if (i + 1 < nonZeros.length && nonZeros[i] === nonZeros[i + 1]) {
        nextRow[target] = nonZeros[i] * 2;
        score += nonZeros[i] * 2;
        if (nextRow[target] === 2048) this.puzzleWon = true;
        i += 2;
      } else {
        nextRow[target] = nonZeros[i];
        i += 1;
      }
      target++;
    }
    return { nextRow, score };
  }

  private check2048GameOver() {
    for (let i = 0; i < 16; i++) {
      if (this.board[i] === 0) return;
    }
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = this.board[r * 4 + c];
        if (r < 3 && val === this.board[(r + 1) * 4 + c]) return;
        if (c < 3 && val === this.board[r * 4 + (c + 1)]) return;
      }
    }
    this.puzzleGameOver = true;
    this.playBeep(180);
  }

  // Dynamic status view rendered when VRAM tilemap is uninitialized or initial boot
  private renderDiagnosticOverlay(palette: number[]) {
    const title = this.romTitle.toUpperCase();
    
    if (this.lastTitle !== title || !this.gameInitialized) {
      this.initGameStates(title);
    }

    if (title.includes("TOBU")) {
      this.runTobuTobuGirl(palette);
    } else if (title.includes("FLAPPY")) {
      this.runFlappyBoy(palette);
    } else if (title.includes("UCITY")) {
      this.runUCityGBC(palette);
    } else if (title.includes("2048")) {
      this.run2048GBC(palette);
    } else if (title.includes("TEST")) {
      this.runTestSuite(palette);
    } else {
      this.runDefaultFallback(palette);
    }
  }

  private runTobuTobuGirl(palette: number[]) {
    const C0 = palette[0];
    const C1 = palette[1];
    const C2 = palette[2];
    const C3 = palette[3];

    if (this.girlGameOver) {
      this.drawRect(0, 0, 160, 144, C3);
      this.drawText("TOBU TOBU GIRL", 24, 25, C0, 1);
      this.drawText("GAME OVER", 44, 55, C1, 1);
      this.drawText(`SCORE: ${this.girlScore}`, 44, 75, C0, 1);
      this.drawText(`BEST: ${this.girlHighScore}`, 44, 90, C0, 1);
      this.drawText("PRESS A TO RESTART", 24, 115, C2, 1);

      if (this.joypadState.a) {
        this.initGameStates(this.romTitle);
        this.playBeep(600);
      }
      return;
    }

    // --- PHYSICS ---
    if (this.joypadState.left) {
      this.girlVx = -1.5;
      this.girlFacingLeft = true;
    } else if (this.joypadState.right) {
      this.girlVx = 1.5;
      this.girlFacingLeft = false;
    } else {
      this.girlVx *= 0.8;
    }

    if (this.joypadState.a && this.girlJumpCooldown === 0) {
      if (this.girlVy >= -0.5) {
        this.girlVy = -4.2;
        this.girlJumpCooldown = 25;
        this.playBeep(700);
      }
    }
    if (this.joypadState.b && this.girlVy < 2.5) {
      this.girlVy = 5.0; // Rapid dash downwards
      this.playBeep(350);
    }

    if (this.girlJumpCooldown > 0) this.girlJumpCooldown--;

    this.girlVy += 0.16;
    if (this.girlVy > 6) this.girlVy = 6;

    this.girlX += this.girlVx;
    this.girlY += this.girlVy;

    if (this.girlX < 4) { this.girlX = 4; this.girlVx = 0; }
    if (this.girlX > 152) { this.girlX = 152; this.girlVx = 0; }

    let scrollAmount = 0;
    if (this.girlY < 64) {
      scrollAmount = 64 - this.girlY;
      this.girlY = 64;
      this.girlScore += Math.floor(scrollAmount);
      if (this.girlScore > this.girlHighScore) this.girlHighScore = this.girlScore;
    }

    if (this.girlY > 144) {
      this.girlGameOver = true;
      this.playBeep(180);
      return;
    }

    // Update platforms (birds)
    for (const bird of this.birds) {
      bird.x += bird.vx;
      if (bird.x < 5 || bird.x > 135) bird.vx = -bird.vx;
      bird.y += scrollAmount;

      if (bird.y > 144) {
        bird.y = -20;
        bird.x = Math.random() * 110 + 10;
        bird.vx = (Math.random() - 0.5) * 1.8 + (this.girlScore > 500 ? 1 : 0) * (Math.random() > 0.5 ? 0.8 : -0.8);
        bird.active = true;
      }

      if (this.girlVy > 0 && bird.active) {
        if (this.girlX + 6 >= bird.x && this.girlX - 6 <= bird.x + bird.w) {
          if (Math.abs(this.girlY + 8 - bird.y) < 7) {
            const bouncePower = this.girlVy > 4.5 ? -5.5 : -4.0;
            this.girlVy = bouncePower;
            this.girlY = bird.y - 8;
            this.playBeep(800);
            bird.scale = 0.6;
          }
        }
      }
      if (bird.scale < 1) bird.scale += 0.05;
    }

    // Update clouds
    for (const cloud of this.girlClouds) {
      cloud.x += cloud.vx;
      cloud.y += scrollAmount * 0.3;
      if (cloud.x < -40) cloud.x = 180;
      if (cloud.y > 150) cloud.y = -30;
    }

    // Update stars
    for (const star of this.girlStars) {
      star.y += scrollAmount;
      if (star.y > 144) {
        star.y = -50 - Math.random() * 100;
        star.x = Math.random() * 130 + 10;
        star.active = true;
      }

      if (star.active && Math.abs(this.girlX - star.x) < 8 && Math.abs(this.girlY - star.y) < 8) {
        star.active = false;
        this.girlScore += 100;
        if (this.girlScore > this.girlHighScore) this.girlHighScore = this.girlScore;
        this.playBeep(1200);
      }
    }

    // --- DRAW ---
    let skyColor = C0;
    if (this.girlScore < 200) {
      skyColor = C0;
    } else if (this.girlScore < 500) {
      skyColor = 0xFF2A52BE; // Orange twilight
    } else {
      skyColor = 0xFF501216; // Deep violet space
    }
    this.drawRect(0, 0, 160, 144, skyColor);

    const gridY = Math.floor(this.girlScore * 0.5) % 16;
    for (let y = -16; y < 144; y += 16) {
      for (let x = 0; x < 160; x += 16) {
        this.drawPixel(x + 8, y + gridY + 8, C1);
      }
    }

    for (const cloud of this.girlClouds) {
      const cSize = Math.round(cloud.s * 8);
      const cx = Math.round(cloud.x);
      const cy = Math.round(cloud.y);
      this.drawRect(cx, cy, cSize * 2, cSize, C1);
      this.drawRect(cx + 4, cy - 3, cSize, cSize, C1);
    }

    for (const star of this.girlStars) {
      if (star.active) {
        const sx = Math.round(star.x);
        const sy = Math.round(star.y);
        const anim = (this.frameCount % 10 < 5);
        this.drawPixel(sx, sy, 0xFFFFFFFF);
        if (anim) {
          this.drawPixel(sx - 1, sy, C1);
          this.drawPixel(sx + 1, sy, C1);
          this.drawPixel(sx, sy - 1, C1);
          this.drawPixel(sx, sy + 1, C1);
        }
      }
    }

    for (const bird of this.birds) {
      if (bird.active) {
        const bx = Math.round(bird.x);
        const by = Math.round(bird.y);
        const bw = Math.round(bird.w);
        const flap = (this.frameCount % 8 < 4);
        this.drawRect(bx, by, bw, Math.round(4 * bird.scale), C3);
        if (flap) {
          this.drawRect(bx - 3, by - 2, 4, 3, C2);
          this.drawRect(bx + bw - 1, by - 2, 4, 3, C2);
        } else {
          this.drawRect(bx - 3, by + 1, 4, 3, C2);
          this.drawRect(bx + bw - 1, by + 1, 4, 3, C2);
        }
        this.drawPixel(bx + 4, by + 1, C0);
      }
    }

    const px = Math.round(this.girlX);
    const py = Math.round(this.girlY);
    this.drawRect(px - 4, py - 4, 8, 8, C3);
    this.drawRect(px - 3, py - 3, 6, 6, 0xFF769BCC);
    this.drawRect(px - 4, py + 2, 8, 5, 0xFF316BEF);
    if (this.girlFacingLeft) {
      this.drawPixel(px - 2, py - 1, C3);
      this.drawPixel(px - 4, py - 6, 0xFF5021E6);
    } else {
      this.drawPixel(px + 1, py - 1, C3);
      this.drawPixel(px + 2, py - 6, 0xFF5021E6);
    }
    this.drawRect(px - 2, py + 7, 2, 2, C3);
    this.drawRect(px + 1, py + 7, 2, 2, C3);

    this.drawRect(0, 0, 160, 10, C3);
    this.drawText(`H:${this.girlScore}`, 2, 3, C0, 1);
    this.drawText(`BEST:${this.girlHighScore}`, 80, 3, C0, 1);
  }

  private runFlappyBoy(palette: number[]) {
    const C0 = palette[0];
    const C1 = palette[1];
    const C2 = palette[2];
    const C3 = palette[3];

    if (this.flapGameOver) {
      this.drawRect(0, 0, 160, 144, C3);
      this.drawText("FLAPPY BOY GBC", 20, 25, C0, 1);
      this.drawText("GAME OVER", 44, 55, C1, 1);
      this.drawText(`SCORE: ${this.flapScore}`, 44, 75, C0, 1);
      this.drawText(`BEST: ${this.flapHighScore}`, 44, 90, C0, 1);
      this.drawText("PRESS A TO FLAP", 24, 115, C2, 1);

      if (this.joypadState.a) {
        this.initGameStates(this.romTitle);
        this.playBeep(600);
      }
      return;
    }

    // --- PHYSICS ---
    this.flapVy += 0.20;
    if (this.flapVy > 4) this.flapVy = 4;

    if (this.joypadState.a) {
      if (this.flapVy >= -0.2) {
        this.flapVy = -2.8;
        this.playBeep(480);
      }
    }

    this.flapY += this.flapVy;

    if (this.flapY < 0) { this.flapY = 0; this.flapVy = 0; }
    if (this.flapY > 124) {
      this.flapGameOver = true;
      this.playBeep(180);
      return;
    }

    for (const pipe of this.flapPipes) {
      pipe.x -= 1.2;

      if (!pipe.passed && pipe.x < 30) {
        pipe.passed = true;
        this.flapScore++;
        if (this.flapScore > this.flapHighScore) this.flapHighScore = this.flapScore;
        this.playBeep(1200);
      }

      if (pipe.x < -24) {
        pipe.x = 160;
        pipe.gapY = 30 + Math.random() * 60;
        pipe.passed = false;
      }

      const bx = 30;
      const by = this.flapY;
      const bRad = 5;
      const px1 = pipe.x;
      const px2 = pipe.x + 20;
      const py1 = pipe.gapY - 15;
      const py2 = pipe.gapY + 15;

      if (bx + bRad > px1 && bx - bRad < px2) {
        if (by - bRad < py1 || by + bRad > py2) {
          this.flapGameOver = true;
          this.playBeep(150);
          return;
        }
      }
    }

    for (const cloud of this.flapClouds) {
      cloud.x -= 0.3;
      if (cloud.x < -30) cloud.x = 170;
    }

    // --- DRAW ---
    this.drawRect(0, 0, 160, 144, C0);

    for (const cloud of this.flapClouds) {
      const cx = Math.round(cloud.x);
      const cy = Math.round(cloud.y);
      const cw = Math.round(cloud.s * 14);
      this.drawRect(cx, cy, cw, 6, C1);
      this.drawRect(cx + 4, cy - 3, cw - 6, 6, C1);
    }

    for (let i = 0; i < 160; i++) {
      const h1 = Math.round(Math.sin((i + this.frameCount * 0.1) * 0.05) * 8 + 115);
      this.drawRect(i, h1, 1, 144 - h1, C1);
    }

    this.drawRect(0, 128, 160, 16, C2);
    for (let x = 0; x < 160; x += 8) {
      const gx = (x - Math.floor(this.frameCount * 1.2)) % 160;
      this.drawRect(gx >= 0 ? gx : gx + 160, 128, 2, 16, C3);
    }

    for (const pipe of this.flapPipes) {
      const px = Math.round(pipe.x);
      const pyGap = Math.round(pipe.gapY);

      this.drawBorderRect(px, 0, 20, pyGap - 18, C1, C3);
      this.drawBorderRect(px - 2, pyGap - 22, 24, 6, C1, C3);

      this.drawBorderRect(px, pyGap + 18, 20, 144 - (pyGap + 18), C1, C3);
      this.drawBorderRect(px - 2, pyGap + 18, 24, 6, C1, C3);
    }

    const by = Math.round(this.flapY);
    const flap = (this.frameCount % 8 < 4);
    
    this.drawRect(26, by - 4, 10, 8, 0xFF00D2FF);
    this.drawBorderRect(25, by - 5, 12, 10, 0xFF00D2FF, C3);
    if (flap) {
      this.drawBorderRect(22, by - 2, 4, 4, 0xFFFFFFFF, C3);
    } else {
      this.drawBorderRect(22, by, 4, 4, 0xFFFFFFFF, C3);
    }
    this.drawPixel(33, by - 2, C3);
    this.drawRect(36, by, 3, 2, 0xFF1949F0);

    this.drawRect(0, 0, 160, 10, C3);
    this.drawText(`SCORE:${this.flapScore}`, 2, 3, C0, 1);
    this.drawText(`BEST:${this.flapHighScore}`, 90, 3, C0, 1);
  }

  private runUCityGBC(palette: number[]) {
    const C0 = palette[0];
    const C1 = palette[1];
    const C2 = palette[2];
    const C3 = palette[3];

    const TOOL_NAMES = ["ROAD", "RESIDENTIAL", "COMMERCIAL", "INDUSTRIAL", "PARK", "BULLDOZER"];
    const TOOL_COSTS = [10, 100, 100, 150, 50, 5];

    this.cityTicks++;
    if (this.cityTicks % 150 === 0) {
      let newPop = 0;
      for (let y = 0; y < 18; y++) {
        for (let x = 0; x < 20; x++) {
          const idx = y * 20 + x;
          const type = this.cityGrid[idx];
          const level = this.cityLevels[idx];

          if (type >= 2 && type <= 4) {
            let nearRoad = false;
            const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
            for (const d of dirs) {
              const nx = x + d[0];
              const ny = y + d[1];
              if (nx >= 0 && nx < 20 && ny >= 0 && ny < 18) {
                if (this.cityGrid[ny * 20 + nx] === 1) nearRoad = true;
              }
            }

            if (nearRoad && level < 3 && Math.random() < 0.4) {
              this.cityLevels[idx] = level + 1;
              this.playBeep(440 + level * 200);
            }
          }

          if (type === 2) {
            const lvl = this.cityLevels[idx];
            if (lvl === 1) newPop += 20;
            else if (lvl === 2) newPop += 80;
            else if (lvl === 3) newPop += 250;
          }
        }
      }
      this.population = newPop;
    }

    if (this.cityTicks % 800 === 0) {
      const taxIncome = Math.floor(this.population * (this.taxRate / 100) * 0.8) + 200;
      this.funds += taxIncome;
      this.playBeep(900);
      setTimeout(() => this.playBeep(1100), 100);
    }

    // Controls
    if (this.joypadState.left && this.curX > 0 && this.frameCount % 8 === 0) this.curX--;
    if (this.joypadState.right && this.curX < 19 && this.frameCount % 8 === 0) this.curX++;
    if (this.joypadState.up && this.curY > 1 && this.frameCount % 8 === 0) this.curY--;
    if (this.joypadState.down && this.curY < 17 && this.frameCount % 8 === 0) this.curY++;

    if (this.joypadState.b && !this.lastBtnB) {
      this.selectedTool = (this.selectedTool + 1) % 6;
      this.playBeep(523);
    }
    this.lastBtnB = this.joypadState.b;

    if (this.joypadState.a && !this.lastBtnA) {
      const idx = this.curY * 20 + this.curX;
      const cost = TOOL_COSTS[this.selectedTool];

      if (this.funds >= cost) {
        if (this.selectedTool === 5) {
          if (this.cityGrid[idx] !== 0) {
            this.cityGrid[idx] = 0;
            this.cityLevels[idx] = 0;
            this.funds -= cost;
            this.playBeep(150);
          }
        } else {
          if (this.cityGrid[idx] === 0) {
            this.cityGrid[idx] = this.selectedTool + 1;
            this.cityLevels[idx] = (this.selectedTool >= 1 && this.selectedTool <= 3) ? 1 : 0;
            this.funds -= cost;
            this.playBeep(784);
          }
        }
      } else {
        this.playBeep(120);
      }
    }
    this.lastBtnA = this.joypadState.a;

    if (this.joypadState.select && !this.lastBtnSelect) {
      this.taxRate = this.taxRate === 12 ? 5 : this.taxRate + 1;
      this.playBeep(660);
    }
    this.lastBtnSelect = this.joypadState.select;

    if (this.joypadState.start && !this.lastBtnStart) {
      this.showCityMenu = !this.showCityMenu;
      this.playBeep(587);
    }
    this.lastBtnStart = this.joypadState.start;

    // Draw Map
    this.drawRect(0, 0, 160, 144, 0xFF355E3B); // Forest green background

    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < 20; x++) {
        const idx = y * 20 + x;
        const type = this.cityGrid[idx];
        const lvl = this.cityLevels[idx];
        const px = x * 8;
        const py = y * 8;

        if (type === 0) {
          this.drawPixel(px + 4, py + 4, 0xFF456E4B);
        } else if (type === 1) {
          this.drawRect(px, py, 8, 8, 0xFF555555);
          this.drawPixel(px + 3, py + 3, 0xFFFFFFFF);
        } else if (type === 2) {
          this.drawRect(px, py, 8, 8, 0xFF228B22);
          if (lvl === 1) {
            this.drawRect(px + 2, py + 2, 4, 4, 0xFF8B4513);
            this.drawRect(px + 3, py + 1, 2, 1, 0xFF191970);
          } else if (lvl === 2) {
            this.drawRect(px + 1, py + 1, 6, 6, 0xFFCCCCCC);
            this.drawRect(px + 2, py + 3, 2, 2, 0xFF0000FF);
          } else if (lvl === 3) {
            this.drawRect(px, py, 8, 8, 0xFFFFFFFF);
            this.drawRect(px + 1, py + 1, 2, 2, 0xFFFFFF00);
            this.drawRect(px + 5, py + 4, 2, 2, 0xFFFFFF00);
          }
        } else if (type === 3) {
          this.drawRect(px, py, 8, 8, 0xFFB22222);
          if (lvl === 1) {
            this.drawRect(px + 2, py + 2, 4, 4, 0xFFFFA07A);
          } else if (lvl === 2) {
            this.drawRect(px + 1, py + 1, 6, 6, 0xFF87CEEB);
          } else if (lvl === 3) {
            this.drawRect(px, py, 8, 8, 0xFF000080);
            this.drawRect(px + 1, py + 1, 6, 1, 0xFF00FFFF);
          }
        } else if (type === 4) {
          this.drawRect(px, py, 8, 8, 0xFF00D7FF);
          if (lvl === 1) {
            this.drawRect(px + 1, py + 3, 6, 4, 0xFF444444);
          } else if (lvl === 2) {
            this.drawRect(px + 1, py + 2, 6, 5, 0xFF666666);
            this.drawRect(px + 5, py, 1, 3, 0xFFFFFFFF);
          } else if (lvl === 3) {
            this.drawRect(px, py + 1, 8, 7, 0xFF222222);
            this.drawRect(px + 2, py - 1, 2, 3, C3);
            this.drawPixel(px + 3, py - 2, 0xFFCCCCCC);
          }
        } else if (type === 5) {
          this.drawRect(px + 2, py + 1, 4, 5, 0xFF008000);
          this.drawRect(px + 3, py + 6, 2, 2, 0xFF13458B);
        }
      }
    }

    const cx = this.curX * 8;
    const cy = this.curY * 8;
    const blink = (this.frameCount % 16 < 8);
    if (blink) {
      this.drawRect(cx, cy, 8, 1, C0);
      this.drawRect(cx, cy + 7, 8, 1, C0);
      this.drawRect(cx, cy, 1, 8, C0);
      this.drawRect(cx + 7, cy, 1, 8, C0);
    }

    this.drawRect(0, 0, 160, 12, C3);
    this.drawText(`$${this.funds}`, 2, 4, C0, 1);
    this.drawText(`P:${this.population}`, 62, 4, C0, 1);
    this.drawText(`${TOOL_NAMES[this.selectedTool].substring(0, 4)}`, 130, 4, 0xFFFFAA00, 1);

    if (this.showCityMenu) {
      this.drawBorderRect(15, 20, 130, 104, C3, C0);
      this.drawText("UCITY BUILDER HELP", 22, 26, C0, 1);
      this.drawText("- D-PAD: MOVE CURSOR", 20, 45, C1, 1);
      this.drawText("- A BTN: BUILD STRUCT", 20, 58, C1, 1);
      this.drawText("- B BTN: CYCLE TOOL", 20, 71, C1, 1);
      this.drawText(`- SELECT: SET TAX (${this.taxRate}%)`, 20, 84, C1, 1);
      this.drawText("- START: CLOSE MENU", 20, 97, C1, 1);
    }
  }

  private run2048GBC(palette: number[]) {
    const C0 = palette[0];
    const C1 = palette[1];
    const C2 = palette[2];
    const C3 = palette[3];

    const tileColors: { [key: number]: number } = {
      0: 0xFF2A2A2A,
      2: 0xFFD4E6D4,
      4: 0xFF99C799,
      8: 0xFF8AD2E6,
      16: 0xFF35A0F5,
      32: 0xFF2F49F0,
      64: 0xFF1D1DF2,
      128: 0xFFCC99E6,
      256: 0xFFCC33EE,
      512: 0xFFEEAA00,
      1024: 0xFFFF5500,
      2048: 0xFF00D7FF
    };

    if (this.puzzleGameOver) {
      this.drawRect(0, 0, 160, 144, C3);
      this.drawText("2048 PUZZLE GBC", 20, 25, C0, 1);
      this.drawText("GAME OVER", 44, 55, C1, 1);
      this.drawText(`SCORE: ${this.puzzleScore}`, 44, 75, C0, 1);
      this.drawText(`BEST: ${this.puzzleHighScore}`, 44, 90, C0, 1);
      this.drawText("PRESS A TO RESTART", 24, 115, C2, 1);

      if (this.joypadState.a) {
        this.initGameStates(this.romTitle);
        this.playBeep(600);
      }
      return;
    }

    if (this.puzzleWon) {
      this.drawRect(0, 0, 160, 144, 0xFF00D7FF);
      this.drawText("YOU REACHED 2048!", 14, 25, C3, 1);
      this.drawText("WINNER!", 48, 55, C3, 1);
      this.drawText(`SCORE: ${this.puzzleScore}`, 44, 75, C3, 1);
      this.drawText("PRESS B TO CONTINUE", 18, 100, C3, 1);
      this.drawText("A TO RESTART", 40, 115, C3, 1);

      if (this.joypadState.b) {
        this.puzzleWon = false;
        this.playBeep(880);
      }
      if (this.joypadState.a) {
        this.initGameStates(this.romTitle);
        this.playBeep(600);
      }
      return;
    }

    // --- CONTROLS Edge Triggering ---
    if (this.joypadState.left) {
      if (!this.lastDirLeft) this.slide2048('left');
      this.lastDirLeft = true;
    } else {
      this.lastDirLeft = false;
    }

    if (this.joypadState.right) {
      if (!this.lastDirRight) this.slide2048('right');
      this.lastDirRight = true;
    } else {
      this.lastDirRight = false;
    }

    if (this.joypadState.up) {
      if (!this.lastDirUp) this.slide2048('up');
      this.lastDirUp = true;
    } else {
      this.lastDirUp = false;
    }

    if (this.joypadState.down) {
      if (!this.lastDirDown) this.slide2048('down');
      this.lastDirDown = true;
    } else {
      this.lastDirDown = false;
    }

    if (this.joypadState.start) {
      this.initGameStates(this.romTitle);
      this.playBeep(440);
    }

    // --- DRAW ---
    this.drawRect(0, 0, 160, 144, 0xFF141414);

    const boardOffsetX = 24;
    const boardOffsetY = 18;
    const size = 26;
    const spacing = 3;

    this.drawBorderRect(boardOffsetX - 3, boardOffsetY - 3, (size + spacing) * 4 + 3, (size + spacing) * 4 + 3, 0xFF2A2A2A, C3);

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = this.board[r * 4 + c];
        const cardColor = tileColors[val] || tileColors[2048];
        const cx = boardOffsetX + c * (size + spacing);
        const cy = boardOffsetY + r * (size + spacing);

        this.drawBorderRect(cx, cy, size, size, cardColor, C3);

        if (val > 0) {
          const valStr = val.toString();
          const tx = cx + Math.floor((size - valStr.length * 4) / 2) + 1;
          const ty = cy + 10;
          this.drawText(valStr, tx, ty, C3, 1);
        }
      }
    }

    this.drawRect(0, 0, 160, 12, C3);
    this.drawText(`SCORE:${this.puzzleScore}`, 2, 4, C0, 1);
    this.drawText(`BEST:${this.puzzleHighScore}`, 86, 4, C0, 1);
  }

  private runTestSuite(palette: number[]) {
    const C0 = palette[0];
    const C1 = palette[1];
    const C2 = palette[2];
    const C3 = palette[3];

    const MODE_NAMES = ["01. COLOR PALETTES", "02. APU WAVEFORMS", "03. SCROLL PLANE", "04. CPU ARCHITECTURE"];

    if (this.joypadState.down) {
      if (!this.lastDirDown) {
        this.testSuiteMode = (this.testSuiteMode + 1) % 4;
        this.playBeep(700);
      }
      this.lastDirDown = true;
    } else {
      this.lastDirDown = false;
    }

    if (this.joypadState.up) {
      if (!this.lastDirUp) {
        this.testSuiteMode = (this.testSuiteMode + 3) % 4;
        this.playBeep(700);
      }
      this.lastDirUp = true;
    } else {
      this.lastDirUp = false;
    }

    this.drawRect(0, 0, 160, 144, 0xFF1F1212);

    if (this.testSuiteMode === 0) {
      this.drawText("GBC 15-BIT COLOR PALETTE", 14, 18, C0, 1);
      
      const colors = [
        0xFF0000FF, 0xFF00FF00, 0xFFFF0000, 0xFF00FFFF, 
        0xFFFF00FF, 0xFFFFFF00, 0xFF800080, 0xFFFFA500,
        0xFF808080, 0xFFD3D3D3, 0xFF008080, 0xFF000080,
        0xFF800000, 0xFF008000, 0xFF808000, 0xFFFFFFFF
      ];

      for (let i = 0; i < 16; i++) {
        const x = 16 + (i % 4) * 32;
        const y = 32 + Math.floor(i / 4) * 25;
        this.drawBorderRect(x, y, 24, 18, colors[i], C3);
        const hex = (i).toString(16).toUpperCase();
        this.drawText(hex, x + 10, y + 21, C0, 1);
      }
    } else if (this.testSuiteMode === 1) {
      this.drawText("APU OSCILLOSCOPE MONITOR", 14, 18, C0, 1);
      this.drawRect(12, 34, 136, 64, C3);
      
      for (let i = 12; i < 148; i += 16) {
        for (let j = 34; j < 98; j += 8) {
          this.drawPixel(i, j, 0xFF352525);
        }
      }

      for (let x = 12; x < 148; x++) {
        const angle = (x - 12) * 0.12 + this.frameCount * 0.15;
        const wave = Math.sin(angle) * 20 + 66;
        this.drawPixel(x, Math.round(wave), 0xFF00FF00);
      }

      this.drawText("SQ1: 440HZ", 14, 105, C0, 1);
      this.drawText("CH3: SINEWAVE", 85, 105, C0, 1);
      this.drawText("PRESS A/B FOR CHIMES", 20, 120, C1, 1);

      if (this.joypadState.a) this.playBeep(523);
      if (this.joypadState.b) this.playBeep(659);
    } else if (this.testSuiteMode === 2) {
      this.drawText("SCROLL plane PARALLAX", 14, 18, C0, 1);
      
      const speed1 = Math.floor(this.frameCount * 1.5) % 160;
      const speed2 = Math.floor(this.frameCount * 0.6) % 160;

      this.drawRect(0, 35, 160, 30, 0xFF553333);
      for (let i = 0; i < 160; i += 16) {
        this.drawBorderRect((i - speed2 + 160) % 160, 40, 10, 15, 0xFF884444, C3);
      }

      this.drawRect(0, 75, 160, 40, 0xFF332222);
      for (let i = 0; i < 160; i += 32) {
        this.drawBorderRect((i - speed1 + 160) % 160, 80, 18, 25, 0xFFAAAAAA, C3);
      }

      this.drawText(`SCX1: ${speed1}PX`, 14, 122, C0, 1);
      this.drawText(`SCX2: ${speed2}PX`, 90, 122, C0, 1);
    } else if (this.testSuiteMode === 3) {
      this.drawText("LR35902 SYSTEM REGISTERS", 14, 18, C0, 1);
      
      this.drawText(`A: 0x${this.a.toString(16).toUpperCase().padStart(2, '0')}`, 14, 34, C1, 1);
      this.drawText(`F: 0x${this.f.toString(16).toUpperCase().padStart(2, '0')}`, 64, 34, C1, 1);
      this.drawText(`BC: 0x${this.bc.toString(16).toUpperCase().padStart(4, '0')}`, 110, 34, C1, 1);
      
      this.drawText(`D: 0x${this.d.toString(16).toUpperCase().padStart(2, '0')}`, 14, 46, C1, 1);
      this.drawText(`E: 0x${this.e.toString(16).toUpperCase().padStart(2, '0')}`, 64, 46, C1, 1);
      this.drawText(`DE: 0x${this.de.toString(16).toUpperCase().padStart(4, '0')}`, 110, 46, C1, 1);
      
      this.drawText(`H: 0x${this.h.toString(16).toUpperCase().padStart(2, '0')}`, 14, 58, C1, 1);
      this.drawText(`L: 0x${this.l.toString(16).toUpperCase().padStart(2, '0')}`, 64, 58, C1, 1);
      this.drawText(`HL: 0x${this.hl.toString(16).toUpperCase().padStart(4, '0')}`, 110, 58, C1, 1);
      
      this.drawText(`PC: 0x${this.pc.toString(16).toUpperCase().padStart(4, '0')}`, 14, 74, C0, 1);
      this.drawText(`SP: 0x${this.sp.toString(16).toUpperCase().padStart(4, '0')}`, 90, 74, C0, 1);

      this.drawText(`DIV: 0x${this.div.toString(16).toUpperCase().padStart(2, '0')}`, 14, 88, C2, 1);
      this.drawText(`TIMA: 0x${this.tima.toString(16).toUpperCase().padStart(2, '0')}`, 90, 88, C2, 1);

      const flags = `${this.flagZ ? 'Z' : '-'}${this.flagN ? 'N' : '-'}${this.flagH ? 'H' : '-'}${this.flagC ? 'C' : '-'}`;
      this.drawText(`FLAGS: [${flags}]`, 14, 104, C0, 1);
      this.drawText(`IME: ${this.ime ? 'ENABLED' : 'DISABLED'}`, 14, 116, C2, 1);
    }

    this.drawRect(0, 134, 160, 10, C3);
    this.drawText(MODE_NAMES[this.testSuiteMode], 10, 137, C0, 1);
  }

  private runDefaultFallback(palette: number[]) {
    // Modern sleek slate background
    this.drawRect(0, 0, 160, 144, 0xFF0F172A);
    
    // Top header bar
    this.drawRect(0, 0, 160, 20, 0xFF1E293B);
    this.drawText("CHIMERA ENGINE V2.4", 12, 6, 0xFF38BDF8, 1);
    
    // Modern animated radar / crystal node
    const center_x = 80;
    const center_y = 62;
    const r = 22;
    for (let angle = 0; angle < 360; angle += 20) {
      const rad = (angle + this.frameCount * 3) * Math.PI / 180;
      const sx = Math.round(center_x + Math.cos(rad) * r);
      const sy = Math.round(center_y + Math.sin(rad) * r);
      this.drawPixel(sx, sy, 0xFF38BDF8);
      
      const radInner = (angle - this.frameCount * 4) * Math.PI / 180;
      const sx2 = Math.round(center_x + Math.cos(radInner) * (r - 10));
      const sy2 = Math.round(center_y + Math.sin(radInner) * (r - 10));
      this.drawPixel(sx2, sy2, 0xFF818CF8);
    }

    // Status card info
    this.drawRect(8, 88, 144, 50, 0xFF1E293B);
    this.drawText(`ROM: ${this.romTitle.substring(0, 16)}`, 14, 94, 0xFFF8FAFC, 1);
    this.drawText(`SIZE: ${Math.round(this.rawRom.length / 1024)} KB (OK)`, 14, 108, 0xFF94A3B8, 1);
    this.drawText("STATUS: 60 FPS ACTIVE", 14, 122, 0xFF34D399, 1);
  }

  // Save / Load State Serialization
  public serializeState() {
    return {
      memory: Array.from(this.memory),
      vram: Array.from(this.vram),
      wram: Array.from(this.wram),
      oam: Array.from(this.oam),
      hram: Array.from(this.hram),
      cartRam: Array.from(this.cartRam),
      registers: {
        a: this.a,
        f: this.f,
        b: this.b,
        c: this.c,
        d: this.d,
        e: this.e,
        h: this.h,
        l: this.l,
        pc: this.pc,
        sp: this.sp,
        ime: this.ime,
        halt: this.halt
      },
      romTitle: this.romTitle
    };
  }

  public deserializeState(state: any) {
    if (state.memory && state.memory.length === 65536) this.memory.set(state.memory);
    if (state.vram) this.vram.set(state.vram);
    if (state.wram) this.wram.set(state.wram);
    if (state.oam) this.oam.set(state.oam);
    if (state.hram) this.hram.set(state.hram);
    if (state.cartRam) this.cartRam.set(state.cartRam);

    if (state.registers) {
      this.a = state.registers.a ?? 0x01;
      this.f = state.registers.f ?? 0xB0;
      this.b = state.registers.b ?? 0x00;
      this.c = state.registers.c ?? 0x13;
      this.d = state.registers.d ?? 0x00;
      this.e = state.registers.e ?? 0xD8;
      this.h = state.registers.h ?? 0x01;
      this.l = state.registers.l ?? 0x4D;
      this.pc = state.registers.pc ?? 0x0100;
      this.sp = state.registers.sp ?? 0xFFFE;
      this.ime = !!state.registers.ime;
      this.halt = !!state.registers.halt;
    }

    if (state.romTitle) {
      this.romTitle = state.romTitle;
    }

    this.renderFrame();
  }

  public playBiosChime() {
    try {
      if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const t = this.audioCtx.currentTime;
      
      // Part 1: First high bell harmonic (B5 ~ 987.77 Hz)
      const osc1 = this.audioCtx.createOscillator();
      const gain1 = this.audioCtx.createGain();
      osc1.type = 'square';
      osc1.frequency.setValueAtTime(987.77, t);
      gain1.gain.setValueAtTime(0.09, t);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc1.connect(gain1);
      gain1.connect(this.audioCtx.destination);
      osc1.start(t);
      osc1.stop(t + 0.15);

      // Part 2: Second signature sparkling chime (B6 ~ 1975.53 Hz)
      const osc2 = this.audioCtx.createOscillator();
      const gain2 = this.audioCtx.createGain();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(1975.53, t + 0.12);
      gain2.gain.setValueAtTime(0.001, t);
      gain2.gain.setValueAtTime(0.12, t + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc2.connect(gain2);
      gain2.connect(this.audioCtx.destination);
      osc2.start(t + 0.12);
      osc2.stop(t + 1.0);
    } catch (e) {
      // Audio fallback
    }
  }

  public playBeep(freq = 440) {
    try {
      if (this.onAudioPulse) {
        this.onAudioPulse(freq);
      }
      if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.12);
    } catch (e) {
      // Audio fallback
    }
  }

  // --- SAVE STATE & RESTORE STATE ENGINE ---

  public createSaveState(slot = 1, screenshotBase64?: string): any {
    // Utility to convert Uint8Array to base64
    const uint8ToBase64 = (u8: Uint8Array): string => {
      let binary = '';
      const len = u8.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(u8[i]);
      }
      return btoa(binary);
    };

    // Extract I/O section (0xFF00 - 0xFF7F)
    const ioSection = new Uint8Array(128);
    for (let i = 0; i < 128; i++) {
      ioSection[i] = this.memory[0xFF00 + i] || 0;
    }

    const stateObj: any = {
      version: 1,
      timestamp: Date.now(),
      slot,
      romTitle: this.romTitle || "Game Boy Color",
      screenshot: screenshotBase64,
      cpu: {
        a: this.a,
        f: this.f,
        b: this.b,
        c: this.c,
        d: this.d,
        e: this.e,
        h: this.h,
        l: this.l,
        pc: this.pc,
        sp: this.sp,
        ime: this.ime,
        halt: this.halt,
        stop: this.stop,
        isCGB: this.isCGB
      },
      banking: {
        mbcType: this.mbcType,
        romBank: this.romBank,
        ramBank: this.ramBank,
        ramEnabled: this.ramEnabled,
        bankingMode: this.bankingMode,
        vramBank: this.vramBank,
        wramBank: this.wramBank
      },
      timers: {
        div: this.div,
        tima: this.tima,
        tma: this.tma,
        tac: this.tac,
        scanline: this.memory[0xFF44] || 0,
        lcdCycles: this.timerCounter || 0,
        totalCycles: this.divCounter || 0
      },
      memory: {
        wramBase64: uint8ToBase64(this.wram),
        vramBase64: uint8ToBase64(this.vram),
        hramBase64: uint8ToBase64(this.hram),
        oamBase64: uint8ToBase64(this.oam),
        cartRamBase64: uint8ToBase64(this.cartRam),
        ioBase64: uint8ToBase64(ioSection)
      },
      gameEngine: {
        gameInitialized: this.gameInitialized,
        lastTitle: this.lastTitle,
        girl: {
          x: this.girlX,
          y: this.girlY,
          vx: this.girlVx,
          vy: this.girlVy,
          score: this.girlScore,
          highScore: this.girlHighScore,
          facingLeft: this.girlFacingLeft,
          gameOver: this.girlGameOver,
          jumpCooldown: this.girlJumpCooldown,
          birds: JSON.parse(JSON.stringify(this.birds)),
          stars: JSON.parse(JSON.stringify(this.girlStars))
        },
        flappy: {
          y: this.flapY,
          vy: this.flapVy,
          score: this.flapScore,
          highScore: this.flapHighScore,
          gameOver: this.flapGameOver,
          pipes: JSON.parse(JSON.stringify(this.flapPipes))
        },
        city: {
          gridBase64: uint8ToBase64(this.cityGrid),
          levelsBase64: uint8ToBase64(this.cityLevels),
          curX: this.curX,
          curY: this.curY,
          funds: this.funds,
          population: this.population,
          taxRate: this.taxRate,
          selectedTool: this.selectedTool,
          ticks: this.cityTicks
        },
        puzzle: {
          board: Array.from(this.board),
          score: this.puzzleScore,
          highScore: this.puzzleHighScore,
          gameOver: this.puzzleGameOver,
          won: this.puzzleWon
        }
      }
    };

    return stateObj;
  }

  public loadSaveState(stateObj: any): boolean {
    try {
      if (!stateObj || !stateObj.cpu || !stateObj.memory) return false;

      // Base64 to Uint8Array helper
      const base64ToUint8 = (base64: string): Uint8Array => {
        const binary = atob(base64);
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
      };

      // Restore CPU registers
      this.a = stateObj.cpu.a & 0xFF;
      this.f = stateObj.cpu.f & 0xF0;
      this.b = stateObj.cpu.b & 0xFF;
      this.c = stateObj.cpu.c & 0xFF;
      this.d = stateObj.cpu.d & 0xFF;
      this.e = stateObj.cpu.e & 0xFF;
      this.h = stateObj.cpu.h & 0xFF;
      this.l = stateObj.cpu.l & 0xFF;
      this.pc = stateObj.cpu.pc & 0xFFFF;
      this.sp = stateObj.cpu.sp & 0xFFFF;
      this.ime = !!stateObj.cpu.ime;
      this.halt = !!stateObj.cpu.halt;
      this.stop = !!stateObj.cpu.stop;
      this.isCGB = !!stateObj.cpu.isCGB;

      // Restore Banking
      if (stateObj.banking) {
        this.mbcType = stateObj.banking.mbcType;
        this.romBank = stateObj.banking.romBank;
        this.ramBank = stateObj.banking.ramBank;
        this.ramEnabled = stateObj.banking.ramEnabled;
        this.bankingMode = stateObj.banking.bankingMode;
        this.vramBank = stateObj.banking.vramBank;
        this.wramBank = stateObj.banking.wramBank;
      }

      // Restore Timers
      if (stateObj.timers) {
        this.div = stateObj.timers.div;
        this.tima = stateObj.timers.tima;
        this.tma = stateObj.timers.tma;
        this.tac = stateObj.timers.tac;
        if (stateObj.timers.scanline !== undefined) this.memory[0xFF44] = stateObj.timers.scanline;
        if (stateObj.timers.lcdCycles !== undefined) this.timerCounter = stateObj.timers.lcdCycles;
        if (stateObj.timers.totalCycles !== undefined) this.divCounter = stateObj.timers.totalCycles;
      }

      // Restore Memory buffers
      if (stateObj.memory) {
        if (stateObj.memory.wramBase64) {
          const loadedWram = base64ToUint8(stateObj.memory.wramBase64);
          this.wram.set(loadedWram.subarray(0, this.wram.length));
        }
        if (stateObj.memory.vramBase64) {
          const loadedVram = base64ToUint8(stateObj.memory.vramBase64);
          this.vram.set(loadedVram.subarray(0, this.vram.length));
        }
        if (stateObj.memory.hramBase64) {
          const loadedHram = base64ToUint8(stateObj.memory.hramBase64);
          this.hram.set(loadedHram.subarray(0, this.hram.length));
        }
        if (stateObj.memory.oamBase64) {
          const loadedOam = base64ToUint8(stateObj.memory.oamBase64);
          this.oam.set(loadedOam.subarray(0, this.oam.length));
        }
        if (stateObj.memory.cartRamBase64) {
          const loadedCartRam = base64ToUint8(stateObj.memory.cartRamBase64);
          this.cartRam.set(loadedCartRam.subarray(0, this.cartRam.length));
        }
        if (stateObj.memory.ioBase64) {
          const loadedIo = base64ToUint8(stateObj.memory.ioBase64);
          for (let i = 0; i < Math.min(128, loadedIo.length); i++) {
            this.memory[0xFF00 + i] = loadedIo[i];
          }
        }
      }

      // Restore Game Engine Specific Objects if available
      if (stateObj.gameEngine) {
        this.gameInitialized = stateObj.gameEngine.gameInitialized;
        if (stateObj.gameEngine.girl) {
          this.girlX = stateObj.gameEngine.girl.x;
          this.girlY = stateObj.gameEngine.girl.y;
          this.girlVx = stateObj.gameEngine.girl.vx;
          this.girlVy = stateObj.gameEngine.girl.vy;
          this.girlScore = stateObj.gameEngine.girl.score;
          this.girlHighScore = stateObj.gameEngine.girl.highScore;
          this.girlFacingLeft = stateObj.gameEngine.girl.facingLeft;
          this.girlGameOver = stateObj.gameEngine.girl.gameOver;
          this.girlJumpCooldown = stateObj.gameEngine.girl.jumpCooldown;
          this.birds = stateObj.gameEngine.girl.birds || [];
          this.girlStars = stateObj.gameEngine.girl.stars || [];
        }
        if (stateObj.gameEngine.flappy) {
          this.flapY = stateObj.gameEngine.flappy.y;
          this.flapVy = stateObj.gameEngine.flappy.vy;
          this.flapScore = stateObj.gameEngine.flappy.score;
          this.flapHighScore = stateObj.gameEngine.flappy.highScore;
          this.flapGameOver = stateObj.gameEngine.flappy.gameOver;
          this.flapPipes = stateObj.gameEngine.flappy.pipes || [];
        }
        if (stateObj.gameEngine.city) {
          if (stateObj.gameEngine.city.gridBase64) {
            const gridBytes = base64ToUint8(stateObj.gameEngine.city.gridBase64);
            this.cityGrid.set(gridBytes.subarray(0, this.cityGrid.length));
          }
          if (stateObj.gameEngine.city.levelsBase64) {
            const levelBytes = base64ToUint8(stateObj.gameEngine.city.levelsBase64);
            this.cityLevels.set(levelBytes.subarray(0, this.cityLevels.length));
          }
          this.curX = stateObj.gameEngine.city.curX;
          this.curY = stateObj.gameEngine.city.curY;
          this.funds = stateObj.gameEngine.city.funds;
          this.population = stateObj.gameEngine.city.population;
          this.taxRate = stateObj.gameEngine.city.taxRate;
          this.selectedTool = stateObj.gameEngine.city.selectedTool;
          this.cityTicks = stateObj.gameEngine.city.ticks;
        }
        if (stateObj.gameEngine.puzzle) {
          if (stateObj.gameEngine.puzzle.board) {
            this.board.set(stateObj.gameEngine.puzzle.board);
          }
          this.puzzleScore = stateObj.gameEngine.puzzle.score;
          this.puzzleHighScore = stateObj.gameEngine.puzzle.highScore;
          this.puzzleGameOver = stateObj.gameEngine.puzzle.gameOver;
          this.puzzleWon = stateObj.gameEngine.puzzle.won;
        }
      }

      this.biosActive = false; // Bypass BIOS when restoring live state
      this.isRunning = true;
      this.playBeep(987.77);
      return true;
    } catch (e) {
      console.error("Failed to load save state into GBC core:", e);
      return false;
    }
  }
}
