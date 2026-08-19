import React from 'react';
import { NetplayPeerState } from '../emulator/netplayEngine';
import { Activity, Unplug, ShieldCheck, Wifi, Signal, Radio, Cpu, User, Users } from 'lucide-react';

interface Props {
  state: NetplayPeerState;
  onDisconnect?: () => void;
  isHost?: boolean;
}

export const NetplaySessionOverlay: React.FC<Props> = ({ state, onDisconnect, isHost }) => {
  if (!state.connected) return null;

  return (
    <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/20 space-y-3 font-mono uppercase tracking-widest shadow-2xl animate-fadeIn relative overflow-hidden group">
      {/* Glossy Edge Glow */}
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />
      
      <div className="flex items-center justify-between border-b border-amber-500/10 pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-500">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
          </div>
          <span className="text-[10px] font-black text-white">NETPLAY SESSION DIAGNOSTICS</span>
        </div>
        
        <div className="flex items-center gap-2">
          <span className={`text-[8px] px-2 py-0.5 rounded font-black border ${
            isHost ? 'bg-amber-500 text-black border-amber-500' : 'bg-black text-amber-500 border-amber-500/20'
          }`}>
            {isHost ? 'HOST_NODE' : 'CLIENT_NODE'}
          </span>
          {onDisconnect && (
            <button
              onClick={onDisconnect}
              className="p-1.5 bg-black hover:bg-zinc-900 text-zinc-600 hover:text-red-500 border border-zinc-800 rounded-lg transition-all"
              title="Terminate Connection"
            >
              <Unplug className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-black p-3 rounded-xl border border-amber-500/5 space-y-1">
          <div className="flex items-center justify-between text-[8px] text-zinc-700 font-black">
            <span>PEER_IDENTIFIER</span>
            <User className="w-2.5 h-2.5 opacity-30" />
          </div>
          <div className="text-[10px] font-black text-zinc-300 truncate tracking-tighter">
            {state.remoteHostAlias || 'NODE_ID_PENDING'}
          </div>
        </div>

        <div className="bg-black p-3 rounded-xl border border-amber-500/5 space-y-1">
          <div className="flex items-center justify-between text-[8px] text-zinc-700 font-black">
            <span>RTT_LATENCY</span>
            <Activity className="w-2.5 h-2.5 opacity-30" />
          </div>
          <div className={`text-[10px] font-black tracking-tighter ${
            state.pingMs < 50 ? 'text-green-500' : state.pingMs < 120 ? 'text-amber-500' : 'text-red-500'
          }`}>
            {state.pingMs} MS
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[8px] font-black text-zinc-700 px-1 pt-1">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3 h-3 text-amber-500/40" />
          <span>XTEA-128 ENCRYPTION ACTIVE</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Cpu className="w-3 h-3 text-zinc-800" />
          <span>SAMPLING: <b className="text-zinc-500">60HZ</b></span>
        </div>
      </div>

      {/* Subtle background noise/mesh */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.02] bg-[radial-gradient(#F5A623_1px,transparent_1px)] bg-[size:4px_4px]" />
    </div>
  );
};
