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
  Award,
  Server,
  HardDrive,
  Terminal,
  Check,
  AlertCircle,
  ExternalLink,
  Code
} from 'lucide-react';
import { 
  aiPlayer2Instance, 
  AiPlayer2State, 
  AiPlayer2Mode, 
  AiPersonality,
  AiProvider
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
  const [activeTab, setActiveTab] = useState<'copilot' | 'history' | 'kernel_microg' | 'ollama'>('copilot');

  // Ollama Connection & Studio State
  const [ollamaUrlInput, setOllamaUrlInput] = useState<string>(aiPlayer2Instance.state.ollamaUrl || 'http://127.0.0.1:11434');
  const [ollamaModelInput, setOllamaModelInput] = useState<string>(aiPlayer2Instance.state.ollamaModel || 'llama3');
  const [ollamaStatus, setOllamaStatus] = useState<{
    checked: boolean;
    connected: boolean;
    version?: string;
    error?: string;
    loading: boolean;
  }>({
    checked: false,
    connected: false,
    loading: false
  });
  const [ollamaModelsList, setOllamaModelsList] = useState<Array<{ name: string; size?: number; modifiedAt?: string }>>([]);
  const [ollamaPrompt, setOllamaPrompt] = useState<string>('Give me a secret Game Boy Color cheat code and strategy for Tobu Tobu Girl!');
  const [ollamaResponse, setOllamaResponse] = useState<string>('');
  const [ollamaGenerating, setOllamaGenerating] = useState<boolean>(false);
  const [ollamaDuration, setOllamaDuration] = useState<number | null>(null);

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

  const handleTestOllamaConnection = async () => {
    setOllamaStatus(prev => ({ ...prev, loading: true }));
    try {
      const res = await fetch(`/api/ollama/status?url=${encodeURIComponent(ollamaUrlInput)}`);
      const data = await res.json();
      setOllamaStatus({
        checked: true,
        connected: data.connected,
        version: data.version,
        error: data.error,
        loading: false
      });

      if (data.connected) {
        // Fetch models
        const modelsRes = await fetch(`/api/ollama/models?url=${encodeURIComponent(ollamaUrlInput)}`);
        if (modelsRes.ok) {
          const modelsData = await modelsRes.json();
          if (modelsData.models && modelsData.models.length > 0) {
            setOllamaModelsList(modelsData.models);
            if (!ollamaModelInput || ollamaModelInput === 'llama3') {
              setOllamaModelInput(modelsData.models[0].name);
              aiPlayer2Instance.setOllamaModel(modelsData.models[0].name);
            }
          }
        }
      }
    } catch (e: any) {
      setOllamaStatus({
        checked: true,
        connected: false,
        error: e.message || 'Network error',
        loading: false
      });
    }
  };

  const handleApplyOllamaSettings = () => {
    aiPlayer2Instance.setOllamaUrl(ollamaUrlInput);
    aiPlayer2Instance.setOllamaModel(ollamaModelInput);
  };

  const handleRunOllamaTestPrompt = async () => {
    if (!ollamaPrompt.trim()) return;
    setOllamaGenerating(true);
    setOllamaResponse('');
    setOllamaDuration(null);
    const start = performance.now();
    try {
      const res = await fetch('/api/ollama/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: ollamaUrlInput,
          model: ollamaModelInput,
          prompt: ollamaPrompt
        })
      });
      const data = await res.json();
      const elapsed = Math.round(performance.now() - start);
      setOllamaDuration(elapsed);
      if (data.success) {
        setOllamaResponse(data.response || '(Empty response)');
      } else {
        setOllamaResponse(`[Error]: ${data.error || 'Failed to generate'}`);
      }
    } catch (e: any) {
      setOllamaResponse(`[Connection Exception]: ${e.message || 'Request failed'}`);
    } finally {
      setOllamaGenerating(false);
    }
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
                AI Player 2 Co-Pilot
              </h2>
              <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-full border ${
                aiState.enabled
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 animate-pulse'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-500'
              }`}>
                {aiState.enabled ? 'P2 ACTIVE' : 'STANDBY'}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-indigo-950/60 border border-indigo-700 text-indigo-300">
                {aiState.provider === 'OLLAMA' ? `OLLAMA (${aiState.ollamaModel})` : aiState.provider === 'GEMINI' ? 'GEMINI 3.7 FLASH' : 'AUTO (HYBRID)'}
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
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('copilot')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap ${
            activeTab === 'copilot'
              ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Bot className="w-3.5 h-3.5 inline mr-1.5" />
          CO-PILOT DASHBOARD
        </button>

        <button
          onClick={() => setActiveTab('ollama')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap ${
            activeTab === 'ollama'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
          }`}
        >
          <Server className="w-3.5 h-3.5 inline mr-1.5" />
          OLLAMA & LOCAL LLM
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap ${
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
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap ${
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
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {['Friendly Buddy', 'Aggressive Rival', 'Speedrun Optimizer', 'Gamer Coach', 'Chola AngieAI', 'Gangster', 'Cosmopolitan Bilingual'].map((p) => (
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
      {/* TAB 2: OLLAMA & LOCAL LLM ENGINE STUDIO                                   */}
      {/* ========================================================================= */}
      {activeTab === 'ollama' && (
        <div className="space-y-4 font-mono">
          {/* Connection & Configuration Card */}
          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Server className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold text-zinc-100 uppercase">
                    OLLAMA LOCAL SERVER BRIDGE
                  </h3>
                  <p className="text-[11px] text-zinc-400 font-sans">
                    Connect local open-source LLMs (Llama 3, Mistral, DeepSeek, Phi-3) to power Player 2
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border flex items-center gap-1.5 ${
                  ollamaStatus.connected
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : ollamaStatus.checked
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                }`}>
                  {ollamaStatus.connected ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>ONLINE (v{ollamaStatus.version || 'ready'})</span>
                    </>
                  ) : ollamaStatus.checked ? (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                      <span>OFFLINE / TIMEOUT</span>
                    </>
                  ) : (
                    <span>NOT TESTED</span>
                  )}
                </span>

                <button
                  onClick={handleTestOllamaConnection}
                  disabled={ollamaStatus.loading}
                  className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${ollamaStatus.loading ? 'animate-spin' : ''}`} />
                  <span>{ollamaStatus.loading ? 'PINGING...' : 'TEST & FETCH MODELS'}</span>
                </button>
              </div>
            </div>

            {/* Base URL Configuration & Presets */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-300 uppercase flex items-center justify-between">
                <span>Ollama Base URL</span>
                <span className="text-[10px] text-zinc-500 font-normal">Default port is 11434</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={ollamaUrlInput}
                  onChange={(e) => setOllamaUrlInput(e.target.value)}
                  placeholder="http://127.0.0.1:11434"
                  className="flex-1 bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-amber-500/60"
                />
                <button
                  onClick={handleApplyOllamaSettings}
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-lg text-xs font-bold transition-all"
                >
                  SAVE ENDPOINT
                </button>
              </div>

              {/* Quick Presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-zinc-500 mr-1">Quick Presets:</span>
                {[
                  { label: 'Local (127.0.0.1)', url: 'http://127.0.0.1:11434' },
                  { label: 'Localhost', url: 'http://localhost:11434' },
                  { label: 'Docker Host', url: 'http://host.docker.internal:11434' },
                ].map(p => (
                  <button
                    key={p.url}
                    onClick={() => {
                      setOllamaUrlInput(p.url);
                      aiPlayer2Instance.setOllamaUrl(p.url);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] border transition-all ${
                      ollamaUrlInput === p.url
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                        : 'bg-black border-zinc-900 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Provider & Active Model Configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-900">
              {/* Primary Provider Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-300 uppercase">
                  AI Decision Engine Provider
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'AUTO', label: 'Hybrid Auto', desc: 'Ollama -> Cloud' },
                    { id: 'OLLAMA', label: 'Local Ollama', desc: '100% Offline' },
                    { id: 'GEMINI', label: 'Gemini 3.7', desc: 'Cloud Flash' }
                  ].map(prov => (
                    <button
                      key={prov.id}
                      onClick={() => aiPlayer2Instance.setProvider(prov.id as AiProvider)}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        aiState.provider === prov.id
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                          : 'bg-black border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-bold">{prov.label}</div>
                      <div className="text-[9px] text-zinc-500">{prov.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Model Tag Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-300 uppercase flex items-center justify-between">
                  <span>Selected Ollama Model</span>
                  {ollamaModelsList.length > 0 && (
                    <span className="text-[10px] text-emerald-400">{ollamaModelsList.length} local models detected</span>
                  )}
                </label>
                <div className="flex gap-2">
                  {ollamaModelsList.length > 0 ? (
                    <select
                      value={ollamaModelInput}
                      onChange={(e) => {
                        setOllamaModelInput(e.target.value);
                        aiPlayer2Instance.setOllamaModel(e.target.value);
                      }}
                      className="flex-1 bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-amber-500/60"
                    >
                      {ollamaModelsList.map(m => (
                        <option key={m.name} value={m.name}>
                          {m.name} {m.size ? `(${Math.round(m.size / 1024 / 1024 / 1024 * 10) / 10} GB)` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={ollamaModelInput}
                      onChange={(e) => {
                        setOllamaModelInput(e.target.value);
                        aiPlayer2Instance.setOllamaModel(e.target.value);
                      }}
                      placeholder="e.g. llama3, mistral, deepseek-r1"
                      className="flex-1 bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-amber-500/60"
                    />
                  )}
                </div>
                {/* Popular Tags */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {['llama3', 'mistral', 'deepseek-r1', 'phi3', 'qwen2.5', 'gangsta-ai'].map(tag => (
                    <button
                      key={tag}
                      onClick={() => {
                        setOllamaModelInput(tag);
                        aiPlayer2Instance.setOllamaModel(tag);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[9px] border ${
                        ollamaModelInput === tag
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Ollama Strategy & Walkthrough Playground */}
          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-bold text-zinc-200 uppercase">
                  OLLAMA RETRO GAME REASONING PLAYGROUND
                </h4>
              </div>
              {ollamaDuration !== null && (
                <span className="text-[10px] text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800">
                  Latency: {ollamaDuration}ms
                </span>
              )}
            </div>

            <div className="space-y-2">
              <textarea
                rows={2}
                value={ollamaPrompt}
                onChange={(e) => setOllamaPrompt(e.target.value)}
                placeholder="Ask Ollama for secret Game Boy Color tips, memory offsets, or frame-perfect strategies..."
                className="w-full bg-black border border-zinc-800 rounded-lg p-2.5 text-xs text-zinc-200 font-mono focus:outline-none focus:border-amber-500/60 resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Tobu Tobu Girl Level 1 Walkthrough & Cheats',
                    'How to read GBC Joypad Register 0xFF00',
                    'Generate Chola AngieAI co-op strategy for boss fight'
                  ].map(preset => (
                    <button
                      key={preset}
                      onClick={() => setOllamaPrompt(preset)}
                      className="px-2 py-0.5 bg-black border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-[10px] rounded"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleRunOllamaTestPrompt}
                  disabled={ollamaGenerating || !ollamaPrompt.trim()}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-lg text-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${ollamaGenerating ? 'animate-spin' : ''}`} />
                  <span>{ollamaGenerating ? 'INFERRING...' : 'RUN INFERENCE'}</span>
                </button>
              </div>
            </div>

            {/* Output Display */}
            {ollamaResponse && (
              <div className="p-3 bg-black rounded-lg border border-zinc-800 text-xs space-y-1 mt-2">
                <div className="flex items-center justify-between text-[10px] text-zinc-500 border-b border-zinc-900 pb-1">
                  <span className="text-amber-400 font-bold">Ollama Output ({ollamaModelInput})</span>
                  <span>{new Date().toLocaleTimeString()}</span>
                </div>
                <div className="text-zinc-200 whitespace-pre-wrap leading-relaxed pt-1 text-[11px]">
                  {ollamaResponse}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: DECISION HISTORY LOG                                               */}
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
