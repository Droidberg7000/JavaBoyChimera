import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Tv, 
  Volume2, 
  Sliders, 
  Activity, 
  Zap, 
  Layers, 
  RefreshCw, 
  CheckCircle2, 
  Eye, 
  Maximize2, 
  Cpu, 
  Headphones, 
  Radio, 
  Gauge, 
  ShieldCheck, 
  VolumeX,
  Play,
  RotateCcw
} from 'lucide-react';
import { 
  avUpscalerInstance, 
  AvUpscalerState, 
  VideoUpscaleAlgorithm, 
  ColorGradingCurve, 
  AudioResamplingAlgorithm 
} from '../emulator/av/avUpscalerEngine';
import { GameBoyCore } from '../emulator/gbcCore';

interface AutoAvUpscalerStudioProps {
  emulator: GameBoyCore | null;
}

export const AutoAvUpscalerStudio: React.FC<AutoAvUpscalerStudioProps> = ({ emulator }) => {
  const [state, setState] = useState<AvUpscalerState>(avUpscalerInstance.state);
  const [splitPosition, setSplitPosition] = useState<number>(50); // 0 to 100%
  const [activeTab, setActiveTab] = useState<'overview' | 'video' | 'audio' | 'compare'>('overview');
  const [previewTestTonePlaying, setPreviewTestTonePlaying] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = avUpscalerInstance.subscribe((newState) => {
      setState({ ...newState });
    });
    return unsubscribe;
  }, []);

  const handlePresetSelect = (presetId: string) => {
    avUpscalerInstance.applyPreset(presetId);
  };

  const handleTestTone = () => {
    avUpscalerInstance.initAudioContextIfAvailable();
    if (emulator) {
      emulator.playBeep(440); // Standard A4 tuning pitch
      setTimeout(() => emulator.playBeep(880), 120);
      setTimeout(() => emulator.playBeep(1320), 240);
    }
    setPreviewTestTonePlaying(true);
    setTimeout(() => setPreviewTestTonePlaying(false), 500);
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Master Switch Banner */}
      <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/30 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-zinc-100 tracking-wider uppercase font-mono">
                Auto A/V Upscaling & DSP Master
              </h2>
              <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono rounded-full font-bold">
                AUTO-ACTIVE
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-sans">
              Real-time 4x xBRZ / Super Eagle video super-sampling + 96kHz 32-bit Float 3D audio enhancement
            </p>
          </div>
        </div>

        {/* Master Switches */}
        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
          <button
            onClick={() => avUpscalerInstance.toggleVideoUpscaling()}
            className={`px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border transition-all ${
              state.videoUpscalingEnabled
                ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:text-zinc-300'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>VIDEO 4x: {state.videoUpscalingEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => avUpscalerInstance.toggleAudioUpscaling()}
            className={`px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border transition-all ${
              state.audioUpscalingEnabled
                ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:text-zinc-300'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>AUDIO 96kHz: {state.audioUpscalingEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeTab === 'overview'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Activity className="w-3.5 h-3.5 inline mr-1.5" />
          A/V TELEMETRY & PRESETS
        </button>

        <button
          onClick={() => setActiveTab('video')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeTab === 'video'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Tv className="w-3.5 h-3.5 inline mr-1.5" />
          VIDEO UPSCALER (xBRZ/HQ4X)
        </button>

        <button
          onClick={() => setActiveTab('audio')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeTab === 'audio'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5 inline mr-1.5" />
          AUDIO DSP & 3D STEREO
        </button>

        <button
          onClick={() => setActiveTab('compare')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeTab === 'compare'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Eye className="w-3.5 h-3.5 inline mr-1.5" />
          A/B SPLIT COMPARISON
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW, TELEMETRY & PRESET PROFILES                              */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Live Pipeline Transformation Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Video Transformation */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-300 font-mono text-xs font-bold">
                  <Tv className="w-4 h-4 text-amber-400" />
                  <span>VIDEO RESOLUTION SUPER-SAMPLING</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800">
                  {state.videoProcessingLatencyMs} ms blit
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-black rounded-lg border border-zinc-900 font-mono text-xs">
                <div className="space-y-0.5">
                  <div className="text-[10px] text-zinc-500 uppercase">Native Input</div>
                  <div className="text-zinc-300 font-bold">{state.detectedSourceRes}</div>
                  <div className="text-[9px] text-zinc-500">15-bit RGB555 (32,768 colors)</div>
                </div>

                <div className="flex flex-col items-center px-3">
                  <div className="text-[10px] font-bold text-amber-400">{state.videoAlgorithm}</div>
                  <div className="text-zinc-600">➔ 4x Super ➔</div>
                </div>

                <div className="space-y-0.5 text-right">
                  <div className="text-[10px] text-amber-400 uppercase">Upscaled Output</div>
                  <div className="text-emerald-400 font-bold">{state.outputRes}</div>
                  <div className="text-[9px] text-zinc-500">32-bit Float HDR / sRGB Curve</div>
                </div>
              </div>
            </div>

            {/* Audio Transformation */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-300 font-mono text-xs font-bold">
                  <Volume2 className="w-4 h-4 text-amber-400" />
                  <span>AUDIO DSP & 3D SPATIAL RESAMPLING</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800">
                  {state.audioProcessingLatencyMs} ms DSP
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-black rounded-lg border border-zinc-900 font-mono text-xs">
                <div className="space-y-0.5">
                  <div className="text-[10px] text-zinc-500 uppercase">Native APU</div>
                  <div className="text-zinc-300 font-bold">{state.detectedSourceRate}</div>
                  <div className="text-[9px] text-zinc-500">4-Channel Square/Wave/Noise</div>
                </div>

                <div className="flex flex-col items-center px-3">
                  <div className="text-[10px] font-bold text-amber-400">{state.audioResampling}</div>
                  <div className="text-zinc-600">➔ Sinc DSP ➔</div>
                </div>

                <div className="space-y-0.5 text-right">
                  <div className="text-[10px] text-amber-400 uppercase">Upscaled Master</div>
                  <div className="text-emerald-400 font-bold">{state.outputRate}</div>
                  <div className="text-[9px] text-zinc-500">Bass Exciter + 3D HRTF</div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Preset Profiles */}
          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <span>ONE-CLICK AUTO A/V PRESETS</span>
              </h3>
              <span className="text-[10px] font-mono text-zinc-500">
                Current: <span className="text-amber-400 font-bold">{state.activePresetName}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                {
                  id: 'ULTRA_HD_XBRZ_4X',
                  title: 'Ultra HD Remaster',
                  video: 'xBRZ 4x Vector',
                  audio: '96 kHz Sinc DSP',
                  desc: 'Optimal for text, sprites, and clean modern displays.'
                },
                {
                  id: 'VIBRANT_ANIME_SUPER_EAGLE',
                  title: 'Anime Super Eagle',
                  video: 'Super Eagle 4x',
                  audio: '96 kHz Bass Boost',
                  desc: 'Vivid OLED saturation with rich synthesized sub-bass.'
                },
                {
                  id: 'CRISP_LCD_RETRO_HQ',
                  title: 'AGS-101 Pro Backlit',
                  video: 'LCD Subpixel HQ',
                  audio: '48 kHz Polyphase',
                  desc: 'Authentic Game Boy Advance SP subpixel grid & warmth.'
                },
                {
                  id: 'STUDIO_MASTER_192KHZ',
                  title: 'Audiophile 192kHz',
                  video: 'Bicubic Unsharp',
                  audio: '192 kHz 32-bit Float',
                  desc: 'Maximum studio fidelity with wide spatial soundstage.'
                }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => handlePresetSelect(p.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    state.activePresetName.includes(p.title.split(' ')[0])
                      ? 'bg-amber-500/10 border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                      : 'bg-black border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-bold text-zinc-200">{p.title}</span>
                    {state.activePresetName.includes(p.title.split(' ')[0]) && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-amber-400/90 mb-1">
                    {p.video} | {p.audio}
                  </div>
                  <p className="text-[10px] text-zinc-400 leading-tight">
                    {p.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: VIDEO UPSCALING CONFIGURATION                                      */}
      {/* ========================================================================= */}
      {activeTab === 'video' && (
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Tv className="w-4 h-4 text-amber-400" />
                <span>VIDEO SUPER-RESOLUTION & VECTOR ALGORITHMS</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Transforms low-resolution 160×144 Game Boy pixels into razor-sharp 640×480 full VGA frames
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Algorithm Selector */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold text-zinc-300 uppercase">
                Upscaling Algorithm
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'XBRZ_4X', label: 'xBRZ 4x Vector', desc: 'Edge direction vectorization' },
                  { id: 'HQ4X', label: 'HQ4X Smooth', desc: 'Anti-aliased pattern table' },
                  { id: 'SUPER_EAGLE', label: 'Super Eagle', desc: 'Curved vector blending' },
                  { id: 'BICUBIC_SHARP', label: 'Bicubic Unsharp', desc: 'High-contrast edge boost' },
                  { id: 'LCD_SUBPIXEL_PRO', label: 'LCD Subpixel Pro', desc: 'Authentic RGB striping' },
                  { id: 'NEAREST_INTEGER', label: 'Raw Nearest 4x', desc: 'Original blocky pixels' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => avUpscalerInstance.setVideoAlgorithm(item.id as VideoUpscaleAlgorithm)}
                    className={`p-2.5 rounded-lg border text-left font-mono transition-all ${
                      state.videoAlgorithm === item.id
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                        : 'bg-black border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.label}</div>
                    <div className="text-[9px] text-zinc-500">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Color Profile Curves */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold text-zinc-300 uppercase">
                Color Grading & Gamut Calibration
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'CGB_001_REFLECTIVE', label: 'CGB-001 Reflective', desc: 'Original TFT gamma correction' },
                  { id: 'AGS_101_BRIGHT', label: 'AGS-101 Backlit', desc: 'High-contrast vibrant colors' },
                  { id: 'OLED_VIVID', label: 'OLED HDR Vivid', desc: 'Deep dynamic range & blacks' },
                  { id: 'SUPER_GAMEBOY', label: 'Super Game Boy', desc: 'Warm arcade phosphor tint' },
                  { id: 'NEUTRAL_SRGB', label: 'Neutral sRGB', desc: 'Unmodified direct color pass' }
                ].map((curve) => (
                  <button
                    key={curve.id}
                    onClick={() => avUpscalerInstance.setColorGrading(curve.id as ColorGradingCurve)}
                    className={`p-2.5 rounded-lg border text-left font-mono transition-all ${
                      state.colorGrading === curve.id
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                        : 'bg-black border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-bold">{curve.label}</div>
                    <div className="text-[9px] text-zinc-500">{curve.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sliders for Sharpness & Edge Threshold */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-900">
            <div className="p-3 bg-black rounded-lg border border-zinc-900 space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400">Sharpness Boost</span>
                <span className="text-amber-400 font-bold">{(state.sharpnessBoost * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={state.sharpnessBoost}
                onChange={(e) => avUpscalerInstance.setSharpnessBoost(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="p-3 bg-black rounded-lg border border-zinc-900 space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400">Subpixel LCD Grid Emulation</span>
                <span className="text-amber-400 font-bold">{(state.lcdGridEmulation * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={state.lcdGridEmulation}
                onChange={(e) => {
                  state.lcdGridEmulation = parseFloat(e.target.value);
                  avUpscalerInstance.setVideoAlgorithm(state.videoAlgorithm);
                }}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: AUDIO DSP & 3D SPATIAL STEREO CONFIGURATION                         */}
      {/* ========================================================================= */}
      {activeTab === 'audio' && (
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-amber-400" />
                <span>STUDIO-GRADE AUDIO DSP & HARMONIC RESTORATION</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Synthesizes low-end sub-harmonics for Ch1-Ch3 and expands retro mono/stereo into 3D spatial field
              </p>
            </div>

            <button
              onClick={handleTestTone}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition-all ${
                previewTestTonePlaying
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:text-amber-400'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>TEST DSP HARMONICS</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Sample Rate Selector */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold text-zinc-300 uppercase">
                Master Resampling Rate
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { rate: 96000, label: '96.0 kHz Studio', desc: '32-bit Float Precision (Default)' },
                  { rate: 192000, label: '192.0 kHz Audiophile', desc: 'Ultra-low jitter master' },
                  { rate: 48000, label: '48.0 kHz Pro Audio', desc: 'Standard broadcast rate' },
                  { rate: 44100, label: '44.1 kHz Redbook', desc: 'CD audio standard' }
                ].map((item) => (
                  <button
                    key={item.rate}
                    onClick={() => avUpscalerInstance.setAudioSampleRate(item.rate as any)}
                    className={`p-2.5 rounded-lg border text-left font-mono transition-all ${
                      state.audioSampleRate === item.rate
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                        : 'bg-black border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.label}</div>
                    <div className="text-[9px] text-zinc-500">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Resampling Filter Mode */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold text-zinc-300 uppercase">
                Bandlimited Interpolation Filter
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'BANDLIMITED_SINC', label: 'Bandlimited Sinc', desc: 'Zero aliasing artifacts' },
                  { id: 'POLYPHASE_FIR', label: 'Polyphase FIR', desc: 'Low-phase distortion' },
                  { id: 'CUBIC_HERMITE', label: 'Cubic Hermite', desc: 'Smooth retro spline' },
                  { id: 'LINEAR_INTERP', label: 'Linear Interpolation', desc: 'Direct fast pass' }
                ].map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => {
                      state.audioResampling = filter.id as AudioResamplingAlgorithm;
                      avUpscalerInstance.applyPreset(state.activePresetName);
                    }}
                    className={`p-2.5 rounded-lg border text-left font-mono transition-all ${
                      state.audioResampling === filter.id
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                        : 'bg-black border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-bold">{filter.label}</div>
                    <div className="text-[9px] text-zinc-500">{filter.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* DSP Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-900">
            <div className="p-3 bg-black rounded-lg border border-zinc-900 space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400">Harmonic Sub-Bass Exciter</span>
                <span className="text-amber-400 font-bold">{(state.bassHarmonicExciter * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={state.bassHarmonicExciter}
                onChange={(e) => avUpscalerInstance.setBassExciter(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="text-[9px] text-zinc-500 font-mono">
                Generates warm second-order sub-bass harmonics below 180Hz
              </div>
            </div>

            <div className="p-3 bg-black rounded-lg border border-zinc-900 space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400">3D Spatial Stereo Width</span>
                <span className="text-amber-400 font-bold">{(state.spatial3dWidth * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={state.spatial3dWidth}
                onChange={(e) => avUpscalerInstance.setSpatial3dWidth(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="text-[9px] text-zinc-500 font-mono">
                HRTF binaural spatializer expanding chiptune soundstage
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: INTERACTIVE A/B SPLIT COMPARISON PREVIEW                           */}
      {/* ========================================================================= */}
      {activeTab === 'compare' && (
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4 text-amber-400" />
                <span>INTERACTIVE LIVE A/B SPLIT-SCREEN COMPARISON</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Drag the divider slider to compare Native 160×144 Low-Res vs. Upscaled 640×480 {state.videoAlgorithm}
              </p>
            </div>

            <div className="text-xs font-mono text-zinc-400">
              Split: <span className="text-amber-400 font-bold">{splitPosition}%</span>
            </div>
          </div>

          {/* Interactive Visual Split Box */}
          <div className="relative w-full max-w-2xl mx-auto aspect-[4/3] bg-black rounded-xl border-2 border-zinc-800 overflow-hidden shadow-2xl">
            {/* Left Side: Native 160x144 representation */}
            <div 
              className="absolute inset-0 bg-[#8bac0f] flex items-center justify-center overflow-hidden"
              style={{ clipPath: `polygon(0 0, ${splitPosition}% 0, ${splitPosition}% 100%, 0 100%)` }}
            >
              <div className="text-center space-y-2 p-6 font-mono text-[#0f380f]">
                <div className="text-3xl font-black tracking-widest uppercase">NATIVE 160x144</div>
                <div className="text-xs font-bold">15-Bit Pixelated / Unfiltered APU Mono</div>
                <div className="inline-block px-3 py-1 bg-[#306230] text-[#8bac0f] rounded text-[10px] font-bold">
                  ORIGINAL HARDWARE (1998)
                </div>
              </div>
            </div>

            {/* Right Side: Upscaled 640x480 Super-Sampled Representation */}
            <div 
              className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-zinc-950 to-amber-950 flex items-center justify-center overflow-hidden"
              style={{ clipPath: `polygon(${splitPosition}% 0, 100% 0, 100% 100%, ${splitPosition}% 100%)` }}
            >
              <div className="text-center space-y-2 p-6 font-mono text-zinc-100">
                <div className="text-3xl font-black tracking-widest text-amber-400 uppercase drop-shadow-[0_0_20px_rgba(245,158,11,0.5)]">
                  UPSCALED 640x480
                </div>
                <div className="text-xs font-bold text-emerald-400">
                  {state.videoAlgorithm} + 96kHz 32-bit Float 3D DSP
                </div>
                <div className="inline-block px-3 py-1 bg-amber-500 text-black rounded text-[10px] font-black tracking-wider">
                  AUTONOMOUS REMASTER ACTIVE
                </div>
              </div>
            </div>

            {/* Draggable Divider Line */}
            <div 
              className="absolute top-0 bottom-0 w-1 bg-amber-400 shadow-[0_0_15px_rgba(245,158,11,1)] cursor-ew-resize z-20"
              style={{ left: `${splitPosition}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-amber-500 text-black font-black text-[10px] flex items-center justify-center shadow-lg border border-black">
                A|B
              </div>
            </div>

            {/* Slider Input overlay */}
            <input 
              type="range" 
              min="5" 
              max="95" 
              value={splitPosition} 
              onChange={(e) => setSplitPosition(parseInt(e.target.value, 10))}
              aria-label="A/B Comparison Split Position"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
            />
          </div>

          <div className="flex justify-between text-xs font-mono text-zinc-500 pt-2">
            <span>◀ Native 160×144 (22.05 kHz APU)</span>
            <span className="text-amber-400 font-bold">DRAG SLIDER HORIZONTALLY</span>
            <span>Upscaled 640×480 ({state.outputRate}) ▶</span>
          </div>
        </div>
      )}
    </div>
  );
};
