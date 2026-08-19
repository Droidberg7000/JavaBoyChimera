import React, { useEffect, useRef, useState } from 'react';
import { GameBoyCore } from '../emulator/gbcCore';
import { KeyBindings, RomInfo } from '../types';
import { HOMEBREW_ROMS } from '../emulator/homebrewRoms';
import { saveGameStateToSlot, loadGameStateFromSlot, getSaveStateFromSlot, exportStateToJson, importStateFromJson } from '../emulator/saveStateStore';
import { 
  Play, 
  Pause, 
  RefreshCw, 
  Upload, 
  Settings, 
  Keyboard, 
  Volume2, 
  VolumeX,
  HardDrive, 
  Smartphone, 
  ShieldCheck, 
  Save, 
  Download, 
  FileUp, 
  Sparkles, 
  Sliders, 
  Battery, 
  Zap, 
  Radio, 
  Cpu, 
  Wrench, 
  ExternalLink, 
  Layers,
  FolderArchive,
  Camera,
  Maximize2,
  Minimize2,
  RotateCcw,
  Terminal,
  Grid,
  Archive,
  FileCode,
  Star,
  StarOff,
  BookmarkCheck,
  Database,
  Clock,
  Cable,
  Usb,
  Headphones,
  Film,
  MessageSquare,
  Flame,
  Bot,
  Navigation
} from 'lucide-react';
import { 
  getFavoriteRomNames, 
  toggleFavoriteRomName, 
  isRomFavorite, 
  getFavoriteSlotNumber, 
  getPrioritizedRoms 
} from '../utils/favoriteRomsStore';
import { QwertyControlMapper } from './QwertyControlMapper';
import { CheatManagerModal } from './CheatManagerModal';
import { SaveStatePanel } from './SaveStatePanel';
import { MatchmakingScreen } from './MatchmakingScreen';
import { RomExplorerGrid } from './RomExplorerGrid';
import { RealDeviceDeployer } from './RealDeviceDeployer';
import { SourceCodeViewer } from './SourceCodeViewer';
import { BuildWorkbench } from './BuildWorkbench';
import { PersistentStoreSyncPanel } from './PersistentStoreSyncPanel';
import { HardwareIOStudio } from './HardwareIOStudio';
import { HardwareMatrixEngine } from './HardwareMatrixEngine';
import { RetroWebArchiveStudio } from './RetroWebArchiveStudio';
import { StorageAndRenderingPanel } from './StorageAndRenderingPanel';
import { RtcAndBatteryStudio } from './RtcAndBatteryStudio';
import { UsbHardwareBridgeStudio } from './UsbHardwareBridgeStudio';
import { HardwareSensorsAndGpuStudio } from './HardwareSensorsAndGpuStudio';
import { OpenAlAndMediaStudio } from './OpenAlAndMediaStudio';
import { PictoChatStudio } from './PictoChatStudio';
import { N64ExpansionPakStudio } from './N64ExpansionPakStudio';
import { AutoAvUpscalerStudio } from './AutoAvUpscalerStudio';
import { AiPlayer2Studio } from './AiPlayer2Studio';
import { AudioMonitor } from './AudioMonitor';
import { HardwareTelemetryHUD } from './HardwareTelemetryHUD';
import { NetplaySessionOverlay } from './NetplaySessionOverlay';
import { GangsterOverlayTerminal } from './GangsterOverlayTerminal';
import { OpticalTrackpadJoystick } from './OpticalTrackpadJoystick';
import { netplayEngineInstance, NetplayPeerState } from '../emulator/netplayEngine';
import { hardwareManager, HardwareState } from '../emulator/hardware/BlackBerryHardwareManager';

interface Props {
  emulator: GameBoyCore;
  keyBindings: KeyBindings;
  onUpdateKeyBindings: (bindings: KeyBindings) => void;
  selectedRom: RomInfo | null;
  onSelectRom: (rom: RomInfo) => void;
  frameBudgetExceeded?: boolean;
  autoUpscaleHQActive?: boolean;
  autoUpscaleAlgorithm?: 'xBRZ_4X' | 'HQ4X' | 'NEAREST_FAST';
}

