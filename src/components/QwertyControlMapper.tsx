import React, { useState, useEffect, useRef } from 'react';
import { KeyBindings } from '../types';
import { 
  ControlProfile, 
  getAllControlProfiles, 
  loadActiveProfileId, 
  saveActiveKeyBindings, 
  createCustomControlProfile, 
  deleteCustomControlProfile, 
  exportControlProfilesJson, 
  importControlProfilesJson,
  DEFAULT_BOLD_BINDINGS
} from '../utils/controlProfilesStore';
import { 
  Keyboard, 
  RotateCcw, 
  Check, 
  Sparkles, 
  Smartphone, 
  ShieldCheck, 
  Gamepad2, 
  Sliders, 
  Save, 
  Plus, 
  Trash2, 
  Download, 
  Upload, 
  HardDrive, 
  CheckCircle2, 
  FolderArchive,
  Disc
} from 'lucide-react';
import { GameBoyCore } from '../emulator/gbcCore';
import { OpticalTrackpadJoystick } from './OpticalTrackpadJoystick';

interface QwertyControlMapperProps {
  keyBindings: KeyBindings;
  onUpdateKeyBindings: (bindings: KeyBindings) => void;
  emulator?: GameBoyCore;
}

type GbInputKey = keyof KeyBindings;

interface GbInputDef {
  key: GbInputKey;
  label: string;
  badge: string;
  category: 'dpad' | 'action' | 'system' | 'bumper';
  description: string;
  colorClass: string;
  bgBadgeClass: string;
}

