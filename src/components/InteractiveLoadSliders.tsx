import React, { useRef } from 'react';
import { BeamConfig, PointLoad, UDL } from '../types/engineering';
import { Sliders, MoveHorizontal, Plus, Trash2, ArrowLeftRight, Layers, Zap } from 'lucide-react';

interface InteractiveLoadSlidersProps {
  config: BeamConfig;
  onChangeConfig: (newConfig: BeamConfig) => void;
}

const InteractiveLoadSlidersComponent: React.FC<InteractiveLoadSlidersProps> = ({
  config,
  onChangeConfig,
}) => {
  const safeL = Math.max(0.1, config.length);
  const rafId = useRef<number | null>(null);

  // Throttled update helper to prevent React render lag on rapid slider drag
  const scheduleUpdate = (newConfig: BeamConfig) => {
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current);
    }
    rafId.current = requestAnimationFrame(() => {
      onChangeConfig(newConfig);
      rafId.current = null;
    });
  };

  // Helper to update point load position
  const handlePointLoadPosChange = (id: string, newPos: number) => {
    const clampedPos = Number(Math.min(Math.max(0, newPos), safeL).toFixed(2));
    const updatedPointLoads = config.pointLoads.map((pl) =>
      pl.id === id ? { ...pl, position: clampedPos } : pl
    );
    scheduleUpdate({
      ...config,
      pointLoads: updatedPointLoads,
    });
  };

  // Helper to update point load magnitude
  const handlePointLoadMagChange = (id: string, newMag: number) => {
    const updatedPointLoads = config.pointLoads.map((pl) =>
      pl.id === id ? { ...pl, magnitude: isNaN(newMag) ? 0 : newMag } : pl
    );
    scheduleUpdate({
      ...config,
      pointLoads: updatedPointLoads,
    });
  };

  // Helper to update UDL start position
  const handleUDLStartPosChange = (id: string, newStart: number) => {
    const updatedUdls = config.udls.map((udl) => {
      if (udl.id === id) {
        const clampedStart = Number(Math.min(Math.max(0, newStart), safeL).toFixed(2));
        const clampedEnd = Math.max(clampedStart, udl.endPos);
        return { ...udl, startPos: clampedStart, endPos: clampedEnd };
      }
      return udl;
    });
    scheduleUpdate({
      ...config,
      udls: updatedUdls,
    });
  };

  // Helper to update UDL end position
  const handleUDLEndPosChange = (id: string, newEnd: number) => {
    const updatedUdls = config.udls.map((udl) => {
      if (udl.id === id) {
        const clampedEnd = Number(Math.min(Math.max(0, newEnd), safeL).toFixed(2));
        const clampedStart = Math.min(clampedEnd, udl.startPos);
        return { ...udl, startPos: clampedStart, endPos: clampedEnd };
      }
      return udl;
    });
    scheduleUpdate({
      ...config,
      udls: updatedUdls,
    });
  };

  // Helper to update UDL magnitude
  const handleUDLMagChange = (id: string, newMag: number) => {
    const updatedUdls = config.udls.map((udl) =>
      udl.id === id ? { ...udl, magnitude: isNaN(newMag) ? 0 : newMag } : udl
    );
    onChangeConfig({
      ...config,
      udls: updatedUdls,
    });
  };

  // Expand UDL to full span (0 to safeL)
  const setUDLFullSpan = (id: string) => {
    const updatedUdls = config.udls.map((udl) =>
      udl.id === id ? { ...udl, startPos: 0, endPos: safeL } : udl
    );
    onChangeConfig({
      ...config,
      udls: updatedUdls,
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Dynamic Load Position Sliders</span>
              <span className="text-[10px] font-mono font-bold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
                <Zap className="w-3 h-3 text-emerald-500" /> Real-Time Updates
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drag visual position sliders to dynamically shift loads across span L = {safeL}m and see instant updates on SFD & BMD diagrams.
            </p>
          </div>
        </div>
      </div>

      {/* Point Loads Visual Sliders Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
            <MoveHorizontal className="w-4 h-4 text-blue-500" />
            Point Load Positions (P in kN)
          </span>
          <span className="text-xs text-slate-400 font-mono">
            {config.pointLoads.length} active load(s)
          </span>
        </div>

        {config.pointLoads.length === 0 ? (
          <div className="text-center py-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400">
            No concentrated point loads on beam. Add loads in the load configurator below.
          </div>
        ) : (
          <div className="space-y-3">
            {config.pointLoads.map((pl, idx) => {
              const posPercent = Math.min(100, Math.max(0, (pl.position / safeL) * 100));

              return (
                <div
                  key={pl.id}
                  className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/70 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-blue-600 text-white font-mono text-[11px] font-bold flex items-center justify-center">
                        P{idx + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Point Load #{idx + 1}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        pl.loadType === 'dead'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      }`}>
                        {pl.loadType || 'live'} load
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono">
                      <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 font-sans text-[10px] uppercase font-bold">Mag:</span>
                        <input
                          type="number"
                          value={pl.magnitude}
                          onChange={(e) => handlePointLoadMagChange(pl.id, parseFloat(e.target.value))}
                          className="w-14 bg-transparent font-bold text-blue-600 dark:text-blue-400 focus:outline-none"
                        />
                        <span className="text-slate-400 text-[11px]">kN</span>
                      </div>

                      <div className="bg-blue-50 dark:bg-blue-950/80 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold">
                        x = {pl.position.toFixed(2)} m ({posPercent.toFixed(0)}%)
                      </div>
                    </div>
                  </div>

                  {/* Slider Control */}
                  <div className="space-y-1.5">
                    <div className="relative pt-1">
                      <input
                        type="range"
                        min="0"
                        max={safeL}
                        step="0.05"
                        value={pl.position}
                        onChange={(e) => handlePointLoadPosChange(pl.id, parseFloat(e.target.value))}
                        className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                      {/* Visual Load Marker Bar */}
                      <div className="relative w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1">
                        <div
                          className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-blue-600 rounded-full shadow-sm transform -translate-y-0.5"
                          style={{ left: `${posPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Quick Position Preset Chips */}
                    <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400 gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => handlePointLoadPosChange(pl.id, 0)}
                        className="hover:text-blue-500 hover:underline cursor-pointer"
                      >
                        Left (0.0m)
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePointLoadPosChange(pl.id, Number((safeL / 4).toFixed(2)))}
                        className="hover:text-blue-500 hover:underline cursor-pointer"
                      >
                        L/4 ({(safeL / 4).toFixed(2)}m)
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePointLoadPosChange(pl.id, Number((safeL / 2).toFixed(2)))}
                        className="hover:text-blue-500 font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Midspan ({(safeL / 2).toFixed(2)}m)
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePointLoadPosChange(pl.id, Number(((safeL * 3) / 4).toFixed(2)))}
                        className="hover:text-blue-500 hover:underline cursor-pointer"
                      >
                        3L/4 ({((safeL * 3) / 4).toFixed(2)}m)
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePointLoadPosChange(pl.id, safeL)}
                        className="hover:text-blue-500 hover:underline cursor-pointer"
                      >
                        Right ({safeL.toFixed(2)}m)
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UDL Positions Visual Sliders Section */}
      <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
            <ArrowLeftRight className="w-4 h-4 text-indigo-500" />
            Uniformly Distributed Load Spans (w in kN/m)
          </span>
          <span className="text-xs text-slate-400 font-mono">
            {config.udls.length} active UDL(s)
          </span>
        </div>

        {config.udls.length === 0 ? (
          <div className="text-center py-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400">
            No UDLs applied on beam. Add UDLs in the load configurator below.
          </div>
        ) : (
          <div className="space-y-3">
            {config.udls.map((udl, idx) => {
              const startPercent = Math.min(100, Math.max(0, (udl.startPos / safeL) * 100));
              const endPercent = Math.min(100, Math.max(0, (udl.endPos / safeL) * 100));
              const widthPercent = Math.max(0, endPercent - startPercent);

              return (
                <div
                  key={udl.id}
                  className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/70 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-mono text-[11px] font-bold flex items-center justify-center">
                        w{idx + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {udl.id === 'self-weight-udl' ? 'Beam Self-Weight UDL' : `UDL #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setUDLFullSpan(udl.id)}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 transition cursor-pointer"
                        title="Set to full span (0 to L)"
                      >
                        Span Entire Beam (0 to {safeL}m)
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono">
                      <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 font-sans text-[10px] uppercase font-bold">w:</span>
                        <input
                          type="number"
                          step="0.1"
                          value={udl.magnitude}
                          onChange={(e) => handleUDLMagChange(udl.id, parseFloat(e.target.value))}
                          className="w-14 bg-transparent font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none"
                        />
                        <span className="text-slate-400 text-[11px]">kN/m</span>
                      </div>

                      <div className="bg-indigo-50 dark:bg-indigo-950/80 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold">
                        {udl.startPos.toFixed(2)}m → {udl.endPos.toFixed(2)}m (Length: {(udl.endPos - udl.startPos).toFixed(2)}m)
                      </div>
                    </div>
                  </div>

                  {/* Visual Span Indicator Bar */}
                  <div className="relative w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600">
                    <div
                      className="absolute top-0 bottom-0 bg-gradient-to-r from-indigo-500 to-purple-500 opacity-90 transition-all"
                      style={{
                        left: `${startPercent}%`,
                        width: `${widthPercent}%`,
                      }}
                    />
                  </div>

                  {/* Dual Sliders for Start (a) and End (b) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                        <span>Start Position a</span>
                        <span className="font-mono text-indigo-600 dark:text-indigo-400">{udl.startPos.toFixed(2)} m</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={safeL}
                        step="0.05"
                        value={udl.startPos}
                        onChange={(e) => handleUDLStartPosChange(udl.id, parseFloat(e.target.value))}
                        className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                        <span>End Position b</span>
                        <span className="font-mono text-indigo-600 dark:text-indigo-400">{udl.endPos.toFixed(2)} m</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={safeL}
                        step="0.05"
                        value={udl.endPos}
                        onChange={(e) => handleUDLEndPosChange(udl.id, parseFloat(e.target.value))}
                        className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const InteractiveLoadSliders = React.memo(InteractiveLoadSlidersComponent);
