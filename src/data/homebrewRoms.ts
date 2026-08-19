import { HOMEBREW_ROMS as EMULATOR_HOMEBREW_ROMS } from '../emulator/homebrewRoms';

export interface HomebrewRom {
  id: string;
  title: string;
  author: string;
  genre: string;
  year: number;
  description: string;
  romData: Uint8Array;
  sizeBytes: number;
  palette: 'cgb' | 'dmg' | 'custom';
}

export const HOMEBREW_ROMS = EMULATOR_HOMEBREW_ROMS.map(rom => ({
  id: rom.filename.replace('.gbc', '').replace('.gb', ''),
  title: rom.name,
  author: 'Open Source gbdev Community',
  genre: 'Homebrew',
  year: 2021,
  description: rom.description,
  romData: rom.data,
  sizeBytes: rom.size,
  palette: 'cgb' as const
}));
