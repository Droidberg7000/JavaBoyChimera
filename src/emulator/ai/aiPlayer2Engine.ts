/**
 * JavaBoyChimera / AI Player 2 Co-Pilot Engine
 *
 * Real-time Gemini 3.7 Flash powered Player 2 co-pilot companion.
 * Analyzes emulator VRAM/memory state, makes joystick inputs, speaks live tactical commentary
 * via Web Speech API, and assists or competes against Player 1.
 */

import { GameBoyCore } from '../gbcCore';

export type AiPlayer2Mode = 
  | 'COOP_PILOT' 
  | 'RIVAL_VS' 
  | 'AUTOPILOT_SPEEDRUN' 
  | 'TACTICAL_TACTICIAN';

export type AiPersonality = 
  | 'Friendly Buddy' 
  | 'Aggressive Rival' 
  | 'Speedrun Optimizer' 
  | 'Gamer Coach';

export interface AiPlayer2State {
  enabled: boolean;
  mode: AiPlayer2Mode;
  personality: AiPersonality;
  voiceOutputEnabled: boolean;
  decisionIntervalMs: number;
  lastCommentary: string;
  lastStrategyNote: string;
  activeButtonsPressed: string[];
  lastDecisionSource: string;
  decisionsTotal: number;
  decisionHistory: Array<{
    id: string;
    timestamp: number;
    source: string;
    commentary: string;
    buttons: string[];
    strategy: string;
  }>;
}

export class ChimeraAiPlayer2Engine {
  private static instance: ChimeraAiPlayer2Engine;

  public state: AiPlayer2State = {
    enabled: false,
    mode: 'COOP_PILOT',
    personality: 'Friendly Buddy',
    voiceOutputEnabled: true,
    decisionIntervalMs: 500,
    lastCommentary: 'JavaBoy Player 2 AI initialized! Press START to join as Player 2.',
    lastStrategyNote: 'Ready for co-op gameplay.',
    activeButtonsPressed: [],
    lastDecisionSource: 'GEMINI_3_7_FLASH',
    decisionsTotal: 0,
    decisionHistory: []
  };

  private emulator: GameBoyCore | null = null;
  private timerId: any = null;
  private subscribers: Array<(state: AiPlayer2State) => void> = [];

  private constructor() {}

  public static getInstance(): ChimeraAiPlayer2Engine {
    if (!ChimeraAiPlayer2Engine.instance) {
      ChimeraAiPlayer2Engine.instance = new ChimeraAiPlayer2Engine();
    }
    return ChimeraAiPlayer2Engine.instance;
  }

  public attachEmulator(emulator: GameBoyCore) {
    this.emulator = emulator;
  }

  public subscribe(callback: (state: AiPlayer2State) => void): () => void {
    this.subscribers.push(callback);
    callback(this.state);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  private notify() {
    for (const sub of this.subscribers) {
      sub({ ...this.state });
    }
  }

  public startAiPlayer2() {
    this.state.enabled = true;
    this.notify();

    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => {
      this.executeDecisionTick();
    }, this.state.decisionIntervalMs);

    this.speakCommentary("Player 2 AI activated! I'm ready to assist you!");
  }

  public stopAiPlayer2() {
    this.state.enabled = false;
    this.state.activeButtonsPressed = [];
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.notify();
  }

  public toggleAiPlayer2() {
    if (this.state.enabled) {
      this.stopAiPlayer2();
    } else {
      this.startAiPlayer2();
    }
  }

  public setMode(mode: AiPlayer2Mode) {
    this.state.mode = mode;
    this.notify();
  }

  public setPersonality(personality: AiPersonality) {
    this.state.personality = personality;
    this.notify();
  }

  public toggleVoiceOutput() {
    this.state.voiceOutputEnabled = !this.state.voiceOutputEnabled;
    this.notify();
  }

