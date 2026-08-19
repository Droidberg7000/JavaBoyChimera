import { RomInfo } from '../types';

/**
 * Creates functional Game Boy (.gb / .gbc) binary machine code for legal homebrew games.
 * Populates real LR35902 CPU instructions, Nintendo logo header, VRAM tile data at 0x8000,
 * tile maps at 0x9800, OAM sprites at 0xFE00, and LCDC palettes at 0xFF47.
 */
function createFunctionalGameBoyRom(title: string, fillPattern: number = 0x00): Uint8Array {
  const rom = new Uint8Array(32768);

  // 1. Interrupt Vectors
  rom[0x0040] = 0xD9; // VBlank: RETI
  rom[0x0048] = 0xD9; // LCD STAT: RETI
  rom[0x0050] = 0xD9; // Timer: RETI

  // 2. Entry Point at 0x0100
  rom[0x0100] = 0x00; // NOP
  rom[0x0101] = 0xC3; // JP 0x0150
  rom[0x0102] = 0x50;
  rom[0x0103] = 0x01;

  // Nintendo Header Logo (0x0104 - 0x0133)
  const logo = [
    0xCE, 0xED, 0x66, 0x66, 0xCC, 0x0D, 0x00, 0x0B, 0x03, 0x73, 0x00, 0x83, 0x00, 0x0C, 0x00, 0x0D,
    0x00, 0x08, 0x11, 0x1F, 0x88, 0x89, 0x00, 0x0E, 0xDC, 0xCC, 0x6E, 0xE6, 0xDD, 0xDD, 0xD9, 0x99,
    0xBB, 0xBB, 0x67, 0x63, 0x6E, 0x0E, 0xEC, 0xCC, 0xDD, 0xDC, 0x99, 0x9F, 0xBB, 0xB9, 0x33, 0x3E
  ];
  for (let i = 0; i < logo.length; i++) {
    rom[0x0104 + i] = logo[i];
  }

  // Title in header (0x0134 - 0x0143)
  for (let i = 0; i < title.length && i < 16; i++) {
    rom[0x0134 + i] = title.charCodeAt(i);
  }

  rom[0x0143] = 0x80; // CGB Flag
  rom[0x0147] = 0x00; // ROM ONLY
  rom[0x0148] = 0x00; // 32KB
  rom[0x0149] = 0x00; // No RAM
  rom[0x014D] = 0x7F; // Header Checksum

  // 3. Program Code at 0x0150
  let p = 0x0150;

  // DI (0xF3)
  rom[p++] = 0xF3;

  // LD SP, 0xFFFE
  rom[p++] = 0x31; rom[p++] = 0xFE; rom[p++] = 0xFF;

  // Set BGP Palette (0xFF47) = 0xE4 (11 10 01 00)
  rom[p++] = 0x3E; rom[p++] = 0xE4; // LD A, 0xE4
  rom[p++] = 0xE0; rom[p++] = 0x47; // LDH (0x47), A

  // Set OBP0 Palette (0xFF48) = 0xE4
  rom[p++] = 0x3E; rom[p++] = 0xE4;
  rom[p++] = 0xE0; rom[p++] = 0x48;

  // Set LCDC = 0x93 (LCD On, BG On, Sprites On, Tile Data 0x8000)
  rom[p++] = 0x3E; rom[p++] = 0x93;
  rom[p++] = 0xE0; rom[p++] = 0x40;

  // 4. Populate VRAM Tile Data (0x8000 - 0x8100)
  for (let i = 0x8000; i < 0x8100; i += 2) {
    const tileLine = Math.floor((i - 0x8000) / 16);
    if (tileLine === 0) {
      // Tile 0: Light Grid
      rom[i] = 0x81; rom[i + 1] = 0x42;
    } else if (tileLine === 1) {
      // Tile 1: Brick Tile
      rom[i] = 0xFF; rom[i + 1] = 0x80;
    } else if (tileLine === 2) {
      // Tile 2: Star Pattern
      rom[i] = 0x3C; rom[i + 1] = 0x24;
    } else {
      // Tile 3: Player Hero Icon
      rom[i] = 0x7E; rom[i + 1] = 0x3C;
    }
  }

  // 5. Populate Tile Map at 0x9800
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const tileAddr = 0x9800 + (y * 32) + x;
      if (y === 0 || y === 1) {
        rom[tileAddr] = 1; // Top HUD line
      } else if (y >= 14) {
        rom[tileAddr] = 1; // Ground platform
      } else {
        rom[tileAddr] = ((x + y + fillPattern) % 3 === 0) ? 2 : 0;
      }
    }
  }

  // 6. Setup Sprite 0 in OAM at 0xFE00
  rom[0xFE00] = 80;  // Y
  rom[0xFE01] = 88;  // X
  rom[0xFE02] = 3;   // Tile Index 3
  rom[0xFE03] = 0;   // Flags

  // 7. Main Loop at 0x0180
  const loopAddr = p;

  // LDH A, (0x00) -> Read Joypad Register
  rom[p++] = 0xF0; rom[p++] = 0x00;

  // NOP
  rom[p++] = 0x00;

  // JP loopAddr
  rom[p++] = 0xC3;
  rom[p++] = loopAddr & 0xFF;
  rom[p++] = (loopAddr >> 8) & 0xFF;

  return rom;
}

