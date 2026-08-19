import React, { useState, useEffect } from 'react';
import { Cable, Usb, Terminal, Smartphone, HardDrive, RefreshCw, Send, CheckCircle2, AlertCircle, Wifi, Activity, Cpu, ArrowRight, ShieldCheck } from 'lucide-react';
import { ChimeraUsbBridgeEngine, usbBridgeInstance, UsbPacketLog } from '../emulator/hardware/usbBridgeEngine';
import { GameBoyCore } from '../emulator/gbcCore';

interface UsbHardwareBridgeStudioProps {
  emulator: GameBoyCore;
}

export const UsbHardwareBridgeStudio: React.FC<UsbHardwareBridgeStudioProps> = ({ emulator }) => {
  const [bridge] = useState<ChimeraUsbBridgeEngine>(usbBridgeInstance);
  const [profile, setProfile] = useState(bridge.currentProfile);
  const [connectionType, setConnectionType] = useState(bridge.connectionType);
  const [usbStatus, setUsbStatus] = useState(bridge.usbPortStatus);
  const [packetLogs, setPacketLogs] = useState<UsbPacketLog[]>([...bridge.packetLogs]);
  const [commandInput, setCommandInput] = useState<string>('adb devices');
  const [terminalOutput, setTerminalOutput] = useState<string[]>([
    "============================================================",
    " JavaBoyChimera USB Hardware Bridge & ADB Subsystem         ",
    " Physical Target: BlackBerry Bold 9900/9930 (Micro-USB OTG) ",
    "============================================================",
    "[USB_HOST] High-Speed USB 2.0 Controller active (480 Mbps)",
    "[RIM_BDS] BlackBerry Desktop Software stack connected (PIN: 2A8F903B)",
    "[READY] Type an ADB or RIM command or click Quick Action buttons."
  ]);
  const [isPairing, setIsPairing] = useState<boolean>(false);
  const [pairStatusMsg, setPairStatusMsg] = useState<string>('');

  useEffect(() => {
    const interval = setInterval(() => {
      setPacketLogs([...bridge.packetLogs]);
      setUsbStatus(bridge.usbPortStatus);
      setConnectionType(bridge.connectionType);
    }, 200);

    return () => clearInterval(interval);
  }, [bridge]);

  const handlePairWebUsb = async () => {
    setIsPairing(true);
    setPairStatusMsg('Requesting WebUSB permission from browser...');
    const result = await bridge.requestWebUsbDevice();
    setIsPairing(false);
    setPairStatusMsg(result.message);
    setTerminalOutput(prev => [...prev, `[WEB_USB_PAIR] ${result.message}`]);
  };

  const handlePairWebSerial = async () => {
    setIsPairing(true);
    setPairStatusMsg('Requesting Web Serial COM port from browser...');
    const result = await bridge.requestWebSerialPort();
    setIsPairing(false);
    setPairStatusMsg(result.message);
    setTerminalOutput(prev => [...prev, `[WEB_SERIAL_PAIR] ${result.message}`]);
  };

  const handleSwitchProfile = (p: typeof profile) => {
    setProfile(p);
    bridge.switchProfile(p);
    setTerminalOutput(prev => [...prev, `[USB_PROFILE] Switched interface to ${p}`]);
  };

  const handleSendCommand = (cmd: string = commandInput) => {
    if (!cmd.trim()) return;
    const response = bridge.sendCommand(cmd.trim());
    setTerminalOutput(prev => [
      ...prev,
      `> ${cmd.trim()}`,
      response
    ]);
    setCommandInput('');
  };

  const device = bridge.activeDevice;

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-6 text-zinc-200">
      
      {/* Header Banner */}
      <div className="bg-zinc-950 border border-amber-500/20 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-2 text-amber-500 font-black text-xs uppercase tracking-widest mb-1.5">
            <Cable className="w-4 h-4" />
            <span>MICRO-USB / USB-C OTG & ADB HARDWARE BRIDGE</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight">
            USB DEVICE & ADB DEBUG CONTROLLER
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl leading-relaxed">
            Real WebUSB (navigator.usb) and Web Serial hardware tethering for BlackBerry Bold 9900/9930. Provides direct RIM Desktop Software syncing, ADB fastboot debugging, and MicroSD mass storage file transfers.
          </p>
        </div>

        {/* Status Indicator */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <button
            onClick={handlePairWebUsb}
            disabled={isPairing}
            className="px-4 py-3 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-xl flex items-center gap-2 transition-all active:scale-95 shadow-lg"
          >
            <Usb className="w-4 h-4" />
            PAIR PHYSICAL USB DEVICE
          </button>
          <button
            onClick={handlePairWebSerial}
            disabled={isPairing}
            className="px-4 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-xs rounded-xl flex items-center gap-2 transition-all active:scale-95"
          >
            <Terminal className="w-4 h-4 text-amber-500" />
            PAIR SERIAL PORT
          </button>
        </div>
      </div>

      {pairStatusMsg && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{pairStatusMsg}</span>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Device Information & Profile Selector */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Active USB Device Card */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-500" />
                Attached USB Hardware Device
              </span>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                {connectionType} : {usbStatus}
              </span>
            </div>

            {device && (
              <div className="p-4 bg-zinc-900/80 border border-zinc-800 rounded-xl space-y-3 font-mono text-xs">
                <div>
                  <span className="text-[10px] text-zinc-500 uppercase block font-sans font-bold">Product</span>
                  <span className="text-white font-bold">{device.productName}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-zinc-500">VID:</span> <span className="text-amber-400">0x{device.vendorId.toString(16).padStart(4, '0').toUpperCase()}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">PID:</span> <span className="text-amber-400">0x{device.productId.toString(16).padStart(4, '0').toUpperCase()}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Speed:</span> <span className="text-zinc-300">480 Mbps (HS)</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Class:</span> <span className="text-zinc-300">0x{device.deviceClass?.toString(16).toUpperCase() || 'EF'}</span>
                  </div>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px]">Serial / Hardware ID:</span>
                  <div className="text-zinc-300 text-[11px] truncate">{device.serialNumber}</div>
                </div>
              </div>
            )}

            {/* Profile Selector */}
            <div className="space-y-2 pt-2">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                USB Operating Profile / Interface
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'RIM_BDS_SYNC', label: 'RIM Desktop Sync', desc: 'VID 0x0FCA / BDS Stack' },
                  { id: 'ADB_DEBUG_BRIDGE', label: 'ADB Debug Bridge', desc: 'Android / BBOS Shell' },
                  { id: 'USB_MASS_STORAGE', label: 'Mass Storage', desc: 'MicroSD Drive FAT32' },
                  { id: 'RAW_SERIAL_COMM', label: 'Serial CDC-ACM', desc: '115200 Baud 8N1' },
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => handleSwitchProfile(item.id as any)}
                    className={`p-3 rounded-xl border text-left transition-all ${profile === item.id ? 'bg-amber-500/10 border-amber-500/60 text-white shadow-lg' : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:bg-zinc-800'}`}
                  >
                    <div className={`text-xs font-bold ${profile === item.id ? 'text-amber-400' : 'text-zinc-300'}`}>
                      {item.label}
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">
                      {item.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Traffic Telemetry */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-center">
                <span className="text-[10px] text-zinc-500 uppercase block font-bold">Total Transferred IN</span>
                <span className="text-sm font-mono font-bold text-emerald-400">
                  {(bridge.totalBytesReceived / 1024).toFixed(1)} KB
                </span>
              </div>
              <div className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-center">
                <span className="text-[10px] text-zinc-500 uppercase block font-bold">Total Transferred OUT</span>
                <span className="text-sm font-mono font-bold text-blue-400">
                  {(bridge.totalBytesSent / 1024).toFixed(1)} KB
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Commands */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block">
              Quick ADB & BlackBerry Commands
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                'adb devices',
                'adb shell getprop',
                'adb push JavaBoyChimera.cod /sdcard/app/',
                'rim_bds --verify-pin',
                'rim_bds --sideload-alx',
                'dmesg | grep usb'
              ].map(cmd => (
                <button
                  key={cmd}
                  onClick={() => handleSendCommand(cmd)}
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 rounded-lg text-[11px] font-mono text-zinc-300 transition-all active:scale-95"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: USB Terminal & Packet Stream */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* USB & ADB Interactive Terminal */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-amber-500" />
                USB Hardware Terminal
              </span>
              <button
                onClick={() => setTerminalOutput([])}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 uppercase font-bold"
              >
                Clear
              </button>
            </div>

            {/* Output Box */}
            <div className="h-64 bg-black/90 rounded-xl p-4 font-mono text-[11px] text-zinc-300 overflow-y-auto space-y-1 border border-zinc-800 shadow-inner">
              {terminalOutput.map((line, idx) => (
                <div 
                  key={idx} 
                  className={line.startsWith('>') ? 'text-amber-400 font-bold' : line.startsWith('[') ? 'text-blue-400' : 'text-zinc-300'}
                >
                  {line}
                </div>
              ))}
            </div>

            {/* Command Input Bar */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-amber-500 font-bold text-xs">&gt;</span>
                <input
                  type="text"
                  value={commandInput}
                  onChange={e => setCommandInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSendCommand()}
                  placeholder="Enter adb or rim command..."
                  className="w-full pl-8 pr-4 py-2.5 bg-black border border-zinc-800 rounded-xl text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                onClick={() => handleSendCommand()}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-xl flex items-center gap-1.5 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                SEND
              </button>
            </div>
          </div>

          {/* USB Live Packet Stream */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                Live USB Packet Traffic Stream (Endpoints IN/OUT/CTRL)
              </span>
              <span className="text-[10px] font-mono text-zinc-500">Last {packetLogs.length} Packets</span>
            </div>

            <div className="max-h-48 overflow-y-auto divide-y divide-zinc-900 font-mono text-[10px]">
              {packetLogs.slice(0, 10).map(pkt => (
                <div key={pkt.id} className="py-2 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${pkt.direction === 'IN' ? 'bg-emerald-500/20 text-emerald-400' : pkt.direction === 'OUT' ? 'bg-blue-500/20 text-blue-400' : pkt.direction === 'CONTROL' ? 'bg-amber-500/20 text-amber-400' : 'bg-purple-500/20 text-purple-400'}`}>
                      {pkt.direction} EP{pkt.endpoint}
                    </span>
                    <span className="text-zinc-300 truncate max-w-xs">{pkt.summary}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-zinc-500">
                    <span className="hidden sm:inline text-zinc-600">{pkt.hexPreview}</span>
                    <span>{pkt.timestamp}</span>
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
