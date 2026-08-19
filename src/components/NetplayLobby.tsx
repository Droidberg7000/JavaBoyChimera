import React, { useState, useEffect } from 'react';
import { 
  Wifi, 
  Signal, 
  Users, 
  ShieldCheck, 
  Globe, 
  Play, 
  Lock, 
  Server, 
  Activity, 
  Plus, 
  Radio, 
  RefreshCw,
  X,
  Laptop
} from 'lucide-react';
import { 
  netplayEngineInstance, 
  LobbyRoomRecord, 
  NetplayPeerState, 
  INITIAL_MATCHMAKING_ROOMS 
} from '../emulator/netplayEngine';

interface NetplayLobbyProps {
  onClose?: () => void;
  activeRomTitle?: string;
}

export const NetplayLobby: React.FC<NetplayLobbyProps> = ({ 
  onClose,
  activeRomTitle = 'Game Boy Color Game'
}) => {
  const [rooms, setRooms] = useState<LobbyRoomRecord[]>(INITIAL_MATCHMAKING_ROOMS);
  const [netplayState, setNetplayState] = useState<NetplayPeerState>(() => netplayEngineInstance.getState());
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [showHostModal, setShowHostModal] = useState<boolean>(false);
  
  // Custom Host Inputs
  const [hostAlias, setHostAlias] = useState<string>('AGENT_DOUBLE_O_SEVEN');
  const [hostGame, setHostGame] = useState<string>(activeRomTitle);

  useEffect(() => {
    // Subscribe to global netplay engine state changes
    netplayEngineInstance.setOnStateChange((state) => {
      setNetplayState(state);
    });
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      // Simulate polling with slight ping variation
      setRooms(prev => prev.map(r => ({
        ...r,
        pingMs: Math.max(4, r.pingMs + Math.floor(Math.random() * 7) - 3)
      })));
      setIsRefreshing(false);
    }, 800);
  };

  const handleJoin = async (room: LobbyRoomRecord) => {
    await netplayEngineInstance.establishConnection(
      room.ip,
      room.port,
      room.hostAlias,
      room.gameTitle,
      room.transport,
      false
    );
  };

  const handleCreateHost = async () => {
    await netplayEngineInstance.establishConnection(
      '127.0.0.1',
      8999,
      hostAlias,
      hostGame,
      'wifi',
      true
    );
    // Add custom room locally to visual list
    const newRoom: LobbyRoomRecord = {
      id: `room-${Date.now()}`,
      hostAlias,
      gameTitle: hostGame,
      clientCount: 1,
      maxClients: 2,
      pingMs: 2,
      region: 'LOCAL / Host Matrix',
      ip: '127.0.0.1',
      port: 8999,
      transport: 'wifi',
      encrypted: true,
      status: 'open'
    };
    setRooms(prev => [newRoom, ...prev]);
    setShowHostModal(false);
  };

  const handleDisconnect = () => {
    netplayEngineInstance.disconnectNetplay();
  };

  return (
    <div id="netplay-lobby" className="bg-black text-zinc-100 p-4 rounded-3xl border-2 border-amber-500/30 max-w-md mx-auto font-mono text-[10px] space-y-4 shadow-2xl overflow-hidden leading-relaxed">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-amber-500/10 pb-2.5">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-amber-500 animate-pulse" />
          <span className="font-black tracking-wider text-amber-500 uppercase">
            Bold Link-Net Lobby
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            className={`p-1 bg-zinc-950 hover:bg-zinc-900 border border-amber-500/20 rounded-md transition-all ${isRefreshing ? 'animate-spin text-amber-500' : 'text-zinc-400'}`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          {onClose && (
            <button 
              onClick={onClose}
              className="p-1 bg-zinc-950 hover:bg-zinc-900 border border-red-500/20 rounded-md text-red-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Connection Satus Header */}
      {netplayState.connected ? (
        <div className="bg-zinc-950 p-3 rounded-xl border border-emerald-500/20 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <Signal className="w-3.5 h-3.5" />
              <span>LINK ACTIVE ({netplayState.pingMs}ms)</span>
            </div>
            <button 
              onClick={handleDisconnect}
              className="px-2 py-0.5 bg-red-950 hover:bg-red-900 text-red-400 border border-red-500/20 rounded-md text-[8px] font-bold"
            >
              UNLINK
            </button>
          </div>
          <div className="text-zinc-400 text-[8px] space-y-0.5 font-bold uppercase">
            <div>Peer: {netplayState.remoteHostAlias}</div>
            <div>Game: {netplayState.remoteGameTitle}</div>
            <div>Cipher: XTEA-128 (32 Rounds)</div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 bg-zinc-950 p-2.5 rounded-xl border border-amber-500/5">
          <span className="text-zinc-500 uppercase font-bold text-[8px]">
            Status: Offline (Link Idle)
          </span>
          <button 
            onClick={() => setShowHostModal(true)}
            className="px-2.5 py-1 bg-amber-500 text-black font-black hover:bg-amber-400 rounded-md flex items-center gap-1 text-[8px] transition-all"
          >
            <Plus className="w-3 h-3" /> HOST LOBBY
          </button>
        </div>
      )}

      {/* Host Dialog / Settings Drawer */}
      {showHostModal && (
        <div className="bg-zinc-950 p-3.5 rounded-2xl border border-amber-500/20 space-y-3">
          <div className="flex items-center justify-between text-[9px] text-amber-500 font-black">
            <span>HOST SECURE LOBBY</span>
            <button onClick={() => setShowHostModal(false)} className="text-zinc-500">
              [CANCEL]
            </button>
          </div>
          <div className="space-y-2">
            <div>
              <label className="text-zinc-500 text-[8px] block mb-0.5">AGENT ALIAS</label>
              <input 
                type="text" 
                value={hostAlias}
                onChange={(e) => setHostAlias(e.target.value)}
                className="w-full bg-black border border-amber-500/10 focus:border-amber-500/30 text-white rounded-lg p-1 px-2 text-[9px]"
              />
            </div>
            <div>
              <label className="text-zinc-500 text-[8px] block mb-0.5">CARTRIDGE ROM</label>
              <input 
                type="text" 
                value={hostGame}
                onChange={(e) => setHostGame(e.target.value)}
                className="w-full bg-black border border-amber-500/10 focus:border-amber-500/30 text-white rounded-lg p-1 px-2 text-[9px]"
              />
            </div>
            <button 
              onClick={handleCreateHost}
              className="w-full py-1.5 bg-amber-500 text-black font-black hover:bg-amber-400 rounded-lg text-center"
            >
              INITIALIZE GATEWAY
            </button>
          </div>
        </div>
      )}

      {/* Lobby Room Connections */}
      <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
        <div className="text-[8px] text-zinc-500 font-black border-b border-zinc-900 pb-1 flex justify-between uppercase">
          <span>Active Nodes</span>
          <span>Latency/Sec</span>
        </div>

        {rooms.map((room) => {
          const isSelected = netplayState.remoteHostAlias === room.hostAlias && netplayState.connected;
          return (
            <div 
              key={room.id}
              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                isSelected 
                  ? 'bg-amber-500/10 border-amber-500/30' 
                  : 'bg-zinc-950 border-zinc-900 hover:border-amber-500/10'
              }`}
            >
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-zinc-200 font-black text-[9px] truncate block">
                    {room.hostAlias}
                  </span>
                  {room.encrypted && (
                    <ShieldCheck className="w-3 h-3 text-amber-500/40" />
                  )}
                </div>
                <span className="text-zinc-500 text-[8px] block truncate font-medium">
                  {room.gameTitle}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <span className={`font-black block text-[8px] ${
                    room.pingMs < 30 ? 'text-emerald-400' : room.pingMs < 80 ? 'text-amber-500' : 'text-red-400'
                  }`}>
                    {room.pingMs}ms
                  </span>
                  <span className="text-[7px] text-zinc-600 block uppercase font-bold">
                    {room.transport}
                  </span>
                </div>
                
                <button 
                  onClick={() => handleJoin(room)}
                  disabled={netplayState.connected}
                  className={`px-3 py-1 text-[8px] font-black rounded-lg transition-all ${
                    isSelected 
                      ? 'bg-emerald-500 text-black cursor-default'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-amber-500 border border-amber-500/10 disabled:opacity-30 disabled:hover:bg-zinc-900'
                  }`}
                >
                  {isSelected ? 'JOINED' : 'JOIN'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
