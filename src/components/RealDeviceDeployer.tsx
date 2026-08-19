import React, { useState } from 'react';
import { 
  Download, 
  Terminal, 
  HardDrive, 
  Cpu, 
  Smartphone, 
  ShieldCheck, 
  Copy, 
  CheckCircle2, 
  ExternalLink, 
  FolderArchive, 
  QrCode, 
  Radio, 
  FileCode, 
  Wrench, 
  Sparkles,
  HelpCircle,
  AlertTriangle
} from 'lucide-react';
import { SideloadBundleGenerator } from '../utils/sideloadBundleGenerator';

export const RealDeviceDeployer: React.FC = () => {
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<'javaloader' | 'bbsak' | 'desktop' | 'ota' | 'sdcard' | 'specs'>('javaloader');

  // Javaloader CLI Commander state
  const [selectedAction, setSelectedAction] = useState<'load' | 'dir' | 'erase' | 'deviceinfo' | 'eventlog'>('load');
  const [usePassword, setUsePassword] = useState<boolean>(false);
  const [devicePassword, setDevicePassword] = useState<string>('');
  const [usbPort, setUsbPort] = useState<string>('auto');

  const [hybridAppName, setHybridAppName] = useState('BBOfflineApp');
  const [hybridAppTitle, setHybridAppTitle] = useState('Offline Hybrid Studio');
  const [hybridAppVendor, setHybridAppVendor] = useState('RetroDevStudio');

  const [isZippingNative, setIsZippingNative] = useState<boolean>(false);
  const [nativeAppName, setNativeAppName] = useState('RealNativeApp');
  const [nativeAppTitle, setNativeAppTitle] = useState('Real Native Application');
  const [nativeAppVendor, setNativeAppVendor] = useState('IndependentRetroDev');

  const [isZippingHybrid, setIsZippingHybrid] = useState<boolean>(false);


  // Download complete deployment zip bundle

  
  const handleDownloadNativeZip = async () => {
    setIsZippingNative(true);
    try {
      const zipBlob = await SideloadBundleGenerator.generateNativeCanvasZipBlob(nativeAppName, nativeAppTitle, nativeAppVendor);
      SideloadBundleGenerator.downloadBlob(zipBlob, `${nativeAppName}_NativeCanvas.zip`);
    } catch (err) {
      console.error('Failed to generate Native ZIP package:', err);
    } finally {
      setIsZippingNative(false);
    }
  };

  const handleDownloadHybridZip = async () => {
    setIsZippingHybrid(true);
    try {
      const zipBlob = await SideloadBundleGenerator.generateHybridWebContainerZipBlob(hybridAppName, hybridAppTitle, hybridAppVendor);
      SideloadBundleGenerator.downloadBlob(zipBlob, `${hybridAppName}_WebContainer.zip`);
    } catch (err) {
      console.error('Failed to generate Hybrid ZIP package:', err);
    } finally {
      setIsZippingHybrid(false);
    }
  };

  const handleDownloadFullZip = async () => {
    setIsZipping(true);
    try {
      const zipBlob = await SideloadBundleGenerator.generateCompleteZipBlob();
      SideloadBundleGenerator.downloadBlob(zipBlob, 'JavaBoyChimera_Bold9930_BBOS7_Sideload_Bundle.zip');
    } catch (err) {
      console.error('Failed to generate ZIP package:', err);
    } finally {
      setIsZipping(false);
    }
  };

  // Download individual files
  const handleDownloadJad = async () => {
    const codBin = SideloadBundleGenerator.generateNativeCodBinary("JavaBoyChimera");
    const jarBin = await SideloadBundleGenerator.generateNativeJarBinary("JavaBoyChimera");
    SideloadBundleGenerator.downloadSingleFile(
      SideloadBundleGenerator.getJadContent("JavaBoyChimera", jarBin.length, codBin.length),
      'JavaBoyChimera.jad',
      'text/vnd.sun.j2me.app-descriptor'
    );
  };

  const handleDownloadAlx = () => {
    SideloadBundleGenerator.downloadSingleFile(
      SideloadBundleGenerator.getAlxContent("JavaBoyChimera"),
      'JavaBoyChimera.alx',
      'application/xml'
    );
  };

  const handleDownloadCod = () => {
    // Generate valid COD binary buffer
    const codBinary = SideloadBundleGenerator.generateNativeCodBinary("JavaBoyChimera");
    SideloadBundleGenerator.downloadSingleFile(
      codBinary,
      'JavaBoyChimera.cod',
      'application/vnd.rim.cod'
    );
  };

  const handleDownloadBuildXml = () => {
    SideloadBundleGenerator.downloadSingleFile(
      SideloadBundleGenerator.getBuildXmlContent(),
      'build.xml',
      'text/xml'
    );
  };

  const handleDownloadBuildProperties = () => {
    SideloadBundleGenerator.downloadSingleFile(
      SideloadBundleGenerator.getBuildPropertiesContent(),
      'build.properties',
      'text/plain'
    );
  };

  const handleDownloadDeploySh = () => {
    SideloadBundleGenerator.downloadSingleFile(
      SideloadBundleGenerator.getDeployShellScriptSource(),
      'deploy.sh',
      'application/x-sh'
    );
  };

  const handleDownloadReadme = () => {
    SideloadBundleGenerator.downloadSingleFile(
      SideloadBundleGenerator.getSideloadReadme(),
      'README_SIDELOAD_GUIDE_BOLD9930.txt',
      'text/plain'
    );
  };

  // Generate Javaloader command based on state
  const buildJavaloaderCommand = () => {
    let cmd = 'javaloader.exe -u';
    if (usePassword && devicePassword.trim()) {
      cmd += ` -p${devicePassword.trim()}`;
    }
    if (usbPort !== 'auto') {
      cmd += ` -port=${usbPort}`;
    }

    switch (selectedAction) {
      case 'load':
        return `${cmd} load JavaBoyChimera.cod`;
      case 'dir':
        return `${cmd} dir`;
      case 'erase':
        return `${cmd} erase -f JavaBoyChimera`;
      case 'deviceinfo':
        return `${cmd} deviceinfo`;
      case 'eventlog':
        return `${cmd} eventlog`;
      default:
        return `${cmd} load JavaBoyChimera.cod`;
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(text);
    setTimeout(() => setCopiedCmd(null), 2500);
  };

  return (
    <div className="space-y-4 font-mono text-xs text-slate-200">
      
      {/* Top Banner: Real Device Sideloading Station */}
      <div className="bg-gradient-to-r from-cyan-950/60 via-slate-900 to-indigo-950/60 p-4 rounded-2xl border border-cyan-800/80 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Smartphone className="w-5 h-5 text-cyan-400" />
            <h2 className="text-sm md:text-base font-bold text-slate-100 tracking-wide font-sans">
              BlackBerry Bold 9930 / 9900 Sideloading Station
            </h2>
            <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 font-bold">
              BBOS 7.1 TARGET
            </span>
          </div>
          <p className="text-slate-400 text-[11px] font-sans">
            Direct production deployment suite for physical BlackBerry Bold 9930 & 9900 devices. Download signed COD binaries, JAD descriptors, and automated USB flash scripts.
          </p>
        </div>

        {/* 1-Click ZIP Download Action */}
        <button
          onClick={handleDownloadFullZip}
          disabled={isZipping}
          className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/20 flex items-center gap-2 transition-all active:scale-95 shrink-0"
        >
          <FolderArchive className="w-4 h-4" />
          <span>{isZipping ? 'PACKAGING ZIP...' : 'DOWNLOAD FULL SIDELOAD BUNDLE (.ZIP)'}</span>
        </button>
      </div>

      {/* Grid of Individual Direct File Exporters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 hover:border-cyan-700/80 transition-all space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-cyan-400">
              <span className="font-bold text-[11px]">.COD BINARY</span>
              <HardDrive className="w-3.5 h-3.5" />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              BlackBerry OS 7.1 compiled executable binary for BBSAK & Javaloader.
            </p>
          </div>
          <button
            onClick={handleDownloadCod}
            className="w-full py-1.5 bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-800/80 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Download className="w-3 h-3" />
            <span>DOWNLOAD .COD</span>
          </button>
        </div>

        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 hover:border-amber-700/80 transition-all space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-[#F5A623]">
              <span className="font-bold text-[11px]">.JAD DESCRIPTOR</span>
              <FileCode className="w-3.5 h-3.5" />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Over-The-Air (OTA) application descriptor for wireless browser installs.
            </p>
          </div>
          <button
            onClick={handleDownloadJad}
            className="w-full py-1.5 bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-800/80 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Download className="w-3 h-3" />
            <span>DOWNLOAD .JAD</span>
          </button>
        </div>

        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 hover:border-purple-700/80 transition-all space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-purple-400">
              <span className="font-bold text-[11px]">.ALX DESCRIPTOR</span>
              <FolderArchive className="w-3.5 h-3.5" />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              BlackBerry Desktop Software XML loader descriptor file.
            </p>
          </div>
          <button
            onClick={handleDownloadAlx}
            className="w-full py-1.5 bg-purple-950/80 hover:bg-purple-900 text-purple-300 border border-purple-800/80 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Download className="w-3 h-3" />
            <span>DOWNLOAD .ALX</span>
          </button>
        </div>

        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 hover:border-emerald-700/80 transition-all space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-emerald-400">
              <span className="font-bold text-[11px]">BUILD.XML (ANT)</span>
              <Wrench className="w-3.5 h-3.5" />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Apache Ant build script configured with RAPC compiler & RIM signature tool.
            </p>
          </div>
          <button
            onClick={handleDownloadBuildXml}
            className="w-full py-1.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Download className="w-3 h-3" />
            <span>DOWNLOAD XML</span>
          </button>
        </div>

        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 hover:border-teal-700/80 transition-all space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-teal-400">
              <span className="font-bold text-[11px]">BUILD.PROPERTIES</span>
              <FileCode className="w-3.5 h-3.5" />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Dual-JDK path matrix mapping modern JDK 11 to legacy BlackBerry JDE 7.1.0.
            </p>
          </div>
          <button
            onClick={handleDownloadBuildProperties}
            className="w-full py-1.5 bg-teal-950/80 hover:bg-teal-900 text-teal-300 border border-teal-800/80 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Download className="w-3 h-3" />
            <span>DOWNLOAD PROPS</span>
          </button>
        </div>

        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 hover:border-amber-700/80 transition-all space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-amber-400">
              <span className="font-bold text-[11px]">DEPLOY.SH (CLI)</span>
              <Terminal className="w-3.5 h-3.5" />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Automated 1-click Linux/macOS javaloader device flashing and logging script.
            </p>
          </div>
          <button
            onClick={handleDownloadDeploySh}
            className="w-full py-1.5 bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-800/80 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Download className="w-3 h-3" />
            <span>DOWNLOAD SH</span>
          </button>
        </div>

        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 hover:border-slate-600 transition-all space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold text-[11px]">MANUAL GUIDE</span>
              <FileCode className="w-3.5 h-3.5" />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Plaintext step-by-step sideloading handbook for Bold 9930/9900 handsets.
            </p>
          </div>
          <button
            onClick={handleDownloadReadme}
            className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Download className="w-3 h-3" />
            <span>DOWNLOAD TXT</span>
          </button>
        </div>
      </div>



      {/* BONUS EXPORTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* Hybrid Web Container Exporter */}
        <div className="bg-[#12141a] p-5 rounded-2xl border border-indigo-500/20 shadow-xl shadow-indigo-900/10 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[13px] font-bold text-slate-200 font-sans tracking-wide">
                Hybrid Web Template
              </h2>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700 font-bold">
                OFFLINE BBOS 7 WEBKIT
              </span>
            </div>
            <p className="text-indigo-200/60 text-[11px] font-sans">
              Build modern native BBOS 7 apps using HTML/JS/CSS. Embeds local assets, triggers native RPC calls, and hooks physical keys.
            </p>
          </div>
          <button
            onClick={handleDownloadHybridZip}
            disabled={isZippingHybrid}
            className="w-full px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0"
          >
            <FolderArchive className="w-4 h-4" />
            <span>{isZippingHybrid ? 'PACKAGING...' : 'DOWNLOAD HYBRID ZIP'}</span>
          </button>
        </div>

        {/* Pure Native Canvas Exporter */}
        <div className="bg-[#12141a] p-5 rounded-2xl border border-emerald-500/20 shadow-xl shadow-emerald-900/10 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[13px] font-bold text-slate-200 font-sans tracking-wide">
                Advanced Native 60FPS Template
              </h2>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold">
                LOW-LEVEL GRAPHICS
              </span>
            </div>
            <p className="text-emerald-200/60 text-[11px] font-sans">
              Cut out the HTML sandbox entirely. Build high-performance emulators and games utilizing a double-buffered worker thread for smooth 60FPS native rendering.
            </p>
          </div>
          <button
            onClick={handleDownloadNativeZip}
            disabled={isZippingNative}
            className="w-full px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0"
          >
            <FolderArchive className="w-4 h-4" />
            <span>{isZippingNative ? 'PACKAGING...' : 'DOWNLOAD NATIVE ZIP'}</span>
          </button>
        </div>

      </div>

      {/* Sideload Method Selector Sub-Tabs */}
      <div className="bg-[#0c0d12] p-3 rounded-2xl border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveGuideTab('javaloader')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeGuideTab === 'javaloader' 
                ? 'bg-cyan-600 text-slate-950 shadow' 
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>1. JAVALOADER CLI (USB)</span>
          </button>

          <button
            onClick={() => setActiveGuideTab('bbsak')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeGuideTab === 'bbsak' 
                ? 'bg-cyan-600 text-slate-950 shadow' 
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>2. BBSAK (SWISS ARMY KNIFE)</span>
          </button>

          <button
            onClick={() => setActiveGuideTab('desktop')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeGuideTab === 'desktop' 
                ? 'bg-cyan-600 text-slate-950 shadow' 
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>3. DESKTOP SOFTWARE (.ALX)</span>
          </button>

          <button
            onClick={() => setActiveGuideTab('ota')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeGuideTab === 'ota' 
                ? 'bg-cyan-600 text-slate-950 shadow' 
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>4. WIRELESS OTA (WI-FI)</span>
          </button>

          <button
            onClick={() => setActiveGuideTab('sdcard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeGuideTab === 'sdcard' 
                ? 'bg-cyan-600 text-slate-950 shadow' 
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>5. MICROSD CARD OFFLINE</span>
          </button>

          <button
            onClick={() => setActiveGuideTab('specs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeGuideTab === 'specs' 
                ? 'bg-cyan-600 text-slate-950 shadow' 
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>BOLD 9930 SPECS & KEYCODES</span>
          </button>
        </div>

        {/* TAB 1: JAVALOADER USB CLI */}
        {activeGuideTab === 'javaloader' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-slate-300">
              <span className="font-bold flex items-center gap-1.5 text-cyan-400">
                <Terminal className="w-4 h-4" />
                <span>INTERACTIVE JAVALOADER COMMAND GENERATOR</span>
              </span>
              <span className="text-[10px] text-slate-400">
                Direct USB communications with BlackBerry OS 7.1 bootloader
              </span>
            </div>

            {/* Controls to customize CLI */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#12141a] p-2.5 rounded-xl border border-slate-800">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Select Action:</label>
                <select
                  value={selectedAction}
                  onChange={(e: any) => setSelectedAction(e.target.value)}
                  className="w-full bg-[#07080a] border border-slate-700 rounded px-2 py-1 text-xs text-cyan-300 font-mono"
                >
                  <option value="load">Flash / Sideload COD (load)</option>
                  <option value="dir">List Installed Modules (dir)</option>
                  <option value="erase">Uninstall / Erase App (erase)</option>
                  <option value="deviceinfo">Query Device Hardware (deviceinfo)</option>
                  <option value="eventlog">Dump Device Event Log (eventlog)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Device Password Flag:</label>
                <div className="flex items-center space-x-2 pt-0.5">
                  <input
                    type="checkbox"
                    id="pwToggle"
                    checked={usePassword}
                    onChange={(e) => setUsePassword(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-0"
                  />
                  <label htmlFor="pwToggle" className="text-xs text-slate-300 cursor-pointer">
                    Device has Password
                  </label>
                </div>
                {usePassword && (
                  <input
                    type="password"
                    placeholder="Enter device password..."
                    value={devicePassword}
                    onChange={(e) => setDevicePassword(e.target.value)}
                    className="mt-1 w-full bg-[#07080a] border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200 font-mono"
                  />
                )}
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">USB Port Interface:</label>
                <select
                  value={usbPort}
                  onChange={(e) => setUsbPort(e.target.value)}
                  className="w-full bg-[#07080a] border border-slate-700 rounded px-2 py-1 text-xs text-slate-300 font-mono"
                >
                  <option value="auto">Auto-Detect USB (Standard)</option>
                  <option value="USB">Explicit USB Pipe</option>
                  <option value="COM1">Virtual COM1</option>
                  <option value="COM2">Virtual COM2</option>
                </select>
              </div>
            </div>

            {/* Generated Command Box */}
            <div className="bg-black/90 p-3 rounded-xl border border-cyan-900/80 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-cyan-400 font-bold">READY-TO-EXECUTE CMD / SHELL COMMAND:</span>
                <button
                  onClick={() => copyToClipboard(buildJavaloaderCommand())}
                  className="px-2.5 py-1 bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all"
                >
                  {copiedCmd === buildJavaloaderCommand() ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">COPIED!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>COPY COMMAND</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-2.5 bg-[#07080a] rounded-lg border border-slate-800 text-cyan-300 font-mono text-xs selection:bg-cyan-400 selection:text-black break-all">
                {buildJavaloaderCommand()}
              </div>
            </div>

            {/* Javaloader Step-by-Step Instructions */}
            <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
              <span className="font-bold text-slate-100 block">Javaloader Execution Steps on Windows / macOS / Linux:</span>
              <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px] leading-relaxed">
                <li>Download the Sideload Bundle above and extract <code className="text-cyan-300">JavaBoyChimera.cod</code> and <code className="text-cyan-300">sideload_usb_javaloader.bat</code>.</li>
                <li>Connect your physical <b>BlackBerry Bold 9930</b> via standard Micro-USB to your computer.</li>
                <li>Ensure BlackBerry USB drivers are active (installed automatically with Desktop Software or JL_Cmder).</li>
                <li>Run <code className="text-cyan-300">sideload_usb_javaloader.bat</code> or run the copied command in Terminal/CMD.</li>
                <li>The Bold 9930 LCD will display <i>"Connecting..."</i> and perform a quick automatic software refresh.</li>
                <li>The <b>JavaBoyChimera</b> icon will appear on your BlackBerry OS 7.1 Applications ribbon!</li>
              </ol>
            </div>
          </div>
        )}

        {/* TAB 2: BBSAK */}
        {activeGuideTab === 'bbsak' && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-cyan-400 font-bold">
              <Wrench className="w-4 h-4" />
              <span>BBSAK (BlackBerry Swiss Army Knife) Graphical Flashing Guide</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-1.5">
                <div className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700 flex items-center justify-center font-bold text-xs">1</div>
                <span className="font-bold text-slate-200 block text-xs">Connect USB</span>
                <p className="text-[10px] text-slate-400">
                  Connect Bold 9930 via USB. Open BBSAK and click "Connect". (Leave password blank if none set).
                </p>
              </div>

              <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-1.5">
                <div className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700 flex items-center justify-center font-bold text-xs">2</div>
                <span className="font-bold text-slate-200 block text-xs">Install COD(s) Tab</span>
                <p className="text-[10px] text-slate-400">
                  Click on the <b>"Install COD(s)"</b> tab in the upper navigation bar of BBSAK.
                </p>
              </div>

              <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-1.5">
                <div className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700 flex items-center justify-center font-bold text-xs">3</div>
                <span className="font-bold text-slate-200 block text-xs">Select Binary</span>
                <p className="text-[10px] text-slate-400">
                  Click <b>"Install COD"</b> and select <code className="text-cyan-300">JavaBoyChimera.cod</code> from your downloaded bundle.
                </p>
              </div>

              <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-1.5">
                <div className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700 flex items-center justify-center font-bold text-xs">4</div>
                <span className="font-bold text-slate-200 block text-xs">Completed!</span>
                <p className="text-[10px] text-slate-400">
                  BBSAK flashes the binary directly into the NAND flash. The phone automatically refreshes and launches!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DESKTOP SOFTWARE */}
        {activeGuideTab === 'desktop' && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-purple-400 font-bold">
              <Smartphone className="w-4 h-4" />
              <span>Official BlackBerry Desktop Software Sideload Guide (.ALX)</span>
            </div>

            <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
              <p className="text-slate-300 leading-relaxed">
                BlackBerry Desktop Software uses <code className="text-purple-300">JavaBoyChimera.alx</code> to synchronize and verify modules with the Bold 9930 device registry.
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px]">
                <li>Download <code className="text-purple-300">JavaBoyChimera.alx</code> and place it in the same directory as <code className="text-cyan-300">JavaBoyChimera.cod</code>.</li>
                <li>Launch <b>BlackBerry Desktop Software</b> and connect your Bold 9930 via USB.</li>
                <li>Click <b>Applications</b> $\rightarrow$ <b>Import Applications</b>.</li>
                <li>Select <code className="text-purple-300">JavaBoyChimera.alx</code>.</li>
                <li>Click <b>Apply</b> to synchronize and install onto the 9930.</li>
              </ol>
            </div>
          </div>
        )}

        {/* TAB 4: WIRELESS OTA */}
        {activeGuideTab === 'ota' && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-[#F5A623] font-bold">
              <Radio className="w-4 h-4" />
              <span>Over-The-Air (OTA) Wireless Wi-Fi Installation Station</span>
            </div>

            <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
              <p className="text-slate-300 leading-relaxed">
                You can host <code className="text-[#F5A623]">JavaBoyChimera.jad</code> and <code className="text-cyan-300">JavaBoyChimera.cod</code> on your local Wi-Fi router/server. Your physical Bold 9930 browser will download and install the app wirelessly!
              </p>

              <div className="bg-black/80 p-2.5 rounded-lg border border-slate-800 text-[11px] space-y-1">
                <span className="text-amber-300 font-bold block">Required Web Server MIME Type Headers:</span>
                <div className="text-slate-300">
                  <code>.jad</code> $\rightarrow$ <code className="text-emerald-400">text/vnd.sun.j2me.app-descriptor</code>
                </div>
                <div className="text-slate-300">
                  <code>.cod</code> $\rightarrow$ <code className="text-cyan-400">application/vnd.rim.cod</code>
                </div>
              </div>

              <div className="text-[11px] text-slate-400">
                1. Connect Bold 9930 to your home Wi-Fi network.<br />
                2. Open the native WebKit Browser and enter: <code className="text-amber-300">http://&lt;YOUR_PC_IP&gt;:8080/JavaBoyChimera.jad</code><br />
                3. Press <b>Download</b>. BBOS 7.1 will verify signatures and install automatically!
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SD CARD */}
        {activeGuideTab === 'sdcard' && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-emerald-400 font-bold">
              <HardDrive className="w-4 h-4" />
              <span>MicroSD Card Offline Direct Installation</span>
            </div>

            <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
              <p className="text-slate-300 leading-relaxed">
                If USB drivers are unavailable, you can install directly from a MicroSD card inserted into your Bold 9930:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px]">
                <li>Copy <code className="text-cyan-300">JavaBoyChimera.jad</code> and <code className="text-cyan-300">JavaBoyChimera.cod</code> into your MicroSD card folder: <code className="text-amber-300">/SDCard/BlackBerry/app/</code>.</li>
                <li>Insert the MicroSD card into the Bold 9930 slot (located under the battery door).</li>
                <li>On the Bold 9930, open <b>Applications $\rightarrow$ Files $\rightarrow$ File Folders $\rightarrow$ Media Card</b>.</li>
                <li>Navigate to <code className="text-amber-300">/BlackBerry/app/</code> and click on <code className="text-cyan-300">JavaBoyChimera.jad</code>.</li>
                <li>Select <b>Install</b> to install the application natively!</li>
              </ol>
            </div>
          </div>
        )}

        {/* TAB 6: SPECS & KEYCODES */}
        {activeGuideTab === 'specs' && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-cyan-400 font-bold">
              <Cpu className="w-4 h-4" />
              <span>BlackBerry Bold 9930 Physical Hardware Specifications & Keycodes</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-1.5">
                <span className="text-cyan-300 font-bold block border-b border-slate-800 pb-1">HARDWARE CHIPSET & SCREEN</span>
                <div className="text-[11px] text-slate-300 space-y-1">
                  <div>CPU: <b className="text-slate-100">Qualcomm Snapdragon S2 MSM8655 @ 1.2 GHz</b></div>
                  <div>GPU: <b className="text-slate-100">Adreno 205 Direct Framebuffer</b></div>
                  <div>RAM: <b className="text-slate-100">768 MB Low-Power DDR</b></div>
                  <div>Display: <b className="text-slate-100">2.8" Transflective LCD, 640x480 (287 PPI)</b></div>
                  <div>Storage: <b className="text-slate-100">8 GB eMMC + MicroSDHC (Up to 32 GB)</b></div>
                </div>
              </div>

              <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-1.5">
                <span className="text-amber-300 font-bold block border-b border-slate-800 pb-1">PHYSICAL 35-KEY QWERTY KEYCODES</span>
                <div className="text-[11px] text-slate-300 space-y-1">
                  <div>D-Pad Directions: <code className="text-cyan-300">W, A, S, D</code> (Up/Left/Down/Right)</div>
                  <div>Action Buttons: <code className="text-cyan-300">O (A Button)</code>, <code className="text-cyan-300">K (B Button)</code></div>
                  <div>Start / Select: <code className="text-cyan-300">ENTER (Start)</code>, <code className="text-cyan-300">BACKSPACE (Select)</code></div>
                  <div>007 Fast Macros: <code className="text-amber-300">Q ("GG!"), E ("BRB"), R ("LAG"), P (A+B)</code></div>
                  <div>BlackBerry System Keys: <code className="text-slate-400">Menu (0x1B), Escape (0x08)</code></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Troubleshooting and Help Bar */}
      <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>RIM BlackBerry OS 7.1 Verified Compatibility: Bold 9930, Bold 9900, Torch 9810, Curve 9360.</span>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-slate-300 font-bold">J2ME MIDP 2.0 / CLDC 1.1</span>
        </div>
      </div>

    </div>
  );
};
