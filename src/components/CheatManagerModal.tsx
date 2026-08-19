import React, { useState, useEffect } from 'react';
import { GameBoyCore } from '../emulator/gbcCore';
import { CheatCode, POPULAR_GBC_CHEATS, parseCheatCode, parseMultiLineCheats } from '../emulator/cheatManager';
import { Sparkles, Plus, Trash2, CheckCircle2, XCircle, Zap, Shield, Search, BookOpen, Layers, MemoryStick, AlertTriangle, ArrowRight, ToggleLeft, ToggleRight, FileText, Upload, RefreshCw, Cpu } from 'lucide-react';

interface CheatInterfaceProps {
  emulator: GameBoyCore;
  activeRomTitle?: string;
}

export const CheatManagerModal: React.FC<CheatInterfaceProps> = ({ emulator, activeRomTitle }) => {
  const [cheats, setCheats] = useState<CheatCode[]>([]);
  const [inputCode, setInputCode] = useState('');
  const [inputName, setInputName] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedPresetGroup, setSelectedPresetGroup] = useState<number>(0);
  
  // Dynamic RAM Poking tool
  const [pokeAddr, setPokeAddr] = useState('D84E');
  const [pokeVal, setPokeVal] = useState('FF');
  const [peekResult, setPeekResult] = useState<string | null>(null);
  const [ramWatcherList, setRamWatcherList] = useState<Array<{ addr: number; label: string }>>([
    { addr: 0xD84E, label: "Money Register (Pokemon)" },
    { addr: 0xC000, label: "Player State 1 (WRAM)" },
    { addr: 0xC6AF, label: "Health / Energy Register" },
    { addr: 0xFF40, label: "LCDC Display Control" },
  ]);

  const refreshCheats = () => {
    setCheats(emulator.getCheats() as CheatCode[]);
  };

  useEffect(() => {
    refreshCheats();
  }, [emulator]);

  const handleAddCustomCheat = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!inputCode.trim()) {
      setErrorMsg("Please enter a GameShark, Action Replay, or Game Genie code (e.g. 010F4ED8).");
      return;
    }

    const parsed = parseCheatCode(inputCode.trim(), inputName.trim() || "Custom Cheat");
    if (!parsed) {
      setErrorMsg("Invalid format! Supported: GameShark 8-hex (010F4ED8), Action Replay (900F4ED8), Direct Addr:Val (D84E:FF), or 6-hex (FFD84E).");
      return;
    }

    const success = emulator.addGameSharkCode(parsed.code, parsed.name);
    if (success) {
      setInputCode('');
      setInputName('');
      setSuccessMsg(`Patch applied: ${parsed.name} (Addr: 0x${parsed.address.toString(16).toUpperCase()}, Val: 0x${parsed.value.toString(16).toUpperCase()})`);
      refreshCheats();
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setErrorMsg("Failed to apply cheat code to memory bus.");
    }
  };

  const handleBulkImport = () => {
    if (!bulkInput.trim()) {
      setErrorMsg("Please paste multi-line cheat codes first.");
      return;
    }

    const parsedList = parseMultiLineCheats(bulkInput.trim());
    if (parsedList.length === 0) {
      setErrorMsg("No valid cheat codes recognized in the input text.");
      return;
    }

    let addedCount = 0;
    for (const c of parsedList) {
      if (emulator.addGameSharkCode(c.code, c.name)) {
        addedCount++;
      }
    }

    setSuccessMsg(`Successfully imported and patched ${addedCount} cheat code(s)!`);
    setBulkInput('');
    setShowBulkModal(false);
    refreshCheats();
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleApplyPreset = (preset: { name: string; code: string; description: string; type: string }) => {
    setErrorMsg(null);
    const success = emulator.addGameSharkCode(preset.code, preset.name);
    if (success) {
      setSuccessMsg(`Preset activated: ${preset.name}`);
      refreshCheats();
      setTimeout(() => setSuccessMsg(null), 2500);
    } else {
      setErrorMsg("Failed to add preset cheat.");
    }
  };

  const handleToggleCheat = (id: string) => {
    emulator.toggleCheat(id);
    refreshCheats();
  };

  const handleRemoveCheat = (id: string) => {
    emulator.removeCheat(id);
    refreshCheats();
  };

  const handleClearAll = () => {
    if (confirm("Clear all active cheats and restore natural memory values?")) {
      emulator.clearCheats();
      refreshCheats();
      setSuccessMsg("All cheats cleared.");
      setTimeout(() => setSuccessMsg(null), 2000);
    }
  };

  const handleDirectPoke = () => {
    try {
      const addr = parseInt(pokeAddr.replace(/[^0-9A-Fa-f]/g, ''), 16);
      const val = parseInt(pokeVal.replace(/[^0-9A-Fa-f]/g, ''), 16);
      if (isNaN(addr) || isNaN(val)) {
        setErrorMsg("Invalid hexadecimal address or value.");
        return;
      }
      emulator.pokeMemory(addr, val);
      setSuccessMsg(`Poked 0x${val.toString(16).toUpperCase().padStart(2, '0')} directly to [0x${addr.toString(16).toUpperCase().padStart(4, '0')}]`);
      setTimeout(() => setSuccessMsg(null), 2500);
    } catch (e) {
      setErrorMsg("Memory write failed.");
    }
  };

  const handlePeek = (addrHex: string) => {
    try {
      const addr = parseInt(addrHex.replace(/[^0-9A-Fa-f]/g, ''), 16);
      if (!isNaN(addr)) {
        const val = emulator.peekMemory(addr);
        setPeekResult(`[0x${addr.toString(16).toUpperCase().padStart(4, '0')}] = 0x${val.toString(16).toUpperCase().padStart(2, '0')} (${val} dec)`);
      }
    } catch (e) {}
  };

  const filteredCheats = cheats.filter(c => 
    c.name.toLowerCase().includes(filterQuery.toLowerCase()) || 
    c.code.toLowerCase().includes(filterQuery.toLowerCase())
  );

  return (
    <div id="cheat-configuration-manager" className="w-full h-full p-6 overflow-y-auto bg-black text-zinc-400 font-mono space-y-6 uppercase tracking-widest">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between border-b border-amber-500/5 pb-4 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-500">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-[11px] font-black text-white tracking-widest flex items-center gap-2">
              <span>GAMESHARK & ACTION REPLAY ENGINE</span>
              <span className="text-[9px] px-2 py-0.5 bg-black text-amber-500 rounded border border-amber-500/10">
                {cheats.filter(c => c.enabled).length} ACTIVE HOOKS
              </span>
            </h2>
            <p className="text-[10px] text-zinc-600 mt-1 lowercase tracking-wider">
              Real-time LR35902 CPU execution bus intercept & dynamic RAM register patching.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowBulkModal(!showBulkModal)}
            className="px-4 py-2 bg-black hover:bg-zinc-900 text-zinc-400 border border-zinc-800 rounded-xl text-[10px] font-black flex items-center gap-2 transition-all active:scale-95"
            title="Paste multiple cheat lines at once"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>BULK PASTE</span>
          </button>

          {cheats.length > 0 && (
            <button
              id="clear-all-cheats-btn"
              onClick={handleClearAll}
              className="px-4 py-2 bg-red-500/5 hover:bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl text-[10px] font-black flex items-center gap-2 transition-all active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5" /> CLEAR ALL
            </button>
          )}
        </div>
      </div>

      {/* Bulk Input Modal Drawer */}
      {showBulkModal && (
        <div className="p-5 bg-zinc-950 border border-amber-500/20 rounded-2xl space-y-4 shadow-2xl animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-amber-500 flex items-center gap-2">
              <Upload className="w-4 h-4" />
              <span>BULK CHEAT LIST IMPORTER</span>
            </span>
            <button onClick={() => setShowBulkModal(false)} className="text-zinc-600 hover:text-white transition-colors">✕</button>
          </div>
          <p className="text-[10px] text-zinc-600 lowercase tracking-wider">
            Paste multiple GameShark codes separated by newlines (e.g. "010F4ED8 Infinite Money").
          </p>
          <textarea
            value={bulkInput}
            onChange={(e) => setBulkInput(e.target.value)}
            rows={4}
            placeholder={"010F4ED8 - INFINITE MONEY\n0108A3CE - WALK THROUGH WALLS\n01FF1DC6 - INFINITE HEALTH"}
            className="w-full bg-black border border-zinc-800 rounded-xl p-4 text-[10px] font-mono text-amber-500/80 placeholder-zinc-800 focus:outline-none focus:border-amber-500/40 transition-all normal-case tracking-normal"
          />
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowBulkModal(false)}
              className="px-4 py-1.5 bg-black text-zinc-600 text-[9px] font-black rounded-lg transition-colors"
            >
              CANCEL
            </button>
            <button
              onClick={handleBulkImport}
              className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[10px] font-black flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5" /> INJECT CHEATS
            </button>
          </div>
        </div>
      )}

      {/* Notifications */}
      {errorMsg && (
        <div className="p-3 bg-red-500/5 border border-red-500/20 text-red-500 rounded-xl text-[9px] font-black flex items-center gap-2 animate-fadeIn">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg.toUpperCase()}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-amber-500/5 border border-amber-500/20 text-amber-500 rounded-xl text-[9px] font-black flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg.toUpperCase()}</span>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Code Injector & Active Cheat List (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Add New Cheat Code Card */}
          <div className="bg-zinc-950 border border-amber-500/5 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-500" />
                <span>INJECT CUSTOM HOOK</span>
              </span>
              <span className="text-[9px] text-zinc-700 font-black tracking-tighter">01VVAAADDR / 90VVAAADDR</span>
            </div>

            <form onSubmit={handleAddCustomCheat} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] font-black text-zinc-600 mb-2">DESCRIPTION</label>
                  <input
                    id="cheat-name-input"
                    type="text"
                    placeholder="E.G. INFINITE HEALTH"
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-2.5 text-[10px] text-white placeholder-zinc-800 focus:outline-none focus:border-amber-500/40 transition-all normal-case tracking-normal"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-zinc-600 mb-2">CODE (8-HEX)</label>
                  <input
                    id="cheat-code-input"
                    type="text"
                    placeholder="010F4ED8"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-2.5 text-[10px] text-amber-500 placeholder-zinc-800 focus:outline-none focus:border-amber-500/40 uppercase tracking-widest"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="text-[9px] text-zinc-700 font-black lowercase tracking-wider">
                  Syntax: <code className="text-amber-500/40 font-mono">01[val][addrl][addrh]</code> (little endian)
                </div>
                <button
                  id="inject-cheat-btn"
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[10px] font-black flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5" /> INJECT CODE
                </button>
              </div>
            </form>
          </div>

          {/* Active Cheats Table */}
          <div className="bg-zinc-950 border border-amber-500/5 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-500" />
                <span>MEMORY PATCHES ({cheats.length})</span>
              </span>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-3 h-3 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-700" />
                  <input
                    type="text"
                    placeholder="FILTER..."
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    className="bg-black border border-zinc-900 rounded-xl pl-8 pr-3 py-1.5 text-[9px] text-amber-500 placeholder-zinc-800 focus:outline-none w-32 focus:border-amber-500/20 transition-all"
                  />
                </div>
              </div>
            </div>

            {filteredCheats.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-zinc-900 rounded-2xl bg-black/40">
                <p className="text-[10px] text-zinc-700 font-black uppercase tracking-widest italic">NO ACTIVE HOOKS INSTALLED.</p>
                <p className="text-[9px] text-zinc-800 mt-2 lowercase tracking-wider">select a preset or inject custom code to modify memory.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-amber-500/10">
                {filteredCheats.map((c) => (
                  <div
                    key={c.id}
                    className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                      c.enabled
                        ? 'bg-black border-amber-500/20 shadow-lg'
                        : 'bg-black/40 border-zinc-900 opacity-50'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-black text-white">{c.name.toUpperCase()}</span>
                        <span className="text-[9px] px-1.5 py-0.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded font-black">
                          {c.code.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-[9px] text-zinc-600 font-black">
                        ADDR: <span className="text-amber-500/80">0X{c.address.toString(16).toUpperCase().padStart(4, '0')}</span> | VAL: <span className="text-amber-500/80">0X{c.value.toString(16).toUpperCase().padStart(2, '0')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleCheat(c.id)}
                        className={`p-1.5 rounded-lg transition-all ${
                          c.enabled ? 'text-amber-500 hover:text-amber-400' : 'text-zinc-700 hover:text-zinc-500'
                        }`}
                        title={c.enabled ? "Disable Cheat" : "Enable Cheat"}
                      >
                        {c.enabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                      </button>
                      <button
                        onClick={() => handleRemoveCheat(c.id)}
                        className="p-1.5 text-zinc-800 hover:text-red-500 transition-colors"
                        title="Delete Cheat"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Direct RAM Poking / Live Memory Inspector */}
          <div className="bg-zinc-950 border border-amber-500/5 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-white flex items-center gap-2">
                <MemoryStick className="w-4 h-4 text-amber-500" />
                <span>DIRECT RAM POKE ENGINE</span>
              </span>
              <span className="text-[9px] text-zinc-700 font-black tracking-widest">0X0000 - 0XFFFF</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label className="block text-[9px] font-black text-zinc-600 mb-2">ADDRESS (HEX)</label>
                <div className="flex items-center">
                  <span className="px-3 py-2.5 bg-black border border-r-0 border-zinc-800 rounded-l-xl text-[10px] font-black text-zinc-700">0X</span>
                  <input
                    type="text"
                    value={pokeAddr}
                    onChange={(e) => setPokeAddr(e.target.value.toUpperCase())}
                    placeholder="D84E"
                    className="w-full bg-black border border-zinc-800 rounded-r-xl px-4 py-2.5 text-[10px] text-amber-500 focus:outline-none focus:border-amber-500/40 uppercase tracking-widest"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[9px] font-black text-zinc-600 mb-2">VAL (HEX)</label>
                <div className="flex items-center">
                  <span className="px-3 py-2.5 bg-black border border-r-0 border-zinc-800 rounded-l-xl text-[10px] font-black text-zinc-700">0X</span>
                  <input
                    type="text"
                    value={pokeVal}
                    onChange={(e) => setPokeVal(e.target.value.toUpperCase())}
                    placeholder="FF"
                    className="w-full bg-black border border-zinc-800 rounded-r-xl px-4 py-2.5 text-[10px] text-amber-500 focus:outline-none focus:border-amber-500/40 uppercase tracking-widest"
                  />
                </div>
              </div>

              <div className="sm:col-span-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => handlePeek(pokeAddr)}
                  className="flex-1 py-2.5 bg-black hover:bg-zinc-900 text-zinc-500 border border-zinc-800 rounded-xl text-[10px] font-black transition-all"
                >
                  PEEK
                </button>
                <button
                  type="button"
                  onClick={handleDirectPoke}
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[10px] font-black shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all active:scale-95"
                >
                  POKE
                </button>
              </div>
            </div>

            {peekResult && (
              <div className="p-3 bg-black border border-amber-500/20 rounded-xl text-[9px] font-black text-amber-500 flex items-center justify-between shadow-inner">
                <span>{peekResult.toUpperCase()}</span>
                <button onClick={() => setPeekResult(null)} className="text-zinc-700 hover:text-white transition-colors">✕</button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Preset Cheats & Quick Registers (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Preset Cheats Library */}
          <div className="bg-zinc-950 border border-amber-500/5 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-500" />
                <span>AGENT PRESET LIBRARY</span>
              </span>
            </div>

            {/* Game Selector Tabs */}
            <div className="space-y-2">
              <label className="text-[9px] text-zinc-700 font-black block">TARGET PROFILE:</label>
              <div className="relative">
                <select
                  value={selectedPresetGroup}
                  onChange={(e) => setSelectedPresetGroup(Number(e.target.value))}
                  className="w-full bg-black border border-amber-500/10 rounded-xl px-4 py-3 text-[10px] text-zinc-300 focus:outline-none focus:border-amber-500/40 appearance-none cursor-pointer font-black uppercase tracking-widest"
                >
                  {POPULAR_GBC_CHEATS.map((group, idx) => (
                    <option key={group.gameTitle} value={idx}>
                      {group.gameTitle.toUpperCase()}
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-700 text-xs">▼</div>
              </div>
            </div>

            {/* Presets List */}
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-amber-500/10">
              {POPULAR_GBC_CHEATS[selectedPresetGroup].cheats.map((preset) => {
                const isAlreadyAdded = cheats.some(c => c.code === preset.code);
                return (
                  <div
                    key={preset.code}
                    className="p-4 bg-black border border-amber-500/5 hover:border-amber-500/20 rounded-2xl space-y-3 transition-all group"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-[10px] font-black text-white group-hover:text-amber-500 transition-colors">{preset.name.toUpperCase()}</div>
                        <div className="text-[9px] text-zinc-700 leading-relaxed lowercase tracking-wider">{preset.description}</div>
                      </div>
                      <span className="text-[8px] font-black px-2 py-0.5 bg-amber-500/5 text-amber-500/60 border border-amber-500/10 rounded-lg shrink-0">
                        {preset.code.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <button
                        onClick={() => handleApplyPreset(preset)}
                        disabled={isAlreadyAdded}
                        className={`px-4 py-1.5 text-[9px] font-black rounded-xl flex items-center gap-2 transition-all border ${
                          isAlreadyAdded
                            ? 'bg-zinc-900 text-zinc-700 border-zinc-800 cursor-not-allowed'
                            : 'bg-amber-500/5 hover:bg-amber-500/10 text-amber-500 border border-amber-500/20'
                        }`}
                      >
                        {isAlreadyAdded ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> ACTIVE
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" /> APPLY HOOK
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Memory Watcher */}
          <div className="bg-zinc-950 border border-amber-500/5 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-amber-500" />
                <span>RAM WATCHER MATRIX</span>
              </span>
            </div>

            <div className="space-y-2">
              {ramWatcherList.map((item) => {
                const currentVal = emulator.peekMemory(item.addr);
                return (
                  <div key={item.addr} className="flex items-center justify-between p-3 bg-black rounded-xl border border-amber-500/5 text-[9px] font-black">
                    <span className="text-zinc-600 lowercase tracking-wider">{item.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-zinc-800 text-[8px]">0X{item.addr.toString(16).toUpperCase()}</span>
                      <span className="text-amber-500 bg-amber-500/5 px-2 py-1 rounded border border-amber-500/20">
                        0X{currentVal.toString(16).toUpperCase().padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
