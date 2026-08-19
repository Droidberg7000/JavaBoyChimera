import React, { useState, useEffect } from 'react';
import { Database, Cloud, RefreshCw, CheckCircle2, ShieldCheck, Code, Copy, Check, HardDrive, Smartphone, Sparkles, Layers } from 'lucide-react';
import {
  PersistentStoreSyncService,
  SyncStatusSummary,
  subscribeSyncStatus,
  BLACKBERRY_PERSISTENT_STORE_KEY,
} from '../services/persistentStoreSyncService';
import { getFavoriteRomNames } from '../utils/favoriteRomsStore';

export const PersistentStoreSyncPanel: React.FC = () => {
  const [status, setStatus] = useState<SyncStatusSummary>(() => PersistentStoreSyncService.getStatus());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [showJavaSnippet, setShowJavaSnippet] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  useEffect(() => {
    // Initialize service and subscribe to real-time sync status updates
    PersistentStoreSyncService.init().then((s) => setStatus(s));
    const unsubscribe = subscribeSyncStatus((newStatus) => {
      setStatus(newStatus);
    });
    return () => unsubscribe();
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    setSyncFeedback('Initiating bidirectional sync with IndexedDB & BlackBerry Cloud Profile...');
    try {
      const updatedStatus = await PersistentStoreSyncService.forceSync();
      setStatus(updatedStatus);
      setSyncFeedback(`Sync complete! ${updatedStatus.favoriteCount} Favorites & ${updatedStatus.progressCount} Game Snapshots stored.`);
    } catch (err) {
      setSyncFeedback('Sync finished with local cache (Offline Mode).');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncFeedback(null), 4000);
    }
  };

  const currentFavs = getFavoriteRomNames();
  const javaSnippet = PersistentStoreSyncService.generateBBOSPersistentObjectJavaCode(currentFavs);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(javaSnippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2500);
  };

  return (
    <div className="bg-black border border-amber-500/20 rounded-2xl p-6 font-mono space-y-4 shadow-2xl uppercase tracking-widest">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-amber-500/5">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-black text-[11px] text-amber-500">
                PERSISTENT-STORE SYNC SERVICE
              </span>
              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-black text-amber-500 border border-amber-500/10">
                0X{BLACKBERRY_PERSISTENT_STORE_KEY.toUpperCase()}
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 lowercase tracking-wider mt-1 leading-relaxed">
              Bidirectional synchronization layer mapping local IndexedDB storage to BlackBerry BBOS 7 PersistentStore profiles.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black flex items-center space-x-2 transition-all border ${
              isSyncing
                ? 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed'
                : 'bg-amber-500 text-black border-amber-500 hover:bg-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'SYNCING...' : 'SYNC CLOUD'}</span>
          </button>

          <button
            onClick={() => setShowJavaSnippet(!showJavaSnippet)}
            className="px-3 py-1.5 rounded-xl text-[10px] font-black bg-black text-zinc-400 border border-zinc-800 hover:text-zinc-200 hover:border-zinc-700 flex items-center space-x-1.5 transition-all"
          >
            <Code className="w-3.5 h-3.5 text-amber-500" />
            <span>{showJavaSnippet ? 'HIDE CODE' : 'BBOS API'}</span>
          </button>
        </div>
      </div>

      {/* Sync Status Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-zinc-950 border border-amber-500/5 rounded-xl space-y-1.5">
          <div className="text-[9px] text-zinc-600 font-black flex items-center justify-between">
            <span>CLOUD</span>
            <Cloud className="w-3.5 h-3.5 text-amber-500/50" />
          </div>
          <div className="flex items-center space-x-2">
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                status.cloudStatus === 'SYNCED'
                  ? 'bg-amber-500 shadow-[0_0_5px_rgba(245,158,11,0.5)]'
                  : status.cloudStatus === 'SYNCING'
                  ? 'bg-amber-500 animate-pulse'
                  : 'bg-zinc-700'
              }`}
            />
            <span className="font-black text-[10px] text-zinc-300">{status.cloudStatus}</span>
          </div>
        </div>

        <div className="p-4 bg-zinc-950 border border-amber-500/5 rounded-xl space-y-1.5">
          <div className="text-[9px] text-zinc-600 font-black flex items-center justify-between">
            <span>STORAGE</span>
            <HardDrive className="w-3.5 h-3.5 text-amber-500/50" />
          </div>
          <div className="font-black text-[10px] text-amber-500/80 truncate">
            INDEXEDDB.V1
          </div>
        </div>

        <div className="p-4 bg-zinc-950 border border-amber-500/5 rounded-xl space-y-1.5">
          <div className="text-[9px] text-zinc-600 font-black flex items-center justify-between">
            <span>FAVORITES</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-500/50" />
          </div>
          <div className="font-black text-[10px] text-zinc-300">
            {status.favoriteCount} SLOTS
          </div>
        </div>

        <div className="p-4 bg-zinc-950 border border-amber-500/5 rounded-xl space-y-1.5">
          <div className="text-[9px] text-zinc-600 font-black flex items-center justify-between">
            <span>PROGRESS</span>
            <Layers className="w-3.5 h-3.5 text-amber-500/50" />
          </div>
          <div className="font-black text-[10px] text-zinc-300">
            {status.progressCount} SAVES
          </div>
        </div>
      </div>

      {/* Sync Feedback Alert Banner */}
      {syncFeedback && (
        <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl text-[9px] text-amber-500 flex items-center space-x-2 animate-fadeIn font-black">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{syncFeedback.toUpperCase()}</span>
        </div>
      )}

      {/* BBOS 7 PersistentObject Code Snippet Drawer */}
      {showJavaSnippet && (
        <div className="bg-zinc-950 border border-amber-500/10 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Smartphone className="w-4 h-4 text-amber-500" />
              <span className="font-black text-amber-500 text-[10px]">
                RIM PERSISTENT-STORE API
              </span>
            </div>
            <button
              onClick={handleCopyCode}
              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 border border-amber-500 rounded text-[9px] text-black font-black flex items-center space-x-2 transition-all"
            >
              {copiedSnippet ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>COPIED!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>COPY CODE</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[10px] text-zinc-600 font-black lowercase tracking-wider">
            This code retrieves persistent store key 0x{BLACKBERRY_PERSISTENT_STORE_KEY} from flash NVRAM.
          </p>
          <pre className="p-4 bg-black border border-amber-500/5 rounded-xl text-[10px] text-amber-500/80 overflow-x-auto max-h-56 leading-relaxed font-mono normal-case tracking-normal">
            {javaSnippet}
          </pre>
        </div>
      )}
    </div>
  );
};
