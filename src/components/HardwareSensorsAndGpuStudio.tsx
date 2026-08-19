import React, { useState, useEffect } from 'react';
import { 
  Headphones, 
  Volume2, 
  VolumeX, 
  Sun, 
  Moon, 
  Compass, 
  Layers, 
  Zap, 
  Activity, 
  Cpu, 
  Sliders, 
  Rotate3d, 
  ShieldCheck, 
  Eye, 
  Radio, 
  Smartphone, 
  Play, 
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Move,
  Flame,
  Terminal,
  Grid
} from 'lucide-react';
import { hardwareManager, HardwareState } from '../emulator/hardware/BlackBerryHardwareManager';
import { gpuEngineInstance, GpuBackend, ShaderPreset } from '../emulator/graphics/gpuAccelerationEngine';
import { GameBoyCore } from '../emulator/gbcCore';

interface Props {
  emulator: GameBoyCore;
}

export const HardwareSensorsAndGpuStudio: React.FC<Props> = ({ emulator }) => {
  const [hwState, setHwState] = useState<HardwareState>(() => hardwareManager.getState());
  const [gpuBackend, setGpuBackend] = useState<GpuBackend>(gpuEngineInstance.activeBackend);
  const [gpuShader, setGpuShader] = useState<ShaderPreset>(gpuEngineInstance.activeShader);
  const [scanlineVal, setScanlineVal] = useState<number>(gpuEngineInstance.scanlineIntensity);
  const [lcdGridVal, setLcdGridVal] = useState<number>(gpuEngineInstance.lcdGridIntensity);
  const [vibrancyVal, setVibrancyVal] = useState<number>(gpuEngineInstance.colorVibrancy);
  
  const [benchResults, setBenchResults] = useState<{ fps: number; durationMs: number; throughputMpps: number } | null>(null);
  const [diagOutput, setDiagOutput] = useState<string>('');
  const [activeDiagTab, setActiveDiagTab] = useState<'glx' | 'vulkan' | 'cl'>('glx');

  useEffect(() => {
    const unsub = hardwareManager.subscribe((state) => {
      setHwState(state);
    });
    return () => unsub();
  }, []);

  const handleToggleHeadphone = () => {
    hardwareManager.setHeadphonePlugged(!hwState.headphone.isPlugged, hwState.headphone.impedanceOhms);
  };

  const handleSetImpedance = (imp: number) => {
    hardwareManager.setHeadphonePlugged(hwState.headphone.isPlugged, imp);
  };

  const handleInlineClick = () => {
    hardwareManager.triggerInlineHeadsetClick();
  };

  const handleToggleHolster = () => {
    hardwareManager.setHolster(!hwState.sensors.isHolstered);
  };

  const handleTiltChange = (x: number, y: number) => {
    hardwareManager.setTilt(x, y);
  };

  const handleLuxChange = (lux: number) => {
    hardwareManager.setAmbientLux(lux);
  };

  const handleProximityChange = (dist: number) => {
    hardwareManager.setProximity(dist);
  };

  const handleSolarChange = (level: number) => {
    hardwareManager.setSolarIntensity(level);
  };

  const handleSwitchGpuBackend = (b: GpuBackend) => {
    setGpuBackend(b);
    gpuEngineInstance.setBackend(b);
  };

  const handleSwitchShader = (s: ShaderPreset) => {
    setGpuShader(s);
    gpuEngineInstance.setShader(s);
  };

  const handleRunBenchmark = () => {
    const res = gpuEngineInstance.runGpuBenchmark(1500);
    setBenchResults(res);
  };

  const handleShowDiag = (type: 'glx' | 'vulkan' | 'cl') => {
    setActiveDiagTab(type);
    if (type === 'glx') setDiagOutput(gpuEngineInstance.getGlxInfo());
    if (type === 'vulkan') setDiagOutput(gpuEngineInstance.getVulkanInfo());
    if (type === 'cl') setDiagOutput(gpuEngineInstance.getClInfo());
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 space-y-6 text-zinc-200">
      
      {/* Header Banner */}
      <div className="bg-zinc-950 border border-amber-500/20 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-2 text-amber-500 font-black text-xs uppercase tracking-widest mb-1.5">
            <Radio className="w-4 h-4" />
            <span>BLACKBERRY HARDWARE & GPU ACCELERATION MATRIX</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight">
            HARDWARE PORTS, SENSORS & VULKAN / OPENGL / OPENCL ENGINE
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-3xl leading-relaxed">
            3.5mm Headphone Jack audio router, Hall effect holster magnetometer, 3-Axis accelerometer tilt controls (Kirby / Yoshi), ALS backlight, and WebGL 2.0 / Vulkan WebGPU / OpenCL GPGPU shaders.
          </p>
        </div>

        {/* Quick Diagnostics Actions */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleShowDiag('glx')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${activeDiagTab === 'glx' && diagOutput ? 'bg-amber-500 text-black shadow-lg' : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
          >
            glxinfo (OpenGL)
          </button>
          <button
            onClick={() => handleShowDiag('vulkan')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${activeDiagTab === 'vulkan' && diagOutput ? 'bg-amber-500 text-black shadow-lg' : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
          >
            vulkaninfo
          </button>
          <button
            onClick={() => handleShowDiag('cl')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${activeDiagTab === 'cl' && diagOutput ? 'bg-amber-500 text-black shadow-lg' : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
          >
            clinfo (OpenCL)
          </button>
        </div>
      </div>

      {/* Diagnostics Terminal Output Modal / View */}
      {diagOutput && (
        <div className="bg-black/95 border border-amber-500/40 rounded-2xl p-4 font-mono text-xs text-zinc-300 space-y-2 shadow-2xl relative">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <span className="text-amber-400 font-bold uppercase tracking-wider flex items-center gap-2">
              <Terminal className="w-4 h-4 text-amber-500" />
              CLI Graphics & Compute Diagnostics: {activeDiagTab.toUpperCase()}
            </span>
            <button
              onClick={() => setDiagOutput('')}
              className="text-[10px] text-zinc-500 hover:text-zinc-300 uppercase font-bold"
            >
              [CLOSE]
            </button>
          </div>
          <pre className="overflow-x-auto max-h-60 text-[11px] leading-relaxed text-zinc-300">
            {diagOutput}
          </pre>
        </div>
      )}

      {/* Main Multi-Column Hardware Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ========================================================================= */}
        {/* SECTION 1: 3.5MM HEADPHONE JACK & PHYSICAL HARDWARE BUTTONS (4 COLS)     */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 space-y-6">

          {/* 3.5mm Headphone Jack Controller */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <Headphones className="w-4 h-4 text-amber-500" />
                3.5mm Stereo Headphone Port
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${hwState.headphone.isPlugged ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-500'}`}>
                {hwState.headphone.isPlugged ? 'PLUGGED IN' : 'DISCONNECTED'}
              </span>
            </div>

            {/* Plug / Unplug Button */}
            <button
              onClick={handleToggleHeadphone}
              className={`w-full py-2.5 rounded-xl font-black text-xs uppercase flex items-center justify-center gap-2 transition-all ${
                hwState.headphone.isPlugged
                  ? 'bg-amber-500 text-black shadow-lg active:scale-95'
                  : 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Headphones className="w-4 h-4" />
              {hwState.headphone.isPlugged ? 'UNPLUG 3.5MM HEADSET' : 'INSERT 3.5MM HEADPHONE JACK'}
            </button>

            {/* Impedance Selectors */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                DAC Impedance Load Matching
              </span>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
                {[16, 32, 64, 250].map((imp) => (
                  <button
                    key={imp}
                    onClick={() => handleSetImpedance(imp)}
                    className={`py-1.5 rounded-lg border text-center font-bold transition-all ${
                      hwState.headphone.impedanceOhms === imp
                        ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    {imp}Ω
                  </button>
                ))}
              </div>
            </div>

            {/* Inline Remote Click Simulator */}
            <div className="space-y-2 pt-1 border-t border-zinc-800/40">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">Inline Remote Button</span>
                <span className="text-amber-500 font-mono font-bold">Clicks: {hwState.headphone.inlineButtonCount}</span>
              </div>
              <button
                onClick={handleInlineClick}
                className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl text-xs font-bold text-zinc-200 flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                CLICK 3.5MM INLINE MEDIA BUTTON
              </button>
            </div>

            {/* Audio Route & Safety Limits */}
            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] font-mono">
              <button
                onClick={() => hardwareManager.toggleVolumeLimit85dB()}
                className={`p-2.5 rounded-xl border text-left transition-all ${hwState.headphone.volumeLimit85dBLocked ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
              >
                <div className="font-bold text-xs flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> 85dB EU Limit
                </div>
                <div className="text-[9px] mt-0.5">{hwState.headphone.volumeLimit85dBLocked ? 'PROTECTION ON' : 'DISABLED'}</div>
              </button>

              <button
                onClick={() => hardwareManager.toggleBassBoost()}
                className={`p-2.5 rounded-xl border text-left transition-all ${hwState.headphone.bassBoostEnabled ? 'bg-amber-500/10 border-amber-500/40 text-amber-300' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
              >
                <div className="font-bold text-xs flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-500" /> Bass Boost
                </div>
                <div className="text-[9px] mt-0.5">{hwState.headphone.bassBoostEnabled ? '+6dB HARDWARE' : 'FLAT EQ'}</div>
              </button>
            </div>

          </div>

          {/* Physical Hardware Buttons */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2 border-b border-zinc-800/60 pb-3">
              <Smartphone className="w-4 h-4 text-amber-500" />
              BlackBerry Bold Hardware Keys
            </span>

            <div className="grid grid-cols-2 gap-2">
              <button
                onMouseDown={() => hardwareManager.setButtonState('volumeUp', true)}
                onMouseUp={() => hardwareManager.setButtonState('volumeUp', false)}
                className="py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl font-bold text-xs text-zinc-200 active:bg-amber-500 active:text-black transition-all flex items-center justify-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5" /> VOLUME UP (+)
              </button>

              <button
                onMouseDown={() => hardwareManager.setButtonState('volumeDown', true)}
                onMouseUp={() => hardwareManager.setButtonState('volumeDown', false)}
                className="py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl font-bold text-xs text-zinc-200 active:bg-amber-500 active:text-black transition-all flex items-center justify-center gap-1.5"
              >
                <VolumeX className="w-3.5 h-3.5" /> VOLUME DOWN (-)
              </button>

              <button
                onMouseDown={() => hardwareManager.setButtonState('muteConvenienceKey', true)}
                onMouseUp={() => hardwareManager.setButtonState('muteConvenienceKey', false)}
                className="py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl font-bold text-xs text-zinc-200 active:bg-amber-500 active:text-black transition-all flex items-center justify-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5" /> MUTE / PLAY KEY
              </button>

              <button
                onMouseDown={() => hardwareManager.setButtonState('topPowerLockKey', true)}
                onMouseUp={() => hardwareManager.setButtonState('topPowerLockKey', false)}
                className="py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl font-bold text-xs text-zinc-200 active:bg-amber-500 active:text-black transition-all flex items-center justify-center gap-1.5"
              >
                <Moon className="w-3.5 h-3.5" /> TOP LOCK / SLEEP
              </button>
            </div>

            {/* Left Convenience Key */}
            <div className="pt-2 border-t border-zinc-800/40 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400 font-bold uppercase">Left Convenience Key</span>
                <select
                  value={hwState.buttons.leftConvenienceMapping}
                  onChange={(e) => hardwareManager.setLeftConvenienceMapping(e.target.value as any)}
                  className="bg-black border border-zinc-800 text-[10px] font-mono text-amber-400 rounded px-2 py-1 focus:outline-none"
                >
                  <option value="TURBO_4X">Turbo 4x Speed</option>
                  <option value="SAVE_STATE">Quick Save Slot 1</option>
                  <option value="LOAD_STATE">Quick Load Slot 1</option>
                  <option value="MUTE_TOGGLE">Audio Mute Toggle</option>
                </select>
              </div>

              <button
                onMouseDown={() => hardwareManager.setButtonState('leftConvenienceKey', true)}
                onMouseUp={() => hardwareManager.setButtonState('leftConvenienceKey', false)}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-xl shadow-lg active:scale-95 transition-all"
              >
                PRESS LEFT CONVENIENCE KEY
              </button>
            </div>

          </div>

        </div>

        {/* ========================================================================= */}
        {/* SECTION 2: DEVICE SENSORS MATRIX (ACCELEROMETER, HOLSTER, LUX) (4 COLS)  */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 space-y-6">

          {/* 3-Axis Accelerometer (BMA150 / LIS3DH) */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <Rotate3d className="w-4 h-4 text-amber-500" />
                3-Axis Accelerometer Tilt Engine
              </span>
              <span className="text-[10px] font-mono text-zinc-500">Kirby / Yoshi Tilt</span>
            </div>

            {/* Interactive 2D Tilt Joystick Pad */}
            <div className="relative w-full h-36 bg-black rounded-xl border border-zinc-800 flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 divide-x divide-y divide-zinc-900/60 pointer-events-none"></div>
              
              {/* Crosshair Center */}
              <div className="absolute w-full h-[1px] bg-zinc-800 pointer-events-none"></div>
              <div className="absolute h-full w-[1px] bg-zinc-800 pointer-events-none"></div>

              {/* Dynamic Tilt Indicator Ball */}
              <div 
                className="w-8 h-8 rounded-full bg-amber-500 border-2 border-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.6)] flex items-center justify-center transition-all duration-75"
                style={{
                  transform: `translate(${(hwState.sensors.tiltAngleX / 90) * 55}px, ${(hwState.sensors.tiltAngleY / 90) * 55}px)`
                }}
              >
                <div className="w-2 h-2 rounded-full bg-black"></div>
              </div>

              <span className="absolute bottom-1.5 right-2 text-[9px] font-mono text-zinc-600">
                X: {hwState.sensors.tiltAngleX}° | Y: {hwState.sensors.tiltAngleY}°
              </span>
            </div>

            {/* Tilt Quick Direction Presets */}
            <div className="grid grid-cols-4 gap-1.5 font-mono text-[10px]">
              <button
                onClick={() => handleTiltChange(-45, 0)}
                className="py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-center text-zinc-300 font-bold"
              >
                TILTL (-45°)
              </button>
              <button
                onClick={() => handleTiltChange(45, 0)}
                className="py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-center text-zinc-300 font-bold"
              >
                TILTR (+45°)
              </button>
              <button
                onClick={() => handleTiltChange(0, -45)}
                className="py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-center text-zinc-300 font-bold"
              >
                TILT UP
              </button>
              <button
                onClick={() => handleTiltChange(0, 0)}
                className="py-1.5 bg-amber-500/20 border border-amber-500/40 rounded-lg text-center text-amber-400 font-bold"
              >
                CENTER (0°)
              </button>
            </div>

            {/* G-Force Readouts */}
            <div className="grid grid-cols-3 gap-2 font-mono text-[10px] text-center">
              <div className="p-2 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
                <span className="text-zinc-500 block">Accel X</span>
                <span className="text-white font-bold">{hwState.sensors.accelX.toFixed(2)}g</span>
              </div>
              <div className="p-2 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
                <span className="text-zinc-500 block">Accel Y</span>
                <span className="text-white font-bold">{hwState.sensors.accelY.toFixed(2)}g</span>
              </div>
              <div className="p-2 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
                <span className="text-zinc-500 block">Accel Z</span>
                <span className="text-white font-bold">{hwState.sensors.accelZ.toFixed(2)}g</span>
              </div>
            </div>

          </div>

          {/* Hall Effect Magnetometer (Holster) & ALS Light Sensor */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2 border-b border-zinc-800/60 pb-3">
              <Compass className="w-4 h-4 text-amber-500" />
              Hall Effect & Light Sensors
            </span>

            {/* Holster Button */}
            <button
              onClick={handleToggleHolster}
              className={`w-full py-2.5 rounded-xl font-black text-xs uppercase flex items-center justify-center gap-2 transition-all ${
                hwState.sensors.isHolstered
                  ? 'bg-amber-500 text-black shadow-lg'
                  : 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Compass className="w-4 h-4" />
              {hwState.sensors.isHolstered ? 'DEVICE IN LEATHER HOLSTER (SLEEP)' : 'REMOVE FROM HOLSTER (ACTIVE)'}
            </button>

            {/* Ambient Lux Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-amber-400" /> Ambient Light Sensor
                </span>
                <span className="text-amber-400 font-mono font-bold">{hwState.sensors.ambientLux} Lux</span>
              </div>
              <input
                type="range"
                min="0"
                max="5000"
                step="50"
                value={hwState.sensors.ambientLux}
                onChange={(e) => handleLuxChange(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                <span>Dark Room (10 Lux)</span>
                <span>Office (500 Lux)</span>
                <span>Sunlight (5000 Lux)</span>
              </div>
            </div>

            {/* Solar Intensity (Boktai) */}
            <div className="space-y-1.5 pt-2 border-t border-zinc-800/40">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Solar Sensor (Boktai GBC)
                </span>
                <span className="text-amber-500 font-mono font-bold">Level {hwState.sensors.solarIntensityLevel} / 10</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="1"
                value={hwState.sensors.solarIntensityLevel}
                onChange={(e) => handleSolarChange(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>

          </div>

        </div>

        {/* ========================================================================= */}
        {/* SECTION 3: VULKAN, OPENCL, OPENGL SHADERS & BENCHMARK (4 COLS)           */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 space-y-6">

          {/* GPU Compute & Graphics Backend */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-500" />
                GPU Acceleration Backend
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                ACTIVE
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'OPENGL_ES_2', label: 'OpenGL ES 2.0', desc: 'WebGL 2.0 Canvas' },
                { id: 'VULKAN_WEBGPU', label: 'Vulkan 1.3', desc: 'WGSL Compute Pass' },
                { id: 'OPENCL_GPGPU', label: 'OpenCL 2.1', desc: 'Parallel Palette' },
                { id: 'SOFTWARE_RASTER', label: 'Software CPU', desc: 'Direct ARGB Blit' },
              ].map(b => (
                <button
                  key={b.id}
                  onClick={() => handleSwitchGpuBackend(b.id as any)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${gpuBackend === b.id ? 'bg-amber-500/10 border-amber-500/60 text-white shadow-lg' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'}`}
                >
                  <div className={`text-xs font-bold ${gpuBackend === b.id ? 'text-amber-400' : 'text-zinc-300'}`}>
                    {b.label}
                  </div>
                  <div className="text-[9px] text-zinc-500 mt-0.5">
                    {b.desc}
                  </div>
                </button>
              ))}
            </div>

            {/* Shader Preset Selectors */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/40">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                Visual Shading Pipeline Preset
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'LIQUID_GRAPHICS', label: 'Liquid Graphics', desc: 'Bold 9900 287 PPI' },
                  { id: 'GBC_LCD_GRID', label: 'GBC LCD Grid', desc: 'Authentic 1998 RGB' },
                  { id: 'SCANLINE_CRT', label: 'Scanline CRT', desc: 'Phosphor Bloom' },
                  { id: 'SCALE_2X_HQ', label: 'Scale2x HQ', desc: 'Smooth Pixel Art' },
                ].map(s => (
                  <button
                    key={s.id}
                    onClick={() => handleSwitchShader(s.id as any)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${gpuShader === s.id ? 'bg-amber-500 text-black font-black shadow-lg' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'}`}
                  >
                    <div className="text-xs">{s.label}</div>
                    <div className={`text-[9px] ${gpuShader === s.id ? 'text-black/80' : 'text-zinc-500'}`}>{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Real-time Shader Sliders */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/40">
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>Scanline Intensity</span>
                  <span className="font-mono font-bold text-amber-400">{(scanlineVal * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={scanlineVal}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setScanlineVal(v);
                    gpuEngineInstance.scanlineIntensity = v;
                  }}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>Color Vibrancy Boost</span>
                  <span className="font-mono font-bold text-amber-400">{vibrancyVal.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="1.8"
                  step="0.05"
                  value={vibrancyVal}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setVibrancyVal(v);
                    gpuEngineInstance.colorVibrancy = v;
                  }}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>
            </div>

            {/* GPU Benchmark Button */}
            <div className="pt-2">
              <button
                onClick={handleRunBenchmark}
                className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl text-xs font-black text-amber-400 flex items-center justify-center gap-2 active:scale-95 transition-all shadow-md"
              >
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                RUN 1,500 FRAMES GPU BENCHMARK
              </button>

              {benchResults && (
                <div className="mt-3 p-3 bg-black rounded-xl border border-amber-500/30 text-xs font-mono grid grid-cols-3 gap-2 text-center animate-fadeIn">
                  <div>
                    <span className="text-[10px] text-zinc-500 block">Throughput</span>
                    <span className="text-emerald-400 font-bold">{benchResults.fps} FPS</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 block">Time</span>
                    <span className="text-amber-400 font-bold">{benchResults.durationMs} ms</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 block">Fillrate</span>
                    <span className="text-blue-400 font-bold">{benchResults.throughputMpps} MP/s</span>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
