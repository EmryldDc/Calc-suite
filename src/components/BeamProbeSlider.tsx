import React from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { Sliders, Search, Activity, Flame, Ruler, Crosshair } from 'lucide-react';

interface BeamProbeSliderProps {
  config: BeamConfig;
  result: AnalysisResult;
  selectedX: number | null;
  onSelectPosition: (x: number) => void;
}

const BeamProbeSliderComponent: React.FC<BeamProbeSliderProps> = ({
  config,
  result,
  selectedX,
  onSelectPosition,
}) => {
  const safeL = Math.max(0.1, config.length);
  const currentX = selectedX !== null ? Math.min(Math.max(0, selectedX), safeL) : Number((safeL / 2).toFixed(2));

  // Find corresponding data point for selected X
  const activePoint = result.dataPoints.reduce(
    (prev, curr) => (Math.abs(curr.x - currentX) < Math.abs(prev.x - currentX) ? curr : prev),
    result.dataPoints[0] || { x: currentX, shear: 0, moment: 0 }
  );

  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 border border-slate-800 rounded-xl p-5 text-white shadow-lg space-y-4 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-blue-600/30 text-blue-400 border border-blue-500/30">
            <Crosshair className="w-4 h-4 animate-spin-slow" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <span>Interactive Beam Probe & Cross-Section Inspector</span>
              <span className="text-[10px] font-mono uppercase bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-500/30">
                Live Analysis
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Drag slider to probe precise shear, moment, and structural state at any position x
            </p>
          </div>
        </div>

        {/* Numeric Direct Input */}
        <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/80 font-mono text-xs">
          <span className="text-slate-400 font-semibold">Position x =</span>
          <input
            type="number"
            step="0.1"
            min="0"
            max={safeL}
            value={currentX}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (!isNaN(val)) {
                onSelectPosition(Math.min(Math.max(0, val), safeL));
              }
            }}
            className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-blue-400 font-bold focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
          <span className="text-slate-400">m</span>
        </div>
      </div>

      {/* Main Range Slider with Quick Station Snap Chips */}
      <div className="space-y-3">
        <div className="relative pt-1">
          <input
            type="range"
            min="0"
            max={safeL}
            step="0.05"
            value={currentX}
            onChange={(e) => onSelectPosition(parseFloat(e.target.value))}
            className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
            <span>x = 0.00m (A)</span>
            <span>x = {(safeL / 2).toFixed(2)}m (Midspan)</span>
            <span>x = {safeL.toFixed(2)}m (B)</span>
          </div>
        </div>

        {/* Quick Station Snap Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Quick Stations:
          </span>
          <button
            onClick={() => onSelectPosition(0)}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 border border-slate-700 transition"
          >
            Support A (0m)
          </button>
          <button
            onClick={() => onSelectPosition(Number((safeL / 2).toFixed(2)))}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 border border-slate-700 transition"
          >
            Midspan ({(safeL / 2).toFixed(2)}m)
          </button>
          <button
            onClick={() => onSelectPosition(safeL)}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 border border-slate-700 transition"
          >
            Support B ({safeL}m)
          </button>
          {result.zeroShearPoints.map((zx, idx) => (
            <button
              key={idx}
              onClick={() => onSelectPosition(zx)}
              className="px-2.5 py-1 rounded bg-emerald-950/80 hover:bg-emerald-900 text-xs font-mono text-emerald-300 border border-emerald-800/80 transition flex items-center gap-1"
            >
              <Flame className="w-3 h-3 text-emerald-400" /> Peak M ({zx}m)
            </button>
          ))}
        </div>
      </div>

      {/* Probed Values Output Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 font-mono">
        <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-sans">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-400" /> Shear Force V(x)
            </span>
            <span className="text-[10px] uppercase text-slate-500">
              {activePoint.shear >= 0 ? '+Shear' : '-Shear'}
            </span>
          </div>
          <div
            className={`text-xl font-bold ${
              activePoint.shear >= 0 ? 'text-blue-400' : 'text-rose-400'
            }`}
          >
            {activePoint.shear > 0 ? `+${activePoint.shear.toFixed(2)}` : activePoint.shear.toFixed(2)} kN
          </div>
        </div>

        <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-sans">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-indigo-400" /> Bending Moment M(x)
            </span>
            <span className="text-[10px] uppercase text-slate-500">
              {activePoint.moment > 0 ? 'Sagging' : activePoint.moment < 0 ? 'Hogging' : 'Inflection'}
            </span>
          </div>
          <div
            className={`text-xl font-bold ${
              activePoint.moment >= 0 ? 'text-indigo-400' : 'text-rose-400'
            }`}
          >
            {activePoint.moment > 0 ? `+${activePoint.moment.toFixed(2)}` : activePoint.moment.toFixed(2)} kN·m
          </div>
        </div>

        <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 space-y-1 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-sans">
            <span className="flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-amber-400" /> Station Ratio
            </span>
            <span className="text-[10px] uppercase text-slate-500">x / L</span>
          </div>
          <div className="text-xl font-bold text-amber-400">
            {((currentX / safeL) * 100).toFixed(1)}% <span className="text-xs text-slate-400 font-normal">of span</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BeamProbeSlider = React.memo(BeamProbeSliderComponent);
