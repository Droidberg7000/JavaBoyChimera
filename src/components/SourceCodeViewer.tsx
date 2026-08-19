import React, { useState, useMemo } from 'react';
import { 
  Folder, 
  FileCode, 
  CheckCircle, 
  Copy, 
  Terminal, 
  Download, 
  Search, 
  FileText, 
  Cpu, 
  Sparkles, 
  Radio, 
  Volume2, 
  Activity, 
  Layers, 
  HardDrive 
} from 'lucide-react';
import { SideloadBundleGenerator } from '../utils/sideloadBundleGenerator';

interface SourceFileItem {
  path: string;
  name: string;
  category: 'manifest' | 'core' | 'graphics' | 'audio' | 'peripherals' | 'diagnostics';
  language: string;
  description: string;
  getContent: () => string;
}

const ALL_REPOSITORY_FILES: SourceFileItem[] = [
  // 1. MANIFESTS & BUILD AUTOMATION
  {
    path: '/build.xml',
    name: 'build.xml',
    category: 'manifest',
    language: 'xml',
    description: 'Apache Ant Build Script with Modern JDK 11 SE compilation, retroverify bytecode down-sampling, and RAPC packaging.',
    getContent: () => SideloadBundleGenerator.getBuildXmlContent()
  },
  {
    path: '/build.properties',
    name: 'build.properties',
    category: 'manifest',
    language: 'properties',
    description: 'Dual-JDK environment path mapping for modern JDK 11 and legacy BlackBerry JDE 7.1.0 toolchain.',
    getContent: () => SideloadBundleGenerator.getBuildPropertiesContent()
  },
  {
    path: '/deploy.sh',
    name: 'deploy.sh',
    category: 'manifest',
    language: 'bash',
    description: 'Automated 1-Click Unix shell script for device flashing, erasing, and real-time event log streaming via javaloader.',
    getContent: () => SideloadBundleGenerator.getDeployShellScriptSource()
  },

  {
    path: '/INSTALL_ALL_IN_ONE.bat',
    name: 'INSTALL_ALL_IN_ONE.bat',
    category: 'manifest',
    language: 'batch',
    description: 'Automated Windows batch environment detector, SDK builder, and USB flash pipeline.',
    getContent: () => SideloadBundleGenerator.getAllInOneInstallerScriptSource('JavaBoyChimera')
  },
  {
    path: '/install_all_in_one.sh',
    name: 'install_all_in_one.sh',
    category: 'manifest',
    language: 'bash',
    description: 'Automated Linux/macOS all-in-one shell installer and preverification script.',
    getContent: () => SideloadBundleGenerator.getAllInOneShellInstallerScriptSource('JavaBoyChimera')
  },
  {
    path: '/matchmaking_server.py',
    name: 'matchmaking_server.py',
    category: 'manifest',
    language: 'python',
    description: 'Zero-dependency standalone Python 3 matchmaking relay server for local Wi-Fi netplay.',
    getContent: () => SideloadBundleGenerator.getPythonMatchmakerSource()
  },
  {
    path: '/JavaBoyChimera.jad',
    name: 'JavaBoyChimera.jad',
    category: 'manifest',
    language: 'properties',
    description: 'BlackBerry Application Descriptor Manifest with CLDC-1.1 and MIDP-2.1 runtime specifications.',
    getContent: () => SideloadBundleGenerator.getJadContent('JavaBoyChimera', 142856, 142856)
  },
  {
    path: '/JavaBoyChimera.alx',
    name: 'JavaBoyChimera.alx',
    category: 'manifest',
    language: 'xml',
    description: 'BlackBerry Desktop Software Application Loader XML manifest for offline desktop sync.',
    getContent: () => SideloadBundleGenerator.getAlxContent('JavaBoyChimera')
  },
  {
    path: '/README.md',
    name: 'README.md',
    category: 'manifest',
    language: 'markdown',
    description: 'Comprehensive project architecture documentation and performance guidelines.',
    getContent: () => SideloadBundleGenerator.getNativeReadme()
  },
  {
    path: '/BUILDING_BBOS7.md',
    name: 'BUILDING_BBOS7.md',
    category: 'manifest',
    language: 'markdown',
    description: 'BlackBerry OS 7.1 SDK build documentation and prerequisites.',
    getContent: () => SideloadBundleGenerator.getSideloadReadme()
  },

  // 2. ULTRA-KERNEL & CPU CORE
  {
    path: '/src/com/chimera/gbc/GbcUltraKernel.java',
    name: 'GbcUltraKernel.java',
    category: 'core',
    language: 'java',
    description: 'Ultra-Kernel Core with Token-Threaded Register Mapping and JVM variable pinning (iload_1 to iload_10).',
    getContent: () => SideloadBundleGenerator.getUltraKernelSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcUltraRouter.java',
    name: 'GbcUltraRouter.java',
    category: 'core',
    language: 'java',
    description: 'Instruction extension router to avoid method size limits and handle complex opcodes.',
    getContent: () => SideloadBundleGenerator.getUltraRouterSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcUltraEngine.java',
    name: 'GbcUltraEngine.java',
    category: 'core',
    language: 'java',
    description: 'Asynchronous timing engine with zero-allocation 60 FPS clock synchronization.',
    getContent: () => SideloadBundleGenerator.getUltraEngineSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcCbProcessor.java',
    name: 'GbcCbProcessor.java',
    category: 'core',
    language: 'java',
    description: 'Dedicated 256-opcode CB bitwise manipulation engine (RLC, RRC, BIT, RES, SET, SWAP).',
    getContent: () => SideloadBundleGenerator.getCbProcessorSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcContiguousMbc.java',
    name: 'GbcContiguousMbc.java',
    category: 'core',
    language: 'java',
    description: 'High-performance flat array Memory Bank Controller supporting ROM/RAM banking for MBC1, MBC3, MBC5.',
    getContent: () => SideloadBundleGenerator.getContiguousMbcSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcHeaderParser.java',
    name: 'GbcHeaderParser.java',
    category: 'core',
    language: 'java',
    description: 'ROM Cartridge Header Validator and CGB/DMG hardware flag analyzer.',
    getContent: () => SideloadBundleGenerator.getHeaderParserSource()
  },
  {
    path: '/src/com/chimera/gbc/JavaBoyChimeraEngine.java',
    name: 'JavaBoyChimeraEngine.java',
    category: 'core',
    language: 'java',
    description: 'Modern JDK compilation bridge and master hardware orchestration engine.',
    getContent: () => SideloadBundleGenerator.getModernEngineSource()
  },


  // 3. GRAPHICS & SCANLINE PIPELINE
  {
    path: '/src/com/chimera/gbc/GbcScanlineEngine.java',
    name: 'GbcScanlineEngine.java',
    category: 'graphics',
    language: 'java',
    description: '30Hz Interlaced Scanline Rendering Engine with dirty line detection and 2x pixel scaling.',
    getContent: () => SideloadBundleGenerator.getScanlineEngineSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcMonolithicScreen.java',
    name: 'GbcMonolithicScreen.java',
    category: 'graphics',
    language: 'java',
    description: 'Native BlackBerry Field with direct ARGB backbuffer blitting and QWERTY KeypadListener hooks.',
    getContent: () => SideloadBundleGenerator.getMonolithicScreenSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcUltraScreen.java',
    name: 'GbcUltraScreen.java',
    category: 'graphics',
    language: 'java',
    description: 'DirectGraphics accelerated rendering pipeline for BlackBerry Bold 9900/9930 (640x480).',
    getContent: () => SideloadBundleGenerator.getUltraScreenSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcOsdRenderer.java',
    name: 'GbcOsdRenderer.java',
    category: 'graphics',
    language: 'java',
    description: 'Zero-allocation On-Screen Display (OSD) bitmap font rendering engine.',
    getContent: () => SideloadBundleGenerator.getOsdRendererSource()
  },

  // 4. AUDIO SYNTHESIS & VISUALIZER
  {
    path: '/src/com/chimera/gbc/GbcNoiseAudio.java',
    name: 'GbcNoiseAudio.java',
    category: 'audio',
    language: 'java',
    description: 'LFSR (Linear Feedback Shift Register) Sound Channel 4 white noise synthesizer.',
    getContent: () => SideloadBundleGenerator.getNoiseAudioSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcAudioEngine.java',
    name: 'GbcAudioEngine.java',
    category: 'audio',
    language: 'java',
    description: 'Hardware MMAPI ToneControl chiptune sound generator for pure 4-channel GBC sound.',
    getContent: () => SideloadBundleGenerator.getAudioEngineSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcAudioVisualizer.java',
    name: 'GbcAudioVisualizer.java',
    category: 'audio',
    language: 'java',
    description: 'Real-time 4-channel waveform oscilloscope and spectrum visualizer field.',
    getContent: () => SideloadBundleGenerator.getAudioVisualizerSource()
  },

  // 5. PERIPHERALS & NETWORKING
  {
    path: '/src/com/chimera/gbc/GbcSerialLinkPort.java',
    name: 'GbcSerialLinkPort.java',
    category: 'peripherals',
    language: 'java',
    description: 'GBC Game Link Cable emulation over BlackBerry Bluetooth SPP (RFCOMM) serial stream.',
    getContent: () => SideloadBundleGenerator.getSerialLinkPortSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcInfraredPort.java',
    name: 'GbcInfraredPort.java',
    category: 'peripherals',
    language: 'java',
    description: 'Game Boy Color Infrared (IR) Mystery Gift & Link communications transceiver.',
    getContent: () => SideloadBundleGenerator.getInfraredPortSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcNetplayManager.java',
    name: 'GbcNetplayManager.java',
    category: 'peripherals',
    language: 'java',
    description: 'Wi-Fi / TCP StreamConnection peer-to-peer multiplayer synchronization engine.',
    getContent: () => SideloadBundleGenerator.getNetplayManagerSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcNetplayScreen.java',
    name: 'GbcNetplayScreen.java',
    category: 'peripherals',
    language: 'java',
    description: 'BlackBerry MainScreen UI for multiplayer lobby discovery, matchmaking, and connection management.',
    getContent: () => SideloadBundleGenerator.getNetplayScreenSource()
  },
  {
    path: '/src/com/chimera/hardware/BlackBerryHardwareManager.java',
    name: 'BlackBerryHardwareManager.java',
    category: 'peripherals',
    language: 'java',
    description: 'Native BlackBerry OS 7 Camera API, 3.5mm HeadsetListener, Micro-USB Serial Link Cable & LED Controller.',
    getContent: () => SideloadBundleGenerator.getBlackBerryHardwareManagerSource()
  },
  {
    path: '/src/com/chimera/hardware/GameBoyCameraSensor.java',
    name: 'GameBoyCameraSensor.java',
    category: 'peripherals',
    language: 'java',
    description: 'Game Boy Camera 128x112 2BPP Tile Encoder with Bayer 4x4 dither matrix for cartridge registers (0xA000–0xAFFF).',
    getContent: () => SideloadBundleGenerator.getGameBoyCameraSensorSource()
  },

  // 6. DIAGNOSTICS & SYSTEM STORAGE
  {
    path: '/src/com/chimera/gbc/GbcTerminalClient.java',
    name: 'GbcTerminalClient.java',
    category: 'diagnostics',
    language: 'java',
    description: 'Asynchronous socket debugging terminal client with circular buffer log piping.',
    getContent: () => SideloadBundleGenerator.getTerminalClientSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcSystemLogger.java',
    name: 'GbcSystemLogger.java',
    category: 'diagnostics',
    language: 'java',
    description: 'Native ALT+LGLG EventLogger injector with 32-bit zero-allocation module tags.',
    getContent: () => SideloadBundleGenerator.getSystemLoggerSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcHardwareTelemeter.java',
    name: 'GbcHardwareTelemeter.java',
    category: 'diagnostics',
    language: 'java',
    description: 'Live hardware performance monitor tracking CPU load, battery voltage, flash storage, and RAM.',
    getContent: () => SideloadBundleGenerator.getHardwareTelemeterSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcPersistentStorage.java',
    name: 'GbcPersistentStorage.java',
    category: 'diagnostics',
    language: 'java',
    description: 'BlackBerry PersistentStore non-volatile flash memory SRAM save state persistence.',
    getContent: () => SideloadBundleGenerator.getPersistentStorageSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcClockRegulator.java',
    name: 'GbcClockRegulator.java',
    category: 'diagnostics',
    language: 'java',
    description: 'Real-time clock synchronization and low-overhead microsecond governor.',
    getContent: () => SideloadBundleGenerator.getClockRegulatorSource()
  },
  {
    path: '/src/com/chimera/gbc/GbcUltraApp.java',
    name: 'GbcUltraApp.java',
    category: 'diagnostics',
    language: 'java',
    description: 'Native BlackBerry UiApplication lifecycle coordinator, event dispatcher, and background lock.',
    getContent: () => SideloadBundleGenerator.getUltraAppSource()
  },
  {
    path: '/src/com/chimera/terminal/GangsterOverlayTerminal.java',
    name: 'GangsterOverlayTerminal.java',
    category: 'diagnostics',
    language: 'java',
    description: 'BBOS 7.1 "Gangster Edition" HUD Overlay Terminal with live memory throughput, sub-ms frame jitter, XTEA-128 crypto matrix, and virtual bash/zsh shell.',
    getContent: () => SideloadBundleGenerator.getGangsterOverlayTerminalSource()
  }
];

