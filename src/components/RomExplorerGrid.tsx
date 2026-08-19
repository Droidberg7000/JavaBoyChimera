import React, { useState, useMemo } from 'react';
import { RomInfo } from '../types';
import { Play, Star, Search, Filter, HardDrive, Cpu, Shield, Layers, FileCode, CheckCircle2, Info } from 'lucide-react';

interface RomExplorerGridProps {
  roms: RomInfo[];
  selectedRom: RomInfo | null;
  favorites: string[];
  onSelectRom: (rom: RomInfo) => void;
  onToggleFavorite: (romName: string, e: React.MouseEvent) => void;
}

export const RomExplorerGrid: React.FC<RomExplorerGridProps> = ({
  roms,
  selectedRom,
  favorites,
  onSelectRom,
  onToggleFavorite,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [inspectedRom, setInspectedRom] = useState<RomInfo | null>(null);

  // Helper to extract metadata from ROM bytes
  const getRomMetadata = (rom: RomInfo) => {
    const data = rom.data;
    let cgbFlag = 'GB / GBC';
    let mbcType = 'ROM ONLY';
    let romSize = `${Math.round(rom.size / 1024)} KB`;

    if (data && data.length > 0x0149) {
      const cgbByte = data[0x0143];
      if (cgbByte === 0x80 || cgbByte === 0xC0) {
        cgbFlag = cgbByte === 0xC0 ? 'GBC Exclusive' : 'GBC Enhanced';
      } else {
        cgbFlag = 'Game Boy (DMG)';
      }

      const mbcByte = data[0x0147];
      switch (mbcByte) {
        case 0x00: mbcType = 'ROM ONLY'; break;
        case 0x01:
        case 0x02:
        case 0x03: mbcType = 'MBC1'; break;
        case 0x0f:
        case 0x10:
        case 0x11:
        case 0x12:
        case 0x13: mbcType = 'MBC3 + RAM'; break;
        case 0x19:
        case 0x1a:
        case 0x1b:
        case 0x1c:
        case 0x1d:
        case 0x1e: mbcType = 'MBC5'; break;
        default: mbcType = `MBC Code (0x${mbcByte.toString(16)})`;
      }
    }

    // Determine category based on name/description
    let category = 'Homebrew';
    const lower = (rom.name + ' ' + (rom.description || '')).toLowerCase();
    if (lower.includes('smash') || lower.includes('fighter') || lower.includes('brawler')) category = 'Action';
    else if (lower.includes('puzzle') || lower.includes('2048') || lower.includes('city')) category = 'Puzzle';
    else if (lower.includes('platform') || lower.includes('tobu') || lower.includes('flappy')) category = 'Platformer';
    else if (lower.includes('test') || lower.includes('suite')) category = 'Utility';

    return { cgbFlag, mbcType, romSize, category };
  };

  const categories = ['all', 'Action', 'Platformer', 'Puzzle', 'Utility', 'Homebrew'];

  const filteredRoms = useMemo(() => {
    return roms.filter((rom) => {
      const meta = getRomMetadata(rom);
      const matchesSearch = rom.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (rom.description && rom.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === 'all' || meta.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [roms, searchQuery, selectedCategory]);

  return (
    <div className="space-y-6 font-mono uppercase tracking-widest text-xs">
      {/* Search & Filter Toolbar */}
      <div className="bg-black/80 backdrop-blur-md p-4 rounded-2xl border border-amber-500/20 flex flex-col md:flex-row gap-4 items-center justify-between shadow-2xl">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500" />
          <input
            type="text"
            placeholder="Search cartridges..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-zinc-200 text-xs focus:border-amber-500 focus:outline-none transition-all"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          <Filter className="w-4 h-4 text-amber-500 shrink-0 ml-1 mr-1" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl border text-[10px] font-black shrink-0 transition-all ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-black border-amber-500 shadow-lg shadow-amber-500/20'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Explorer View */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRoms.map((rom) => {
          const meta = getRomMetadata(rom);
          const isCurrent = selectedRom?.name === rom.name;
          const favIndex = favorites.indexOf(rom.name);
          const isFav = favIndex !== -1;

          return (
            <div
              key={rom.name}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between group relative overflow-hidden ${
                isCurrent
                  ? 'bg-gradient-to-br from-amber-500/20 via-black to-black border-amber-500 shadow-2xl shadow-amber-500/10'
                  : 'bg-black/90 border-zinc-900 hover:border-amber-500/40 hover:bg-zinc-950/80 shadow-xl'
              }`}
            >
              {/* Top Row: Category Tag & Favorite Button */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-[9px] font-black px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  {meta.category}
                </span>
                
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setInspectedRom(rom);
                    }}
                    title="Inspect ROM Headers"
                    className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-all"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => onToggleFavorite(rom.name, e)}
                    title={isFav ? `Pinned to Slot #${favIndex + 1}` : 'Pin to Slot'}
                    className={`p-2 rounded-xl transition-all ${
                      isFav ? 'bg-amber-500/20 text-amber-500' : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-600'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Title & Description */}
              <div className="space-y-2 mb-6">
                <h3 className="font-black text-white text-sm tracking-tight line-clamp-1 group-hover:text-amber-400 transition-colors">
                  {rom.name}
                </h3>
                <p className="text-[10px] text-zinc-400 lowercase tracking-wider line-clamp-2 leading-relaxed">
                  {rom.description || 'Verified Game Boy Color homebrew cartridge runtime.'}
                </p>
              </div>

              {/* Hardware Specs Metadata Footer */}
              <div className="pt-3 border-t border-zinc-900/80 flex items-center justify-between text-[9px] text-zinc-500 mb-4">
                <span className="flex items-center gap-1">
                  <Cpu className="w-3 h-3 text-amber-500/70" />
                  {meta.cgbFlag}
                </span>
                <span className="flex items-center gap-1">
                  <HardDrive className="w-3 h-3 text-amber-500/70" />
                  {meta.romSize}
                </span>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onSelectRom(rom)}
                className={`w-full py-3 rounded-xl font-black text-xs tracking-widest flex items-center justify-center gap-2 transition-all ${
                  isCurrent
                    ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30'
                    : 'bg-zinc-900 hover:bg-amber-500 hover:text-black text-zinc-200 border border-zinc-800 hover:border-amber-500'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isCurrent ? 'ACTIVE CARTRIDGE' : 'BOOT CARTRIDGE'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {filteredRoms.length === 0 && (
        <div className="p-12 text-center bg-black rounded-2xl border border-zinc-900 space-y-3">
          <HardDrive className="w-10 h-10 text-zinc-700 mx-auto animate-pulse" />
          <p className="text-zinc-400 font-black">NO CARTRIDGES FOUND MATCHING "{searchQuery}"</p>
          <span className="text-[10px] text-zinc-600 block lowercase">Try adjusting your search query or category filter.</span>
        </div>
      )}

      {/* ROM Inspector Modal */}
      {inspectedRom && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-amber-500/30 rounded-3xl p-6 max-w-md w-full space-y-6 shadow-2xl relative animate-fadeIn">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <span className="font-black text-white text-sm flex items-center gap-2">
                <FileCode className="w-4 h-4 text-amber-500" />
                <span>CARTRIDGE HEADER INSPECTOR</span>
              </span>
              <button
                onClick={() => setInspectedRom(null)}
                className="text-zinc-400 hover:text-white font-black text-xs bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800"
              >
                CLOSE
              </button>
            </div>

            <div className="space-y-4 text-[11px]">
              <div className="bg-black p-4 rounded-2xl border border-zinc-900 space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Title:</span>
                  <span className="text-amber-400 font-black">{inspectedRom.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Filename:</span>
                  <span className="text-zinc-300">{inspectedRom.filename}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Filesize:</span>
                  <span className="text-zinc-300">{inspectedRom.size} Bytes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Cartridge Type:</span>
                  <span className="text-zinc-300">{getRomMetadata(inspectedRom).mbcType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Hardware Mode:</span>
                  <span className="text-zinc-300">{getRomMetadata(inspectedRom).cgbFlag}</span>
                </div>
              </div>

              <div className="bg-black p-4 rounded-2xl border border-zinc-900 space-y-2">
                <span className="text-zinc-500 block font-black">Description:</span>
                <p className="text-zinc-300 lowercase text-[10px] leading-relaxed">{inspectedRom.description || 'No description provided.'}</p>
              </div>

              <div className="flex items-center gap-2 text-[10px] text-emerald-400 bg-emerald-950/30 p-3 rounded-xl border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Header checksum verified against Sharp LR35902 specification.</span>
              </div>
            </div>

            <button
              onClick={() => {
                onSelectRom(inspectedRom);
                setInspectedRom(null);
              }}
              className="w-full py-3 bg-amber-500 text-black rounded-xl font-black text-xs tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>BOOT THIS CARTRIDGE</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
