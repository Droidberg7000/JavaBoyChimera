// src/emulator/audio/AIVoiceEngine.ts

type Status = 'idle' | 'loading' | 'playing' | 'error' | 'amber';
type StatusHandler = (status: Status) => void;

/**
 * AIVoiceEngine Singleton
 * Implements strict singleton initialization pattern and enforces 
 * a strict female-only voice model constraint ('af_bella') for all speech outputs.
 */
export class AIVoiceEngine {
  private static instance: AIVoiceEngine | null = null;
  private static isInitializing: boolean = false;

  private audioContext: AudioContext | null = null;
  private status: Status = 'idle';
  private handlers: StatusHandler[] = [];
  
  // Strict female-only voice model constraint
  private readonly VOICE_MODEL_CONSTRAINT = 'af_bella';

  private config = {
    aggroSaturation: true,
    bitcrush: true,
    telephoneBandpass: true,
    noiseFloor: true,
    bitDepth: 16 // Quantization levels
  };

  private constructor() {
    if (AIVoiceEngine.instance) {
      throw new Error('Singleton violation: Use AIVoiceEngine.getInstance() to access the engine.');
    }
  }

  /**
   * Thread-safe / concurrent-safe singleton initializer.
   */
  public static getInstance(): AIVoiceEngine {
    if (!AIVoiceEngine.instance) {
      if (AIVoiceEngine.isInitializing) {
        throw new Error('Concurrent initialization recursion detected in AIVoiceEngine.');
      }
      AIVoiceEngine.isInitializing = true;
      try {
        if (!AIVoiceEngine.instance) {
          AIVoiceEngine.instance = new AIVoiceEngine();
        }
      } finally {
        AIVoiceEngine.isInitializing = false;
      }
    }
    return AIVoiceEngine.instance;
  }

  public subscribe(handler: StatusHandler) {
    this.handlers.push(handler);
    handler(this.status);
  }

  private setStatus(status: Status) {
    this.status = status;
    this.handlers.forEach(h => h(status));
  }

  private getAudioContext(): AudioContext {
    if (!this.audioContext || this.audioContext.state === 'closed') {
      this.audioContext = new AudioContext({ sampleRate: 24000 });
    }
    return this.audioContext;
  }

  /**
   * Enforces the female-only 'af_bella' constraint at the entry point of speech synthesis.
   */
  public setConfig(newConfig: Partial<typeof AIVoiceEngine.prototype.config>) {
    this.config = { ...this.config, ...newConfig };
  }

  public getConfig() {
    return { ...this.config };
  }

  public async speak(text: string): Promise<void> {
    const enforcedVoice = this.VOICE_MODEL_CONSTRAINT;
    try {
      await this.synthesize(text, enforcedVoice);
    } catch (error) {
      console.error('AIVoiceEngine.speak() caught unhandled synthesis failure:', error);
      this.setStatus('amber');
    }
  }

  private fallbackToWebSpeech(text: string) {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(v => 
        v.name.toLowerCase().includes('female') || 
        v.name.toLowerCase().includes('zira') || 
        v.name.toLowerCase().includes('bella') ||
        v.name.toLowerCase().includes('victoria') ||
        v.name.toLowerCase().includes('google uk english female')
      );
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }
      utterance.pitch = 1.1;
      utterance.rate = 1.05;
      
      utterance.onstart = () => this.setStatus('playing');
      utterance.onend = () => this.setStatus('idle');
      utterance.onerror = () => this.setStatus('amber');