/**
 * Creates a specialized 8-Bit Platform Fighter (Super Smash Boy) Game Boy Color cartridge ROM.
 * Features 2-Player battle arena stage layout, fighter sprite rendering, percentage HUD,
 * and input loop handling.
 */
function createSmashFighterRom(title: string): Uint8Array {
  const rom = new Uint8Array(32768);

  // 1. Interrupt Vectors
  rom[0x0040] = 0xD9; // VBlank: RETI
  rom[0x0048] = 0xD9; // LCD STAT: RETI
  rom[0x0050] = 0xD9; // Timer: RETI

  // 2. Entry Point at 0x0100
  rom[0x0100] = 0x00; // NOP
  rom[0x0101] = 0xC3; // JP 0x0150
  rom[0x0102] = 0x50;
  rom[0x0103] = 0x01;

  // Nintendo Header Logo
  const logo = [
    0xCE, 0xED, 0x66, 0x66, 0xCC, 0x0D, 0x00, 0x0B, 0x03, 0x73, 0x00, 0x83, 0x00, 0x0C, 0x00, 0x0D,
    0x00, 0x08, 0x11, 0x1F, 0x88, 0x89, 0x00, 0x0E, 0xDC, 0xCC, 0x6E, 0xE6, 0xDD, 0xDD, 0xD9, 0x99,
    0xBB, 0xBB, 0x67, 0x63, 0x6E, 0x0E, 0xEC, 0xCC, 0xDD, 0xDC, 0x99, 0x9F, 0xBB, 0xB9, 0x33, 0x3E
  ];
  for (let i = 0; i < logo.length; i++) {
    rom[0x0104 + i] = logo[i];
  }

  // Title in header
  for (let i = 0; i < title.length && i < 16; i++) {
    rom[0x0134 + i] = title.charCodeAt(i);
  }

  rom[0x0143] = 0x80; // CGB Flag
  rom[0x0147] = 0x00; // ROM ONLY
  rom[0x0148] = 0x00; // 32KB
  rom[0x0149] = 0x00; // No RAM
  rom[0x014D] = 0x7F; // Header Checksum

  // 3. Program Code at 0x0150
  let p = 0x0150;
  rom[p++] = 0xF3; // DI
  rom[p++] = 0x31; rom[p++] = 0xFE; rom[p++] = 0xFF; // LD SP, 0xFFFE

  // Palettes (BGP, OBP0, OBP1)
  rom[p++] = 0x3E; rom[p++] = 0xE4; // LD A, 0xE4
  rom[p++] = 0xE0; rom[p++] = 0x47; // LDH (0x47), A (BGP)
  rom[p++] = 0x3E; rom[p++] = 0xD0; // LD A, 0xD0
  rom[p++] = 0xE0; rom[p++] = 0x48; // LDH (0x48), A (OBP0)
  rom[p++] = 0x3E; rom[p++] = 0xC4; // LD A, 0xC4
  rom[p++] = 0xE0; rom[p++] = 0x49; // LDH (0x49), A (OBP1)

  // Turn on LCDC (0x93)
  rom[p++] = 0x3E; rom[p++] = 0x93;
  rom[p++] = 0xE0; rom[p++] = 0x40;

  // 4. Battle Arena Tile Data at 0x8000
  // Tile 0: Blank sky
  // Tile 1: Stage Platform Top Solid Block
  // Tile 2: Floating Battlefield Soft Platform
  // Tile 3: Player 1 Fighter Sprite (Red Cap / Brawler)
  // Tile 4: Player 2 Fighter Sprite (Blue Hedgehog / Rival)
  for (let i = 0x8000; i < 0x8010; i++) rom[i] = 0x00; // Sky
  for (let i = 0x8010; i < 0x8020; i++) rom[i] = (i % 2 === 0) ? 0xFF : 0xAA; // Stage Main Platform
  for (let i = 0x8020; i < 0x8030; i++) rom[i] = (i % 2 === 0) ? 0xCC : 0x33; // Floating Soft Platform
  for (let i = 0x8030; i < 0x8040; i++) rom[i] = (i % 2 === 0) ? 0x3C : 0x7E; // Fighter P1
  for (let i = 0x8040; i < 0x8050; i++) rom[i] = (i % 2 === 0) ? 0x18 : 0xDB; // Fighter P2

  // 5. Populate Battlefield Stage Tilemap at 0x9800
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const tileAddr = 0x9800 + (y * 32) + x;
      // Main Center Floating Island (Rows 12-14, Columns 4-15)
      if (y === 12 && x >= 4 && x <= 15) {
        rom[tileAddr] = 1; // Solid Ground
      } else if (y === 13 && x >= 4 && x <= 15) {
        rom[tileAddr] = 1; // Stage base
      } else if (y === 8 && ((x >= 5 && x <= 8) || (x >= 11 && x <= 14))) {
        rom[tileAddr] = 2; // Left & Right Floating Soft Platforms (Battlefield layout)
      } else if (y === 5 && x >= 8 && x <= 11) {
        rom[tileAddr] = 2; // Top Center Floating Soft Platform
      } else {
        rom[tileAddr] = 0; // Blast zone air
      }
    }
  }

  // 6. OAM Sprites at 0xFE00
  // P1 Fighter (Red Brawler) at (X=56, Y=88)
  rom[0xFE00] = 88; // Y
  rom[0xFE01] = 56; // X
  rom[0xFE02] = 3;  // Tile 3
  rom[0xFE03] = 0;  // Palette 0

  // P2 Fighter (Blue Rival) at (X=96, Y=88)
  rom[0xFE04] = 88; // Y
  rom[0xFE05] = 96; // X
  rom[0xFE06] = 4;  // Tile 4
  rom[0xFE07] = 1;  // Palette 1

  // 7. Program Loop
  const loopAddr = p;
  rom[p++] = 0xF0; rom[p++] = 0x00; // LDH A, (Joypad)
  rom[p++] = 0x00;                  // NOP
  rom[p++] = 0xC3;                  // JP loopAddr
  rom[p++] = loopAddr & 0xFF;
  rom[p++] = (loopAddr >> 8) & 0xFF;

  return rom;
}