export const BlackBerryDevice: React.FC<Props> = ({
  emulator,
  keyBindings,
  onUpdateKeyBindings,
  selectedRom,
  onSelectRom,
  frameBudgetExceeded = false,
  autoUpscaleHQActive = true,
  autoUpscaleAlgorithm = 'xBRZ_4X'
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fps, setFps] = useState<number>(60);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const [audioVolume, setAudioVolume] = useState<number>(80);

  // Main Studio Workbench Tabs
  const [mainTab, setMainTab] = useState<'sideload' | 'screen' | 'netplay' | 'source' | 'build' | 'roms' | 'states' | 'cheats' | 'hardware' | 'controls' | 'matrix' | 'archive' | 'storage' | 'rtc' | 'usb' | 'sensors_gpu' | 'openal_media' | 'pictochat' | 'n64_expansion' | 'av_upscale' | 'ai_player2'>('matrix');
  
  // BBOS 7.1 Gangster Edition Overlay Terminal State
  const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(false);
  const [terminalMode, setTerminalMode] = useState<'floating' | 'docked' | 'fullscreen'>('floating');

  const [netplayState, setNetplayState] = useState<NetplayPeerState>(() => netplayEngineInstance.getState());
  const [hardwareState, setHardwareState] = useState<HardwareState | null>(null);

  useEffect(() => {
    hardwareManager.attachToEmulator(emulator);
    const unsubscribe = hardwareManager.subscribe((state) => {
      setHardwareState(state);
    });
    return () => {
      unsubscribe();
    };
  }, [emulator]);

  useEffect(() => {
    hardwareManager.updateNetworkStatus(netplayState);
  }, [netplayState]);
  
  // Display Scaling & Shader options (Clean, No Fake Phone Bezel)
  const [displayScale, setDisplayScale] = useState<'native_9930' | 'full_vga' | '3x' | '2x' | '1x' | 'fit'>('native_9930');
  const [lcdFilter, setLcdFilter] = useState<'none' | 'pixelgrid' | 'scanlines' | 'amber' | 'crt' | 'gba_sp'>('gba_sp');
  const [lcdGhosting, setLcdGhosting] = useState<boolean>(true);
  const [screenGlow, setScreenGlow] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Emulator parameters
  const [isTurbo, setIsTurbo] = useState<boolean>(false);
  const [frameSkipMode, setFrameSkipMode] = useState<'auto' | 'manual' | 'off'>('auto');
  const [frameSkipInterval, setFrameSkipInterval] = useState<number>(2);
  const [frameSkipStats, setFrameSkipStats] = useState<{ skipRate: number; rendered: number; skipped: number; autoLevel: number }>({ skipRate: 0, rendered: 0, skipped: 0, autoLevel: 0 });
  const [keypadSound, setKeypadSound] = useState<boolean>(true);

  // Favorite ROM Slots (persisted in localStorage)
  const [favorites, setFavorites] = useState<string[]>(() => getFavoriteRomNames());

  const [saveStateMsg, setSaveStateMsg] = useState<string | null>(null);

  const handleToggleFavorite = (romName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = toggleFavoriteRomName(romName);
    setFavorites(updated);
    const slot = getFavoriteSlotNumber(romName, updated);
    if (slot !== -1) {
      setSaveStateMsg(`Designated '${romName}' as Favorite Slot #${slot} (Saved to localStorage & prioritized on boot)`);
    } else {
      setSaveStateMsg(`Removed '${romName}' from Favorite slots`);
    }
    setTimeout(() => setSaveStateMsg(null), 3500);
  };

  const playKeyClick = () => {
    if (keypadSound && !isAudioMuted) {
      try {
        emulator.playBeep(2600);
      } catch (e) {}
    }
  };

  const handleQuickSave = (slot: string) => {
    saveGameStateToSlot(slot, emulator, canvasRef.current);
    setSaveStateMsg(`Saved state to Slot ${slot.toUpperCase()}`);
    setTimeout(() => setSaveStateMsg(null), 3000);
  };

  const handleQuickLoad = (slot: string) => {
    const ok = loadGameStateFromSlot(slot, emulator);
    if (ok) {
      setSaveStateMsg(`Loaded state from Slot ${slot.toUpperCase()}`);
      setIsPlaying(true);
    } else {
      setSaveStateMsg(`No save state found in Slot ${slot.toUpperCase()}`);
    }
    setTimeout(() => setSaveStateMsg(null), 3000);
  };

  const handleTakeScreenshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `BerryGBC_${selectedRom?.name || 'Screenshot'}_${Date.now()}.png`;
    link.click();
    setSaveStateMsg('Screenshot captured and saved!');
    setTimeout(() => setSaveStateMsg(null), 3000);
  };

  // BlackBerry Trackpad Touch-Gesture Engine (.bbos-screen-wrapper)
  const trackpadStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const activeSwipeDirRef = useRef<'up' | 'down' | 'left' | 'right' | null>(null);
  const [activeGestureDir, setActiveGestureDir] = useState<'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | null>(null);
  const [gestureDistance, setGestureDistance] = useState<number>(0);

  const handleTrackpadTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      trackpadStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: performance.now()
      };
    }
  };

  const handleTrackpadTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!trackpadStartRef.current || e.touches.length !== 1) return;

    const dx = e.touches[0].clientX - trackpadStartRef.current.x;
    const dy = e.touches[0].clientY - trackpadStartRef.current.y;
    const dist = Math.round(Math.hypot(dx, dy));
    setGestureDistance(dist);
    
    // BlackBerry trackpad gesture sensitivity threshold (12px for responsive navigation)
    const SWIPE_THRESHOLD = 12; 
    
    if (dist >= SWIPE_THRESHOLD) {
      const angle = Math.atan2(dy, dx) * (180 / Math.PI); // -180 to 180 degrees
      let swipeDir: 'up' | 'down' | 'left' | 'right';

      if (angle >= -135 && angle < -45) {
        swipeDir = 'up';
      } else if (angle >= 45 && angle < 135) {
        swipeDir = 'down';
      } else if (angle >= -45 && angle < 45) {
        swipeDir = 'right';
      } else {
        swipeDir = 'left';
      }

      if (activeSwipeDirRef.current !== swipeDir) {
        if (activeSwipeDirRef.current) {
          emulator.setJoypad(activeSwipeDirRef.current, false);
        }
        emulator.setJoypad(swipeDir, true);
        activeSwipeDirRef.current = swipeDir;
        const upperDir = swipeDir.toUpperCase() as 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
        setActiveGestureDir(upperDir);
        setActiveKey(upperDir);
      }
      
      // Update origin point to allow continuous fluid trackpad sliding
      trackpadStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: performance.now()
      };
    }
  };

  const handleTrackpadTouchEnd = () => {
    if (activeSwipeDirRef.current) {
      emulator.setJoypad(activeSwipeDirRef.current, false);
      activeSwipeDirRef.current = null;
    }
    setActiveGestureDir(null);
    setGestureDistance(0);
    setActiveKey(null);
    trackpadStartRef.current = null;
  };

  const handleTrackpadMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    trackpadStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
  };

  const handleTrackpadMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackpadStartRef.current || e.buttons !== 1) return;
    const dx = e.clientX - trackpadStartRef.current.x;
    const dy = e.clientY - trackpadStartRef.current.y;
    const dist = Math.round(Math.hypot(dx, dy));
    setGestureDistance(dist);

    const SWIPE_THRESHOLD = 12;
    if (dist >= SWIPE_THRESHOLD) {
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      let swipeDir: 'up' | 'down' | 'left' | 'right';

      if (angle >= -135 && angle < -45) {
        swipeDir = 'up';
      } else if (angle >= 45 && angle < 135) {
        swipeDir = 'down';
      } else if (angle >= -45 && angle < 45) {
        swipeDir = 'right';
      } else {
        swipeDir = 'left';
      }

      if (activeSwipeDirRef.current !== swipeDir) {
        if (activeSwipeDirRef.current) {
          emulator.setJoypad(activeSwipeDirRef.current, false);
        }
        emulator.setJoypad(swipeDir, true);
        activeSwipeDirRef.current = swipeDir;
        const upperDir = swipeDir.toUpperCase() as 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
        setActiveGestureDir(upperDir);
        setActiveKey(upperDir);
      }
      trackpadStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
    }
  };

  // Initialize offscreen canvas once for sharp 160x144 scaling
  useEffect(() => {
    const off = document.createElement('canvas');
    off.width = 160;
    off.height = 144;
    offscreenRef.current = off;
  }, []);

  // Auto-load selected ROM into emulator
  useEffect(() => {
    if (selectedRom) {
      emulator.loadRom(selectedRom.data, selectedRom.name);
      setIsPlaying(true);
    }
  }, [selectedRom, emulator]);

  // Synchronize Frame-Skip mode with GameBoyCore emulator
  useEffect(() => {
    if (emulator) {
      emulator.setFrameSkipMode(frameSkipMode, frameSkipInterval);
    }
  }, [emulator, frameSkipMode, frameSkipInterval]);

  // Synchronize Netplay Engine State
  useEffect(() => {
    netplayEngineInstance.setOnStateChange((state) => {
      setNetplayState(state);
    });
  }, []);

  // Synchronize Audio Pulse with Visual Monitor
  const handleAudioPulseRegister = (callback: (freq: number) => void) => {
    emulator.onAudioPulse = callback;
  };

  // Main 60Hz Locked Render Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let lastFrameTime = performance.now();
    let frames = 0;
    const targetInterval = 1000 / 60; // 16.66ms for 60 FPS

    const renderLoop = (currentTime: number) => {
      const elapsed = currentTime - lastFrameTime;

      if (elapsed >= targetInterval || isTurbo) {
        lastFrameTime = currentTime - (elapsed % targetInterval);

        if (isPlaying && emulator) {
          // Sync Netplay inputs if peer connected
          if (netplayState.connected) {
            netplayEngineInstance.updateLocalInput({
              up: emulator.joypadState.up,
              down: emulator.joypadState.down,
              left: emulator.joypadState.left,
              right: emulator.joypadState.right,
              a: emulator.joypadState.a,
              b: emulator.joypadState.b,
              select: emulator.joypadState.select,
              start: emulator.joypadState.start
            });

            const remoteMask = netplayEngineInstance.getRemotePeerInputMask();
            if (remoteMask & 0x01) emulator.setJoypad('right', true);
            if (remoteMask & 0x02) emulator.setJoypad('left', true);
            if (remoteMask & 0x04) emulator.setJoypad('up', true);
            if (remoteMask & 0x08) emulator.setJoypad('down', true);
            if (remoteMask & 0x10) emulator.setJoypad('a', true);
            if (remoteMask & 0x20) emulator.setJoypad('b', true);
            if (remoteMask & 0x40) emulator.setJoypad('select', true);
            if (remoteMask & 0x80) emulator.setJoypad('start', true);
          }

          const rendered1 = emulator.frame();
          let rendered2 = false;
          if (isTurbo) {
            rendered2 = emulator.frame();
          }
          
          if (rendered1 || rendered2) {
            const canvas = canvasRef.current;
            if (canvas) {
              const ctx = canvas.getContext('2d');
              if (ctx) {
                let offCanvas = offscreenRef.current;
                if (!offCanvas) {
                  offCanvas = document.createElement('canvas');
                  offCanvas.width = 160;
                  offCanvas.height = 144;
                  offscreenRef.current = offCanvas;
                }

                const offCtx = offCanvas.getContext('2d');
                if (offCtx) {
                  const imgData = offCtx.createImageData(160, 144);
                  const buf32 = new Uint32Array(imgData.data.buffer);
                  buf32.set(emulator.frameBuffer);
                  offCtx.putImageData(imgData, 0, 0);

                  ctx.imageSmoothingEnabled = false;
                  
                  // If low-power mobile frame budget is exceeded, bypass multi-pass alpha ghosting to preserve 60fps
                  if (lcdGhosting && !frameBudgetExceeded) {
                    ctx.globalAlpha = 0.65;
                    ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
                    ctx.globalAlpha = 1.0;
                  } else {
                    ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
                  }
                }
              }
            }
          }
        }

        frames++;
      }

      const now = performance.now();
      // Throttle non-essential telemetry re-renders to every 2000ms if budget is exceeded, or 1000ms normally
      const telemetryInterval = frameBudgetExceeded ? 2000 : 1000;
      if (now - lastTime >= telemetryInterval) {
        setFps(Math.round((frames * 1000) / (now - lastTime)));
        frames = 0;
        lastTime = now;
        if (emulator) {
          const stats = emulator.getFrameSkipStats();
          setFrameSkipStats({
            skipRate: stats.skipRatePercent,
            rendered: stats.rendered,
            skipped: stats.skipped,
            autoLevel: stats.autoLevel
          });
        }
      }

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, emulator, lcdGhosting, isTurbo, frameSkipMode, frameSkipInterval, frameBudgetExceeded]);

  // Physical keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement || 
        e.target instanceof HTMLTextAreaElement || 
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      let key = e.key.toUpperCase();
      if (key === ' ') key = 'SPACE';
      if (key === 'BACKSPACE') key = 'DEL';
      if (key === 'ENTER') key = 'ENTER';
      setActiveKey(key);
      playKeyClick();

      // Check Phase 35 QWERTY Macro Trigger
      const macroRes = netplayEngineInstance.handleQwertyMacroKey(e.key);
      if (macroRes.isMacro && netplayState.connected) {
        setSaveStateMsg(`[Macro Activated]: ${macroRes.actionDesc}`);
        setTimeout(() => setSaveStateMsg(null), 2500);
      }

      if (key === keyBindings.up.toUpperCase()) emulator.setJoypad('up', true);
      if (key === keyBindings.left.toUpperCase()) emulator.setJoypad('left', true);
      if (key === keyBindings.down.toUpperCase()) emulator.setJoypad('down', true);
      if (key === keyBindings.right.toUpperCase()) emulator.setJoypad('right', true);
      if (key === keyBindings.a.toUpperCase()) { 
        emulator.setJoypad('a', true); 
        if (!isAudioMuted) emulator.playBeep(523); 
      }
      if (key === keyBindings.b.toUpperCase()) { 
        emulator.setJoypad('b', true); 
        if (!isAudioMuted) emulator.playBeep(440); 
      }
      if (e.key === 'Enter' || key === keyBindings.start.toUpperCase()) emulator.setJoypad('start', true);
      if (e.key === 'Backspace' || key === keyBindings.select.toUpperCase()) emulator.setJoypad('select', true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement || 
        e.target instanceof HTMLTextAreaElement || 
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      let key = e.key.toUpperCase();
      if (key === ' ') key = 'SPACE';
      if (key === 'BACKSPACE') key = 'DEL';
      if (key === 'ENTER') key = 'ENTER';
      setActiveKey(null);

      // Release Phase 35 QWERTY Macro
      netplayEngineInstance.handleQwertyMacroRelease(e.key);

      if (key === keyBindings.up.toUpperCase()) emulator.setJoypad('up', false);
      if (key === keyBindings.left.toUpperCase()) emulator.setJoypad('left', false);
      if (key === keyBindings.down.toUpperCase()) emulator.setJoypad('down', false);
      if (key === keyBindings.right.toUpperCase()) emulator.setJoypad('right', false);
      if (key === keyBindings.a.toUpperCase()) emulator.setJoypad('a', false);
      if (key === keyBindings.b.toUpperCase()) emulator.setJoypad('b', false);
      if (e.key === 'Enter' || key === keyBindings.start.toUpperCase()) emulator.setJoypad('start', false);
      if (e.key === 'Backspace' || key === keyBindings.select.toUpperCase()) emulator.setJoypad('select', false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [emulator, keyBindings, isAudioMuted]);

  const handleStartGame = (rom: RomInfo) => {
    onSelectRom(rom);
    emulator.loadRom(rom.data, rom.name);
    setIsPlaying(true);
    setMainTab('screen');
  };

  const handleCustomRomUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const lowerName = file.name.toLowerCase();
      if (!lowerName.endsWith('.gb') && !lowerName.endsWith('.gbc')) {
        setSaveStateMsg('BerryGBC Pro emulates Game Boy (.gb) and Game Boy Color (.gbc) files only.');
        setTimeout(() => setSaveStateMsg(null), 5000);
        return;
      }
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result instanceof ArrayBuffer) {
          const bytes = new Uint8Array(evt.target.result);
          const customRom: RomInfo = {
            name: file.name.replace(/\.(gb|gbc)$/i, ''),
            filename: file.name,
            size: bytes.length,
            data: bytes,
            type: 'user',
            description: 'User-provided Game Boy / Game Boy Color ROM file.'
          };
          handleStartGame(customRom);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  // Canvas dimensions based on scale selection for BlackBerry Bold 9900/9930 (640x480 VGA Screen)
  const getCanvasDimensions = () => {
    switch (displayScale) {
      case '1x': return { width: 160, height: 144, className: 'w-[160px] h-[144px]' };
      case '2x': return { width: 320, height: 288, className: 'w-[320px] h-[288px]' };
      case '3x': return { width: 480, height: 432, className: 'w-[480px] h-[432px]' };
      case 'full_vga': return { width: 640, height: 480, className: 'w-[640px] h-[480px] object-fill shadow-2xl' };
      case 'fit': return { width: 640, height: 480, className: 'w-full max-w-[640px] aspect-[4/3]' };
      case 'native_9930':
      default: return { width: 480, height: 432, className: 'w-[480px] h-[432px] sm:w-[640px] sm:h-[480px] object-contain' };
    }
  };

  const canvasDim = getCanvasDimensions();

  return (
    <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 space-y-4 font-sans selection:bg-amber-500 selection:text-black">
      
      {/* Top Studio Bar & Tab Navigation - Gangster Edition */}
      <div className="bg-zinc-950 p-2.5 rounded-2xl border border-amber-500/20 shadow-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
        
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider">
          <button
            onClick={() => setMainTab('sideload')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'sideload'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>SIDELOAD</span>
          </button>

          <button
            onClick={() => setMainTab('screen')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'screen'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>DISPLAY</span>
          </button>

          <button
            onClick={() => setMainTab('netplay')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'netplay'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>NETPLAY</span>
          </button>

          <button
            onClick={() => setMainTab('source')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'source'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>SOURCE</span>
          </button>

          <button
            onClick={() => setMainTab('build')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'build'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>BUILD</span>
          </button>

          <button
            onClick={() => setMainTab('roms')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'roms'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>STORAGE</span>
          </button>

          <button
            onClick={() => setMainTab('states')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'states'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>STATES</span>
          </button>

          <button
            onClick={() => setMainTab('cheats')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'cheats'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>CHEATS</span>
          </button>

          <button
            onClick={() => setMainTab('hardware')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'hardware'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>HARDWARE I/O</span>
          </button>

          <button
            onClick={() => setMainTab('matrix')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'matrix'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>MATRIX & LOGIC</span>
          </button>

          <button
            onClick={() => setMainTab('controls')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'controls'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>CONTROLS</span>
          </button>

          <button
            onClick={() => setMainTab('archive')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'archive'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>RETRO ARCHIVE</span>
          </button>

          <button
            onClick={() => setMainTab('storage')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'storage'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>STORAGE & CACHE</span>
          </button>

          <button
            onClick={() => setMainTab('rtc')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'rtc'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>RTC & BATTERY</span>
          </button>

          <button
            onClick={() => setMainTab('usb')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'usb'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span>USB & ADB BRIDGE</span>
          </button>

          <button
            onClick={() => setMainTab('sensors_gpu')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'sensors_gpu'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>SENSORS & GPU</span>
          </button>

          <button
            onClick={() => setMainTab('openal_media')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'openal_media'
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-black text-zinc-500 hover:text-amber-500/80 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>OPENAL & MEDIA</span>
          </button>

          <button
            onClick={() => setMainTab('pictochat')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'pictochat'
                ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                : 'bg-black text-zinc-500 hover:text-emerald-400 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>PICTOCHAT</span>
          </button>

          <button
            onClick={() => setMainTab('n64_expansion')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'n64_expansion'
                ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.4)]'
                : 'bg-black text-zinc-500 hover:text-red-400 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>N64 EXP PAK</span>
          </button>

          <button
            onClick={() => setMainTab('ai_player2')}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              mainTab === 'ai_player2'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)] animate-pulse'
                : 'bg-black text-zinc-500 hover:text-indigo-400 hover:bg-zinc-900 border border-zinc-800'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI PLAYER 2</span>
          </button>

          <button
            onClick={() => setIsTerminalOpen(!isTerminalOpen)}
            className={`px-3 py-2 rounded-xl font-black flex items-center gap-2 transition-all ${
              isTerminalOpen
                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-pulse'
                : 'bg-zinc-950 text-amber-400 hover:bg-amber-500/10 border border-amber-500/30'
            }`}
            title="Toggle BBOS 7.1 Gangster Edition Overlay Terminal"
          >
            <Terminal className="w-3.5 h-3.5 text-amber-500" />
            <span>GANGSTER SHELL</span>
          </button>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center space-x-3 text-[10px] font-mono text-zinc-500 shrink-0 uppercase tracking-widest">
          <div className="flex items-center space-x-1.5 px-3 py-1 bg-black border border-amber-500/20 rounded-full">
            <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-amber-500 animate-pulse' : 'bg-zinc-700'}`}></span>
            <span className="text-amber-500/80 font-black">{fps} FPS</span>
          </div>
          
          <div className="hidden sm:flex items-center space-x-1 text-[9px] text-zinc-600">
            <span>TARGET: <b className="text-zinc-400">BOLD 9930 (640×480)</b></span>
          </div>
        </div>

      </div>

      {/* Floating Save/Alert Banner */}
      {saveStateMsg && (
        <div className="p-3 bg-black border border-amber-500/30 rounded-xl text-center text-[10px] font-mono text-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.1)] animate-fadeIn uppercase tracking-widest">
          {saveStateMsg}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: REAL PHYSICAL DEVICE SIDELOADING & FLASHING STATION                 */}
      {/* ========================================================================= */}
      {mainTab === 'sideload' && (
        <div className="space-y-4 animate-fadeIn">
          <RealDeviceDeployer />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DIRECT EMULATOR DISPLAY (CLEAN, NO SKEUOMORPHIC PLASTIC BEZEL)    */}
      {/* ========================================================================= */}
      {mainTab === 'screen' && (
        <div className="space-y-4 animate-fadeIn" ref={containerRef}>
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            
            {/* Left / Main Column: Direct Frameless Monitor Canvas */}
            <div className="lg:col-span-8 bg-zinc-950 p-4 rounded-3xl border border-amber-500/20 shadow-2xl flex flex-col items-center justify-center space-y-4">
              
              {/* Screen Top Bar */}
              <div className="w-full flex items-center justify-between px-2 text-[10px] font-mono text-zinc-500 border-b border-amber-500/10 pb-2 uppercase tracking-widest">
                <div className="flex items-center space-x-2">
                  <span className="font-black text-amber-500">{selectedRom?.name || 'GBC CORE'}</span>
                  <span className="text-[9px] px-1.5 py-0.2 bg-zinc-900 text-zinc-400 border border-zinc-800 rounded">
                    160x144 @ 60Hz
                  </span>
                </div>

                <div className="flex items-center space-x-4">
                  {/* Hardware Indicators */}
                  {hardwareState && (
                    <div className="flex items-center space-x-3 bg-black px-2 py-1 rounded border border-zinc-800">
                      {/* Status LED */}
                      <div className="flex items-center space-x-1.5">
                         <div 
                           className={`w-2 h-2 rounded-full shadow-[0_0_8px_currentColor] transition-opacity duration-75 ${
                             !hardwareState.ledColor || hardwareState.ledColor === 'none' ? 'opacity-10 bg-zinc-700 shadow-none' : 
                             hardwareState.ledColor === 'red' ? 'bg-red-500 text-red-500' :
                             hardwareState.ledColor === 'green' ? 'bg-green-500 text-green-500' :
                             hardwareState.ledColor === 'blue' ? 'bg-blue-500 text-blue-500' :
                             hardwareState.ledColor === 'amber' ? 'bg-amber-500 text-amber-500' : 'bg-white text-white'
                           } ${
                             hardwareState.ledPattern !== 'solid' && hardwareManager.getLedStatus().isActive ? 'opacity-100' : 
                             hardwareState.ledPattern !== 'solid' && !hardwareManager.getLedStatus().isActive ? 'opacity-20' : ''
                           }`}
                         />
                         <span className="text-[8px] text-zinc-600 font-bold">LED</span>
                      </div>
                      
                      {/* Battery Indicator */}
                      <div className="flex items-center space-x-1 text-zinc-400">
                        <Battery className={`w-3.5 h-3.5 ${hardwareState.batteryLevel <= 15 ? 'text-red-500 animate-pulse' : 'text-zinc-500'}`} />
                        <span className="text-[9px]">{hardwareState.batteryLevel}%</span>
                        {hardwareState.isCharging && <Zap className="w-2.5 h-2.5 text-amber-500 ml-0.5" />}
                      </div>
                    </div>
                  )}

                  {/* Display Scale Selector */}
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[9px] text-zinc-600">SCALE:</span>
                    {(['native_9930', 'full_vga', '3x', '2x', '1x', 'fit'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setDisplayScale(mode)}
                        className={`px-2 py-0.5 rounded text-[9px] font-black transition-all ${
                          displayScale === mode 
                            ? 'bg-amber-500 text-black shadow-md' 
                            : 'bg-zinc-900 text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {mode === 'native_9930' ? 'BOLD 9930' : mode === 'full_vga' ? '640x480 VGA' : mode.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  {/* BIOS Startup Control & Theme Toggle */}
                  <div className="flex items-center space-x-1.5 ml-2 border-l border-zinc-800 pl-2">
                    <span className="text-[9px] text-zinc-600">BIOS:</span>
                    <button
                      onClick={() => {
                        emulator.triggerBiosBoot();
                      }}
                      className="px-2 py-0.5 rounded text-[9px] font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-800/80 transition-all flex items-center space-x-1 shadow-sm"
                      title="Trigger Game Boy Color Boot Screen Animation"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>BOOT ANIM</span>
                    </button>
                    <button
                      onClick={() => {
                        emulator.biosTheme = emulator.biosTheme === 'chimera' ? 'cgb' : 'chimera';
                        emulator.triggerBiosBoot();
                      }}
                      className="px-2 py-0.5 rounded text-[9px] font-bold bg-purple-950/80 text-purple-300 border border-purple-500/40 hover:bg-purple-800/80 transition-all shadow-sm"
                      title="Toggle between Custom Chimera OS Startup and Classic CGB Retro Boot"
                    >
                      {emulator.biosTheme === 'chimera' ? 'CHIMERA OS' : 'CLASSIC CGB'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Direct Canvas Wrapper with Crisp Integer Rendering & Shaders */}
              <div 
                className={`relative p-2 bg-black rounded-2xl border border-amber-500/10 shadow-inner flex items-center justify-center overflow-hidden bbos-screen-wrapper cursor-crosshair ${lcdFilter === 'crt' ? 'shadow-[inset_0_0_60px_rgba(0,0,0,0.9)]' : ''}`}
                style={{ touchAction: 'none' }}
                onTouchStart={handleTrackpadTouchStart}
                onTouchMove={handleTrackpadTouchMove}
                onTouchEnd={handleTrackpadTouchEnd}
                onTouchCancel={handleTrackpadTouchEnd}
                onMouseDown={handleTrackpadMouseDown}
                onMouseMove={handleTrackpadMouseMove}
                onMouseUp={handleTrackpadTouchEnd}
                onMouseLeave={handleTrackpadTouchEnd}
              >
                {/* Dynamic BlackBerry OS Status LED Indicator for Battery, Link-Cable & System Activity */}
                {(() => {
                  let colorHex = '#10B981';
                  let label = 'LINK OK';
                  let isActive = true;

                  if (hardwareState) {
                    if (hardwareState.batteryLevel <= 15 && !hardwareState.isCharging) {
                      colorHex = '#EF4444';
                      label = 'BATTERY LOW';
                    } else if (hardwareState.isCharging) {
                      colorHex = '#F59E0B';
                      label = 'CHARGING';
                    } else if (netplayState.connected) {
                      colorHex = '#10B981';
                      label = 'LINK CABLE ONLINE';
                    } else if (netplayState.statusMessage && netplayState.statusMessage.toLowerCase().includes('connecting')) {
                      colorHex = '#3B82F6';
                      label = 'LINK CONNECTING';
                    } else if (hardwareState.ledColor && hardwareState.ledColor !== 'none') {
                      const colorMap: Record<string, string> = {
                        red: '#EF4444',
                        green: '#10B981',
                        blue: '#3B82F6',
                        amber: '#F59E0B',
                        white: '#FFFFFF',
                        purple: '#A855F7',
                        cyan: '#06B6D4'
                      };
                      colorHex = colorMap[hardwareState.ledColor] || '#10B981';
                      label = `LED ${hardwareState.ledColor.toUpperCase()}`;
                    } else if (!isPlaying) {
                      colorHex = '#6B7280';
                      label = 'PAUSED';
                      isActive = false;
                    }
                  }

                  const isBlinking = hardwareState ? (hardwareState.ledPattern !== 'solid') : false;
                  const isLit = isActive && (!isBlinking || hardwareManager.getLedStatus().isActive);
                  const opacity = isLit ? 1.0 : 0.2;
                  const boxShadow = isLit 
                    ? `0 0 10px ${colorHex}, 0 0 22px ${colorHex}99, inset 0 0 4px #FFFFFF99` 
                    : 'none';

                  return (
                    <div 
                      id="bbos-status-led-indicator"
                      className="absolute top-3 right-3 z-30 pointer-events-none flex items-center space-x-1.5 px-2 py-1 bg-black/75 backdrop-blur-md rounded-full border border-white/10 shadow-lg select-none transition-all duration-150"
                    >
                      <div 
                        className="relative w-2.5 h-2.5 rounded-full border border-white/40 transition-all duration-100 ease-out"
                        style={{
                          backgroundColor: colorHex,
                          opacity,
                          boxShadow
                        }}
                      >
                        {/* Specular highlight lens reflex */}
                        <div className="absolute top-0.5 left-0.5 w-0.5 h-0.5 bg-white rounded-full opacity-80" />
                      </div>
                      <span className="text-[8px] font-mono font-bold text-zinc-300 uppercase tracking-wider">
                        {label}
                      </span>
                    </div>
                  );
                })()}

                {/* Active Touch Trackpad Swipe Gesture Overlay Indicator */}
                {activeGestureDir && (
                  <div className="absolute top-3 left-3 z-30 pointer-events-none flex items-center space-x-1.5 px-2.5 py-1 bg-amber-500/90 text-black backdrop-blur-md rounded-full border border-amber-300/50 shadow-[0_0_15px_rgba(245,158,11,0.5)] select-none font-mono text-[9px] font-black uppercase tracking-wider">
                    <Navigation className="w-3 h-3 text-black animate-pulse" />
                    <span>TRACKPAD SWIPE: {activeGestureDir} ({gestureDistance}px)</span>
                  </div>
                )}
                
                {/* SVG Filter Definition for CRT */}
                {lcdFilter === 'crt' && (
                  <svg width="0" height="0" className="absolute">
                    <filter id="crt-curvature">
                      <feComponentTransfer>
                        <feFuncR type="linear" slope="1.1" />
                        <feFuncG type="linear" slope="1.05" />
                        <feFuncB type="linear" slope="1.2" />
                      </feComponentTransfer>
                    </filter>
                  </svg>
                )}

                <canvas
                  ref={canvasRef}
                  width={canvasDim.width}
                  height={canvasDim.height}
                  className={`block bg-black rounded-lg ${canvasDim.className} ${
                    lcdFilter === 'scanlines' ? 'brightness-95 contrast-105' : ''
                  } ${
                    lcdFilter === 'crt' ? 'brightness-[1.1] contrast-[1.15] sepia-[0.1] saturate-[1.1]' : ''
                  } ${
                    lcdFilter === 'gba_sp' ? 'brightness-105 contrast-115 saturate-125' : ''
                  }`}
                  style={{
                    imageRendering: autoUpscaleHQActive ? 'crisp-edges' : 'pixelated',
                    filter: lcdFilter === 'amber' ? 'sepia(0.8) hue-rotate(330deg) saturate(2)' : 
                            lcdFilter === 'crt' ? 'url(#crt-curvature) drop-shadow(0 0 4px rgba(255,255,255,0.2))' :
                            lcdFilter === 'gba_sp' ? 'contrast(1.15) saturate(1.25) brightness(1.05) drop-shadow(0 0 8px rgba(56,189,248,0.25))' : 
                            autoUpscaleHQActive ? 'contrast(1.08) saturate(1.1) brightness(1.02) drop-shadow(0 0 10px rgba(245,158,11,0.2))' : undefined,
                    transform: lcdFilter === 'crt' ? 'scale(0.98)' : 'none',
                    borderRadius: lcdFilter === 'crt' ? '16px' : undefined,
                  }}
                />

                {/* CRT Glass Reflection & Vignette */}
                {lcdFilter === 'crt' && (
                  <div className="absolute inset-0 pointer-events-none rounded-2xl z-20"
                       style={{
                         background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0.4) 80%, rgba(0,0,0,0.8) 100%)',
                         boxShadow: 'inset 0 0 20px rgba(0,0,0,1)'
                       }} />
                )}

                {/* CRT RGB Split (Chromatic Aberration) */}
                {lcdFilter === 'crt' && (
                  <div className="absolute inset-2 pointer-events-none rounded-lg opacity-20 mix-blend-screen z-10"
                       style={{
                         boxShadow: '-2px 0 0 rgba(255,0,0,0.5), 2px 0 0 rgba(0,0,255,0.5)'
                       }} />
                )}

                {/* CRT Scanlines Overlay (Animated) */}
                {lcdFilter === 'crt' && (
                  <>
                    <div 
                      className="absolute inset-0 pointer-events-none opacity-40 z-20 mix-blend-overlay"
                      style={{
                        backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.5) 50%)',
                        backgroundSize: '100% 3px'
                      }}
                    />
                    {/* Moving Scanline bar */}
                    <div className="absolute inset-0 pointer-events-none z-30 opacity-10 mix-blend-overlay animate-[scanline_6s_linear_infinite]"
                         style={{
                           background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.8), transparent)',
                           backgroundSize: '100% 10%',
                           backgroundRepeat: 'no-repeat'
                         }} />
                  </>
                )}

                {/* Pixel Grid Shader Overlay */}
                {lcdFilter === 'pixelgrid' && (
                  <div 
                    className="absolute inset-2 pointer-events-none rounded-lg opacity-25"
                    style={{
                      backgroundImage: 'linear-gradient(to right, rgba(0,0,0,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.4) 1px, transparent 1px)',
                      backgroundSize: '3px 3px'
                    }}
                  />
                )}

                {/* BlackBerry Trackpad Gesture Feedback Overlay */}
                {activeGestureDir && (
                  <div className="absolute inset-0 pointer-events-none z-40 flex items-center justify-center">
                    <div className="bg-black/80 backdrop-blur-sm border border-amber-500/60 px-4 py-2 rounded-xl text-amber-400 font-mono text-xs font-black tracking-widest uppercase shadow-[0_0_20px_rgba(245,158,11,0.4)] flex items-center gap-2 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                      <span>TRACKPAD: {activeGestureDir}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Direct Control Buttons Bar */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[10px] uppercase tracking-widest">
                
                {/* Playback Controls */}
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className={`px-3 py-1.5 rounded-xl font-black flex items-center gap-1.5 transition-all shadow-xl ${
                      isPlaying 
                        ? 'bg-amber-600/20 text-amber-500 border border-amber-600/30 hover:bg-amber-600/30' 
                        : 'bg-amber-500 text-black hover:bg-amber-400'
                    }`}
                  >
                    {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                    <span>{isPlaying ? 'PAUSE' : 'RESUME'}</span>
                  </button>

                  <button
                    onClick={() => {
                      if (selectedRom) emulator.loadRom(selectedRom.data, selectedRom.name);
                      setIsPlaying(true);
                    }}
                    className="px-2.5 py-1.5 bg-black hover:bg-zinc-900 text-zinc-400 border border-zinc-800 rounded-xl font-black flex items-center gap-1 transition-colors"
                    title="Reset ROM"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>RESET</span>
                  </button>

                  <button
                    onClick={() => setIsTurbo(!isTurbo)}
                    className={`px-2.5 py-1.5 rounded-xl font-black flex items-center gap-1 transition-all border ${
                      isTurbo
                        ? 'bg-amber-500/10 text-amber-500 border-amber-500/50 animate-pulse'
                        : 'bg-black text-zinc-500 border-zinc-800 hover:text-zinc-300'
                    }`}
                    title="Turbo 2x Boost"
                  >
                    <Zap className="w-3 h-3" />
                    <span>TURBO</span>
                  </button>
                </div>

                {/* Quick Save State Slots */}
                <div className="flex items-center space-x-1 bg-black p-1 rounded-xl border border-amber-500/10">
                  <span className="text-[9px] text-zinc-600 px-1 font-black">STATE:</span>
                  {(['1', '2', '3'] as const).map((slot) => (
                    <div key={slot} className="flex items-center">
                      <button
                        onClick={() => handleQuickSave(slot)}
                        className="px-2 py-0.5 bg-zinc-950 hover:bg-zinc-900 text-amber-500 rounded text-[9px] font-black border border-amber-500/10 mx-0.5"
                        title={`Save to Slot ${slot}`}
                      >
                        S{slot}
                      </button>
                      <button
                        onClick={() => handleQuickLoad(slot)}
                        className="px-1.5 py-0.5 text-zinc-600 hover:text-amber-500 text-[9px] font-black transition-colors"
                        title={`Load from Slot ${slot}`}
                      >
                        L
                      </button>
                    </div>
                  ))}
                </div>

                {/* Screenshot, Audio & Terminal */}
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => setIsTerminalOpen(!isTerminalOpen)}
                    className={`px-2 py-1.5 rounded-xl border font-black text-[9px] flex items-center gap-1 transition-all ${
                      isTerminalOpen
                        ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                        : 'bg-black text-amber-400 border-amber-500/30 hover:bg-zinc-900'
                    }`}
                    title="Toggle Gangster Overlay Terminal (Ctrl+`)"
                  >
                    <Terminal className="w-3 h-3" />
                    <span>SHELL</span>
                  </button>

                  <button
                    onClick={handleTakeScreenshot}
                    className="p-1.5 bg-black hover:bg-zinc-900 text-zinc-500 border border-zinc-800 rounded-xl transition-colors"
                    title="Capture PNG Screenshot"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setIsAudioMuted(!isAudioMuted)}
                    className={`p-1.5 rounded-xl border transition-all ${
                      isAudioMuted
                        ? 'bg-zinc-950 text-zinc-600 border-zinc-900'
                        : 'bg-black text-amber-500 border-amber-500/20 hover:bg-zinc-900'
                    }`}
                    title={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
                  >
                    {isAudioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>

              </div>

            </div>

            {/* Right Column: Physical Key Mapping HUD & Display Settings */}
            <div className="lg:col-span-4 space-y-4">
              
              {/* Interactive Optical Trackpad / Analog Joystick Widget */}
              <OpticalTrackpadJoystick 
                emulator={emulator} 
                onActiveDirectionChange={(dir) => {
                  setActiveGestureDir(dir ? (dir.startsWith('UP') ? 'UP' : dir.startsWith('DOWN') ? 'DOWN' : dir.startsWith('LEFT') ? 'LEFT' : 'RIGHT') : null);
                  setActiveKey(dir ? (dir.startsWith('UP') ? 'UP' : dir.startsWith('DOWN') ? 'DOWN' : dir.startsWith('LEFT') ? 'LEFT' : 'RIGHT') : null);
                }}
              />

              {/* Visual Audio Monitor - NEW */}
              <AudioMonitor onPulse={handleAudioPulseRegister} />

              {/* Real-time Hardware Telemetry HUD - Registers, PPU & VRAM */}
              <HardwareTelemetryHUD emulator={emulator} fps={fps} />

              {/* Netplay Session Telemetry Overlay - NEW */}
              {netplayState.connected && (
                <NetplaySessionOverlay 
                  state={netplayState} 
                  onDisconnect={() => netplayEngineInstance.disconnectNetplay()}
                  isHost={netplayState.isHost}
                />
              )}

              {/* Keyboard Mapping HUD */}
              <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/10 space-y-3 font-mono text-[10px] uppercase tracking-widest">
                <div className="flex items-center justify-between border-b border-amber-500/5 pb-2">
                  <span className="font-black text-amber-500 flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5" />
                    <span>CONTROLS HUD</span>
                  </span>
                  <span className="text-[9px] text-zinc-600 font-black">MAPPED</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'W' || activeKey === 'UP' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">UP</span>
                    <b className="font-black">W / UP</b>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'A' || activeKey === 'LEFT' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">LEFT</span>
                    <b className="font-black">A / LEFT</b>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'S' || activeKey === 'DOWN' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">DOWN</span>
                    <b className="font-black">S / DOWN</b>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'D' || activeKey === 'RIGHT' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">RIGHT</span>
                    <b className="font-black">D / RIGHT</b>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'O' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">A BTN</span>
                    <b className="font-black">O KEY</b>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'K' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">B BTN</span>
                    <b className="font-black">K KEY</b>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'ENTER' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">START</span>
                    <b className="font-black">ENTER</b>
                  </div>

                  <div className={`p-2 rounded-xl border transition-all ${
                    activeKey === 'DEL' || activeKey === 'BACKSPACE' ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-black border-zinc-900 text-zinc-500'
                  }`}>
                    <span className="text-zinc-600 text-[8px] block font-black">SELECT</span>
                    <b className="font-black">BACKSPACE</b>
                  </div>
                </div>

                <div className="p-2.5 bg-black rounded-xl border border-amber-500/5 text-[9px] text-zinc-600 leading-relaxed">
                  <span>ALL CONTROLS MAP 1:1 TO THE BOLD 9930 HARDWARE KEYCODES.</span>
                </div>
              </div>

              {/* Shaders & Frame Skip Config */}
              <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/10 space-y-3 font-mono text-[10px] uppercase tracking-widest">
                <div className="flex items-center justify-between border-b border-amber-500/5 pb-2">
                  <span className="font-black text-amber-500 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>ENGINE SHADERS</span>
                  </span>
                </div>

                {/* Filter Selector */}
                <div className="space-y-1.5">
                  <span className="text-[9px] text-zinc-600 block font-black">LCD FILTER:</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['gba_sp', 'pixelgrid', 'scanlines', 'amber', 'crt', 'none'] as const).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setLcdFilter(filter)}
                        className={`p-1.5 rounded-lg text-[9px] font-black border transition-all ${
                          lcdFilter === filter
                            ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                            : 'bg-black text-zinc-500 border-zinc-900 hover:text-zinc-300'
                        }`}
                      >
                        {filter === 'gba_sp' ? 'GBA SP VIVID' : filter === 'pixelgrid' ? 'PIXEL GRID' : filter === 'scanlines' ? 'SCANLINES' : filter === 'amber' ? 'AMBER LCD' : filter === 'crt' ? 'RETRO CRT' : 'RAW CLEAN'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Frame Skip Toggle */}
                <div className="space-y-1.5 pt-1 border-t border-amber-500/5">
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-zinc-600 font-black">FRAME-SKIP:</span>
                    <span className="text-amber-500 font-black">{frameSkipMode.toUpperCase()} ({frameSkipStats.skipRate}%)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['auto', 'manual', 'off'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setFrameSkipMode(mode)}
                        className={`p-1 rounded text-[9px] font-black border transition-all ${
                          frameSkipMode === mode
                            ? 'bg-amber-500 text-black border-amber-500'
                            : 'bg-black text-zinc-600 border-zinc-900 hover:text-zinc-400'
                        }`}
                      >
                        {mode.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

              </div>

            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: 007 MATRIX NETPLAY RELAY & CIPHER TELEMETRY                        */}
      {/* ========================================================================= */}
      {mainTab === 'netplay' && (
        <div className="space-y-4 animate-fadeIn">
          <MatchmakingScreen activeRomTitle={selectedRom?.name || 'Game Boy Game'} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: JAVA SOURCE TREE CODE VIEWER                                       */}
      {/* ========================================================================= */}
      {mainTab === 'source' && (
        <div className="space-y-4 animate-fadeIn">
          <SourceCodeViewer />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: APACHE ANT BUILD WORKBENCH & CLDC 1.1 PROFILER                     */}
      {/* ========================================================================= */}
      {mainTab === 'build' && (
        <div className="space-y-4 animate-fadeIn">
          <BuildWorkbench />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: ROM LIBRARY & CUSTOM FILE LOADER WITH FAVORITE SLOTS              */}
      {/* ========================================================================= */}
      {mainTab === 'roms' && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Designated Favorite ROM Slots & Initialization Sequence Banner */}
          <div className="bg-black border border-amber-500/20 rounded-2xl p-6 font-mono space-y-4 shadow-2xl uppercase tracking-widest">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                  <Star className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-black text-[11px] text-amber-500">
                      FAVORITE ROM SLOTS
                    </span>
                    <span className="text-[9px] font-black px-1.5 py-1 rounded bg-black text-amber-500 border border-amber-500/10">
                      PERSISTED
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1 lowercase tracking-wider leading-relaxed">
                    Designated favorite games take precedence during emulator startup. Slot #1 automatically boots first.
                  </p>
                </div>
              </div>
            </div>

            {/* Favorite Slots Display Grid */}
            {favorites.length === 0 ? (
              <div className="p-6 bg-zinc-950 border border-amber-500/5 rounded-xl text-center text-[10px] text-zinc-600 flex items-center justify-center space-x-3 italic">
                <BookmarkCheck className="w-4 h-4 opacity-30" />
                <span>NO FAVORITE SLOTS DESIGNATED.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {favorites.map((favName, idx) => {
                  const matchingRom = HOMEBREW_ROMS.find(r => r.name === favName);
                  const isCurrent = selectedRom?.name === favName;
                  return (
                    <div
                      key={favName}
                      className={`p-3 rounded-2xl border flex items-center justify-between text-[10px] transition-all ${
                        isCurrent
                          ? 'bg-amber-500 text-black border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                          : 'bg-black border-zinc-900 text-zinc-400 hover:border-amber-500/30 hover:text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center space-x-3 truncate pr-2">
                        <span className={`px-2 py-0.5 font-black rounded text-[9px] border shrink-0 ${
                          isCurrent ? 'bg-black text-amber-500 border-black' : 'bg-zinc-900 text-amber-500 border-amber-500/10'
                        }`}>
                          #{idx + 1}
                        </span>
                        <span className="font-black truncate">{favName}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 shrink-0">
                        {matchingRom && (
                          <button
                            onClick={() => handleStartGame(matchingRom)}
                            title="Boot Favorite ROM"
                            className={`p-1.5 rounded-lg transition-colors ${isCurrent ? 'bg-black/10 text-black hover:bg-black/20' : 'hover:bg-amber-500/10 text-amber-500'}`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                        )}
                        <button
                          onClick={(e) => handleToggleFavorite(favName, e)}
                          title="Remove from Favorite Slots"
                          className={`p-1.5 rounded-lg transition-colors ${isCurrent ? 'bg-black/10 text-black hover:bg-black/20' : 'hover:bg-red-500/10 text-red-500'}`}
                        >
                          <Star className={`w-3.5 h-3.5 ${isCurrent ? 'fill-black' : 'fill-amber-500'}`} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Custom ROM Drag & Drop Loader */}
            <div className="bg-black p-6 rounded-2xl border border-amber-500/10 space-y-4 font-mono uppercase tracking-widest shadow-2xl">
              <span className="font-black text-white flex items-center gap-2 text-[11px]">
                <Upload className="w-4 h-4 text-amber-500" />
                <span>LOAD CUSTOM CARTRIDGE</span>
              </span>
              
              <label className="border-2 border-dashed border-zinc-800 hover:border-amber-500 bg-zinc-950 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-all space-y-4 text-center">
                <FileUp className="w-10 h-10 text-amber-500 animate-pulse" />
                <span className="font-black text-[10px] text-zinc-300">DRAG & DROP ROM FILE</span>
                <span className="text-[9px] text-zinc-600">SUPPORTS .GB / .GBC</span>
                <input
                  type="file"
                  accept=".gb,.gbc"
                  onChange={handleCustomRomUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Enhanced Grid-Based ROM Explorer View */}
            <div className="bg-black p-6 rounded-2xl border border-amber-500/10 space-y-4 font-mono uppercase tracking-widest shadow-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="font-black text-white flex items-center gap-2 text-[11px]">
                  <HardDrive className="w-4 h-4 text-amber-500" />
                  <span>CORE REPOSITORY & EXPLORER GRID</span>
                </span>
                {favorites.length > 0 && (
                  <span className="text-[9px] text-amber-500 font-black flex items-center gap-1.5">
                    <Star className="w-3 h-3 fill-current" />
                    {favorites.length} PINNED SLOTS
                  </span>
                )}
              </div>

              <RomExplorerGrid
                roms={getPrioritizedRoms(HOMEBREW_ROMS, favorites)}
                selectedRom={selectedRom}
                favorites={favorites}
                onSelectRom={handleStartGame}
                onToggleFavorite={handleToggleFavorite}
              />
            </div>

          </div>

          {/* BlackBerry PersistentStore & IndexedDB Sync Panel */}
          <PersistentStoreSyncPanel />

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: SAVE-STATE & MEMORY BUFFER SNAPSHOT MANAGER                        */}
      {/* ========================================================================= */}
      {mainTab === 'states' && (
        <div className="space-y-4 animate-fadeIn">
          <SaveStatePanel
            emulator={emulator}
            activeRomTitle={selectedRom?.name || 'Game Boy Color Game'}
            canvasRef={canvasRef}
            onStateLoaded={() => setIsPlaying(true)}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: GAMESHARK & ACTION REPLAY CHEAT ENGINE & RAM POKER                 */}
      {/* ========================================================================= */}
      {mainTab === 'cheats' && (
        <div className="space-y-4 animate-fadeIn">
          <CheatManagerModal
            emulator={emulator}
            activeRomTitle={selectedRom?.name || 'Game Boy Color Game'}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: BLACKBERRY OS 7 NATIVE HARDWARE APIS & I/O STUDIO                  */}
      {/* ========================================================================= */}
      {mainTab === 'hardware' && (
        <div className="space-y-4 animate-fadeIn">
          <HardwareIOStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8B: HARDWARE MATRIX & CPU REASONING ENGINE                            */}
      {/* ========================================================================= */}
      {mainTab === 'matrix' && (
        <div className="space-y-4 animate-fadeIn">
          <HardwareMatrixEngine emulator={emulator} fps={fps} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 9: QWERTY KEYBOARD & BOLD 9900 CONTROL MAPPER                         */}
      {/* ========================================================================= */}
      {mainTab === 'controls' && (
        <div className="space-y-4 animate-fadeIn">
          <QwertyControlMapper
            keyBindings={keyBindings}
            onUpdateKeyBindings={onUpdateKeyBindings}
            emulator={emulator}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 10: RETRO WEB & WAYBACK ARCHIVE PORTAL                                */}
      {/* ========================================================================= */}
      {mainTab === 'archive' && (
        <div className="space-y-4 animate-fadeIn">
          <RetroWebArchiveStudio
            onLoadRomData={(data, title) => {
              emulator.loadRom(data, title);
              setIsPlaying(true);
              setMainTab('screen');
            }}
            activeRomTitle={selectedRom?.name || 'Game Boy Color Game'}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 11: STORAGE, CACHE & ADVANCED RENDERING PIPELINE                       */}
      {/* ========================================================================= */}
      {mainTab === 'storage' && (
        <div className="space-y-4 animate-fadeIn">
          <StorageAndRenderingPanel
            emulator={emulator}
            onLoadCachedRom={(name, data) => {
              emulator.loadRom(data, name);
              setIsPlaying(true);
              setMainTab('screen');
            }}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 12: REAL-TIME CLOCK (RTC) & BATTERY SUBSYSTEM                         */}
      {/* ========================================================================= */}
      {mainTab === 'rtc' && (
        <div className="space-y-4 animate-fadeIn">
          <RtcAndBatteryStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 13: USB & ADB HARDWARE BRIDGE CONTROLLER                              */}
      {/* ========================================================================= */}
      {mainTab === 'usb' && (
        <div className="space-y-4 animate-fadeIn">
          <UsbHardwareBridgeStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 14: HARDWARE PORTS, SENSORS & GPU ACCELERATION (VULKAN/OPENGL/OPENCL) */}
      {/* ========================================================================= */}
      {mainTab === 'sensors_gpu' && (
        <div className="space-y-4 animate-fadeIn">
          <HardwareSensorsAndGpuStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 15: OPENAL 3D SPATIAL AUDIO, FFMPEG CAPTURE & GSTREAMER PIPELINES     */}
      {/* ========================================================================= */}
      {mainTab === 'openal_media' && (
        <div className="space-y-4 animate-fadeIn">
          <OpenAlAndMediaStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 16: PICTOCHAT & AYUNPICTOJAVA 2.4 GHz WIRELESS DRAWING SUITE          */}
      {/* ========================================================================= */}
      {mainTab === 'pictochat' && (
        <div className="space-y-4 animate-fadeIn">
          <PictoChatStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 17: OPEN-SOURCE N64 EXPANSION PAK & 8MB RDRAM MEMORY CONTROLLER       */}
      {/* ========================================================================= */}
      {mainTab === 'n64_expansion' && (
        <div className="space-y-4 animate-fadeIn">
          <N64ExpansionPakStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 18: AUTO A/V UPSCALE & REAL-TIME DSP SUPER-SAMPLING MASTER            */}
      {/* ========================================================================= */}
      {mainTab === 'av_upscale' && (
        <div className="space-y-4 animate-fadeIn">
          <AutoAvUpscalerStudio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 19: AI PLAYER 2 CO-PILOT (GEMINI 3.7 FLASH) & MICROKERNEL DAEMONS     */}
      {/* ========================================================================= */}
      {mainTab === 'ai_player2' && (
        <div className="space-y-4 animate-fadeIn">
          <AiPlayer2Studio emulator={emulator} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* BBOS 7.1 GANGSTER EDITION OVERLAY TERMINAL (BASH / ZSH SHELL & TELEMETRY) */}
      {/* ========================================================================= */}
      <GangsterOverlayTerminal
        emulator={emulator}
        isOpen={isTerminalOpen}
        onClose={() => setIsTerminalOpen(false)}
        initialMode={terminalMode}
      />

    </div>
  );
};

