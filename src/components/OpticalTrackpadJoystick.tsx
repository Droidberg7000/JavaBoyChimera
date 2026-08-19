import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GameBoyCore } from '../emulator/gbcCore';
import { hardwareManager } from '../emulator/hardware/BlackBerryHardwareManager';
import { Navigation, Disc, Crosshair, Sparkles, Sliders, Zap } from 'lucide-react';

interface Props {
  emulator: GameBoyCore;
  onActiveDirectionChange?: (dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'UP_LEFT' | 'UP_RIGHT' | 'DOWN_LEFT' | 'DOWN_RIGHT' | null) => void;
  compact?: boolean;
}

export type TrackpadMode = 'dpad' | 'joystick';

export const OpticalTrackpadJoystick: React.FC<Props> = ({
  emulator,
  onActiveDirectionChange,
  compact = false
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<TrackpadMode>('joystick');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeDirections, setActiveDirections] = useState<{
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
  }>({ up: false, down: false, left: false, right: false });
  const [sensitivity, setSensitivity] = useState<number>(1.0);
  const [isCenterPressed, setIsCenterPressed] = useState<boolean>(false);

  // Trackpad / Joystick Dimensions
  const RADIUS = compact ? 36 : 54;
  const DEADZONE = 8; // Pixels deadzone

  const updateJoypadFromVector = useCallback((x: number, y: number) => {
    const dist = Math.sqrt(x * x + y * y);

    let up = false;
    let down = false;
    let left = false;
    let right = false;

    if (dist > DEADZONE) {
      const angle = Math.atan2(y, x) * (180 / Math.PI); // -180 to 180

      if (mode === 'dpad') {
        // Strict 4-way / 8-way discrete mapping
        if (angle >= -157.5 && angle < -112.5) {
          up = true;
          left = true;
        } else if (angle >= -112.5 && angle < -67.5) {
          up = true;
        } else if (angle >= -67.5 && angle < -22.5) {
          up = true;
          right = true;
        } else if (angle >= -22.5 && angle < 22.5) {
          right = true;
        } else if (angle >= 22.5 && angle < 67.5) {
          down = true;
          right = true;
        } else if (angle >= 67.5 && angle < 112.5) {
          down = true;
        } else if (angle >= 112.5 && angle < 157.5) {
          down = true;
          left = true;
        } else {
          left = true;
        }
      } else {
        // Smooth 360 Analog Joystick to Joypad Register mapping
        const normX = x / RADIUS;
        const normY = y / RADIUS;

        const THRESHOLD = 0.28 / sensitivity;
        if (normX < -THRESHOLD) left = true;
        if (normX > THRESHOLD) right = true;
        if (normY < -THRESHOLD) up = true;
        if (normY > THRESHOLD) down = true;
      }
    }

    // Apply to emulator
    emulator.setJoypad('up', up);
    emulator.setJoypad('down', down);
    emulator.setJoypad('left', left);
    emulator.setJoypad('right', right);

    setActiveDirections({ up, down, left, right });

    if (onActiveDirectionChange) {
      if (up && left) onActiveDirectionChange('UP_LEFT');
      else if (up && right) onActiveDirectionChange('UP_RIGHT');
      else if (down && left) onActiveDirectionChange('DOWN_LEFT');
      else if (down && right) onActiveDirectionChange('DOWN_RIGHT');
      else if (up) onActiveDirectionChange('UP');
      else if (down) onActiveDirectionChange('DOWN');
      else if (left) onActiveDirectionChange('LEFT');
      else if (right) onActiveDirectionChange('RIGHT');
      else onActiveDirectionChange(null);
    }
  }, [emulator, mode, RADIUS, sensitivity, onActiveDirectionChange]);

  const handlePointerStart = (clientX: number, clientY: number) => {
    setIsDragging(true);
    handlePointerMove(clientX, clientY);
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = (clientX - centerX) * sensitivity;
    let dy = (clientY - centerY) * sensitivity;

    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > RADIUS) {
      dx = (dx / dist) * RADIUS;
      dy = (dy / dist) * RADIUS;
    }

    setKnobPos({ x: dx, y: dy });
    updateJoypadFromVector(dx, dy);
  };

  const handlePointerEnd = () => {
    setIsDragging(false);
    setKnobPos({ x: 0, y: 0 });
    updateJoypadFromVector(0, 0);
  };

  const handleCenterClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    setIsCenterPressed(true);
    hardwareManager.triggerVibration(40);
    // Trackpad center click acts as 'A' Button
    emulator.setJoypad('a', true);
    setTimeout(() => {
      emulator.setJoypad('a', false);
      setIsCenterPressed(false);
    }, 150);
  };

  // Global mouse / touch release handlers
  useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => {
      handlePointerMove(e.clientX, e.clientY);
    };
    const onMouseUp = () => {
      handlePointerEnd();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onTouchEnd = () => {
      handlePointerEnd();
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchEnd);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [isDragging, sensitivity, mode, updateJoypadFromVector]);

  const activeLabel = (() => {
    const { up, down, left, right } = activeDirections;
    if (up && left) return '↖ UP-LEFT';
    if (up && right) return '↗ UP-RIGHT';
    if (down && left) return '↙ DOWN-LEFT';
    if (down && right) return '↘ DOWN-RIGHT';
    if (up) return '↑ UP';
    if (down) return '↓ DOWN';
    if (left) return '← LEFT';
    if (right) return '→ RIGHT';
    return 'CENTER (NEUTRAL)';
  })();

  return (
    <div className={`bg-zinc-950 rounded-2xl border border-amber-500/20 font-mono select-none ${
      compact ? 'p-3' : 'p-4'
    }`}>
      {/* Header with Mode Switch */}
      <div className="flex items-center justify-between pb-2 border-b border-amber-500/10 mb-3 text-[10px] uppercase tracking-widest">
        <div className="flex items-center space-x-1.5 font-black text-amber-500">
          <Disc className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: isDragging ? '2s' : '10s' }} />
          <span>OPTICAL TRACKPAD // JOYSTICK</span>
        </div>

        {/* Toggle Mode: D-Pad vs Analog Stick */}
        <div className="flex items-center bg-black p-0.5 rounded-lg border border-zinc-800">
          <button
            onClick={() => setMode('joystick')}
            className={`px-2 py-0.5 rounded text-[9px] font-black transition-all ${
              mode === 'joystick'
                ? 'bg-amber-500 text-black shadow-sm'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            JOYSTICK
          </button>
          <button
            onClick={() => setMode('dpad')}
            className={`px-2 py-0.5 rounded text-[9px] font-black transition-all ${
              mode === 'dpad'
                ? 'bg-amber-500 text-black shadow-sm'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            D-PAD
          </button>
        </div>
      </div>

      {/* Main Trackpad Stage */}
      <div className="flex flex-col items-center justify-center space-y-3">
        
        {/* Trackpad Bezel Ring */}
        <div
          ref={padRef}
          onMouseDown={(e) => handlePointerStart(e.clientX, e.clientY)}
          onTouchStart={(e) => {
            if (e.touches.length > 0) {
              handlePointerStart(e.touches[0].clientX, e.touches[0].clientY);
            }
          }}
          className={`relative rounded-full border-2 cursor-grab active:cursor-grabbing flex items-center justify-center shadow-2xl transition-colors ${
            compact ? 'w-24 h-24' : 'w-36 h-36'
          } ${
            isDragging 
              ? 'border-amber-500 bg-zinc-900 shadow-[0_0_30px_rgba(245,158,11,0.25)]' 
              : 'border-zinc-800 bg-black hover:border-zinc-700'
          }`}
          style={{ touchAction: 'none' }}
        >
          {/* Subtle Directional Crosshairs */}
          <div className="absolute inset-2 pointer-events-none rounded-full border border-dashed border-zinc-800" />
          <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] font-bold text-zinc-600">▲</div>
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] font-bold text-zinc-600">▼</div>
          <div className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[8px] font-bold text-zinc-600">◀</div>
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[8px] font-bold text-zinc-600">▶</div>

          {/* Active Direction Indicators */}
          {activeDirections.up && (
            <div className="absolute top-2 w-4 h-1 bg-amber-500 rounded-full shadow-[0_0_8px_#f59e0b] animate-pulse" />
          )}
          {activeDirections.down && (
            <div className="absolute bottom-2 w-4 h-1 bg-amber-500 rounded-full shadow-[0_0_8px_#f59e0b] animate-pulse" />
          )}
          {activeDirections.left && (
            <div className="absolute left-2 h-4 w-1 bg-amber-500 rounded-full shadow-[0_0_8px_#f59e0b] animate-pulse" />
          )}
          {activeDirections.right && (
            <div className="absolute right-2 h-4 w-1 bg-amber-500 rounded-full shadow-[0_0_8px_#f59e0b] animate-pulse" />
          )}

          {/* Optical Trackpad Center / Floating Knob */}
          <div
            onClick={handleCenterClick}
            className={`absolute rounded-full border flex items-center justify-center transition-transform duration-75 shadow-lg ${
              compact ? 'w-10 h-10' : 'w-14 h-14'
            } ${
              isCenterPressed || (isDragging && Math.abs(knobPos.x) < 5 && Math.abs(knobPos.y) < 5)
                ? 'bg-amber-500 text-black border-amber-400 scale-95 shadow-[0_0_15px_rgba(245,158,11,0.6)]'
                : isDragging
                ? 'bg-zinc-800 text-amber-400 border-amber-500/80 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:border-amber-500/40 hover:text-zinc-200'
            }`}
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`
            }}
            title="Optical Trackpad (Click Center for [A] Action)"
          >
            {/* Center Optical Sensor Square Texture */}
            <div className="w-4 h-4 rounded-sm bg-black border border-amber-500/30 flex items-center justify-center pointer-events-none">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500/70 animate-ping" style={{ animationDuration: '3s' }} />
            </div>
          </div>
        </div>

        {/* Live Vector & Direction Telemetry HUD */}
        <div className="w-full flex items-center justify-between text-[9px] bg-black px-3 py-1.5 rounded-xl border border-zinc-900 text-zinc-400">
          <span className="flex items-center gap-1">
            <Crosshair className="w-3 h-3 text-amber-500" />
            <b className={`${isDragging ? 'text-amber-400' : 'text-zinc-500'}`}>{activeLabel}</b>
          </span>

          <span className="text-zinc-600 font-bold">
            ΔX:{Math.round(knobPos.x)} ΔY:{Math.round(knobPos.y)}
          </span>
        </div>

        {/* Sensitivity & Center Click Action Controls */}
        {!compact && (
          <div className="w-full flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center space-x-1 text-[9px] text-zinc-500">
              <span>SPEED:</span>
              {([0.75, 1.0, 1.5, 2.0] as const).map((spd) => (
                <button
                  key={spd}
                  onClick={() => setSensitivity(spd)}
                  className={`px-1.5 py-0.5 rounded font-black transition-all ${
                    sensitivity === spd
                      ? 'bg-amber-500 text-black'
                      : 'bg-black text-zinc-600 hover:text-zinc-400 border border-zinc-800'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              onClick={handleCenterClick}
              className="px-2.5 py-1 rounded-lg bg-black hover:bg-zinc-900 border border-amber-500/30 text-amber-500 hover:text-amber-400 text-[9px] font-black flex items-center gap-1 transition-colors"
            >
              <Zap className="w-2.5 h-2.5" />
              <span>TAP [A]</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
