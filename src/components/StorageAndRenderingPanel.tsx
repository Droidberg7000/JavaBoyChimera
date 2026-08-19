import React, { useState, useEffect, useRef } from 'react';
import { 
  Database, 
  HardDrive, 
  Layers, 
  Trash2, 
  Download, 
  Upload, 
  RefreshCw, 
  Monitor, 
  Sliders, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  FileCode,
  Zap
} from 'lucide-react';
import { 
  storageAndCache, 
  StorageQuotaStats 
} from '../utils/storageAndCacheEngine';
import { 
  RenderingConfig, 
  RenderingFilterType, 
  loadSavedRenderingConfig, 
  saveRenderingConfig,
  DEFAULT_RENDERING_CONFIG
} from '../utils/renderingEngine';
import { avUpscalerInstance, AvUpscalerState } from '../emulator/av/avUpscalerEngine';
import { GameBoyCore } from '../emulator/gbcCore';

interface StorageAndRenderingPanelProps {
  emulator: GameBoyCore;
  onConfigChange?: (config: RenderingConfig) => void;
  onLoadCachedRom?: (name: string, data: Uint8Array) => void;
}

export const StorageAndRenderingPanel: React.FC<StorageAndRenderingPanelProps> = ({
  emulator,
  onConfigChange,
  onLoadCachedRom
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'storage' | 'rendering'>('storage');
  const [stats, setStats] = useState<StorageQuotaStats | null>(null);
  const [sramList, setSramList] = useState<Array<{ romTitle: string; size: number; timestamp: number }>>([]);
  const [cachedRoms, setCachedRoms] = useState<Array<{ id: string; name: string; size: number; timestamp: number; isCustom: boolean }>>([]);
  const [config, setConfig] = useState<RenderingConfig>(() => loadSavedRenderingConfig());
  const [avState, setAvState] = useState<AvUpscalerState>(avUpscalerInstance.state);
  const [notification, setNotification] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshAllStats = async () => {
    const s = await storageAndCache.getStorageDiagnostics();
    setStats(s);
    setSramList(storageAndCache.listAllSramSaves());
    setCachedRoms(storageAndCache.getCachedRomRegistry());
  };

  useEffect(() => {
    refreshAllStats();
    const unsub = avUpscalerInstance.subscribe((state) => {
      setAvState({ ...state });
    });
    return () => unsub();
  }, []);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleConfigUpdate = (newConfig: Partial<RenderingConfig>) => {
    const updated = { ...config, ...newConfig };
    setConfig(updated);
    saveRenderingConfig(updated);
    if (onConfigChange) onConfigChange(updated);
  };

  const handleExportNvram = () => {
    const bundleStr = storageAndCache.exportCompleteNvramBundle();
    const blob = new Blob([bundleStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JavaBoyChimera_NVRAM_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Complete NVRAM bundle exported successfully!');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = storageAndCache.importCompleteNvramBundle(content);
      if (res.success) {
        notify(`Restored ${res.importedKeys} NVRAM records!`, 'success');
        refreshAllStats();
      } else {
        notify(`Import failed: ${res.error}`, 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDeleteSram = (romTitle: string) => {
    try {
      localStorage.removeItem(`chimera_sram_${encodeURIComponent(romTitle)}`);
      localStorage.removeItem(`chimera_sram_${encodeURIComponent(romTitle)}_meta`);
      notify(`Deleted SRAM for ${romTitle}`);
      refreshAllStats();
    } catch {
      notify('Failed to delete SRAM', 'error');
    }
  };

  const handleLoadCachedRomClick = async (name: string) => {
    const data = await storageAndCache.getCachedRomBinary(name);
    if (data && onLoadCachedRom) {
      onLoadCachedRom(name, data);
      notify(`Loaded cached ROM: ${name}`);
    } else {
      notify('Could not retrieve cached ROM binary', 'error');
    }
  };

  const handleDeleteCachedRomClick = async (name: string) => {
    await storageAndCache.deleteCachedRom(name);
    notify(`Removed ${name} from offline cache`);
    refreshAllStats();
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/20 text-zinc-300 space-y-5 font-mono">
      {/* Hidden File Input for NVRAM Import */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImportFile} 
        accept=".json" 
        className="hidden" 
      />

      {/* Header & Subtabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/10 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-amber-500 uppercase tracking-widest flex items-center gap-2">
              STORAGE, CACHE & RENDERING PIPELINE
            </h2>
            <p className="text-[10px] text-zinc-500 font-sans">
              BlackBerry PersistentStore, HTML5 LocalStorage, CacheStorage API & WebGL rendering
            </p>
          </div>
        </div>

        {/* Subtab Toggle Buttons */}
        <div className="flex items-center bg-black p-1 rounded-xl border border-zinc-800 space-x-1">
          <button
            onClick={() => setActiveSubTab('storage')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'storage'
                ? 'bg-amber-500 text-black shadow-md'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>LOCALSTORAGE & CACHE</span>
          </button>
          <button
            onClick={() => setActiveSubTab('rendering')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'rendering'
                ? 'bg-amber-500 text-black shadow-md'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>RENDERING ENGINE</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className={`p-3 rounded-xl border text-xs flex items-center space-x-2 animate-fadeIn ${
          notification.type === 'success'
            ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
            : 'bg-rose-950/60 border-rose-500 text-rose-300'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{notification.msg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 1: LOCALSTORAGE & CACHESTORAGE MANAGEMENT                          */}
      {/* ========================================================================= */}
      {activeSubTab === 'storage' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Storage Quota Telemetry Card */}
          {stats && (
            <div className="p-4 bg-black rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-bold flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-amber-500" />
                  <span>LOCALSTORAGE QUOTA UTILIZATION</span>
                </span>
                <span className="text-amber-400 font-bold">
                  {formatBytes(stats.localStorageUsedBytes)} / {formatBytes(stats.localStorageEstimatedQuota)} ({stats.localStoragePercentUsed}%)
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                <div 
                  className={`h-full transition-all ${
                    stats.localStoragePercentUsed > 80 ? 'bg-rose-500' : stats.localStoragePercentUsed > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(2, stats.localStoragePercentUsed)}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[10px]">
                <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block">SRAM NVRAM SAVES</span>
                  <span className="text-amber-400 font-bold text-xs">{stats.sramSaveCount} CARTRIDGES</span>
                </div>
                <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block">SAVE STATE SLOTS</span>
                  <span className="text-cyan-400 font-bold text-xs">{stats.saveStateCount} SLOTS</span>
                </div>
                <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block">OFFLINE CACHED ROMS</span>
                  <span className="text-emerald-400 font-bold text-xs">{stats.cachedRomCount} ({formatBytes(stats.cachedRomTotalBytes)})</span>
                </div>
                <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block">CACHESTORAGE API</span>
                  <span className="text-indigo-400 font-bold text-xs">{stats.cacheStorageAvailable ? 'ACTIVE' : 'UNAVAILABLE'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Backup & Restore Action Strip */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExportNvram}
              className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-black flex items-center gap-1.5 shadow transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>EXPORT NVRAM BUNDLE (.JSON)</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-all"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>RESTORE NVRAM BACKUP</span>
            </button>
            <button
              onClick={refreshAllStats}
              className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800 rounded-xl text-xs font-bold flex items-center gap-1.5 ml-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>REFRESH STATS</span>
            </button>
          </div>

          {/* Battery-backed Cartridge SRAM (PersistentStore) */}
          <div className="space-y-2">
            <h3 className="text-xs font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>CARTRIDGE BATTERY SRAM (NVRAM)</span>
            </h3>

            {sramList.length === 0 ? (
              <div className="p-4 bg-black rounded-xl border border-zinc-900 text-zinc-500 text-xs text-center font-sans">
                No cartridge battery SRAM saved yet. Play a game with in-game saving (e.g. Pokemon / Zelda) to create NVRAM saves.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sramList.map((sram) => (
                  <div key={sram.romTitle} className="p-3 bg-black rounded-xl border border-zinc-800 flex items-center justify-between text-xs">
                    <div className="truncate pr-2">
                      <span className="font-black text-zinc-200 block truncate">{sram.romTitle}</span>
                      <span className="text-[10px] text-zinc-500">
                        {formatBytes(sram.size)} • {new Date(sram.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteSram(sram.romTitle)}
                      className="p-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 rounded-lg border border-rose-800 transition-all shrink-0"
                      title="Delete SRAM"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Offline Cached ROMs (CacheStorage) */}
          <div className="space-y-2">
            <h3 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>OFFLINE CACHESTORAGE ROM BINARIES</span>
            </h3>

            {cachedRoms.length === 0 ? (
              <div className="p-4 bg-black rounded-xl border border-zinc-900 text-zinc-500 text-xs text-center font-sans">
                No custom ROMs cached into browser offline storage yet. Upload ROMs in the Sideload tab to cache them permanently for offline play.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {cachedRoms.map((rom) => (
                  <div key={rom.name} className="p-3 bg-black rounded-xl border border-zinc-800 flex items-center justify-between text-xs">
                    <div className="truncate pr-2">
                      <span className="font-black text-zinc-200 block truncate">{rom.name}</span>
                      <span className="text-[10px] text-zinc-500">
                        {formatBytes(rom.size)} • {new Date(rom.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleLoadCachedRomClick(rom.name)}
                        className="px-2 py-1 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 rounded-lg text-[10px] font-bold"
                      >
                        PLAY
                      </button>
                      <button
                        onClick={() => handleDeleteCachedRomClick(rom.name)}
                        className="p-1 bg-zinc-900 hover:bg-rose-900 text-zinc-400 hover:text-rose-300 rounded-lg border border-zinc-800"
                        title="Delete from cache"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: RENDERING PIPELINE & LCD SHADERS                                */}
      {/* ========================================================================= */}
      {activeSubTab === 'rendering' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Automatic Background A/V Upscaling Settings */}
          <div className="p-4 bg-zinc-950 rounded-xl border border-amber-500/30 space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-black text-amber-400 uppercase tracking-wider">
                  AUTOMATIC BACKGROUND A/V UPSCALER & 96kHz DSP
                </span>
              </div>
              <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800 font-bold">
                AUTO-ACTIVE ON GAME LOAD
              </span>
            </div>

            <p className="text-[11px] text-zinc-400 font-sans">
              JavaBoyChimera automatically upscales Game Boy graphics (4x Super-Sampled VGA) and audio (96kHz 32-bit Float DSP) in the background. Toggle off below if you prefer raw un-upscaled retro pixels.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Video 4x Upscaling Toggle */}
              <div className="p-3 bg-black rounded-lg border border-zinc-900 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-zinc-200 block">Automatic Video 4x Super-Sampling</span>
                  <span className="text-[10px] text-zinc-500">xBRZ 4x / HQ4X Edge Reconstruction ({avState.outputRes})</span>
                </div>
                <button
                  onClick={() => avUpscalerInstance.toggleVideoUpscaling()}
                  className={`px-3 py-1 rounded text-xs font-bold border transition-all ${
                    avState.videoUpscalingEnabled
                      ? 'bg-amber-500 text-black border-amber-400'
                      : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                  }`}
                >
                  {avState.videoUpscalingEnabled ? 'ON (UPSCALED)' : 'OFF (RAW PIXELS)'}
                </button>
              </div>

              {/* Audio 96kHz DSP Toggle */}
              <div className="p-3 bg-black rounded-lg border border-zinc-900 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-zinc-200 block">Automatic Audio 96kHz 32-Bit Float DSP</span>
                  <span className="text-[10px] text-zinc-500">Bandlimited Sinc Resampling & Harmonic Bass ({avState.outputRate})</span>
                </div>
                <button
                  onClick={() => avUpscalerInstance.toggleAudioUpscaling()}
                  className={`px-3 py-1 rounded text-xs font-bold border transition-all ${
                    avState.audioUpscalingEnabled
                      ? 'bg-amber-500 text-black border-amber-400'
                      : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                  }`}
                >
                  {avState.audioUpscalingEnabled ? 'ON (96.0 kHz DSP)' : 'OFF (RAW APU)'}
                </button>
              </div>
            </div>
          </div>

          {/* LCD Preset Selector */}
          <div className="space-y-2">
            <label className="text-xs font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>LCD DISPLAY PRESET & SHADER</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {[
                { id: 'authentic-gbc', label: 'Authentic GBC LCD', desc: 'Dot-matrix & passive matrix decay' },
                { id: 'bold9900-ips', label: 'BlackBerry Bold IPS', desc: '287 PPI ultra-crisp transreflective' },
                { id: 'crt-trinitron', label: 'Retro Trinitron CRT', desc: 'Scanlines & aperture grille' },
                { id: 'dmg-green', label: 'Monochrome DMG', desc: 'Original 1989 Pea Soup Green' },
                { id: 'pocket-silver', label: 'Game Boy Pocket', desc: 'True grayscale high-contrast' },
                { id: 'vector-smooth', label: 'Smooth Bilinear', desc: 'Anti-aliased vector smoothing' },
                { id: 'raw-integer', label: 'Pixel Perfect Raw', desc: 'Nearest-neighbor 2x integer blit' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => handleConfigUpdate({ filter: preset.id as RenderingFilterType })}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    config.filter === preset.id
                      ? 'bg-amber-500 text-black border-amber-500 shadow-md font-bold'
                      : 'bg-black border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <span className="text-xs block font-mono">{preset.label}</span>
                  <span className={`text-[9px] font-sans ${config.filter === preset.id ? 'text-black/80' : 'text-zinc-500'}`}>
                    {preset.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Rendering Switches & Multipliers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* LCD Persistence (Ghosting) */}
            <div className="p-3 bg-black rounded-xl border border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-200 block">LCD Persistence (Response Decay)</span>
                <span className="text-[10px] text-zinc-500 font-sans">Simulates passive-matrix liquid crystal ghosting</span>
              </div>
              <button
                onClick={() => handleConfigUpdate({ lcdPersistence: !config.lcdPersistence })}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${
                  config.lcdPersistence
                    ? 'bg-amber-500 text-black border-amber-400'
                    : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                }`}
              >
                {config.lcdPersistence ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>

            {/* Scanlines Toggle */}
            <div className="p-3 bg-black rounded-xl border border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-200 block">CRT Scanline Emulation</span>
                <span className="text-[10px] text-zinc-500 font-sans">Horizontal beam lines for retro feel</span>
              </div>
              <button
                onClick={() => handleConfigUpdate({ showScanlines: !config.showScanlines })}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${
                  config.showScanlines
                    ? 'bg-amber-500 text-black border-amber-400'
                    : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                }`}
              >
                {config.showScanlines ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Subpixel Dot Matrix */}
            <div className="p-3 bg-black rounded-xl border border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-200 block">Dot-Matrix Grid Texture</span>
                <span className="text-[10px] text-zinc-500 font-sans">Individual pixel boundary mesh</span>
              </div>
              <button
                onClick={() => handleConfigUpdate({ lcdDotMatrix: !config.lcdDotMatrix })}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${
                  config.lcdDotMatrix
                    ? 'bg-amber-500 text-black border-amber-400'
                    : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                }`}
              >
                {config.lcdDotMatrix ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Integer Scale Factor */}
            <div className="p-3 bg-black rounded-xl border border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-200 block">Integer Scale Multiplier</span>
                <span className="text-[10px] text-zinc-500 font-sans">Native RIM RAPC 320x288 blitting</span>
              </div>
              <div className="flex gap-1">
                {([1, 2, 3, 4] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => handleConfigUpdate({ scaleFactor: s })}
                    className={`px-2 py-1 rounded text-xs font-mono font-bold ${
                      config.scaleFactor === s
                        ? 'bg-amber-500 text-black'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reset to Defaults */}
          <div className="pt-2 flex justify-end">
            <button
              onClick={() => {
                setConfig({ ...DEFAULT_RENDERING_CONFIG });
                saveRenderingConfig(DEFAULT_RENDERING_CONFIG);
                if (onConfigChange) onConfigChange(DEFAULT_RENDERING_CONFIG);
                notify('Reset rendering settings to factory default');
              }}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-lg text-xs font-mono border border-zinc-800"
            >
              RESET TO FACTORY DEFAULTS
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