const GB_INPUTS: GbInputDef[] = [
  { key: 'up', label: 'D-Pad Up (▲)', badge: '▲ UP', category: 'dpad', description: 'Move North / Up in menus', colorClass: 'border-cyan-500 text-cyan-300', bgBadgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-800' },
  { key: 'left', label: 'D-Pad Left (◄)', badge: '◄ LEFT', category: 'dpad', description: 'Move West / Left in menus', colorClass: 'border-cyan-500 text-cyan-300', bgBadgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-800' },
  { key: 'down', label: 'D-Pad Down (▼)', badge: '▼ DOWN', category: 'dpad', description: 'Move South / Down in menus', colorClass: 'border-cyan-500 text-cyan-300', bgBadgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-800' },
  { key: 'right', label: 'D-Pad Right (►)', badge: '► RIGHT', category: 'dpad', description: 'Move East / Right in menus', colorClass: 'border-cyan-500 text-cyan-300', bgBadgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-800' },
  { key: 'a', label: 'Button A (Ⓐ)', badge: 'Ⓐ A', category: 'action', description: 'Primary action / Confirm / Jump', colorClass: 'border-emerald-500 text-emerald-300', bgBadgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800' },
  { key: 'b', label: 'Button B (Ⓑ)', badge: 'Ⓑ B', category: 'action', description: 'Secondary action / Cancel / Run', colorClass: 'border-rose-500 text-rose-300', bgBadgeClass: 'bg-rose-950 text-rose-300 border-rose-800' },
  { key: 'start', label: 'Start Button', badge: 'START', category: 'system', description: 'Pause game / Start menu', colorClass: 'border-amber-500 text-amber-300', bgBadgeClass: 'bg-amber-950 text-amber-300 border-amber-800' },
  { key: 'select', label: 'Select Button', badge: 'SELECT', category: 'system', description: 'Option select / Map view', colorClass: 'border-amber-500 text-amber-300', bgBadgeClass: 'bg-amber-950 text-amber-300 border-amber-800' },
  { key: 'lBumper', label: 'L Trigger (Green Dial)', badge: 'L-BMP', category: 'bumper', description: 'Left Bumper / Call key trigger', colorClass: 'border-indigo-500 text-indigo-300', bgBadgeClass: 'bg-indigo-950 text-indigo-300 border-indigo-800' },
  { key: 'rBumper', label: 'R Trigger (Red End)', badge: 'R-BMP', category: 'bumper', description: 'Right Bumper / Hangup key trigger', colorClass: 'border-indigo-500 text-indigo-300', bgBadgeClass: 'bg-indigo-950 text-indigo-300 border-indigo-800' }
];

// Physical BlackBerry Bold 9900 Layout Matrix
const BOLD_KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ALT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL', 'ENTER']
];

export const QwertyControlMapper: React.FC<QwertyControlMapperProps> = ({
  keyBindings,
  onUpdateKeyBindings,
  emulator
}) => {
  const [listeningInput, setListeningInput] = useState<GbInputKey | null>(null);
  const [selectedInputForMapping, setSelectedInputForMapping] = useState<GbInputKey>('up');
  const [pressedKeyHistory, setPressedKeyHistory] = useState<string | null>(null);
  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);
  const [showTrackpadTester, setShowTrackpadTester] = useState<boolean>(true);

  // Control Profiles State
  const [profiles, setProfiles] = useState<ControlProfile[]>(() => getAllControlProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => loadActiveProfileId());
  const [isCreatingProfile, setIsCreatingProfile] = useState<boolean>(false);
  const [newProfileName, setNewProfileName] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshProfiles = () => {
    setProfiles(getAllControlProfiles());
    setActiveProfileId(loadActiveProfileId());
  };

  // Keyboard capture for rebinding
  useEffect(() => {
    if (!listeningInput) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      let keyName = e.key.toUpperCase();
      if (keyName === ' ') keyName = 'SPACE';
      if (keyName === 'ENTER') keyName = 'ENTER';
      if (keyName === 'BACKSPACE') keyName = 'BACKSPACE';
      if (keyName === 'DELETE') keyName = 'DEL';
      if (keyName === 'ESCAPE') keyName = 'ESCAPE';

      const updated = { ...keyBindings, [listeningInput]: keyName };
      onUpdateKeyBindings(updated);
      saveActiveKeyBindings(updated, activeProfileId);
      setPressedKeyHistory(keyName);
      setListeningInput(null);
      setSavedSuccessMsg(`Mapped ${GB_INPUTS.find(i => i.key === listeningInput)?.label} to '${keyName}' (Saved to localStorage)`);
      setTimeout(() => setSavedSuccessMsg(null), 3000);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [listeningInput, keyBindings, onUpdateKeyBindings, activeProfileId]);

  // Listener to highlight live pressed key
  useEffect(() => {
    const handleLiveKeyDown = (e: KeyboardEvent) => {
      let keyName = e.key.toUpperCase();
      if (keyName === ' ') keyName = 'SPACE';
      setPressedKeyHistory(keyName);
    };
    const handleLiveKeyUp = () => {
      setPressedKeyHistory(null);
    };

    window.addEventListener('keydown', handleLiveKeyDown);
    window.addEventListener('keyup', handleLiveKeyUp);
    return () => {
      window.removeEventListener('keydown', handleLiveKeyDown);
      window.removeEventListener('keyup', handleLiveKeyUp);
    };
  }, []);

  const handleSelectProfile = (profile: ControlProfile) => {
    onUpdateKeyBindings(profile.bindings);
    setActiveProfileId(profile.id);
    saveActiveKeyBindings(profile.bindings, profile.id);
    setSavedSuccessMsg(`Activated profile '${profile.name}' & saved preferences!`);
    setTimeout(() => setSavedSuccessMsg(null), 3000);
  };

  const handleCreateProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;

    const created = createCustomControlProfile(newProfileName, keyBindings);
    refreshProfiles();
    setActiveProfileId(created.id);
    setIsCreatingProfile(false);
    setNewProfileName('');
    setSavedSuccessMsg(`Created custom control profile '${created.name}'!`);
    setTimeout(() => setSavedSuccessMsg(null), 3500);
  };

  const handleDeleteProfile = (e: React.MouseEvent, profileId: string, name: string) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete profile '${name}' from localStorage?`)) {
      deleteCustomControlProfile(profileId);
      refreshProfiles();
      onUpdateKeyBindings(DEFAULT_BOLD_BINDINGS);
      setSavedSuccessMsg(`Deleted profile '${name}'. Reverted to default.`);
      setTimeout(() => setSavedSuccessMsg(null), 3000);
    }
  };

  const handleExportProfiles = () => {
    const jsonStr = exportControlProfilesJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `berrygbc-control-profiles-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSavedSuccessMsg('Exported control profiles to JSON!');
    setTimeout(() => setSavedSuccessMsg(null), 3000);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const imported = importControlProfilesJson(content);
        if (imported > 0) {
          refreshProfiles();
          setSavedSuccessMsg(`Successfully imported ${imported} control profile(s)!`);
        } else {
          setSavedSuccessMsg('Import failed: invalid profile file format.');
        }
        setTimeout(() => setSavedSuccessMsg(null), 3500);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleVirtualKeyClick = (physKey: string) => {
    let updated: KeyBindings;
    if (listeningInput) {
      updated = { ...keyBindings, [listeningInput]: physKey };
      setListeningInput(null);
      setSavedSuccessMsg(`Mapped ${GB_INPUTS.find(i => i.key === listeningInput)?.label} to '${physKey}' (Saved)`);
    } else {
      updated = { ...keyBindings, [selectedInputForMapping]: physKey };
      setSavedSuccessMsg(`Mapped ${GB_INPUTS.find(i => i.key === selectedInputForMapping)?.label} to '${physKey}' (Saved)`);
    }
    onUpdateKeyBindings(updated);
    saveActiveKeyBindings(updated, activeProfileId);
    setTimeout(() => setSavedSuccessMsg(null), 3000);
  };

  const getGbBadgeForPhysicalKey = (physKey: string): GbInputDef | null => {
    const upperKey = physKey.toUpperCase();
    for (const inputDef of GB_INPUTS) {
      const boundKey = (keyBindings[inputDef.key] || '').toUpperCase();
      if (boundKey === upperKey) {
        return inputDef;
      }
      if (upperKey === 'DIAL' && (boundKey === 'DIAL' || boundKey === 'CALL' || boundKey === 'GREEN')) return inputDef;
      if (upperKey === 'END' && (boundKey === 'END' || boundKey === 'RED' || boundKey === 'HANGUP')) return inputDef;
    }
    return null;
  };

  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl text-slate-100 font-sans space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-cyan-500/20 rounded-xl border border-cyan-500/40 text-cyan-400">
            <Keyboard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-100 tracking-tight flex items-center gap-2">
              BlackBerry Bold 9900 QWERTY Control Mapper
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                Interactive Remapper
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Customize controls and manage profile layouts stored persistently in localStorage.
            </p>
          </div>
        </div>

        {/* Persistence Status Badge */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-950/80 border border-emerald-800/80 rounded-lg text-emerald-300">
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold">Auto-Restored from localStorage</span>
          </span>
        </div>
      </div>

      {/* Control Profile Manager Panel */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-850 pb-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h4 className="text-xs font-bold text-slate-200 tracking-wide uppercase">
              Custom Control Profiles (localStorage)
            </h4>
            <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-300 font-mono">
              Active: {activeProfile?.name || 'Default'}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setIsCreatingProfile(!isCreatingProfile)}
              className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Current Layout
            </button>

            <button
              onClick={handleExportProfiles}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs flex items-center gap-1"
              title="Export all profiles to JSON"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              Export JSON
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs flex items-center gap-1"
              title="Import profiles from JSON"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              Import JSON
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImportFileChange} 
              accept=".json" 
              className="hidden" 
            />
          </div>
        </div>

        {/* Save New Profile Form Modal / Drawer */}
        {isCreatingProfile && (
          <form onSubmit={handleCreateProfileSubmit} className="bg-slate-900 border border-cyan-500/50 p-3 rounded-xl space-y-2 animate-fadeIn">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Save Current Keybindings as Custom Profile
              </span>
              <button 
                type="button" 
                onClick={() => setIsCreatingProfile(false)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Profile Name (e.g., Speedrun WASD, One-Handed Thumb)"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-lg text-xs shadow"
              >
                Save Profile
              </button>
            </div>
          </form>
        )}

        {/* Profiles Selector Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {profiles.map((p) => {
            const isActive = p.id === activeProfileId;
            return (
              <div
                key={p.id}
                onClick={() => handleSelectProfile(p)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between relative group ${
                  isActive
                    ? 'bg-slate-900 border-cyan-500 ring-1 ring-cyan-500/50 shadow-lg'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-xs text-slate-200 truncate">{p.name}</span>
                    {isActive ? (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> ACTIVE
                      </span>
                    ) : (
                      <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                        p.isBuiltIn ? 'bg-slate-800 text-slate-400' : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                      }`}>
                        {p.isBuiltIn ? 'Preset' : 'Custom'}
                      </span>
                    )}
                  </div>
                  {p.description && (
                    <p className="text-[10px] text-slate-400 line-clamp-2">{p.description}</p>
                  )}
                </div>

                <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>D-Pad: {p.bindings.up}{p.bindings.left}{p.bindings.down}{p.bindings.right}</span>
                  {!p.isBuiltIn && (
                    <button
                      onClick={(e) => handleDeleteProfile(e, p.id, p.name)}
                      className="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-rose-950/50 transition-colors"
                      title="Delete profile from localStorage"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Success / Remap Banner */}
      {savedSuccessMsg && (
        <div className="bg-emerald-950/80 border border-emerald-600/80 text-emerald-200 text-xs px-3.5 py-2 rounded-xl flex items-center gap-2 shadow-lg animate-pulse">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{savedSuccessMsg}</span>
        </div>
      )}

      {listeningInput && (
        <div className="bg-amber-950/90 border-2 border-amber-500/80 text-amber-200 text-xs p-3 rounded-xl flex items-center justify-between shadow-xl animate-bounce">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-amber-400 animate-spin" />
            <span>Press any physical key on your keyboard to map <strong>{GB_INPUTS.find(i => i.key === listeningInput)?.label}</strong> (or click a key below)...</span>
          </div>
          <button 
            onClick={() => setListeningInput(null)}
            className="px-2 py-0.5 bg-amber-900 hover:bg-amber-800 text-amber-100 rounded text-[10px] font-bold"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Interactive Visual BlackBerry Bold 9900 Keyboard */}
      <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 shadow-inner flex flex-col items-center">
        <div className="text-xs font-semibold text-slate-300 mb-3 flex items-center justify-between w-full max-w-xl px-2">
          <span className="flex items-center gap-1.5 text-cyan-400">
            <Smartphone className="w-4 h-4" /> Interactive BlackBerry Bold Physical Keyboard
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            Active Key: <strong className="text-cyan-300">{pressedKeyHistory || 'None'}</strong>
          </span>
        </div>

        {/* Top Hardware Control Row (Dial, Menu, Trackpad, Back, End) */}
        <div className="w-full max-w-xl mb-3 flex items-center justify-between gap-2 px-2">
          {/* Dial Green Call Key */}
          {(() => {
            const gb = getGbBadgeForPhysicalKey('DIAL');
            return (
              <button
                onClick={() => handleVirtualKeyClick('DIAL')}
                className={`flex-1 h-9 rounded-xl border text-xs font-bold font-mono transition-all flex flex-col items-center justify-center relative shadow ${
                  gb ? 'bg-indigo-950 border-indigo-600 text-emerald-400 shadow-emerald-950' : 'bg-slate-900 border-slate-700 text-emerald-400 hover:bg-slate-800'
                }`}
                title="Green Call Dial Key (L Bumper Trigger)"
              >
                <span>📞 CALL</span>
                {gb && (
                  <span className={`text-[8px] px-1 rounded font-bold ${gb.bgBadgeClass}`}>
                    {gb.badge}
                  </span>
                )}
              </button>
            );
          })()}

          {/* Menu Button */}
          <button
            onClick={() => handleVirtualKeyClick('M')}
            className="w-14 h-9 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center shadow"
            title="BlackBerry Menu Key"
          >
            🍇
          </button>

          {/* Optical Trackpad */}
          <div 
            onClick={() => setShowTrackpadTester(!showTrackpadTester)}
            className={`w-12 h-9 rounded-xl border-2 flex items-center justify-center shadow-inner cursor-pointer transition-all ${
              showTrackpadTester
                ? 'bg-amber-950/60 border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                : 'bg-slate-900 border-slate-600 hover:border-cyan-500'
            }`}
            title="Optical Trackpad / Joystick (Click to toggle interactive tester)"
          >
            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
              showTrackpadTester ? 'bg-amber-500 border-amber-400' : 'bg-slate-700 border-slate-500'
            }`}>
              <div className="w-1.5 h-1.5 rounded-sm bg-black" />
            </div>
          </div>

          {/* Back Button */}
          <button
            onClick={() => handleVirtualKeyClick('ESCAPE')}
            className="w-14 h-9 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center shadow"
            title="BlackBerry Back Key"
          >
            ↩
          </button>

          {/* End Red Call Key */}
          {(() => {
            const gb = getGbBadgeForPhysicalKey('END');
            return (
              <button
                onClick={() => handleVirtualKeyClick('END')}
                className={`flex-1 h-9 rounded-xl border text-xs font-bold font-mono transition-all flex flex-col items-center justify-center relative shadow ${
                  gb ? 'bg-indigo-950 border-indigo-600 text-rose-400 shadow-rose-950' : 'bg-slate-900 border-slate-700 text-rose-400 hover:bg-slate-800'
                }`}
                title="Red End Key (R Bumper Trigger)"
              >
                <span>🛑 END</span>
                {gb && (
                  <span className={`text-[8px] px-1 rounded font-bold ${gb.bgBadgeClass}`}>
                    {gb.badge}
                  </span>
                )}
              </button>
            );
          })()}
        </div>

        {/* QWERTY Row 1 */}
        <div className="flex justify-center gap-1.5 mb-1.5 w-full max-w-xl">
          {BOLD_KEYBOARD_ROWS[0].map((k) => {
            const gb = getGbBadgeForPhysicalKey(k);
            const isPressed = pressedKeyHistory?.toUpperCase() === k;
            return (
              <button
                key={k}
                onClick={() => handleVirtualKeyClick(k)}
                className={`flex-1 h-10 rounded-lg text-xs font-bold font-mono transition-all border flex flex-col items-center justify-center relative shadow ${
                  isPressed
                    ? 'bg-cyan-400 text-black border-cyan-300 scale-95 shadow-cyan-500/50'
                    : gb
                    ? `${gb.bgBadgeClass} shadow-md`
                    : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800 hover:border-slate-700'
                }`}
              >
                <span>{k}</span>
                {gb && !isPressed && (
                  <span className="text-[8px] font-extrabold tracking-tighter opacity-90">
                    {gb.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* QWERTY Row 2 */}
        <div className="flex justify-center gap-1.5 mb-1.5 w-full max-w-xl">
          {BOLD_KEYBOARD_ROWS[1].map((k) => {
            const gb = getGbBadgeForPhysicalKey(k);
            const isPressed = pressedKeyHistory?.toUpperCase() === k;
            return (
              <button
                key={k}
                onClick={() => handleVirtualKeyClick(k)}
                className={`flex-1 h-10 rounded-lg text-xs font-bold font-mono transition-all border flex flex-col items-center justify-center relative shadow ${
                  isPressed
                    ? 'bg-cyan-400 text-black border-cyan-300 scale-95 shadow-cyan-500/50'
                    : gb
                    ? `${gb.bgBadgeClass} shadow-md`
                    : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800 hover:border-slate-700'
                }`}
              >
                <span>{k}</span>
                {gb && !isPressed && (
                  <span className="text-[8px] font-extrabold tracking-tighter opacity-90">
                    {gb.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* QWERTY Row 3 */}
        <div className="flex justify-center gap-1.5 w-full max-w-xl">
          {BOLD_KEYBOARD_ROWS[2].map((k) => {
            const gb = getGbBadgeForPhysicalKey(k === 'DEL' ? 'BACKSPACE' : k);
            const isPressed = pressedKeyHistory?.toUpperCase() === k || (k === 'DEL' && pressedKeyHistory === 'BACKSPACE');
            return (
              <button
                key={k}
                onClick={() => handleVirtualKeyClick(k === 'DEL' ? 'BACKSPACE' : k)}
                className={`h-10 rounded-lg text-[10px] font-bold font-mono transition-all border flex flex-col items-center justify-center relative shadow ${
                  k === 'ENTER' || k === 'DEL' ? 'flex-[1.5]' : 'flex-1'
                } ${
                  isPressed
                    ? 'bg-cyan-400 text-black border-cyan-300 scale-95 shadow-cyan-500/50'
                    : gb
                    ? `${gb.bgBadgeClass} shadow-md`
                    : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800 hover:border-slate-700'
                }`}
              >
                <span>{k === 'DEL' ? 'DEL ⌫' : k === 'ENTER' ? 'ENTER ↵' : k}</span>
                {gb && !isPressed && (
                  <span className="text-[8px] font-extrabold tracking-tighter opacity-90">
                    {gb.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optical Trackpad as D-Pad / Joystick Live Controller Panel */}
      {emulator && showTrackpadTester && (
        <div className="w-full max-w-xl mx-auto mb-4">
          <OpticalTrackpadJoystick emulator={emulator} />
        </div>
      )}

      {/* Game Boy Input Mapping Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        {GB_INPUTS.map((gb) => {
          const boundKey = (keyBindings[gb.key] || 'Unmapped').toUpperCase();
          const isListening = listeningInput === gb.key;
          const isSelected = selectedInputForMapping === gb.key;

          return (
            <div 
              key={gb.key}
              onClick={() => setSelectedInputForMapping(gb.key)}
              className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                isListening
                  ? 'bg-amber-950/60 border-amber-500 ring-2 ring-amber-500/50'
                  : isSelected
                  ? 'bg-slate-800/90 border-cyan-600 shadow-md'
                  : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] border ${gb.bgBadgeClass}`}>
                    {gb.badge}
                  </span>
                  <span className="font-semibold text-slate-200">{gb.label}</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans">{gb.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-slate-900 border border-slate-700 text-cyan-300 font-mono font-bold rounded-lg text-xs shadow-inner min-w-[50px] text-center">
                  {boundKey}
                </span>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setListeningInput(gb.key);
                  }}
                  className="px-2.5 py-1 bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 rounded-lg text-[11px] font-semibold flex items-center gap-1 shadow"
                >
                  <Sliders className="w-3 h-3 text-cyan-400" />
                  Rebind
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Target Policy Footer */}
      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between font-mono">
        <span className="flex items-center gap-1.5 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          BlackBerry Java Platform Mapping
        </span>
        <span className="text-[10px] text-slate-500">
          Native <code className="text-cyan-300">net.rim.device.api.ui.KeyChangeListener</code> layout persistent in <code className="text-emerald-400">localStorage</code>.
        </span>
      </div>

    </div>
  );
};
