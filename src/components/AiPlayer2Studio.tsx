import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Sparkles, 
  Play, 
  Square, 
  Volume2, 
  VolumeX, 
  Zap, 
  Activity, 
  Cpu, 
  Radio, 
  MessageSquare, 
  ShieldCheck, 
  Layers, 
  Flame, 
  Maximize2, 
  CheckCircle2, 
  ArrowUp, 
  ArrowDown, 
  ArrowLeft, 
  ArrowRight,
  RefreshCw,
  Award
} from 'lucide-react';
import { 
  aiPlayer2Instance, 
  AiPlayer2State, 
  AiPlayer2Mode, 
  AiPersonality 
} from '../emulator/ai/aiPlayer2Engine';
import { microkernelInstance, CgbMicrokernelStats, MicroGServiceStatus } from '../emulator/kernel/chimeraKernel';
import { GameBoyCore } from '../emulator/gbcCore';

interface AiPlayer2StudioProps {
  emulator: GameBoyCore | null;
}

export const AiPlayer2Studio: React.FC<AiPlayer2StudioProps> = ({ emulator }) => {
  const [aiState, setAiState] = useState<AiPlayer2State>(aiPlayer2Instance.state);
  const [kernelStats, setKernelStats] = useState<CgbMicrokernelStats>(microkernelInstance.cgbStats);
  const [microGStatus, setMicroGStatus] = useState<MicroGServiceStatus>(microkernelInstance.microG);
  const [activeTab, setActiveTab] = useState<'copilot' | 'history' | 'kernel_microg'>('copilot');

  useEffect(() => {
    if (emulator) {
      aiPlayer2Instance.attachEmulator(emulator);
    }

    const unsubAi = aiPlayer2Instance.subscribe((newState) => {
      setAiState({ ...newState });
    });

    const unsubKernel = microkernelInstance.subscribe(() => {
      setKernelStats({ ...microkernelInstance.cgbStats });
      setMicroGStatus({ ...microkernelInstance.microG });
    });

    return () => {
      unsubAi();
      unsubKernel();
    };
  }, [emulator]);

  const handleToggleAi = () => {
    aiPlayer2Instance.toggleAiPlayer2();
  };

  const handleManualTestSpeech = () => {
    aiPlayer2Instance.speakCommentary("Checking audio speech synthesis link for Player 2 co-pilot!");
  };

  return (
    <div className="space-y-4">
      {/* Top Banner & Master Switch */}
      <div className="bg-zinc-950 p-4 rounded-2xl border border-indigo-500/30 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400">
            <Bot className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-zinc-100 tracking-wider uppercase font-mono">
                AI Player 2 Co-Pilot (Gemini 3.7 Flash)
              </h2>
              <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-full border ${
                aiState.enabled
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 animate-pulse'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-500'
              }`}>
                {aiState.enabled ? 'P2 ACTIVE' : 'STANDBY'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-sans">
              Autonomous LLM controller companion playing alongside Player 1 in real time
            </p>
          </div>
        </div>

        {/* Master AI Controls */}
        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
          <button
            onClick={() => aiPlayer2Instance.toggleVoiceOutput()}
            className={`p-2.5 rounded-xl border text-xs font-mono transition-all ${
              aiState.voiceOutputEnabled
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                : 'bg-zinc-900 text-zinc-600 border-zinc-800'
            }`}
            title="Toggle Voice Speech Synthesis"
          >
            {aiState.voiceOutputEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={handleToggleAi}
            className={`px-4 py-2.5 rounded-xl text-xs font-mono font-black flex items-center gap-2 border transition-all ${
              aiState.enabled
                ? 'bg-rose-600 text-white border-rose-500 shadow-[0_0_20px_rgba(225,29,72,0.4)]'
                : 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
            }`}
          >
            {aiState.enabled ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                <span>DISCONNECT P2</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>JOIN AS PLAYER 2</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
        <button
          onClick={() => setActiveTab('copilot')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeTab === 'copilot'
              ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Bot className="w-3.5 h-3.5 inline mr-1.5" />
          CO-PILOT DASHBOARD
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeTab === 'history'
              ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Activity className="w-3.5 h-3.5 inline mr-1.5" />
          DECISION LOG ({aiState.decisionsTotal})
        </button>

        <button
          onClick={() => setActiveTab('kernel_microg')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeTab === 'kernel_microg'
              ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Cpu className="w-3.5 h-3.5 inline mr-1.5" />
          MICROKERNEL & MICROG DAEMONS
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: CO-PILOT DASHBOARD & LIVE CONTROLLER VISUALIZER                    */}
      {/* ========================================================================= */}
      {activeTab === 'copilot' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Mode & Personality Selector */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-mono font-bold text-zinc-300 uppercase">
                  Co-Pilot Behavior Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'COOP_PILOT', label: 'Co-Op Companion', desc: 'Assists with jumps & stages' },
                    { id: 'RIVAL_VS', label: 'Rival VS AI', desc: 'Competes for high score' },
                    { id: 'AUTOPILOT_SPEEDRUN', label: 'Autopilot Speedrunner', desc: 'Frame-perfect speedrun route' },
                    { id: 'TACTICAL_TACTICIAN', label: 'Tactical Coach', desc: 'Live strategy commentary' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => aiPlayer2Instance.setMode(m.id as AiPlayer2Mode)}
                      className={`p-2.5 rounded-lg border text-left font-mono transition-all ${
                        aiState.mode === m.id
                          ? 'bg-indigo-500/20 border-indigo-500/60 text-indigo-300'
                          : 'bg-black border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-bold">{m.label}</div>
                      <div className="text-[9px] text-zinc-500">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono font-bold text-zinc-300 uppercase">
                  AI Personality
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Friendly Buddy', 'Aggressive Rival', 'Speedrun Optimizer', 'Gamer Coach'].map((p) => (
                    <button
                      key={p}
                      onClick={() => aiPlayer2Instance.setPersonality(p as AiPersonality)}
                      className={`p-2.5 rounded-lg border text-left font-mono text-xs font-bold transition-all ${
                        aiState.personality === p
                          ? 'bg-indigo-500/20 border-indigo-500/60 text-indigo-300'
                          : 'bg-black border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Controller Joypad Overlay */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-mono font-bold text-zinc-300 uppercase flex items-center gap-2">
                    <Radio className="w-4 h-4 text-indigo-400" />
                    <span>REAL-TIME P2 JOYPAD INPUTS</span>
                  </h3>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800">
                    {aiState.lastDecisionSource}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Visual representation of AI controller buttons triggering in real-time
                </p>
              </div>

              {/* Virtual D-Pad & Buttons HUD */}
              <div className="flex items-center justify-around py-4 bg-black rounded-xl border border-zinc-900">
                {/* D-Pad */}
                <div className="relative w-24 h-24">
                  {/* Up */}
                  <div className={`absolute top-0 left-8 w-8 h-8 rounded-t border flex items-center justify-center font-bold text-xs transition-all ${
                    aiState.activeButtonsPressed.includes('UP')
                      ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.8)]'
                      : 'bg-zinc-900 text-zinc-600 border-zinc-800'
                  }`}>
                    <ArrowUp className="w-4 h-4" />
                  </div>
                  {/* Left */}
                  <div className={`absolute top-8 left-0 w-8 h-8 rounded-l border flex items-center justify-center font-bold text-xs transition-all ${
                    aiState.activeButtonsPressed.includes('LEFT')
                      ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.8)]'
                      : 'bg-zinc-900 text-zinc-600 border-zinc-800'
                  }`}>
                    <ArrowLeft className="w-4 h-4" />
                  </div>
                  {/* Right */}
                  <div className={`absolute top-8 right-0 w-8 h-8 rounded-r border flex items-center justify-center font-bold text-xs transition-all ${
                    aiState.activeButtonsPressed.includes('RIGHT')
                      ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.8)]'
                      : 'bg-zinc-900 text-zinc-600 border-zinc-800'
                  }`}>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                  {/* Down */}
                  <div className={`absolute bottom-0 left-8 w-8 h-8 rounded-b border flex items-center justify-center font-bold text-xs transition-all ${
                    aiState.activeButtonsPressed.includes('DOWN')
                      ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.8)]'
                      : 'bg-zinc-900 text-zinc-600 border-zinc-800'
                  }`}>
                    <ArrowDown className="w-4 h-4" />
                  </div>
                </div>

                {/* Action Buttons A / B */}
                <div className="flex items-center gap-3 font-mono">
                  <div className={`w-10 h-10 rounded-full border flex items-center justify-center font-black text-xs transition-all ${
                    aiState.activeButtonsPressed.includes('B')
                      ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.8)]'
                      : 'bg-zinc-900 text-zinc-600 border-zinc-800'
                  }`}>
                    B
                  </div>

                  <div className={`w-10 h-10 rounded-full border flex items-center justify-center font-black text-xs transition-all ${
                    aiState.activeButtonsPressed.includes('A')
                      ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.8)]'
                      : 'bg-zinc-900 text-zinc-600 border-zinc-800'
                  }`}>
                    A
                  </div>
                </div>
              </div>

              {/* Active Strategy Tip */}
              <div className="p-3 bg-black rounded-lg border border-zinc-900 flex items-center justify-between">
                <div className="text-[10px] font-mono text-zinc-500 uppercase">Strategy Tip:</div>
                <div className="text-xs font-mono font-bold text-amber-400">{aiState.lastStrategyNote}</div>
              </div>
            </div>
          </div>

          {/* Live Commentary Speech Card */}
          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-zinc-300 font-mono text-xs font-bold">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>LIVE VOICE & COMMENTARY FEED</span>
              </div>

              <button
                onClick={handleManualTestSpeech}
                className="px-2.5 py-1 bg-zinc-900 text-zinc-300 rounded border border-zinc-800 text-[10px] font-mono hover:text-indigo-400"
              >
                TEST VOICE SPEECH
              </button>
            </div>

            <div className="p-4 bg-black rounded-xl border border-zinc-900 font-mono text-sm text-indigo-300 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5 animate-spin" />
              <div className="space-y-1">
                <div className="text-[10px] text-zinc-500 uppercase">Player 2 Speaks:</div>
                <div className="font-bold text-zinc-100">"{aiState.lastCommentary}"</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DECISION HISTORY LOG                                               */}
      {/* ========================================================================= */}
      {activeTab === 'history' && (
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3 font-mono">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <h3 className="text-xs font-bold text-zinc-300 uppercase">
              Gemini 3.7 Flash Real-Time Decision History
            </h3>
            <span className="text-[10px] text-zinc-500">
              Total Decisions: <span className="text-amber-400 font-bold">{aiState.decisionsTotal}</span>
            </span>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {aiState.decisionHistory.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 text-xs">
                No decisions logged yet. Click "JOIN AS PLAYER 2" to begin autonomous co-op gameplay.
              </div>
            ) : (
              aiState.decisionHistory.map((dec) => (
                <div key={dec.id} className="p-3 bg-black rounded-lg border border-zinc-900 text-xs space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-indigo-400 font-bold">[{dec.source}]</span>
                    <span className="text-zinc-500">{new Date(dec.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-zinc-200">"{dec.commentary}"</div>
                  <div className="flex items-center justify-between text-[10px] pt-1 border-t border-zinc-900">
                    <span className="text-amber-400">Inputs: {dec.buttons.join(', ') || 'NONE'}</span>
                    <span className="text-emerald-400">Strategy: {dec.strategy}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: MICROKERNEL & MICROG SERVICES DIAGNOSTICS                         */}
      {/* ========================================================================= */}
      {activeTab === 'kernel_microg' && (
        <div className="space-y-4 font-mono">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* CGB Hardware Microkernel */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-200 text-xs font-bold">
                  <Cpu className="w-4 h-4 text-amber-400" />
                  <span>CHIMERA CGB MICROKERNEL (8.38 MHz)</span>
                </div>
                <button
                  onClick={() => microkernelInstance.toggleDoubleSpeedMode()}
                  className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded text-[10px] font-bold"
                >
                  TOGGLE SPEED
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2 bg-black rounded border border-zinc-900">
                  <span className="text-zinc-400">CPU Clock Rate</span>
                  <span className="text-amber-400 font-bold">{kernelStats.cpuFrequencyMhz.toFixed(2)} MHz ({kernelStats.isDoubleSpeedMode ? 'DOUBLE SPEED KEY1' : 'NORMAL SPEED'})</span>
                </div>

                <div className="flex justify-between p-2 bg-black rounded border border-zinc-900">
                  <span className="text-zinc-400">HDMA Transfers</span>
                  <span className="text-emerald-400 font-bold">{kernelStats.hdmaTransfersTotal} transfers ({kernelStats.hdmaBytesTransferred} bytes)</span>
                </div>

                <div className="flex justify-between p-2 bg-black rounded border border-zinc-900">
                  <span className="text-zinc-400">Context Switches/sec</span>
                  <span className="text-indigo-400 font-bold">{kernelStats.contextSwitchesPerSec.toLocaleString()} / sec</span>
                </div>
              </div>
            </div>

            {/* MicroG Services Layer */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-200 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>MICROG COMPATIBILITY LAYER</span>
                </div>
                <span className="text-[10px] text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800">
                  ACTIVE
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2 bg-black rounded border border-zinc-900">
                  <span className="text-zinc-400">MicroG Version</span>
                  <span className="text-zinc-200">{microGStatus.version}</span>
                </div>

                <div className="flex justify-between p-2 bg-black rounded border border-zinc-900">
                  <span className="text-zinc-400">Push Notifications Daemon</span>
                  <span className="text-emerald-400 font-bold">RUNNING</span>
                </div>

                <div className="flex justify-between p-2 bg-black rounded border border-zinc-900">
                  <span className="text-zinc-400">Cloud Sync Backup Daemon</span>
                  <span className="text-amber-400 font-bold">ONLINE</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