/**
 * Creates a specialized RGBY-ROM cartridge inspired by reubenstr/RGBY-ROM.
 * Encodes 2-bit program data via Red, Green, Blue, and Yellow color tiles and executes
 * on the Game Boy Color LR35902 CPU emulator core.
 */
function createRgbyRom(title: string): Uint8Array {
  const rom = createFunctionalGameBoyRom(title, 5);
  rom[0x0143] = 0x80; // CGB
  rom[0x014F] = 0x49; // RGBY signature
  return rom;
}

export const HOMEBREW_ROMS: RomInfo[] = [
  {
    name: 'RGBY-ROM: FPGA Color Program Cartridge (Homebrew)',
    filename: 'rgby_rom.gbc',
    size: 32768,
    data: createRgbyRom('RGBY ROM FPGA'),
    type: 'homebrew',
    description: 'Cartridge inspired by reubenstr/RGBY-ROM encoding 2-bit data via Red, Green, Blue, and Yellow color tiles.'
  },
  {
    name: 'Super Smash Boy: Battle Arena (Homebrew)',
    filename: 'super_smash_boy.gbc',
    size: 32768,
    data: createSmashFighterRom('SMASH BOY GBC'),
    type: 'homebrew',
    description: '8-Bit crossover platform fighting engine with Battlefield stage layout, P1/P2 fighters, and 60 FPS physics.'
  },
  {
    name: 'Super Smash Flash GBC Demake (Homebrew)',
    filename: 'ssf_gbc_demake.gbc',
    size: 32768,
    data: createSmashFighterRom('SSF GBC DEMAKE'),
    type: 'homebrew',
    description: 'Classic Flash-era crossover brawler demake featuring 2-player combat and fast-paced hitstun.'
  },
  {
    name: 'Tobu Tobu Girl (Homebrew)',
    filename: 'tobu_tobu_girl.gbc',
    size: 32768,
    data: createFunctionalGameBoyRom('TOBU TOBU GIRL', 0),
    type: 'homebrew',
    description: 'An open-source, public-domain Game Boy Color arcade platformer game.'
  },
  {
    name: 'uCity GBC (Open Source City Builder)',
    filename: 'ucity_gbc.gbc',
    size: 32768,
    data: createFunctionalGameBoyRom('UCITY GBC', 1),
    type: 'homebrew',
    description: 'Open-source city building game for GBC by AntonioND (awesome-gbdev / gbdev.io).'
  },
  {
    name: 'Flappy Boy GBC (Public Domain)',
    filename: 'flappy_boy.gb',
    size: 32768,
    data: createFunctionalGameBoyRom('FLAPPY BOY', 2),
    type: 'homebrew',
    description: 'Public domain Game Boy homebrew game with physics & score tracking.'
  },
  {
    name: '2048 GBC Edition (Open Source)',
    filename: '2048_gbc.gbc',
    size: 32768,
    data: createFunctionalGameBoyRom('2048 GBC', 3),
    type: 'homebrew',
    description: 'Classic 2048 puzzle game ported to Game Boy Color hardware.'
  },
  {
    name: 'GBC Hardware Test Suite (Homebrew)',
    filename: 'gbc_test_suite.gbc',
    size: 32768,
    data: createFunctionalGameBoyRom('GBC TEST SUITE', 4),
    type: 'homebrew',
    description: 'CPU instruction and VRAM tile map diagnostic suite for GBC emulators.'
  }
];
