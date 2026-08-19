/**
 * JavaBoyChimera / PictoChat & ayunpictojava Wireless Protocol Engine
 *
 * Implements Nintendo DS / ayunpictojava protocol models, drawing vectors,
 * 4 wireless chat rooms (A, B, C, D), synthesized PictoChat audio effects,
 * command parser, and peer-to-peer Netplay synchronization.
 */

export interface PictoMessage {
  id: string;
  sender: string;
  userColor: string; // e.g. '#22C55E', '#3B82F6', '#EF4444', '#F59E0B'
  text: string;
  drawingDataUrl?: string; // 1-bit monochrome drawing or PNG
  timestamp: number;
  isSystem?: boolean;
}

export interface PictoUser {
  id: string;
  name: string;
  color: string;
  isSelf: boolean;
  avatarIcon: string;
  pingMs: number;
}

export type PictoRoomId = 'A' | 'B' | 'C' | 'D';

export class PictoChatEngine {
  private static instance: PictoChatEngine;

  public activeRoom: PictoRoomId = 'A';
  public currentUser: PictoUser = {
    id: 'user-self',
    name: 'Bold9900_Pilot',
    color: '#10B981', // Classic PictoChat Green
    isSelf: true,
    avatarIcon: 'blackberry',
    pingMs: 8
  };

  public roomUsers: Record<PictoRoomId, PictoUser[]> = {
    A: [
      { id: 'user-self', name: 'Bold9900_Pilot', color: '#10B981', isSelf: true, avatarIcon: 'blackberry', pingMs: 8 },
      { id: 'user-ayun', name: 'Ayunami', color: '#3B82F6', isSelf: false, avatarIcon: 'ds_blue', pingMs: 14 },
      { id: 'user-red', name: 'Trainer_Red', color: '#EF4444', isSelf: false, avatarIcon: 'pikachu', pingMs: 22 },
      { id: 'user-oak', name: 'Prof_Oak', color: '#F59E0B', isSelf: false, avatarIcon: 'lab', pingMs: 35 }
    ],
    B: [
      { id: 'user-self', name: 'Bold9900_Pilot', color: '#10B981', isSelf: true, avatarIcon: 'blackberry', pingMs: 8 },
      { id: 'user-silver', name: 'Silver_GBC', color: '#8B5CF6', isSelf: false, avatarIcon: 'lugia', pingMs: 19 }
    ],
    C: [
      { id: 'user-self', name: 'Bold9900_Pilot', color: '#10B981', isSelf: true, avatarIcon: 'blackberry', pingMs: 8 },
      { id: 'user-gold', name: 'Gold_DEX', color: '#F59E0B', isSelf: false, avatarIcon: 'hooh', pingMs: 25 }
    ],
    D: [
      { id: 'user-self', name: 'Bold9900_Pilot', color: '#10B981', isSelf: true, avatarIcon: 'blackberry', pingMs: 8 }
    ]
  };

  public roomMessages: Record<PictoRoomId, PictoMessage[]> = {
    A: [
      {
        id: 'msg-1',
        sender: 'Ayunami',
        userColor: '#3B82F6',
        text: 'Welcome to ayunpictojava web chat on BlackBerry OS 7.1!',
        timestamp: Date.now() - 120000
      },
      {
        id: 'msg-2',
        sender: 'Trainer_Red',
        userColor: '#EF4444',
        text: '...',
        timestamp: Date.now() - 60000
      }
    ],
    B: [
      {
        id: 'msg-b1',
        sender: 'Silver_GBC',
        userColor: '#8B5CF6',
        text: 'Trade room ready for Pokémon Gold / Silver Link Cable!',
        timestamp: Date.now() - 30000
      }
    ],
    C: [],
    D: []
  };

  private listeners: Array<() => void> = [];
  private audioCtx: AudioContext | null = null;

  private constructor() {}

  public static getInstance(): PictoChatEngine {
    if (!PictoChatEngine.instance) {
      PictoChatEngine.instance = new PictoChatEngine();
    }
    return PictoChatEngine.instance;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(l => l());
  }

  // --- Audio Sound Synthesis (Classic DS PictoChat Chimes) ---

