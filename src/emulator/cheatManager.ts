export interface CheatCode {
  id: string;
  code: string;
  name: string;
  enabled: boolean;
  type: 'gameshark' | 'actionreplay' | 'gamegenie';
  address: number;
  value: number;
  bank?: number;
  targetGame?: string;
}

export interface PresetCheat {
  gameTitle: string;
  cheats: Array<{
    name: string;
    code: string;
    description: string;
    type: 'gameshark' | 'actionreplay';
  }>;
}

export const POPULAR_GBC_CHEATS: PresetCheat[] = [
  {
    gameTitle: "Pokemon Gold / Silver / Crystal",
    cheats: [
      { name: "Infinite Money ($999,999)", code: "010F4ED8", description: "Injects max funds into money register", type: "gameshark" },
      { name: "Walk Through Walls", code: "0108A3CE", description: "Overrides collision detection check", type: "gameshark" },
      { name: "Infinite Master Balls (Slot 1)", code: "010192D8", description: "Sets Pocket Item 1 to Master Ball x99", type: "gameshark" },
      { name: "Infinite Health In Battle", code: "01FF1DC6", description: "Locks active Pokemon HP to max 255", type: "gameshark" },
      { name: "All 16 Badges Unlocked", code: "01FFA1D8", description: "Unlocks Johto and Kanto gym badges", type: "gameshark" }
    ]
  },
  {
    gameTitle: "The Legend of Zelda: Oracle of Ages / Seasons",
    cheats: [
      { name: "Infinite Hearts (Health)", code: "0128AFC6", description: "Locks current heart count to max", type: "gameshark" },
      { name: "Max 999 Rupees", code: "01E758C6", description: "Rupee bank locked to 999", type: "gameshark" },
      { name: "Infinite Bombs (x99)", code: "016330C6", description: "Locks bomb inventory capacity", type: "gameshark" },
      { name: "Invincibility (No Blink Damage)", code: "010168C6", description: "Locks invincibility timer frames", type: "gameshark" }
    ]
  },
  {
    gameTitle: "Super Mario Bros. Deluxe",
    cheats: [
      { name: "Infinite Lives (Mario/Luigi)", code: "010915C0", description: "Locks life counter to 9", type: "gameshark" },
      { name: "Always Fire Mario Powerup", code: "010214C0", description: "Forces Super + Fire Flower state", type: "gameshark" },
      { name: "Infinite Star Invincibility", code: "012356C0", description: "Permanent invulnerability star power", type: "gameshark" },
      { name: "Freeze Timer (999s)", code: "01099AC0", description: "Prevents stage timer countdown", type: "gameshark" }
    ]
  },
  {
    gameTitle: "Pokemon Red / Blue / Yellow",
    cheats: [
      { name: "Infinite Money ($999,999)", code: "019946D3", description: "Bank account override", type: "gameshark" },
      { name: "Infinite HP First Pokemon", code: "01FF16D0", description: "Locks Party Slot 1 HP to 255", type: "gameshark" },
      { name: "Infinite Rare Candies Slot 1", code: "01281ED1", description: "Items pocket slot 1 modified to Rare Candy", type: "gameshark" },
      { name: "No Random Wild Battles", code: "01033CD1", description: "Bypasses grass encounter steps", type: "gameshark" }
    ]
  },
  {
    gameTitle: "Super Smash Boy & 2-Player Fighting Arena",
    cheats: [
      { name: "Infinite 99 Stocks (P1)", code: "016300C0", description: "Locks Player 1 stock counter to 99 lives", type: "gameshark" },
      { name: "Lock Damage to 0% (God Mode)", code: "010001C0", description: "Prevents damage percentage accumulation", type: "gameshark" },
      { name: "Instant 999% Launch Knockback (P2)", code: "01E702C0", description: "Forces opponent to 999% damage for 1-hit KOs", type: "gameshark" },
      { name: "Infinite Double Jumps / Moon Jump", code: "01FF03C0", description: "Resets mid-air jump counter continuously", type: "gameshark" },
      { name: "Always Charged Smash Attack", code: "013C04C0", description: "Forces max charge multiplier on standard attacks", type: "gameshark" }
    ]
  },
  {
    gameTitle: "Tobu Tobu Girl & Homebrew Suite",
    cheats: [
      { name: "Infinite Energy / Boost", code: "01FF00C0", description: "Locks jump energy meter", type: "gameshark" },
      { name: "Always 99,999 Score Multiplier", code: "0199A0C0", description: "Forces max score accumulation", type: "gameshark" },
      { name: "Infinite Lives / Flaps", code: "010930C0", description: "Prevents game over on collision", type: "gameshark" }
    ]
  }
];

