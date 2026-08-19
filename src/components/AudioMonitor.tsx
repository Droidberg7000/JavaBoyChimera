import React, { useEffect, useState, useRef } from 'react';
import { Activity, Music, Zap, Waves } from 'lucide-react';

interface Props {
  onPulse?: (callback: (freq: number) => void) => void;
}

export const AudioMonitor: React.FC<Props> = ({ onPulse }) => {
  const [pulse, setPulse] = useState<number>(0);
  const [freq, setFreq] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number>(0);
  const dataPoints = useRef<number[]>(new Array(40).fill(0));

  useEffect(() => {
    if (onPulse) {
      onPulse((f) => {
        setPulse(1);
        setFreq(f);
        // Inject energy into the wave
        const index = Math.floor(Math.random() * dataPoints.current.length);
        dataPoints.current[index] = Math.min(1, dataPoints.current[index] + 0.8);
      });
    }
  }, [onPulse]);

  useEffect(() => {
    if (pulse > 0) {
      const timer = setTimeout(() => setPulse(0), 150);
      return () => clearTimeout(timer);
    }
  }, [pulse]);

  // Waveform animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      const step = width / (dataPoints.current.length - 1);
      
      // Decay and smooth the wave
      for (let i = 0; i < dataPoints.current.length; i++) {
        dataPoints.current[i] *= 0.92;
      }

      ctx.beginPath();
      ctx.strokeStyle = '#F5A623'; // Amber Diagnostic Output
      ctx.lineWidth = 1.5;
      
      for (let i = 0; i < dataPoints.current.length; i++) {
        const x = i * step;
        const amplitude = dataPoints.current[i] * (height / 2.5);
        const y = (height / 2) + Math.sin(Date.now() * 0.01 + i * 0.5) * (amplitude + 2);
        
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Glow effect
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(245, 158, 11, 0.4)';

      animationRef.current = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationRef.current);
  }, []);

  return (
    <div className="bg-black border border-amber-500/10 rounded-2xl p-4 space-y-3 shadow-xl font-mono uppercase tracking-widest overflow-hidden relative">
      <div className="flex items-center justify-between border-b border-amber-500/5 pb-2">
        <div className="flex items-center gap-2">
          <Activity className={`w-3.5 h-3.5 ${pulse ? 'text-amber-500' : 'text-zinc-700'}`} />
          <span className="text-[9px] font-black text-zinc-500">AUDIO PULSE MONITOR</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[8px] text-zinc-800">SND_FREQ:</span>
          <span className={`text-[9px] font-black transition-all ${pulse ? 'text-amber-500' : 'text-zinc-700'}`}>
            {pulse ? `${Math.round(freq)} HZ` : 'IDLE'}
          </span>
        </div>
      </div>

      <div className="relative h-12 bg-zinc-950 rounded-xl border border-amber-500/5 flex items-center justify-center overflow-hidden">
        <canvas 
          ref={canvasRef} 
          width={240} 
          height={48} 
          className="w-full h-full opacity-80"
        />
        
        {/* Aesthetic Grids */}
        <div className="absolute inset-0 pointer-events-none opacity-5 flex items-center justify-between px-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-full w-px bg-amber-500" />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-[8px] font-black text-zinc-800 px-1">
        <div className="flex items-center gap-1">
          <Zap className="w-2.5 h-2.5" />
          <span>REAL-TIME SYNC</span>
        </div>
        <div className="flex items-center gap-1">
          <Waves className="w-2.5 h-2.5" />
          <span>TONE_CTRL</span>
        </div>
      </div>

      {/* Retro HUD scanline overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
    </div>
  );
};
