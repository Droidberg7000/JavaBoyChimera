import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Music, Play, Pause, Radio, Disc } from 'lucide-react';
import { GameBoyCore } from '../emulator/gbcCore';

interface BbMediaPlayerFooterProps {
  emulator: GameBoyCore;
  isPlaying: boolean;
  activeRomTitle?: string;
  onTogglePlay: () => void;
}

export const BbMediaPlayerFooter: React.FC<BbMediaPlayerFooterProps> = ({
  emulator,
  isPlaying,
  activeRomTitle,
  onTogglePlay
}) => {
  const [bars, setBars] = useState<number[]>([12, 28, 45, 60, 35, 50, 75, 40, 20, 55, 65, 30, 45, 25, 60, 35]);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      // Generate realistic audio visualizer frequency levels
      const newBars = Array.from({ length: 16 }, () => {
        const base = Math.floor(Math.random() * 65) + 15;
        return isPlaying ? base : 5;
      });
      setBars(newBars);
    }, 120);
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <div id="bb-media-player-footer" className="w-full bg-zinc-950 border border-amber-500/20 rounded-2xl p-3 shadow-2xl font-mono text-[10px] text-zinc-400 uppercase tracking-widest flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
      
      {/* Player Branding & Track Info */}
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <div className={`p-2.5 bg-black border border-amber-500/30 rounded-xl text-amber-500 ${isPlaying ? 'animate-pulse shadow-[0_0_15px_rgba(245,158,11,0.3)]' : ''}`}>
          <Disc className={`w-4 h-4 ${isPlaying ? 'animate-spin' : ''}`} />
        </div>
        <div className="overflow-hidden">
          <div className="flex items-center gap-2">
            <span className="font-black text-amber-500">BBOS 7 MEDIA PLAYER</span>
            <span className="text-[8px] px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 font-black rounded">
              {isPlaying ? 'PLAYING (60 FPS)' : 'PAUSED'}
            </span>
          </div>
          <span className="text-[9px] text-zinc-500 block truncate max-w-[240px] lowercase tracking-wider">
            {activeRomTitle || 'Game Boy Color Audio DSP Stream'}
          </span>
        </div>
      </div>

      {/* Real-Time LED Equalizer Frequency Visualizer (16 Bars) */}
      <div className="flex items-end gap-1 h-9 px-4 py-1.5 bg-black border border-amber-500/10 rounded-xl shadow-inner">
        {bars.map((height, idx) => (
          <div
            key={idx}
            className="w-1.5 bg-gradient-to-t from-amber-600 via-amber-400 to-emerald-400 rounded-sm transition-all duration-100"
            style={{
              height: `${isPlaying ? height : 6}%`,
              boxShadow: isPlaying ? '0 0 8px rgba(245,158,11,0.4)' : 'none',
              opacity: isPlaying ? (height > 50 ? 1 : 0.7) : 0.3
            }}
          />
        ))}
      </div>

      {/* Playback Controls */}
      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
        <button
          onClick={onTogglePlay}
          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl font-black flex items-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all active:scale-95 text-[9px]"
        >
          {isPlaying ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
          <span>{isPlaying ? 'PAUSE' : 'PLAY'}</span>
        </button>

        <button
          onClick={() => {
            const nextMute = !isMuted;
            setIsMuted(nextMute);
            if (emulator && (emulator as any).setMuted) {
              (emulator as any).setMuted(nextMute);
            }
          }}
          className={`p-2 rounded-xl border transition-all ${
            isMuted 
              ? 'bg-red-500/10 border-red-500/30 text-red-400' 
              : 'bg-black border-zinc-800 text-zinc-400 hover:text-amber-500 hover:border-amber-500/30'
          }`}
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>

    </div>
  );
};
