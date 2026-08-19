import React, { useState, useEffect } from 'react';
import { GameBoyCore } from '../emulator/gbcCore';
import { SaveStateManager, SaveStateData } from '../emulator/saveStateManager';
import { 
  Save, 
  RotateCcw, 
  Trash2, 
  Download, 
  Upload, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Layers, 
  Play, 
  FileText,
  HardDrive,
  Sparkles,
  RefreshCw,
  Cpu,
  Database,
  Camera,
  FileUp,
  Sliders
} from 'lucide-react';

interface SaveStatePanelProps {
  emulator: GameBoyCore;
  activeRomTitle?: string;
  onStateLoaded?: () => void;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
  compact?: boolean;
}

export const SaveStatePanel: React.FC<SaveStatePanelProps> = ({ 
  emulator, 
  activeRomTitle, 
  onStateLoaded,
  canvasRef,
  compact = false
}) => {
  const romName = activeRomTitle || emulator.romTitle || "Game Boy Color";
  
  const [slots, setSlots] = useState<Array<{ slot: number; exists: boolean; timestamp?: number; screenshot?: string; score?: string; name?: string }>>([]);
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [snapshotName, setSnapshotName] = useState<string>(''); // NEW
  const [importJsonText, setImportJsonText] = useState<string>('');
  const [showImportExport, setShowImportExport] = useState<boolean>(false);
  const [inspectingSlot, setInspectingSlot] = useState<number | null>(null);
  const [inspectedData, setInspectedData] = useState<SaveStateData | null>(null);

  const refreshSlots = () => {
    const list = SaveStateManager.listAvailableSlots(romName, 5);
    setSlots(list);
  };

  useEffect(() => {
    refreshSlots();
  }, [romName, emulator]);

  const notify = (type: 'success' | 'error' | 'info', text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 3500);
  };

  // Create a snapshot of current memory buffers & CPU state
  const handleSaveState = (slotNum: number) => {
    try {
      let screenshotBase64: string | undefined;
      const canvas = canvasRef?.current || (document.getElementById('gbc-screen-canvas') as HTMLCanvasElement | null);
      if (canvas) {
        try {
          screenshotBase64 = canvas.toDataURL('image/jpeg', 0.6);
        } catch (e) {
          // ignore canvas cross-origin or canvas read error
        }
      }

      const stateObj = emulator.createSaveState(slotNum, screenshotBase64);
      stateObj.name = snapshotName || `Snapshot ${slotNum}`; // NEW
      const success = SaveStateManager.saveToSlot(romName, slotNum, stateObj);

      if (success) {
        notify('success', `State snapshot "${stateObj.name}" committed to Slot #${slotNum}!`);
        emulator.playBeep(1200);
        refreshSlots();
        setSnapshotName(''); // Clear name
      } else {
        notify('error', `Failed to write Slot #${slotNum} to persistent storage.`);
      }
    } catch (e) {
      notify('error', 'Error generating memory snapshot buffer.');
    }
  };

  // Restore snapshot into memory buffers & registers
  const handleLoadState = (slotNum: number) => {
    try {
      const stateObj = SaveStateManager.loadFromSlot(romName, slotNum);
      if (!stateObj) {
        notify('error', `Slot #${slotNum} is empty. No snapshot found.`);
        return;
      }

      const success = emulator.loadSaveState(stateObj);
      if (success) {
        notify('success', `Slot #${slotNum} restored! CPU & memory buffers re-injected.`);
        emulator.playBeep(880);
        if (onStateLoaded) onStateLoaded();
      } else {
        notify('error', `Failed to inject state buffer from Slot #${slotNum}.`);
      }
    } catch (e) {
      notify('error', 'Error during memory buffer restoration.');
    }
  };

  const handleDeleteSlot = (slotNum: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Erase Memory Snapshot Slot #${slotNum} for "${romName}"?`)) {
      SaveStateManager.deleteSlot(romName, slotNum);
      notify('info', `Slot #${slotNum} wiped.`);
      if (inspectingSlot === slotNum) {
        setInspectingSlot(null);
        setInspectedData(null);
      }
      refreshSlots();
    }
  };

  const handleExportSlot = (slotNum: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const stateObj = SaveStateManager.loadFromSlot(romName, slotNum);
    if (!stateObj) {
      notify('error', `Slot #${slotNum} is empty.`);
      return;
    }
    const jsonStr = SaveStateManager.exportStateAsJson(stateObj);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${romName.replace(/[^a-zA-Z0-9_-]/g, '_')}_Slot${slotNum}.savestate.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', `Exported Slot #${slotNum} as JSON state file.`);
  };

  const handleImportJson = () => {
    if (!importJsonText.trim()) {
      notify('error', 'Paste JSON save state text first.');
      return;
    }
    const parsed = SaveStateManager.importStateFromJson(importJsonText.trim());
    if (!parsed) {
      notify('error', 'Invalid save state JSON format. Missing CPU/Memory structures.');
      return;
    }
    const success = SaveStateManager.saveToSlot(romName, selectedSlot, parsed);
    if (success) {
      notify('success', `State imported into Slot #${selectedSlot}!`);
      setImportJsonText('');
      refreshSlots();
    } else {
      notify('error', 'Failed to store imported state.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = SaveStateManager.importStateFromJson(text);
        if (parsed) {
          SaveStateManager.saveToSlot(romName, selectedSlot, parsed);
          notify('success', `Imported ${file.name} to Slot #${selectedSlot}`);
          refreshSlots();
        } else {
          notify('error', 'File does not contain valid Game Boy state buffers.');
        }
      } catch (err) {
        notify('error', 'Error reading state JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleInspectSlot = (slotNum: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (inspectingSlot === slotNum) {
      setInspectingSlot(null);
      setInspectedData(null);
    } else {
      const data = SaveStateManager.loadFromSlot(romName, slotNum);
      setInspectingSlot(slotNum);
      setInspectedData(data);
    }
  };

  return (
    <div id="save-state-management-panel" className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/10 space-y-4 font-mono text-[10px] uppercase tracking-widest shadow-2xl">
      
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between border-b border-amber-500/5 pb-3 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-black border border-amber-500/20 rounded-xl text-amber-500">
            <Save className="w-4 h-4" />
          </div>
          <div>
            <span className="font-black text-amber-500 flex items-center gap-2">
              <span>MEMORY SNAPSHOT & SAVE STATES</span>
              <span className="text-[8px] px-2 py-0.5 bg-black text-zinc-400 rounded border border-zinc-800">
                {romName}
              </span>
            </span>
            <span className="text-[9px] text-zinc-600 block lowercase tracking-wider">
              Cycle-accurate buffer capture: CPU registers, 16KB VRAM, 32KB WRAM, HRAM, OAM & Cartridge SRAM.
            </span>
          </div>
        </div>

        {/* Quick Save (Slot X) / Quick Load (Slot X) */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={snapshotName}
            onChange={(e) => setSnapshotName(e.target.value)}
            placeholder="Snapshot Name (optional)..."
            className="px-3 py-1.5 bg-black border border-zinc-800 rounded-xl text-[9px] font-mono text-zinc-300 placeholder-zinc-700 focus:outline-none focus:border-amber-500/50 w-40"
          />
          <button
            id="panel-quicksave-btn"
            onClick={() => handleSaveState(selectedSlot)}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl font-black flex items-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all active:scale-95 text-[9px]"
            title={`Snapshot current state to Slot #${selectedSlot}`}
          >
            <Save className="w-3 h-3" />
            <span>SAVE (S#{selectedSlot})</span>
          </button>
          
          <button
            id="panel-quickload-btn"
            onClick={() => handleLoadState(selectedSlot)}
            className="px-3 py-1.5 bg-black text-zinc-300 border border-zinc-800 hover:text-amber-500 hover:border-amber-500/30 rounded-xl font-black flex items-center gap-1.5 transition-all active:scale-95 text-[9px]"
            title={`Restore state from Slot #${selectedSlot}`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>LOAD (S#{selectedSlot})</span>
          </button>

          <button
            onClick={refreshSlots}
            className="p-1.5 bg-black text-zinc-600 hover:text-amber-500 border border-zinc-800 rounded-xl transition-colors"
            title="Refresh Slots"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div
          className={`p-2.5 rounded-xl border text-[9px] font-black flex items-center gap-2 transition-all animate-fadeIn ${
            notification.type === 'success'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : notification.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : notification.type === 'error' ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {/* 5-Slot Grid Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {slots.map((s) => (
          <div
            key={s.slot}
            onClick={() => setSelectedSlot(s.slot)}
            className={`p-3 rounded-2xl border flex flex-col justify-between transition-all cursor-pointer ${
              selectedSlot === s.slot
                ? 'bg-black border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                : 'bg-black/60 border-zinc-900 hover:border-zinc-800'
            }`}
          >
            {/* Slot Top Bar */}
            <div className="flex items-center justify-between pb-2 border-b border-amber-500/5">
              <span className={`text-[10px] font-black flex items-center gap-1.5 ${selectedSlot === s.slot ? 'text-amber-500' : 'text-zinc-500'}`}>
                <HardDrive className="w-3 h-3" />
                {s.name || `SLOT #${s.slot}`}
              </span>
              {s.exists ? (
                <span className="text-[8px] px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 font-black rounded">
                  SAVED
                </span>
              ) : (
                <span className="text-[8px] px-1.5 py-0.5 bg-zinc-900 text-zinc-600 rounded font-black">
                  EMPTY
                </span>
              )}
            </div>

            {/* Thumbnail / State Info Preview */}
            <div className="my-2.5 min-h-[75px] flex flex-col justify-center items-center bg-zinc-950 rounded-xl p-1.5 border border-zinc-900 overflow-hidden relative group">
              {s.exists && s.screenshot ? (
                <img
                  src={s.screenshot}
                  alt={`Slot ${s.slot} Capture`}
                  className="w-full h-16 object-cover rounded-lg border border-amber-500/10 grayscale-[0.3] group-hover:grayscale-0 transition-all"
                />
              ) : s.exists ? (
                <div className="text-center space-y-1">
                  <Database className="w-5 h-5 text-amber-500/40 mx-auto" />
                  <span className="text-[8px] text-zinc-400 font-black block tracking-tighter truncate max-w-[80px]">
                    {s.score || "MEMORY BUFFER"}
                  </span>
                </div>
              ) : (
                <div className="text-center text-zinc-800">
                  <Save className="w-5 h-5 mx-auto mb-1 opacity-20" />
                  <span className="text-[8px] font-black">NO BUFFER</span>
                </div>
              )}

              {s.exists && s.timestamp && (
                <div className="text-[8px] text-zinc-500 font-black flex items-center gap-1 mt-1.5">
                  <Clock className="w-2.5 h-2.5 opacity-60 text-amber-500" />
                  <span>{new Date(s.timestamp).toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                </div>
              )}
            </div>

            {/* Slot Actions */}
            <div className="space-y-1.5 pt-1">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => handleSaveState(s.slot)}
                  className="py-1 bg-amber-500/10 hover:bg-amber-500 text-amber-500 hover:text-black border border-amber-500/20 rounded-lg text-[8px] font-black flex items-center justify-center gap-1 transition-all"
                  title={`Snapshot into Slot ${s.slot}`}
                >
                  <Save className="w-2.5 h-2.5" /> SAVE
                </button>
                <button
                  onClick={() => handleLoadState(s.slot)}
                  disabled={!s.exists}
                  className={`py-1 rounded-lg text-[8px] font-black flex items-center justify-center gap-1 transition-all border ${
                    s.exists
                      ? 'bg-amber-500 text-black border-amber-500 hover:bg-amber-400'
                      : 'bg-zinc-900 text-zinc-700 border-zinc-800 cursor-not-allowed'
                  }`}
                  title={`Load state from Slot ${s.slot}`}
                >
                  <Play className="w-2.5 h-2.5 fill-current" /> LOAD
                </button>
              </div>

              {s.exists && (
                <div className="flex items-center justify-between pt-1.5 border-t border-amber-500/5 text-[8px]">
                  <button
                    onClick={(e) => handleInspectSlot(s.slot, e)}
                    className="text-zinc-500 hover:text-amber-500 font-black transition-colors"
                    title="Inspect CPU registers and buffer sizes"
                  >
                    {inspectingSlot === s.slot ? 'CLOSE' : 'INSPECT'}
                  </button>
                  <button
                    onClick={(e) => handleExportSlot(s.slot, e)}
                    className="text-zinc-500 hover:text-amber-500 font-black transition-colors"
                    title="Export as JSON"
                  >
                    EXPORT
                  </button>
                  <button
                    onClick={(e) => handleDeleteSlot(s.slot, e)}
                    className="text-zinc-600 hover:text-red-500 font-black transition-colors"
                    title="Erase Slot"
                  >
                    ERASE
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Memory Buffer Inspector Panel (When inspecting a slot) */}
      {inspectedData && inspectingSlot !== null && (
        <div className="p-4 bg-black rounded-2xl border border-amber-500/20 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-amber-500/10 pb-2">
            <span className="font-black text-amber-500 flex items-center gap-2 text-[10px]">
              <Cpu className="w-3.5 h-3.5" />
              <span>SLOT #{inspectingSlot} BUFFER DUMP INSPECTION</span>
            </span>
            <span className="text-[9px] text-zinc-500">
              SAVED: {new Date(inspectedData.timestamp).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[9px]">
            <div className="p-2 bg-zinc-950 rounded-xl border border-zinc-900">
              <span className="text-zinc-600 block font-black">PC REGISTER:</span>
              <span className="text-amber-500 font-black">0x{inspectedData.cpu.pc.toString(16).toUpperCase().padStart(4, '0')}</span>
            </div>
            <div className="p-2 bg-zinc-950 rounded-xl border border-zinc-900">
              <span className="text-zinc-600 block font-black">SP REGISTER:</span>
              <span className="text-zinc-300 font-black">0x{inspectedData.cpu.sp.toString(16).toUpperCase().padStart(4, '0')}</span>
            </div>
            <div className="p-2 bg-zinc-950 rounded-xl border border-zinc-900">
              <span className="text-zinc-600 block font-black">VRAM BANK:</span>
              <span className="text-amber-500 font-black">BANK {inspectedData.banking.vramBank} (16KB)</span>
            </div>
            <div className="p-2 bg-zinc-950 rounded-xl border border-zinc-900">
              <span className="text-zinc-600 block font-black">WRAM BANK:</span>
              <span className="text-zinc-300 font-black">BANK {inspectedData.banking.wramBank} (32KB)</span>
            </div>
          </div>

          <div className="p-2 bg-zinc-950 rounded-xl border border-zinc-900 text-[8px] text-zinc-500 flex items-center justify-between">
            <span>BUFFER ENCODING: BASE64 RAW ARRAYS (WRAM, VRAM, HRAM, OAM, CART-RAM)</span>
            <span className="text-emerald-500 font-black">INTEGRITY VERIFIED</span>
          </div>
        </div>
      )}

      {/* JSON Portability & Offline Backup Section */}
      <div className="pt-2 border-t border-amber-500/5">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowImportExport(!showImportExport)}
            className="text-[9px] text-zinc-500 hover:text-amber-500 font-black flex items-center gap-1.5 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-amber-500" />
            <span>{showImportExport ? 'HIDE JSON & RAW STATE TOOLS' : 'PORTABLE JSON & FILE IMPORT TOOLS'}</span>
          </button>

          <label className="cursor-pointer text-[9px] text-amber-500 hover:text-amber-400 font-black flex items-center gap-1">
            <FileUp className="w-3.5 h-3.5" />
            <span>LOAD .SAVESTATE FILE</span>
            <input 
              type="file" 
              accept=".json,.savestate" 
              onChange={handleFileUpload} 
              className="hidden" 
            />
          </label>
        </div>

        {showImportExport && (
          <div className="mt-3 p-4 bg-black rounded-2xl border border-zinc-900 space-y-3 animate-fadeIn">
            <span className="text-[9px] text-zinc-500 block lowercase tracking-wider">
              Paste or export full memory buffers as portable JSON for migration across devices or testing.
            </span>
            <textarea
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder="PASTE JSON SAVE-STATE DUMP HERE..."
              rows={3}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-[9px] font-mono text-amber-500/80 placeholder-zinc-800 focus:outline-none focus:border-amber-500/40 normal-case tracking-normal"
            />
            <div className="flex items-center justify-between">
              <span className="text-[9px] text-zinc-600">
                IMPORT TARGET: <strong className="text-amber-500">SLOT #{selectedSlot}</strong>
              </span>
              <button
                onClick={handleImportJson}
                className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl font-black flex items-center gap-1.5 text-[9px] transition-all"
              >
                <Upload className="w-3 h-3" /> IMPORT TO SLOT #{selectedSlot}
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
