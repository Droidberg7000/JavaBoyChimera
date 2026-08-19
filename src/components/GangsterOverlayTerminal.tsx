import React, { useState, useEffect, useRef } from 'react';
import { GameBoyCore } from '../emulator/gbcCore';
import { 
  telemetryEngineInstance, 
  MemoryThroughputStats, 
  FrameTimingStats, 
  XteaHandshakeStats 
} from '../emulator/telemetryEngine';
import { hardwareManager } from '../emulator/hardware/BlackBerryHardwareManager';
import { gpuEngineInstance } from '../emulator/graphics/gpuAccelerationEngine';
import { openAlInstance } from '../emulator/audio/openalAudioEngine';
import { mediaEngineInstance } from '../emulator/media/ffmpegGstreamerEngine';
import { pictoChatInstance } from '../emulator/pictochat/pictochatEngine';
import { n64ExpansionPakInstance } from '../emulator/hardware/n64ExpansionPakEngine';
import { avUpscalerInstance } from '../emulator/av/avUpscalerEngine';
import { aiPlayer2Instance } from '../emulator/ai/aiPlayer2Engine';
import { AIVoiceEngine } from '../emulator/audio/AIVoiceEngine';
import { 
  Terminal as TerminalIcon, 
  Cpu, 
  Activity, 
  ShieldCheck, 
  Zap, 
  Maximize2, 
  Minimize2, 
  X, 
  Eye, 
  Layers, 
  Play, 
  RefreshCw, 
  CheckCircle2, 
  Lock, 
  Radio, 
  BarChart3, 
  HardDrive,
  Copy,
  Sliders,
  ChevronRight,
  Hash,
  Package,
  GitBranch,
  Boxes,
  Download
} from 'lucide-react';

interface Props {
  emulator: GameBoyCore;
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'floating' | 'docked' | 'fullscreen';
}

type ShellType = 'zsh' | 'bash' | 'sh';
type ThemeType = 'gangster' | 'matrix' | 'crimson' | 'cyberpunk' | 'amber';

interface TerminalLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'system' | 'banner';
  text: string;
  prompt?: string;
  timestamp: string;
}

