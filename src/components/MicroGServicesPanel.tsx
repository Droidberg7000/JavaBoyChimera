import React, { useState } from 'react';
import { ShieldCheck, Cpu, Radio, RefreshCw, CheckCircle2, Server, Smartphone, Zap } from 'lucide-react';

interface Props {
  onClose?: () => void;
}

export const MicroGServicesPanel: React.FC<Props> = ({ onClose }) => {
  const [registered, setRegistered] = useState(true);
  const [pushConnected, setPushConnected] = useState(true);
  const [locationBackend, setLocationBackend] = useState('Mozilla Location Service (UnifiedNlp)');
  const [logs, setLogs] = useState<string[]>([
    '[MicroG GSF] Initialized UnifiedNlp service bridge on CLDC 1.1 runtime.',
    '[GCM] Connected to push notification gateway (port 5228).',
    '[Auth] Signature spoofing enabled for RIM sandbox 0x52494D.'
  ]);

  const handleTestPush = () => {
    setLogs(prev => [
      `[GCM] Test push notification dispatched at ${new Date().toLocaleTimeString()} -> OK (ACK received)`,
      ...prev
    ]);
  };

  const handleTogglePush = () => {
    setPushConnected(!pushConnected);
    setLogs(prev => [
      `[GCM] Push gateway connection status changed to: ${!pushConnected ? 'CONNECTED' : 'DISCONNECTED'}`,
      ...prev
    ]);
  };

  return (
    <div className="absolute inset-0 z-50 bg-zinc-950/95 backdrop-blur-xl border border-amber-500/30 flex flex-col p-6 text-zinc-100 font-mono animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-amber-500/20 pb-4 mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/40 flex items-center justify-center text-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-amber-500 tracking-wider">microG Services Core (BBOS 7.1)</h2>
            <p className="text-[10px] text-zinc-400">Open-source Google Play Services Framework & UnifiedNlp Bridge</p>
          </div>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="px-3 py-1 bg-zinc-900 border border-zinc-700 hover:border-amber-500/50 text-xs rounded transition-colors text-zinc-300"
          >
            Close
          </button>
        )}
      </div>

      {/* Grid Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400">Google Services Framework (GSF)</span>
            <span className={`w-2.5 h-2.5 rounded-full ${registered ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500'}`} />
          </div>
          <div className="text-sm font-bold text-emerald-400">Registered & Active</div>
          <p className="text-[10px] text-zinc-500 mt-1">Device ID: 0x52494D9900</p>
        </div>

        <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400">Google Cloud Messaging (GCM)</span>
            <span className={`w-2.5 h-2.5 rounded-full ${pushConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500'}`} />
          </div>
          <div className="text-sm font-bold text-amber-400">{pushConnected ? 'Connected (TCP 5228)' : 'Disconnected'}</div>
          <p className="text-[10px] text-zinc-500 mt-1">Heartbeat: 15 minutes</p>
        </div>

        <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400">UnifiedNlp Location</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xs font-bold text-zinc-200 truncate">{locationBackend}</div>
          <p className="text-[10px] text-zinc-500 mt-1">GPS & Cell Tower Triangulation</p>
        </div>
      </div>

      {/* Control Actions */}
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={handleTestPush}
          className="flex items-center space-x-2 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 text-amber-400 text-xs rounded transition-all"
        >
          <Zap className="w-4 h-4" />
          <span>Send Test Push Notification</span>
        </button>
        <button
          onClick={handleTogglePush}
          className="flex items-center space-x-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs rounded transition-all"
        >
          <Radio className="w-4 h-4" />
          <span>{pushConnected ? 'Disconnect GCM' : 'Connect GCM'}</span>
        </button>
        <button
          onClick={() => setLogs(prev => [`[MicroG] Cache cleared and re-registered at ${new Date().toLocaleTimeString()}`, ...prev])}
          className="flex items-center space-x-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs rounded transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Clear GSF Cache & Re-register</span>
        </button>
      </div>

      {/* Real-time microG Event Logs */}
      <div className="flex-1 bg-black/90 border border-zinc-800 rounded-lg p-4 overflow-y-auto font-mono text-xs">
        <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">
          microG Services Daemon Log Stream
        </div>
        {logs.map((log, idx) => (
          <div key={idx} className="py-1 text-emerald-400/95 leading-relaxed">
            {log}
          </div>
        ))}
      </div>
    </div>
  );
};
