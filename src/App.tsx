import React, { useState, useEffect, useRef } from 'react';
import { GameBoyCore } from './emulator/gbcCore';
import { HOMEBREW_ROMS } from './emulator/homebrewRoms';
import { KeyBindings, RomInfo } from './types';
import { BlackBerryDevice } from './components/BlackBerryDevice';
import { getInitialPrioritizedRom } from './utils/favoriteRomsStore';
import { loadInitialKeyBindings, saveActiveKeyBindings, loadActiveProfileId } from './utils/controlProfilesStore';
import { avUpscalerInstance } from './emulator/av/avUpscalerEngine';
import { Smartphone, Activity, Cpu, Gauge, Sparkles, Tv } from 'lucide-react';

export default function App() {
  const [emulator] = useState<GameBoyCore>(() => new GameBoyCore());
  const [keyBindings, setKeyBindingsState] = useState<KeyBindings>(() => loadInitialKeyBindings());
  const [selectedRom, setSelectedRom] = useState<RomInfo | null>(() => getInitialPrioritizedRom(HOMEBREW_ROMS));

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
      <header className="bg-zinc-950 border-b border-amber-500/20 sticky top-0 z-50 backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          
          {/* Logo & Project Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-black border border-amber-500/50 flex items-center justify-center text-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-black text-base text-amber-500 tracking-[0.1em] uppercase">JavaBoyChimera</h1>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/30 uppercase tracking-wider">
                  ULTRA-KERNEL
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800 uppercase tracking-wider">
                  BBOS 7.1 TARGET
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-[0.05em] mt-0.5">
                SYNDICATE GANGSTER EDITION • BLACKBERRY BOLD 9900
              </p>
            </div>
          </div>

          {/* Right Header Status with 60fps Timing & Frame Budget Indicators */}
          <div className="hidden md:flex items-center space-x-3 text-[10px] text-zinc-500 font-mono uppercase tracking-widest">
            {/* Auto-Upscaler Module Status Indicator */}
            <button
              onClick={() => setAutoUpscalerEnabled(!autoUpscalerEnabled)}
              title="Click to toggle Auto-Upscaler Module"
              className={`flex items-center space-x-1.5 px-3 py-1 rounded-full border transition-all ${
                !autoUpscalerEnabled
                  ? 'bg-zinc-900 text-zinc-500 border-zinc-800'
                  : autoUpscaleHQActive
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'bg-zinc-900 border-amber-500/20 text-zinc-400'
              }`}
            >
              <Sparkles className={`w-3 h-3 ${autoUpscaleHQActive ? 'text-amber-400 animate-pulse' : 'text-zinc-500'}`} />
              <span className="font-bold">
                AUTO-UPSCALER: {autoUpscalerEnabled ? (autoUpscaleHQActive ? 'HQ xBRZ (>55FPS)' : 'FAST NEAREST (THROTTLED)') : 'DISABLED'}
              </span>
            </button>

            {/* 60 FPS rAF Timing Monitor */}
            <div className="flex items-center space-x-1.5 px-3 py-1 bg-black border border-amber-500/20 rounded-full">
              <span className={`w-1.5 h-1.5 rounded-full ${currentFps >= 55 ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              <span className="text-zinc-300 font-bold">{currentFps} FPS rAF SYNC</span>
            </div>

            {/* Hardware Frame Budget Monitor (16.6ms Target) */}
            <div className={`flex items-center space-x-1.5 px-3 py-1 bg-black border rounded-full ${
              frameBudgetExceeded 
                ? 'border-amber-500/60 text-amber-400 bg-amber-950/20' 
                : 'border-emerald-500/30 text-zinc-300'
            }`}>
              <Gauge className="w-3 h-3 text-amber-500" />
              <span className="font-mono font-bold">
                {avgFrameDurationMs}ms / 16.6ms {frameBudgetExceeded ? '[THROTTLED]' : '[OK]'}
              </span>
            </div>

            <div className="flex items-center space-x-1.5 px-3 py-1 bg-black border border-amber-500/20 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              <span className="text-amber-500/90 font-black">XTEA-128 SECURE</span>
            </div>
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

    </div>
  );
}