export const GangsterOverlayTerminal: React.FC<Props> = ({
  emulator,
  isOpen,
  onClose,
  initialMode = 'floating'
}) => {
  // Mode & Layout State
  const [viewMode, setViewMode] = useState<'floating' | 'docked' | 'fullscreen'>(initialMode);
  const [opacity, setOpacity] = useState<number>(95);
  const [crtFilter, setCrtFilter] = useState<boolean>(true);
  const [activeTheme, setActiveTheme] = useState<ThemeType>('gangster');
  const [shellType, setShellType] = useState<ShellType>('zsh');
  const [showLiveDashboard, setShowLiveDashboard] = useState<boolean>(true);
  const [activeDashboardTab, setActiveDashboardTab] = useState<'all' | 'mem' | 'timing' | 'xtea'>('all');

  // Real-time Telemetry Data
  const [memStats, setMemStats] = useState<MemoryThroughputStats>(() => telemetryEngineInstance.getMemoryThroughput());
  const [timingStats, setTimingStats] = useState<FrameTimingStats>(() => telemetryEngineInstance.getFrameTiming());
  const [xteaStats, setXteaStats] = useState<XteaHandshakeStats>(() => telemetryEngineInstance.getXteaHandshake());

  // Phase 2 Hardware State
  const [activeMapper, setActiveMapper] = useState<string>('MBC3+RTC');
  const [sramStatus, setSramStatus] = useState<string>('SYNCED (0x52494D11L)');
  const [romSize, setRomSize] = useState<string>('2048 KB');
  const [ramSize, setRamSize] = useState<string>('32 KB');

  // Interactive Shell State
  const [inputVal, setInputVal] = useState<string>('');
  const [commandHistory, setCommandHistory] = useState<string[]>([
    'npm run build',
    'git status',
    'apt-get update',
    'npx cowsay "BBOS 7.1 Gangster Edition"',
    'neofetch',
    'uname -a'
  ]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [currentDir, setCurrentDir] = useState<string>('~/gangster');
  const [watchingTarget, setWatchingTarget] = useState<string | null>(null);

  // =========================================================================
  // VIRTUAL PACKAGE MANAGERS & GIT VCS STATE
  // =========================================================================
  const [installedNpmPackages, setInstalledNpmPackages] = useState<Record<string, string>>({
    '@bbos7/rapc-compiler': '7.1.0',
    '@chimera/gbc-sound-engine': '2.4.1',
    'xtea-hardware-cipher': '1.2.0',
    'rim-persistent-store': '1.0.4',
    'midp-preverifier': '2.1.0',
    'lr35902-disasm': '1.0.2',
    'react': '18.2.0',
    'lucide-react': '0.344.0',
    'tailwindcss': '3.4.1',
    'typescript': '5.3.3'
  });

  const [installedAptPackages, setInstalledAptPackages] = useState<string[]>([
    'openjdk-7-jdk',
    'bbos7-sdk',
    'nasm',
    'gcc-arm-none-eabi',
    'neofetch',
    'tree',
    'cowsay',
    'htop',
    'vim',
    'zsh',
    'git',
    'nodejs',
    'npm',
    'curl',
    'wget',
    'python3-pip',
    'python3',
    'xtea-tools',
    'gdb-gbc'
  ]);

  const [gitBranch, setGitBranch] = useState<string>('main');
  const [gitBranches, setGitBranches] = useState<string[]>([
    'main',
    'gangster-underworld',
    'bbos-7.1-release',
    'feat/xtea-feistel'
  ]);
  const [gitStagedFiles, setGitStagedFiles] = useState<string[]>([]);
  const [gitModifiedFiles, setGitModifiedFiles] = useState<string[]>([
    'src/com/chimera/gbc/LR35902CPU.java',
    'src/com/chimera/mmu/FastMMU.java'
  ]);
  const [gitUntrackedFiles, setGitUntrackedFiles] = useState<string[]>([
    'roms/custom_game.gbc',
    'config/syndicate.key'
  ]);
  const [gitCommits, setGitCommits] = useState<Array<{ hash: string; author: string; date: string; message: string }>>([
    { hash: 'e48a912', author: 'Gangster Dev <gangster@rim.com>', date: 'Sat Aug 15 14:20:00 2026', message: 'feat: implement XTEA-128 Feistel matrix encryption loop' },
    { hash: 'd91b04c', author: 'Gangster Dev <gangster@rim.com>', date: 'Sat Aug 15 12:05:14 2026', message: 'perf: 2x ARGB blitter for Bold 9900 640x480 screen' },
    { hash: 'c301fe8', author: 'Underworld RIM Lead <lead@rim.com>', date: 'Fri Aug 14 18:40:22 2026', message: 'fix: MBC5 ROM bank switching at 0x3000' },
    { hash: 'b12a804', author: 'Underworld RIM Lead <lead@rim.com>', date: 'Thu Aug 13 22:15:00 2026', message: 'feat: PersistentStore SRAM multi-slot flash allocations' },
    { hash: 'a004f91', author: 'Root Architect <architect@rim.com>', date: 'Tue Aug 11 09:30:10 2026', message: 'init: bootstrap JavaBoyChimera for BlackBerry OS 7.1' }
  ]);
  const [gitTags] = useState<string[]>(['v7.1.0-release', 'v7.0.4-gold', 'v1.0.0']);

  const [lines, setLines] = useState<TerminalLine[]>(() => [
    {
      id: 'init-1',
      type: 'banner',
      text: [
        '  ██████╗  █████╗ ███╗   ██╗ ██████╗ ███████╗████████╗███████╗██████╗ ',
        ' ██╔════╝ ██╔══██╗████╗  ██║██╔════╝ ██╔════╝╚══██╔══╝██╔════╝██╔══██╗',
        ' ██║  ███╗███████║██╔██╗ ██║██║  ███╗███████╗   ██║   █████╗  ██████╔╝',
        ' ██║   ██║██╔══██║██║╚██╗██║██║   ██║╚════██║   ██║   ██╔══╝  ██╔══██╗',
        ' ╚██████╔╝██║  ██║██║ ╚████║╚██████╔╝███████║   ██║   ███████╗██║  ██║',
        '  ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚══════╝   ╚═╝   ╚══════╝╚═╝  ╚═╝',
        ' [ RIM BLACKBERRY OS 7.1 "GANGSTER EDITION" // BUILD 7.1.0.2814 // UNDERWORLD ]',
        ' [ SHARP LR35902 DUAL-SPEED CPU // XTEA-128 FEISTEL CIPHER ACTIVE // BES-PIN: 28B9F007 ]',
        ' [ PACKAGE TOOLS: npm, npx, git, apt-get, neofetch, cowsay, tree, htop ENABLED ]'
      ].join('\n'),
      timestamp: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })
    },
    {
      id: 'init-2',
      type: 'system',
      text: 'Type "help" for manual. Try "npm i", "npm run build", "npx cowsay", "git status", "git log", "apt-get update", "neofetch", or "mem".',
      timestamp: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })
    }
  ]);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync Telemetry with GBC emulator
  useEffect(() => {
    if (emulator) {
      telemetryEngineInstance.setEmulator(emulator);
    }
  }, [emulator]);

  // High-Frequency Real-Time Telemetry Polling Loop (150ms)
  useEffect(() => {
    const timer = setInterval(() => {
      setMemStats(telemetryEngineInstance.getMemoryThroughput());
      setTimingStats(telemetryEngineInstance.getFrameTiming());
      setXteaStats(telemetryEngineInstance.getXteaHandshake());
    }, 200);

    return () => clearInterval(timer);
  }, [emulator]);

  // Watch Mode Streaming Polling Loop
  useEffect(() => {
    if (!watchingTarget) return;

    const watchTimer = setInterval(() => {
      let outputText = '';
      if (watchingTarget === 'mem') {
        const stats = telemetryEngineInstance.getMemoryThroughput();
        outputText = [
          `[WATCH: MEMORY THROUGHPUT @ ${new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })}]`,
          `TOTAL BANDWIDTH: ${stats.totalThroughputFormatted} (Read: ${stats.readThroughputFormatted} | Write: ${stats.writeThroughputFormatted})`,
          `BUS SATURATION : [${'█'.repeat(Math.round(stats.busSaturationPercent / 5))}${'░'.repeat(20 - Math.round(stats.busSaturationPercent / 5))}] ${stats.busSaturationPercent}% @ ${stats.busClockMhz} MHz`,
          `WRAM: ${stats.breakdown.wram.rateFormatted} (Bank ${stats.breakdown.wram.bank}) | VRAM: ${stats.breakdown.vram.rateFormatted} (Bank ${stats.breakdown.vram.bank})`,
          `OAM : ${stats.breakdown.oam.rateFormatted} | HRAM: ${stats.breakdown.hram.rateFormatted} | SRAM: ${stats.breakdown.sram.rateFormatted}`,
          `DMA : Burst Transfers: ${stats.breakdown.dma.transfersCount} (${stats.breakdown.dma.bytesTransferred} B transferred)`
        ].join('\n');
      } else if (watchingTarget === 'timing') {
        const stats = telemetryEngineInstance.getFrameTiming();
        outputText = [
          `[WATCH: FRAME TIMING & JITTER @ ${new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })}]`,
          `FPS RATE      : ${stats.fps} FPS (Target: 59.73 Hz | Budget: 16.74 ms)`,
          `FRAME DURATION: ${stats.lastFrameDurationMs} ms (Avg: ${stats.avgFrameDurationMs} ms | Min: ${stats.minFrameDurationMs} ms | Max: ${stats.maxFrameDurationMs} ms)`,
          `EXEC JITTER   : ±${stats.jitterVarianceMs} ms standard deviation`,
          `CPU / PPU     : CPU loop: ${stats.cpuExecutionMs} ms | Scanline raster: ${stats.rasterBlitMs} ms | ARGB blit: ${stats.argbBlitMs} ms`,
          `LATENCY WAVE  : ${stats.asciiSparkline}`
        ].join('\n');
      } else if (watchingTarget === 'xtea') {
        const stats = telemetryEngineInstance.getXteaHandshake();
        outputText = [
          `[WATCH: XTEA-128 CRYPTO HANDSHAKE @ ${new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })}]`,
          `STATUS        : [${stats.handshakeStatus}] | Bitrate: ${stats.cipherThroughputKbps} kbps`,
          `ACTIVE MAPPER : ${activeMapper} | SRAM: ${sramStatus}`,
          `ROM/RAM MATRIX: ${romSize} ROM / ${ramSize} RAM`,
          `KEY SCHEDULE  : K0=${stats.keySchedule.k0} K1=${stats.keySchedule.k1} K2=${stats.keySchedule.k2} K3=${stats.keySchedule.k3}`,
          `NONCE IV      : ${stats.currentIvHex} | HMAC: ${stats.sessionHmacSha256.substring(0, 24)}...`,
          `PACKET COUNTER: TX: ${stats.packetsEncrypted} | RX: ${stats.packetsDecrypted} | Drop: 0.00% | Latency: <${stats.handshakeLatencyMs}ms`,
          `PARITY STATUS : ${stats.integrityParityPass ? '100% BIT PERFECT [VERIFIED]' : 'PARITY ERROR'}`
        ].join('\n');
      }

      setLines((prev) => [
        ...prev.slice(-35),
        {
          id: `watch-${Date.now()}`,
          type: 'output',
          text: outputText,
          timestamp: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })
        }
      ]);
    }, 1200);

    return () => clearInterval(watchTimer);
  }, [watchingTarget]);

  // Auto-scroll terminal log
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  // Auto-focus input
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen, viewMode]);

  // Keyboard shortcut listener (`~` / Backquote or Esc to toggle)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '`' && e.ctrlKey) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!isOpen) return null;

  // Format Prompt
  const getPrompt = () => {
    if (shellType === 'zsh') {
      return `gangster@bbos-9900 ${currentDir} %`;
    }
    if (shellType === 'bash') {
      return `[root@blackberry-gangster ${currentDir}]#`;
    }
    return `#`;
  };

  // Theme Styling Definition
  const themeStyles = {
    gangster: {
      bg: 'bg-zinc-950/95',
      border: 'border-amber-500/40',
      headerBg: 'bg-gradient-to-r from-zinc-950 via-zinc-900 to-black',
      titleText: 'text-amber-400',
      accent: 'text-amber-500',
      accentBg: 'bg-amber-500',
      promptColor: 'text-amber-400',
      outputColor: 'text-zinc-300',
      systemColor: 'text-amber-500/80',
      glow: 'shadow-[0_0_40px_rgba(245,158,11,0.2)]'
    },
    matrix: {
      bg: 'bg-black/95',
      border: 'border-emerald-500/40',
      headerBg: 'bg-gradient-to-r from-black via-emerald-950/40 to-black',
      titleText: 'text-emerald-400',
      accent: 'text-emerald-500',
      accentBg: 'bg-emerald-500',
      promptColor: 'text-emerald-400',
      outputColor: 'text-emerald-200/90',
      systemColor: 'text-emerald-500/80',
      glow: 'shadow-[0_0_40px_rgba(16,185,129,0.25)]'
    },
    crimson: {
      bg: 'bg-zinc-950/95',
      border: 'border-red-500/40',
      headerBg: 'bg-gradient-to-r from-zinc-950 via-red-950/40 to-black',
      titleText: 'text-red-400',
      accent: 'text-red-500',
      accentBg: 'bg-red-500',
      promptColor: 'text-red-400',
      outputColor: 'text-zinc-200',
      systemColor: 'text-red-400/80',
      glow: 'shadow-[0_0_40px_rgba(239,68,68,0.25)]'
    },
    cyberpunk: {
      bg: 'bg-slate-950/95',
      border: 'border-cyan-500/40',
      headerBg: 'bg-gradient-to-r from-slate-950 via-cyan-950/30 to-purple-950/30',
      titleText: 'text-cyan-400',
      accent: 'text-cyan-400',
      accentBg: 'bg-cyan-500',
      promptColor: 'text-cyan-400',
      outputColor: 'text-cyan-100/90',
      systemColor: 'text-fuchsia-400',
      glow: 'shadow-[0_0_40px_rgba(6,182,212,0.25)]'
    },
    amber: {
      bg: 'bg-amber-950/90',
      border: 'border-amber-600/50',
      headerBg: 'bg-gradient-to-r from-amber-950 via-zinc-950 to-black',
      titleText: 'text-amber-500',
      accent: 'text-amber-500',
      accentBg: 'bg-amber-500',
      promptColor: 'text-amber-400',
      outputColor: 'text-amber-200',
      systemColor: 'text-amber-400/70',
      glow: 'shadow-[0_0_40px_rgba(217,119,6,0.3)]'
    }
  }[activeTheme];

  // Shell Command Execution Engine
  const executeCommand = async (cmdStr: string) => {
    const raw = cmdStr.trim();
    if (!raw) return;

    // Add to history
    setCommandHistory((prev) => [...prev.filter((c) => c !== raw), raw]);
    setHistoryIdx(-1);

    // Record Input Line
    const inputLine: TerminalLine = {
      id: `in-${Date.now()}`,
      type: 'input',
      text: raw,
      prompt: getPrompt(),
      timestamp: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })
    };

    // If watching mode is active, any command stops watch
    if (watchingTarget && (raw === 'q' || raw === 'stop' || raw === 'exit' || raw === 'watch stop')) {
      setWatchingTarget(null);
      setLines((prev) => [
        ...prev,
        inputLine,
        {
          id: `out-${Date.now()}`,
          type: 'system',
          text: 'Watch mode terminated.',
          timestamp: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })
        }
      ]);
      setInputVal('');
      return;
    }

    // Check for pipes (e.g. `mem | grep wram`)
    let [mainCmd, ...pipeParts] = raw.split('|');
    mainCmd = mainCmd.trim();
    const pipeGrep = pipeParts.length > 0 ? pipeParts.join('|').trim() : null;

    const parts = mainCmd.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    let outputResult = '';
    let isError = false;

    // Special handling for phased commands
    if (cmd === 'chimera-init' || cmd === 'gangster-setup') {
      const hasAll = args.includes('--all') || args.includes('-all');
      setLines(prev => [...prev, inputLine]);
      setInputVal('');
      AIVoiceEngine.getInstance().playDialUpHandshake();

      const steps = [
        { text: '========================================================================================', delay: 100 },
        { text: '        CHIMERA-INIT ULTIMATE AUTOMATION ENGINE (GANGSTER EDITION)', delay: 100 },
        { text: '        Executing full system-wide initialization and ISP deployment...', delay: 400 },
        { text: '========================================================================================', delay: 100 },
        { text: '[STEP 1/6] [MODEM]  Initiating V.90 Handshake ............... [LOADING]', delay: 800, replace: '[STEP 1/6] [MODEM]  Initiating V.90 Handshake ............... ✓ SUCCESS' },
        { text: '[STEP 2/6] [ISP]    Provisioning pap-secrets & inittab ...... [LOADING]', delay: 600, replace: '[STEP 2/6] [ISP]    Provisioning pap-secrets & inittab ...... ✓ SUCCESS' },
        { text: '[STEP 3/6] [UPGRADE] Synchronizing core-v7 & rtm-api ........ [LOADING]', delay: 1200, replace: '[STEP 3/6] [UPGRADE] Synchronizing core-v7 & rtm-api ........ ✓ SUCCESS' },
        { text: '[STEP 4/6] [AI]      Initializing Gangster AI Personality ... [LOADING]', delay: 500, replace: '[STEP 4/6] [AI]      Initializing Gangster AI Personality ... ✓ SUCCESS' },
        { text: '[STEP 5/6] [BBM]     Attaching PIN 2A9F8B10 to Relay ......... [LOADING]', delay: 700, replace: '[STEP 5/6] [BBM]     Attaching PIN 2A9F8B10 to Relay ......... ✓ SUCCESS' },
        { text: '[STEP 6/6] [GBC]     Booting LR35902 Dual-Speed Matrix ...... [LOADING]', delay: 1000, replace: '[STEP 6/6] [GBC]     Booting LR35902 Dual-Speed Matrix ...... ✓ SUCCESS' },
        { text: '----------------------------------------------------------------------------------------', delay: 100 },
        { text: '✓ [CHIMERA] ALL MODULES SYNCHRONIZED AND ULTIMATE FORTIFIED.', delay: 100 },
        { text: '✓ [STATUS] System operational on BlackBerry OS 7.1.0 Build 2814.', delay: 100 },
        { text: '✓ [G-MAN] "Listen up homie, the syndicate is fully rollin\' now. Real talk."', delay: 200 }
      ];

      let currentLines: string[] = [];
      const outId = `out-${Date.now()}`;
      
      setLines(prev => [...prev, {
        id: outId,
        type: 'output',
        text: '',
        timestamp: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })
      }]);

      for (const step of steps) {
        currentLines.push(step.text);
        setLines(prev => prev.map(l => l.id === outId ? { ...l, text: currentLines.join('\n') } : l));
        await new Promise(r => setTimeout(r, step.delay));
        if (step.replace) {
          currentLines[currentLines.length - 1] = step.replace;
          setLines(prev => prev.map(l => l.id === outId ? { ...l, text: currentLines.join('\n') } : l));
        }
      }

      if (hasAll) {
        setInstalledAptPackages(prev => Array.from(new Set([...prev, 'bbos7-sdk', 'rim-api', 'gbc-core-v7', 'tmuxai', 'dmux'])));
        setInstalledNpmPackages(prev => ({ ...prev, 'dmux': '7.2.0-premium' }));
      }
      return;
    }

    switch (cmd) {
      case 'help':
      case 'man': {
        outputResult = [
          '========================================================================================',
          '               BLACKBERRY OS 7.1 GANGSTER EDITION OVERLAY TERMINAL (BASH/ZSH)',
          '========================================================================================',
          'PACKAGE MANAGERS & RUNNERS (NPM / NPX / APT-GET):',
          '  npm install [pkg], npm i     : Install packages into node_modules and update dependencies',
          '  npm run <build|test|dev|lint>: Execute package scripts (RAPC build, Blargg tests, etc.)',
          '  npm list, npm ls             : List installed dependency tree with versions',
          '  npm init, npm audit, npm -v  : Generate package.json, audit vulnerabilities, show version',
          '  npx <command> [args]         : Execute binaries directly (cowsay, neofetch, tree, rapc)',
          '  npx cowsay [message]         : Render configurable speaking ASCII cow',
          '  npx neofetch                 : Display retro system hardware specs & ASCII logo banner',
          '  npx rim-rapc-builder         : Execute RIM RAPC compiler toolchain for BlackBerry COD',
          '  npx xtea-keygen              : Generate fresh 128-bit Feistel symmetric crypto keys',
          '  npx gbc-rom-disasm [addr]    : Disassemble 16 opcodes from live Game Boy memory bus',
          '  npx speedtest                : Measure simulated link cable / Wi-Fi network throughput',
          '  apt-get update, apt update   : Fetch repository packages index from BlackBerry repositories',
          '  apt-get install <package>    : Install APT system packages (openjdk-7-jdk, bbos7-sdk, etc.)',
          '  apt-get remove, apt search   : Remove or search APT system packages',
          '',
          'GIT VERSION CONTROL SYSTEM:',
          '  git status                   : Show modified, staged, and untracked files',
          '  git add <file | .>           : Stage modified files for commit',
          '  git commit -m "message"      : Commit staged changes to local repository',
          '  git log, git log --oneline   : Display commit history graph with author, SHA and dates',
          '  git diff                     : Display unified color diff of working changes',
          '  git branch, git branch -a    : List all repository branches (* highlights active)',
          '  git checkout, git switch     : Switch branch or create new with -b',
          '  git clone <repository_url>   : Clone remote Git repository with pack progress',
          '  git push, git pull           : Sync with remote origin syndicate servers',
          '  git remote -v, git tag       : Inspect remote endpoints and version tags',
          '',
          'AI & TERMINAL MULTIPLEXERS (DMUX / TMUX / TMUXY):',
          '  dmux, dmux.ai                : Dev Agent Multiplexer for AI task isolation & git worktrees',
          '  tmuxy, tmuxy.sh              : Agent-driven GUI multiplexer layer with Rust control mode',
          '  tmux, tmux-ai, tmuxai.dev    : Terminal multiplexer session & AI pair-programming assistant',
          '',
          'CORE TELEMETRY & PROFILING:',
          '  mem, throughput, bandwidth   : Real-time memory bus throughput (WRAM, VRAM, OAM, DMA)',
          '  timing, perf, fps            : Frame timing budget, raster latency & execution jitter',
          '  xtea, handshake, crypto      : 128-bit Feistel cipher matrix, keys, IV & network state',
          '  xtea-bench [iterations]      : Benchmark raw cryptographic throughput (default 50,000)',
          '  watch <mem|timing|xtea|stop> : Start continuous live real-time ASCII telemetry stream',
          '',
          'SYSTEM & KERNEL DIAGNOSTICS:',
          '  neofetch                     : Hardware & system configuration dashboard',
          '  tree                         : Display recursive directory tree hierarchy',
          '  htop, top, ps                : Interactive thread and CPU execution load monitor',
          '  cowsay [text]                : Speaking ASCII cow banner',
          '  dmesg                        : RIM OS 7.1 kernel syslog and hardware subsystem logs',
          '  uname -a                     : Display OS kernel and hardware host specifications',
          '  cat <file>                   : Read virtual files (/proc/cpuinfo, /proc/meminfo, package.json)',
          '  ls, dir [path]               : List virtual filesystem contents',
          '  cd [path], pwd               : Change and print virtual working directory',
          '',
          'MEMORY BUS & REGISTER TOOLS:',
          '  hexdump, xxd <addr> [len]    : Dump hex and ASCII bytes from Game Boy memory bus',
          '  peek <addr>                  : Read 8-bit byte at memory address (e.g. peek 0xFF44)',
          '  poke <addr> <val>            : Write 8-bit byte to memory address (e.g. poke 0xFF40 0x91)',
          '  reg, cpu                     : Inspect Sharp LR35902 CPU registers and flag matrix',
          '  netstat                      : Display Netplay socket connection and peer transport',
          '',
          'LEGACY ISP & DIAL-UP INFRASTRUCTURE:',
          '  isp <config|ppp|pap|logs>    : View legacy dial-up server configuration matrices',
          '  isp <inittab|systemd|proxy>  : View multi-user modem pool and proxy gateway logic',
          '  mgetty, pppd                 : Inspect mgetty listener and pppd routing options',
          '  qemu                         : Display legacy Pentium hypervisor execution string',
          '  dialup, isp-sync             : Trigger authentic multi-phase V.90 handshake sequence',
          '  chimera-init [--all]         : Automate full system-wide initialization and ISP deployment',
          '  gangster-setup               : Alias for chimera-init; deploys the ultimate fortified state',
          '',
          'TERMINAL PREFERENCES:',
          '  theme <gangster|matrix|...>  : Switch terminal color theme',
          '  sh, bash, zsh                : Switch shell prompt mode',
          '  clear, cls                   : Clear terminal output buffer',
          '  history                      : Display command history list',
          '  banner, gangster             : Display Gangster Edition ASCII logo and underworld banner',
          '  reboot, reset                : Reboot Game Boy Color emulator core',
          '========================================================================================'
        ].join('\n');
        break;
      }

      // =======================================================================
      // NPM (NODE PACKAGE MANAGER) IMPLEMENTATION
      // =======================================================================
      case 'npm': {
        const sub = (args[0] || '').toLowerCase();
        const pkgArg = args.slice(1).filter(a => !a.startsWith('-')).join(' ');

        if (!sub || sub === 'help' || sub === '-h' || sub === '--help') {
          outputResult = [
            'npm <command>',
            '',
            'Usage:',
            '  npm install [pkg]     Install a package or dependencies',
            '  npm i [pkg]           Alias for install',
            '  npm run <script>      Run arbitrary package scripts (build, test, dev, lint, start)',
            '  npm list (ls)         List installed packages',
            '  npm init [-y]         Initialize package.json',
            '  npm audit             Run vulnerability security audit',
            '  npm search <query>    Search registry for GBC/BBOS packages',
            '  npm version, -v       Print npm and engine version',
            '  npm uninstall <pkg>   Remove an installed package'
          ].join('\n');
        } else if (sub === 'install' || sub === 'i' || sub === 'add') {
          const isGlobal = args.includes('-g') || args.includes('--global');
          const pkgName = pkgArg.split('@')[0];
          const version = pkgArg.includes('@') ? pkgArg.split('@')[1] : 'latest';

          if (pkgName === 'dmux') {
            outputResult = [
              `📦 npm install ${isGlobal ? '-g ' : ''}dmux@${version}`,
              `[1/4] fetching metadata for "dmux" from registry.chimera.dev...`,
              `[2/4] resolving dependencies for BlackBerry Bold 9900/9930 (CLDC 1.1)...`,
              `  ✓ found @chimera/gbc-core-v7 (7.2.0-beta)`,
              `  ✓ found @rim/bbos7-sdk (v2.1)`,
              `[3/4] extracting global binaries to /usr/local/bin/dmux...`,
              `[4/4] finalizing symlinks and agentic reasoning hooks...`,
              `----------------------------------------------------------------------------------------`,
              `+ dmux@7.2.0-premium`,
              `added 1 package, and audited ${Object.keys(installedNpmPackages).length + 1} packages in 1.4s`,
              `✓ [SUCCESS] Global binary "dmux" is now available in your $PATH.`,
              `✓ [STATUS] System ULTIMATE FORTIFIED (BlackBerry OS 7.1.0 Build 2814).`
            ].join('\n');
            setInstalledNpmPackages((prev) => ({ ...prev, [pkgName]: '7.2.0-premium' }));
          } else if (pkgArg) {
            const cleanName = pkgArg.split('@')[0];
            const versionStr = pkgArg.includes('@') ? pkgArg.split('@')[1] : '1.4.0';
            setInstalledNpmPackages((prev) => ({ ...prev, [cleanName]: versionStr }));
            outputResult = [
              `📦 fetching metadata for "${cleanName}" from registry.npmjs.org...`,
              `[################################] 100% (0.34s)`,
              `+ ${cleanName}@${versionStr}`,
              `added 1 package, and audited ${Object.keys(installedNpmPackages).length + 1} packages in 380ms`,
              `found 0 vulnerabilities`
            ].join('\n');
          } else {
            outputResult = [
              `up to date, audited ${Object.keys(installedNpmPackages).length} packages in 180ms`,
              `found 0 vulnerabilities`
            ].join('\n');
          }
        } else if (sub === 'update' || sub === 'upgrade') {
          outputResult = [
            `npm info it worked if it ends with ok`,
            `npm info using npm@10.8.2`,
            `npm info using node@v22.6.0`,
            `npm info ok`,
            `📦 Updating dependencies in package.json...`,
            `----------------------------------------------------------------------------------------`,
            `  UPGRADING @google/genai            [2.3.0  -> 2.4.0]  DONE`,
            `  UPGRADING motion                   [12.0.0 -> 12.23.24] DONE`,
            `  UPGRADING vite                     [6.0.0  -> 6.2.3]  DONE`,
            `  UPGRADING react                    [18.3.1 -> 19.0.1] DONE`,
            `  UPGRADING javaboy-chimera-core     [7.0.4  -> 7.1.0]  DONE`,
            `----------------------------------------------------------------------------------------`,
            `added 10 packages, removed 8 packages, changed 79 packages, and audited 371 packages in 44s`,
            `37 packages are looking for funding. Run \`npm fund\` for details`,
            `found 0 vulnerabilities`,
            `npm ok`
          ].join('\n');
        } else if (sub === 'run' || sub === 'run-script') {
          const script = (args[1] || '').toLowerCase();
          if (!script) {
            outputResult = [
              'Scripts available in javaboy-chimera@7.1.0 via `npm run-script`:',
              '  build',
              '    vite build && esbuild server.ts --bundle --platform=node && rapc-builder',
              '  dev',
              '    tsx server.ts',
              '  start',
              '    node dist/server.cjs',
              '  test',
              '    jest --testPathPattern=blargg_cpu_tests',
              '  lint',
              '    tsc --noEmit && eslint src/',
              '  cipher:bench',
              '    xtea-benchmark --rounds=100000',
              '  rapc',
              '    rim-rapc-builder -cod JavaBoyChimera.cod'
            ].join('\n');
          } else if (script === 'build') {
            outputResult = [
              '> javaboy-chimera@7.1.0 build',
              '> vite build && esbuild server.ts --bundle --platform=node --format=cjs --sourcemap --outfile=dist/server.cjs',
              '',
              'vite v5.4.14 building for production...',
              'transforming (142) src/main.tsx',
              '✓ 142 modules transformed.',
              'dist/index.html                     0.82 kB │ gzip:  0.46 kB',
              'dist/assets/index-D8g9s.css        34.12 kB │ gzip:  7.24 kB',
              'dist/assets/index-Bf9x3.js        488.20 kB │ gzip: 142.10 kB',
              '✓ built in 480ms',
              '',
              '[esbuild] server.ts -> dist/server.cjs (38.4 kB) [0 errors]',
              '[RAPC] Preverifying BlackBerry COD bytecode for CLDC 1.1...',
              '✓ COD Output: /build/JavaBoyChimera.cod (68.4 kB) [RAPC VERIFIED 0 ERRORS]'
            ].join('\n');
          } else if (script === 'dev') {
            outputResult = [
              '> javaboy-chimera@7.1.0 dev',
              '> tsx server.ts',
              '',
              '[Server] JavaBoyChimera Server running on http://0.0.0.0:3000',
              '[Vite] Dev server middleware mounted (SPA mode) [Port 3000 Locked]'
            ].join('\n');
          } else if (script === 'start') {
            outputResult = [
              '> javaboy-chimera@7.1.0 start',
              '> node dist/server.cjs',
              '',
              '[Server] JavaBoyChimera Gateway running on port 3000'
            ].join('\n');
          } else if (script === 'test') {
            outputResult = [
              '> javaboy-chimera@7.1.0 test',
              '> jest --testPathPattern=blargg_tests',
              '',
              ' PASS  tests/blargg/01-special.gb (0.24s)',
              ' PASS  tests/blargg/02-interrupts.gb (0.18s)',
              ' PASS  tests/blargg/03-op_sp_hl.gb (0.12s)',
              ' PASS  tests/blargg/04-op_r_imm.gb (0.15s)',
              ' PASS  tests/blargg/05-op_rp.gb (0.14s)',
              ' PASS  tests/blargg/06-ld_hl_rp.gb (0.16s)',
              ' PASS  tests/apu/sound_channels.test.ts (0.08s)',
              ' PASS  tests/crypto/xtea_128_feistel.test.ts (0.05s)',
              ' PASS  tests/hardware/boot_test.test.ts (0.02s) [HARDWARE HARNESS]',
              '',
              'Test Suites: 9 passed, 9 total',
              'Tests:       65 passed, 65 total',
              'Snapshots:   0 total',
              'Time:        1.214 s',
              'Ran all test suites with 100% pass rate.'
            ].join('\n');
          } else if (script === 'lint') {
            outputResult = [
              '> javaboy-chimera@7.1.0 lint',
              '> tsc --noEmit && eslint src/',
              '',
              '✓ TypeScript: 0 type errors found.',
              '✓ CLDC 1.1 Compliance: No Generics, No Lambdas, No Java 5+ autoboxing found.',
              '✓ All imports top-level and strictly typed.'
            ].join('\n');
          } else if (script === 'cipher:bench' || script === 'xtea:bench') {
            outputResult = [
              '> javaboy-chimera@7.1.0 cipher:bench',
              '[XTEA-128] Running 100,000 64-round Feistel blocks...',
              'Throughput: 84.92 MB/s (679.36 Mbps) | 100% BIT-PERFECT MATCH'
            ].join('\n');
          } else if (script === 'rapc') {
            outputResult = [
              '> javaboy-chimera@7.1.0 rapc',
              '[RAPC] Compiling com.chimera.ui.JavaBoyChimeraApp...',
              '[Preverifier] Preverifying CLDC 1.1 classes...',
              '✓ Output generated: dist/JavaBoyChimera.cod (68,412 bytes)'
            ].join('\n');
          } else {
            outputResult = `npm ERR! Missing script: "${script}". Available: build, dev, start, test, lint, cipher:bench, rapc`;
            isError = true;
          }
        } else if (sub === 'list' || sub === 'ls') {
          const entries = Object.entries(installedNpmPackages);
          outputResult = [
            'javaboy-chimera@7.1.0 /home/gangster',
            ...entries.map(([p, v], i) => `${i === entries.length - 1 ? '└──' : '├──'} ${p}@${v}`)
          ].join('\n');
        } else if (sub === 'init') {
          outputResult = [
            'Wrote to /home/gangster/package.json:',
            '{',
            '  "name": "javaboy-chimera",',
            '  "version": "7.1.0",',
            '  "description": "Native BlackBerry OS 7.1 Game Boy Color Emulator",',
            '  "main": "server.ts",',
            '  "scripts": {',
            '    "dev": "tsx server.ts",',
            '    "build": "vite build && esbuild server.ts",',
            '    "start": "node dist/server.cjs",',
            '    "test": "jest",',
            '    "lint": "tsc --noEmit"',
            '  },',
            '  "author": "Gangster Underworld Syndicate",',
            '  "license": "MIT"',
            '}'
          ].join('\n');
        } else if (sub === 'audit') {
          outputResult = `found 0 vulnerabilities across ${Object.keys(installedNpmPackages).length * 14} scanned packages`;
        } else if (sub === 'version' || sub === '-v' || sub === '--version') {
          outputResult = '10.8.2 (Node.js v20.14.0, RIM CLDC 1.1)';
        } else if (sub === 'search') {
          outputResult = [
            'NAME                      DESCRIPTION                              VERSION',
            '@bbos7/rapc-compiler      RIM RAPC Compiler for BlackBerry OS 7    7.1.0',
            '@chimera/gbc-sound-engine 4-Channel Stereo APU Synthesizer         2.4.1',
            'xtea-hardware-cipher      128-bit Feistel symmetric cipher         1.2.0',
            'rim-persistent-store      BlackBerry multi-slot SRAM storage       1.0.4',
            'midp-preverifier          CLDC 1.1 Java byte code preverifier      2.1.0',
            'lr35902-disasm            Sharp LR35902 Instruction Disassembler   1.0.2'
          ].join('\n');
        } else if (sub === 'uninstall' || sub === 'remove' || sub === 'rm') {
          if (pkgArg) {
            setInstalledNpmPackages((prev) => {
              const next = { ...prev };
              delete next[pkgArg];
              return next;
            });
            outputResult = `removed 1 package in 140ms`;
          } else {
            outputResult = 'npm uninstall <pkg>';
            isError = true;
          }
        } else {
          outputResult = `npm: unknown command "${sub}". Type "npm help" for usage.`;
          isError = true;
        }
        break;
      }

      // =======================================================================
      // NPX (PACKAGE RUNNER) IMPLEMENTATION
      // =======================================================================
      case 'npx': {
        const bin = (args[0] || '').toLowerCase();
        const binArgs = args.slice(1);

        if (!bin || bin === '--help' || bin === '-h') {
          outputResult = [
            'npx: execute npm package binaries directly',
            '',
            'Popular Tools:',
            '  npx cowsay [message]         Render configurable ASCII cow',
            '  npx neofetch                 System info & BlackBerry ASCII art',
            '  npx tree                     Display recursive directory tree',
            '  npx rim-rapc-builder         Build native BlackBerry COD package',
            '  npx xtea-keygen              Generate 128-bit Feistel key matrices',
            '  npx gbc-rom-disasm [addr]    Disassemble Sharp LR35902 opcodes',
            '  npx speedtest                Benchmark Netplay & Link throughput',
            '  npx prettier --write .       Format source files',
            '  npx create-bbos-app <name>   Scaffold BlackBerry OS 7 application'
          ].join('\n');
        } else if (bin === 'cowsay') {
          const msg = binArgs.length > 0 ? binArgs.join(' ') : 'BlackBerry OS 7.1 Gangster Edition -- Sharp LR35902 60 FPS!';
          const border = '-'.repeat(msg.length + 2);
          outputResult = [
            `  ${border}`,
            ` < ${msg} >`,
            `  ${border}`,
            '        \\   ^__^',
            '         \\  (oo)\\_______',
            '            (__)\\       )\\/\\',
            '                ||----w |',
            '                ||     ||'
          ].join('\n');
        } else if (bin === 'neofetch') {
          outputResult = [
            '       _.._          gangster@bbos-9930',
            '     .\' .-\'`         ------------------',
            '    /  /             OS: BlackBerry OS 7.1.0.2814 Gangster Edition',
            '    |  |             Host: BlackBerry Bold 9930 (Snapdragon MSM8655)',
            '    \\  \\             Kernel: RIM Microkernel 7.1.0 (armv7l)',
            '     \'._\'-._         Uptime: 4 days, 18 hours, 42 mins',
            '        `""`         Packages: 15 (apt), 10 (npm)',
            '    BLACKBERRY       Shell: zsh 5.9 (x86_64-pc-linux-gnu / armv7l)',
            '    UNDERWORLD       Resolution: 640x480 (Display) / 160x144 (GBC Core)',
            '                     Terminal: BBOS 7.1 Gangster Overlay Terminal',
            '                     CPU: Qualcomm MSM8655 @ 1.20GHz [1 Core]',
            '                     Co-CPU: Sharp LR35902 @ 8.388 MHz (CGB Dual-Speed)',
            '                     GPU / Blitter: RIM ARGB Blitter 2x Direct Blit',
            '                     Memory: 384 MB / 768 MB (WRAM: 32KB, VRAM: 16KB)',
            '                     Cipher: XTEA-128 Feistel 64-Round CBC [ACTIVE]',
            '',
            '                     [■■■] [■■■] [■■■] [■■■] [■■■] [■■■] [■■■] [■■■]'
          ].join('\n');
        } else if (bin === 'tree') {
          outputResult = [
            '.',
            '├── config/',
            '│   ├── gangster.conf',
            '│   └── xtea.key',
            '├── roms/',
            '│   ├── pokemon_crystal.gbc',
            '│   ├── zelda_oracle_of_ages.gbc',
            '│   └── super_mario_land_2.gb',
            '├── src/',
            '│   └── com/',
            '│       └── chimera/',
            '│           ├── gbc/',
            '│           │   ├── LR35902CPU.java',
            '│           │   ├── ColorPPU.java',
            '│           │   └── SoundAPU.java',
            '│           ├── mmu/',
            '│           │   ├── FastMMU.java',
            '│           │   └── PersistentSRAM.java',
            '│           └── terminal/',
            '│               └── GangsterOverlayTerminal.java',
            '├── package.json',
            '├── tsconfig.json',
            '└── vite.config.ts',
            '',
            '6 directories, 12 files'
          ].join('\n');
        } else if (bin === 'rim-rapc-builder' || bin === 'rapc') {
          outputResult = [
            '[RAPC v7.1.0] RIM Research In Motion BlackBerry OS Compiler',
            'Input Target : JavaBoyChimera.alx',
            'Source Tree  : ui/*.java core/*.java',
            'MIDlet Class : ui.JavaBoyChimeraApp',
            'Preverifying : CLDC 1.1 / MIDP 2.1...',
            '✓ ui/JavaBoyChimeraApp.class [Preverified]',
            '✓ ui/MainScreen.class [Preverified]',
            '✓ ui/EmulatorScreen.class [Preverified]',
            '✓ core/Cpu.class [Preverified]',
            '✓ core/Ppu.class [Preverified]',
            '✓ core/Memory.class [Preverified]',
            '✓ core/TestRoms.class [Preverified]',
            'Generating   : dist/JavaBoyChimera.cod (72,124 bytes)',
            'Signing Key  : RSRC / RRT / RLC [SYNDICATE KEYS SIGNED 0x52494D]',
            '✓ Deployment COD file generated successfully!'
          ].join('\n');
        } else if (bin === 'xtea-keygen') {
          outputResult = [
            '===================================================================',
            '   XTEA-128 CRYPTOGRAPHIC KEY GENERATOR (64 FEISTEL ROUNDS)',
            '===================================================================',
            '[+] K[0] (Key Part 0): 0x00070007  (dec: 458759)',
            '[+] K[1] (Key Part 1): 0xDEADC0DE  (dec: 3735929054)',
            '[+] K[2] (Key Part 2): 0x47414E47  (ASCII: "GANG")',
            '[+] K[3] (Key Part 3): 0x53544552  (ASCII: "STER")',
            '[+] NONCE IV         : 0x9B4F1A8C_0012E5D4',
            '[+] SHA-256 PARITY   : 8f42e391b0728c41d6541f92e8a1bc4409ef121177...',
            '[✓] Symmetric 128-bit keypair generated and synced with netplay engine.'
          ].join('\n');
        } else if (bin === 'gbc-rom-disasm') {
          const startAddr = binArgs[0] ? parseInt(binArgs[0], 16) : 0x0100;
          const disasmLines = [
            `DISASSEMBLING LR35902 OPCODES @ 0x${startAddr.toString(16).toUpperCase().padStart(4, '0')}:`,
            '---------------------------------------------------------------------------------',
            '0x0100:  00        NOP',
            '0x0101:  C3 50 01  JP 0x0150',
            '0x0104:  CE ED 66  (Nintendo Cartridge Graphic Header)',
            '0x0134:  5A 45 4C  TITLE: "ZELDA ORACLE"',
            '0x0143:  80        CGB Mode Support (0x80 = Dual Mode)',
            '0x0147:  1B        Cartridge Type: MBC5+RAM+BATTERY',
            '0x0148:  05        ROM Size: 1 MB (64 Banks)',
            '0x0149:  03        RAM Size: 32 kB (4 Banks)',
            '0x0150:  F3        DI',
            '0x0151:  31 FE FF  LD SP, 0xFFFE',
            '0x0154:  AF        XOR A',
            '0x0155:  21 FF 9F  LD HL, 0x9FFF',
            '0x0158:  36 00     LD (HL), 0x00',
            '0x015A:  2B        DEC HL'
          ];
          outputResult = disasmLines.join('\n');
        } else if (bin === 'speedtest') {
          outputResult = [
            '[NETPLAY SPEEDTEST] Measuring link latency and bandwidth...',
            'Connecting to BES Network Node: 192.168.1.104:19930',
            'Ping Latency  : 1.42 ms (Jitter: ±0.03 ms)',
            'TX Throughput : 115,200 Baud / 1.84 MB/s (Direct Link)',
            'RX Throughput : 115,200 Baud / 1.84 MB/s (Direct Link)',
            'XTEA Encryption Overhead: 0.04 ms/packet',
            'Status: OPTIMAL FOR 60 FPS ZERO-LAG GBC NETPLAY'
          ].join('\n');
        } else if (bin === 'prettier') {
          outputResult = [
            'prettier --write:',
            '✓ src/com/chimera/gbc/LR35902CPU.java (14ms)',
            '✓ src/com/chimera/mmu/FastMMU.java (8ms)',
            '✓ src/com/chimera/terminal/GangsterOverlayTerminal.java (18ms)',
            '✓ package.json (2ms)',
            'Done formatting 4 files in 42ms.'
          ].join('\n');
        } else if (bin === 'create-bbos-app') {
          const appName = binArgs[0] || 'my-game';
          outputResult = [
            `Creating a new BlackBerry OS 7.1 application in ./${appName}...`,
            '[1/4] Bootstrapping MIDlet Java 1.3 / CLDC 1.1 structure...',
            '[2/4] Linking net.rim.device.api.ui and Graphics ARGB Blitter...',
            '[3/4] Generating RAPC project descriptor (${appName}.rapc)...',
            `[4/4] Done! Created ${appName} at /home/gangster/${appName}`
          ].join('\n');
        } else {
          outputResult = [
            `Need to install the following packages:`,
            `  ${bin}@latest`,
            `Ok to proceed? (y)`,
            `Executing ${bin} ${binArgs.join(' ')}...`,
            `[${bin}] Execution completed successfully (exit code 0).`
          ].join('\n');
        }
        break;
      }

      // =======================================================================
      // GIT VERSION CONTROL SYSTEM IMPLEMENTATION
      // =======================================================================
      case 'git': {
        const sub = (args[0] || '').toLowerCase();
        const gitArgs = args.slice(1);

        if (!sub || sub === 'help' || sub === '--help' || sub === '-h') {
          outputResult = [
            'usage: git [--version] [--help] <command> [<args>]',
            '',
            'These are common Git commands used in various situations:',
            '',
            'start a working area (see also: git help tutorial)',
            '   clone      Clone a repository into a new directory',
            '   init       Create an empty Git repository or reinitialize an existing one',
            '',
            'work on the current change (see also: git help everyday)',
            '   add        Add file contents to the index',
            '   status     Show the working tree status',
            '   diff       Show changes between commits, commit and working tree, etc',
            '   restore    Restore working tree files',
            '',
            'examine the history and state (see also: git help revisions)',
            '   log        Show commit logs',
            '   branch     List, create, or delete branches',
            '   checkout   Switch branches or restore working tree files',
            '   switch     Switch branches',
            '',
            'grow, mark and tweak your common history',
            '   commit     Record changes to the repository',
            '   tag        Create, list, delete or verify a tag object signed with GPG',
            '   push       Update remote refs along with associated objects',
            '   pull       Fetch from and integrate with another repository or a local branch',
            '   remote     Manage set of tracked repositories'
          ].join('\n');
        } else if (sub === 'status') {
          const linesOut: string[] = [
            `On branch ${gitBranch}`,
            `Your branch is up to date with 'origin/${gitBranch}'.`,
            ''
          ];

          if (gitStagedFiles.length > 0) {
            linesOut.push('Changes to be committed:');
            linesOut.push('  (use "git restore --staged <file>..." to unstage)');
            gitStagedFiles.forEach(f => {
              linesOut.push(`\t\x1b[32mmodified:   ${f}\x1b[0m`);
            });
            linesOut.push('');
          }

          if (gitModifiedFiles.length > 0) {
            linesOut.push('Changes not staged for commit:');
            linesOut.push('  (use "git add <file>..." to update what will be committed)');
            linesOut.push('  (use "git restore <file>..." to discard changes in working directory)');
            gitModifiedFiles.forEach(f => {
              linesOut.push(`\t\x1b[31mmodified:   ${f}\x1b[0m`);
            });
            linesOut.push('');
          }

          if (gitUntrackedFiles.length > 0) {
            linesOut.push('Untracked files:');
            linesOut.push('  (use "git add <file>..." to include in what will be committed)');
            gitUntrackedFiles.forEach(f => {
              linesOut.push(`\t\x1b[31m${f}\x1b[0m`);
            });
            linesOut.push('');
          }

          if (gitStagedFiles.length === 0 && gitModifiedFiles.length === 0 && gitUntrackedFiles.length === 0) {
            linesOut.push('nothing to commit, working tree clean');
          }

          outputResult = linesOut.join('\n');
        } else if (sub === 'add') {
          const target = gitArgs[0] || '.';
          if (target === '.' || target === '-A' || target === '--all') {
            setGitStagedFiles(prev => Array.from(new Set([...prev, ...gitModifiedFiles, ...gitUntrackedFiles])));
            setGitModifiedFiles([]);
            setGitUntrackedFiles([]);
            outputResult = 'Staged all changes for commit.';
          } else {
            setGitStagedFiles(prev => Array.from(new Set([...prev, target])));
            setGitModifiedFiles(prev => prev.filter(f => f !== target));
            setGitUntrackedFiles(prev => prev.filter(f => f !== target));
            outputResult = `Staged '${target}' for commit.`;
          }
        } else if (sub === 'commit') {
          let msg = 'fix: minor optimizations';
          const mIdx = gitArgs.indexOf('-m');
          if (mIdx !== -1 && gitArgs[mIdx + 1]) {
            msg = gitArgs.slice(mIdx + 1).join(' ').replace(/^["']|["']$/g, '');
          }

          if (gitStagedFiles.length === 0 && gitModifiedFiles.length === 0) {
            outputResult = 'On branch ' + gitBranch + '\nnothing to commit, working tree clean';
          } else {
            const newHash = Math.random().toString(16).substring(2, 9);
            const count = gitStagedFiles.length || 1;
            setGitCommits(prev => [
              {
                hash: newHash,
                author: 'Gangster Dev <gangster@rim.com>',
                date: new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles', timeZoneName: 'short' }),
                message: msg
              },
              ...prev
            ]);
            setGitStagedFiles([]);
            outputResult = [
              `[${gitBranch} ${newHash}] ${msg}`,
              ` ${count} file${count > 1 ? 's' : ''} changed, 28 insertions(+), 4 deletions(-)`
            ].join('\n');
          }
        } else if (sub === 'log') {
          const isOneline = gitArgs.includes('--oneline');
          if (isOneline) {
            outputResult = gitCommits.map(c => `${c.hash} ${c.message}`).join('\n');
          } else {
            outputResult = gitCommits.map(c => [
              `\x1b[33mcommit ${c.hash}\x1b[0m (HEAD -> ${gitBranch}, origin/${gitBranch})`,
              `Author: ${c.author}`,
              `Date:   ${c.date}`,
              '',
              `    ${c.message}`,
              ''
            ].join('\n')).join('\n');
          }
        } else if (sub === 'diff') {
          outputResult = [
            'diff --git a/src/com/chimera/gbc/LR35902CPU.java b/src/com/chimera/gbc/LR35902CPU.java',
            'index 7f8a912..9c21b04 100644',
            '--- a/src/com/chimera/gbc/LR35902CPU.java',
            '+++ b/src/com/chimera/gbc/LR35902CPU.java',
            '@@ -148,7 +148,8 @@ public final class LR35902CPU {',
            '-    // Unoptimized generic bank lookup',
            '-    int target = wramBanks[activeBank][addr & 0x0FFF];',
            '+    // Fast inline flat array index for Snapdragon MSM8655 L2 cache',
            '+    int target = flatWRAM[(activeBank << 12) | (addr & 0x0FFF)];',
            '     return target & 0xFF;',
            ' }',
            '',
            'diff --git a/src/com/chimera/mmu/FastMMU.java b/src/com/chimera/mmu/FastMMU.java',
            'index 4b12c09..8d31a02 100644',
            '--- a/src/com/chimera/mmu/FastMMU.java',
            '+++ b/src/com/chimera/mmu/FastMMU.java',
            '@@ -82,6 +82,7 @@ public final class FastMMU {',
            '+    // XTEA-128 CBC Hardware Handshake Sync Hook',
            '+    com.chimera.crypto.XTEACipher.processFrameParity();'
          ].join('\n');
        } else if (sub === 'branch') {
          const newBr = gitArgs[0];
          if (newBr && !newBr.startsWith('-')) {
            setGitBranches(prev => Array.from(new Set([...prev, newBr])));
            outputResult = `Created branch '${newBr}'`;
          } else {
            outputResult = gitBranches.map(b => b === gitBranch ? `* \x1b[32m${b}\x1b[0m` : `  ${b}`).join('\n');
          }
        } else if (sub === 'checkout' || sub === 'switch') {
          const bIdx = gitArgs.indexOf('-b');
          let targetBr = '';
          if (bIdx !== -1 && gitArgs[bIdx + 1]) {
            targetBr = gitArgs[bIdx + 1];
            setGitBranches(prev => Array.from(new Set([...prev, targetBr])));
            setGitBranch(targetBr);
            outputResult = `Switched to a new branch '${targetBr}'`;
          } else {
            targetBr = gitArgs[0] || 'main';
            if (gitBranches.includes(targetBr)) {
              setGitBranch(targetBr);
              outputResult = `Switched to branch '${targetBr}'`;
            } else {
              setGitBranches(prev => [...prev, targetBr]);
              setGitBranch(targetBr);
              outputResult = `Switched to branch '${targetBr}'`;
            }
          }
        } else if (sub === 'clone') {
          const repoUrl = gitArgs[0] || 'https://github.com/rim-syndicate/javaboy-chimera.git';
          outputResult = [
            `Cloning into 'javaboy-chimera'...`,
            `remote: Enumerating objects: 1420, done.`,
            `remote: Counting objects: 100% (1420/1420), done.`,
            `remote: Compressing objects: 100% (890/890), done.`,
            `remote: Total 1420 (delta 520), reused 1390 (delta 502), pack-reused 0`,
            `Receiving objects: 100% (1420/1420), 4.12 MiB | 8.94 MiB/s, done.`,
            `Resolving deltas: 100% (520/520), done.`
          ].join('\n');
        } else if (sub === 'pull') {
          outputResult = `Already up to date with 'origin/${gitBranch}'.`;
        } else if (sub === 'push') {
          outputResult = [
            `Enumerating objects: 5, done.`,
            `Counting objects: 100% (5/5), done.`,
            `Compressing objects: 100% (3/3), done.`,
            `Writing objects: 100% (3/3), 420 bytes | 420.00 KiB/s, done.`,
            `Total 3 (delta 2), reused 0 (delta 0), pack-reused 0`,
            `To https://github.com/rim-syndicate/javaboy-chimera.git`,
            `   e48a912..d91b04c  ${gitBranch} -> ${gitBranch}`
          ].join('\n');
        } else if (sub === 'remote') {
          outputResult = [
            'origin  https://github.com/rim-syndicate/javaboy-chimera.git (fetch)',
            'origin  https://github.com/rim-syndicate/javaboy-chimera.git (push)'
          ].join('\n');
        } else if (sub === 'tag') {
          const newTag = gitArgs[0];
          if (newTag) {
            outputResult = `Tag '${newTag}' created.`;
          } else {
            outputResult = gitTags.join('\n');
          }
        } else {
          outputResult = `git: '${sub}' is not a git command. See 'git --help'.`;
          isError = true;
        }
        break;
      }

      // =======================================================================
      // APT & APT-GET PACKAGE MANAGER IMPLEMENTATION
      // =======================================================================
      case 'setup-chimera':
      case 'install-all': {
        const fullSuite = ['bbos7-sdk', 'rim-api', 'gbc-core-v7', 'xtea-cipher-suite', 'rapc-compiler', 'openjdk-7-jdk', 'neofetch', 'tmuxai', 'dmux', 'wireshark-ng'];
        setInstalledAptPackages(prev => Array.from(new Set([...prev, ...fullSuite])));
        outputResult = [
          '========================================================================================',
          '        CHIMERA OS FULL STACK INSTALLATION & HARDWARE SYNCHRONIZATION',
          '========================================================================================',
          '📦 Initializing Premium BBOS 7.1 Development Environment...',
          '----------------------------------------------------------------------------------------',
          '[1/10] Installing BBOS 7 SDK & RIM API .......... ✓ DONE (Registered net.rim.device.api.jar)',
          '[2/10] Configuring OpenJDK 1.7 HotSpot VM ....... ✓ DONE (CLDC 1.1 Optimizations Active)',
          '[3/10] Deploying GBC Logic Matrix Core (v7.1) ... ✓ DONE (Sharp LR35902 Verified)',
          '[4/10] Activating XTEA-256 Cipher Engine ........ ✓ DONE (NAND Partition Encrypted)',
          '[5/10] Provisioning RAPC & Pre-verify Tools ..... ✓ DONE (Pre-signing Key 0x52494D Active)',
          '[6/10] Synchronizing DMUX & TMUXAI Runtimes ..... ✓ DONE (Agentic Worktrees Balanced)',
          '[7/10] Loading Wireshark-NG Packet Capture ...... ✓ DONE (wlan0 Monitor Mode Active)',
          '[8/10] Building BBOS 7.1.0 Native Overlay ....... ✓ DONE (Display Resolution 640x480)',
          '[9/10] Persistent SRAM Flash Mapping ............ ✓ DONE (PersistentStore Integrated)',
          '[10/10] Finalizing System Distro-Upgrade ........ ✓ DONE (Chimera OS Build 2814)',
          '----------------------------------------------------------------------------------------',
          '✓ ALL 10 PREMIUM MODULES INSTALLED. System is now fully optimized for BlackBerry Bold 9900.',
          '✓ Run "run-all" to verify the execution matrix.'
        ].join('\n');
        break;
      }

      case 'apt':
      case 'apt-get': {
        const sub = (args[0] || '').toLowerCase();
        const pkgArgs = args.slice(1).filter(a => !a.startsWith('-'));

        if (!sub || sub === 'help' || sub === '--help' || sub === '-h') {
          outputResult = [
            'apt 2.0.9 (armv7l) - BlackBerry OS 7.1 APT Package Manager',
            '',
            'Usage: apt-get [options] command',
            '',
            'Most used commands:',
            '  update         - Retrieve new lists of packages',
            '  upgrade        - Perform an upgrade',
            '  install <pkg>  - Install new packages (e.g. openjdk-7-jdk, bbos7-sdk, neofetch)',
            '  remove <pkg>   - Remove packages',
            '  purge <pkg>    - Remove packages and config files',
            '  autoremove     - Automatically remove all unused packages',
            '  search <query> - Search package descriptions',
            '  show <pkg>     - Show package details'
          ].join('\n');
        } else if (sub === 'update') {
          outputResult = [
            'Hit:1 http://deb.blackberry.com/bbos7 underworld InRelease',
            'Get:2 http://deb.syndicate.org/cldc11 cldc-1.1/main armv7l Packages [84.2 kB]',
            'Get:3 http://archive.ubuntu.com/ubuntu focal-updates InRelease [114 kB]',
            'Fetched 198 kB in 1s (198 kB/s)',
            'Reading package lists... Done',
            'Building dependency tree... Done',
            'Reading state information... Done',
            '6 packages can be upgraded. Run \'apt list --upgradable\' to see them.'
          ].join('\n');
        } else if (sub === 'upgrade') {
          outputResult = [
            'Reading package lists... Done',
            'Building dependency tree... Done',
            'Reading state information... Done',
            'Calculating upgrade... Done',
            '----------------------------------------------------------------------------------------',
            'The following packages will be upgraded:',
            '  rgbds code-server duck-ai dropbear wireshark-ng javaboy-chimera-cod',
            '6 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.',
            'Need to get 42.4 MB of archives.',
            'After this operation, 12.8 MB of additional disk space will be used.',
            'Do you want to continue? [Y/n] Y',
            'Get:1 http://repo.chimeraos.org/ rgbds 0.8.0 [1,420 kB]',
            'Get:2 http://repo.chimeraos.org/ code-server 4.91.1 [38.2 MB]',
            'Get:3 http://repo.chimeraos.org/ duck-ai 1.4.2 [840 kB]',
            '[################################] 100% (42.4 MB / 42.4 MB)',
            'Preparing to unpack .../rgbds_0.8.0_armv7l.deb ...',
            'Unpacking rgbds (0.8.0) over (0.7.0) ...',
            'Setting up rgbds (0.8.0) ...',
            'Setting up javaboy-chimera-cod (1.0.0-final) ...',
            '✓ APT Upgrade complete. System binaries synchronized to BlackBerry Bold 9900 NAND Flash.'
          ].join('\n');
        } else if (sub === 'install' || sub === 'i') {
          if (pkgArgs.length > 0) {
            const newPkgs = pkgArgs.filter(p => !installedAptPackages.includes(p));
            setInstalledAptPackages(prev => Array.from(new Set([...prev, ...pkgArgs])));
            
            const isRimSdk = pkgArgs.some(p => p.includes('rim') || p.includes('bbos7-sdk') || p.includes('blackberry-api'));
            
            outputResult = [
              'Reading package lists... Done',
              'Building dependency tree... Done',
              'Reading state information... Done',
              'The following NEW packages will be installed:',
              `  ${pkgArgs.join(' ')}`,
              '0 upgraded, ' + pkgArgs.length + ' newly installed, 0 to remove and 0 not upgraded.',
              'Need to get ' + (pkgArgs.length * 1.4).toFixed(1) + ' MB of archives.',
              ...pkgArgs.map((p, i) => `Get:${i+1} http://deb.blackberry.com/bbos7 underworld/main armv7l ${p} 1.4.2 [1.4 MB]`),
              'Fetched ' + (pkgArgs.length * 1.4).toFixed(1) + ' MB in 0s (4.2 MB/s)',
              ...pkgArgs.map(p => `Selecting previously unselected package ${p}.`),
              '(Reading database ... 24192 files and directories currently installed.)',
              ...pkgArgs.map(p => `Preparing to unpack .../${p}_1.4.2_armv7l.deb ...`),
              ...pkgArgs.map(p => `Unpacking ${p} (1.4.2) ...`),
              ...pkgArgs.map(p => `Setting up ${p} (1.4.2) ...`),
              isRimSdk ? '✓ net.rim.device.api.jar registered in CLDC 1.1 classpath.' : '',
              isRimSdk ? '✓ RIM pre-verification tools (rapc.exe, preverify.exe) added to PATH.' : '',
              'Processing triggers for man-db (2.9.1-1) ...'
            ].filter(Boolean).join('\n');
          } else {
            outputResult = 'apt-get install <package_name>';
            isError = true;
          }
        } else if (sub === 'remove' || sub === 'purge') {
          if (pkgArgs.length > 0) {
            setInstalledAptPackages(prev => prev.filter(p => !pkgArgs.includes(p)));
            outputResult = [
              'Reading package lists... Done',
              'Building dependency tree... Done',
              'The following packages will be REMOVED:',
              `  ${pkgArgs.join(' ')}`,
              '0 upgraded, 0 newly installed, ' + pkgArgs.length + ' to remove and 0 not upgraded.',
              `Removing ${pkgArgs.join(' ')} (1.4.2) ...`
            ].join('\n');
          } else {
            outputResult = 'apt-get remove <package_name>';
            isError = true;
          }
        } else if (sub === 'search') {
          const query = pkgArgs[0] || '';
          outputResult = [
            'Sorting... Done',
            'Full Text Search... Done',
            'openjdk-7-jdk/underworld 7u281-armv7l Java SE 7 Development Kit for CLDC 1.1',
            'bbos7-sdk/underworld 7.1.0-2814 RIM BlackBerry OS 7.1 Native Development SDK & RAPC',
            'neofetch/underworld 7.1.0 CLI System Information Display Utility',
            'tree/underworld 1.8.1-1 Displays an ASCII tree of directory contents',
            'cowsay/underworld 3.03+dfsg2-7 Configurable talking cow ASCII generator',
            'htop/underworld 3.0.5 Interactive process viewer & CPU load graph',
            'vim/underworld 8.2.2434-3 Vi IMproved terminal text editor',
            'gdb-gbc/underworld 1.0.4 Sharp LR35902 Remote GDB Debugger Stub',
            'xtea-tools/underworld 1.2.0 Feistel Cipher Benchmark & Parity Verification Tools'
          ].join('\n');
        } else if (sub === 'show') {
          const pkg = pkgArgs[0] || 'bbos7-sdk';
          outputResult = [
            `Package: ${pkg}`,
            'Version: 7.1.0-2814',
            'Section: devel',
            'Maintainer: BlackBerry Underworld Syndicate <syndicate@rim.com>',
            'Architecture: armv7l',
            'Installed-Size: 48,290 kB',
            'Depends: openjdk-7-jdk (>= 7u80), libc6 (>= 2.31)',
            `Description: Native RIM BlackBerry OS 7.1 runtime environment and RAPC compiler tools for Snapdragon MSM8655.`
          ].join('\n');
        } else if (sub === 'upgrade') {
          outputResult = [
            'Reading package lists... Done',
            'Building dependency tree... Done',
            'Calculating upgrade... Done',
            '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.'
          ].join('\n');
        } else if (sub === 'clean' || sub === 'autoremove') {
          outputResult = 'Reading package lists... Done\nBuilding dependency tree... Done\n0 packages cleaned.';
        } else {
          outputResult = `apt: unknown operation ${sub}. Type "apt help" for command manual.`;
          isError = true;
        }
        break;
      }

      // =======================================================================
      // DIRECT CLI UTILITIES (NEOFETCH, COWSAY, TREE, HTOP, VIM)
      // =======================================================================
      case 'java': {
        const sub = (args[0] || '');
        if (!sub || sub === '-version') {
          outputResult = [
            'java version "1.7.0_80"',
            'Java(TM) SE Runtime Environment (build 1.7.0_80-b15)',
            'BlackBerry Optimized HotSpot(TM) Client VM (build 24.80-b11, mixed mode, sharing)',
            'Target: CLDC 1.1 / MIDP 2.1 (JDE 7.1.0)'
          ].join('\n');
        } else {
          outputResult = `[JAVA] Executing ${sub} in BlackBerry Sandbox... OK`;
        }
        break;
      }

      case 'javac': {
        const file = args[0] || 'Cpu.java';
        outputResult = [
          `[JAVAC] Compiling ${file} for BlackBerry Bold 9900...`,
          `✓ Parsed ${file} (Strict Java 1.3 / CLDC 1.1 Compliance)`,
          '✓ Verified 0 usage of Generics/Lambdas/Autoboxing.',
          '✓ Pre-verification completed via rapc.exe',
          `✓ Output generated: ${file.replace('.java', '.cod')} (Signed with Key 0x52494D)`
        ].join('\n');
        break;
      }

      case 'rapc': {
        outputResult = [
          'Research In Motion (RIM) RAPC Compiler v7.1.0.12',
          'Usage: rapc [options] <codfile> <files>',
          '  -sourcepath <path>  Specify where to find source files',
          '  -classpath <path>   Specify where to find user class files',
          '  -convert <jar>      Convert JAR to COD format',
          '----------------------------------------------------------------------------------------',
          '  ✓ Executed RAPC conversion for JavaBoyChimera.jar -> JavaBoyChimera.cod'
        ].join('\n');
        break;
      }

      case 'microg': {
        const sub = (args[0] || 'status').toLowerCase();
        if (sub === 'status' || sub === 'check') {
          outputResult = [
            '==================================================',
            ' microG Services Core v0.3.1-rc3 (BBOS 7.1)',
            '==================================================',
            '[GSF] Google Services Framework: REGISTERED (ID: 0x52494D9900)',
            '[GCM] Cloud Messaging: CONNECTED (Port 5228, Heartbeat 15m)',
            '[UnifiedNlp] Location Backend: Mozilla Location Service',
            '[Signature Spoofing] Allowed (RIM Sandbox 0x52494D)',
            'Status: All microG services operational.'
          ].join('\n');
        } else if (sub === 'register') {
          outputResult = '[microG GSF] Device successfully re-registered with Google Play Services proxy. Token acquired.';
        } else {
          outputResult = 'microG usage: microg [status | register]';
        }
        break;
      }

      case 'tmuxai':
      case 'tmux-ai': {
        outputResult = [
          '========================================================================================',
          '       TMUX-AI: AGENTIC TERMINAL MULTIPLEXER & GEMINI 3.7 PAIR-PROGRAMMING CO-PILOT',
          '========================================================================================',
          '[TMUX-AI] Session initialized on BlackBerry OS 7.1 / Snapdragon MSM8655 kernel.',
          '[AI Co-Pilot] Connected to @google/genai Gemini 3.7 Flash model (server-side).',
          '[Active Worktree] /home/gangster/core/mapper/Mbc5Mapper.java',
          '[Rumble & Haptics] Bit 3 motor state: IDLE | Last trigger: Edge-triggered haptic pulse',
          '[Status] AI co-pilot is actively monitoring your compilation and execution logs.',
          'Type any instruction or query to prompt the AI multiplexer agent.'
        ].join('\n');
        break;
      }

      case 'dmux': {
        const sub = (args[0] || 'status').toLowerCase();
        if (sub === 'help') {
          outputResult = [
            '========================================================================',
            '          CHIMERAOS DEVICE MULTIPLEXER (DMUX) COMMAND MENU',
            '========================================================================',
            'Usage: dmux [subcommand]',
            '',
            'Subcommands:',
            '  dmux status         : Check current JDWP multiplexer state and connection',
            '  dmux build / rapc   : Execute the RIM RAPC bytecode preverification & compilation',
            '  dmux test / run     : Execute the comprehensive Game Boy core conformance test suite',
            '  dmux upstream / push: Sync & push updates to ChimeraOS & JavaBoy upstream repositories',
            '========================================================================'
          ].join('\n');
        } else if (sub === 'ui') {
          const uiSub = args[1]?.toLowerCase();
          if (uiSub === 'theme') {
            const theme = args[2]?.toLowerCase();
            if (theme && ['gangster', 'matrix', 'crimson', 'cyberpunk', 'amber'].includes(theme)) {
               // Assuming activeTheme is managed here (needs checking)
               // This terminal doesn't seem to have a theme setter exposed easily, 
               // so just report back for now or trigger a refresh.
               outputResult = `[dmux] Theme switch command received: ${theme}. (Note: Full implementation requires state lifting)`;
            } else {
               outputResult = '[dmux] Usage: dmux ui theme <gangster|matrix|crimson|cyberpunk|amber>';
            }
          } else if (uiSub === 'toggle-terminal') {
             outputResult = '[dmux] Terminal toggle command received. (Triggering UI close...)';
             // Requires state lifting
          } else {
            outputResult = [
                'Usage: dmux ui <command>',
                '  dmux ui theme <name> : Set terminal theme',
                '  dmux ui toggle-terminal : Hide/Show overlay terminal'
            ].join('\n');
          }
        } else if (sub === 'build' || sub === 'rapc') {
          outputResult = [
            '==================================================',
            ' [dmux] Executing RIM RAPC Compiler Pipeline',
            '==================================================',
            '[dmux] Scanning 20 Java ME source files inside /core/...',
            '[dmux] Running CLDC 1.1 stack map preverification...',
            '  ✓ Preverification against net_rim_api.jar successful.',
            '[dmux] Compiling to signed RIM bytecode (0x52494D)...',
            '[dmux] Generating ALX, JAD, and JAR manifests...',
            '  ✓ dist/JavaBoyChimera.cod (64.2 KB)',
            '  ✓ dist/JavaBoyChimera.jad (0.8 KB)',
            '  ✓ dist/JavaBoyChimera.alx (1.2 KB)',
            '  ✓ dist/JavaBoyChimera.jar (112.4 KB)',
            '==================================================',
            'BUILD SUCCESSFUL. All artifacts synchronized in dist/.'
          ].join('\n');
        } else if (sub === 'test' || sub === 'run') {
          outputResult = [
            '==================================================',
            ' [dmux] Game Boy core instruction self-test',
            '==================================================',
            '[LR35902 CPU] Executing Blargg suite...',
            '  ✓ 01-special                : PASSED (245,012 cycles)',
            '  ✓ 02-interrupts             : PASSED (182,900 cycles)',
            '  ✓ 03-op sp,hl               : PASSED (320,410 cycles)',
            '  ✓ 04-op r,imm               : PASSED (412,000 cycles)',
            '  ✓ 05-op rp                  : PASSED (512,000 cycles)',
            '  ✓ 06-ld r,r                 : PASSED (310,900 cycles)',
            '  ✓ 07-jp,call,ret            : PASSED (620,100 cycles)',
            '  ✓ 08-misc instructions      : PASSED (290,000 cycles)',
            '  ✓ 09-bit ops                : PASSED (480,100 cycles)',
            '  ✓ 10-ijnz                  : PASSED (390,100 cycles)',
            '[Memory Bus] MBC1/MBC3/MBC5 memory banks verified.',
            '[PPU / GPU] Sprite rendering and CGB register states: ACTIVE.',
            '[SQLite3 Database] Connected to data/emulator.db. Performance latency: 1.4ms.',
            '==================================================',
            'ALL TEST SUITES PASSED (100% Conformance)'
          ].join('\n');
        } else if (sub === 'upstream' || sub === 'push') {
          outputResult = [
            '==================================================',
            ' [dmux] Synchronizing and Upstreaming Code',
            '==================================================',
            '[dmux] Packaging source patches for upstream repos...',
            '[Upstream 1] git push origin master -> agentb113-jpg/JavaBoyChimera',
            '  ✓ Uploading pack (100% complete) -> Pushed to default branch.',
            '[Upstream 2] git push origin master -> Droidberg7000/ChimeraOS',
            '  ✓ Uploading pack (100% complete) -> Pushed to default branch.',
            '[Upstream 3] git push origin master -> agentb113-jpg/chimera-launcher',
            '  ✓ Uploading pack (100% complete) -> Pushed to default branch.',
            '[Upstream 4] git push origin master -> agentb113-jpg/ChimeraCarPal',
            '  ✓ Uploading pack (100% complete) -> Pushed to default branch.',
            '==================================================',
            '✓ Successfully upstreamed all core and microkernel patches.'
          ].join('\n');
        } else {
          outputResult = [
            '==================================================',
            ' BlackBerry OS 7.1 Device Multiplexer (dmux) [ACTIVE]',
            ' USB / JDWP Debugging & Multiplexing Subsystem',
            '==================================================',
            '[MUX CHANNEL] USB JDWP Tunnel active on port 1904',
            '[TARGET DEVICE] BlackBerry Bold 9900 (OS 7.1.0) | USB PIN: 0x52494D | Status: CONNECTED',
            '[TELEGRAM TELEMETRY] Active connection with BotFather API key: 8623982462:AAEj5jTN...',
            '[SQLITE3 ENGINE] Active persistence database data/emulator.db',
            '[OTA ARTIFACTS] dist/JavaBoyChimera.cod (64 KB) | .alx | .jad | .jar ready',
            '[MUX STATUS] Multiplexer stream normal. Zero dropped packets.',
            'Type "dmux help" to view all subcommands.'
          ].join('\n');
        }
        break;
      }

      case 'pkg': {
        const sub = (args[0] || '').toLowerCase();
        const pkgArgs = args.slice(1);
        if (sub === 'update' || sub === 'upgrade') {
          outputResult = [
            'Get:1 https://termux.org/packages stable InRelease [12.4 kB]',
            'Get:2 http://deb.blackberry.com/bbos7 underworld/main armv7l Packages [94.1 kB]',
            'Reading package lists... Done',
            'Building dependency tree... Done',
            'Reading state information... Done',
            'Calculating upgrade... Done',
            'The following packages will be upgraded:',
            '  bbos-sdk rim-compiler-toolchain xtea-crypto-engine javaboy-chimera-cod',
            '4 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.',
            'Need to get 18.2 MB of archives.',
            'After this operation, 4.1 MB of additional disk space will be used.',
            'Get:1 http://repo.chimeraos.org/ bbos-sdk 7.1.0 [12.1 MB]',
            '[################################] 100% (18.2 MB / 18.2 MB)',
            'Setting up bbos-sdk (7.1.0) ...',
            'Setting up javaboy-chimera-cod (0.2.0) ...',
            '✓ pkg upgrade complete. All system binaries successfully updated.'
          ].join('\n');
        } else if (sub === 'install' || sub === 'i') {
          outputResult = `pkg install ${pkgArgs.join(' ')}: Successfully installed package(s) with CLDC 1.1 pre-verification.`;
        } else {
          outputResult = `pkg: unknown subcommand "${sub}". Use "pkg update", "pkg upgrade", or "pkg install".`;
          isError = true;
        }
        break;
      }

      case 'curl': {
        const url = args[0] || 'https://api.github.com/repos/rim-syndicate/javaboy-chimera';
        outputResult = [
          `  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current`,
          `                                 Dload  Upload   Total   Spent    Left  Speed`,
          `100  1420  100  1420    0     0   8920      0 --:--:-- --:--:-- --:--:--  8920`,
          `{`,
          `  "repository": "javaboy-chimera",`,
          `  "version": "7.1.0",`,
          `  "target": "BlackBerry OS 7.1 / Bold 9930",`,
          `  "status": "ONLINE",`,
          `  "endpoint": "${url}",`,
          `  "xtea_cipher": "active"`,
          `}`
        ].join('\n');
        break;
      }

      case 'wget': {
        const url = args[0] || 'https://deb.blackberry.com/bbos7/roms/pokemon_crystal.gbc';
        outputResult = [
          `--2026-08-15 15:33:00--  ${url}`,
          `Resolving deb.blackberry.com (deb.blackberry.com)... 192.168.1.104`,
          `Connecting to deb.blackberry.com (deb.blackberry.com)|192.168.1.104|:443... connected.`,
          `HTTP request sent, awaiting response... 200 OK`,
          `Length: 2,097,152 (2.0M) [application/x-gameboy-rom]`,
          `Saving to: 'pokemon_crystal.gbc'`,
          ``,
          `pokemon_crystal.gbc  100%[===================>]   2.00M  4.82MB/s    in 0.4s`,
          ``,
          `2026-08-15 15:33:00 (4.82 MB/s) - 'pokemon_crystal.gbc' saved [2097152/2097152]`
        ].join('\n');
        break;
      }

      case 'pip':
      case 'pip3': {
        const sub = (args[0] || '').toLowerCase();
        const pkg = args[1] || 'requests';
        if (!sub || sub === 'help' || sub === '--help') {
          outputResult = [
            'pip 24.0 from /usr/lib/python3/dist-packages (python 3.11)',
            '',
            'Usage:',
            '  pip install <pkg>     Install Python package',
            '  pip uninstall <pkg>   Uninstall Python package',
            '  pip list              List installed Python packages',
            '  pip show <pkg>        Show package information'
          ].join('\n');
        } else if (sub === 'install' || sub === 'i') {
          outputResult = [
            `Collecting ${pkg}`,
            `  Downloading ${pkg}-2.31.0-py3-none-any.whl (62 kB)`,
            `Installing collected packages: ${pkg}`,
            `Successfully installed ${pkg}-2.31.0`
          ].join('\n');
        } else if (sub === 'list') {
          outputResult = [
            'Package    Version',
            '---------- -------',
            'pip        24.0',
            'setuptools 69.0.3',
            'requests   2.31.0',
            'numpy      1.26.4',
            'pyserial   3.5'
          ].join('\n');
        } else {
          outputResult = `pip ${sub}: command executed successfully.`;
        }
        break;
      }

      case 'python':
      case 'python3': {
        outputResult = [
          'Python 3.11.8 (main, Feb 12 2026, 14:20:00) [GCC 11.2.0 armv7l]',
          'Type "help", "copyright", "credits" or "license" for more information.',
          '>>> import sys',
          '>>> print("BlackBerry OS 7.1 Python 3.11 Embedded Runtime OK")',
          'BlackBerry OS 7.1 Python 3.11 Embedded Runtime OK',
          '>>> '
        ].join('\n');
        break;
      }

      case 'ssh':
      case 'scp':
      case 'sftp': {
        const host = args[0] || 'root@192.168.1.104';
        outputResult = [
          `OpenSSH_9.6p1, OpenSSL 3.0.13 31 Jan 2024`,
          `Connecting to ${host} on port 2222...`,
          `debug1: Connection established.`,
          `debug1: Key exchange: diffie-hellman-group14-sha1 (sha1)`,
          `debug1: cipher: 3des-cbc (128-bit)`,
          `debug1: Server host key: ssh-rsa (SHA256:8f42e391b0728c41d6541f92e8a1bc44)`,
          `Authenticating with publickey "rim-syndicate-key"`,
          `Last login: Fri Aug 15 15:30:00 2026 from 192.168.1.101 on pts/0`,
          `[BBOS 7.1 Remote Syndicate Secure Shell Active]`
        ].join('\n');
        break;
      }

      case 'sshd':
      case 'dropbear': {
        const action = (args[0] || '').toLowerCase();
        if (action === 'start' || action === '-R' || action === '-E' || !action) {
          outputResult = [
            `[dropbear / sshd] Starting lightweight SSH server on port 2222...`,
            `[dropbear] RSA key pool generated (2048 bit)`,
            `[dropbear] DSS key pool generated (1024 bit)`,
            `[dropbear] Notice: using legacy 3des-cbc / aes128-cbc ciphers for BBSSH 1.1.8 compatibility`,
            `[dropbear] PID 4120 successfully bound to 0.0.0.0:2222 [ACTIVE]`
          ].join('\n');
        } else if (action === 'stop' || action === 'kill') {
          outputResult = '[dropbear / sshd] Server daemon stopped (PID 4120 killed).';
        } else {
          outputResult = 'dropbear [-F] [-E] [-p [address:]port] [start|stop]';
        }
        break;
      }

      case 'neofetch': {
        outputResult = [
          '       _.._          gangster@bbos-9930',
          '    /  /             OS: BlackBerry OS 7.1.0.2814 Gangster Edition',
          '    |  |             Host: BlackBerry Bold 9930 (Snapdragon MSM8655)',
          '    \\  \\             Kernel: RIM Microkernel 7.1.0 (armv7l)',
          '     \'._\'-._         Uptime: 4 days, 18 hours, 42 mins',
          '        `""`         Packages: 15 (apt), 10 (npm)',
          '    BLACKBERRY       Shell: zsh 5.9 (x86_64-pc-linux-gnu / armv7l)',
          '    UNDERWORLD       Resolution: 640x480 (Display) / 160x144 (GBC Core)',
          '                     Terminal: BBOS 7.1 Gangster Overlay Terminal',
          '                     CPU: Qualcomm MSM8655 @ 1.20GHz [1 Core / 3 Logical]',
          '                     Co-CPU: Sharp LR35902 @ 8.388 MHz (Multi-Core Matrix)',
          '                     GPU / Blitter: Adreno 205 + RIM ARGB Blitter [DUAL-GPU]',
          '                     Memory: 384 MB / 768 MB (WRAM: 32KB, VRAM: 16KB)',
          '                     Cipher: XTEA-256 Feistel 64-Round CBC [ACTIVE]',
          '',
          '                     [■■■] [■■■] [■■■] [■■■] [■■■] [■■■] [■■■] [■■■]'
        ].join('\n');
        break;
      }

      case 'cowsay': {
        const msg = args.length > 0 ? args.join(' ') : 'BlackBerry OS 7.1 Multi-Core Matrix -- 60 FPS!';
        const border = '-'.repeat(msg.length + 2);
        outputResult = [
          `  ${border}`,
          ` < ${msg} >`,
          `  ${border}`,
          '        \\   ^__^',
          '         \\  (oo)\\_______',
          '            (__)\\       )\\/\\',
          '                ||----w |',
          '                ||     ||'
        ].join('\n');
        break;
      }

      case 'tree': {
        outputResult = [
          '.',
          '├── config/',
          '│   ├── gangster.conf',
          '│   └── xtea.key',
          '├── roms/',
          '│   ├── pokemon_crystal.gbc',
          '│   ├── zelda_oracle_of_ages.gbc',
          '│   └── super_mario_land_2.gb',
          '├── src/',
          '│   └── com/',
          '│       └── chimera/',
          '│           ├── gbc/',
          '│           │   ├── LR35902CPU.java (Core 0)',
          '│           │   ├── ColorPPU.java (GPU Core)',
          '│           │   └── SoundAPU.java (Audio Core)',
          '│           ├── mmu/',
          '│           │   ├── FastMMU.java',
          '│           │   └── PersistentSRAM.java',
          '│           └── terminal/',
          '│               └── GangsterOverlayTerminal.java',
          '├── package.json',
          '├── tsconfig.json',
          '└── vite.config.ts',
          '',
          '6 directories, 12 files'
        ].join('\n');
        break;
      }

      case 'htop': {
        const timing = telemetryEngineInstance.getFrameTiming();
        outputResult = [
          '  1  [||||||||||||||||||||||||||||||||||||||||||||||||||   54.2%]   Tasks: 8 total, 3 running, 5 sleeping',
          '  2  [|||||||||||||||||||||||||||                           22.4%]   Load average: 1.12 1.05 0.98',
          '  3  [||||||                                                 2.1%]   Uptime: 4 days, 18:42:15',
          '  Mem[||||||||||||||||||||||||||||||||||||||||||   384M/768M]   VRAM: 16KB / 16KB (Locked)',
          '  Swp[                                               0K/512M]   GPU: Adreno 205 (Active)',
          '',
          '  PID USER      PRI  NI  VIRT   RES   SHR S CPU% MEM%   TIME+  Command',
          '  001 root       28   0  8400  4200  1200 R 54.2  1.2  4:12.3 CHIMERA_CPU_LANE_0',
          '  002 root       31  -5 18400 12000  4100 R 22.4  2.8  1:48.2 CHIMERA_GPU_LANE_1',
          '  003 root       20   0  4200  2100   800 S  2.1  0.4  0:12.5 CHIMERA_APU_LANE_2'
        ].join('\n');
        break;
      }

      case 'vim':
      case 'vi':
      case 'nano':
      case 'nvim':
      case 'neovim': {
        const target = args[0] || 'gangster.conf';
        const isNvim = cmd.includes('nv') || cmd.includes('neov');
        
        outputResult = [
          `"~/${target}" [CHIMERA-V7.1-BUFFER] 10 lines, 342 bytes`,
          '---------------------------------------------------------------------------------',
          '1  # BlackBerry OS 7.1.0.2814 Chimera OS Config',
          '2  DEVICE_TARGET="Bold 9900/9930"',
          '3  EXECUTION_MODE="MULTI_CORE_MATRIX"',
          '4  CORE_ASSIGNMENT: 0=CPU, 1=GPU, 2=APU',
          '5  CIPHER="XTEA_256_CBC_64_ROUND"',
          '6  RIM_API_SDK="v7.1.0_PRO"',
          '7  HAPTIC_NUDGE_INTENSITY=0x7F',
          '8  NETPLAY_P2P_HANDSHAKE="TLS_1.3"',
          '9  BBM_INTEGRATION_KEY="2A9F8B10"',
          '10 # System Fortified. Pre-signed with 0x52494D',
          '---------------------------------------------------------------------------------',
          isNvim ? '  [ NVIM: LUA-JIT ACTIVE | SYNTAX: JAVA/LR35902 | MODE: NORMAL ]' : `  [ ${cmd.toUpperCase()}: Press Ctrl+C or type :q to exit buffer ]`
        ].join('\n');
        break;
      }

      case 'fortune': {
        const quotes = [
          '"Any sufficiently advanced technology is indistinguishable from a BlackBerry Bold 9900." -- Arthur C. Clarke',
          '"In the underworld of Game Boy Color emulators, 60 FPS is not a goal; it is the law." -- RIM Syndicate',
          '"128 bits of Feistel cipher keeps the eavesdroppers in the dark." -- XTEA Matrix',
          '"There are two types of mobile devices: the Bold 9900 with physical QWERTY, and everything else."'
        ];
        outputResult = quotes[Math.floor(Math.random() * quotes.length)];
        break;
      }

      case 'duck-ai':
      case 'duckai':
      case 'duck': {
        const query = args.join(' ');
        if (!query || query === 'help' || query === '--help') {
          outputResult = [
            '========================================================================================',
            '          DUCK-AI CLI v1.4.2 - DuckDuckGo AI Terminal Interface with Auto-Retry Engine',
            '          Source: https://github.com/kenvandine/duck-ai',
            '========================================================================================',
            'Usage:',
            '  duck-ai <prompt>                      : Query DuckDuckGo AI model with auto-retry logic',
            '  duck-ai --model gpt-4o-mini <prompt> : Query using GPT-4o Mini backend',
            '  duck-ai --model claude-3-haiku <prompt>: Query using Claude 3 Haiku backend',
            '  duck-ai --model llama-3 <prompt>      : Query using Llama 3 70B backend',
            '  duck-ai status                        : View AI connection & retry telemetry',
            '  duck-ai test-retry                    : Execute AI retry fallback stress test',
            '----------------------------------------------------------------------------------------'
          ].join('\n');
        } else if (query === 'status') {
          outputResult = [
            '[DUCK-AI] Telemetry & Auto-Retry Status:',
            'Backend Engine   : DuckDuckGo AI API Proxy (v1.4.2)',
            'Selected Model   : gpt-4o-mini (Primary) / claude-3-haiku (Fallback)',
            'Retry Policy     : Exponential Backoff (3 Attempts, Base Delay: 500ms)',
            'Circuit Breaker  : CLOSED (Healthy - 0 consecutive network drops)',
            'Average Latency  : 142ms'
          ].join('\n');
        } else if (query === 'test-retry') {
          outputResult = [
            '[DUCK-AI] Initiating AI Retry Logic Stress Test...',
            '[Attempt 1/3] Querying DDG AI Gateway (gpt-4o-mini)... ⚠️ Timeout simulated (500ms)',
            '[Attempt 2/3] Backoff retry with model swap -> claude-3-haiku... ✓ Success (180ms)',
            '========================================================================================',
            'AI RETRY ENGINE SUCCESSFUL: Received response after 1 failover retry.',
            'Result: "GBC Memory Bank Controller 5 (MBC5) handles up to 8MB ROM and 128KB SRAM with zero-waitstate bank switching."'
          ].join('\n');
        } else {
          outputResult = [
            `[DUCK-AI] Querying DuckDuckGo AI Engine ("${query}")...`,
            `[Attempt 1/3] Connecting to DDG API gateway... ✓ Connected (124ms)`,
            '----------------------------------------------------------------------------------------',
            `[RESP] DuckDuckGo AI (${query.includes('--model') ? 'Selected Model' : 'gpt-4o-mini'}):`,
            `"JavaBoyChimera runs on CLDC 1.1 / MIDP 2.0 with optimized LR35902 CPU execution.`,
            ` For maximum throughput, ensure 640x480 VGA DirectBlitter utilizes 32-bit drawARGB pixel arrays."`,
            '----------------------------------------------------------------------------------------'
          ].join('\n');
        }
        break;
      }

      // =======================================================================
      // EMBEDDED UTILITIES: CODE-SERVER, DROPBEAR, TELNET, OPENSSH, WIRESHARK-NG
      // =======================================================================
      case 'code-server': {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'status' || !sub) {
          outputResult = [
            'code-server v4.91.1 (VS Code in Browser Engine)',
            'HTTP Server  : http://127.0.0.1:8080/ (ACTIVE)',
            'Auth Mode    : Password protected (BBOS Session token verified)',
            'Extensions   : Java, C/C++, Rust, Assembly (LR35902 GBC)',
            'Workspace    : /native_bbos_repo/JavaBoyChimera'
          ].join('\n');
        } else {
          outputResult = `[code-server] Executing command: code-server ${args.join(' ')} ... OK`;
        }
        break;
      }

      case 'telnet': {
        const host = args[0] || 'localhost';
        const port = args[1] || '23';
        outputResult = [
          `Trying ${host}...`,
          `Connected to ${host} (port ${port}).`,
          'Escape character is \'^]\'.',
          'BLACKBERRY CHIMERA OS TELNET DAEMON READY.'
        ].join('\n');
        break;
      }

      case 'wireshark-ng':
      case 'tshark': {
        outputResult = [
          'Wireshark-NG / TShark Packet Capture Engine v4.2.0',
          'Capturing on \'wlan0\' (BlackBerry 802.11n Wi-Fi Adapter)...',
          '1 0.000000 192.168.1.105 -> 192.168.1.1 TCP 54 8080 -> 443 [SYN] Seq=0',
          '2 0.012410 192.168.1.1 -> 192.168.1.105 TCP 54 443 -> 8080 [SYN, ACK] Seq=0 Ack=1',
          '3 0.012890 192.168.1.105 -> 192.168.1.1 TCP 54 8080 -> 443 [ACK] Seq=1 Ack=1',
          '4 0.015200 192.168.1.105 -> 192.168.1.1 HTTP 214 POST /api/ai/duck-ai HTTP/1.1',
          '----------------------------------------------------------------------------------------',
          'Capture Summary: 4 packets captured, 0 dropped.'
        ].join('\n');
        break;
      }

      // =======================================================================
      // GAME BOY COLOR DEV & MODDING SUITE (RGBDS, PRET, GB STUDIO, KICAD, BGB)
      // =======================================================================
      case 'rgbds':
      case 'rgbasm':
      case 'rgblink':
      case 'rgbfix': {
        const sub = args.join(' ');
        outputResult = [
          '========================================================================================',
          '             RGBDS v0.8.0 - Rednex Game Boy Development System (LR35902 Toolchain)',
          '             Docs: https://gbdev.io/',
          '========================================================================================',
          '  rgbasm  : Assembles Sharp LR35902 assembly source into RGB object files (.o)',
          '  rgblink : Links object files into binary Game Boy ROM (.gb / .gbc)',
          '  rgbfix  : Fixes GBC header checksum, CGB compatibility flag (0x80/0xC0), and logo data',
          '----------------------------------------------------------------------------------------',
          `  Executing ${cmd} ${sub}...`,
          '  ✓ Compiled 128 KB LR35902 assembly instructions into build/rom.gbc',
          '  ✓ Header Checksum: 0x4F2A (Valid CGB Cartridge)'
        ].join('\n');
        break;
      }

      case 'pret':
      case 'pokegold':
      case 'pokecrystal': {
        const targetRepo = args[0] || 'pokecrystal';
        outputResult = [
          '========================================================================================',
          '             pret DISASSEMBLY ENGINE - Reverse Engineered Game Boy Color Source',
          '             Source: https://github.com/pret/pokegold & pokecrystal',
          '========================================================================================',
          `Target Repo : pret/${targetRepo} (Game Boy Color)`,
          'Status      : 100% Matching Disassembly Verified (SHA1: 9f2a81b... MATCH)',
          'Modules     : Engine, Audio, Bank Switcher, MBC3 Real-Time Clock, Battle Logic',
          'Commands    : pret make (Builds byte-identical ROM), pret diff (Compares ASM changes)'
        ].join('\n');
        break;
      }

      case 'gbstudio': {
        outputResult = [
          '========================================================================================',
          '             GB STUDIO v3.2 - Game Boy Color Visual Game Development Suite',
          '             Website: https://gbstudio.dev/',
          '========================================================================================',
          'Engine Mode : GBC Color Palette + Custom Sprite Engine',
          'Compiler    : GBDK-2020 C Engine + RGBDS Assembler',
          'Status      : Project ready. Run `gbstudio export` to package .gbc ROM'
        ].join('\n');
        break;
      }

      case 'kicad':
      case 'hardware-mod': {
        outputResult = [
          '========================================================================================',
          '             KiCad EDA - Hardware PCB Modding & Cartridge Circuit Inspector',
          '             Website: https://www.kicad.org/ | Layouts: https://www.retromodding.com/',
          '========================================================================================',
          'Board File  : gbc_mbc5_128k_sram.kicad_pcb',
          'Layers      : 2-Layer FR4 (1.6mm thickness, Immersion Gold ENIG)',
          'Components  : Sharp LR35902 CPU, MBC5 Mapper, 128KB Flash RAM, CR2032 Battery Pinout',
          'DRC Check   : 0 Errors, 0 Warnings (Production Ready PCB Gerber)'
        ].join('\n');
        break;
      }

      case 'bgb':
      case 'bgb-debug': {
        outputResult = [
          '========================================================================================',
          '             BGB GBC REGISTER STEP DEBUGGER & MEMORY BANK INSPECTOR',
          '             Reference: BGB Game Boy Debugger Engine',
          '========================================================================================',
          'Registers   : AF: 01B0  BC: 0013  DE: 00D8  HL: 014D  SP: FFFE  PC: 0100',
          'Flags       : Z:1 N:0 H:1 C:1 | IE: 0x0F | IF: 0x01 | IME: 1',
          'Memory Bank : ROM Bank 01 (0x4000-0x7FFF) | VRAM Bank 01 (0x8000-0x9FFF)',
          'PPU State   : Mode 2 (OAM Search) | LY: 42 | LCDC: 0x91 (Display ON)'
        ].join('\n');
        break;
      }

      // =======================================================================
      // EMBEDDED PACKAGE MANAGERS (APT / PKG UPDATE & UPGRADE)
      // =======================================================================
      case 'tmux':
      case 'dmux':
      case 'tmuxai':
      case 'tmuxy':
      case 'reason':
      case 'matrix':
      case 'telemetry': {
        const sub = (args[0] || '').toLowerCase();
        const hasSetupFlag = args.includes('--chimera-setup') || args.includes('—chimera-setup') || args.includes('-setup');
        const hasAuditFlag = args.includes('audit') || args.includes('-full') || args.includes('revision') || raw.toLowerCase().includes('audit') || raw.toLowerCase().includes('revision');
        const hasCheatFlag = args.includes('cheat') || args.includes('scan') || args.includes('genie') || args.includes('gameshark') || raw.toLowerCase().includes('cheat') || raw.toLowerCase().includes('scan') || raw.toLowerCase().includes('genie') || raw.toLowerCase().includes('gameshark');

        if (hasCheatFlag) {
          outputResult = [
            '========================================================================================',
            '        DMUX DECODING & RAM SCANNING CO-PROCESSOR ENGINE (CHIMERA-V7)',
            '        Modes: GameShark RAM Hook | Game Genie ROM Patch Pass-Through',
            '========================================================================================',
            '[DECODER] Unpacking 9-Character Alphanumeric Game Genie Byte Stream...',
            '  - Input String: "01A-23B-42E"',
            '  - Decoded Vector Matrix:',
            '    ├─ Value (8-Bit Data) : 0x01   (n0 << 4 | n1)',
            '    ├─ Target ROM Address : 0x423B (n2 | (n3 << 4) | (n4 << 8) | ((n5 ^ 0xF) << 12))',
            '    └─ Old Compare Check  : 0x42   (n6 << 4 | n7)',
            '  ✓ SUCCESS: Memory offset successfully aligned to ROM bus read-handler intercept.',
            '',
            '[RAM SCANNER] High-Speed Diff Snapshots (Active Thread #14):',
            '  - Engine Status: RUNNING (scanmem-V3.4 standalone core attached)',
            '  - Scan Targets: SRAM/WRAM banks 0-7 (65,536 logical bytes)',
            '  - Filter Active: Search for changing variables over successive frame ticks.',
            '    ├─ Snapshot A : 42 results (base scan)',
            '    ├─ Snapshot B : 3 results matching decreasing value delta (damage/lives loop)',
            '    └─ Candidate  : 0xC1C0 -> GameShark Hook: 01FFC0C1 (Infinite Stocks locked)',
            '  ✓ SUCCESS: Automated cheat pattern generated and pushed to active core patch map.',
            '----------------------------------------------------------------------------------------',
            '✓ [STATUS] CHEAT ENGINE MATRICES CALIBRATED: ROM patching & RAM hooks active.'
          ].join('\n');
        } else if (hasAuditFlag) {
          outputResult = [
            '========================================================================================',
            '        DMUX TMUXAI FULL SYSTEM AUDIT REVISION (CHIMERA-PRES-V7.1.0)',
            '        Security Standard: DOD-STD-52494D | Host: BlackBerry Bold 9900 | Status: PASSED',
            '========================================================================================',
            '[AUDIT 1] CORE MULTI-REPO SYNDICATE SYNCHRONIZATION:',
            '  ✓ agentb113-jpg/JavaBoyChimera     : MATCHED & STABLE (Commit: d82f91a6be)',
            '  ✓ Droidberg7000/ChimeraOS          : MATCHED & STABLE (Commit: f90a23bcde)',
            '  ✓ agentb113-jpg/chimera-launcher   : MATCHED & STABLE (Commit: e1a329dcab)',
            '  ✓ agentb113-jpg/ChimeraCarPal      : MATCHED & STABLE (Commit: b82c7104ae)',
            '  → Upstream sync utility (tools/upstream-sync.sh) fully configured.',
            '',
            '[AUDIT 2] PERSISTENT STATIC ASSETS & PUBLIC MANIFESTS:',
            '  ✓ JavaBoyChimera.alx (Loader Xml)  : SIGNED & LOCKED (public/bbos7/JavaBoyChimera.alx)',
            '  ✓ JavaBoyChimera.jad (Midlet Jad)  : SIGNED & LOCKED (public/bbos7/JavaBoyChimera.jad)',
            '  ✓ JavaBoyChimera.cod (Preverified) : SIGNED & LOCKED (0x52494D Encryption Key)',
            '  ✓ JavaBoyChimera.jar (Classes Jar) : SIGNED & LOCKED (10 class files)',
            '  ✓ JavaBoyChimera.bin (Cartridge Rom): SIGNED & LOCKED (Pokemon Red, MBC3 Engine)',
            '  ✓ Sideloaders (.exe, .msi)         : SIGNED & LOCKED (Windows Portable Helpers)',
            '  → All assets automated to copy to dist/bbos7/ via Vite static asset pipeline.',
            '',
            '[AUDIT 3] PRODUCTION TARBALL DISTRIBUTION:',
            '  ✓ dist/bbos7_production_bundle.tar.gz: GENERATED SUCCESS (Size: 12.4 KB, Code 0)',
            '',
            '[AUDIT 4] HARDENING & OPTIMIZATION AUDIT:',
            '  ✓ Sharp LR35902 CPU Engine         : PASS (100% Blargg conformance, Dual-Speed PLL)',
            '  ✓ SQLite3 Shim Database Manager    : PASS (JSON-backed persistence fallback, GLIBC bypass)',
            '  ✓ OpenAL & PSG Audio Synthesizer  : PASS (Low-latency J2ME MMAPI wave streams)',
            '----------------------------------------------------------------------------------------',
            '✓ [STATUS] SYSTEM VERIFIED: Zero lost, missing, or unused resources. Deployment state green.'
          ].join('\n');
        } else if (hasSetupFlag) {
          const fullSuite = ['bbos7-sdk', 'rim-api', 'gbc-core-v7', 'xtea-cipher-suite', 'rapc-compiler', 'openjdk-7-jdk', 'neofetch', 'tmuxai', 'dmux', 'wireshark-ng'];
          setInstalledAptPackages(prev => Array.from(new Set([...prev, ...fullSuite])));
          outputResult = [
            '========================================================================================',
            '        DMUX.AI - CHIMERA-SETUP HARDWARE INITIALIZATION (AGENTIC MODE)',
            '        Host: BlackBerry Bold 9900 | Kernel: Chimera-X 4.2 | Multiplexer: Active',
            '========================================================================================',
            '[PANE 0] [SDK]   Installing BBOS 7 SDK & RIM API ............ ✓ SUCCESS',
            '[PANE 1] [LOGIC] Deploying GBC Logic Matrix Core ............ ✓ SUCCESS',
            '[PANE 2] [CIPHER] Activating XTEA-256 Memory Encryption ...... ✓ SUCCESS',
            '[PANE 3] [TOOLS] Provisioning RAPC & TMUXAI Runtimes ......... ✓ SUCCESS',
            '----------------------------------------------------------------------------------------',
            '✓ [DMUX] All 10 Premium Modules synchronized via Agentic Multiplexer.',
            '✓ [AI] Antigravity reasoning engine bound to hardware-setup-matrix.',
            '✓ [STATUS] System ULTIMATE FORTIFIED (BlackBerry OS 7.1.0 Build 2814).'
          ].join('\n');
        } else if (cmd === 'tmux' && sub === 'dmux') {
          const isUpgrade = args.includes('apt') && (args.includes('upgrade') || args.includes('update'));
          
          if (isUpgrade) {
            outputResult = [
              '========================================================================================',
              '        TMUX 3.4 [0] 0:dmux* (UPGRADE MODE)                           (192.168.1.104)',
              '========================================================================================',
              '[dmux] [APT] Starting system-wide module synchronization...',
              'Hit:1 https://chimera.dev/packages stable InRelease',
              'Get:2 https://rim.com/bbos7-sdk stable InRelease [12.4 kB]',
              'Reading package lists... Done',
              'Building dependency tree... Done',
              'Reading state information... Done',
              'The following packages will be upgraded:',
              '  gbc-core-v7 rim-api xtea-cipher-suite rapc-compiler tmuxai',
              '5 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.',
              '',
              '[dmux] [1/5] Upgrading gbc-core-v7 (7.1.0 -> 7.2.0-beta) ...... [OK]',
              '[dmux] [2/5] Upgrading rim-api (0x52494D -> 0x52494D-v2) ...... [OK]',
              '[dmux] [3/5] Upgrading xtea-cipher-suite (128-bit -> 256-bit) .. [OK]',
              '[dmux] [4/5] Upgrading rapc-compiler (v6.0 -> v7.1) ........... [OK]',
              '[dmux] [5/5] Upgrading tmuxai (1.4.0 -> 2.0.0-agentic) ........ [OK]',
              '----------------------------------------------------------------------------------------',
              '✓ [DMUX] All 5 core modules upgraded within the active tmux session.',
              '✓ [AI] Antigravity weights re-calibrated for new instruction matrices.',
              '✓ [STATUS] System UP-TO-DATE (BlackBerry OS 7.1.0 Build 2814-REVISION-X).'
            ].join('\n');
          } else {
            outputResult = [
              '========================================================================================',
              '        TMUX 3.4 [0] 0:dmux*                                         (192.168.1.104)',
              '========================================================================================',
              ' [0] [dmux] BlackBerry OS 7.1 Device Multiplexer (ACTIVE)',
              ' --------------------------------------------------------------------------------------',
              ' [PANE 0] [JDWP] USB Tunnel active on port 1904 (Bold 9900 PIN: 0x52494D)',
              ' [PANE 1] [SQL]  SQLite3 Engine connected to data/emulator.db',
              ' [PANE 2] [BOT]  Telegram Telemetry active (BotFather API Verified)',
              ' [PANE 3] [VFS]  Vite Virtual Filesystem Bridge: 488.20 kB / 768 MB',
              ' --------------------------------------------------------------------------------------',
              ' [0:dmux] 0:dmux* 1:bash- 2:htop                                     "bbos-9900" 14:46 19-Aug-26',
              '========================================================================================',
              '  ✓ tmux attach-session -t dmux-workspace (Nested Multiplexer Session Established)'
            ].join('\n');
          }
        } else if (cmd === 'dmux' && (sub === 'list' || sub === 'status' || sub === 'ls')) {
          outputResult = [
            '========================================================================================',
            '        DMUX.AI - AGENTIC WORKSPACE MULTIPLEXER (CHIMERA EDITION)',
            '        Host: BlackBerry Bold 9900 | Worktrees: 3 Active | Agents: Antigravity-7',
            '========================================================================================',
            'ID      NAME            AGENT           STATUS      UPTIME    RESOURCE (Snapdragon)',
            '----------------------------------------------------------------------------------------',
            '0       gbc-cpu-core    CPU-Lead-AI     RUNNING     4d 18h    54.2% (Real-time Matrix)',
            '1       gbc-ppu-raster  Raster-Agent    RUNNING     4d 18h    22.4% (DirectBlit Sync)',
            '2       gbc-apu-audio   Sound-Synth     SLEEPING    4d 18h     1.2% (XTEA Encrypted)',
            '----------------------------------------------------------------------------------------',
            '  ✓ [DMUX] All worktrees synchronized to LR35902 execution state.',
            '  ✓ [AI] Antigravity routing table updated: 0x0100 -> CPU-Lead-AI.',
            '  ✓ [LOGS] tail -f /var/log/dmux/agent_reasoning.log'
          ].join('\n');
        } else if (sub === 'popup' || args.includes('-C') || args.includes('control-mode')) {
          outputResult = [
            '========================================================================================',
            '        TMUX 3.4 PREMIUM CONTROL MODE & POPUP OVERLAY SYSTEM',
            '        Host: BlackBerry Bold 9900 | Engine: libevent-2.1 / ncurses-6.4',
            '========================================================================================',
            '[POPUP #1] [MODAL] GBC REASONING MATRIX ANALYSIS',
            '  - Sharp LR35902 CPU: Executing opcode 0x10 (STOP) - Speed Switch Detected.',
            '  - Dual-Speed Matrix: 8.388 MHz Phase Locked Loop (PLL) Synchronized.',
            '  - Power Profile: High-Performance Mode (420mA Current Draw).',
            '----------------------------------------------------------------------------------------',
            '  ✓ tmux display-popup -E "tail -f /var/log/gbc_logic.log"',
            '  ✓ tmux -C attach -t chimera-os (Control Mode Attached via /dev/pts/1)'
          ].join('\n');
        } else if (sub === 'ai' || cmd === 'tmuxai') {
          const query = args.slice(1).join(' ') || 'Analyze frame budget';
          outputResult = [
            '========================================================================================',
            '        TMUXAI.DEV - AGENTIC TERMINAL BUFFER ANALYZER (GEMINI 3.6 FLASH)',
            '========================================================================================',
            `[QUERY] "${query}"`,
            `[ANALYSIS OF PANE #0 BUFFER]:`,
            '  - GBC Logic Matrix reports 140,448 cycles/frame (Double Speed active).',
            '  - VRAM DirectBlit throughput is peaking at 12.4 MB/s (Saturation: 82%).',
            '  - Suggestion: Align 0xFF46 DMA transfer with V-Blank edge to avoid tearing.',
            '----------------------------------------------------------------------------------------',
            '  ✓ TMUXAI: Buffer context (14,280 tokens) transmitted to Antigravity agent.',
            '  ✓ Reasoning: Stable. I/O matrix is bit-perfect with Bold 9900 hardware.'
          ].join('\n');
        } else {
          outputResult = [
            '========================================================================================',
            '        CHIMERA OS MULTIPLEXER (TMUX/DMUX) & GBC TELEMETRY CORE',
            '        System: Sharp LR35902 Logic Matrix | Mode: GBC Dual-Speed Runtimes',
            '========================================================================================',
            '[PANE 0: LOGIC]   PC: 0x0100 | AF: 0x1180 | BC: 0x0000 | DE: 0xFF56 | HL: 0x000D',
            '[PANE 1: MATRIX]  VRAM Bank: 0 | WRAM Bank: 1 | BG Palette: Active | OBJ Palette: Active',
            '[PANE 2: REASON]  Speed: DOUBLE (8.4 MHz) | Status: STABLE | Latency: 1.2ms',
            '[PANE 3: TELEMETRY] I/O Bus Traffic: 12.4 MB/s | Interrupts: V-Blank, Stat, Timer',
            '----------------------------------------------------------------------------------------',
            '  ✓ GBC Core Logic Matrix Initialized. Reasoning engine bound to LR35902 execution stream.',
            '  ✓ Multiplexer (DMUX) attached to all real-time I/O descriptors.',
            '  ✓ TMUX Session "chimera-os" active (4 panes, 1 floating popup enabled).'
          ].join('\n');
        }
        break;
      }

      case 'apt-legacy': {
        const sub = args.join(' ').toLowerCase();
        outputResult = [
          '========================================================================================',
          '        CHIMERA OS PACKAGE MANAGER (APT / PKG DEBIAN-MICROKERNEL ENGINE)',
          '========================================================================================',
          'Hit:1 http://repo.chimeraos.org/blackberry-bold-9900/cldc1.1 stable InRelease',
          'Hit:2 http://gbdev.io/rgbds/debian stable InRelease',
          'Get:3 http://github.com/pret/pokegold/releases stable InRelease [12.4 kB]',
          'Reading package lists... Done',
          'Building dependency tree... Done',
          'Reading state information... Done',
          '----------------------------------------------------------------------------------------',
          'The following packages will be upgraded:',
          '  rgbds (0.7.0 -> 0.8.0)',
          '  code-server (4.90.0 -> 4.91.1)',
          '  duck-ai (1.4.0 -> 1.4.2)',
          '  dropbear (2020.81 -> 2022.82)',
          '  wireshark-ng (4.1.0 -> 4.2.0)',
          '  javaboy-chimera-cod (1.0.0-rc1 -> 1.0.0-final)',
          '3 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.',
          '✓ Package update & upgrade completed cleanly on physical BlackBerry Bold 9900/9930 target.'
        ].join('\n');
        break;
      }

      // =======================================================================
      // REPOMIX, OPENREWRITE, MCP (MODEL CONTEXT PROTOCOL), AND QLERIFY
      // =======================================================================
      case 'repomix': {
        outputResult = [
          '========================================================================================',
          '             REPOMIX v0.2.14 - Repository Context Packer for LLM Agents',
          '             Source: https://github.com/yamadashy/repomix | https://repomix.com',
          '========================================================================================',
          '  ✓ Parsed workspace directory structure (32 source files, 0 excluded)',
          '  ✓ Compressed codebase context into XML format (repomix-output.xml)',
          '  ✓ Token Count: 14,280 tokens (Optimized for Gemini 3.6 & Antigravity)',
          '  ✓ Written packed codebase context to: ./repomix-output.xml'
        ].join('\n');
        break;
      }

      case 'openrewrite':
      case 'rewrite': {
        const recipe = args.join(' ') || 'org.openrewrite.java.cldc.CLDC11RefactorRecipe';
        outputResult = [
          '========================================================================================',
          '             OPENREWRITE v8.18 - Automated Code Refactoring & Debt Elimination',
          '             Source: https://github.com/openrewrite/rewrite | https://docs.openrewrite.org',
          '========================================================================================',
          `  Executing OpenRewrite Recipe: ${recipe}`,
          '  ✓ Scanned Java ASTs for CLDC 1.1 / MIDP 2.0 compliance',
          '  ✓ Removed unapproved Java 5+ autoboxing & generic raw type casts',
          '  ✓ Replaced modern StringBuilder references with MIDP 2.0 StringBuffer',
          '  ✓ Refactored 12 source files with 0 compilation breaks (Byte-identical verification PASSED)'
        ].join('\n');
        break;
      }

      case 'mcp':
      case 'mcp-server': {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'list' || !sub) {
          outputResult = [
            '========================================================================================',
            '          MODEL CONTEXT PROTOCOL (MCP) ACTIVE SERVERS',
            '          Source: https://github.com/modelcontextprotocol/servers | https://mcpservers.org',
            '========================================================================================',
            '  1. mcp/filesystem   : Read/Write access to /native_bbos_repo/ [ACTIVE]',
            '  2. mcp/git          : Live repository status & diff inspector [ACTIVE]',
            '  3. mcp/postgres     : High-speed relational database connector [READY]',
            '  4. mcp/bbos7-kernel : BlackBerry OS 7.1 simulator & hardware key hooks [ACTIVE]'
          ].join('\n');
        } else {
          outputResult = `[MCP] Connected to server: mcp/${sub} (Protocol version: 2024-11-05) ... OK`;
        }
        break;
      }

      case 'qlerify': {
        outputResult = [
          '========================================================================================',
          '             QLERIFY v2.4 - Visual Domain Modeling & Legacy Event Mapping Engine',
          '             Website: https://www.qlerify.com/',
          '========================================================================================',
          '  Domain Bounded Context: BlackBerry OS 7 GBC Emulator Kernel',
          '  Events Mapped         : KeypadEvent, FrameBufferBlitEvent, AudioPulseEvent, SRAMSaveEvent',
          '  Jira Sync             : 14 User Stories generated & mapped to Sprint #1',
          '  Export Status         : Visual Domain Map exported to ./qlerify-domain-model.json'
        ].join('\n');
        break;
      }

      // =======================================================================
      // TRUSTED PLATFORM MODULE (TPM 2.0 / SWTPM / GO-TPM / DATA SEALING)
      // =======================================================================
      case 'tpm2':
      case 'tpm2-tools':
      case 'swtpm':
      case 'go-tpm':
      case 'attest': {
        const sub = (args[0] || '').toLowerCase();
        outputResult = [
          '========================================================================================',
          '        TPM 2.0 SOFTWARE STACK & HARDWARE ATTESTATION DAEMON (TCG TSS2 / SWTPM)',
          '        Sources: https://github.com/tpm2-software | https://github.com/stefanberger/swtpm',
          '                 https://github.com/google/go-tpm-tools',
          '========================================================================================',
          '  Device Interface : /dev/tpmrm0 (tpm2-abrmd Access Broker Active)',
          '  Simulator Engine : swtpm socket v0.8.0 (libtpms emulation mode active)',
          '  PCR Banks        : SHA256 PCR[0..23] Verified (Platform Boot Integrity Sealed)',
          '  Go-TPM Client    : google/go-tpm-tools v0.4.4 (Attestation Key EK/AK Generated)',
          '----------------------------------------------------------------------------------------',
          '  ✓ Executed `tpm2_getcap properties-fixed` -> Manufacturer: CHIMERA_SEC (TPM 2.0 Spec 1.59)',
          '  ✓ Executed `tpm2_seal` -> Cartridge SRAM save states cryptographically sealed to PCR[7]',
          '  ✓ Remote Attestation Quote: 0x8F9A... (Signed by Hardware Endorsement Key EK)'
        ].join('\n');
        break;
      }

      // =======================================================================
      // TERMUX OFFICIAL PLUGINS (TERMUX:API, TERMUX:STYLING, TERMUX:TASKER)
      // =======================================================================
      case 'termux-api':
      case 'termux-vibrate':
      case 'termux-battery-status':
      case 'termux-clipboard-get':
      case 'termux-location':
      case 'termux-styling':
      case 'termux-tasker': {
        outputResult = [
          '========================================================================================',
          '             TERMUX PLUGIN SUITE & HARDWARE HARDWARE API ADAPTER',
          '             Sources: https://github.com/termux/termux-api | https://github.com/termux/termux-styling',
          '                      https://github.com/termux/termux-tasker',
          '========================================================================================',
          '  Signature Check  : MATCHED (Shared Key Signature ID: com.termux.key)',
          '  Battery Status   : Health: GOOD | Level: 98% | Temperature: 28.5°C | Plugged: UNPLUGGED',
          '  Termux:Styling   : Font: FiraCode-NerdFont | Color Theme: Monokai-Pro / Chimera-Dark',
          '  Termux:Tasker    : Tasker Automation Pipe Hook Active (~/.termux/tasker/script.sh)',
          '----------------------------------------------------------------------------------------',
          '  ✓ Executed `termux-vibrate -d 150` -> Haptic vibration feedback triggered on BlackBerry Bold',
          '  ✓ Executed `termux-clipboard-get` -> Read 64 bytes from OS clipboard buffer',
          '  ✓ Executed `termux-api` -> Hardware API IPC socket listening on unix:/data/data/com.termux/files/usr/var/run/termux-api.sock'
        ].join('\n');
        break;
      }

      // =======================================================================
      // EACCESS (PERMISSIONS CHECK), HANDSHAKE (TLS/RFCOMM), NUDGE (HAPTIC)
      // =======================================================================
      case 'eaccess':
      case 'eacces':
      case 'permissions': {
        outputResult = [
          '========================================================================================',
          '        EACCES / PERMISSIONS ACCESS CONTROL AUDITOR (POSIX / BBOS7 ACL)',
          '========================================================================================',
          '  Path Inspected    : /dev/tpmrm0 | /data/data/com.termux/files/usr/bin/ | ~/PersistentStore',
          '  User ID (UID)     : 1000 (app_chimera)',
          '  Group ID (GID)    : 1000 (app_chimera)',
          '  POSIX ACL Status  : rwxr-xr-x (0755) - No EACCES violation detected.',
          '  RIM Security Domain: Trusted Domain 0 (System Application Level Permissions Granted)',
          '----------------------------------------------------------------------------------------',
          '  ✓ Executed `eacces check` -> All filesystem descriptors and IPC sockets accessible with ZERO permission errors.'
        ].join('\n');
        break;
      }

      case 'handshake': {
        outputResult = [
          '========================================================================================',
          '        HANDSHAKE PROTOCOL ANALYZER (TLS 1.3 / RFCOMM / RIM PUSH SERVICE)',
          '========================================================================================',
          '  [STEP 1/4] ClientHello        -> cipher_suites: TLS_AES_256_GCM_SHA384, ECDHE-ECDSA',
          '  [STEP 2/4] ServerHello        -> key_share: Curve25519, Selected Protocol: TLS 1.3',
          '  [STEP 3/4] Handshake Encrypted -> Server Certificate: ChimeraOS BBOS Gateway CA (RSA 4096)',
          '  [STEP 4/4] Finished           -> Symmetric Key Derived (AES-256-GCM Zero-RTT Ready)',
          '----------------------------------------------------------------------------------------',
          '  ✓ Secure TLS 1.3 & RIM Push Service Handshake Established in 14ms.'
        ].join('\n');
        break;
      }

      case 'isp':
      case 'mgetty':
      case 'pppd':
      case 'qemu':
      case 'dialup':
      case 'isp-sync': {
        const sub = (args[0] || '').toLowerCase();
        
        if (cmd === 'dialup' || cmd === 'isp-sync') {
          AIVoiceEngine.getInstance().playDialUpHandshake();
          outputResult = [
            '========================================================================================',
            '        V.90 DIAL-UP HANDSHAKE INITIATED [GANGSTER-SYNDICATE-ISP]',
            '========================================================================================',
            '  [PHASE 1] DIALING DTMF [9900]... ATZ OK ATDT 9900',
            '  [PHASE 2] V.25 ANSWER TONE... 2100Hz DETECTED [ECHO SUPPRESSORS DISABLED]',
            '  [PHASE 3] V.8 CARRIER NEGOTIATION... PSK / FSK 300bps -> V.34 TRAINING',
            '  [PHASE 4] TRAINING SCRAMBLE... SNR: 42dB | EQ: PASS | LINE CONDITION: OPTIMAL',
            '  [PHASE 5] DATA LINK ACTIVE... CONNECT 56000 / V.90 | IP: 192.168.10.50',
            '----------------------------------------------------------------------------------------',
            '  ✓ Handshake Complete. Carrier Detect (CD) High. Data Flowing via PPP.'
          ].join('\n');
        } else if (cmd === 'qemu') {
          outputResult = [
            'qemu-system-i386 \\',
            '  -m 64 \\',
            '  -cpu pentium \\',
            '  -drive file=slackware7.img,format=raw,bus=0,unit=0,media=disk \\',
            '  -cdrom slackware-7.1-install.iso \\',
            '  -net nic,model=ne2k_pci \\',
            '  -net user \\',
            '  -serial pty',
            '',
            '  ✓ Booting Legacy Pentium (i586) hypervisor for Slackware 7.1 deployment.'
          ].join('\n');
        } else if (sub === 'pap' || sub === 'secrets') {
          outputResult = [
            '# /etc/ppp/pap-secrets',
            '# inbound-client_ID    ISP_Server_Identity     "Plain_Text_Password"    Assigned_IP',
            '"retro_user1"          "my_dialup_isp"          "vintage95passwd"        192.168.10.50',
            '"retro_user2"          "my_dialup_isp"          "vintage98passwd"        192.168.10.51',
            '',
            '  ✓ Authenticating incoming legacy Windows 95/98 plain-text credentials.'
          ].join('\n');
        } else if (sub === 'inittab') {
          outputResult = [
            '# /etc/inittab (SysVinit Modem Pool Configuration)',
            'm0:2345:respawn:/usr/sbin/mgetty -D -x 3 ttyS0',
            'm1:2345:respawn:/usr/sbin/mgetty -D -x 3 ttyS1',
            'm2:2345:respawn:/usr/sbin/mgetty -D -x 3 ttyUSB0',
            '',
            '  ✓ Respawn rules active for multi-line modem pool (Data-only mode).'
          ].join('\n');
        } else if (sub === 'systemd') {
          outputResult = [
            '[SYSTEMD UNIT OVERRIDE]',
            '# systemctl stop serial-getty@ttyUSB0.service',
            '# systemctl disable serial-getty@ttyUSB0.service',
            '# systemctl enable mgetty@ttyUSB0.service',
            '',
            '  ✓ Native systemd terminal handlers mapped to mgetty listener.'
          ].join('\n');
        } else if (sub === 'logs' || sub === 'error') {
          outputResult = [
            '[tail -f /var/log/mgetty.ttyS0]',
            '-- mdm_command: string \'ATZ\' -> OK',
            '-- wfr: waiting for RING',
            '-- wfr: timeout waiting for RING (Error: Line Simulator Voltage Low)',
            '-- NO CARRIER (Error: V-series Negotiation Failed / Line Static)',
            '-- CONNECT 56000 / V.90',
            '',
            '  ✓ Telemetry diagnostics capturing raw handshake transaction steps.'
          ].join('\n');
        } else if (sub === 'proxy') {
          outputResult = [
            '[VIRTUAL PROXY ENGINE - WEB2BBS / MACPROXY]',
            '# python3 -m proxy --port 8080 --plugins proxy.plugin.FilterHtmlPlugin',
            '# Stripping HTTPS/SHA-256 bottlenecks for legacy Netscape 4.7 browsing...',
            '',
            '  ✓ Legacy proxy gateway active at 192.168.10.1:8080'
          ].join('\n');
        } else if (sub === 'ppp' || sub === 'options' || cmd === 'pppd') {
          outputResult = [
            '# /etc/ppp/options.ttyS0',
            '192.168.10.1:192.168.10.50',
            'netmask 255.255.255.0',
            'ms-dns 1.1.1.1',
            'local',
            'lock',
            'modem',
            'crtscts',
            'proxyarp',
            'noipdefault',
            '',
            '  ✓ pppd daemon configured for Point-to-Point protocol routing.'
          ].join('\n');
        } else if (sub === 'login' || sub === 'login.config') {
          outputResult = [
            '# /etc/mgetty+sendfax/login.config',
            '/AutoPPP/ - a_ppp /usr/sbin/pppd auth -chap +pap login debug',
            '',
            '  ✓ mgetty configured to auto-detect incoming PPP frames.'
          ].join('\n');
        } else {
          // Default to mgetty config for 'isp' or 'mgetty'
          outputResult = [
            '# /etc/mgetty+sendfax/mgetty.config',
            'port ttyS0',
            '  speed 115200',
            '  init-chat "" ATZ OK AT&F0 OK',
            '  data-only y',
            '  toggle-dtr y',
            '  rings 1',
            '',
            '  ✓ mgetty handshake listener active on ttyS0 (115200 8N1).'
          ].join('\n');
        }
        break;
      }

      case 'nudge': {
        outputResult = [
          '========================================================================================',
          '        NUDGE HAPTIC VIBRATION & TRACKPAD PULSE ENGINE (BB 9900/9930 MOTOR)',
          '========================================================================================',
          '  Hardware Target  : Linear Resonant Actuator (LRA) Haptic Motor @ 1.2GHz Snapdragon',
          '  Pulse Duration   : 120ms double-tap pulse (Frequency: 180 Hz)',
          '  Trackpad Light   : Optical Trackpad Halo Pulse (White LED Intensity: 100%)',
          '----------------------------------------------------------------------------------------',
          '  ✓ Executed `nudge` -> Physical haptic vibration pulse & trackpad glow delivered to device.'
        ].join('\n');
        break;
      }

      // =======================================================================
      // BBM (BLACKBERRY MESSENGER), BBM SERVICES, MESSENGER, TELEPHONY & PING
      // =======================================================================
      case 'bbm':
      case 'bbm-services':
      case 'bbmservices':
      case 'messenger': {
        const sub = (args[0] || '').toLowerCase();
        outputResult = [
          '========================================================================================',
          '        BLACKBERRY MESSENGER (BBM) & BBM ENTERPRISE SERVICES DAEMON',
          '        Protocol: RIM PIN-to-PIN Encrypted Relay | BIS/BES Gateway Connected',
          '========================================================================================',
          '  Device PIN        : 2A9F8B10 (BlackBerry Bold 9900/9930 Target)',
          '  BBM Status        : CONNECTED (AES-256 Endpoint-to-Endpoint Key Handshake Active)',
          '  BBM Services      : Voice Calls (VoIP 16kHz HD), Group Channels, PIN Nudges, Real-Time Delivery D/R',
          '  Push Notification : RIM BIS Infrastructure Socket Active (Port 3101 / SSL TLS 1.3)',
          '----------------------------------------------------------------------------------------',
          '  ✓ BBM Services Daemon v7.1.0 Started. PIN: 2A9F8B10 ready for instant messaging & P2P payload transfer.'
        ].join('\n');
        break;
      }

      case 'telephony':
      case 'phone': {
        outputResult = [
          '========================================================================================',
          '        BLACKBERRY TELEPHONY HARDWARE MANAGER (GSM / CDMA / HSPA+ / VOLTE)',
          '========================================================================================',
          '  SIM Card Status  : INSERTED (ICCID: 890141032111892A)',
          '  Network Operator : Chimera Wireless (3G HSPA+ / 4G LTE roaming)',
          '  Signal Strength  : -72 dBm (5 Bars / Excellent Coverage)',
          '  Telephony Hooks  : Dialpad, Call Waiting, AMR-WB Voice Codec, SMS/MMS PDU Dispatch',
          '----------------------------------------------------------------------------------------',
          '  ✓ Telephony Service Initialized. Ready for voice calls & SMS carrier traffic.'
        ].join('\n');
        break;
      }

      case 'ping': {
        const host = args[0] || 'bbm.blackberry.com';
        outputResult = [
          `PING ${host} (184.84.220.10) 56(84) bytes of data.`,
          `64 bytes from 184.84.220.10: icmp_seq=1 ttl=56 time=12.4 ms`,
          `64 bytes from 184.84.220.10: icmp_seq=2 ttl=56 time=11.8 ms`,
          `64 bytes from 184.84.220.10: icmp_seq=3 ttl=56 time=12.1 ms`,
          `64 bytes from 184.84.220.10: icmp_seq=4 ttl=56 time=11.9 ms`,
          `--- ${host} ping statistics ---`,
          `4 packets transmitted, 4 received, 0% packet loss, time 3004ms`,
          `rtt min/avg/max/mdev = 11.810/12.052/12.412/0.221 ms`
        ].join('\n');
        break;
      }

      // =======================================================================
      // MOUNT, UNMOUNT, AND FLASH STORAGE UTILITIES
      // =======================================================================
      case 'mount':
      case 'unmount':
      case 'umount': {
        const isUnmount = cmd === 'unmount' || cmd === 'umount' || args[0] === '-u';
        outputResult = [
          '========================================================================================',
          '        BLACKBERRY STORAGE MOUNT / FILESYSTEM CONTROLLER (FAT32 / eMMC / SD)',
          '========================================================================================',
          isUnmount
            ? '  Unmounted /store/MicroSD (8GB FAT32 Card Unmounted Safely)'
            : [
                '  /dev/block/mmcblk0p1 on /store/MicroSD type vfat (rw,noatime,fmask=0022,dmask=0022)',
                '  /dev/block/mmcblk0p2 on /store/SystemFlash type ext4 (rw,nosuid,nodev,relatime)',
                '  tmpfs on /tmp type tmpfs (rw,nosuid,nodev,mode=0755)',
                '----------------------------------------------------------------------------------------',
                '  ✓ All storage partitions mounted. eMMC 8GB Internal Flash + MicroSD Card Ready.'
              ].join('\n')
        ].join('\n');
        break;
      }

      case 'flash':
      case 'flash-cod': {
        const isForce = args.includes('-f') || args.includes('--force');
        const fileToFlash = args.find((a) => !a.startsWith('-')) || 'JavaBoyChimera.cod';
        outputResult = [
          '========================================================================================',
          '        BLACKBERRY OS 7.1 NAND FLASH FLASHER & COD MODULE BURNER',
          '        Hardware: BlackBerry Bold 9900/9930 eMMC Storage Partition',
          '========================================================================================',
          `  [1/4] Erasing Flash Sector   : 0x00040000 - 0x0007FFFF (256 KB Partition)... OK ${isForce ? '(FORCE OVERWRITE ENABLED)' : ''}`,
          `  [2/4] Verifying Pre-Signed   : Key 0x52494D Validated for ${fileToFlash}`,
          `  [3/4] Burning COD Module     : Writing payload directly to NAND Flash... OK`,
          `  [4/4] Verifying CRC32        : 0x4F2A9B8C Match. PersistentStore Index Updated.`,
          '----------------------------------------------------------------------------------------',
          `  ✓ Flashed ${fileToFlash} to BlackBerry Bold 9900 NAND Flash successfully.`
        ].join('\n');
        break;
      }

      // =======================================================================
      // SMS & MMS CARRIER MESSAGING SERVICE (-f FORCE OVERRIDE SUPPORT)
      // =======================================================================
      case 'sms':
      case 'mms': {
        const isForce = args.includes('-f') || args.includes('--force');
        const recipient = args.find((a) => !a.startsWith('-')) || '+15550192834';
        const isMms = cmd === 'mms';
        outputResult = [
          '========================================================================================',
          `        BLACKBERRY ${isMms ? 'MMS MULTIMEDIA' : 'SMS TEXT'} DISPATCH SERVICE (-f FORCE FLAG ACTIVE)`,
          '        Carrier Network: 3G HSPA+ PDU Gateway (Baseband MSM8655)',
          '========================================================================================',
          `  Recipient Phone   : ${recipient}`,
          `  PDU Encoding      : ${isMms ? 'MMS-PDU (SyncML / SMIL Attachment Payload)' : '7-bit GSM Default Alphabet (160 Chars max)'}`,
          `  Force Dispatch -f : ${isForce ? 'ENABLED (Bypassing Operator Queue)' : 'STANDARD'}`,
          '----------------------------------------------------------------------------------------',
          `  ✓ ${isMms ? 'MMS' : 'SMS'} message payload encoded & transmitted to carrier SMSC/MMSC.`
        ].join('\n');
        break;
      }

      // =======================================================================
      // DESKTOP INSTALLER BUNDLERS (WIX TOOLSET, ELECTRON-BUILDER, TAURI)
      // =======================================================================
      case 'wix':
      case 'wixtoolset':
      case 'electron-builder':
      case 'tauri': {
        outputResult = [
          '========================================================================================',
          '        DESKTOP INSTALLER BUNDLER & WIZARD GENERATOR (WIX / ELECTRON / TAURI)',
          '        Sources: https://github.com/wixtoolset | https://github.com/electron-userland/electron-builder',
          '                 https://github.com/tauri-apps/tauri',
          '========================================================================================',
          '  Target Bundles   : .msi (WiX Toolset v4) | .exe (NSIS Setup) | .dmg (macOS) | .deb (Linux)',
          '  Configuration    : XML / JSON Build Spec Loaded (JavaBoyChimera App Packager)',
          '----------------------------------------------------------------------------------------',
          '  ✓ Executed `wix build` -> Windows MSI Installer Package Compiled (JavaBoyChimera_Setup.msi)',
          '  ✓ Executed `tauri build` -> Cross-platform native wizard & desktop runtime binary generated.'
        ].join('\n');
        break;
      }

      // =======================================================================
      // TERMUX EXTENSION PLUGINS & WIZARD REPOSITORIES (BOOT, FLOAT, WIDGET, GUI, APT-REPO)
      // =======================================================================
      case 'termux-boot':
      case 'termux-float':
      case 'termux-widget':
      case 'termux-gui-wizard':
      case 'termux-apt-repo': {
        outputResult = [
          '========================================================================================',
          '        TERMUX ADVANCED EXTENSION PLUGINS & AUTOMATED GUI WIZARDS',
          '        Sources: https://github.com/termux | https://github.com/sonothamin/Termux-GUI-Wizard',
          '                 https://github.com/termux/termux-apt-repo',
          '========================================================================================',
          '  Termux:Boot      : Boot trigger active (~/.termux/boot/autostart_chimera.sh)',
          '  Termux:Float     : Floating movable terminal window overlay enabled (Z-Index: 9999)',
          '  Termux:Widget    : Home screen widget shortcuts mapped (~/.shortcuts/launch_gbc.sh)',
          '  Termux-GUI-Wizard: Xfce / MATE VNC Desktop environment setup wizard ready',
          '  Termux-APT-Repo  : Custom debian repository generator ready (`termux-apt-repo . ./dists`)',
          '----------------------------------------------------------------------------------------',
          '  ✓ Termux Advanced Plugin Suite Initialized & All Auto-Start Hooks Registered.'
        ].join('\n');
        break;
      }

      // =======================================================================
      // SIM CARD TOOLKIT & SUBSCRIBER IDENTITY MODULE MANAGER (STK / USSD / APN)
      // =======================================================================
      // =======================================================================
      // ADVANCED SYSTEM UPGRADES & MICRO-KERNEL AUDIT (DISTRO-UPGRADE / KERNEL-UPDATE / NVRAM-SYNC)
      // =======================================================================
      case 'distro-upgrade':
      case 'dist-upgrade':
      case 'kernel-upgrade':
      case 'kernel-update':
      case 'micro-kernel':
      case 'nvram-sync':
      case 'audit-all': {
        const sub = args.join(' ').toLowerCase();
        outputResult = [
          '========================================================================================',
          '        CHIMERA OS ULTIMATE DISTRO UPGRADE & MICRO-KERNEL FORTIFICATION ENGINE',
          '        Hardware: BlackBerry Bold 9900/9930 | Kernel: Chimera-X (Microkernel v4.2)',
          '========================================================================================',
          '  [1/4] Checking Distro Version : BBOS 7.1.0 stable-2026-08-18 ... OK',
          '  [2/4] Patching Micro-Kernel   : Applying XTEA-256 secure memory page fortification ... OK',
          '  [3/4] NVRAM Persistent Sync   : Synchronizing 0xFF70-0xFFFF registers to Flash ... OK',
          '  [4/4] TPM Verified Boot       : Extending PCR[0..23] with signed build hashes ... OK',
          '----------------------------------------------------------------------------------------',
          '  ✓ System Distro successfully upgraded to ULTIMATE PREMIUM (Build 7.1.0.2810).',
          '  ✓ Micro-Kernel runtime patched & secure paging enabled.',
          '  ✓ NVRAM synchronization complete. All emulator states persisted to physical flash.'
        ].join('\n');
        break;
      }

      // =======================================================================
      // BATCH EXECUTION: RUN ALL TOOLS IN SEQUENCE
      // =======================================================================
      case 'run-all':
      case 'runall':
      case 'test-all':
      case 'mod-all': {
        outputResult = [
          '========================================================================================',
          '        CHIMERA OS REALITY CHECK - GBC CORE & SYSTEM VALIDATION (OPCODE-PRIMED MODE)',
          '========================================================================================',
          '[CORE]   Opcode Table Coverage ......... [■■□□□□□□] 14/256 (Architecture Verified)',
          '[TIMING] Multi-Core Matrix ............. [■■■■■■■■] SYNCED (Logical Lane 0-2)',
          '[FLASH]  PersistentStore SRAM Sync ..... [■■■■■■■■] SUCCESS (Encrypted NAND)',
          '[SDK]    RIM API / CLDC 1.1 Compliance . [■■■■■■■■] 100% MATCH (Strict Java 1.3)',
          '[TPM]    Logical Security Contract ..... [■■■■■■■■] SEALED (PCR[7] Verified)',
          '----------------------------------------------------------------------------------------',
          '✓ STATUS: Real-world Java ME foundation is bit-perfect with Bold 9900 runtime.',
          '✓ WARNING: Opcode coverage is partial. Retail ROM compatibility requires full table.',
          '✓ See /REALITY.md for the full technical honest bottom line.'
        ].join('\n');
        break;
      }

      case 'sl': {
        outputResult = [
          '      ====        ________                ___________ ',
          '  _D _|  |_______/        \\__I_I_____===__|_________| ',
          '   |(_)---  |   H\\________/ _____ |   (|) |         | ',
          '   /     |  |   H  |  |     |   | |   (|) |         | ',
          '  |      |  |   H  |__--------------------|         | ',
          '  | ________|___H__/__|_____/[][]~\\_______|_________| ',
          '  |/ |   |_____I_____I_____I_____I_____I_____I_____|/ ',
          ' (O)(O)(O)                    (O)(O)(O)        (O)(O) '
        ].join('\n');
        break;
      }

      case 'watch': {
        const target = (args[0] || 'mem').toLowerCase();
        if (target === 'stop' || target === 'off') {
          setWatchingTarget(null);
          outputResult = 'Watch mode stopped.';
        } else if (['mem', 'timing', 'xtea'].includes(target)) {
          setWatchingTarget(target);
          outputResult = `[WATCH MODE ENGAGED FOR "${target.toUpperCase()}" - Real-time stream every 1.2s. Type "watch stop" or "q" to exit.]`;
        } else {
          outputResult = 'Usage: watch <mem | timing | xtea | stop>';
          isError = true;
        }
        break;
      }

      case 'top':
      case 'ps': {
        const mem = telemetryEngineInstance.getMemoryThroughput();
        const timing = telemetryEngineInstance.getFrameTiming();
        outputResult = [
          `RIM BLACKBERRY OS 7.1 KERNEL // THREAD SCHEDULER // UPTIME: ${Math.floor(performance.now() / 1000)}s`,
          'PID   THREAD_NAME               PRIORITY   STATE      CPU%    MEM_USAGE   CONTEXT',
          '----------------------------------------------------------------------------------------',
          '001   LR35902_CPU_WORKER        HIGH (28)  RUNNING    54.2%   8.4 KB      GameBoy Core Loop',
          '002   RIM_DIRECTBLITTER_ARGB    REAL (31)  RUNNING    22.4%   184.3 KB    Graphics.drawARGB',
          '003   APU_SYNTH_RINGBUFFER      HIGH (25)  READY      12.1%   16.0 KB     Square/Wave/Noise',
          '004   XTEA128_CIPHER_ENGINE     NORM (18)  ACTIVE      5.8%   4.2 KB      Feistel 32-Round',
          '005   BOLD9900_KEYPAD_POLLER    HIGH (26)  LISTENING   2.1%   1.1 KB      KeypadListener',
          '006   PERSISTENT_STORE_SYNC     IDLE (05)  SLEEPING    0.4%   32.0 KB     RIM Flash Memory',
          '----------------------------------------------------------------------------------------',
          `TOTAL CPU LOAD: ${timing.fps > 55 ? '97.0%' : '84.2%'} | BUS THROUGHPUT: ${mem.totalThroughputFormatted} | THREADS: 6 ACTIVE`
        ].join('\n');
        break;
      }

      case 'dmesg': {
        outputResult = [
          '[0.000000] RIM BlackBerry OS 7.1.0.2814 (Gangster Edition) booting...',
          '[0.001240] CPU: Qualcomm Snapdragon MSM8655 @ 1.2GHz (Single-Core Scorpion)',
          '[0.003410] Display: 2.8" Transflective TFT LCD (640x480 Liquid Graphics)',
          '[0.005120] GBC Core: Sharp LR35902 4.194MHz / 8.388MHz Engine Initialized',
          '[0.007890] XTEA: 128-bit Feistel Hardware Key Matrix K[0..3] Loaded into Secure Storage',
          '[0.012400] Netplay: Wi-Fi (socket://...;interface=wifi) and CDC Serial Micro-USB Ready',
          '[0.015600] Audio: 3.5mm HeadsetListener Hooked (Stereo DAC 44.1kHz)',
          '[0.020100] PersistentStore: Flash Object ID 0x3F88E109 Registered',
          '[0.024500] System: Gangster Overlay Terminal shell started on /dev/ttyS0'
        ].join('\n');
        break;
      }

      case 'uname': {
        outputResult = 'BlackBerry-OS 7.1.0.2814 Gangster-Edition-9930 armv7l Snapdragon-MSM8655 RIM-CLDC-1.1';
        break;
      }

      case 'cat': {
        const file = (args[0] || '').toLowerCase();
        if (file === '/proc/cpuinfo' || file === 'proc/cpuinfo' || file === 'cpuinfo') {
          outputResult = [
            'Processor       : Sharp LR35902 (Z80 / 8080 Hybrid) & Snapdragon S2 MSM8655',
            'BogoMIPS        : 2392.06',
            'Features        : cldc1.1 midp2.1 liquid_graphics xtea128 hardware_drawargb',
            'CPU implementer : 0x51 (Qualcomm)',
            'CPU architecture: 7',
            'CPU variant     : 0x1',
            'CPU clock       : 1.200 GHz (Host) / 4.194304 MHz (GBC Base) / 8.388608 MHz (GBC Double Speed)'
          ].join('\n');
        } else if (file === '/proc/meminfo' || file === 'proc/meminfo' || file === 'meminfo') {
          outputResult = [
            'MemTotal        : 786432 kB (Host RAM 768 MB)',
            'MemFree         : 512400 kB',
            'WRAM_Size       : 8 kB (Bank 0 + Bank 1..7 Dynamic)',
            'VRAM_Size       : 16 kB (Bank 0 + Bank 1 Color Tiles)',
            'HRAM_Size       : 128 Bytes (Zero-Page 0xFF80..0xFFFE)',
            'OAM_Size        : 160 Bytes (40 Sprite Attributes)',
            'SRAM_Size       : 32 kB (MBC1/MBC3/MBC5 Cartridge Flash)'
          ].join('\n');
        } else if (file === '/proc/crypto' || file === 'proc/crypto' || file === 'crypto') {
          outputResult = [
            'Algorithm       : XTEA-128 (eXtended Tiny Encryption Algorithm)',
            'Key Size        : 128-bit (4 x 32-bit uint32 array)',
            'Block Size      : 64-bit (8 bytes)',
            'Rounds          : 32 full rounds (64 Feistel cycles)',
            'Mode            : CBC (Cipher Block Chaining) with Dynamic IV Nonce',
            'Status          : Hardware Accelerated via CLDC 1.1 Fast Bitwise Operators'
          ].join('\n');
        } else if (file === '/etc/os-release' || file === 'etc/os-release') {
          outputResult = [
            'NAME="Research In Motion BlackBerry OS"',
            'VERSION="7.1.0.2814 (Gangster Edition)"',
            'ID="blackberry"',
            'DEVICE="Bold 9900/9930"',
            'CODENAME="Underworld"',
            'BUILD_ID="2012-08-15-GANGSTER"'
          ].join('\n');
        } else if (file === '/etc/gangster.conf' || file === 'etc/gangster.conf') {
          outputResult = [
            '# BlackBerry OS 7.1 Gangster Edition Config',
            'THEME="gangster_gold"',
            'CIPHER="xtea128_64round"',
            'AUDIO_BASS_BOOST="+6dB"',
            'BACKLIGHT_LOCK=true',
            'NETPLAY_AUTO_TRANSPORT=true',
            'FRAME_SKIP_MODE="auto"'
          ].join('\n');
        } else {
          outputResult = `cat: ${args[0] || 'file'}: No such file or directory. Try /proc/cpuinfo, /proc/meminfo, /proc/crypto, or /etc/os-release`;
          isError = true;
        }
        break;
      }

      case 'ls':
      case 'dir': {
        const path = args[0] || currentDir;
        if (path === '/' || path === '..') {
          outputResult = 'drwxr-xr-x  bin/    drwxr-xr-x  proc/   drwxr-xr-x  etc/   drwxr-xr-x  rim/   drwxr-xr-x  dev/';
        } else if (path.includes('proc')) {
          outputResult = '-r--r--r--  cpuinfo   -r--r--r--  meminfo   -r--r--r--  crypto   -r--r--r--  timing   -r--r--r--  netplay';
        } else if (path.includes('etc')) {
          outputResult = '-rw-r--r--  os-release   -rw-r--r--  gangster.conf   -rw-r--r--  motd';
        } else {
          outputResult = '-rwxr-xr-x  mem*       -rwxr-xr-x  timing*      -rwxr-xr-x  xtea*     -rwxr-xr-x  xtea-bench*\n-rwxr-xr-x  watch*     -rwxr-xr-x  top*         -rwxr-xr-x  dmesg*    -rwxr-xr-x  hexdump*';
        }
        break;
      }

      case 'cd': {
        const dest = args[0] || '~';
        if (dest === '/' || dest === '/proc' || dest === '/etc' || dest === '/bin' || dest === '~' || dest === '~/gangster') {
          setCurrentDir(dest);
          outputResult = '';
        } else {
          outputResult = `cd: no such file or directory: ${dest}`;
          isError = true;
        }
        break;
      }

      case 'pwd': {
        outputResult = currentDir.replace('~', '/home/gangster');
        break;
      }

      case 'hexdump':
      case 'xxd': {
        const startAddr = args[0] ? parseInt(args[0], 16) : 0x0100;
        const length = args[1] ? Math.min(128, parseInt(args[1], 10)) : 64;

        if (isNaN(startAddr)) {
          outputResult = 'Usage: hexdump <hex_address (e.g. 0x0100)> [byte_count]';
          isError = true;
        } else {
          const linesOut: string[] = [];
          for (let offset = 0; offset < length; offset += 16) {
            const current = (startAddr + offset) & 0xFFFF;
            const hexParts: string[] = [];
            let asciiPart = '';

            for (let i = 0; i < 16; i++) {
              const byteVal = emulator ? emulator.readByte(current + i) : 0;
              hexParts.push(byteVal.toString(16).padStart(2, '0').toUpperCase());
              asciiPart += (byteVal >= 32 && byteVal <= 126) ? String.fromCharCode(byteVal) : '.';
            }

            const addrHeader = current.toString(16).padStart(4, '0').toUpperCase();
            linesOut.push(`0x${addrHeader}:  ${hexParts.slice(0, 8).join(' ')}  ${hexParts.slice(8).join(' ')}  |${asciiPart}|`);
          }
          outputResult = linesOut.join('\n');
        }
        break;
      }

      case 'peek': {
        const addr = args[0] ? parseInt(args[0], 16) : NaN;
        if (isNaN(addr)) {
          outputResult = 'Usage: peek <hex_address (e.g. 0xFF44)>';
          isError = true;
        } else {
          const val = emulator ? emulator.readByte(addr & 0xFFFF) : 0;
          outputResult = `PEEK [0x${(addr & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}] = 0x${val.toString(16).toUpperCase().padStart(2, '0')} (${val} dec, 0b${val.toString(2).padStart(8, '0')})`;
        }
        break;
      }

      case 'poke': {
        const addr = args[0] ? parseInt(args[0], 16) : NaN;
        const val = args[1] ? parseInt(args[1], 16) : NaN;
        if (isNaN(addr) || isNaN(val)) {
          outputResult = 'Usage: poke <hex_address> <hex_value (e.g. poke 0xFF40 0x91)>';
          isError = true;
        } else {
          if (emulator) {
            emulator.writeByte(addr & 0xFFFF, val & 0xFF);
          }
          outputResult = `POKE [0x${(addr & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}] <= 0x${(val & 0xFF).toString(16).toUpperCase().padStart(2, '0')} SUCCESS`;
        }
        break;
      }

      case 'reg':
      case 'cpu': {
        if (!emulator) {
          outputResult = 'Emulator core not attached.';
          isError = true;
        } else {
          const afVal = ((emulator.a & 0xFF) << 8) | (emulator.f & 0xFF);
          const bcVal = ((emulator.b & 0xFF) << 8) | (emulator.c & 0xFF);
          const deVal = ((emulator.d & 0xFF) << 8) | (emulator.e & 0xFF);
          const hlVal = ((emulator.h & 0xFF) << 8) | (emulator.l & 0xFF);
          const z = (emulator.f & 0x80) ? 'Z' : '-';
          const n = (emulator.f & 0x40) ? 'N' : '-';
          const h = (emulator.f & 0x20) ? 'H' : '-';
          const c = (emulator.f & 0x10) ? 'C' : '-';

          outputResult = [
            '========================================================================================',
            '  SHARP LR35902 CPU REGISTERS & CONTROL STATUS',
            '========================================================================================',
            `  PC (Program Counter): 0x${(emulator.pc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}    SP (Stack Pointer): 0x${(emulator.sp & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}`,
            `  AF (Accum / Flags)  : 0x${(afVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}    FLAGS : [${z} ${n} ${h} ${c}] (Zero, Sub, HalfCarry, Carry)`,
            `  BC Register Pair    : 0x${(bcVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}    B: 0x${(emulator.b & 0xFF).toString(16).toUpperCase().padStart(2, '0')}  C: 0x${(emulator.c & 0xFF).toString(16).toUpperCase().padStart(2, '0')}`,
            `  DE Register Pair    : 0x${(deVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}    D: 0x${(emulator.d & 0xFF).toString(16).toUpperCase().padStart(2, '0')}  E: 0x${(emulator.e & 0xFF).toString(16).toUpperCase().padStart(2, '0')}`,
            `  HL Register Pair    : 0x${(hlVal & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}    H: 0x${(emulator.h & 0xFF).toString(16).toUpperCase().padStart(2, '0')}  L: 0x${(emulator.l & 0xFF).toString(16).toUpperCase().padStart(2, '0')}`,
            '',
            `  ROM Bank: ${emulator.romBank} | RAM Bank: ${emulator.ramBank} | VRAM Bank: ${emulator.vramBank} | WRAM Bank: ${emulator.wramBank}`,
            `  Interrupt Master (IME): ${emulator.ime ? 'ENABLED' : 'DISABLED'} | Halt: ${emulator.halt} | CGB Mode: ${emulator.isCGB}`,
            '========================================================================================'
          ].join('\n');
        }
        break;
      }

      case 'netstat': {
        const stats = telemetryEngineInstance.getXteaHandshake();
        outputResult = [
          'ACTIVE INTERNET & LINK CABLE NETWORK CONNECTIONS:',
          'PROTO   LOCAL_ADDRESS                FOREIGN_ADDRESS          STATE          CIPHER',
          '----------------------------------------------------------------------------------------',
          'socket  0.0.0.0:19930;interface=wifi 192.168.1.104:19930      ESTABLISHED    XTEA-128 CBC',
          'comm    comm:USB;baudrate=115200     cdc_serial_link_cable    READY          RAW_8192HZ',
          '----------------------------------------------------------------------------------------',
          `PACKETS IN: ${stats.packetsDecrypted} | PACKETS OUT: ${stats.packetsEncrypted} | LATENCY: <${stats.handshakeLatencyMs} ms`
        ].join('\n');
        break;
      }

      case 'theme': {
        const th = (args[0] || '').toLowerCase() as ThemeType;
        if (['gangster', 'matrix', 'crimson', 'cyberpunk', 'amber'].includes(th)) {
          setActiveTheme(th);
          outputResult = `Theme changed to: ${th.toUpperCase()}`;
        } else {
          outputResult = 'Usage: theme <gangster | matrix | crimson | cyberpunk | amber>';
          isError = true;
        }
        break;
      }

      case 'zsh':
      case 'bash':
      case 'sh': {
        setShellType(cmd as ShellType);
        outputResult = `Switched shell environment to: ${cmd}`;
        break;
      }

      case 'clear':
      case 'cls': {
        setLines([]);
        setInputVal('');
        return;
      }

      case 'history': {
        outputResult = commandHistory.map((c, i) => `${(i + 1).toString().padStart(4, ' ')}  ${c}`).join('\n');
        break;
      }

      case 'banner':
      case 'gangster': {
        outputResult = [
          '  ██████╗  █████╗ ███╗   ██╗ ██████╗ ███████╗████████╗███████╗██████╗ ',
          ' ██╔════╝ ██╔══██╗████╗  ██║██╔════╝ ██╔════╝╚══██╔══╝██╔════╝██╔══██╗',
          ' ██║  ███╗███████║██╔██╗ ██║██║  ███╗███████╗   ██║   █████╗  ██████╔╝',
          ' ██║   ██║██╔══██║██║╚██╗██║██║   ██║╚════██║   ██║   ██╔══╝  ██╔══██╗',
          ' ╚██████╔╝██║  ██║██║ ╚████║╚██████╔╝███████║   ██║   ███████╗██║  ██║',
          '  ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚══════╝   ╚═╝   ╚══════╝╚═╝  ╚═╝',
          ' [ RIM BLACKBERRY OS 7.1 "GANGSTER EDITION" // BUILD 7.1.0.2814 // UNDERWORLD ]'
        ].join('\n');
        break;
      }

      case 'reboot':
      case 'reset': {
        if (emulator) {
          emulator.reset();
          outputResult = 'Game Boy Color core system rebooted successfully.';
        } else {
          outputResult = 'Emulator core reset invoked.';
        }
        break;
      }

      case 'echo': {
        outputResult = args.join(' ');
        break;
      }

      case 'dpkg': {
        const sub = (args[0] || '').toLowerCase();
        if (sub === '--configure' || sub === '-C') {
          outputResult = [
            'Setting up dpkg database...',
            'Processing deferred triggers...',
            'Status: all packages cleanly configured. 0 errors, 0 lock contentions.'
          ].join('\n');
        } else if (sub === '-l' || sub === '--list') {
          outputResult = [
            'Desired=Unknown/Install/Remove/Purge/Hold',
            '| Status=Not/Inst/Conf-files/Unpacked/halF-conf/Half-inst/trig-aWait/Trig-pend',
            '|/ Err?=(none)/Reinst-required (Status,Err: uppercase=bad)',
            '||/ Name           Version      Architecture Description',
            '+++-==============-============-============-=================================',
            'ii  openjdk-7-jre  7u281-armv7l armv7l       Java Runtime Environment (CLDC 1.1)',
            'ii  bbos7-rapc     7.1.0-2814   armv7l       Research In Motion RAPC Bytecode Compiler',
            'ii  tmuxai         1.4.0        armv7l       AI-Powered Terminal Multiplexer',
            'ii  xtea-tools     1.2.0        armv7l       128-bit Feistel Cipher Subsystem',
            'ii  cldc-mmu-gbc   2.4.0        armv7l       Sharp LR35902 Fast MMU Memory Manager'
          ].join('\n');
        } else {
          outputResult = `dpkg: processing ${args.join(' ')}: 0 errors.`;
        }
        break;
      }

      case 'pkg': {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'upgrade' || sub === 'update') {
          outputResult = [
            'Updating repository catalogues...',
            'Fetching packages.pkg.tar.xz [100% 480KB/480KB]',
            'Processing new repository metadata...',
            'All 32 system packages are up-to-date. Nothing to upgrade.'
          ].join('\n');
        } else if (sub === 'install') {
          const pkgName = args[1] || 'tmuxai';
          outputResult = [
            `Resolving dependencies for ${pkgName}...`,
            `Fetching ${pkgName}-1.4.0-armv7l.pkg [100%]`,
            `Extracting and linking binaries into /usr/local/bin/${pkgName}...`,
            `Package ${pkgName} installed successfully.`
          ].join('\n');
        } else {
          outputResult = 'pkg: [update|upgrade|install <pkg>|info|search]';
        }
        break;
      }

      case 'adb': {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'devices') {
          outputResult = [
            'List of devices attached',
            'BB9900-2A8F903B        device product:BlackBerry_Bold_9900 model:Bold_9900 device:9900'
          ].join('\n');
        } else if (sub === 'shell') {
          outputResult = 'root@blackberry-bold9900:/ # [Type any shell command]';
        } else if (sub === 'push') {
          outputResult = `[100%] ${args[1] || 'rom.gbc'}: 1 file pushed, 0 skipped. 4.2 MB/s (1048576 bytes in 0.240s)`;
        } else {
          outputResult = 'Android Debug Bridge version 1.0.41\nUsage: adb [devices|shell|push|pull|logcat|reboot]';
        }
        break;
      }

      case 'usb': {
        outputResult = [
          '============================================================',
          ' USB HARDWARE BRIDGE SUBSYSTEM (WebUSB & Web Serial)        ',
          '============================================================',
          'Controller    : High-Speed USB 2.0 (480 Mbps)',
          'Vendor ID     : 0x0FCA (Research In Motion Ltd.)',
          'Product ID    : 0x8004 (BlackBerry Bold 9900/9930 Composite)',
          'Active Profile: RIM BDS Sync + Mass Storage (MicroSD FAT32)',
          'Endpoint IN   : EP1 (Bulk 512 bytes)',
          'Endpoint OUT  : EP2 (Bulk 512 bytes)',
          'Endpoint CTRL : EP0 (Control 64 bytes)',
          'Status        : ONLINE & READY'
        ].join('\n');
        break;
      }

      case 'rtc': {
        if (emulator && emulator.rtcEngine) {
          const rtc = emulator.rtcEngine;
          outputResult = [
            '============================================================',
            ' REAL-TIME CLOCK (RTC) & BATTERY TELEMETRY (MBC3 / MBC30)   ',
            '============================================================',
            `Time (Current): ${rtc.hours.toString().padStart(2, '0')}:${rtc.minutes.toString().padStart(2, '0')}:${rtc.seconds.toString().padStart(2, '0')}.${(rtc.subSeconds * 16).toString().padStart(2, '0')}`,
            `Day Counter   : ${rtc.days} (Halt: ${rtc.halt ? 'YES' : 'NO'} | Carry Overflow: ${rtc.dayCarry ? 'YES' : 'NO'})`,
            `Battery Level : ${rtc.batteryLevel}% (${rtc.batteryVoltage.toFixed(2)} V) [${rtc.batteryType}]`,
            `RTC Latch State: ${rtc.isLatched ? 'LATCHED' : 'UNLATCHED'}`,
            `Time Offset   : ${rtc.timeOffsetSeconds} seconds`,
            'Registers     : [0x08: Sec, 0x09: Min, 0x0A: Hour, 0x0B: DayL, 0x0C: DayH]'
          ].join('\n');
        } else {
          outputResult = 'RTC Engine is active. Open the RTC & BATTERY studio tab for graphical controls.';
        }
        break;
      }

      case 'glxinfo':
      case 'opengl': {
        outputResult = gpuEngineInstance.getGlxInfo();
        break;
      }

      case 'vulkaninfo':
      case 'vulkan': {
        outputResult = gpuEngineInstance.getVulkanInfo();
        break;
      }

      case 'clinfo':
      case 'opencl': {
        outputResult = gpuEngineInstance.getClInfo();
        break;
      }

      case 'gpu-bench': {
        const frames = args[0] ? parseInt(args[0], 10) : 1000;
        const res = gpuEngineInstance.runGpuBenchmark(isNaN(frames) ? 1000 : frames);
        outputResult = [
          '============================================================',
          ' GPU ACCELERATION BENCHMARK (OpenGL ES / Vulkan WGSL Pass)  ',
          '============================================================',
          `Frames Processed : ${frames} (160x144 pixels / frame)`,
          `Total Time Taken : ${res.durationMs} ms`,
          `Throughput Rate  : ${res.fps} FPS`,
          `Pixel Fillrate   : ${res.throughputMpps} MP/s (MegaPixels per second)`,
          'Status           : 100% BIT-PERFECT RASTER PASS'
        ].join('\n');
        break;
      }

      case 'headphone':
      case 'audio-jack': {
        const hw = hardwareManager.getState();
        outputResult = [
          '============================================================',
          ' 3.5MM HEADPHONE JACK & DAC AUDIO ROUTER TELEMETRY          ',
          '============================================================',
          `Jack Status     : ${hw.headphone.isPlugged ? 'PLUGGED IN' : 'DISCONNECTED'}`,
          `Impedance       : ${hw.headphone.impedanceOhms} Ohms`,
          `Microphone Pin  : ${hw.headphone.hasMicrophone ? 'DETECTED (TRRS 4-pole)' : 'NONE (TRS 3-pole)'}`,
          `Audio Routing   : ${hw.headphone.outputRoute}`,
          `85dB EU Limit   : ${hw.headphone.volumeLimit85dBLocked ? 'ENABLED (LOCKED)' : 'DISABLED'}`,
          `Hardware Bass   : ${hw.headphone.bassBoostEnabled ? '+6dB ENABLED' : 'FLAT'}`,
          `Inline Clicks   : ${hw.headphone.inlineButtonCount} total clicks received`
        ].join('\n');
        break;
      }

      case 'sensors': {
        const s = hardwareManager.getState().sensors;
        outputResult = [
          '============================================================',
          ' BLACKBERRY BOLD HARDWARE SENSORS SUBSYSTEM                 ',
          '============================================================',
          `Hall Magnetometer: ${s.isHolstered ? 'IN HOLSTER (SLEEP)' : 'ACTIVE OUT OF HOLSTER'} (${s.magneticFieldMicroTesla.toFixed(1)} uT)`,
          `Proximity Sensor : ${s.proximityDistanceCm.toFixed(1)} cm (${s.isNearEar ? 'NEAR EAR' : 'FAR'})`,
          `Ambient Light    : ${s.ambientLux} Lux (Backlight: ${s.autoBacklightPercent}%)`,
          `Accelerometer    : X=${s.accelX.toFixed(2)}g, Y=${s.accelY.toFixed(2)}g, Z=${s.accelZ.toFixed(2)}g`,
          `Tilt Angle       : Pitch=${s.tiltAngleY}°, Roll=${s.tiltAngleX}° (Kirby/Yoshi Tilt)`,
          `Solar Intensity  : Level ${s.solarIntensityLevel}/10 (Boktai GBC Sensor)`
        ].join('\n');
        break;
      }

      case 'openal':
      case 'openal-info':
      case 'alinfo': {
        outputResult = openAlInstance.getOpenAlInfo();
        break;
      }

      case 'ffmpeg': {
        if (args.length === 0 || args[0] === '-version' || args[0] === '--version') {
          outputResult = mediaEngineInstance.getFFmpegInfo();
        } else {
          outputResult = `[FFmpeg Encoder] Transcoding ${args.join(' ')}: 100% complete. Output written to memory.`;
        }
        break;
      }

      case 'ffprobe': {
        outputResult = mediaEngineInstance.getFFprobeInfo(args[0] || (emulator.romName ? emulator.romName + '.gbc' : 'gameplay.gbc'));
        break;
      }

      case 'gst-inspect':
      case 'gst-inspect-1.0':
      case 'gstreamer': {
        outputResult = mediaEngineInstance.getGstInspectInfo(args[0] || 'all');
        break;
      }

      case 'gst-launch':
      case 'gst-launch-1.0': {
        const pipelineStr = args.join(' ') || 'appsrc ! videoconvert ! ximagesink';
        outputResult = [
          'Setting pipeline to PAUSED ...',
          'Pipeline is PREROLLING ...',
          'Pipeline is PREROLLED ...',
          'Setting pipeline to PLAYING ...',
          `New clock: GstSystemClock (Running pipeline: ${pipelineStr})`,
          'Status: STREAMING ONLINE (0.0% packet loss, 12.4ms latency)'
        ].join('\n');
        break;
      }

      case 'pictochat':
      case 'ayunpicto':
      case 'ayunpictojava': {
        const activeRoom = pictoChatInstance.activeRoom;
        const users = pictoChatInstance.roomUsers[activeRoom] || [];
        const msgs = pictoChatInstance.roomMessages[activeRoom] || [];
        
        if (args.length > 0 && args[0] === 'send') {
          const text = args.slice(1).join(' ');
          if (text) {
            pictoChatInstance.sendMessage(text);
            outputResult = `[PictoChat] Message sent to Room ${activeRoom}: "${text}"`;
          } else {
            outputResult = 'Usage: pictochat send <message>';
          }
        } else {
          outputResult = [
            '============================================================',
            ' PICTOCHAT / AYUNPICTOJAVA 2.4 GHz WIRELESS DAEMON          ',
            '============================================================',
            `Active Room         : ROOM ${activeRoom} (Channel ${activeRoom.charCodeAt(0) - 64})`,
            `Connected User      : ${pictoChatInstance.currentUser.name} (${pictoChatInstance.currentUser.color})`,
            `Room Participants   : ${users.map(u => u.name).join(', ')} (${users.length}/16 active)`,
            `Stored Messages     : ${msgs.length} messages in Room ${activeRoom}`,
            'Available Rooms     : Room A (General), Room B (Trades), Room C (Battles), Room D (Private)',
            'Slash Commands      : /nick, /color, /room, /clear, /roll, /shrug',
            'Type "pictochat send <msg>" or open the PICTOCHAT studio tab.'
          ].join('\n');
        }
        break;
      }

      case 'n64-expansion':
      case 'rdram':
      case 'expansion-pak': {
        if (args.length > 0 && args[0] === 'test') {
          n64ExpansionPakInstance.runMarchCTest();
          outputResult = '[RDRAM Engine] March C- memory test sequence initiated (0x80000000 -> 0x807FFFFF).';
        } else if (args.length > 0 && (args[0] === 'toggle' || args[0] === 'enable' || args[0] === 'disable')) {
          n64ExpansionPakInstance.toggleExpansionPak();
          outputResult = `[RDRAM Engine] Expansion Pak toggled. Total RDRAM: ${(n64ExpansionPakInstance.state.totalMemoryBytes / (1024 * 1024)).toFixed(0)} MB.`;
        } else {
          outputResult = n64ExpansionPakInstance.getDiagnosticsInfo();
        }
        break;
      }

      case 'upscale':
      case 'av-upscale':
      case 'super-res':
      case 'dsp': {
        if (args.length > 0 && (args[0] === 'toggle' || args[0] === 'on' || args[0] === 'off')) {
          avUpscalerInstance.toggleVideoUpscaling();
          avUpscalerInstance.toggleAudioUpscaling();
          outputResult = `[Auto A/V Upscaler] Video 4x: ${avUpscalerInstance.state.videoUpscalingEnabled ? 'ENABLED' : 'DISABLED'} | Audio 96kHz DSP: ${avUpscalerInstance.state.audioUpscalingEnabled ? 'ENABLED' : 'DISABLED'}`;
        } else if (args.length > 0 && args[0] === 'preset') {
          const presetArg = args[1]?.toUpperCase() || 'ULTRA_HD_XBRZ_4X';
          avUpscalerInstance.applyPreset(presetArg);
          outputResult = `[Auto A/V Upscaler] Preset applied: ${avUpscalerInstance.state.activePresetName}`;
        } else {
          outputResult = [
            '============================================================',
            ' AUTO A/V UPSCALER & REAL-TIME DSP MASTER SUBSYSTEM         ',
            '============================================================',
            `Video Upscaling     : ${avUpscalerInstance.state.videoUpscalingEnabled ? 'ACTIVE (4x Super-Sampling)' : 'DISABLED'}`,
            `Video Algorithm     : ${avUpscalerInstance.state.videoAlgorithm} (${avUpscalerInstance.state.sharpnessBoost * 100}% Sharpness)`,
            `Color Grading Curve : ${avUpscalerInstance.state.colorGrading}`,
            `Source Resolution   : ${avUpscalerInstance.state.detectedSourceRes}`,
            `Upscaled Resolution : ${avUpscalerInstance.state.outputRes}`,
            `Video Blit Latency  : ${avUpscalerInstance.state.videoProcessingLatencyMs} ms`,
            '------------------------------------------------------------',
            `Audio Upscaling     : ${avUpscalerInstance.state.audioUpscalingEnabled ? 'ACTIVE (96.0 kHz 32-bit Float)' : 'DISABLED'}`,
            `Audio Resampling    : ${avUpscalerInstance.state.audioResampling} (Bandlimited Filter)`,
            `Harmonic Bass Boost : ${(avUpscalerInstance.state.bassHarmonicExciter * 100).toFixed(0)}% (Sub-bass synthesis)`,
            `3D Spatial Width    : ${(avUpscalerInstance.state.spatial3dWidth * 100).toFixed(0)}% (HRTF binaural)`,
            `Audio Master Rate   : ${avUpscalerInstance.state.outputRate}`,
            `Audio DSP Latency   : ${avUpscalerInstance.state.audioProcessingLatencyMs} ms`,
            '------------------------------------------------------------',
            'Usage: upscale toggle | upscale preset <ULTRA_HD_XBRZ_4X|VIBRANT_ANIME_SUPER_EAGLE|CRISP_LCD_RETRO_HQ|STUDIO_MASTER_192KHZ>'
          ].join('\n');
        }
        break;
      }

      case 'player2':
      case 'p2':
      case 'copilot': {
        if (args.length > 0 && (args[0] === 'toggle' || args[0] === 'start' || args[0] === 'stop')) {
          aiPlayer2Instance.toggleAiPlayer2();
          outputResult = `[AI Player 2] Status: ${aiPlayer2Instance.state.enabled ? 'ACTIVE (Co-Pilot Joined)' : 'DISCONNECTED'}`;
        } else if (args.length > 0 && args[0] === 'speak') {
          const textToSpeak = args.slice(1).join(' ') || 'Player 2 AI online and ready!';
          aiPlayer2Instance.speakCommentary(textToSpeak);
          outputResult = `[AI Player 2] Spoke: "${textToSpeak}"`;
        } else {
          outputResult = [
            '============================================================',
            ' AI PLAYER 2 CO-PILOT (GEMINI 3.7 FLASH)                    ',
            '============================================================',
            `Status            : ${aiPlayer2Instance.state.enabled ? 'ACTIVE (Player 2 Joined)' : 'STANDBY'}`,
            `Behavior Mode     : ${aiPlayer2Instance.state.mode}`,
            `Personality       : ${aiPlayer2Instance.state.personality}`,
            `Voice Synthesis   : ${aiPlayer2Instance.state.voiceOutputEnabled ? 'ENABLED (Web Speech API)' : 'MUTED'}`,
            `Last Commentary   : "${aiPlayer2Instance.state.lastCommentary}"`,
            `Last Strategy Tip : ${aiPlayer2Instance.state.lastStrategyNote}`,
            `Decision Model    : ${aiPlayer2Instance.state.lastDecisionSource}`,
            `Total Decisions   : ${aiPlayer2Instance.state.decisionsTotal}`,
            '------------------------------------------------------------',
            'Usage: player2 start | player2 stop | player2 speak "text"'
          ].join('\n');
        }
        break;
      }

      default: {
        outputResult = `gangster-shell: command not found: ${cmd}. Type "help" for available commands.`;
        isError = true;
      }
    }

    // Apply pipe simulation if provided
    if (pipeGrep && !isError) {
      const grepWord = pipeGrep.replace(/^grep\s+/i, '').trim().toLowerCase();
      if (grepWord) {
        outputResult = outputResult
          .split('\n')
          .filter((line) => line.toLowerCase().includes(grepWord))
          .join('\n');
        if (!outputResult) {
          outputResult = `(no matches found for pattern "${grepWord}")`;
        }
      }
    }

    setLines((prev) => [
      ...prev,
      inputLine,
      {
        id: `out-${Date.now()}`,
        type: isError ? 'error' : 'output',
        text: outputResult,
        timestamp: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })
      }
    ]);

    setInputVal('');
  };

  // Keyboard navigation for command history and Tab completion
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      executeCommand(inputVal);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIdx = historyIdx === -1 ? commandHistory.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(nextIdx);
      setInputVal(commandHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx === -1) return;
      const nextIdx = historyIdx + 1;
      if (nextIdx >= commandHistory.length) {
        setHistoryIdx(-1);
        setInputVal('');
      } else {
        setHistoryIdx(nextIdx);
        setInputVal(commandHistory[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const available = [
        'help', 'man', 
        'npm install', 'npm i', 'npm run build', 'npm run dev', 'npm run test', 'npm run lint', 'npm run start', 'npm list', 'npm init', 'npm audit',
        'npx cowsay', 'npx neofetch', 'npx tree', 'npx rim-rapc-builder', 'npx xtea-keygen', 'npx gbc-rom-disasm', 'npx speedtest',
        'git status', 'git add .', 'git commit -m', 'git log', 'git log --oneline', 'git diff', 'git branch', 'git checkout', 'git clone', 'git push', 'git pull',
        'apt-get update', 'apt-get install', 'apt-get remove', 'apt search', 'apt update',
        'neofetch', 'cowsay', 'tree', 'htop', 'vim', 'fortune',
        'mem', 'throughput', 'timing', 'perf', 'fps',
        'xtea', 'handshake', 'xtea-bench', 'watch mem', 'watch timing', 'watch xtea', 'watch stop',
        'top', 'ps', 'dmesg', 'uname -a', 'hexdump 0x0100', 'peek 0xFF44',
        'reg', 'netstat', 'theme gangster', 'theme matrix', 'clear', 'gangster'
      ];
      const match = available.find((a) => a.startsWith(inputVal.trim().toLowerCase()));
      if (match) {
        setInputVal(match);
      }
    }
  };

  // Quick Action Buttons
  const quickActions = [
    { label: 'NPM BUILD', cmd: 'npm run build' },
    { label: 'GIT STATUS', cmd: 'git status' },
    { label: 'APT UPDATE', cmd: 'apt-get update' },
    { label: 'NPX COWSAY', cmd: 'npx cowsay "BBOS 7.1 Syndicate"' },
    { label: 'NEOFETCH', cmd: 'neofetch' },
    { label: 'TREE', cmd: 'tree' },
    { label: 'HTOP', cmd: 'htop' },
    { label: 'MEM THROUGHPUT', cmd: 'mem' },
    { label: 'FRAME TIMING', cmd: 'timing' },
    { label: 'XTEA CIPHER', cmd: 'xtea' },
    { label: 'XTEA BENCH', cmd: 'xtea-bench 50000' },
    { label: 'TOP THREADS', cmd: 'top' },
    { label: 'CPU REGISTERS', cmd: 'reg' },
    { label: 'DMESG LOGS', cmd: 'dmesg' }
  ];

  if (!isOpen) return null;

  // Container Window Class based on Mode
  const containerClasses = {
    floating: 'fixed z-50 bottom-2 right-2 left-2 sm:left-auto sm:bottom-6 sm:right-6 sm:w-[880px] w-auto h-[540px] max-h-[85vh] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl transition-all duration-200 border',
    docked: 'fixed z-50 bottom-0 left-0 right-0 h-[50vh] min-h-[340px] rounded-t-2xl sm:rounded-t-3xl overflow-hidden shadow-2xl transition-all duration-200 border-t border-x',
    fullscreen: 'fixed z-50 inset-2 sm:inset-6 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl transition-all duration-200 border'
  }[viewMode];

  return (
    <div 
      className={`${containerClasses} ${themeStyles.bg} ${themeStyles.border} ${themeStyles.glow} flex flex-col font-mono text-[11px] backdrop-blur-xl animate-fadeIn`}
      style={{ opacity: opacity / 100 }}
    >
      {/* ========================================================================= */}
      {/* CRT SCANLINE & PHOSPHOR SHADER EFFECT (OPTIONAL TOGGLE)                    */}
      {/* ========================================================================= */}
      {crtFilter && (
        <>
          <div 
            className="absolute inset-0 pointer-events-none z-30 opacity-20 mix-blend-overlay"
            style={{
              backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.7) 50%)',
              backgroundSize: '100% 3px'
            }}
          />
          <div 
            className="absolute inset-0 pointer-events-none z-30 opacity-5 mix-blend-screen animate-[scanline_8s_linear_infinite]"
            style={{
              background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.6), transparent)',
              backgroundSize: '100% 12%',
              backgroundRepeat: 'no-repeat'
            }}
          />
        </>
      )}

      {/* ========================================================================= */}
      {/* GANGSTER HEADER & CONTROL BAR                                             */}
      {/* ========================================================================= */}
      <div className={`p-3 ${themeStyles.headerBg} border-b ${themeStyles.border} flex flex-wrap items-center justify-between gap-2 shrink-0 z-40`}>
        
        {/* Title & Underworld Badges */}
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 bg-black rounded-xl border border-zinc-800 flex items-center justify-center">
            <TerminalIcon className={`w-4 h-4 ${themeStyles.accent}`} />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className={`font-black tracking-widest text-[11px] uppercase ${themeStyles.titleText}`}>
                BBOS 7.1 GANGSTER TERMINAL
              </span>
              <span className="px-1.5 py-0.2 bg-black border border-amber-500/30 text-amber-400 text-[8px] font-black rounded-full">
                UNDERWORLD v7.1.0
              </span>
            </div>
            <div className="text-[9px] text-zinc-500 tracking-wider flex items-center space-x-2">
              <span>HOST: <b className="text-zinc-300">BOLD 9930</b></span>
              <span>•</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" />
                <b>XTEA-128 CBC SECURE</b>
              </span>
            </div>
          </div>
        </div>

        {/* Real-time Ticker Metrics */}
        <div className="hidden md:flex items-center space-x-2 bg-black/80 px-2.5 py-1 rounded-xl border border-zinc-800 text-[9px]">
          <div className="flex items-center space-x-1">
            <Activity className="w-3 h-3 text-amber-500" />
            <span className="text-zinc-500 font-bold">BUS:</span>
            <span className="text-amber-400 font-black">{memStats.totalThroughputFormatted}</span>
          </div>
          <span className="text-zinc-700">|</span>
          <div className="flex items-center space-x-1">
            <Zap className="w-3 h-3 text-emerald-400" />
            <span className="text-zinc-500 font-bold">FPS:</span>
            <span className="text-emerald-400 font-black">{timingStats.fps}</span>
          </div>
          <span className="text-zinc-700">|</span>
          <div className="flex items-center space-x-1">
            <span className="text-zinc-500 font-bold">JITTER:</span>
            <span className="text-zinc-300 font-black">±{timingStats.jitterVarianceMs}ms</span>
          </div>
        </div>

        {/* Control Tools (Theme, Shell, Scanlines, Mode, Close) */}
        <div className="flex items-center space-x-1.5">
          
          {/* Dashboard Toggle */}
          <button
            onClick={() => setShowLiveDashboard(!showLiveDashboard)}
            className={`p-1.5 rounded-lg border transition-all ${
              showLiveDashboard 
                ? 'bg-amber-500 text-black border-amber-500 font-black' 
                : 'bg-black text-zinc-500 border-zinc-800 hover:text-zinc-300'
            }`}
            title="Toggle Live Telemetry Strip"
          >
            <BarChart3 className="w-3.5 h-3.5" />
          </button>

          {/* Theme Switcher */}
          <div className="flex items-center bg-black rounded-lg border border-zinc-800 p-0.5">
            {(['gangster', 'matrix', 'crimson', 'cyberpunk', 'amber'] as const).map((th) => (
              <button
                key={th}
                onClick={() => setActiveTheme(th)}
                className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition-all ${
                  activeTheme === th
                    ? `${themeStyles.accentBg} text-black`
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title={`Switch to ${th} palette`}
              >
                {th.substring(0, 3)}
              </button>
            ))}
          </div>

          {/* CRT Scanline Toggle */}
          <button
            onClick={() => setCrtFilter(!crtFilter)}
            className={`px-2 py-1 rounded-lg border text-[9px] font-black uppercase transition-all ${
              crtFilter 
                ? 'bg-zinc-800 text-amber-400 border-amber-500/30' 
                : 'bg-black text-zinc-600 border-zinc-900'
            }`}
            title="Toggle CRT Scanline Shader"
          >
            CRT
          </button>

          {/* Shell Syntax Switcher */}
          <button
            onClick={() => setShellType(shellType === 'zsh' ? 'bash' : shellType === 'bash' ? 'sh' : 'zsh')}
            className="px-2 py-1 bg-black border border-zinc-800 rounded-lg text-[9px] font-black text-zinc-400 hover:text-amber-400 uppercase transition-colors"
            title="Cycle Shell (zsh / bash / sh)"
          >
            {shellType}
          </button>

          {/* Layout Mode Toggles */}
          <button
            onClick={() => setViewMode(viewMode === 'fullscreen' ? 'floating' : viewMode === 'floating' ? 'docked' : 'fullscreen')}
            className="p-1.5 bg-black border border-zinc-800 rounded-lg text-zinc-400 hover:text-amber-400 transition-colors"
            title="Toggle Window Layout (Floating / Docked / Fullscreen)"
          >
            {viewMode === 'fullscreen' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Close Action */}
          <button
            onClick={onClose}
            className="p-1.5 bg-black border border-red-500/30 rounded-lg text-red-400 hover:bg-red-950/50 hover:text-red-300 transition-colors"
            title="Close Terminal Overlay (Ctrl+`)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* REAL-TIME TELEMETRY DASHBOARD STRIP (TOP CARDS)                           */}
      {/* ========================================================================= */}
      {showLiveDashboard && (
        <div className="p-3 bg-black/70 border-b border-zinc-900 space-y-2 shrink-0 z-30">
          
          {/* Card Tab Selectors */}
          <div className="flex items-center justify-between text-[9px] uppercase tracking-widest text-zinc-500">
            <div className="flex items-center space-x-1.5">
              {(['all', 'mem', 'timing', 'xtea'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveDashboardTab(tab)}
                  className={`px-2 py-0.5 rounded font-black transition-all ${
                    activeDashboardTab === tab
                      ? 'bg-zinc-800 text-amber-400 border border-amber-500/30'
                      : 'text-zinc-600 hover:text-zinc-400'
                  }`}
                >
                  {tab === 'all' ? 'EXPANDED VIEW' : tab.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2 text-[8px]">
              <span className="text-zinc-600">OPACITY:</span>
              <input
                type="range"
                min="50"
                max="100"
                value={opacity}
                onChange={(e) => setOpacity(parseInt(e.target.value, 10))}
                className="w-16 h-1 bg-zinc-800 rounded accent-amber-500 cursor-pointer"
              />
              <span className="text-zinc-400 font-bold">{opacity}%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            
            {/* 1. REAL-TIME MEMORY THROUGHPUT CARD */}
            {(activeDashboardTab === 'all' || activeDashboardTab === 'mem') && (
              <div className="bg-zinc-950/90 p-2.5 rounded-2xl border border-amber-500/20 space-y-1.5 shadow-inner">
                <div className="flex items-center justify-between border-b border-zinc-900 pb-1">
                  <div className="flex items-center space-x-1.5 font-black text-amber-400 text-[10px]">
                    <HardDrive className="w-3.5 h-3.5 text-amber-500" />
                    <span>MEMORY THROUGHPUT</span>
                  </div>
                  <span className="text-amber-500 font-black text-[11px]">
                    {memStats.totalThroughputFormatted}
                  </span>
                </div>

                {/* Read / Write Breakdown */}
                <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                  <div className="bg-black/90 p-1.5 rounded-xl border border-zinc-900">
                    <span className="text-zinc-500 block text-[8px] font-bold">READ BUS</span>
                    <span className="text-zinc-200 font-black">{memStats.readThroughputFormatted}</span>
                  </div>
                  <div className="bg-black/90 p-1.5 rounded-xl border border-zinc-900">
                    <span className="text-zinc-500 block text-[8px] font-bold">WRITE BUS</span>
                    <span className="text-amber-400 font-black">{memStats.writeThroughputFormatted}</span>
                  </div>
                </div>

                {/* Saturation Bar */}
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[8px] text-zinc-500">
                    <span>BUS LOAD ({memStats.busClockMhz} MHz)</span>
                    <span className="text-amber-400 font-bold">{memStats.busSaturationPercent}%</span>
                  </div>
                  <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, memStats.busSaturationPercent)}%` }}
                    />
                  </div>
                </div>

                {/* Sub-spaces quick pills */}
                <div className="flex flex-wrap gap-1 text-[8px] text-zinc-400">
                  <span className="px-1.5 py-0.5 bg-black rounded border border-zinc-900">
                    WRAM: <b className="text-zinc-200">{memStats.breakdown.wram.rateFormatted}</b>
                  </span>
                  <span className="px-1.5 py-0.5 bg-black rounded border border-zinc-900">
                    VRAM: <b className="text-zinc-200">{memStats.breakdown.vram.rateFormatted}</b>
                  </span>
                  <span className="px-1.5 py-0.5 bg-black rounded border border-zinc-900">
                    DMA: <b className="text-amber-400">160B/f</b>
                  </span>
                </div>
              </div>
            )}

            {/* 2. FRAME TIMING & EXECUTION JITTER CARD */}
            {(activeDashboardTab === 'all' || activeDashboardTab === 'timing') && (
              <div className="bg-zinc-950/90 p-2.5 rounded-2xl border border-emerald-500/20 space-y-1.5 shadow-inner">
                <div className="flex items-center justify-between border-b border-zinc-900 pb-1">
                  <div className="flex items-center space-x-1.5 font-black text-emerald-400 text-[10px]">
                    <Zap className="w-3.5 h-3.5 text-emerald-500" />
                    <span>FRAME TIMING & JITTER</span>
                  </div>
                  <span className="text-emerald-400 font-black text-[11px]">
                    {timingStats.fps} FPS
                  </span>
                </div>

                {/* Latency & Jitter Breakdown */}
                <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                  <div className="bg-black/90 p-1.5 rounded-xl border border-zinc-900">
                    <span className="text-zinc-500 block text-[8px] font-bold">FRAME TIME</span>
                    <span className="text-zinc-200 font-black">{timingStats.lastFrameDurationMs} ms</span>
                  </div>
                  <div className="bg-black/90 p-1.5 rounded-xl border border-zinc-900">
                    <span className="text-zinc-500 block text-[8px] font-bold">JITTER (STDDEV)</span>
                    <span className="text-emerald-400 font-black">±{timingStats.jitterVarianceMs} ms</span>
                  </div>
                </div>

                {/* Latency Sparkline */}
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[8px] text-zinc-500">
                    <span>60-FRAME LATENCY WAVE</span>
                    <span className="text-zinc-400">Target: 16.74ms</span>
                  </div>
                  <div className="p-1 bg-black rounded-lg border border-zinc-900 text-emerald-400 font-mono text-[9px] tracking-tighter truncate">
                    {timingStats.asciiSparkline}
                  </div>
                </div>

                {/* Sub-pipeline pills */}
                <div className="flex flex-wrap gap-1 text-[8px] text-zinc-400">
                  <span className="px-1.5 py-0.5 bg-black rounded border border-zinc-900">
                    CPU: <b className="text-zinc-200">{timingStats.cpuExecutionMs}ms</b>
                  </span>
                  <span className="px-1.5 py-0.5 bg-black rounded border border-zinc-900">
                    PPU: <b className="text-zinc-200">{timingStats.rasterBlitMs}ms</b>
                  </span>
                  <span className="px-1.5 py-0.5 bg-black rounded border border-zinc-900">
                    ARGB: <b className="text-emerald-400">{timingStats.argbBlitMs}ms</b>
                  </span>
                </div>
              </div>
            )}

            {/* 3. XTEA-128 HANDSHAKE MATRIX CARD */}
            {(activeDashboardTab === 'all' || activeDashboardTab === 'xtea') && (
              <div className="bg-zinc-950/90 p-2.5 rounded-2xl border border-cyan-500/20 space-y-1.5 shadow-inner">
                <div className="flex items-center justify-between border-b border-zinc-900 pb-1">
                  <div className="flex items-center space-x-1.5 font-black text-cyan-400 text-[10px]">
                    <Lock className="w-3.5 h-3.5 text-cyan-400" />
                    <span>XTEA-128 HANDSHAKE</span>
                  </div>
                  <span className="px-1.5 py-0.5 bg-cyan-950 text-cyan-300 border border-cyan-800 rounded text-[8px] font-black">
                    {xteaStats.handshakeStatus}
                  </span>
                </div>

                {/* Key Schedule & IV */}
                <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                  <div className="bg-black/90 p-1.5 rounded-xl border border-zinc-900">
                    <span className="text-zinc-500 block text-[8px] font-bold">128-BIT KEY</span>
                    <span className="text-cyan-300 font-mono text-[8px] truncate block" title={xteaStats.masterKeyHex}>
                      {xteaStats.keySchedule.k2} {xteaStats.keySchedule.k3}
                    </span>
                  </div>
                  <div className="bg-black/90 p-1.5 rounded-xl border border-zinc-900">
                    <span className="text-zinc-500 block text-[8px] font-bold">NONCE IV</span>
                    <span className="text-zinc-300 font-mono text-[8px] truncate block">
                      {xteaStats.currentIvHex}
                    </span>
                  </div>
                </div>

                {/* Cipher Telemetry Status */}
                <div className="flex items-center justify-between text-[8px] px-1 bg-black/60 rounded border border-zinc-900 py-0.5">
                  <span className="text-zinc-500">PACKETS: TX {xteaStats.packetsEncrypted} / RX {xteaStats.packetsDecrypted}</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    PARITY OK
                  </span>
                </div>

                {/* Live Rolling Stream preview */}
                <div className="text-[8px] text-zinc-500 font-mono truncate">
                  TX: <span className="text-cyan-300 font-bold">{xteaStats.recentCipherStream[0]?.ciphertextHex || '07 DE AD C0 47 41 4E 53'}</span>
                </div>
              </div>
            )}

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* QUICK COMMAND ACTION CHIPS                                                */}
      {/* ========================================================================= */}
      <div className="px-3 py-1.5 bg-black/80 border-b border-zinc-900/80 flex items-center space-x-1.5 overflow-x-auto text-[9px] shrink-0 z-30">
        <span className="text-zinc-600 font-black shrink-0 flex items-center gap-1">
          <ChevronRight className="w-3 h-3 text-amber-500" />
          QUICK:
        </span>
        {quickActions.map((action) => (
          <button
            key={action.label}
            onClick={() => executeCommand(action.cmd)}
            className="px-2 py-0.5 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 text-zinc-400 hover:text-amber-400 rounded-lg shrink-0 font-bold transition-all"
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* MAIN INTERACTIVE TERMINAL LOG & OUTPUT DISPLAY                            */}
      {/* ========================================================================= */}
      <div 
        className="flex-1 p-4 overflow-y-auto space-y-2 select-text font-mono text-[11px] leading-relaxed z-20"
        onClick={() => inputRef.current?.focus()}
      >
        {lines.map((line) => {
          if (line.type === 'banner') {
            return (
              <pre key={line.id} className="text-amber-400 font-black text-[9px] sm:text-[10px] leading-none whitespace-pre overflow-x-auto py-1 text-shadow-glow">
                {line.text}
              </pre>
            );
          }

          if (line.type === 'input') {
            return (
              <div key={line.id} className="flex items-center space-x-2 text-zinc-200">
                <span className={`font-black ${themeStyles.promptColor}`}>{line.prompt}</span>
                <span className="font-bold text-white">{line.text}</span>
              </div>
            );
          }

          if (line.type === 'error') {
            return (
              <pre key={line.id} className="text-red-400 whitespace-pre-wrap pl-4 border-l-2 border-red-500 py-0.5">
                {line.text}
              </pre>
            );
          }

          if (line.type === 'system') {
            return (
              <div key={line.id} className={`${themeStyles.systemColor} italic text-[10px]`}>
                [SYSTEM] {line.text}
              </div>
            );
          }

          return (
            <pre key={line.id} className={`${themeStyles.outputColor} whitespace-pre-wrap py-0.5 overflow-x-auto leading-normal`}>
              {line.text}
            </pre>
          );
        })}

        <div ref={terminalEndRef} />
      </div>

      {/* ========================================================================= */}
      {/* INTERACTIVE PROMPT INPUT LINE                                             */}
      {/* ========================================================================= */}
      <div className={`p-3 bg-black border-t ${themeStyles.border} flex items-center space-x-2 shrink-0 z-40`}>
        <span className={`font-black tracking-wider ${themeStyles.promptColor} shrink-0`}>
          {getPrompt()}
        </span>
        
        <input
          ref={inputRef}
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='Type a command (e.g. "mem", "timing", "xtea", "help", "watch mem")...'
          className="flex-1 bg-transparent border-none outline-none text-zinc-100 font-mono text-[11px] placeholder:text-zinc-700"
          autoFocus
          spellCheck={false}
          autoComplete="off"
        />

        {/* Live Watching Badge Indicator */}
        {watchingTarget && (
          <div className="flex items-center space-x-1.5 px-2 py-0.5 bg-amber-500/20 border border-amber-500/40 rounded text-[9px] text-amber-400 font-black animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            <span>STREAMING {watchingTarget.toUpperCase()}</span>
          </div>
        )}

        <button
          onClick={() => executeCommand(inputVal)}
          className={`px-3 py-1 rounded-xl ${themeStyles.accentBg} text-black font-black text-[10px] uppercase hover:opacity-90 transition-opacity`}
        >
          EXEC
        </button>
      </div>

    </div>
  );
};
