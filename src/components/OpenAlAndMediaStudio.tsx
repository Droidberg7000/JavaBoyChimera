import React, { useState, useEffect } from 'react';
import { 
  Headphones, 
  Video, 
  Film, 
  Radio, 
  Volume2, 
  Sliders, 
  Cpu, 
  Play, 
  Square, 
  Download, 
  Sparkles, 
  Layers, 
  Zap, 
  CheckCircle2, 
  Activity, 
  Terminal, 
  Share2, 
  RefreshCw,
  Clock,
  RotateCcw,
  Globe
} from 'lucide-react';
import { openAlInstance, OpenAlSource } from '../emulator/audio/openalAudioEngine';
import { mediaEngineInstance, MediaCaptureSession, GStreamerPipeline } from '../emulator/media/ffmpegGstreamerEngine';
import { GameBoyCore } from '../emulator/gbcCore';

interface Props {
  emulator: GameBoyCore;
}

export const OpenAlAndMediaStudio: React.FC<Props> = ({ emulator }) => {
  const [sources, setSources] = useState<OpenAlSource[]>([...openAlInstance.sources]);
  const [listenerPos, setListenerPos] = useState({ ...openAlInstance.listener });
  const [hrtfEnabled, setHrtfEnabled] = useState<boolean>(openAlInstance.hrtfEnabled);
  const [reverbPreset, setReverbPreset] = useState(openAlInstance.reverbRoomPreset);
  const [selectedSourceId, setSelectedSourceId] = useState<number>(1);

  const [captureState, setCaptureState] = useState<MediaCaptureSession>({ ...mediaEngineInstance.captureState });
  const [selectedFormat, setSelectedFormat] = useState<'mp4' | 'webm' | 'gif' | 'wav'>('webm');
  const [lastExportUrl, setLastExportUrl] = useState<string | null>(null);

  const [gstPipelines, setGstPipelines] = useState<GStreamerPipeline[]>([...mediaEngineInstance.activeGstPipelines]);
  const [cliOutput, setCliOutput] = useState<string>('');
  const [activeCliTab, setActiveCliTab] = useState<'alinfo' | 'ffmpeg' | 'ffprobe' | 'gst'>('alinfo');

  useEffect(() => {
    openAlInstance.initAudioContext();
  }, []);

  const handleSourceMove = (id: number, x: number, y: number) => {
    openAlInstance.setSourcePosition(id, x, y, -1.0);
    setSources([...openAlInstance.sources]);
  };

  const handleSourceGain = (id: number, gain: number) => {
    openAlInstance.setSourceGain(id, gain);
    setSources([...openAlInstance.sources]);
  };

  const handleToggleHrtf = () => {
    openAlInstance.hrtfEnabled = !hrtfEnabled;
    setHrtfEnabled(!hrtfEnabled);
  };

  const handleReverbChange = (preset: any) => {
    openAlInstance.setReverbPreset(preset);
    setReverbPreset(preset);
  };

  const handleStartCapture = () => {
    mediaEngineInstance.startRecording(selectedFormat);
    setCaptureState({ ...mediaEngineInstance.captureState });
    setLastExportUrl(null);
  };

  const handleStopCapture = () => {
    const res = mediaEngineInstance.stopRecording();
    setCaptureState({ ...mediaEngineInstance.captureState });
    setLastExportUrl(res.downloadUrl);
  };

  const handleShowCli = (tab: 'alinfo' | 'ffmpeg' | 'ffprobe' | 'gst') => {
    setActiveCliTab(tab);
    if (tab === 'alinfo') setCliOutput(openAlInstance.getOpenAlInfo());
    if (tab === 'ffmpeg') setCliOutput(mediaEngineInstance.getFFmpegInfo());
    if (tab === 'ffprobe') setCliOutput(mediaEngineInstance.getFFprobeInfo(emulator.romName || 'pokemon_gold.gbc'));
    if (tab === 'gst') setCliOutput(mediaEngineInstance.getGstInspectInfo('all'));
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 space-y-6 text-zinc-200">
      
      {/* Header Banner */}
      <div className="bg-zinc-950 border border-amber-500/20 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-2 text-amber-500 font-black text-xs uppercase tracking-widest mb-1.5">
            <Headphones className="w-4 h-4" />
            <span>OPENAL 3D SPATIAL AUDIO & MULTIMEDIA STREAMING ENGINE</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight">
            OPENAL 3D SOUNDSTAGE, FFMPEG CAPTURE & GSTREAMER PIPELINES
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-3xl leading-relaxed">
            OpenAL 1.1 HRTF 3D spatialized binaural audio across the 4 GBC APU channels, FFmpeg lossless MP4/WebM/GIF 60 FPS recording suite, and GStreamer low-latency RTP streaming pipelines.
          </p>
        </div>

        {/* CLI Diagnostics Trigger Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleShowCli('alinfo')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${activeCliTab === 'alinfo' && cliOutput ? 'bg-amber-500 text-black shadow-lg' : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
          >
            alinfo (OpenAL)
          </button>
          <button
            onClick={() => handleShowCli('ffmpeg')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${activeCliTab === 'ffmpeg' && cliOutput ? 'bg-amber-500 text-black shadow-lg' : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
          >
            ffmpeg -version
          </button>
          <button
            onClick={() => handleShowCli('ffprobe')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${activeCliTab === 'ffprobe' && cliOutput ? 'bg-amber-500 text-black shadow-lg' : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
          >
            ffprobe stream
          </button>
          <button
            onClick={() => handleShowCli('gst')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${activeCliTab === 'gst' && cliOutput ? 'bg-amber-500 text-black shadow-lg' : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
          >
            gst-inspect-1.0
          </button>
        </div>
      </div>

      {/* Terminal Output Viewer Modal */}
      {cliOutput && (
        <div className="bg-black/95 border border-amber-500/40 rounded-2xl p-4 font-mono text-xs text-zinc-300 space-y-2 shadow-2xl relative">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <span className="text-amber-400 font-bold uppercase tracking-wider flex items-center gap-2">
              <Terminal className="w-4 h-4 text-amber-500" />
              CLI Diagnostics Engine: {activeCliTab.toUpperCase()}
            </span>
            <button
              onClick={() => setCliOutput('')}
              className="text-[10px] text-zinc-500 hover:text-zinc-300 uppercase font-bold"
            >
              [CLOSE]
            </button>
          </div>
          <pre className="overflow-x-auto max-h-60 text-[11px] leading-relaxed text-zinc-300">
            {cliOutput}
          </pre>
        </div>
      )}

      {/* Main 3-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ========================================================================= */}
        {/* SECTION 1: OPENAL 3D SOUNDSTAGE & HRTF SPATIALIZER (5 COLS)               */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <Headphones className="w-4 h-4 text-amber-500" />
                OpenAL 3D Spatial Audio Soundstage
              </span>
              <button
                onClick={handleToggleHrtf}
                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase transition-all ${hrtfEnabled ? 'bg-amber-500 text-black shadow-md' : 'bg-zinc-800 text-zinc-500'}`}
              >
                {hrtfEnabled ? 'HRTF 3D ON' : 'STEREO'}
              </button>
            </div>

            {/* Interactive 2D Soundstage Top-Down Map */}
            <div className="relative w-full h-56 bg-black rounded-xl border border-zinc-800 flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 grid grid-cols-6 grid-rows-6 divide-x divide-y divide-zinc-900/40 pointer-events-none"></div>
              
              {/* Center Listener (Head) */}
              <div className="w-8 h-8 rounded-full bg-zinc-800 border-2 border-amber-400 flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.3)] z-10">
                <span className="text-[9px] font-black text-amber-400">YOU</span>
              </div>

              {/* 4 3D Audio Source Pins */}
              {sources.map((src) => {
                const isSelected = selectedSourceId === src.id;
                // Scale coordinate (-2 to +2 -> pixel offset)
                const offsetX = src.posX * 50;
                const offsetY = src.posY * 45;

                return (
                  <button
                    key={src.id}
                    onClick={() => setSelectedSourceId(src.id)}
                    style={{
                      transform: `translate(${offsetX}px, ${offsetY}px)`
                    }}
                    className={`absolute w-7 h-7 rounded-full text-[10px] font-black flex items-center justify-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-black ring-4 ring-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.8)] scale-110 z-20'
                        : 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-amber-400'
                    }`}
                  >
                    C{src.id}
                  </button>
                );
              })}

              <span className="absolute bottom-1.5 left-2 text-[9px] font-mono text-zinc-600">
                Top-Down Listener Polar Grid (X, Y)
              </span>
            </div>

            {/* Selected Audio Source Controls */}
            {(() => {
              const activeSrc = sources.find(s => s.id === selectedSourceId);
              if (!activeSrc) return null;

              return (
                <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-400">{activeSrc.name}</span>
                    <span className="text-[10px] font-mono text-zinc-500">Channel {activeSrc.id}</span>
                  </div>

                  {/* Pan X Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-zinc-400">
                      <span>Stereo Pan X (Left - Right)</span>
                      <span className="font-mono text-amber-400">{activeSrc.posX.toFixed(1)} m</span>
                    </div>
                    <input
                      type="range"
                      min="-2.5"
                      max="2.5"
                      step="0.1"
                      value={activeSrc.posX}
                      onChange={(e) => handleSourceMove(activeSrc.id, parseFloat(e.target.value), activeSrc.posY)}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>

                  {/* Channel Gain Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-zinc-400">
                      <span>Channel Output Gain</span>
                      <span className="font-mono text-amber-400">{(activeSrc.gain * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1.5"
                      step="0.05"
                      value={activeSrc.gain}
                      onChange={(e) => handleSourceGain(activeSrc.id, parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>
                </div>
              );
            })()}

            {/* Reverb EFX Room Presets */}
            <div className="space-y-1.5 pt-1 border-t border-zinc-800/40">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                OpenAL EFX Reverb Impulse Room
              </span>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-[10px]">
                {['NONE', 'SMALL_ROOM', 'CONCERT_HALL', 'RETRO_CAVE'].map((r) => (
                  <button
                    key={r}
                    onClick={() => handleReverbChange(r)}
                    className={`py-1.5 rounded-lg border text-center font-bold transition-all ${
                      reverbPreset === r
                        ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    {r.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 2: FFMPEG LOSSLESS GAMEPLAY CAPTURE & EXPORT (4 COLS)            */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <Video className="w-4 h-4 text-amber-500" />
                FFmpeg 6.1 Gameplay Capture Suite
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${captureState.isRecording ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse' : 'bg-zinc-800 text-zinc-500'}`}>
                {captureState.isRecording ? 'RECORDING' : 'IDLE'}
              </span>
            </div>

            {/* Format Selector */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                Target Encoding Container
              </span>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
                {[
                  { id: 'webm', label: 'WebM' },
                  { id: 'mp4', label: 'MP4' },
                  { id: 'gif', label: 'GIF 60fps' },
                  { id: 'wav', label: 'WAV 44k' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFormat(f.id as any)}
                    className={`py-1.5 rounded-lg border text-center font-bold transition-all ${
                      selectedFormat === f.id
                        ? 'bg-amber-500 text-black shadow-md'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Record / Stop Button */}
            {!captureState.isRecording ? (
              <button
                onClick={handleStartCapture}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                START FFMPEG LOSSLESS RECORDING
              </button>
            ) : (
              <button
                onClick={handleStopCapture}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <Square className="w-3.5 h-3.5 fill-black" />
                STOP & EXPORT CAPTURE ({captureState.durationSec}s)
              </button>
            )}

            {/* Capture Telemetry Readout */}
            <div className="p-3 bg-black rounded-xl border border-zinc-800 font-mono text-xs space-y-1 text-zinc-400">
              <div className="flex justify-between">
                <span>Duration</span>
                <span className="text-white font-bold">{captureState.durationSec} seconds</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Size</span>
                <span className="text-amber-400 font-bold">{((captureState.recordedBytes) / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
              <div className="flex justify-between">
                <span>Video Bitrate</span>
                <span className="text-zinc-300">2,500 kbps (H.264 / VP9)</span>
              </div>
              <div className="flex justify-between">
                <span>Audio Bitrate</span>
                <span className="text-zinc-300">192 kbps (AAC / Opus)</span>
              </div>
            </div>

            {/* Download Link when finished */}
            {lastExportUrl && (
              <a
                href={lastExportUrl}
                download={`javaboychimera_capture_${Date.now()}.${selectedFormat}`}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <Download className="w-4 h-4" />
                DOWNLOAD RENDERED {selectedFormat.toUpperCase()} FILE
              </a>
            )}

          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 3: GSTREAMER REAL-TIME STREAMING PIPELINES (3 COLS)               */}
        {/* ========================================================================= */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-500" />
                GStreamer Pipelines
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                2 ACTIVE
              </span>
            </div>

            <div className="space-y-3">
              {gstPipelines.map((pipe) => (
                <div key={pipe.id} className="p-3 bg-black rounded-xl border border-zinc-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400">{pipe.name}</span>
                    <span className="text-[9px] font-mono text-emerald-400">{pipe.state}</span>
                  </div>
                  <pre className="text-[9px] font-mono text-zinc-500 truncate">
                    {pipe.pipelineStr}
                  </pre>
                  <div className="flex justify-between text-[10px] font-mono text-zinc-400 pt-1 border-t border-zinc-900">
                    <span>Latency: <b className="text-emerald-400">{pipe.latencyMs} ms</b></span>
                    <span>Loss: <b className="text-zinc-300">{pipe.packetLossPercent}%</b></span>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
