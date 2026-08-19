import React, { useState, useEffect } from 'react';
import { 
  Wifi, 
  Signal, 
  Radio, 
  RefreshCw, 
  Zap, 
  Users, 
  ShieldCheck, 
  Globe, 
  ArrowLeft, 
  Play, 
  Plus, 
  Lock, 
  Server, 
  Activity, 
  Terminal, 
  Cpu, 
  Sliders,
  CheckCircle2,
  XCircle,
  Unplug,
  Key,
  MessageSquare,
  Send,
  Sparkles
} from 'lucide-react';
import { 
  BlackberryNetworkSelector, 
  ChimeraNetplayEngine, 
  LobbyRoomRecord, 
  NetplayPeerState, 
  NetworkTransportType, 
  INITIAL_MATCHMAKING_ROOMS,
  netplayEngineInstance,
  PAD_A,
  PAD_B
} from '../emulator/netplayEngine';
import { ChimeraCryptoEngine } from '../emulator/cryptoEngine';

interface Props {
  onClose?: () => void;
  onJoinRoom?: (room: LobbyRoomRecord) => void;
  activeRomTitle?: string;
}

export const MatchmakingScreen: React.FC<Props> = ({ 
  onClose, 
  onJoinRoom,
  activeRomTitle = 'Game Boy Color Game' 
}) => {
  // Navigation inside 007 Matrix
  const [matrixView, setMatrixView] = useState<'lobby' | 'crypto' | 'chat'>('lobby');

  // 007 Matrix Lobby State
  const [rooms, setRooms] = useState<LobbyRoomRecord[]>(INITIAL_MATCHMAKING_ROOMS);
  const [networkStatusText, setNetworkStatusText] = useState<string>('STATUS: XTEA 128-BIT CIPHER ARMED');
  const [networkStatusColor, setNetworkStatusColor] = useState<string>('#F5A623'); // GoldenEye Yellow
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [lastScanLatency, setLastScanLatency] = useState<number>(14);

  // Netplay Engine Peer Live State
  const [netplayState, setNetplayState] = useState<NetplayPeerState>(() => netplayEngineInstance.getState());

  // Direct Connect Modal & Host Modal State
  const [showDirectConnect, setShowDirectConnect] = useState<boolean>(false);
  const [showCreateHost, setShowCreateHost] = useState<boolean>(false);
  const [selectedTransport, setSelectedTransport] = useState<NetworkTransportType>('wifi');
  
  // Custom Connect Inputs
  const [customIp, setCustomIp] = useState<string>('match.javaboychimera.net');
  const [customPort, setCustomPort] = useState<string>('8999');
  const [customHostAlias, setCustomHostAlias] = useState<string>('AGENT_DOUBLE_O_SEVEN');
  const [customGameTitle, setCustomGameTitle] = useState<string>(activeRomTitle);

  // Quick Chat custom input
  const [customChatMessage, setCustomChatMessage] = useState<string>('');

  // Synchronize with Netplay Engine State
  useEffect(() => {
    netplayEngineInstance.setOnStateChange((state) => {
      setNetplayState(state);
    });

    // Trigger initial scan
    triggerAsynchronousLobbyDiscovery();
  }, []);

  /**
   * Phase 32: Asynchronous Lobby Discovery & Latency Stopwatch
   */
  const triggerAsynchronousLobbyDiscovery = () => {
    setIsScanning(true);
    setNetworkStatusText('STATUS: POLLING SERVER MATRICES...');
    setNetworkStatusColor('#F5A623'); // GoldenEye Yellow

    const startTime = performance.now();

    setTimeout(() => {
      const pingDuration = Math.round(performance.now() - startTime);
      setLastScanLatency(pingDuration);

      // Simulate slight dynamic latency updates on live servers
      setRooms((prev) => 
        prev.map((r) => ({
          ...r,
          pingMs: Math.max(8, r.pingMs + (Math.floor(Math.random() * 7) - 3))
        }))
      );

      setIsScanning(false);
      setNetworkStatusText('STATUS: TRANSMISSION SYNC COMPLETED');
      setNetworkStatusColor('#39E710'); // Crisp Green
    }, 600);
  };

  /**
   * Initiate Netplay Connection Sequence with Target Room
   */
  const initiateLinkConnectionSequence = async (room: LobbyRoomRecord) => {
    setNetworkStatusText(`STATUS: HANDSHAKING WITH ${room.hostAlias}...`);
    setNetworkStatusColor('#F5A623');

    await netplayEngineInstance.establishConnection(
      room.ip,
      room.port,
      room.hostAlias,
      room.gameTitle,
      room.transport,
      false
    );

    setNetworkStatusText(`STATUS: 007 LINK ESTABLISHED WITH ${room.hostAlias}`);
    setNetworkStatusColor('#39E710');

    if (onJoinRoom) {
      onJoinRoom(room);
    }
  };

  /**
   * Host a New Netplay Room
   */
  const handleHostRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const newRoom: LobbyRoomRecord = {
      id: `room-${Date.now()}`,
      hostAlias: customHostAlias || 'HOST_AGENT',
      gameTitle: customGameTitle || activeRomTitle,
      clientCount: 1,
      maxClients: 2,
      pingMs: 12,
      region: selectedTransport === 'wifi' ? 'WLAN 802.11 b/g/n' : selectedTransport === 'cellular' ? 'Carrier APN / 3G' : 'BES Corporate Gateway',
      ip: customIp,
      port: parseInt(customPort) || 8999,
      transport: selectedTransport,
      encrypted: true,
      status: 'open'
    };

    setRooms((prev) => [newRoom, ...prev]);
    setShowCreateHost(false);

    await netplayEngineInstance.establishConnection(
      newRoom.ip,
      newRoom.port,
      newRoom.hostAlias,
      newRoom.gameTitle,
      newRoom.transport,
      true
    );

    setNetworkStatusText(`STATUS: HOSTING LOBBY [${newRoom.hostAlias}]`);
    setNetworkStatusColor('#39E710');
  };

  /**
   * Direct Socket Connect via BlackberryNetworkSelector URL
   */
  const handleDirectConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowDirectConnect(false);

    setNetworkStatusText(`STATUS: CONNECTING TO ${customIp}:${customPort}...`);
    setNetworkStatusColor('#F5A623');

    const portNum = parseInt(customPort) || 8999;
    await netplayEngineInstance.establishConnection(
      customIp,
      portNum,
      'DIRECT_PEER_HOST',
      activeRomTitle,
      selectedTransport,
      false
    );

    setNetworkStatusText(`STATUS: DIRECT LINK ACTIVE (${customIp})`);
    setNetworkStatusColor('#39E710');
  };

  const handleDisconnect = () => {
    netplayEngineInstance.disconnectNetplay();
    setNetworkStatusText('STATUS: LINK TERMINATED (OFFLINE)');
    setNetworkStatusColor('#D32F2F'); // Crimson Agent Red
  };

  const handleSendCustomChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customChatMessage.trim()) return;
    netplayEngineInstance.sendQuickChatMessage(customChatMessage.trim());
    setCustomChatMessage('');
  };

  // Helper to format 8-bit Joypad Input Bitmask
  const formatInputBitmask = (mask: number) => {
    const keys: string[] = [];
    if (mask & 0x01) keys.push('R');
    if (mask & 0x02) keys.push('L');
    if (mask & 0x04) keys.push('U');
    if (mask & 0x08) keys.push('D');
    if (mask & 0x10) keys.push('A');
    if (mask & 0x20) keys.push('B');
    if (mask & 0x40) keys.push('SEL');
    if (mask & 0x80) keys.push('STA');
    return keys.length > 0 ? keys.join('+') : 'IDLE';
  };

  return (
    <div className="w-full h-full bg-black text-zinc-400 font-mono p-6 rounded-2xl border border-amber-500/10 flex flex-col justify-between overflow-y-auto select-none shadow-2xl space-y-6 uppercase tracking-widest">
      
      {/* --- 007 GANGSTER STEALTH STYLING HEADER --- */}
      <div className="space-y-4 border-b border-amber-500/5 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {onClose && (
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-black hover:bg-zinc-900 text-zinc-500 hover:text-amber-500 border border-zinc-800 transition-all"
                title="Return to Device Viewport"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-500">
              <Terminal className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <h3 className="font-black text-[11px] tracking-widest flex items-center gap-2 text-white">
                CHIMERA NETPLAY MATRIX
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-black text-amber-500 border border-amber-500/10">
                  XTEA-128
                </span>
              </h3>
              <p className="text-[10px] text-zinc-600 mt-1 lowercase tracking-wider">
                Asynchronous peer-to-peer joypad synchronization with hardware cipher obfuscation.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowCreateHost(true)}
              className="px-3 py-1.5 bg-black hover:bg-zinc-900 text-amber-500 border border-amber-500/20 rounded-xl text-[10px] font-black flex items-center gap-2 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>HOST</span>
            </button>
            
            <button
              onClick={() => setShowDirectConnect(true)}
              className="px-3 py-1.5 bg-black hover:bg-zinc-900 text-zinc-400 border border-zinc-800 rounded-xl text-[10px] font-black flex items-center gap-2 transition-all"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>DIRECT</span>
            </button>

            <button
              onClick={triggerAsynchronousLobbyDiscovery}
              disabled={isScanning}
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-black border border-amber-500 rounded-xl text-[10px] font-black flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{isScanning ? 'SCANNING...' : 'SCAN'}</span>
            </button>
          </div>
        </div>

        {/* View Switcher Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex bg-black p-1 rounded-xl border border-amber-500/5">
            <button
              onClick={() => setMatrixView('lobby')}
              className={`px-4 py-1.5 rounded-lg text-[9px] font-black flex items-center gap-2 transition-all ${
                matrixView === 'lobby' 
                  ? 'bg-amber-500 text-black' 
                  : 'text-zinc-600 hover:text-zinc-400'
              }`}
            >
              <Server className="w-3 h-3" />
              <span>LOBBY MATRIX ({rooms.length})</span>
            </button>

            <button
              onClick={() => setMatrixView('crypto')}
              className={`px-4 py-1.5 rounded-lg text-[9px] font-black flex items-center gap-2 transition-all ${
                matrixView === 'crypto' 
                  ? 'bg-amber-500 text-black' 
                  : 'text-zinc-600 hover:text-zinc-400'
              }`}
            >
              <Key className="w-3 h-3" />
              <span>CIPHER TELEMETRY</span>
            </button>

            <button
              onClick={() => setMatrixView('chat')}
              className={`px-4 py-1.5 rounded-lg text-[9px] font-black flex items-center gap-2 transition-all ${
                matrixView === 'chat' 
                  ? 'bg-amber-500 text-black' 
                  : 'text-zinc-600 hover:text-zinc-400'
              }`}
            >
              <MessageSquare className="w-3 h-3" />
              <span>QWERTY CHAT</span>
            </button>
          </div>

          <div className="flex items-center space-x-4 text-[9px] text-zinc-600 font-black">
            <span>TRANSPORT: <span className="text-amber-500">{selectedTransport.toUpperCase()}</span></span>
            <span>LATENCY: <span className="text-amber-500">{lastScanLatency}MS</span></span>
          </div>
        </div>

        {/* Dynamic State Tracker Banner */}
        <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-black border border-amber-500/10 font-black text-[9px]">
          <div className="flex items-center space-x-3">
            <span 
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: networkStatusColor }}
            />
            <span 
              className="tracking-widest"
              style={{ color: networkStatusColor }}
            >
              {networkStatusText}
            </span>
          </div>

          <div className="text-zinc-700 flex items-center gap-2">
            <ShieldCheck className="w-3 h-3" />
            <span>XTEA-128 VERIFIED</span>
          </div>
        </div>
      </div>

      {/* --- LIVE ACTIVE NETPLAY PEER STATUS TELEMETRY (When Connected) --- */}
      {netplayState.connected && (
        <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/20 space-y-4 font-black text-[9px] shadow-2xl animate-fadeIn">
          <div className="flex items-center justify-between border-b border-amber-500/5 pb-2">
            <div className="flex items-center space-x-3 text-amber-500">
              <Activity className="w-4 h-4 animate-pulse" />
              <span>ACTIVE TRANSMISSION</span>
              <span className="text-[8px] px-1.5 py-0.5 bg-black text-amber-500 border border-amber-500/10 rounded">
                60HZ TICK
              </span>
            </div>

            <button
              onClick={handleDisconnect}
              className="px-3 py-1 bg-black hover:bg-zinc-900 text-red-500 border border-red-500/20 rounded-lg text-[8px] font-black flex items-center gap-2 transition-all"
            >
              <Unplug className="w-3 h-3" /> TERMINATE LINK
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-black p-3 rounded-xl border border-amber-500/5">
              <span className="text-zinc-600 text-[8px] block mb-1">REMOTE PEER</span>
              <span className="text-white font-black truncate block">{netplayState.remoteHostAlias}</span>
            </div>

            <div className="bg-black p-3 rounded-xl border border-amber-500/5">
              <span className="text-zinc-600 text-[8px] block mb-1">LATENCY & JITTER</span>
              <span className="text-amber-500 font-black flex items-center justify-between">
                <span>{netplayState.pingMs} MS</span>
                <span className="text-zinc-500 text-[7px]">±{netplayState.pingJitterMs}ms</span>
              </span>
            </div>

            <div className="bg-black p-3 rounded-xl border border-amber-500/5">
              <span className="text-zinc-600 text-[8px] block mb-1">NETCODE MODE</span>
              <span className="text-green-500 font-black truncate block flex items-center justify-between">
                <span>GGPO-ROLLBACK</span>
                <span className="text-[7px] text-zinc-500">+{netplayState.rollbackFramesSaved}F</span>
              </span>
            </div>

            <div className="bg-black p-3 rounded-xl border border-amber-500/5">
              <span className="text-zinc-600 text-[8px] block mb-1">DESYNC RATIO</span>
              <span className="text-emerald-500 font-black truncate block">
                {netplayState.desyncRatio.toFixed(2)}% (PERFECT)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-VIEW 1: LOBBY ROOMS MATRIX --- */}
      {matrixView === 'lobby' && (
        <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[300px] pr-2 scrollbar-thin scrollbar-thumb-amber-500/10">
          <div className="text-[9px] font-black text-zinc-600 flex items-center justify-between px-1">
            <span>AVAILABLE MATRICES ({rooms.length})</span>
            <span>ENGAGE LINK CABLE</span>
          </div>

          {rooms.length === 0 ? (
            <div className="text-center py-12 text-zinc-700 font-black text-[10px] border border-dashed border-zinc-900 rounded-2xl italic">
              SECURE NETWORKS CLEAR (0 ROOMS DISCOVERED)
            </div>
          ) : (
            rooms.map((room) => {
              const isPingCrisp = room.pingMs < 100;
              const isFull = room.status === 'full';

              return (
                <div
                  key={room.id}
                  onClick={() => !isFull && initiateLinkConnectionSequence(room)}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isFull 
                      ? 'bg-zinc-950/50 border-zinc-900 opacity-50 cursor-not-allowed'
                      : 'bg-zinc-950 hover:bg-black border-amber-500/5 hover:border-amber-500/40 cursor-pointer shadow-xl group'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className={`p-2.5 rounded-xl border transition-colors ${
                      isPingCrisp 
                        ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' 
                        : 'bg-zinc-900 border-zinc-800 text-zinc-600'
                    }`}>
                      <Server className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className="font-black text-white text-[10px]">
                          {room.hostAlias}
                        </span>
                        <span className="text-[8px] px-1.5 py-0.5 bg-black border border-amber-500/10 text-zinc-500 rounded font-black">
                          {room.region.toUpperCase()}
                        </span>
                        {room.encrypted && (
                          <span className="text-[8px] text-amber-500 flex items-center gap-1 font-black">
                            <Lock className="w-2.5 h-2.5" /> SECURE
                          </span>
                        )}
                      </div>

                      <div className="text-[9px] text-amber-500/60 flex items-center gap-3 font-black">
                        <span className="tracking-tighter">[{room.gameTitle.toUpperCase()}]</span>
                        <span className="text-zinc-700 text-[8px] lowercase font-black">
                          {BlackberryNetworkSelector.getSocketConnectionPath(room.ip, room.port, room.transport)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-amber-500/5">
                    <div className="text-right">
                      <div className="text-[10px] font-black" style={{ color: isPingCrisp ? '#F5A623' : '#525252' }}>
                        {room.pingMs}MS
                      </div>
                      <div className="text-[8px] text-zinc-700 flex items-center gap-1.5 font-black">
                        <Users className="w-3 h-3" />
                        <span>{room.clientCount}/{room.maxClients} AGENTS</span>
                      </div>
                    </div>

                    <button
                      disabled={isFull}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isFull) initiateLinkConnectionSequence(room);
                      }}
                      className={`px-4 py-2 rounded-xl text-[9px] font-black flex items-center gap-2 border transition-all ${
                        isFull
                          ? 'bg-zinc-900 text-zinc-700 border-zinc-800'
                          : 'bg-amber-500 text-black border-amber-500 group-hover:shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                      }`}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{isFull ? 'LOCKED' : 'ENGAGE'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* --- SUB-VIEW 2: CIPHER TELEMETRY MATRIX --- */}
      {matrixView === 'crypto' && (
        <div className="space-y-4 flex-1 overflow-y-auto max-h-[300px] pr-2 scrollbar-thin scrollbar-thumb-amber-500/10">
          <div className="bg-zinc-950 p-5 rounded-2xl border border-amber-500/10 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-500/5 pb-3">
              <span className="font-black text-amber-500 flex items-center gap-2 text-[10px]">
                <Key className="w-4 h-4" />
                <span>128-BIT CIPHER MATRIX</span>
              </span>
              <span className="text-[8px] px-2 py-1 rounded bg-black text-amber-500 border border-amber-500/10 font-black">
                DELTA: 0X9E3779B9
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-black p-3 rounded-xl border border-amber-500/5">
                <span className="text-zinc-700 text-[8px] block mb-1 font-black">KEY[0]</span>
                <code className="text-amber-500/80 font-black text-[9px]">0X00070007</code>
              </div>
              <div className="bg-black p-3 rounded-xl border border-amber-500/5">
                <span className="text-zinc-700 text-[8px] block mb-1 font-black">KEY[1]</span>
                <code className="text-amber-500/80 font-black text-[9px]">0XDEADC0DE</code>
              </div>
              <div className="bg-black p-3 rounded-xl border border-amber-500/5">
                <span className="text-zinc-700 text-[8px] block mb-1 font-black">KEY[2]</span>
                <code className="text-amber-500/80 font-black text-[9px]">0X47414E47</code>
              </div>
              <div className="bg-black p-3 rounded-xl border border-amber-500/5">
                <span className="text-zinc-700 text-[8px] block mb-1 font-black">KEY[3]</span>
                <code className="text-amber-500/80 font-black text-[9px]">0X53544552</code>
              </div>
            </div>
          </div>

          {/* Real-time Hex Payload Visualizer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/10 space-y-2">
              <div className="flex items-center justify-between text-[9px] text-amber-500 font-black border-b border-amber-500/5 pb-2">
                <span>OUTBOUND PAYLOAD</span>
                <span>TX #{netplayState.packetsSent}</span>
              </div>
              <div className="p-3 bg-black rounded-xl border border-amber-500/5 text-amber-500 font-mono text-[10px] tracking-widest break-all normal-case">
                {netplayState.encryptedOutboundHex}
              </div>
              <div className="text-[8px] text-zinc-700 flex justify-between font-black mt-1">
                <span>MASK: 0X{netplayState.localInputMask.toString(16).toUpperCase()}</span>
                <span>FRAME: #{netplayState.frameCounter}</span>
              </div>
            </div>

            <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/10 space-y-2">
              <div className="flex items-center justify-between text-[9px] text-zinc-400 font-black border-b border-amber-500/5 pb-2">
                <span>INBOUND PAYLOAD</span>
                <span>RX #{netplayState.packetsReceived}</span>
              </div>
              <div className="p-3 bg-black rounded-xl border border-amber-500/5 text-zinc-400 font-mono text-[10px] tracking-widest break-all normal-case">
                {netplayState.encryptedInboundHex}
              </div>
              <div className="text-[8px] text-zinc-700 flex justify-between font-black mt-1">
                <span>MASK: 0X{netplayState.remoteInputMask.toString(16).toUpperCase()}</span>
                <span>ALGO: XTEA_32</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-zinc-950 rounded-2xl border border-amber-500/5 text-[9px] text-zinc-600 flex items-center gap-3 font-black leading-relaxed">
            <ShieldCheck className="w-5 h-5 text-amber-500/30 shrink-0" />
            <span className="lowercase tracking-wider">
              Bitwise range guard verified: unsigned integer conversion prevents sign-extension corruption across 60hz loops.
            </span>
          </div>
        </div>
      )}

      {/* --- SUB-VIEW 3: QWERTY CHAT --- */}
      {matrixView === 'chat' && (
        <div className="space-y-4 flex-1 overflow-y-auto max-h-[300px] pr-2 font-black text-[10px] flex flex-col justify-between">
          
          {/* Top Row Macro Buttons Panel */}
          <div className="bg-zinc-950 p-4 rounded-2xl border border-amber-500/10 space-y-3 shadow-2xl">
            <span className="text-[9px] text-zinc-600 block font-black">
              QWERTY MACRO PRESETS:
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => netplayEngineInstance.handleQwertyMacroKey('q')}
                className="p-2 rounded-xl bg-black hover:bg-zinc-900 border border-amber-500/10 text-amber-500/80 hover:text-amber-500 flex items-center justify-between font-black transition-all active:scale-95"
              >
                <span>[Q] GG!</span>
                <span className="text-[8px] opacity-40">MACRO</span>
              </button>

              <button
                onClick={() => netplayEngineInstance.handleQwertyMacroKey('e')}
                className="p-2 rounded-xl bg-black hover:bg-zinc-900 border border-amber-500/10 text-amber-500/80 hover:text-amber-500 flex items-center justify-between font-black transition-all active:scale-95"
              >
                <span>[E] BRB</span>
                <span className="text-[8px] opacity-40">MACRO</span>
              </button>

              <button
                onClick={() => netplayEngineInstance.handleQwertyMacroKey('r')}
                className="p-2 rounded-xl bg-black hover:bg-zinc-900 border border-amber-500/10 text-amber-500/80 hover:text-amber-500 flex items-center justify-between font-black transition-all active:scale-95"
              >
                <span>[R] LAG</span>
                <span className="text-[8px] opacity-40">MACRO</span>
              </button>

              <button
                onClick={() => netplayEngineInstance.handleQwertyMacroKey('p')}
                className="p-2 rounded-xl bg-amber-500 text-black border border-amber-500 hover:bg-amber-400 flex items-center justify-between font-black shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all active:scale-95"
              >
                <span>[P] COMBO</span>
                <span className="text-[8px] font-black">A+B</span>
              </button>
            </div>
          </div>

          {/* Live Chat Message Stream */}
          <div className="flex-1 bg-black border border-amber-500/5 rounded-2xl p-4 max-h-32 overflow-y-auto space-y-2 scrollbar-thin scrollbar-thumb-amber-500/10">
            {netplayState.recentMessages.length === 0 ? (
              <div className="text-center py-6 text-zinc-800 italic text-[9px] font-black uppercase tracking-widest">
                RADIO SILENCE.
              </div>
            ) : (
              netplayState.recentMessages.map((msg) => (
                <div key={msg.id} className="flex items-center justify-between py-1 px-2 rounded hover:bg-zinc-950 transition-colors">
                  <div className="flex items-center space-x-3">
                    <span className={`font-black tracking-tighter ${msg.isLocal ? 'text-amber-500' : 'text-zinc-500'}`}>
                      {msg.sender.toUpperCase()}:
                    </span>
                    <span className="text-zinc-300 lowercase tracking-wider font-sans">{msg.message}</span>
                  </div>
                  <span className="text-[8px] text-zinc-800 font-black">{msg.timestamp}</span>
                </div>
              ))
            )}
          </div>

          {/* Custom Message Broadcast Input */}
          <form onSubmit={handleSendCustomChat} className="flex items-center gap-3 pt-2">
            <input
              type="text"
              value={customChatMessage}
              onChange={(e) => setCustomChatMessage(e.target.value)}
              placeholder="TYPE RADIO TRANSMISSION..."
              className="flex-1 bg-zinc-950 border border-amber-500/10 rounded-xl px-4 py-2.5 text-[10px] text-amber-500/80 placeholder-zinc-800 focus:outline-none focus:border-amber-500/40 transition-all normal-case tracking-normal"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-xl text-[10px] flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>SEND</span>
            </button>
          </form>
        </div>
      )}

      {/* --- BOTTOM QUICK TRANSPORT SELECTOR & SIGNATURE DESCRIPTOR --- */}
      <div className="bg-black p-4 rounded-2xl border border-amber-500/10 flex flex-col sm:flex-row items-center justify-between text-[9px] font-black text-zinc-700 gap-4">
        <div className="flex items-center space-x-3">
          <ShieldCheck className="w-4 h-4 text-amber-500/30" />
          <span>RIM SIGNED: <b className="text-zinc-500 uppercase tracking-widest">CLIENT-RBB / CLIENT-RRT</b></span>
        </div>

        <div className="flex items-center space-x-3">
          <span className="uppercase tracking-widest">ROUTING:</span>
          <div className="flex bg-zinc-950 p-1 rounded-xl border border-amber-500/5">
            <button
              onClick={() => setSelectedTransport('wifi')}
              className={`px-3 py-1 rounded-lg text-[8px] font-black transition-all ${
                selectedTransport === 'wifi' ? 'bg-amber-500 text-black' : 'text-zinc-600 hover:text-zinc-400'
              }`}
            >
              WIFI
            </button>
            <button
              onClick={() => setSelectedTransport('cellular')}
              className={`px-3 py-1 rounded-lg text-[8px] font-black transition-all ${
                selectedTransport === 'cellular' ? 'bg-amber-500 text-black' : 'text-zinc-600 hover:text-zinc-400'
              }`}
            >
              3G/4G
            </button>
            <button
              onClick={() => setSelectedTransport('bes')}
              className={`px-3 py-1 rounded-lg text-[8px] font-black transition-all ${
                selectedTransport === 'bes' ? 'bg-amber-500 text-black' : 'text-zinc-600 hover:text-zinc-400'
              }`}
            >
              BES
            </button>
          </div>
        </div>
      </div>

      {/* --- MODAL: HOST A NEW ROOM --- */}
      {showCreateHost && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-fadeIn">
          <form 
            onSubmit={handleHostRoom}
            className="bg-black border-2 border-amber-500 rounded-3xl p-8 max-w-md w-full font-mono text-[10px] space-y-6 shadow-[0_0_50px_rgba(245,158,11,0.2)] text-zinc-400 uppercase tracking-widest"
          >
            <div className="flex items-center justify-between border-b border-amber-500/10 pb-4">
              <div className="flex items-center space-x-3 text-amber-500 font-black">
                <Plus className="w-5 h-5" />
                <span>HOST MULTIPLAYER LOBBY</span>
              </div>
              <button 
                type="button" 
                onClick={() => setShowCreateHost(false)}
                className="text-zinc-700 hover:text-white transition-colors"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[9px] text-zinc-600 block mb-2 font-black">AGENT ALIAS:</label>
                <input
                  type="text"
                  value={customHostAlias}
                  onChange={(e) => setCustomHostAlias(e.target.value)}
                  className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-amber-500 font-black focus:outline-none focus:border-amber-500 transition-all"
                  required
                />
              </div>

              <div>
                <label className="text-[9px] text-zinc-600 block mb-2 font-black">GAME TITLE:</label>
                <input
                  type="text"
                  value={customGameTitle}
                  onChange={(e) => setCustomGameTitle(e.target.value)}
                  className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-white font-black focus:outline-none focus:border-amber-500 transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[9px] text-zinc-600 block mb-2 font-black">BROKER IP:</label>
                  <input
                    type="text"
                    value={customIp}
                    onChange={(e) => setCustomIp(e.target.value)}
                    className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-zinc-300 font-black focus:outline-none focus:border-amber-500 transition-all"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-zinc-600 block mb-2 font-black">PORT:</label>
                  <input
                    type="number"
                    value={customPort}
                    onChange={(e) => setCustomPort(e.target.value)}
                    className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-zinc-300 font-black focus:outline-none focus:border-amber-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] text-zinc-600 block mb-2 font-black">TRANSPORT ROUTE:</label>
                <select
                  value={selectedTransport}
                  onChange={(e) => setSelectedTransport(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-amber-500 font-black focus:outline-none focus:border-amber-500 transition-all appearance-none cursor-pointer"
                >
                  <option value="wifi">WI-FI (WLAN)</option>
                  <option value="cellular">CARRIER TCP (3G/4G)</option>
                  <option value="bes">BES GATEWAY</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-amber-500/10">
              <button
                type="button"
                onClick={() => setShowCreateHost(false)}
                className="px-5 py-2.5 bg-black hover:bg-zinc-950 text-zinc-600 font-black rounded-xl text-[10px] transition-all"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-xl text-[10px] shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all"
              >
                START HOSTING
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- MODAL: DIRECT IP SOCKET CONNECT --- */}
      {showDirectConnect && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-fadeIn">
          <form 
            onSubmit={handleDirectConnect}
            className="bg-black border-2 border-amber-500 rounded-3xl p-8 max-w-md w-full font-mono text-[10px] space-y-6 shadow-[0_0_50px_rgba(245,158,11,0.2)] text-zinc-400 uppercase tracking-widest"
          >
            <div className="flex items-center justify-between border-b border-amber-500/10 pb-4">
              <div className="flex items-center space-x-3 text-amber-500 font-black">
                <Globe className="w-5 h-5" />
                <span>DIRECT TCP CONNECT</span>
              </div>
              <button 
                type="button" 
                onClick={() => setShowDirectConnect(false)}
                className="text-zinc-700 hover:text-white transition-colors"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="text-[9px] text-zinc-600 block mb-2 font-black">TARGET PEER IP:</label>
                  <input
                    type="text"
                    value={customIp}
                    onChange={(e) => setCustomIp(e.target.value)}
                    className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-amber-500 font-black focus:outline-none focus:border-amber-500 transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="text-[9px] text-zinc-600 block mb-2 font-black">PORT:</label>
                  <input
                    type="number"
                    value={customPort}
                    onChange={(e) => setCustomPort(e.target.value)}
                    className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-zinc-300 font-black focus:outline-none focus:border-amber-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] text-zinc-600 block mb-2 font-black">TRANSPORT ROUTE:</label>
                <select
                  value={selectedTransport}
                  onChange={(e) => setSelectedTransport(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-amber-500/20 rounded-xl px-4 py-3 text-[11px] text-amber-500 font-black focus:outline-none focus:border-amber-500 transition-all appearance-none cursor-pointer"
                >
                  <option value="wifi">WI-FI (WLAN)</option>
                  <option value="cellular">CARRIER TCP (3G/4G)</option>
                  <option value="bes">BES GATEWAY</option>
                </select>
              </div>

              <div className="text-[9px] text-zinc-700 bg-zinc-950 p-4 rounded-xl border border-amber-500/10 leading-relaxed font-black">
                CONNECTION PATH:<br />
                <code className="text-amber-500 break-all lowercase tracking-tighter mt-1 block">
                  {BlackberryNetworkSelector.getSocketConnectionPath(customIp, parseInt(customPort) || 8999, selectedTransport)}
                </code>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-amber-500/10">
              <button
                type="button"
                onClick={() => setShowDirectConnect(false)}
                className="px-5 py-2.5 bg-black hover:bg-zinc-950 text-zinc-600 font-black rounded-xl text-[10px] transition-all"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-xl text-[10px] shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all"
              >
                CONNECT SOCKET
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};