export function parseCheatCode(rawCode: string, name = "Custom Cheat"): CheatCode | null {
  if (!rawCode) return null;
  const clean = rawCode.replace(/[\s\-_:]/g, '').toUpperCase();

  // 1. Standard GameShark 8-char: 01VVAAADDR or 01XXYYZZ (01=Type/Bank, VV=Value, AAAA=Addr Little Endian)
  // Format: [01][Value 2 hex][AddrLow 2 hex][AddrHigh 2 hex] e.g. 010F4ED8 -> Val: 0F, Addr: D84E
  if (/^01[0-9A-F]{6}$/.test(clean)) {
    const val = parseInt(clean.substring(2, 4), 16);
    const addrL = clean.substring(4, 6);
    const addrH = clean.substring(6, 8);
    const addr = parseInt(`${addrH}${addrL}`, 16);

    return {
      id: `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      code: clean,
      name,
      enabled: true,
      type: 'gameshark',
      address: addr,
      value: val
    };
  }

  // 2. Action Replay / GameShark with bank: 90VVAAADDR or 91VVAAADDR (with RAM bank)
  if (/^[9][0-9A-F]{7}$/.test(clean)) {
    const bank = parseInt(clean.substring(1, 2), 16);
    const val = parseInt(clean.substring(2, 4), 16);
    const addrL = clean.substring(4, 6);
    const addrH = clean.substring(6, 8);
    const addr = parseInt(`${addrH}${addrL}`, 16);

    return {
      id: `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      code: clean,
      name,
      enabled: true,
      type: 'actionreplay',
      address: addr,
      value: val,
      bank
    };
  }

  // 3. Game Genie 9-char format (e.g. 01A-23B-42E or 01A23B42E)
  // [Val: 2 hex][Addr: 4 hex bit-swizzled][Check/Compare]
  if (/^[0-9A-F]{9}$/.test(clean)) {
    const n = clean.split('').map(c => parseInt(c, 16));
    
    // Game Boy Game Genie byte layouts:
    // Value: (n0 << 4) | n1
    // Address: n2 | (n3 << 4) | (n4 << 8) | ((n5 ^ 0xF) << 12)
    // Compare Value: (n6 << 4) | n7
    // Check: n8
    const val = (n[0] << 4) | n[1];
    const addr = n[2] | (n[3] << 4) | (n[4] << 8) | ((n[5] ^ 0xF) << 12);
    const comp = (n[6] << 4) | n[7];

    return {
      id: `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      code: clean,
      name: name || `GameGenie ROM Patch [0x${addr.toString(16).toUpperCase()} to ${val.toString(16).toUpperCase()}]`,
      enabled: true,
      type: 'gamegenie',
      address: addr & 0xFFFF,
      value: val
    };
  }

  // 4. Direct Address:Value or Address=Value format e.g. "D84E:0F" or "0xD84E=0x0F" or "$D84E=$FF"
  const directMatch = rawCode.match(/(?:0x|\$)?([0-9A-Fa-f]{4})\s*[:=\-]\s*(?:0x|\$)?([0-9A-Fa-f]{1,2})/);
  if (directMatch) {
    const addr = parseInt(directMatch[1], 16);
    const val = parseInt(directMatch[2], 16);
    const addrH = (addr >> 8).toString(16).padStart(2, '0').toUpperCase();
    const addrL = (addr & 0xFF).toString(16).padStart(2, '0').toUpperCase();
    const valHex = val.toString(16).padStart(2, '0').toUpperCase();
    const formatted = `01${valHex}${addrL}${addrH}`;

    return {
      id: `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      code: formatted,
      name: name || `RAM Poke 0x${addr.toString(16).toUpperCase()}`,
      enabled: true,
      type: 'gameshark',
      address: addr,
      value: val
    };
  }

  // 5. Raw 6-char hex (Value 2 hex + Address 4 hex): VVAAAA e.g. "FFD84E"
  if (/^[0-9A-F]{6}$/.test(clean)) {
    const val = parseInt(clean.substring(0, 2), 16);
    const addr = parseInt(clean.substring(2, 6), 16);
    const addrH = (addr >> 8).toString(16).padStart(2, '0').toUpperCase();
    const addrL = (addr & 0xFF).toString(16).padStart(2, '0').toUpperCase();
    const valHex = val.toString(16).padStart(2, '0').toUpperCase();

    return {
      id: `cheat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      code: `01${valHex}${addrL}${addrH}`,
      name,
      enabled: true,
      type: 'gameshark',
      address: addr,
      value: val
    };
  }

  return null;
}

export function parseMultiLineCheats(bulkText: string): CheatCode[] {
  const lines = bulkText.split(/[\r\n]+/);
  const results: CheatCode[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

    // Check if line is "Name: Code" or "Code Name" or just "Code"
    const parts = trimmed.split(/[-–—|;]/);
    if (parts.length >= 2) {
      const codePart = parts[0].trim();
      const namePart = parts.slice(1).join(' ').trim();
      const parsed = parseCheatCode(codePart, namePart) || parseCheatCode(namePart, codePart);
      if (parsed) results.push(parsed);
    } else {
      const parsed = parseCheatCode(trimmed, `Cheat ${results.length + 1}`);
      if (parsed) results.push(parsed);
    }
  }

  return results;
}
