import React, { useEffect, useState } from 'react';
import { SavedCase, BeamConfig } from '../types/engineering';
import { subscribeToRecentBeamCases } from '../lib/firebase';
import { Database, Clock, ArrowRight, FolderOpen, Check, Layers } from 'lucide-react';

interface RecentCalculationsProps {
  onLoadCase: (config: BeamConfig) => void;
  onOpenSavedModal: () => void;
  currentConfig: BeamConfig;
}

export const RecentCalculations: React.FC<RecentCalculationsProps> = ({
  onLoadCase,
  onOpenSavedModal,
  currentConfig,
}) => {
  const [recentCases, setRecentCases] = useState<SavedCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedId, setLoadedId] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    try {
      unsubscribe = subscribeToRecentBeamCases(5, (cases) => {
        setRecentCases(cases);
        setLoading(false);
      });
    } catch (e) {
      console.warn('Failed to subscribe to recent cases in Firestore', e);
      setLoading(false);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleQuickLoad = (sc: SavedCase) => {
    onLoadCase(sc.config);
    setLoadedId(sc.id);
    setTimeout(() => {
      setLoadedId(null);
    }, 1800);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Recent Calculations</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Firestore DB Live
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Last 5 saved beam models synced with cloud storage
            </p>
          </div>
        </div>

        <button
          onClick={onOpenSavedModal}
          className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 hover:underline transition"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>View All Saved</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Content List */}
      {loading ? (
        <div className="py-6 text-center text-xs text-slate-400 animate-pulse flex items-center justify-center gap-2">
          <Clock className="w-4 h-4 animate-spin text-blue-500" />
          <span>Fetching recent sessions from database...</span>
        </div>
      ) : recentCases.length === 0 ? (
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700/80 text-center space-y-1">
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            No saved calculation sessions found in Firestore.
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Click "Save / Load Cases" in the toolbar above to save your current beam model.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
          {recentCases.map((sc) => {
            const isJustLoaded = loadedId === sc.id;
            const pointLoadsCount = sc.config.pointLoads?.length || 0;
            const udlsCount = sc.config.udls?.length || 0;

            return (
              <div
                key={sc.id}
                className="group relative bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 hover:border-blue-500 dark:hover:border-blue-400 rounded-xl p-3 transition flex flex-col justify-between shadow-xs hover:shadow-md"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition" title={sc.title}>
                      {sc.title}
                    </h4>
                  </div>

                  <div className="space-y-1">
                    <div className="inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 font-semibold">
                      {sc.config.supportType === 'simply-supported' ? 'Simply Supported' : 'Cantilever'}
                    </div>

                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-2 gap-y-0.5">
                      <span>L = {sc.config.length}m</span>
                      <span>•</span>
                      <span>{pointLoadsCount + udlsCount} Load(s)</span>
                    </div>

                    <div className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1 pt-0.5">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span className="truncate">{sc.date}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleQuickLoad(sc)}
                  className={`mt-3 w-full py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    isJustLoaded
                      ? 'bg-emerald-600 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                  }`}
                >
                  {isJustLoaded ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Loaded!</span>
                    </>
                  ) : (
                    <>
                      <Layers className="w-3.5 h-3.5" />
                      <span>Quick Load</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