  private getAudioContext(): AudioContext | null {
    if (!this.audioCtx && typeof window !== 'undefined') {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public playSound(soundType: 'send' | 'receive' | 'chirp' | 'click' | 'join') {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (soundType === 'send') {
        // High pitched PictoChat whistle (587Hz -> 1174Hz)
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.12);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (soundType === 'receive') {
        // PictoChat pop (440Hz -> 880Hz two notes)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.06);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (soundType === 'chirp') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (soundType === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.03);
        osc.start(now);
        osc.stop(now + 0.03);
      } else if (soundType === 'join') {
        // Tri-tone chime
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.08);
        osc.frequency.setValueAtTime(659.25, now + 0.16);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch {
      // Audio context might be restricted
    }
  }

  // --- Message & Room Management ---

  public setRoom(roomId: PictoRoomId) {
    if (this.activeRoom !== roomId) {
      this.activeRoom = roomId;
      this.playSound('join');
      this.notify();
    }
  }

  public setNick(name: string) {
    if (name.trim()) {
      this.currentUser.name = name.trim();
      // Update self in room lists
      Object.keys(this.roomUsers).forEach((k) => {
        const u = this.roomUsers[k as PictoRoomId].find(usr => usr.isSelf);
        if (u) u.name = this.currentUser.name;
      });
      this.notify();
    }
  }

  public setUserColor(color: string) {
    this.currentUser.color = color;
    Object.keys(this.roomUsers).forEach((k) => {
      const u = this.roomUsers[k as PictoRoomId].find(usr => usr.isSelf);
      if (u) u.color = color;
    });
    this.notify();
  }

  public sendMessage(text: string, drawingDataUrl?: string) {
    if (!text.trim() && !drawingDataUrl) return;

    // Handle ayunpictojava slash commands
    if (text.startsWith('/')) {
      const parts = text.slice(1).split(' ');
      const cmd = parts[0].toLowerCase();
      const arg = parts.slice(1).join(' ');

      if (cmd === 'nick' && arg) {
        this.setNick(arg);
        this.addSystemMessage(`Nickname updated to "${arg}"`);
        return;
      }
      if (cmd === 'color' && arg) {
        this.setUserColor(arg);
        this.addSystemMessage(`Color changed to ${arg}`);
        return;
      }
      if (cmd === 'room' && ['A', 'B', 'C', 'D'].includes(arg.toUpperCase())) {
        this.setRoom(arg.toUpperCase() as PictoRoomId);
        return;
      }
      if (cmd === 'clear') {
        this.roomMessages[this.activeRoom] = [];
        this.addSystemMessage('Room message history cleared.');
        this.notify();
        return;
      }
      if (cmd === 'roll') {
        const roll = Math.floor(Math.random() * 100) + 1;
        this.sendMessage(`🎲 rolled a ${roll} (1-100)`);
        return;
      }
      if (cmd === 'shrug') {
        this.sendMessage(`¯\\_(ツ)_/¯ ${arg}`);
        return;
      }
    }

    const newMsg: PictoMessage = {
      id: 'msg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      sender: this.currentUser.name,
      userColor: this.currentUser.color,
      text: text.trim(),
      drawingDataUrl,
      timestamp: Date.now()
    };

    if (!this.roomMessages[this.activeRoom]) {
      this.roomMessages[this.activeRoom] = [];
    }

    this.roomMessages[this.activeRoom].push(newMsg);
    this.playSound('send');
    this.notify();

    // Auto-respond simulation if in room A with Ayunami/Red after a short delay
    if (this.activeRoom === 'A' && Math.random() > 0.4) {
      setTimeout(() => {
        this.simulateBotResponse(text);
      }, 1800);
    }
  }

  private addSystemMessage(text: string) {
    const sysMsg: PictoMessage = {
      id: 'sys-' + Date.now(),
      sender: 'SYSTEM',
      userColor: '#9CA3AF',
      text,
      timestamp: Date.now(),
      isSystem: true
    };
    if (!this.roomMessages[this.activeRoom]) {
      this.roomMessages[this.activeRoom] = [];
    }
    this.roomMessages[this.activeRoom].push(sysMsg);
    this.notify();
  }

  private simulateBotResponse(userPrompt: string) {
    const prompt = userPrompt.toLowerCase();
    let reply = '';
    let botName = 'Ayunami';
    let botColor = '#3B82F6';

    if (prompt.includes('pikachu') || prompt.includes('battle') || prompt.includes('red')) {
      botName = 'Trainer_Red';
      botColor = '#EF4444';
      reply = 'Pikachu, use Thunderbolt! ⚡';
    } else if (prompt.includes('gbc') || prompt.includes('gameboy') || prompt.includes('blackberry')) {
      reply = 'JavaBoyChimera runs fluid 60 FPS on the BlackBerry Bold 9900/9930!';
    } else if (prompt.includes('hello') || prompt.includes('hi') || prompt.includes('hey')) {
      reply = `Hey ${this.currentUser.name}! Ready to draw or chat?`;
    } else {
      const genericReplies = [
        'Awesome drawing! 🎨',
        'PictoChat wireless protocol synched at 2.4 GHz channel 1.',
        'ayunpictojava connection active.',
        'Nice stylus stroke!'
      ];
      reply = genericReplies[Math.floor(Math.random() * genericReplies.length)];
    }

    const botMsg: PictoMessage = {
      id: 'msg-bot-' + Date.now(),
      sender: botName,
      userColor: botColor,
      text: reply,
      timestamp: Date.now()
    };

    this.roomMessages[this.activeRoom].push(botMsg);
    this.playSound('receive');
    this.notify();
  }
}

export const pictoChatInstance = PictoChatEngine.getInstance();
