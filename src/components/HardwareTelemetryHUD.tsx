import React, { useEffect, useState } from 'react';
import { GameBoyCore } from '../emulator/gbcCore';
import { Cpu, Activity, Zap, HardDrive, Eye } from 'lucide-react';

interface Props {
  emulator: GameBoyCore;
  fps: number;
}

export const HardwareTelemetryHUD: React.FC<Props> = ({ emulator, fps }) => {
  const [telemetry, setTelemetry] = useState({
    pc: '0x0100',
    sp: '0xFFFE',
    af: '0x01B0',
    bc: '0x0013',
    de: '0x00D8',
    hl: '0x014D',
    ly: 0,
    romBank: 1,
    ramBank: 0,
    vramBank: 0,
    wramBank: 1,
    mbc: 'MBC1',
    isCGB: true,
    ime: true,
    skipRate: 0,
    autoLevel: 0
  });

  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!emulator) return;
      
      const stats = emulator.getFrameSkipStats();
      const afVal = ((emulator.a & 0xFF) << 8) | (emulator.f & 0xFF);
      const bcVal = ((emulator.b & 0xFF) << 8) | (emulator.c & 0xFF);
      const deVal = ((emulator.d & 0xFF) << 8) | (emulator.e & 0xFF);
      const hlVal = ((emulator.h & 0xFF) << 8) | (emulator.l & 0xFF);

      let mbcName = 'ROM ONLY';
      if (emulator.mbcType === 1) mbcName = 'MBC1';
      else if (emulator.mbcType === 3) mbcName = 'MBC3+RTC';
      else if (emulator.mbcType === 5) mbcName = 'MBC5';

      setTelemetry({
        pc: '0x' + (emulator.pc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
        sp: '0x' + (emulator.sp & 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
        af: '0x' + (afVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
        bc: '0x' + (bcVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
        de: '0x' + (deVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
        hl: '0x' + (hlVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
        ly: emulator.memory[0xFF44] || 0,
        romBank: emulator.romBank,
        ramBank: emulator.ramBank,
        vramBank: emulator.vramBank,
        wramBank: emulator.wramBank,
        mbc: mbcName,
        isCGB: emulator.isCGB,
        ime: emulator.ime,
        skipRate: stats.skipRatePercent,
        autoLevel: stats.autoLevel
      });
    }, 250);

    return () => clearInterval(interval);
  }, [emulator]);

  // Decode Z, N, H, C flags from F register
  const fReg = emulator ? emulator.f : 0;
  const flagZ = (fReg & 0x80) !== 0;
  const flagN = (fReg & 0x40) !== 0;
  const flagH = (fReg & 0x20) !== 0;
  const flagC = (fReg & 0x10) !== 0;

  return (
    <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/10 space-y-3 font-mono text-[10px] uppercase tracking-widest shadow-xl">
      <div className="flex items-center justify-between border-b border-amber-500/5 pb-2">
        <div className="flex items-center gap-1.5 font-black text-amber-500">
          <Cpu className="w-3.5 h-3.5" />
          <span>HARDWARE REGISTERS & VRAM HUD</span>
        </div>
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-[9px] text-zinc-600 hover:text-amber-500 transition-colors font-black"
        >
          {isExpanded ? 'COLLAPSE' : 'EXPAND'}
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3">
          {/* CPU Primary Registers */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="p-2 bg-black rounded-xl border border-zinc-900">
              <span className="text-[8px] text-zinc-600 block font-black">PC (PTR)</span>
              <span className="text-amber-500 font-black">{telemetry.pc}</span>
            </div>
            <div className="p-2 bg-black rounded-xl border border-zinc-900">
              <span className="text-[8px] text-zinc-600 block font-black">SP (STACK)</span>
              <span className="text-zinc-300 font-black">{telemetry.sp}</span>
            </div>
            <div className="p-2 bg-black rounded-xl border border-zinc-900">
              <span className="text-[8px] text-zinc-600 block font-black">AF (ACC/F)</span>
              <span className="text-amber-500 font-black">{telemetry.af}</span>
            </div>

            <div className="p-2 bg-black rounded-xl border border-zinc-900">
              <span className="text-[8px] text-zinc-600 block font-black">BC REG</span>
              <span className="text-zinc-400 font-black">{telemetry.bc}</span>
            </div>
            <div className="p-2 bg-black rounded-xl border border-zinc-900">
              <span className="text-[8px] text-zinc-600 block font-black">DE REG</span>
              <span className="text-zinc-400 font-black">{telemetry.de}</span>
            </div>
            <div className="p-2 bg-black rounded-xl border border-zinc-900">
              <span className="text-[8px] text-zinc-600 block font-black">HL REG</span>
              <span className="text-zinc-400 font-black">{telemetry.hl}</span>
            </div>
          </div>

          {/* Flags Register (Z, N, H, C) */}
          <div className="p-2 bg-black rounded-xl border border-zinc-900 flex items-center justify-between">
            <span className="text-[8px] text-zinc-600 font-black">FLAGS:</span>
            <div className="flex items-center space-x-2 font-black text-[9px]">
              <span className={flagZ ? 'text-amber-500' : 'text-zinc-700'}>Z:{flagZ ? '1' : '0'}</span>
              <span className={flagN ? 'text-amber-500' : 'text-zinc-700'}>N:{flagN ? '1' : '0'}</span>
              <span className={flagH ? 'text-amber-500' : 'text-zinc-700'}>H:{flagH ? '1' : '0'}</span>
              <span className={flagC ? 'text-amber-500' : 'text-zinc-700'}>C:{flagC ? '1' : '0'}</span>
              <span className={telemetry.ime ? 'text-emerald-500' : 'text-red-500'}>IME:{telemetry.ime ? 'ON' : 'OFF'}</span>
            </div>
          </div>

          {/* Memory Banking Architecture */}
          <div className="grid grid-cols-2 gap-1.5 text-[9px]">
            <div className="p-2 bg-black rounded-xl border border-zinc-900 flex items-center justify-between">
              <span className="text-zinc-600 font-black">ROM BANK:</span>
              <span className="text-amber-500 font-black">#{telemetry.romBank} ({telemetry.mbc})</span>
            </div>
            <div className="p-2 bg-black rounded-xl border border-zinc-900 flex items-center justify-between">
              <span className="text-zinc-600 font-black">RAM BANK:</span>
              <span className="text-zinc-300 font-black">#{telemetry.ramBank}</span>
            </div>
            <div className="p-2 bg-black rounded-xl border border-zinc-900 flex items-center justify-between">
              <span className="text-zinc-600 font-black">VRAM BANK:</span>
              <span className="text-amber-500 font-black">BANK {telemetry.vramBank} (8KB)</span>
            </div>
            <div className="p-2 bg-black rounded-xl border border-zinc-900 flex items-center justify-between">
              <span className="text-zinc-600 font-black">WRAM BANK:</span>
              <span className="text-zinc-300 font-black">BANK {telemetry.wramBank} (4KB)</span>
            </div>
          </div>

          {/* Real-time Hardware Clock & Sync */}
          <div className="p-2.5 bg-black rounded-xl border border-amber-500/10 flex items-center justify-between text-[9px]">
            <div className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
              <span className="text-zinc-400 font-black">PPU SCANLINE (LY): {telemetry.ly}/153</span>
            </div>
            <span className="text-amber-500 font-black">{fps} FPS • {telemetry.skipRate}% SKIP</span>
          </div>
        </div>
      )}
    </div>
  );
};
