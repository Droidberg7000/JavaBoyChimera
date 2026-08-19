import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  PenTool, 
  Eraser, 
  RotateCcw, 
  Send, 
  Volume2, 
  VolumeX, 
  Users, 
  Sparkles, 
  Radio, 
  HelpCircle, 
  Download, 
  Palette, 
  Grid, 
  ChevronRight, 
  Maximize2,
  Share2
} from 'lucide-react';
import { pictoChatInstance, PictoMessage, PictoRoomId, PictoUser } from '../emulator/pictochat/pictochatEngine';
import { GameBoyCore } from '../emulator/gbcCore';

interface Props {
  emulator: GameBoyCore;
}

export const PictoChatStudio: React.FC<Props> = ({ emulator }) => {
  const [activeRoom, setActiveRoom] = useState<PictoRoomId>(pictoChatInstance.activeRoom);
  const [messages, setMessages] = useState<PictoMessage[]>(pictoChatInstance.roomMessages[pictoChatInstance.activeRoom] || []);
  const [users, setUsers] = useState<PictoUser[]>(pictoChatInstance.roomUsers[pictoChatInstance.activeRoom] || []);
  const [currentUser, setCurrentUser] = useState<PictoUser>({ ...pictoChatInstance.currentUser });

  const [inputText, setInputText] = useState<string>('');
  const [penSize, setPenSize] = useState<number>(2);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to engine state
  useEffect(() => {
    const unsub = pictoChatInstance.subscribe(() => {
      setActiveRoom(pictoChatInstance.activeRoom);
      setMessages([...(pictoChatInstance.roomMessages[pictoChatInstance.activeRoom] || [])]);
      setUsers([...(pictoChatInstance.roomUsers[pictoChatInstance.activeRoom] || [])]);
      setCurrentUser({ ...pictoChatInstance.currentUser });
    });
    return () => unsub();
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Init canvas background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, []);

  const handleRoomChange = (roomId: PictoRoomId) => {
    pictoChatInstance.setRoom(roomId);
  };

  // Drawing Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    isDrawingRef.current = true;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    lastPointRef.current = { x, y };

    // Draw initial dot
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = isEraser ? '#FFFFFF' : '#000000';
      ctx.beginPath();
      ctx.arc(x, y, penSize, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const currentX = (clientX - rect.left) * scaleX;
    const currentY = (clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = isEraser ? '#FFFFFF' : '#000000';
      ctx.lineWidth = penSize * 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(currentX, currentY);
      ctx.stroke();
    }

    lastPointRef.current = { x: currentX, y: currentY };
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    pictoChatInstance.playSound('click');
  };

  const handleSend = () => {
    const canvas = canvasRef.current;
    let drawingUrl: string | undefined = undefined;

    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Check if canvas has any non-white pixels
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let hasDrawing = false;
        for (let i = 0; i < imgData.data.length; i += 4) {
          if (imgData.data[i] < 200 || imgData.data[i + 1] < 200 || imgData.data[i + 2] < 200) {
            hasDrawing = true;
            break;
          }
        }
        if (hasDrawing) {
          drawingUrl = canvas.toDataURL('image/png');
        }
      }
    }

    if (!inputText.trim() && !drawingUrl) return;

    pictoChatInstance.sendMessage(inputText, drawingUrl);
    setInputText('');
    clearCanvas();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const exportCanvasAsPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `pictochat_drawing_${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-5 text-zinc-200">
      
      {/* Header Banner */}
      <div className="bg-zinc-950 border border-emerald-500/20 rounded-2xl p-5 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-emerald-400 font-black text-xs uppercase tracking-widest mb-1">
            <Radio className="w-4 h-4" />
            <span>NINTENDO DS & AYUNPICTOJAVA COMPATIBLE WIRELESS CHATROOM</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-2">
            <span>PICTOCHAT 2.4 GHz WIRELESS DRAWING SUITE</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              AYUNPICTOJAVA v1.4
            </span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-3xl leading-relaxed">
            Authentic retro wireless chatroom with 4 rooms (A, B, C, D), 1-bit monochrome stylus sketching, synthesized DS audio chimes, command parser, and multi-user chat sync.
          </p>
        </div>

        {/* User Identity Pill & Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center space-x-2 bg-black px-3 py-1.5 rounded-xl border border-zinc-800">
            <span 
              className="w-3 h-3 rounded-full shadow-[0_0_8px_currentColor]"
              style={{ backgroundColor: currentUser.color, color: currentUser.color }}
            />
            <span className="text-xs font-mono font-bold text-white">{currentUser.name}</span>
          </div>

          <button
            onClick={() => setShowHelp(!showHelp)}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold"
            title="Help / Commands"
          >
            <HelpCircle className="w-4 h-4 text-emerald-400" />
          </button>
        </div>
      </div>

      {/* Help / Slash Commands Overlay */}
      {showHelp && (
        <div className="bg-zinc-950 border border-emerald-500/30 rounded-2xl p-4 text-xs font-mono space-y-2 animate-fadeIn shadow-2xl">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <span className="text-emerald-400 font-bold uppercase tracking-wider">
              ayunpictojava Slash Command Reference
            </span>
            <button onClick={() => setShowHelp(false)} className="text-zinc-500 hover:text-zinc-300">
              [CLOSE]
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-zinc-400 text-[11px]">
            <div><b className="text-white">/nick &lt;name&gt;</b> - Change chat nickname</div>
            <div><b className="text-white">/color &lt;#hex&gt;</b> - Set user accent color</div>
            <div><b className="text-white">/room &lt;A|B|C|D&gt;</b> - Switch active wireless room</div>
            <div><b className="text-white">/clear</b> - Clear current room history</div>
            <div><b className="text-white">/roll</b> - Roll a 1-100 dice</div>
            <div><b className="text-white">/shrug &lt;msg&gt;</b> - Append ¯\_(ツ)_/¯</div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ROOM SELECTION TABS (ROOM A, B, C, D)                                     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-4 gap-3">
        {(['A', 'B', 'C', 'D'] as const).map((rId) => {
          const userCount = (pictoChatInstance.roomUsers[rId] || []).length;
          const isActive = activeRoom === rId;

          return (
            <button
              key={rId}
              onClick={() => handleRoomChange(rId)}
              className={`p-3 rounded-2xl border transition-all text-left flex items-center justify-between ${
                isActive
                  ? 'bg-emerald-950/40 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                  : 'bg-zinc-950 border-zinc-800/80 hover:border-zinc-700'
              }`}
            >
              <div>
                <div className="flex items-center space-x-2">
                  <span className={`text-base font-black ${isActive ? 'text-emerald-400' : 'text-zinc-400'}`}>
                    ROOM {rId}
                  </span>
                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </div>
                <span className="text-[10px] font-mono text-zinc-500">2.4 GHz CH {rId.charCodeAt(0) - 64}</span>
              </div>

              <div className="flex items-center space-x-1.5 bg-black/60 px-2.5 py-1 rounded-full border border-zinc-800 text-[10px] font-mono text-zinc-400">
                <Users className="w-3 h-3 text-emerald-400" />
                <span>{userCount}/16</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* RETRO SPLIT SCREEN (TOP SCREEN: CHAT FEED, BOTTOM SCREEN: STYLUS CANVAS)   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* TOP SCREEN: MESSAGE HISTORY FEED (7 COLS) */}
        <div className="lg:col-span-7 bg-zinc-950 border border-zinc-800 rounded-3xl p-4 flex flex-col h-[520px] shadow-2xl">
          
          {/* Top Screen Status Bar */}
          <div className="flex items-center justify-between px-2 pb-3 border-b border-zinc-800 text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
            <div className="flex items-center space-x-2">
              <span className="text-emerald-400 font-bold">PICTOCHAT // ROOM {activeRoom}</span>
              <span>•</span>
              <span>WIRELESS CHAT FEED</span>
            </div>
            <div className="flex items-center space-x-3">
              <span>{messages.length} MSGS</span>
              <button 
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="hover:text-zinc-300"
                title="Toggle Audio"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-600" />}
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div 
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto p-3 space-y-3 font-mono text-xs"
            style={{ scrollBehavior: 'smooth' }}
          >
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 text-center space-y-2">
                <MessageSquare className="w-8 h-8 opacity-40 text-emerald-500" />
                <p className="text-xs font-mono uppercase tracking-wider">No messages in Room {activeRoom} yet.</p>
                <p className="text-[10px] text-zinc-700">Draw a sketch or type below to send!</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.sender === currentUser.name;

                if (msg.isSystem) {
                  return (
                    <div key={msg.id} className="text-center text-[10px] text-zinc-500 py-1 border-y border-zinc-900/60 font-mono">
                      * {msg.text} *
                    </div>
                  );
                }

                return (
                  <div 
                    key={msg.id}
                    className={`flex flex-col space-y-1 ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    {/* Header: Sender & Time */}
                    <div className="flex items-center space-x-2 px-1 text-[10px]">
                      <span 
                        className="font-black tracking-wide uppercase px-1.5 py-0.2 rounded border"
                        style={{ 
                          color: msg.userColor, 
                          borderColor: `${msg.userColor}40`,
                          backgroundColor: `${msg.userColor}10` 
                        }}
                      >
                        {msg.sender}
                      </span>
                      <span className="text-zinc-600 text-[9px]">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>

                    {/* Speech Bubble with Retro Border */}
                    <div 
                      className={`p-3 rounded-2xl max-w-md border space-y-2 shadow-lg ${
                        isMe 
                          ? 'bg-zinc-900/90 border-emerald-500/40 text-white' 
                          : 'bg-zinc-900 border-zinc-800 text-zinc-200'
                      }`}
                    >
                      {/* Embedded Sketch Drawing */}
                      {msg.drawingDataUrl && (
                        <div className="bg-white rounded-xl p-1.5 border border-zinc-400/20 shadow-inner flex justify-center">
                          <img 
                            src={msg.drawingDataUrl} 
                            alt="PictoChat Drawing" 
                            className="max-h-36 object-contain rounded"
                            style={{ imageRendering: 'pixelated' }}
                          />
                        </div>
                      )}

                      {/* Text Message */}
                      {msg.text && (
                        <p className="text-xs break-words leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Active Users in Room Footer */}
          <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>ROOM {activeRoom} PARTICIPANTS ({users.length}):</span>
            </span>
            <div className="flex items-center space-x-2 overflow-x-auto max-w-xs">
              {users.map(u => (
                <span key={u.id} className="font-bold text-zinc-400" style={{ color: u.color }}>
                  {u.name}
                </span>
              ))}
            </div>
          </div>

        </div>

        {/* BOTTOM SCREEN: STYLUS DRAWING CANVAS & INPUT (5 COLS) */}
        <div className="lg:col-span-5 bg-zinc-950 border border-zinc-800 rounded-3xl p-4 flex flex-col space-y-4 shadow-2xl">
          
          {/* Stylus Toolbar */}
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <div className="flex items-center space-x-1.5">
              {/* Pen Sizes */}
              <button
                onClick={() => { setPenSize(1); setIsEraser(false); }}
                className={`p-1.5 rounded-lg border text-xs font-bold ${penSize === 1 && !isEraser ? 'bg-emerald-500 text-black border-emerald-400' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
                title="Fine Pen (1px)"
              >
                1px
              </button>
              <button
                onClick={() => { setPenSize(2); setIsEraser(false); }}
                className={`p-1.5 rounded-lg border text-xs font-bold ${penSize === 2 && !isEraser ? 'bg-emerald-500 text-black border-emerald-400' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
                title="Medium Pen (2px)"
              >
                2px
              </button>
              <button
                onClick={() => { setPenSize(4); setIsEraser(false); }}
                className={`p-1.5 rounded-lg border text-xs font-bold ${penSize === 4 && !isEraser ? 'bg-emerald-500 text-black border-emerald-400' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
                title="Bold Pen (4px)"
              >
                4px
              </button>

              {/* Eraser */}
              <button
                onClick={() => setIsEraser(true)}
                className={`p-1.5 rounded-lg border text-xs font-bold ${isEraser ? 'bg-amber-500 text-black border-amber-400' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
                title="Eraser"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>

              {/* Grid Toggle */}
              <button
                onClick={() => setShowGrid(!showGrid)}
                className={`p-1.5 rounded-lg border text-xs font-bold ${showGrid ? 'bg-zinc-800 text-emerald-400 border-zinc-700' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
                title="Toggle Drawing Grid"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Clear & Export Buttons */}
            <div className="flex items-center space-x-1.5">
              <button
                onClick={clearCanvas}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 text-xs flex items-center gap-1"
                title="Clear Canvas"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="text-[10px]">CLEAR</span>
              </button>

              <button
                onClick={exportCanvasAsPng}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 text-xs flex items-center gap-1"
                title="Download Drawing PNG"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Stylus Touch / Mouse Drawing Canvas */}
          <div className="relative w-full bg-white rounded-2xl overflow-hidden border-2 border-zinc-700 shadow-inner flex items-center justify-center">
            {/* PictoChat Subtle Background Grid */}
            {showGrid && (
              <div 
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage: 'linear-gradient(to right, #000000 1px, transparent 1px), linear-gradient(to bottom, #000000 1px, transparent 1px)',
                  backgroundSize: '16px 16px'
                }}
              />
            )}

            <canvas
              ref={canvasRef}
              width={256}
              height={144}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              onTouchCancel={stopDrawing}
              className="w-full h-44 cursor-crosshair block touch-none"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Emoji / Symbol Quick Bar */}
          <div className="flex items-center justify-between text-xs bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800">
            <span className="text-[10px] font-mono text-zinc-500">QUICK:</span>
            {['⚡', '🎲', '🎮', '💾', '🔊', '☕', '📱', '★', '♥'].map(sym => (
              <button
                key={sym}
                onClick={() => setInputText(prev => prev + sym)}
                className="hover:scale-125 transition-transform text-zinc-300"
              >
                {sym}
              </button>
            ))}
          </div>

          {/* Text Input & Send Button */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type message or /command (e.g. /roll)..."
                className="flex-1 px-3 py-2.5 bg-black rounded-xl border border-zinc-800 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={handleSend}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-black font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <Send className="w-3.5 h-3.5 fill-black" />
                <span>SEND</span>
              </button>
            </div>
            <span className="text-[9px] font-mono text-zinc-600 block px-1">
              Supports both Stylus sketch + QWERTY text simultaneous transmission.
            </span>
          </div>

        </div>

      </div>

    </div>
  );
};
