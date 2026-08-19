import React, { useState, useEffect, useRef } from 'react';
import { aiPlayer2Instance } from './emulator/ai/aiPlayer2Engine';
import { AIVoiceEngine } from './emulator/audio/AIVoiceEngine';
import { GameBoyCore } from './emulator/gbcCore';
import { HOMEBREW_ROMS } from './emulator/homebrewRoms';
import { KeyBindings, RomInfo } from './types';
import { BlackBerryDevice } from './components/BlackBerryDevice';
import { getInitialPrioritizedRom } from './utils/favoriteRomsStore';
import { loadInitialKeyBindings, saveActiveKeyBindings, loadActiveProfileId } from './utils/controlProfilesStore';
import { avUpscalerInstance } from './emulator/av/avUpscalerEngine';
import { Smartphone, Activity, Cpu, Gauge, Sparkles, Tv, Download, X, Check } from 'lucide-react';

export default function App() {
  const [emulator] = useState<GameBoyCore>(() => new GameBoyCore());
  const [keyBindings, setKeyBindingsState] = useState<KeyBindings>(() => loadInitialKeyBindings());
  const [selectedRom, setSelectedRom] = useState<RomInfo | null>(() => getInitialPrioritizedRom(HOMEBREW_ROMS));
  
  const lastCommentaryRef = useRef<string | null>(null);

  useEffect(() => {
    // Instantiate/Initialize AI engine systems
    AIVoiceEngine.getInstance();
    aiPlayer2Instance.attachEmulator(emulator);

    // Wire AI event stream
    const unsub = aiPlayer2Instance.subscribe((response) => {
      if (response.lastCommentary) {
        AIVoiceEngine.getInstance().speak(response.lastCommentary);
      }
    });

    return () => {
      unsub();
      aiPlayer2Instance.attachEmulator(null as any);
    };
  }, [emulator]);

  // Progressive Web App (PWA) Standard Install Engine
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [showInstallHelp, setShowInstallHelp] = useState<boolean>(false);

  useEffect(() => {
    // Check if app is already running in standalone (PWA) mode
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches 
      || (window.navigator as any).standalone 
      || document.referrer.includes('android-app://');
    
    if (isStandalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerInstallFlow = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    } else {
      // Show elegant platform-specific visual installation guidance modal
      setShowInstallHelp(true);
    }
  };

  // 60 FPS requestAnimationFrame Timing & Frame Budget Monitoring Engine
  const [currentFps, setCurrentFps] = useState<number>(60);
  const [frameBudgetExceeded, setFrameBudgetExceeded] = useState<boolean>(false);
  const [avgFrameDurationMs, setAvgFrameDurationMs] = useState<number>(16.6);

  // Auto-Upscaler Module State
  const [autoUpscalerEnabled, setAutoUpscalerEnabled] = useState<boolean>(true);
  const [autoUpscaleHQActive, setAutoUpscaleHQActive] = useState<boolean>(true);
  const [autoUpscaleAlgorithm, setAutoUpscaleAlgorithm] = useState<'xBRZ_4X' | 'HQ4X' | 'NEAREST_FAST'>('xBRZ_4X');

  const frameTimeHistoryRef = useRef<number[]>([]);
  const lastLoopTimeRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);
  const lastFpsUpdateRef = useRef<number>(performance.now());
  const highFpsStreakRef = useRef<number>(0);
  const lowFpsStreakRef = useRef<number>(0);

  useEffect(() => {
    let animId: number;
    const TARGET_FRAME_MS = 1000 / 60; // 16.6667ms constant timing target

    const timingLoop = (now: number) => {
      const delta = now - lastLoopTimeRef.current;
      lastLoopTimeRef.current = now;

      // Track frame duration sample (moving window of 30 frames)
      if (delta > 0 && delta < 100) {
        frameTimeHistoryRef.current.push(delta);
        if (frameTimeHistoryRef.current.length > 30) {
          frameTimeHistoryRef.current.shift();
        }
      }

      frameCountRef.current++;

      // Compute rolling metrics every 500ms
      if (now - lastFpsUpdateRef.current >= 500) {
        const elapsedSec = (now - lastFpsUpdateRef.current) / 1000;
        const calculatedFps = Math.round(frameCountRef.current / elapsedSec);
        setCurrentFps(calculatedFps);
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;

        if (frameTimeHistoryRef.current.length > 0) {
          const sum = frameTimeHistoryRef.current.reduce((a, b) => a + b, 0);
          const avg = sum / frameTimeHistoryRef.current.length;
          setAvgFrameDurationMs(Number(avg.toFixed(1)));

          // If average frame time exceeds budget (16.67ms + 2ms tolerance) or FPS drops below 52,
          // flag low-power hardware budget exceeded to throttle non-essential UI re-renders.
          const isOverBudget = avg > TARGET_FRAME_MS + 2.0 || calculatedFps < 52;
          setFrameBudgetExceeded(isOverBudget);

          // --- AUTO-UPSCALER METRICS MONITORING ENGINE ---
          if (autoUpscalerEnabled) {
            if (calculatedFps > 55 && !isOverBudget) {
              highFpsStreakRef.current++;
              lowFpsStreakRef.current = 0;

              // If consistently maintains >55 FPS for 2 consecutive cycles (1 second), enable HQ CSS filter upscaling
              if (highFpsStreakRef.current >= 2) {
                setAutoUpscaleHQActive(true);
                setAutoUpscaleAlgorithm('xBRZ_4X');
                avUpscalerInstance.setVideoAlgorithm('XBRZ_4X');
                if (!avUpscalerInstance.state.videoUpscalingEnabled) {
                  avUpscalerInstance.toggleVideoUpscaling();
                }
              }
            } else if (calculatedFps <= 55 || isOverBudget) {
              lowFpsStreakRef.current++;
              highFpsStreakRef.current = 0;

              // Immediately fallback to fast nearest scaling if frame budgets are exceeded to guarantee 60fps smoothness
              if (lowFpsStreakRef.current >= 1) {
                setAutoUpscaleHQActive(false);
                setAutoUpscaleAlgorithm('NEAREST_FAST');
                avUpscalerInstance.setVideoAlgorithm('NEAREST_INTEGER');
              }
            }
          }
        }
      }

      animId = requestAnimationFrame(timingLoop);
    };

    animId = requestAnimationFrame(timingLoop);
    return () => cancelAnimationFrame(animId);
  }, [autoUpscalerEnabled]);

  const handleUpdateKeyBindings = (newBindings: KeyBindings) => {
    setKeyBindingsState(newBindings);
    saveActiveKeyBindings(newBindings, loadActiveProfileId());
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col font-sans selection:bg-amber-500 selection:text-black">
      
      {/* Top Application Header - 007 Gangster Edition */}
      <header className="bg-zinc-950/95 border-b border-amber-500/20 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          
          {/* Logo & Project Title */}
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-black border border-amber-500/50 flex items-center justify-center text-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)] shrink-0">
              <Smartphone className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5 flex-wrap">
                <h1 className="font-black text-sm sm:text-base text-amber-500 tracking-[0.1em] uppercase">JavaBoyChimera</h1>
                <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/30 uppercase tracking-wider">
                  ULTRA-KERNEL
                </span>
                <span className="hidden sm:inline-block text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800 uppercase tracking-wider">
                  BBOS 7.1
                </span>
              </div>
              <p className="text-[9px] text-zinc-500 font-mono uppercase tracking-[0.05em] mt-0.5">
                SYNDICATE GANGSTER EDITION • BOLD 9900/9930
              </p>
            </div>
          </div>

          {/* Right Header Status & Install Actions */}
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider ml-auto">
            {/* 60 FPS rAF Timing Monitor */}
            <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-black border border-amber-500/20 rounded-full">
              <span className={`w-1.5 h-1.5 rounded-full ${currentFps >= 55 ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              <span className="text-zinc-300 font-bold">{currentFps} FPS</span>
            </div>

            {/* Hardware Frame Budget Monitor (16.6ms Target) */}
            <div className={`hidden sm:flex items-center space-x-1.5 px-2.5 py-1 bg-black border rounded-full ${
              frameBudgetExceeded 
                ? 'border-amber-500/60 text-amber-400 bg-amber-950/20' 
                : 'border-emerald-500/30 text-zinc-300'
            }`}>
              <Gauge className="w-3 h-3 text-amber-500" />
              <span className="font-mono font-bold">
                {avgFrameDurationMs}ms
              </span>
            </div>

            {/* Auto-Upscaler Module Status Indicator */}
            <button
              onClick={() => setAutoUpscalerEnabled(!autoUpscalerEnabled)}
              title="Click to toggle Auto-Upscaler Module"
              className={`hidden lg:flex items-center space-x-1.5 px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                !autoUpscalerEnabled
                  ? 'bg-zinc-900 text-zinc-500 border-zinc-800'
                  : autoUpscaleHQActive
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'bg-zinc-900 border-amber-500/20 text-zinc-400'
              }`}
            >
              <Sparkles className={`w-3 h-3 ${autoUpscaleHQActive ? 'text-amber-400 animate-pulse' : 'text-zinc-500'}`} />
              <span className="font-bold">
                UPSCALER: {autoUpscalerEnabled ? (autoUpscaleHQActive ? 'xBRZ' : 'FAST') : 'OFF'}
              </span>
            </button>

            {/* Download/Install Button clearly labeled JavaBoyChimera */}
            <button
              onClick={triggerInstallFlow}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-xl transition-all shadow-[0_0_15px_rgba(245,158,11,0.25)] select-none cursor-pointer"
              title="Add JavaBoyChimera to home screen or install full standalone application"
            >
              <Download className="w-3.5 h-3.5" />
              <span>INSTALL</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main GBC Emulator View Content */}
      <main className="flex-1 py-4 flex items-center justify-center bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.05)_0%,transparent_100%)]">
        <BlackBerryDevice
          emulator={emulator}
          keyBindings={keyBindings}
          onUpdateKeyBindings={handleUpdateKeyBindings}
          selectedRom={selectedRom}
          onSelectRom={setSelectedRom}
          frameBudgetExceeded={frameBudgetExceeded}
          autoUpscaleHQActive={autoUpscaleHQActive}
          autoUpscaleAlgorithm={autoUpscaleAlgorithm}
        />
      </main>

      {/* Footer */}
      <footer className="bg-zinc-950 border-t border-amber-500/10 py-6 text-center text-[10px] text-zinc-600 font-mono uppercase tracking-[0.2em]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-zinc-500 font-black">JavaBoyChimera // Gangster 007</span>
          <span className="text-zinc-700">Proprietary Ultra-Kernel Matrix • Bold 9900/9930</span>
        </div>
      </footer>

      {/* Premium Multi-Platform Installation Helper Overlay */}
      {showInstallHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md bg-zinc-950 border border-amber-500/30 rounded-xl p-6 shadow-[0_0_50px_rgba(245,158,11,0.15)] max-h-[90vh] overflow-y-auto">
            
            {/* Header close */}
            <div className="flex items-center justify-between border-b border-amber-500/10 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <Smartphone className="w-5 h-5 text-amber-500" />
                <h2 className="text-sm font-black text-amber-500 tracking-wider uppercase">JavaBoyChimera Installer</h2>
              </div>
              <button 
                onClick={() => setShowInstallHelp(false)}
                className="p-1 text-zinc-500 hover:text-amber-500 hover:bg-zinc-900 rounded-lg transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="space-y-4 text-xs font-mono text-zinc-300">
              <p className="text-[10px] text-zinc-400 uppercase tracking-wide leading-relaxed">
                Choose your target platform below to install the full **JavaBoyChimera** emulator application as a standalone dedicated experience:
              </p>

              {/* iOS Safari */}
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3.5">
                <h3 className="font-bold text-amber-400 mb-2 uppercase flex items-center gap-1.5 text-[10px]">
                  🍏 iPhone & iOS Devices (Safari)
                </h3>
                <ol className="list-decimal list-inside space-y-1 text-zinc-400 text-[10px] uppercase">
                  <li>Open this page in the **Safari browser**.</li>
                  <li>Tap the **Share** button <span className="text-amber-500 font-bold">[↑]</span> at the bottom of the screen.</li>
                  <li>Scroll down and select **"Add to Home Screen"**.</li>
                </ol>
              </div>

              {/* Desktop / Android Chrome */}
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3.5">
                <h3 className="font-bold text-amber-400 mb-2 uppercase flex items-center gap-1.5 text-[10px]">
                  💻 Chrome, Edge, and Android (PWA)
                </h3>
                <p className="text-zinc-400 text-[10px] leading-relaxed uppercase mb-2">
                  Launch the native standalone installation prompt directly to pin JavaBoyGBC onto your desktop or home screen:
                </p>
                {deferredPrompt ? (
                  <button
                    onClick={async (e) => {
                      setShowInstallHelp(false);
                      await triggerInstallFlow(e);
                    }}
                    className="w-full py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black uppercase text-[9px] rounded-lg transition-all cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.2)]"
                  >
                    🚀 ADD TO HOME SCREEN / INSTALL FULL APP
                  </button>
                ) : (
                  <div className="text-[9px] text-amber-500/80 bg-amber-950/20 border border-amber-500/20 rounded p-2 uppercase">
                    💡 If prompt is missing: Click the **Install Icon [⊕]** in your browser's address bar or open settings & select **"Install App"**.
                  </div>
                )}
              </div>

              {/* BlackBerry OS 7 Legacy Payload */}
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3.5">
                <h3 className="font-bold text-amber-400 mb-2 uppercase flex items-center gap-1.5 text-[10px]">
                  📟 Physical BlackBerry Bold 9900/9930
                </h3>
                <p className="text-zinc-400 text-[10px] leading-relaxed uppercase mb-3">
                  Download the raw, signed offline bundle containing loader metadata, midlet keys, and verified emulator COD binaries:
                </p>
                <a
                  href="/bbos7_production_bundle.tar.gz"
                  download="bbos7_production_bundle.tar.gz"
                  className="inline-flex w-full justify-center items-center gap-1.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 hover:text-white text-zinc-300 font-bold uppercase text-[9px] rounded-lg transition-all border border-zinc-700"
                >
                  <Download className="w-3 h-3" /> DOWNLOAD OFFLINE BUNDLE
                </a>
              </div>

            </div>

            {/* Footer stamp */}
            <div className="mt-5 pt-3 border-t border-amber-500/10 flex justify-between items-center text-[8px] text-zinc-600 font-mono uppercase tracking-wider">
              <span>Status: Synchronized</span>
              <span>113% DEVOTION MATRIX</span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