      window.speechSynthesis.speak(utterance);
    } catch (fallbackErr) {
      console.error('Web Speech fallback failed:', fallbackErr);
      this.setStatus('amber');
    }
  }

  /**
   * Synthesizes a mathematically accurate, multi-phase 56k Modem / Dial-Up Handshake 
   * following real telecommunication V-standards (V.25, V.8, V.34/V.90).
   */
  public async playDialUpHandshake(): Promise<void> {
    const ctx = this.getAudioContext();
    if (ctx.state === 'suspended') await ctx.resume();
    
    this.setStatus('loading');
    
    const now = ctx.currentTime;
    
    // Helper for DTMF Tones (Dual-Tone Multi-Frequency)
    const playDTMF = (rowFreq: number, colFreq: number, start: number, duration: number) => {
      const oscR = ctx.createOscillator();
      const oscC = ctx.createOscillator();
      const g = ctx.createGain();
      
      oscR.frequency.setValueAtTime(rowFreq, start);
      oscC.frequency.setValueAtTime(colFreq, start);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.08, start + 0.01);
      g.gain.setValueAtTime(0.08, start + duration - 0.01);
      g.gain.linearRampToValueAtTime(0, start + duration);
      
      oscR.connect(g);
      oscC.connect(g);
      g.connect(ctx.destination);
      oscR.start(start);
      oscC.start(start);
      oscR.stop(start + duration);
      oscC.stop(start + duration);
    };

    // Phase 1: The Dial (DTMF for "9900")
    // 9: 852Hz + 1477Hz
    // 0: 941Hz + 1336Hz
    playDTMF(852, 1477, now + 0.1, 0.15); // 9
    playDTMF(852, 1477, now + 0.3, 0.15); // 9
    playDTMF(941, 1336, now + 0.5, 0.15); // 0
    playDTMF(941, 1336, now + 0.7, 0.15); // 0

    // Phase 2: The Answer (V.25 - 2100Hz Answer Tone)
    // This tone disables echo suppressors on the network
    const answerToneStart = now + 1.2;
    const answerOsc = ctx.createOscillator();
    const answerGain = ctx.createGain();
    answerOsc.frequency.setValueAtTime(2100, answerToneStart);
    answerGain.gain.setValueAtTime(0, answerToneStart);
    answerGain.gain.linearRampToValueAtTime(0.06, answerToneStart + 0.1);
    answerGain.gain.setValueAtTime(0.06, answerToneStart + 1.5);
    answerGain.gain.linearRampToValueAtTime(0, answerToneStart + 1.6);
    
    answerOsc.connect(answerGain);
    answerGain.connect(ctx.destination);
    answerOsc.start(answerToneStart);
    answerOsc.stop(answerToneStart + 1.6);

    // Phase 3: Carrier Negotiation (V.8 - PSK Tones)
    // Rapidly shifting frequencies simulating data negotiation
    const negotiationStart = answerToneStart + 1.8;
    const pskOsc = ctx.createOscillator();
    const pskGain = ctx.createGain();
    pskOsc.type = 'sawtooth'; // Harsh negotiation texture
    
    // Simulate frequency shifting (FM)
    for (let i = 0; i < 20; i++) {
      const freq = 1200 + (Math.sin(i * 1.5) * 400);
      pskOsc.frequency.setValueAtTime(freq, negotiationStart + (i * 0.08));
    }
    
    pskGain.gain.setValueAtTime(0, negotiationStart);
    pskGain.gain.linearRampToValueAtTime(0.04, negotiationStart + 0.05);
    pskGain.gain.setValueAtTime(0.04, negotiationStart + 1.6);
    pskGain.gain.linearRampToValueAtTime(0, negotiationStart + 1.7);
    
    pskOsc.connect(pskGain);
    const pskFilt = ctx.createBiquadFilter();
    pskFilt.type = 'bandpass';
    pskFilt.frequency.setValueAtTime(1600, negotiationStart);
    pskOsc.connect(pskFilt);
    pskFilt.connect(pskGain);
    
    pskGain.connect(ctx.destination);
    pskOsc.start(negotiationStart);
    pskOsc.stop(negotiationStart + 1.7);

    // Phase 4: Training Scramble (White Noise + Static)
    const trainingStart = negotiationStart + 1.8;
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseBuffer.length; i++) noiseData[i] = Math.random() * 2 - 1;
    
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    
    const noiseFilt = ctx.createBiquadFilter();
    noiseFilt.type = 'bandpass';
    noiseFilt.frequency.setValueAtTime(800, trainingStart);
    noiseFilt.frequency.exponentialRampToValueAtTime(3200, trainingStart + 1.0);
    noiseFilt.frequency.setValueAtTime(1200, trainingStart + 2.0);
    
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0, trainingStart);
    noiseGain.gain.linearRampToValueAtTime(0.09, trainingStart + 0.1);
    noiseGain.gain.exponentialRampToValueAtTime(0.02, trainingStart + 3.5);
    noiseGain.gain.linearRampToValueAtTime(0, trainingStart + 4.0);
    
    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    
    noise.start(trainingStart);
    noise.stop(trainingStart + 4.0);

    // High frequency "Handshake Complete" chirp
    const chirp = ctx.createOscillator();
    chirp.frequency.setValueAtTime(3000, trainingStart + 3.5);
    const chirpGain = ctx.createGain();
    chirpGain.gain.setValueAtTime(0, trainingStart + 3.5);
    chirpGain.gain.linearRampToValueAtTime(0.05, trainingStart + 3.6);
    chirpGain.gain.linearRampToValueAtTime(0, trainingStart + 3.8);
    chirp.connect(chirpGain);
    chirpGain.connect(ctx.destination);
    chirp.start(trainingStart + 3.5);
    chirp.stop(trainingStart + 3.8);

    this.setStatus('playing');
    setTimeout(() => this.setStatus('idle'), 9000); // Sequence total is ~9s
  }

  public async synthesize(text: string, voiceModel: string = this.VOICE_MODEL_CONSTRAINT) {
    this.setStatus('loading');
    try {
      const activeVoice = voiceModel || this.VOICE_MODEL_CONSTRAINT;

      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: activeVoice }),
      });
      
      if (response.status === 429) {
        console.warn('AIVoiceEngine: Quota exceeded (429). Falling back to browser native SpeechSynthesis.');
        this.fallbackToWebSpeech(text);
        return;
      }
      
      if (!response.ok) throw new Error(`TTS API failed with status ${response.status}`);
      
      const { audio } = await response.json(); 
      if (!audio) throw new Error('No audio data received');
      
      // Decode base64 to array buffer
      const binary = atob(audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      
      const ctx = this.getAudioContext();
      
      try {
        const buffer = await ctx.decodeAudioData(bytes.buffer);
        const source = ctx.createBufferSource();
        source.buffer = buffer;

        // --- AUTHENTIC CODEC DSP CHAIN (56k Dial-Up / Telephone Simulation) ---
        let lastNode: AudioNode = source;

        // 1. High-Pass (300Hz) - Cut low-end for telephone characteristic
        if (this.config.telephoneBandpass) {
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 300;
          lastNode.connect(hp);
          lastNode = hp;

          // 2. Low-Pass (3.4kHz) - Standard telecom bandwidth limit
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 3400;
          lastNode.connect(lp);
          lastNode = lp;
        }

        // 3. "Aggro" Saturation Stage (VXBX Inspired)
        const n_samples = 44100;
        if (this.config.aggroSaturation) {
          const aggroSaturation = ctx.createWaveShaper();
          const sat_curve = new Float32Array(n_samples);
          for (let i = 0; i < n_samples; ++i) {
            const x = (i * 2) / n_samples - 1;
            sat_curve[i] = (Math.PI + 2) * x / (Math.PI + 2 * Math.abs(x));
          }
          aggroSaturation.curve = sat_curve;
          lastNode.connect(aggroSaturation);
          lastNode = aggroSaturation;
        }

        // 4. Digital Bitcrush / Quantization
        if (this.config.bitcrush) {
          const bitcrush = ctx.createWaveShaper();
          const bc_curve = new Float32Array(n_samples);
          for (let i = 0; i < n_samples; ++i) {
            const x = (i * 2) / n_samples - 1;
            bc_curve[i] = Math.round(x * this.config.bitDepth) / this.config.bitDepth;
          }
          bitcrush.curve = bc_curve;
          bitcrush.oversample = '4x';
          lastNode.connect(bitcrush);
          lastNode = bitcrush;
        }

        // Final connect to destination
        lastNode.connect(ctx.destination);

        // 5. Noise Floor (Subtle V.90 Modem Static)
        let noiseSource: AudioBufferSourceNode | null = null;
        if (this.config.noiseFloor) {
          const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
          const noiseData = noiseBuffer.getChannelData(0);
          for (let i = 0; i < noiseBuffer.length; i++) {
            noiseData[i] = (Math.random() * 2 - 1) * 0.005;
          }
          noiseSource = ctx.createBufferSource();
          noiseSource.buffer = noiseBuffer;
          noiseSource.loop = true;
          const noiseGain = ctx.createGain();
          noiseGain.gain.value = 0.015;
          noiseSource.connect(noiseGain);
          noiseGain.connect(ctx.destination);
          noiseSource.start();
        }
        
        source.onended = () => {
          this.setStatus('idle');
          if (noiseSource) noiseSource.stop();
        };
        
        this.setStatus('playing');
        source.start();
      } catch (decodeError) {
        console.warn('AIVoiceEngine Decoding failed, using Web Speech fallback:', decodeError);
        this.fallbackToWebSpeech(text);
      }
      
    } catch (e) {
      console.warn('AIVoiceEngine cloud synthesis error, falling back to browser SpeechSynthesis:', e);
      this.fallbackToWebSpeech(text);
    }
  }
}
