import React, { useState, useEffect } from 'react';
import { Clock, Battery, BatteryCharging, Sun, Moon, Sunrise, Zap, RefreshCw, FastForward, Play, Pause, ShieldCheck, Download, Upload, AlertTriangle, Layers } from 'lucide-react';
import { GameBoyCore } from '../emulator/gbcCore';

interface RtcAndBatteryStudioProps {
  emulator: GameBoyCore;
}

export const RtcAndBatteryStudio: React.FC<RtcAndBatteryStudioProps> = ({ emulator }) => {
  const [liveTimeStr, setLiveTimeStr] = useState<string>(emulator.rtcEngine.getFormattedTime());
  const [dayNight, setDayNight] = useState(emulator.rtcEngine.getDayNightPhase());
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(emulator.rtcEngine.getTimeMultiplier());
  const [isHalted, setIsHalted] = useState<boolean>(emulator.rtcEngine.battery.isHalted);
  const [batteryVoltage, setBatteryVoltage] = useState<number>(emulator.rtcEngine.battery.buttonCellVoltage);
  const [aaVoltage, setAaVoltage] = useState<number>(emulator.rtcEngine.battery.aaVoltage);
  const [footerHex, setFooterHex] = useState<string>('');

  // Update clock display at 10 Hz
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveTimeStr(emulator.rtcEngine.getFormattedTime());
      setDayNight(emulator.rtcEngine.getDayNightPhase());
      setIsHalted(emulator.rtcEngine.battery.isHalted);

      // Generate footer hex preview
      const footer = emulator.rtcEngine.exportRtcSaveFooter();
      const hex = Array.prototype.map.call(footer, (b: number) => b.toString(16).padStart(2, '0')).join(' ');
      setFooterHex(hex);
    }, 100);

    return () => clearInterval(interval);
  }, [emulator]);

  const handleSyncWithSystem = () => {
    emulator.rtcEngine.syncFromSystemTime();
    setLiveTimeStr(emulator.rtcEngine.getFormattedTime());
    setDayNight(emulator.rtcEngine.getDayNightPhase());
  };

  const handleAdvanceHours = (hours: number) => {
    emulator.rtcEngine.advanceTimeHours(hours);
    setLiveTimeStr(emulator.rtcEngine.getFormattedTime());
    setDayNight(emulator.rtcEngine.getDayNightPhase());
  };

  const handleAdvanceDays = (days: number) => {
    emulator.rtcEngine.advanceTimeDays(days);
    setLiveTimeStr(emulator.rtcEngine.getFormattedTime());
    setDayNight(emulator.rtcEngine.getDayNightPhase());
  };

  const handleMultiplierChange = (mult: number) => {
    setSpeedMultiplier(mult);
    emulator.rtcEngine.setTimeMultiplier(mult);
  };

  const toggleHalt = () => {
    const next = !isHalted;
    setIsHalted(next);
    emulator.rtcEngine.battery.isHalted = next;
  };

  const handleDrainBattery = (volts: number) => {
    const v = Math.max(0, Math.min(3.3, volts));
    setBatteryVoltage(v);
    emulator.rtcEngine.battery.buttonCellVoltage = v;
    emulator.rtcEngine.battery.buttonCellHealthPercent = Math.round((v / 3.0) * 100);
  };

  const live = emulator.rtcEngine.live;
  const latched = emulator.rtcEngine.latched;

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-6 text-zinc-200">
      
      {/* Header Banner */}
      <div className="bg-zinc-950 border border-amber-500/20 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-2 text-amber-500 font-black text-xs uppercase tracking-widest mb-1.5">
            <Clock className="w-4 h-4" />
            <span>MBC3 / MBC30 / HUC-3 HARDWARE REAL-TIME CLOCK</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight">
            RTC & BUTTON CELL BATTERY SUBSYSTEM
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl leading-relaxed">
            Authentic Game Boy Color MBC3 Real-Time Clock quartz crystal emulation. Synchronizes in-game Day/Night cycles for Pokémon Gold/Silver/Crystal, Harvest Moon GB, and cartridges with CR2025/CR2032 battery backup.
          </p>
        </div>

        {/* Day/Night Badge */}
        <div 
          className="px-5 py-3 rounded-xl border flex items-center gap-3 shrink-0 shadow-lg"
          style={{ backgroundColor: `${dayNight.color}15`, borderColor: `${dayNight.color}50` }}
        >
          <span className="text-2xl">{dayNight.icon}</span>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider block" style={{ color: dayNight.color }}>
              POKÉMON TIME PHASE
            </span>
            <span className="text-sm font-bold text-white">
              {dayNight.description}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Live Clock & Day/Night Controls */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Live Clock Display Card */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Live In-Game RTC Quartz Oscillator
              </span>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase ${isHalted ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'}`}>
                  {isHalted ? 'HALTED (DH BIT 6)' : 'OSCILLATOR ACTIVE (32.768 kHz)'}
                </span>
              </div>
            </div>

            {/* Big Digital Clock */}
            <div className="bg-black/80 border border-zinc-800 rounded-xl p-6 text-center shadow-inner my-2">
              <div className="text-4xl sm:text-5xl font-mono font-black text-amber-400 tracking-wider">
                {liveTimeStr}
              </div>
              <div className="text-[11px] text-zinc-500 font-mono mt-2">
                MBC3 Latch State: {emulator.rtcEngine.isLatched ? 'LATCHED (0x6000=0x01)' : 'LIVE PASS-THROUGH'} | Rate: {speedMultiplier}x Speed
              </div>
            </div>

            {/* Quick Time Warp Action Buttons */}
            <div className="mt-5 space-y-3">
              <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                Pokémon Day/Night Fast-Forward & Warp
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => handleAdvanceHours(1)}
                  className="px-3 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 rounded-xl text-xs font-bold text-zinc-200 flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <FastForward className="w-3.5 h-3.5 text-amber-500" />
                  +1 Hour
                </button>
                <button
                  onClick={() => handleAdvanceHours(6)}
                  className="px-3 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 rounded-xl text-xs font-bold text-zinc-200 flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <Sunrise className="w-3.5 h-3.5 text-amber-400" />
                  +6 Hours
                </button>
                <button
                  onClick={() => handleAdvanceHours(12)}
                  className="px-3 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 rounded-xl text-xs font-bold text-zinc-200 flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <Moon className="w-3.5 h-3.5 text-purple-400" />
                  +12h (Flip)
                </button>
                <button
                  onClick={() => handleAdvanceDays(1)}
                  className="px-3 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 rounded-xl text-xs font-bold text-zinc-200 flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <Sun className="w-3.5 h-3.5 text-yellow-400" />
                  +1 Day
                </button>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={handleSyncWithSystem}
                  className="flex-1 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <RefreshCw className="w-4 h-4" />
                  SYNC WITH SYSTEM WALL CLOCK
                </button>
                <button
                  onClick={toggleHalt}
                  className={`px-4 py-2.5 font-black text-xs rounded-xl flex items-center gap-2 border transition-all active:scale-95 ${isHalted ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : 'bg-red-500/20 text-red-400 border-red-500/40'}`}
                >
                  {isHalted ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {isHalted ? 'RESUME RTC' : 'HALT RTC (DH BIT 6)'}
                </button>
              </div>
            </div>

            {/* Speed Multiplier */}
            <div className="mt-5 pt-4 border-t border-zinc-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  RTC Speed Clock Multiplier: {speedMultiplier}x
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">
                  {speedMultiplier === 1 ? 'Real-Time (1 sec = 1 sec)' : `${speedMultiplier}x Accelerated Clock`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 5, 10, 50].map(m => (
                  <button
                    key={m}
                    onClick={() => handleMultiplierChange(m)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${speedMultiplier === m ? 'bg-amber-500 text-black border-amber-400' : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800'}`}
                  >
                    {m}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* MBC3 RTC Register Table */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-500" />
              MBC3 RTC Register Map (0x08 - 0x0C)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500 uppercase text-[10px]">
                    <th className="pb-2">Port</th>
                    <th className="pb-2">Register</th>
                    <th className="pb-2">Live Value</th>
                    <th className="pb-2">Latched Value</th>
                    <th className="pb-2">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900 text-zinc-300">
                  <tr>
                    <td className="py-2.5 text-amber-400 font-bold">0x08</td>
                    <td className="py-2.5 font-bold">RTC S</td>
                    <td className="py-2.5 font-black text-white">{live.seconds}s</td>
                    <td className="py-2.5 text-zinc-400">{latched.seconds}s</td>
                    <td className="py-2.5 text-zinc-500">Seconds (0 - 59)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-amber-400 font-bold">0x09</td>
                    <td className="py-2.5 font-bold">RTC M</td>
                    <td className="py-2.5 font-black text-white">{live.minutes}m</td>
                    <td className="py-2.5 text-zinc-400">{latched.minutes}m</td>
                    <td className="py-2.5 text-zinc-500">Minutes (0 - 59)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-amber-400 font-bold">0x0A</td>
                    <td className="py-2.5 font-bold">RTC H</td>
                    <td className="py-2.5 font-black text-white">{live.hours}h</td>
                    <td className="py-2.5 text-zinc-400">{latched.hours}h</td>
                    <td className="py-2.5 text-zinc-500">Hours (0 - 23)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-amber-400 font-bold">0x0B</td>
                    <td className="py-2.5 font-bold">RTC DL</td>
                    <td className="py-2.5 font-black text-white">0x{live.daysLow.toString(16).padStart(2, '0').toUpperCase()}</td>
                    <td className="py-2.5 text-zinc-400">0x{latched.daysLow.toString(16).padStart(2, '0').toUpperCase()}</td>
                    <td className="py-2.5 text-zinc-500">Day Counter (Lower 8 bits)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-amber-400 font-bold">0x0C</td>
                    <td className="py-2.5 font-bold">RTC DH</td>
                    <td className="py-2.5 font-black text-white">0x{live.daysHigh.toString(16).padStart(2, '0').toUpperCase()}</td>
                    <td className="py-2.5 text-zinc-400">0x{latched.daysHigh.toString(16).padStart(2, '0').toUpperCase()}</td>
                    <td className="py-2.5 text-zinc-500">Day Bit 8, Halt (bit 6), Carry (bit 7)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Battery Telemetry & Save Footer Inspection */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Cartridge Battery Telemetry Card */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4 flex items-center gap-2">
              <Battery className="w-4 h-4 text-emerald-400" />
              Cartridge & Hardware Battery Telemetry
            </h3>

            {/* CR2025 Button Cell */}
            <div className="p-4 bg-zinc-900/80 border border-zinc-800 rounded-xl space-y-3 mb-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider block">
                    NVRAM BACKUP COIN CELL
                  </span>
                  <span className="text-sm font-bold text-white">
                    CR2025 3.0V Lithium Battery
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${batteryVoltage > 2.8 ? 'bg-emerald-500/20 text-emerald-400' : batteryVoltage > 2.0 ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'}`}>
                  {batteryVoltage.toFixed(2)}V
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-zinc-950 rounded-full h-2 overflow-hidden border border-zinc-800">
                <div 
                  className={`h-full transition-all duration-300 ${batteryVoltage > 2.8 ? 'bg-emerald-500' : batteryVoltage > 2.0 ? 'bg-amber-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(100, Math.max(0, (batteryVoltage / 3.0) * 100))}%` }}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => handleDrainBattery(3.08)}
                  className="flex-1 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-300 rounded-lg border border-zinc-700"
                >
                  Fresh Cell (3.08V)
                </button>
                <button
                  onClick={() => handleDrainBattery(2.45)}
                  className="flex-1 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-amber-400 rounded-lg border border-zinc-700"
                >
                  Low Cell (2.45V)
                </button>
                <button
                  onClick={() => handleDrainBattery(0.0)}
                  className="flex-1 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-red-400 rounded-lg border border-zinc-700"
                >
                  Dead Cell (0.0V)
                </button>
              </div>
            </div>

            {/* Dual AA Battery for GBC */}
            <div className="p-4 bg-zinc-900/80 border border-zinc-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider block">
                    GBC CONSOLE HARDWARE POWER
                  </span>
                  <span className="text-sm font-bold text-white">
                    2x AA Alkaline Batteries
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-400">
                  {aaVoltage.toFixed(2)}V (95%)
                </span>
              </div>

              <div className="w-full bg-zinc-950 rounded-full h-2 overflow-hidden border border-zinc-800">
                <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: '95%' }} />
              </div>
            </div>
          </div>

          {/* Standard 48-Byte VBA/Gambatte RTC Save Footer */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-500" />
                VBA / Gambatte .SAV RTC Binary Footer
              </h3>
              <span className="text-[10px] font-mono text-zinc-500">48 Bytes Standard</span>
            </div>
            
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              When saving battery SRAM, JavaBoyChimera appends standard 48-byte VBA/BGB/Gambatte RTC descriptors (live registers, latched registers, and Unix epoch seconds) to preserve Pokémon clock continuity across desktop emulators.
            </p>

            <div className="bg-black/90 p-3.5 rounded-xl border border-zinc-800 font-mono text-[10px] text-amber-300 break-all leading-relaxed select-all">
              {footerHex || '00 00 00 00 ...'}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
