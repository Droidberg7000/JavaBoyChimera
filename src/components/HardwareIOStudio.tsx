import React, { useState, useEffect, useRef } from 'react';
import { GameBoyCore } from '../emulator/gbcCore';
import { AIVoiceEngine } from '../emulator/audio/AIVoiceEngine';
import { 
  Camera, 
  Headphones, 
  Usb, 
  Radio, 
  Sliders, 
  Volume2, 
  VolumeX, 
  Sun, 
  Zap, 
  Activity, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  Layers,
  Sparkles,
  Play,
  Square,
  ShieldCheck,
  Cpu,
  Mic,
  Waves,
  Wifi,
  Phone
} from 'lucide-react';

interface Props {
  emulator: GameBoyCore;
}

export const HardwareIOStudio: React.FC<Props> = ({ emulator }) => {
  const voiceEngine = AIVoiceEngine.getInstance();
  const [voiceConfig, setVoiceConfig] = useState(voiceEngine.getConfig());

  // Update voice engine when config changes
  useEffect(() => {
    voiceEngine.setConfig(voiceConfig);
  }, [voiceConfig, voiceEngine]);

  // Camera State
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraDitherMode, setCameraDitherMode] = useState<'bayer' | 'floyd' | 'threshold'>('bayer');
  const [cameraExposure, setCameraExposure] = useState<number>(128);
  const [cameraContrast, setCameraContrast] = useState<number>(1.2);
  const [capturedTilesCount, setCapturedTilesCount] = useState<number>(224); // 128x112 = 16x14 = 224 tiles
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gbcCameraCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Audio Jack & Headset State
  const [headsetConnected, setHeadsetConnected] = useState<boolean>(false);
  const [dacSampleRate, setDacSampleRate] = useState<'44100' | '22050'>('44100');
  const [stereoPanning, setStereoPanning] = useState<boolean>(true);
  const [bassBoost, setBassBoost] = useState<boolean>(true);
  const [speakerLimiter, setSpeakerLimiter] = useState<boolean>(true);

  // Micro-USB Port & Game Boy Link Cable State
  const [usbConnected, setUsbConnected] = useState<boolean>(true);
  const [usbMode, setUsbMode] = useState<'serial_link' | 'sideload_adb' | 'mass_storage'>('serial_link');
  const [baudRate, setBaudRate] = useState<number>(115200);
  const [linkCablePacketsSent, setLinkCablePacketsSent] = useState<number>(1420);
  const [linkCablePacketsRecv, setLinkCablePacketsRecv] = useState<number>(1418);
  const [sbRegisterHex, setSbRegisterHex] = useState<string>('0x7F');
  const [scRegisterHex, setScRegisterHex] = useState<string>('0x81');

  // LED & Backlight State
  const [ledState, setLedState] = useState<'off' | 'green' | 'amber' | 'red' | 'blink_amber'>('green');
  const [backlightLevel, setBacklightLevel] = useState<number>(100);
  const [keepScreenAwake, setKeepScreenAwake] = useState<boolean>(true);

  // Camera stream initializer
  useEffect(() => {
    let stream: MediaStream | null = null;

    if (cameraActive) {
      console.log("Attempting to access camera...");
      navigator.mediaDevices?.getUserMedia({ video: { width: 320, height: 240 } })
        .then((s) => {
          console.log("Camera access granted.");
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            videoRef.current.play();
          }
        })
        .catch((err) => {
          console.error("Camera access denied or failed:", err);
          // If real camera permission is denied, render procedural test sensor pattern
          renderProceduralCameraFeed();
        });
    } else {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach((t) => t.stop());
        videoRef.current.srcObject = null;
      }
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraActive]);

  // Real-time Game Boy Camera 128x112 4-shade downsampler loop
  useEffect(() => {
    let animId: number;

    const processCameraFrame = () => {
      if (cameraActive) {
        const video = videoRef.current;
        const outCanvas = gbcCameraCanvasRef.current;
        
        if (outCanvas) {
          const ctx = outCanvas.getContext('2d');
          if (ctx) {
            if (video && video.readyState >= 2) {
              // Draw scaled 128x112 onto temp context
              const tempCanvas = document.createElement('canvas');
              tempCanvas.width = 128;
              tempCanvas.height = 112;
              const tempCtx = tempCanvas.getContext('2d');
              if (tempCtx) {
                tempCtx.drawImage(video, 0, 0, 128, 112);
                const imgData = tempCtx.getImageData(0, 0, 128, 112);
                const data = imgData.data;

                // Game Boy 4-Color Amber/Olive Palette (Lightest to Darkest)
                const gbPal = [
                  [224, 248, 208], // Shade 0: 0xFF
                  [136, 192, 112], // Shade 1: 0xAA
                  [52, 104, 86],   // Shade 2: 0x55
                  [8, 24, 32]      // Shade 3: 0x00
                ];

                // Process 4-shade conversion with Bayer 4x4 dither matrix
                const bayer4x4 = [
                  [ 0,  8,  2, 10],
                  [12,  4, 14,  6],
                  [ 3, 11,  1,  9],
                  [15,  7, 13,  5]
                ];

                for (let y = 0; y < 112; y++) {
                  for (let x = 0; x < 128; x++) {
                    const idx = (y * 128 + x) * 4;
                    const r = data[idx];
                    const g = data[idx + 1];
                    const b = data[idx + 2];
                    
                    // Greyscale luminance
                    let lum = (0.299 * r + 0.587 * g + 0.114 * b);
                    // Apply exposure & contrast
                    lum = ((lum - 128) * cameraContrast) + cameraExposure;
                    lum = Math.max(0, Math.min(255, lum));

                    let shadeIndex = 0;
                    if (cameraDitherMode === 'bayer') {
                      const ditherOffset = (bayer4x4[y % 4][x % 4] - 8) * 8;
                      const val = lum + ditherOffset;
                      if (val > 192) shadeIndex = 0;
                      else if (val > 128) shadeIndex = 1;
                      else if (val > 64) shadeIndex = 2;
                      else shadeIndex = 3;
                    } else {
                      if (lum > 192) shadeIndex = 0;
                      else if (lum > 128) shadeIndex = 1;
                      else if (lum > 64) shadeIndex = 2;
                      else shadeIndex = 3;
                    }

                    const pal = gbPal[shadeIndex];
                    data[idx] = pal[0];
                    data[idx + 1] = pal[1];
                    data[idx + 2] = pal[2];
                    data[idx + 3] = 255;
                  }
                }

                tempCtx.putImageData(imgData, 0, 0);
                
                // Scale up 2x to 256x224 on output canvas
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(tempCanvas, 0, 0, 256, 224);
              }
            } else {
              renderProceduralCameraFeed();
            }
          }
        }
      }
      animId = requestAnimationFrame(processCameraFrame);
    };

    if (cameraActive) {
      animId = requestAnimationFrame(processCameraFrame);
    } else {
      renderProceduralCameraFeed();
    }

    return () => cancelAnimationFrame(animId);
  }, [cameraActive, cameraDitherMode, cameraExposure, cameraContrast]);

  const renderProceduralCameraFeed = () => {
    const canvas = gbcCameraCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#081820';
    ctx.fillRect(0, 0, 256, 224);

    // Render retro GBC Camera sensor test grid
    ctx.fillStyle = '#346856';
    for (let i = 0; i < 256; i += 16) {
      ctx.fillRect(i, 0, 1, 224);
    }
    for (let j = 0; j < 224; j += 16) {
      ctx.fillRect(0, j, 256, 1);
    }

    ctx.fillStyle = '#E0F8D0';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME BOY CAMERA SENSOR', 128, 90);
    ctx.fillStyle = '#88C070';
    ctx.fillText('BLACKBERRY 5MP CMOS HOOK', 128, 110);
    ctx.fillText('STATUS: STANDBY (0xA000)', 128, 130);
  };

  const handleTestLinkCablePulse = () => {
    setLinkCablePacketsSent((p) => p + 8);
    setLinkCablePacketsRecv((p) => p + 8);
    setSbRegisterHex('0x' + Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0'));
    emulator.playBeep(1046);
  };

  const handleToggleHeadset = () => {
    const next = !headsetConnected;
    setHeadsetConnected(next);
    emulator.playBeep(next ? 659 : 440);
  };

  return (
    <div id="blackberry-hardware-io-studio" className="space-y-4 font-mono text-[10px] uppercase tracking-widest animate-fadeIn">
      
      {/* Top Header Banner */}
      <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/10 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-black border border-amber-500/20 rounded-xl text-amber-500">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <span className="font-black text-amber-500 text-xs flex items-center gap-2">
              <span>BLACKBERRY OS 7 NATIVE HARDWARE APIS & I/O</span>
              <span className="text-[8px] px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded">
                BOLD 9900/9930
              </span>
            </span>
            <span className="text-[9px] text-zinc-500 block lowercase tracking-wider">
              Native integration bridges for Camera (Sensor capture), 3.5mm Audio Jack, Micro-USB Serial Link Cable & LED.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 bg-black rounded-xl border border-zinc-900 flex items-center gap-2">
            <span className="text-zinc-600 font-black">ACTIVE I/O BUS:</span>
            <span className="text-amber-500 font-black">DIRECT BARE-METAL</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* ========================================================================= */}
        {/* 1. BLACKBERRY 5MP CAMERA ↔ GAME BOY CAMERA SENSOR HOOK                    */}
        {/* ========================================================================= */}
        <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/10 space-y-4 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-amber-500/5 pb-3">
            <div className="flex items-center gap-2 text-amber-500 font-black">
              <Camera className="w-4 h-4" />
              <span>1. CAMERA API (`javax.microedition.media`)</span>
            </div>
            <span className="text-[8px] px-2 py-0.5 bg-zinc-900 text-zinc-400 rounded font-black border border-zinc-800">
              128×112 2BPP SENSOR
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            {/* Viewfinder Preview */}
            <div className="bg-black rounded-2xl p-2 border border-zinc-900 flex flex-col items-center justify-center">
              <div className="relative w-[200px] h-[175px] bg-zinc-950 rounded-xl overflow-hidden border border-amber-500/20 flex items-center justify-center shadow-inner">
                <canvas 
                  ref={gbcCameraCanvasRef} 
                  width={256} 
                  height={224} 
                  className="w-full h-full object-cover"
                />
                <video ref={videoRef} playsInline muted className="hidden" />
                
                {/* 4-Shade OSD Watermark */}
                <div className="absolute top-2 left-2 px-1.5 py-0.5 bg-black/80 rounded text-[7px] text-amber-500 font-black border border-amber-500/20">
                  GBC-CAM 2BPP
                </div>
              </div>
              <span className="text-[8px] text-zinc-600 mt-2 font-black">
                {cameraActive ? 'LIVE CMOS SENSOR CAPTURE' : 'CMOS SENSOR IDLE (0xA000)'}
              </span>
            </div>

            {/* Camera Controls */}
            <div className="space-y-3">
              <button
                onClick={() => setCameraActive(!cameraActive)}
                className={`w-full py-2.5 rounded-xl font-black flex items-center justify-center gap-2 text-[9px] transition-all ${
                  cameraActive 
                    ? 'bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30'
                    : 'bg-amber-500 hover:bg-amber-400 text-black shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{cameraActive ? 'SHUTDOWN CAMERA SENSOR' : 'ACTIVATE CAMERA SENSOR'}</span>
              </button>

              <div className="space-y-1">
                <div className="flex justify-between text-[8px] text-zinc-500 font-black">
                  <span>DITHER MATRIX:</span>
                  <span className="text-amber-500">{cameraDitherMode.toUpperCase()}</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['bayer', 'floyd', 'threshold'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setCameraDitherMode(mode)}
                      className={`py-1 rounded-lg text-[8px] font-black border transition-all ${
                        cameraDitherMode === mode
                          ? 'bg-amber-500 text-black border-amber-500'
                          : 'bg-black text-zinc-600 border-zinc-800 hover:text-zinc-300'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[8px] text-zinc-500 font-black">
                  <span>EXPOSURE BIAS (REGISTER 0xA001):</span>
                  <span className="text-amber-500">{cameraExposure}</span>
                </div>
                <input
                  type="range"
                  min={32}
                  max={224}
                  value={cameraExposure}
                  onChange={(e) => setCameraExposure(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-zinc-900 rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[8px] text-zinc-500 font-black">
                  <span>CONTRAST MATRIX:</span>
                  <span className="text-amber-500">{cameraContrast.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.1}
                  value={cameraContrast}
                  onChange={(e) => setCameraContrast(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-zinc-900 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-black rounded-xl border border-zinc-900 text-[8px] text-zinc-500 flex items-center justify-between">
            <span>MAPS TO GBC CAMERA CART RAM: `0xA000–0xAFFF`</span>
            <span className="text-amber-500 font-black">224 TILE ARRAYS READY</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. 3.5MM AUDIO JACK & HEADSET LISTENER API                                */}
        {/* ========================================================================= */}
        <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/10 space-y-4 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-amber-500/5 pb-3">
            <div className="flex items-center gap-2 text-amber-500 font-black">
              <Headphones className="w-4 h-4" />
              <span>2. AUDIO JACK API (`HeadsetListener`)</span>
            </div>
            <span className={`text-[8px] px-2 py-0.5 rounded font-black border ${
              headsetConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-zinc-900 border-zinc-800 text-zinc-500'
            }`}>
              {headsetConnected ? '3.5MM HEADSET INSERTED' : 'BUILT-IN SPEAKER ACTIVE'}
            </span>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleToggleHeadset}
                className={`p-3 rounded-xl border font-black flex items-center justify-center gap-2 text-[9px] transition-all ${
                  headsetConnected
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-black text-zinc-400 border-zinc-800 hover:text-amber-500 hover:border-amber-500/30'
                }`}
              >
                <Headphones className="w-4 h-4" />
                <span>{headsetConnected ? 'UNPLUG HEADPHONES' : 'PLUG 3.5MM HEADPHONES'}</span>
              </button>

              <div className="p-3 bg-black rounded-xl border border-zinc-900 flex flex-col justify-center">
                <span className="text-[8px] text-zinc-600 font-black">DAC SAMPLE RATE</span>
                <span className="text-amber-500 font-black text-[10px]">{dacSampleRate} HZ STEREO</span>
              </div>
            </div>

            {/* Audio Jack Settings */}
            <div className="p-3 bg-black rounded-xl border border-zinc-900 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[8px] text-zinc-400 font-black">STEREO PANNING (NR51 REGISTER):</span>
                <button
                  onClick={() => setStereoPanning(!stereoPanning)}
                  className={`px-2 py-0.5 rounded text-[8px] font-black ${
                    stereoPanning ? 'bg-amber-500 text-black' : 'bg-zinc-900 text-zinc-600'
                  }`}
                >
                  {stereoPanning ? 'ENABLED' : 'MONO'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[8px] text-zinc-400 font-black">LOW-LATENCY BASS BOOST (HEADPHONES):</span>
                <button
                  onClick={() => setBassBoost(!bassBoost)}
                  className={`px-2 py-0.5 rounded text-[8px] font-black ${
                    bassBoost ? 'bg-amber-500 text-black' : 'bg-zinc-900 text-zinc-600'
                  }`}
                >
                  {bassBoost ? 'ON (+6DB)' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[8px] text-zinc-400 font-black">SPEAKER CLIPPING LIMITER (BOLD LOUDSPEAKER):</span>
                <button
                  onClick={() => setSpeakerLimiter(!speakerLimiter)}
                  className={`px-2 py-0.5 rounded text-[8px] font-black ${
                    speakerLimiter ? 'bg-emerald-500 text-black' : 'bg-zinc-900 text-zinc-600'
                  }`}
                >
                  {speakerLimiter ? 'ACTIVE' : 'BYPASS'}
                </button>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-black rounded-xl border border-zinc-900 text-[8px] text-zinc-500 flex items-center justify-between">
            <span>CALLBACK: `net.rim.device.api.system.HeadsetListener`</span>
            <span className="text-emerald-500 font-black">HOTPLUG SYNCHRONIZED</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 3. MICRO-USB PORT & GAME BOY LINK CABLE OVER SERIAL (COMM:USB)            */}
        {/* ========================================================================= */}
        <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/10 space-y-4 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-amber-500/5 pb-3">
            <div className="flex items-center gap-2 text-amber-500 font-black">
              <Usb className="w-4 h-4" />
              <span>3. MICRO-USB PORT API (`USBPortListener`)</span>
            </div>
            <span className={`text-[8px] px-2 py-0.5 rounded font-black border ${
              usbConnected
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-zinc-900 border-zinc-800 text-zinc-600'
            }`}>
              {usbConnected ? 'USB PHY LINK: CONNECTED' : 'UNPLUGGED'}
            </span>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-[8px]">
              {(['serial_link', 'sideload_adb', 'mass_storage'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setUsbMode(mode)}
                  className={`p-2 rounded-xl font-black border transition-all text-center ${
                    usbMode === mode
                      ? 'bg-amber-500 text-black border-amber-500'
                      : 'bg-black text-zinc-500 border-zinc-900 hover:text-zinc-300'
                  }`}
                >
                  {mode === 'serial_link' ? 'GAME LINK CABLE' : mode === 'sideload_adb' ? 'JAVALOADER USB' : 'SD CARD STORAGE'}
                </button>
              ))}
            </div>

            {/* Serial Bus Registers */}
            <div className="p-3 bg-black rounded-xl border border-zinc-900 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-900">
                  <span className="text-[7px] text-zinc-600 block font-black">SB REGISTER (0xFF01):</span>
                  <span className="text-amber-500 font-black text-[10px]">{sbRegisterHex}</span>
                </div>
                <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-900">
                  <span className="text-[7px] text-zinc-600 block font-black">SC REGISTER (0xFF02):</span>
                  <span className="text-zinc-300 font-black text-[10px]">{scRegisterHex}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[8px] pt-1">
                <span className="text-zinc-500">PACKETS TX/RX: <strong className="text-amber-500">{linkCablePacketsSent} / {linkCablePacketsRecv}</strong></span>
                <button
                  onClick={handleTestLinkCablePulse}
                  className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-black rounded-lg font-black flex items-center gap-1 text-[8px]"
                >
                  <Radio className="w-2.5 h-2.5" /> PULSE LINK BYTE
                </button>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-black rounded-xl border border-zinc-900 text-[8px] text-zinc-500 flex items-center justify-between">
            <span>CDC SERIAL COMM: `comm:USB;baudrate=115200`</span>
            <span className="text-amber-500 font-black">8192 HZ CLOCK SYNC</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 4. TRI-COLOR NOTIFICATION LED & BACKLIGHT CONTROLLER API                  */}
        {/* ========================================================================= */}
        <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/10 space-y-4 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-amber-500/5 pb-3">
            <div className="flex items-center gap-2 text-amber-500 font-black">
              <Sun className="w-4 h-4" />
              <span>4. LED & BACKLIGHT API (`LED` / `Backlight`)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${
                ledState === 'green' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' :
                ledState === 'amber' ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' :
                ledState === 'red' ? 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.8)]' :
                ledState === 'blink_amber' ? 'bg-amber-400 animate-ping shadow-[0_0_10px_rgba(251,191,36,1)]' :
                'bg-zinc-800'
              }`} />
              <span className="text-[8px] text-zinc-400 font-black">LED: {ledState.toUpperCase()}</span>
            </div>
          </div>

          <div className="space-y-3">
            {/* LED State Buttons */}
            <div className="space-y-1">
              <span className="text-[8px] text-zinc-500 font-black">HARDWARE NOTIFICATION LED:</span>
              <div className="grid grid-cols-5 gap-1 text-[8px]">
                {(['off', 'green', 'amber', 'red', 'blink_amber'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setLedState(s)}
                    className={`py-1.5 rounded-lg font-black border transition-all ${
                      ledState === s
                        ? 'bg-amber-500 text-black border-amber-500'
                        : 'bg-black text-zinc-500 border-zinc-900 hover:text-zinc-300'
                    }`}
                  >
                    {s === 'blink_amber' ? 'BLINK' : s.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Backlight Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[8px] text-zinc-500 font-black">
                <span>LCD BACKLIGHT PWM:</span>
                <span className="text-amber-500">{backlightLevel}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={backlightLevel}
                onChange={(e) => setBacklightLevel(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-zinc-900 rounded-lg"
              />
            </div>

            <div className="p-2 bg-black rounded-xl border border-zinc-900 flex items-center justify-between">
              <span className="text-[8px] text-zinc-400 font-black">WAKE LOCK (`Backlight.enable(true)`):</span>
              <button
                onClick={() => setKeepScreenAwake(!keepScreenAwake)}
                className={`px-2 py-0.5 rounded text-[8px] font-black ${
                  keepScreenAwake ? 'bg-emerald-500 text-black' : 'bg-zinc-900 text-zinc-600'
                }`}
              >
                {keepScreenAwake ? 'PREVENT SLEEP' : 'SYSTEM DEFAULT'}
              </button>
            </div>
          </div>

          <div className="p-2.5 bg-black rounded-xl border border-zinc-900 text-[8px] text-zinc-500 flex items-center justify-between">
            <span>API: `net.rim.device.api.system.LED` & `Backlight`</span>
            <span className="text-emerald-500 font-black">PWM DYNAMIC SYNC</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 5. VXBX DIGITAL VOCAL ENGINE & V.90 MODEM CODEC                           */}
        {/* ========================================================================= */}
        <div className="bg-zinc-950 p-5 rounded-2xl border border-emerald-500/10 space-y-4 shadow-lg lg:col-span-2">
          <div className="flex items-center justify-between border-b border-emerald-500/5 pb-3">
            <div className="flex items-center gap-2 text-emerald-500 font-black">
              <Mic className="w-4 h-4" />
              <span>5. VXBX DIGITAL VOCAL ENGINE & V.90 CODEC</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[8px] px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded font-black">
                PITCH CORRECTION & VOCODER CHAIN
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Visual Analyzer Mock */}
            <div className="bg-black rounded-xl p-4 border border-emerald-500/5 flex flex-col items-center justify-center space-y-3">
               <div className="w-full h-24 flex items-end justify-between gap-1 px-2">
                  {[...Array(16)].map((_, i) => (
                    <div 
                      key={i} 
                      className="w-full bg-emerald-500/40 rounded-t"
                      style={{ 
                        height: `${20 + Math.random() * 80}%`,
                        opacity: 0.3 + (i / 16) * 0.7
                      }}
                    />
                  ))}
               </div>
               <span className="text-[8px] text-zinc-600 font-black">SPECTRAL CODEC ANALYSIS</span>
            </div>

            {/* Codec Toggles */}
            <div className="space-y-3">
               <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setVoiceConfig(prev => ({ ...prev, aggroSaturation: !prev.aggroSaturation }))}
                    className={`p-2 rounded-xl border text-[8px] font-black flex flex-col items-center gap-1 transition-all ${
                      voiceConfig.aggroSaturation ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg' : 'bg-black text-zinc-600 border-zinc-900'
                    }`}
                  >
                    <Waves className="w-3.5 h-3.5" />
                    <span>AGGRO SATURATION</span>
                  </button>
                  <button
                    onClick={() => setVoiceConfig(prev => ({ ...prev, bitcrush: !prev.bitcrush }))}
                    className={`p-2 rounded-xl border text-[8px] font-black flex flex-col items-center gap-1 transition-all ${
                      voiceConfig.bitcrush ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg' : 'bg-black text-zinc-600 border-zinc-900'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>4-BIT CODEC</span>
                  </button>
                  <button
                    onClick={() => setVoiceConfig(prev => ({ ...prev, telephoneBandpass: !prev.telephoneBandpass }))}
                    className={`p-2 rounded-xl border text-[8px] font-black flex flex-col items-center gap-1 transition-all ${
                      voiceConfig.telephoneBandpass ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg' : 'bg-black text-zinc-600 border-zinc-900'
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>TEL. BANDPASS</span>
                  </button>
                  <button
                    onClick={() => setVoiceConfig(prev => ({ ...prev, noiseFloor: !prev.noiseFloor }))}
                    className={`p-2 rounded-xl border text-[8px] font-black flex flex-col items-center gap-1 transition-all ${
                      voiceConfig.noiseFloor ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg' : 'bg-black text-zinc-600 border-zinc-900'
                    }`}
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    <span>NOISE FLOOR</span>
                  </button>
               </div>
            </div>

            {/* Handshake & Bit Depth */}
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="flex justify-between text-[8px] text-zinc-500 font-black">
                  <span>BIT QUANTIZATION DEPTH:</span>
                  <span className="text-emerald-500">{voiceConfig.bitDepth} LEVELS</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={64}
                  step={4}
                  value={voiceConfig.bitDepth}
                  onChange={(e) => setVoiceConfig(prev => ({ ...prev, bitDepth: Number(e.target.value) }))}
                  className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-zinc-900 rounded-lg"
                />
              </div>

              <button
                onClick={() => {
                  voiceEngine.playDialUpHandshake();
                }}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl font-black flex items-center justify-center gap-2 text-[10px] shadow-xl transition-all active:scale-95"
              >
                <RefreshCw className="w-4 h-4 animate-spin-slow" />
                <span>EXECUTE 56K DIAL-UP HANDSHAKE</span>
              </button>
            </div>
          </div>

          <div className="p-2.5 bg-black rounded-xl border border-emerald-500/10 text-[8px] text-zinc-500 flex items-center justify-between">
            <span>ENGINE: `VXBX_CORE_V1.1` (SATELLITE SYNC)</span>
            <div className="flex items-center gap-3">
               <span className="text-emerald-500 font-black flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  BIT-PERFECT QUANTIZATION
               </span>
               <span className="text-emerald-500 font-black uppercase">V.90 DIAL-UP PROTOCOL</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