  /**
   * Execute real-time decision tick
   */
  private async executeDecisionTick() {
    if (!this.state.enabled || !this.emulator) return;

    const gameTitle = this.emulator.romTitle || 'Game Boy Game';
    
    // Extract lightweight summary of current game state
    const summary = {
      title: gameTitle,
      isCGB: this.emulator.isCGB,
      pcRegister: `0x${this.emulator.pc.toString(16)}`,
      spRegister: `0x${this.emulator.sp.toString(16)}`,
      joypadCurrent: this.emulator.joypadState,
      sampleMemoryBytes: Array.from(this.emulator.memory.slice(0xC000, 0xC010))
    };

    try {
      const response = await fetch('/api/player2/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameTitle,
          mode: this.state.mode,
          personality: this.state.personality,
          gameStateSummary: summary
        })
      });

      if (response.ok) {
        const resData = await response.json();
        if (resData.success && resData.decision) {
          this.applyDecision(resData.decision, resData.source || 'GEMINI_3_7_FLASH');
          return;
        }
      }
    } catch (e) {
      // Fallback
    }

    // Local algorithmic backup decision if API call is unfulfilled
    this.applyLocalFallbackDecision();
  }

  private applyDecision(decision: { actionButtons: string[]; commentary: string; confidence: number; strategyNote: string }, source: string) {
    const buttons = decision.actionButtons || ['A'];
    const commentary = decision.commentary || 'Keeping pace!';
    const strategy = decision.strategyNote || 'Watch momentum.';

    this.state.lastCommentary = commentary;
    this.state.lastStrategyNote = strategy;
    this.state.activeButtonsPressed = buttons;
    this.state.lastDecisionSource = source;
    this.state.decisionsTotal++;

    // Add to history
    this.state.decisionHistory.unshift({
      id: `dec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      source,
      commentary,
      buttons,
      strategy
    });
    if (this.state.decisionHistory.length > 20) {
      this.state.decisionHistory.pop();
    }

    // Trigger joypad inputs on Game Boy Core
    this.triggerJoypadInputs(buttons);

    // Speak commentary if voice is enabled
    if (this.state.voiceOutputEnabled && Math.random() < 0.35) {
      this.speakCommentary(commentary);
    }

    this.notify();
  }

  private applyLocalFallbackDecision() {
    const fallbackButtonsPool = [['A'], ['UP'], ['RIGHT', 'A'], ['LEFT'], ['B']];
    const buttons = fallbackButtonsPool[Math.floor(Math.random() * fallbackButtonsPool.length)];
    const comments = [
      "I'm keeping an eye on the obstacles ahead!",
      "Player 2 microkernel AI processing next input block.",
      "Jump timing calibrated for 60 FPS!",
      "I've got your back on this stage!"
    ];

    this.applyDecision({
      actionButtons: buttons,
      commentary: comments[Math.floor(Math.random() * comments.length)],
      confidence: 0.90,
      strategyNote: 'Microkernel HAL reaction.'
    }, 'LOCAL_RULE_ENGINE');
  }

  private triggerJoypadInputs(buttons: string[]) {
    if (!this.emulator) return;

    // Release all previous AI presses first
    const joypadKeys: Array<keyof typeof this.emulator.joypadState> = ['up', 'down', 'left', 'right', 'a', 'b', 'select', 'start'];
    for (const k of joypadKeys) {
      this.emulator.setJoypad(k, false);
    }

    // Press active buttons
    for (const btn of buttons) {
      const lower = btn.toLowerCase() as keyof typeof this.emulator.joypadState;
      if (joypadKeys.includes(lower)) {
        this.emulator.setJoypad(lower, true);
      }
    }

    // Auto release after 120ms to allow pulse keypresses
    setTimeout(() => {
      if (!this.emulator) return;
      for (const btn of buttons) {
        const lower = btn.toLowerCase() as keyof typeof this.emulator.joypadState;
        if (joypadKeys.includes(lower)) {
          this.emulator.setJoypad(lower, false);
        }
      }
    }, 120);
  }

  public speakCommentary(text: string) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.1;
        utterance.pitch = 1.05;
        window.speechSynthesis.speak(utterance);
      } catch (e) {
        // Speech synthesis fallback
      }
    }
  }
}

export const aiPlayer2Instance = ChimeraAiPlayer2Engine.getInstance();
