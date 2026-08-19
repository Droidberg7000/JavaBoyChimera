import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Layers, 
  Flame, 
  Activity, 
  Zap, 
  CheckCircle2, 
  Download, 
  Terminal, 
  Sliders, 
  Database, 
  Play, 
  Sparkles, 
  FileCode, 
  DollarSign, 
  ExternalLink,
  ShieldAlert,
  HelpCircle
} from 'lucide-react';
import { n64ExpansionPakInstance, ExpansionPakState, RdramChipInfo, ExpansionPakBomItem } from '../emulator/hardware/n64ExpansionPakEngine';
import { GameBoyCore } from '../emulator/gbcCore';

interface Props {
  emulator: GameBoyCore;
}

export const N64ExpansionPakStudio: React.FC<Props> = ({ emulator }) => {
  const [state, setState] = useState<ExpansionPakState>({ ...n64ExpansionPakInstance.state });
  const [activeSubTab, setActiveSubTab] = useState<'pcb' | 'memory' | 'bom' | 'games'>('pcb');
  const [cliOutput, setCliOutput] = useState<string>('');

  useEffect(() => {
    const unsub = n64ExpansionPakInstance.subscribe(() => {
      setState({ ...n64ExpansionPakInstance.state });
    });
    return () => unsub();
  }, []);

  const handleToggle = () => {
    n64ExpansionPakInstance.toggleExpansionPak();
  };

  const handleRunRamTest = () => {
    n64ExpansionPakInstance.runMarchCTest();
  };

  const handleChipSelect = (chip: string) => {
    n64ExpansionPakInstance.setRdramChip(chip);
  };

  const totalBomCost = n64ExpansionPakInstance.billOfMaterials.reduce((sum, item) => sum + (item.estimatedCostUsd * item.quantity), 0);

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-6 text-zinc-200">
      
      {/* Header Banner */}
      <div className="bg-zinc-950 border border-red-500/20 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-2 text-red-500 font-black text-xs uppercase tracking-widest mb-1.5">
            <Cpu className="w-4 h-4" />
            <span>OPEN-SOURCE HARDWARE RECREATION // MASON STOOKSBURY</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-2">
            <span>N64 EXPANSION PAK (NUS-EXP-01) & 8MB RDRAM STUDIO</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-red-500/20 text-red-400 border border-red-500/30">
              KiCad 8.0 / 9.0
            </span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-3xl leading-relaxed">
            Open-source 4MB RDRAM memory upgrade recreation featuring 500MHz 9-bit Rambus channel architecture, 1.2mm ENIG gold finger edge connector, and thermal heatsink modeling.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleToggle}
            className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase transition-all shadow-lg flex items-center gap-2 ${
              state.isInstalled
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/20'
                : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <div className={`w-2.5 h-2.5 rounded-full ${state.isInstalled ? 'bg-white animate-pulse' : 'bg-zinc-600'}`} />
            <span>{state.isInstalled ? '8MB EXPANSION ACTIVE' : '4MB JUMPER PAK'}</span>
          </button>

          <button
            onClick={() => setCliOutput(cliOutput ? '' : n64ExpansionPakInstance.getDiagnosticsInfo())}
            className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold"
            title="Diagnostics"
          >
            <Terminal className="w-4 h-4 text-red-400" />
          </button>
        </div>
      </div>

      {/* Diagnostics Terminal Popover */}
      {cliOutput && (
        <div className="bg-black/95 border border-red-500/40 rounded-2xl p-4 font-mono text-xs text-zinc-300 space-y-2 shadow-2xl">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <span className="text-red-400 font-bold uppercase tracking-wider flex items-center gap-2">
              <Terminal className="w-4 h-4 text-red-500" />
              N64 RDRAM Hardware Diagnostics Readout
            </span>
            <button onClick={() => setCliOutput('')} className="text-zinc-500 hover:text-zinc-300">
              [CLOSE]
            </button>
          </div>
          <pre className="overflow-x-auto max-h-52 text-[11px] leading-relaxed text-zinc-300">
            {cliOutput}
          </pre>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center space-x-2 border-b border-zinc-800 pb-3">
        {[
          { id: 'pcb', label: 'PCB & 3D HOUSING', icon: Layers },
          { id: 'memory', label: 'RDRAM 8MB MEMORY MAP', icon: Database },
          { id: 'bom', label: 'KiCad BILL OF MATERIALS', icon: DollarSign },
          { id: 'games', label: 'ENHANCED GAMES LIST', icon: Sparkles }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                isActive
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40 shadow-md'
                  : 'bg-zinc-950 text-zinc-500 hover:text-zinc-300 border border-zinc-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: PCB & 3D HOUSING SCHEMATIC VIEW                                */}
      {/* ========================================================================= */}
      {activeSubTab === 'pcb' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Housing Graphic (5 Cols) */}
          <div className="lg:col-span-5 bg-zinc-950 border border-zinc-800 rounded-3xl p-5 shadow-xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
              <Layers className="w-4 h-4 text-red-500" />
              NUS-EXP-01 Enclosure Model
            </span>

            {/* Simulated 3D Red Enclosure */}
            <div className="relative w-full h-56 bg-black rounded-2xl border border-zinc-800 flex flex-col items-center justify-center p-4 overflow-hidden">
              {/* Expansion Red Top Vent Lid */}
              <div className={`w-44 h-28 rounded-2xl border-4 transition-all flex flex-col items-center justify-center space-y-1.5 shadow-2xl ${
                state.isInstalled 
                  ? 'bg-red-700 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.4)]' 
                  : 'bg-zinc-800 border-zinc-700'
              }`}>
                {/* Vent Grill Cutouts */}
                <div className="flex space-x-1">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="w-1.5 h-6 bg-black/70 rounded-full" />
                  ))}
                </div>
                <span className="text-[10px] font-black tracking-widest text-white uppercase">
                  {state.isInstalled ? 'EXPANSION PAK' : 'JUMPER PAK'}
                </span>
                <span className="text-[8px] font-mono text-white/80">NUS-EXP-01 // 4MB RDRAM</span>
              </div>

              {/* Gold Edge Connector Contacts (J1) */}
              <div className="w-32 h-6 mt-3 bg-zinc-900 rounded-b-lg border-x-2 border-b-2 border-amber-500/80 flex items-center justify-around px-2">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(pin => (
                  <div key={pin} className="w-1 h-3 bg-amber-400 rounded-sm shadow-[0_0_4px_#F59E0B]" />
                ))}
              </div>
              <span className="text-[9px] font-mono text-zinc-500 mt-1">36-Pin 0.8mm ENIG Gold Finger Contacts</span>
            </div>

            {/* Selected IC Chip Selector */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                Installed RDRAM IC
              </span>
              <div className="space-y-1">
                {n64ExpansionPakInstance.supportedChips.map((chip) => (
                  <button
                    key={chip.partNumber}
                    onClick={() => handleChipSelect(`${chip.manufacturer} ${chip.partNumber}`)}
                    className={`w-full p-2 rounded-xl border text-left text-xs font-mono flex items-center justify-between transition-all ${
                      state.selectedChip.includes(chip.partNumber)
                        ? 'bg-red-500/20 border-red-500 text-white'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-red-400">{chip.partNumber}</span>
                      <span className="text-[10px] text-zinc-500 ml-2">({chip.manufacturer})</span>
                    </div>
                    <span className="text-[10px] text-emerald-400">500 MHz 9-bit</span>
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* PCB Technical Specs (7 Cols) */}
          <div className="lg:col-span-7 bg-zinc-950 border border-zinc-800 rounded-3xl p-5 shadow-xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-red-500" />
              KiCad 8.0 / 9.0 PCB Manufacturing Specifications
            </span>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 bg-black rounded-xl border border-zinc-800 space-y-1">
                <span className="text-zinc-500 text-[10px]">PCB THICKNESS</span>
                <p className="text-white font-bold text-sm">1.2 mm FR4 TG150</p>
                <span className="text-[9px] text-amber-400">Mandatory for N64 Slot</span>
              </div>

              <div className="p-3 bg-black rounded-xl border border-zinc-800 space-y-1">
                <span className="text-zinc-500 text-[10px]">EDGE PLATING</span>
                <p className="text-white font-bold text-sm">ENIG 30u" Hard Gold</p>
                <span className="text-[9px] text-emerald-400">Beveled Edge 30°</span>
              </div>

              <div className="p-3 bg-black rounded-xl border border-zinc-800 space-y-1">
                <span className="text-zinc-500 text-[10px]">RAMBUS BUS SPEED</span>
                <p className="text-white font-bold text-sm">500.0 MHz Direct</p>
                <span className="text-[9px] text-zinc-400">9-bit (8 data + 1 parity)</span>
              </div>

              <div className="p-3 bg-black rounded-xl border border-zinc-800 space-y-1">
                <span className="text-zinc-500 text-[10px]">THERMAL DISSIPATION</span>
                <p className="text-white font-bold text-sm">{state.rdramTemperatureC} °C</p>
                <span className="text-[9px] text-red-400">Extruded Heatsink Active</span>
              </div>
            </div>

            {/* March C- Test Runner */}
            <div className="p-4 bg-zinc-900/80 rounded-2xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-red-500" />
                  March C- Comprehensive RDRAM Test
                </span>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                  state.ramTestStatus === 'PASSED' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                  state.ramTestStatus === 'TESTING' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse' :
                  'bg-zinc-800 text-zinc-400'
                }`}>
                  {state.ramTestStatus} {state.ramTestProgress > 0 && `(${state.ramTestProgress}%)`}
                </span>
              </div>

              <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-red-500 h-full transition-all duration-150"
                  style={{ width: `${state.ramTestProgress}%` }}
                />
              </div>

              <button
                onClick={handleRunRamTest}
                disabled={state.ramTestStatus === 'TESTING'}
                className="w-full py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all"
              >
                RUN RDRAM MEMORY PATTERN TEST
              </button>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: MEMORY MAP & 8MB RDRAM CONTROLLER                              */}
      {/* ========================================================================= */}
      {activeSubTab === 'memory' && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 shadow-xl space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <Database className="w-4 h-4 text-red-500" />
            N64 RDRAM Memory Map & Addressing Allocation
          </span>

          <div className="space-y-3 font-mono text-xs">
            {/* Segment 1: Base 4MB */}
            <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 space-y-1">
              <div className="flex justify-between items-center text-emerald-400 font-bold">
                <span>0x80000000 - 0x803FFFFF</span>
                <span>BASE RDRAM (4MB)</span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Direct cached memory segment allocated for standard N64 game engines, sound buffers, display lists, and game code.
              </p>
            </div>

            {/* Segment 2: Expansion 4MB */}
            <div className={`p-3 rounded-xl border space-y-1 transition-all ${
              state.isInstalled 
                ? 'bg-red-950/40 border-red-500/50 text-white' 
                : 'bg-zinc-900/40 border-zinc-800 text-zinc-600'
            }`}>
              <div className="flex justify-between items-center font-bold">
                <span className={state.isInstalled ? 'text-red-400' : 'text-zinc-600'}>0x80400000 - 0x807FFFFF</span>
                <span>{state.isInstalled ? 'NUS-EXP-01 EXPANSION RDRAM (4MB ACTIVE)' : 'EXPANSION RDRAM (DISABLED / NOT INSTALLED)'}</span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Unlocked by NUS-EXP-01. Enables high-resolution 640x480 framebuffers, uncompressed textures, and complex AI state trees.
              </p>
            </div>

            {/* Segment 3: Hardware Registers */}
            <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 space-y-1">
              <div className="flex justify-between items-center text-amber-400 font-bold">
                <span>0xA4000000 - 0xA4001FFF</span>
                <span>SP DMEM / IMEM & RAMBUS REGISTERS</span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Reality Signal Processor (RSP) Direct Memory, Instruction Memory, and Rambus ASIC Cell (RAC) configuration registers.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: BILL OF MATERIALS (BOM) & KICAD PROJECT                        */}
      {/* ========================================================================= */}
      {activeSubTab === 'bom' && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-red-500" />
              Bill of Materials (BOM) - Total Est. Cost: ${totalBomCost.toFixed(2)} USD
            </span>
            <span className="text-[10px] font-mono text-zinc-500">7 Line Items</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 text-[10px]">
                  <th className="py-2">DES</th>
                  <th className="py-2">DESCRIPTION</th>
                  <th className="py-2">FOOTPRINT</th>
                  <th className="py-2">QTY</th>
                  <th className="py-2 text-right">UNIT PRICE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {n64ExpansionPakInstance.billOfMaterials.map((item) => (
                  <tr key={item.designator} className="text-zinc-300 hover:bg-zinc-900/50">
                    <td className="py-2.5 font-bold text-red-400">{item.designator}</td>
                    <td className="py-2.5">{item.description}</td>
                    <td className="py-2.5 text-zinc-500 text-[10px]">{item.footprint}</td>
                    <td className="py-2.5 font-bold">{item.quantity}</td>
                    <td className="py-2.5 text-right font-bold text-emerald-400">${item.estimatedCostUsd.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: ENHANCED GAMES LIST                                            */}
      {/* ========================================================================= */}
      {activeSubTab === 'games' && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 shadow-xl space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-red-500" />
            N64 Games with Expansion Pak Enhancements
          </span>

          <div className="space-y-2 font-mono text-xs">
            {n64ExpansionPakInstance.enhancedGamesList.map((g) => (
              <div key={g.title} className="p-3 bg-black rounded-xl border border-zinc-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white text-sm">{g.title}</span>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{g.feature}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                  g.requiresExpansion 
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}>
                  {g.requiresExpansion ? 'REQUIRED' : 'OPTIONAL 640x480'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