export const SourceCodeViewer: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>('/src/com/chimera/gbc/GbcUltraKernel.java');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copied, setCopied] = useState<boolean>(false);

  const filteredFiles = useMemo(() => {
    return ALL_REPOSITORY_FILES.filter(f => {
      const matchesSearch = searchQuery === '' || 
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        f.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || f.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  const activeFile = useMemo(() => {
    return ALL_REPOSITORY_FILES.find(f => f.path === selectedPath) || ALL_REPOSITORY_FILES[0];
  }, [selectedPath]);

  const activeFileContent = useMemo(() => {
    try {
      return activeFile.getContent();
    } catch (e) {
      return `// Error rendering content for ${activeFile.name}`;
    }
  }, [activeFile]);

  const copyCode = () => {
    navigator.clipboard.writeText(activeFileContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadActiveFile = () => {
    SideloadBundleGenerator.downloadSingleFile(
      activeFileContent,
      activeFile.name,
      'text/plain'
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto font-sans text-zinc-200 space-y-4">
      <div className="bg-black border border-amber-500/20 rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row min-h-[720px]">
        
        {/* Left Sidebar: Repository File Tree */}
        <div className="w-full md:w-84 bg-zinc-950 border-r border-amber-500/10 p-4 flex flex-col">
          
          {/* Header */}
          <div className="flex items-center justify-between mb-4 px-1">
            <div className="flex items-center space-x-2 text-amber-500 font-black text-[11px] uppercase tracking-[0.2em]">
              <Folder className="w-4 h-4" />
              <span>SOURCE TREE ({ALL_REPOSITORY_FILES.length})</span>
            </div>
            <span className="text-[9px] font-mono text-zinc-600 font-black px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
              BBOS 7.1
            </span>
          </div>

          {/* Search Box */}
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search source files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-black border border-zinc-800 rounded-xl text-[10px] font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-3 scrollbar-none font-mono text-[8px] uppercase tracking-wider">
            {[
              { id: 'all', label: 'ALL' },
              { id: 'core', label: 'CORE' },
              { id: 'graphics', label: 'VIDEO' },
              { id: 'audio', label: 'AUDIO' },
              { id: 'peripherals', label: 'LINK' },
              { id: 'diagnostics', label: 'DIAG' },
              { id: 'manifest', label: 'BUILD' }
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2 py-1 rounded-lg font-black shrink-0 transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-amber-500 text-black'
                    : 'bg-black text-zinc-500 hover:text-zinc-300 border border-zinc-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* File Tree List */}
          <div className="flex-1 space-y-1 font-mono text-[10px] overflow-y-auto max-h-[520px] uppercase tracking-wider pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
            {filteredFiles.length === 0 ? (
              <div className="p-6 text-center text-[10px] text-zinc-600 font-mono italic">
                No matching files found
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = selectedPath === file.path;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition-all group ${
                      isSelected 
                        ? 'bg-amber-500 text-black font-black shadow-[0_0_12px_rgba(245,158,11,0.3)]' 
                        : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900/80 border border-transparent hover:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center space-x-2 truncate pr-2">
                      <FileCode className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-black' : 'text-amber-500/70 group-hover:text-amber-500'}`} />
                      <span className="truncate">{file.name}</span>
                    </div>
                    <span className={`text-[8px] px-1 py-0.2 rounded font-black shrink-0 ${
                      isSelected ? 'bg-black/20 text-black' : 'bg-zinc-900 text-zinc-600 border border-zinc-800'
                    }`}>
                      {file.category.toUpperCase().slice(0, 4)}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Sideload ZIP Quick Callout */}
          <div className="pt-3 mt-2 border-t border-zinc-900 flex items-center justify-between text-[9px] font-mono text-zinc-500">
            <span>24 Production Modules</span>
            <span className="text-amber-500 font-black">100% Ready</span>
          </div>

        </div>

        {/* Right Area: Code Display */}
        <div className="flex-1 flex flex-col bg-black">
          
          {/* Active File Header */}
          <div className="px-6 py-4 border-b border-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-950">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-[11px] font-black text-amber-500 uppercase tracking-widest">
                  {activeFile.path}
                </span>
                <span className="text-[8px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 uppercase">
                  {activeFile.language}
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-1 font-mono tracking-wide leading-relaxed">
                {activeFile.description}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={handleDownloadActiveFile}
                className="px-3 py-1.5 bg-black hover:bg-zinc-900 text-zinc-300 rounded-xl text-[10px] font-mono font-black flex items-center gap-1.5 transition-all border border-zinc-800 uppercase tracking-wider"
                title={`Download ${activeFile.name}`}
              >
                <Download className="w-3.5 h-3.5 text-amber-500" />
                <span>SAVE</span>
              </button>

              <button
                onClick={copyCode}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[10px] font-mono font-black flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(245,158,11,0.2)] uppercase tracking-wider"
              >
                {copied ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'COPIED' : 'COPY'}</span>
              </button>
            </div>
          </div>

          {/* Code Viewer Text Content */}
          <div className="flex-1 p-6 font-mono text-[11px] overflow-x-auto bg-black text-zinc-300 leading-relaxed max-h-[640px] overflow-y-auto selection:bg-amber-500 selection:text-black">
            <pre className="whitespace-pre-wrap"><code>{activeFileContent}</code></pre>
          </div>

        </div>

      </div>
    </div>
  );
};
