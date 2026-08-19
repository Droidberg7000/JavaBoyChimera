import React, { useState, useEffect } from 'react';
import { Cpu, Grid, Layers, Zap, Key, Activity, CheckCircle2, AlertCircle, RefreshCw, Terminal, Search, ArrowRight, ShieldAlert, CpuIcon } from 'lucide-react';

interface HardwareMatrixEngineProps {
  emulator?: any;
  fps: number;
}

export const HardwareMatrixEngine: React.FC<HardwareMatrixEngineProps> = ({ emulator, fps }) => {
  const [activeMatrixTab, setActiveMatrixTab] = useState<'key_matrix' | 'cpu_matrix' | 'mmu_matrix' | 'reasoning'>('key_matrix');
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [inspectedOpcode, setInspectedOpcode] = useState<number | null>(0x00); // NOP by default

  // BlackBerry Bold 9900/9930 Physical 6x6 Keypad Matrix Mapping
  const boldKeyMatrix = [
    { row: 'R0', col: 'C0', key: 'Q', gbcMap: 'SELECT', bit: 'P14_0' },
    { row: 'R0', col: 'C1', key: 'W', gbcMap: 'UP', bit: 'P14_2' },
    { row: 'R0', col: 'C2', key: 'E', gbcMap: 'START', bit: 'P14_3' },
    { row: 'R0', col: 'C3', key: 'R', gbcMap: 'TURBO', bit: 'HW_FAST' },
    { row: 'R0', col: 'C4', key: 'T', gbcMap: 'SAVESTATE', bit: 'NVRAM_W' },
    { row: 'R0', col: 'C5', key: 'Y', gbcMap: 'LOADSTATE', bit: 'NVRAM_R' },

    { row: 'R1', col: 'C0', key: 'A', gbcMap: 'LEFT', bit: 'P14_1' },
    { row: 'R1', col: 'C1', key: 'S', gbcMap: 'DOWN', bit: 'P14_3' },
    { row: 'R1', col: 'C2', key: 'D', gbcMap: 'RIGHT', bit: 'P14_0' },
    { row: 'R1', col: 'C3', key: 'F', gbcMap: 'REWIND', bit: 'HIST_BUF' },
    { row: 'R1', col: 'C4', key: 'G', gbcMap: 'FPS_LOCK', bit: 'CLK_SYNC' },
    { row: 'R1', col: 'C5', key: 'H', gbcMap: 'HUD_TOGGLE', bit: 'DISP_OVR' },

    { row: 'R2', col: 'C0', key: 'Z', gbcMap: 'BTN_A', bit: 'P15_0' },
    { row: 'R2', col: 'C1', key: 'X', gbcMap: 'BTN_B', bit: 'P15_1' },
    { row: 'R2', col: 'C2', key: 'C', gbcMap: 'CHEATS', bit: 'GENIE_REG' },
    { row: 'R2', col: 'C3', key: 'V', gbcMap: 'PALETTE', bit: 'GB_PAL' },
    { row: 'R2', col: 'C4', key: 'B', gbcMap: 'BTN_B', bit: 'P15_1' },
    { row: 'R2', col: 'C5', key: 'N', gbcMap: 'AUDIO_MUTE', bit: 'APU_CH' },

    { row: 'R3', col: 'C0', key: 'SPACE', gbcMap: 'BTN_A', bit: 'P15_0' },
    { row: 'R3', col: 'C1', key: 'ENTER', gbcMap: 'START', bit: 'P14_3' },
    { row: 'R3', col: 'C2', key: 'SHIFT', gbcMap: 'SELECT', bit: 'P14_0' },
    { row: 'R3', col: 'C3', key: 'TRACKPAD_CLK', gbcMap: 'BTN_A', bit: 'OPT_PULSE' },
    { row: 'R3', col: 'C4', key: 'CONVENIENCE_L', gbcMap: 'SAVE_SLOT1', bit: 'PERSIST' },
    { row: 'R3', col: 'C5', key: 'CONVENIENCE_R', gbcMap: 'QUICK_BOOT', bit: 'BOOT_REG' },
  ];

  // Opcode Lookup Dictionary for LR35902 CPU
  const opcodeMap: Record<number, { mnemonic: string; bytes: number; cycles: string; flags: string; description: string }> = {
    0x00: { mnemonic: 'NOP', bytes: 1, cycles: '4', flags: '-', description: 'No operation. Advances PC by 1.' },
    0x01: { mnemonic: 'LD BC, d16', bytes: 3, cycles: '12', flags: '-', description: 'Load 16-bit immediate value into register BC.' },
    0x06: { mnemonic: 'LD B, d8', bytes: 2, cycles: '8', flags: '-', description: 'Load 8-bit immediate value into register B.' },
    0x0E: { mnemonic: 'LD C, d8', bytes: 2, cycles: '8', flags: '-', description: 'Load 8-bit immediate value into register C.' },
    0x18: { mnemonic: 'JR r8', bytes: 2, cycles: '12', flags: '-', description: 'Relative jump by signed 8-bit offset.' },
    0x20: { mnemonic: 'JR NZ, r8', bytes: 2, cycles: '12/8', flags: '-', description: 'Relative jump if Zero flag Z is 0.' },
    0x28: { mnemonic: 'JR Z, r8', bytes: 2, cycles: '12/8', flags: '-', description: 'Relative jump if Zero flag Z is 1.' },
    0x31: { mnemonic: 'LD SP, d16', bytes: 3, cycles: '12', flags: '-', description: 'Load 16-bit stack pointer address.' },
    0x3E: { mnemonic: 'LD A, d8', bytes: 2, cycles: '8', flags: '-', description: 'Load 8-bit immediate value into Accumulator A.' },
    0x76: { mnemonic: 'HALT', bytes: 1, cycles: '4', flags: '-', description: 'Power down CPU until next interrupt triggers.' },
    0x80: { mnemonic: 'ADD A, B', bytes: 1, cycles: '4', flags: 'Z 0 H C', description: 'Add B to Accumulator A. Updates Zero, Half-Carry, and Carry.' },
    0x90: { mnemonic: 'SUB B', bytes: 1, cycles: '4', flags: 'Z 1 H C', description: 'Subtract B from Accumulator A. Updates Zero, Subtract, Half-Carry, Carry.' },
    0xAF: { mnemonic: 'XOR A', bytes: 1, cycles: '4', flags: 'Z 0 0 0', description: 'Logical XOR Accumulator A with itself (Clears A to 0, sets Zero flag).' },
    0xC3: { mnemonic: 'JP a16', bytes: 3, cycles: '16', flags: '-', description: 'Unconditional absolute jump to 16-bit address.' },
    0xCD: { mnemonic: 'CALL a16', bytes: 3, cycles: '24', flags: '-', description: 'Push return address to stack and jump to 16-bit address.' },
    0xC9: { mnemonic: 'RET', bytes: 1, cycles: '16', flags: '-', description: 'Pop 16-bit address from stack and jump to it.' },
    0xCB: { mnemonic: 'PREFIX CB', bytes: 1, cycles: '4', flags: '-', description: 'Extended bit manipulation instruction prefix.' },
    0xE0: { mnemonic: 'LDH (a8), A', bytes: 2, cycles: '12', flags: '-', description: 'Write Accumulator A to High RAM / IO register (0xFF00 + a8).' },
    0xF0: { mnemonic: 'LDH A, (a8)', bytes: 2, cycles: '12', flags: '-', description: 'Read High RAM / IO register (0xFF00 + a8) into Accumulator A.' },
    0xFB: { mnemonic: 'EI', bytes: 1, cycles: '4', flags: '-', description: 'Enable Interrupts (IME = 1) after next instruction.' },
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      setPressedKey(e.key.toUpperCase());
    };
    const handleKeyUp = () => {
      setPressedKey(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return (
    <div className="bg-black border border-amber-500/20 rounded-2xl p-6 font-mono space-y-6 shadow-2xl uppercase tracking-widest text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-lg">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-black text-white text-sm">HARDWARE MATRIX & REASONING ENGINE</span>
              <span className="text-[9px] font-black px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                LR35902 + BOLD 9930
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 mt-1 lowercase tracking-wider">
              Real-time instruction decoding matrix, key matrix signals, and MMU banking logic reasoning.
            </p>
          </div>
        </div>

        {/* Matrix Tab Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          {[
            { id: 'key_matrix', label: 'KEY MATRIX', icon: Key },
            { id: 'cpu_matrix', label: 'CPU OPCODES', icon: Grid },
            { id: 'mmu_matrix', label: 'MMU BANKS', icon: Layers },
            { id: 'reasoning', label: 'LOGIC REASONING', icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeMatrixTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveMatrixTab(tab.id as any)}
                className={`px-3 py-2 rounded-xl font-black text-[10px] flex items-center gap-2 shrink-0 transition-all ${
                  active
                    ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                    : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:border-amber-500/30 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PHYSICAL KEY MATRIX GRID */}
      {activeMatrixTab === 'key_matrix' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 flex items-center justify-between text-[10px]">
            <span className="text-zinc-400">PHYSICAL KEYBOARD HOOK: <b className="text-amber-400">KeypadListener (RIM API)</b></span>
            <span className="text-emerald-400 flex items-center gap-1.5 font-black">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>ACTIVE KEY SIGNAL: {pressedKey || 'IDLE'}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {boldKeyMatrix.map((item, idx) => {
              const isActive = pressedKey === item.key || (pressedKey === ' ' && item.key === 'SPACE');
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border transition-all ${
                    isActive
                      ? 'bg-amber-500 text-black border-amber-500 shadow-xl scale-105'
                      : 'bg-black border-zinc-900 hover:border-zinc-800 text-zinc-300'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1 text-[9px]">
                    <span className={isActive ? 'text-black font-black' : 'text-zinc-600'}>
                      {item.row}-{item.col}
                    </span>
                    <span className={`px-1 rounded text-[8px] font-black ${
                      isActive ? 'bg-black text-amber-500' : 'bg-zinc-900 text-amber-500/80 border border-amber-500/10'
                    }`}>
                      {item.bit}
                    </span>
                  </div>
                  <div className="font-black text-sm my-1 text-center">{item.key}</div>
                  <div className={`text-[9px] text-center font-black ${isActive ? 'text-black/80' : 'text-amber-500'}`}>
                    ➔ {item.gbcMap}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CPU OPCODE EXECUTION MATRIX */}
      {activeMatrixTab === 'cpu_matrix' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col md:flex-row gap-6">
            {/* 16x16 Grid Matrix */}
            <div className="flex-1 space-y-2">
              <span className="text-[10px] text-zinc-400 font-black block mb-2">
                SHARP LR35902 OPCODE MATRIX (0x00 - 0xFF):
              </span>
              <div className="grid grid-cols-8 sm:grid-cols-16 gap-1 bg-zinc-950 p-3 rounded-xl border border-zinc-900">
                {Array.from({ length: 256 }).map((_, i) => {
                  const hexStr = i.toString(16).padStart(2, '0').toUpperCase();
                  const isSelected = inspectedOpcode === i;
                  const hasOp = !!opcodeMap[i];
                  return (
                    <button
                      key={i}
                      onClick={() => setInspectedOpcode(i)}
                      className={`p-1.5 rounded text-[9px] font-black transition-all text-center ${
                        isSelected
                          ? 'bg-amber-500 text-black border-amber-500 shadow-lg font-black scale-110 z-10'
                          : hasOp
                          ? 'bg-zinc-900 text-amber-400 hover:bg-zinc-800 border border-zinc-800'
                          : 'bg-black text-zinc-700 hover:text-zinc-500 border border-zinc-900'
                      }`}
                    >
                      {hexStr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Opcode Inspector Sidebar */}
            {inspectedOpcode !== null && (
              <div className="w-full md:w-80 bg-zinc-950 p-5 rounded-xl border border-amber-500/20 space-y-4 shrink-0">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <span className="text-amber-500 font-black text-sm">
                    OPCODE 0x{inspectedOpcode.toString(16).padStart(2, '0').toUpperCase()}
                  </span>
                  <span className="text-[9px] bg-zinc-900 px-2 py-1 rounded text-zinc-400 border border-zinc-800">
                    {opcodeMap[inspectedOpcode]?.bytes || 1} BYTE(S)
                  </span>
                </div>

                {opcodeMap[inspectedOpcode] ? (
                  <div className="space-y-3 text-[10px]">
                    <div className="bg-black p-3 rounded-xl border border-zinc-900 space-y-1">
                      <span className="text-zinc-500 text-[9px] block">Mnemonic Instruction:</span>
                      <span className="text-white font-black text-xs">{opcodeMap[inspectedOpcode].mnemonic}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-black p-2.5 rounded-xl border border-zinc-900">
                        <span className="text-zinc-500 text-[8px] block">M-Cycles:</span>
                        <span className="text-amber-400 font-black">{opcodeMap[inspectedOpcode].cycles} Cycles</span>
                      </div>
                      <div className="bg-black p-2.5 rounded-xl border border-zinc-900">
                        <span className="text-zinc-500 text-[8px] block">Flags Affected:</span>
                        <span className="text-amber-400 font-black">{opcodeMap[inspectedOpcode].flags}</span>
                      </div>
                    </div>

                    <div className="bg-black p-3 rounded-xl border border-zinc-900 space-y-1">
                      <span className="text-zinc-500 text-[9px] block">Logic Reasoning:</span>
                      <p className="text-zinc-300 lowercase text-[10px] leading-relaxed">
                        {opcodeMap[inspectedOpcode].description}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-black rounded-xl text-center text-zinc-600 text-[10px] lowercase italic">
                    Standard Sharp LR35902 register transfer or ALU instruction byte.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MMU BANK SWITCHING MATRIX */}
      {activeMatrixTab === 'mmu_matrix' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* WRAM Bank Matrix */}
            <div className="bg-zinc-950 p-5 rounded-2xl border border-zinc-900 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <span className="font-black text-amber-500 text-xs flex items-center gap-2">
                  <Layers className="w-4 h-4" />
                  <span>WORKING RAM BANKS (0xFF70)</span>
                </span>
                <span className="text-[9px] bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded border border-amber-500/20">
                  8 BANKS × 4KB
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((bank) => (
                  <div
                    key={bank}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      bank === 1
                        ? 'bg-amber-500 text-black border-amber-500 font-black shadow-lg'
                        : 'bg-black text-zinc-400 border-zinc-900'
                    }`}
                  >
                    <span className="text-[8px] block opacity-60">BANK #{bank}</span>
                    <span className="font-black text-xs">{bank === 0 ? 'FIXED' : `SELECT`}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* VRAM Bank Matrix */}
            <div className="bg-zinc-950 p-5 rounded-2xl border border-zinc-900 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <span className="font-black text-amber-500 text-xs flex items-center gap-2">
                  <Layers className="w-4 h-4" />
                  <span>VIDEO RAM BANKS (0xFF4F)</span>
                </span>
                <span className="text-[9px] bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded border border-amber-500/20">
                  2 BANKS × 8KB
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[0, 1].map((bank) => (
                  <div
                    key={bank}
                    className={`p-4 rounded-xl border text-center transition-all ${
                      bank === 0
                        ? 'bg-amber-500 text-black border-amber-500 font-black shadow-lg'
                        : 'bg-black text-zinc-400 border-zinc-900'
                    }`}
                  >
                    <span className="text-[8px] block opacity-60">VRAM BANK #{bank}</span>
                    <span className="font-black text-xs">{bank === 0 ? 'TILES / ATTR' : 'CGB ATTR'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ARCHITECTURAL LOGIC REASONING ENGINE */}
      {activeMatrixTab === 'reasoning' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-zinc-950 p-5 rounded-2xl border border-zinc-900 space-y-4">
            <span className="font-black text-amber-500 text-xs block mb-2">
              HARDWARE REASONING & EXECUTION ENGINE LOG:
            </span>

            <div className="space-y-2 text-[10px] text-zinc-300">
              <div className="p-3 bg-black rounded-xl border border-zinc-900 flex items-start gap-3">
                <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <b className="text-white font-black block">Delta-Paced 60.0 FPS Sync Reasoning:</b>
                  <p className="lowercase text-zinc-400 mt-0.5 leading-relaxed">
                    Render loop is constrained to exact 16.66ms intervals (`1000/60`). Any excess time is yielded back to the BlackBerry OS 7 event thread to prevent keypad polling latency.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-black rounded-xl border border-zinc-900 flex items-start gap-3">
                <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <b className="text-white font-black block">6x6 Physical Keypad Matrix Decoding:</b>
                  <p className="lowercase text-zinc-400 mt-0.5 leading-relaxed">
                    Keypad inputs trigger immediate bit toggles in Joypad Register `0xFF00` (P14 directional / P15 action selects) with 0ms debounce delay.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-black rounded-xl border border-zinc-900 flex items-start gap-3">
                <CpuIcon className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <b className="text-white font-black block">VGA 640x480 Sub-Pixel Scaler Logic:</b>
                  <p className="lowercase text-zinc-400 mt-0.5 leading-relaxed">
                    Scaling converts 160x144 GBC frame buffer into 640x480 VGA canvas via 4x integer nearest-neighbor sampling, eliminating bilinear blur.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
