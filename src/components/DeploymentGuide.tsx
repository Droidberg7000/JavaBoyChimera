import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Terminal, 
  Cpu, 
  Usb, 
  Zap, 
  FileCode, 
  HardDrive,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

interface DeploymentGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DeploymentGuide({ isOpen, onClose }: DeploymentGuideProps) {
  if (!isOpen) return null;

  const steps = [
    {
      icon: <Terminal className="w-4 h-4" />,
      title: "Preparation",
      description: "Ensure you have JDK 1.8 and the BlackBerry JDE 7.1.0 SDK installed on your host machine.",
      status: "CORE"
    },
    {
      icon: <FileCode className="w-4 h-4" />,
      title: "Optimization",
      description: "Place proguard.jar in the lib folder. The build script uses ProGuard 7.x for aggressive shrinking.",
      status: "BUILD"
    },
    {
      icon: <Usb className="w-4 h-4" />,
      title: "Connectivity",
      description: "Connect your Bold 9900/9930 via USB. Ensure the BlackBerry USB drivers are active.",
      status: "USB"
    },
    {
      icon: <Zap className="w-4 h-4" />,
      title: "Deployment",
      description: "Run 'ant build-production' followed by the provided sideload_usb_javaloader.bat.",
      status: "READY"
    }
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />
        
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-zinc-900 bg-black flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-white tracking-tight uppercase">Quick Deployment Guide</h2>
                <p className="text-[10px] text-zinc-500 font-medium">Professional BBOS 7.1 Toolchain Instructions</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-zinc-900 rounded-xl text-zinc-500 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            {/* Steps Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {steps.map((step, idx) => (
                <div key={idx} className="bg-zinc-900/30 border border-zinc-800/50 p-4 rounded-xl space-y-3 group hover:border-amber-500/20 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="p-2 bg-black border border-zinc-800 rounded-lg text-zinc-400 group-hover:text-amber-500 transition-colors">
                      {step.icon}
                    </div>
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-500 uppercase tracking-widest border border-zinc-800">
                      {step.status}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-zinc-200 uppercase tracking-tight flex items-center gap-2">
                      <span className="text-zinc-600">0{idx + 1}</span> {step.title}
                    </h3>
                    <p className="text-[10px] text-zinc-500 leading-relaxed mt-1">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Technical Context */}
            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] px-1">Hardware Constraints</h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-black p-3 rounded-xl border border-zinc-900 flex flex-col gap-1">
                  <span className="text-[8px] font-black text-zinc-700 uppercase">Binary Split</span>
                  <span className="text-[10px] font-bold text-zinc-300">142KB COD</span>
                </div>
                <div className="bg-black p-3 rounded-xl border border-zinc-900 flex flex-col gap-1">
                  <span className="text-[8px] font-black text-zinc-700 uppercase">Input Stack</span>
                  <span className="text-[10px] font-bold text-zinc-300">Native QWERTY</span>
                </div>
                <div className="bg-black p-3 rounded-xl border border-zinc-900 flex flex-col gap-1">
                  <span className="text-[8px] font-black text-zinc-700 uppercase">Rendering</span>
                  <span className="text-[10px] font-bold text-zinc-300">DirectGraphics</span>
                </div>
              </div>
            </div>

            {/* Tip Box */}
            <div className="bg-amber-500/5 border border-amber-500/10 rounded-xl p-4 flex gap-4">
              <div className="shrink-0 p-2 bg-amber-500/10 rounded-lg text-amber-500 h-fit">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-black text-amber-500/80 uppercase">Signing Certificate Requirement</h4>
                <p className="text-[10px] text-zinc-500 leading-relaxed">
                  To access protected net.rim.device.api.system APIs, the resulting COD must be signed with RBM, RCR, and RRT certificates using the <b>Signature Tool (sigtool.jar)</b>.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-black/50 border-t border-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[10px] text-zinc-600 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-green-500/40" />
              ENVIRONMENT READY
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-zinc-200 text-black text-xs font-black rounded-lg transition-all active:scale-95"
            >
              ACKNOWLEDGE
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
