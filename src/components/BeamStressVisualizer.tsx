import React, { useState } from 'react';
import { Layers, Activity, AlertCircle, ArrowUp, ArrowDown } from 'lucide-react';

interface BeamStressVisualizerProps {
  momentNm: number; // Bending Moment at x in kN·m (1 kN·m = 10^6 N·mm)
  selectedX: number;
}

const BeamStressVisualizerComponent: React.FC<BeamStressVisualizerProps> = ({
  momentNm,
  selectedX,
}) => {
  // Cross-section geometry state (defaults for a typical steel/concrete beam section)
  const [sectionWidth, setSectionWidth] = useState<number>(200); // mm
  const [sectionHeight, setSectionHeight] = useState<number>(400); // mm

  // B = width in mm, H = height in mm
  const b = Math.max(10, sectionWidth);
  const h = Math.max(10, sectionHeight);

  // Moment of Inertia I = b * h^3 / 12 (in mm^4)
  const I_mm4 = (b * Math.pow(h, 3)) / 12; // mm^4
  // Section Modulus Z = b * h^2 / 6 (in mm^3)
  const Z_mm3 = (b * Math.pow(h, 2)) / 6;

  // Moment in N·mm = momentNm * 10^6
  const M_Nmm = momentNm * 1e6;

  // Peak Fiber Bending Stress σ = M / Z (in N/mm² or MPa)
  // Positive moment (+M) causes Compression on Top Fiber and Tension on Bottom Fiber
  const peakStressMPa = Z_mm3 > 0 ? M_Nmm / Z_mm3 : 0;
  const topFiberStress = -peakStressMPa; // Negative means Compression if +M
  const bottomFiberStress = peakStressMPa; // Positive means Tension if +M

  const isSagging = momentNm > 0;
  const isHogging = momentNm < 0;
  const absStress = Math.abs(peakStressMPa);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
            <Layers className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Section Bending Stress Visualizer σ(y)</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                At x = {selectedX.toFixed(2)}m
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Euler-Bernoulli flexural stress distribution across cross-section depth (σ = My / I)
            </p>
          </div>
        </div>

        {/* Bending Moment badge */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-slate-500 dark:text-slate-400">M(x):</span>
          <span
            className={`font-bold px-2 py-1 rounded border ${
              momentNm > 0
                ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
                : momentNm < 0
                ? 'bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {momentNm > 0 ? `+${momentNm.toFixed(2)}` : momentNm.toFixed(2)} kN·m
          </span>
        </div>
      </div>

      {/* Geometry Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 font-mono text-xs">
        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
            Section Width b (mm)
          </label>
          <input
            type="number"
            step="10"
            min="10"
            value={sectionWidth}
            onChange={(e) => setSectionWidth(parseFloat(e.target.value) || 200)}
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-bold text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
            Section Height h (mm)
          </label>
          <input
            type="number"
            step="10"
            min="10"
            value={sectionHeight}
            onChange={(e) => setSectionHeight(parseFloat(e.target.value) || 400)}
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-bold text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
            Section Modulus Z (cm³)
          </label>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 font-bold text-indigo-600 dark:text-indigo-400">
            {(Z_mm3 / 1000).toFixed(1)} cm³
          </div>
        </div>
      </div>

      {/* Stress Visual Canvas & Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* SVG Stress Profile diagram */}
        <div className="relative bg-slate-950 rounded-xl p-4 overflow-hidden border border-slate-800 flex items-center justify-center min-h-[220px]">
          <svg viewBox="0 0 360 200" className="w-full h-auto max-w-[340px] select-none">
            <defs>
              <linearGradient id="compGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id="tensGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.2" />
              </linearGradient>
            </defs>

            {/* Beam Section Profile (Rectangular) */}
            <rect
              x="30"
              y="20"
              width="60"
              height="160"
              fill="#1e293b"
              stroke="#475569"
              strokeWidth="2"
              rx="4"
            />
            {/* Dimensions */}
            <text x="60" y="105" fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">
              b×h
            </text>

            {/* Neutral Axis (N.A.) */}
            <line x1="20" y1="100" x2="330" y2="100" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="335" y="104" fill="#f59e0b" fontSize="10" fontFamily="monospace" fontWeight="bold">
              N.A. (y=0)
            </text>

            {/* Stress Profile Axis Line */}
            <line x1="200" y1="20" x2="200" y2="180" stroke="#64748b" strokeWidth="2" />

            {/* Stress Triangles */}
            {momentNm !== 0 ? (
              <>
                {/* Top Stress Triangle */}
                <polygon
                  points={`200,20 ${200 + (isSagging ? -60 : 60)},20 200,100`}
                  fill={isSagging ? 'url(#compGrad)' : 'url(#tensGrad)'}
                  stroke={isSagging ? '#f43f5e' : '#3b82f6'}
                  strokeWidth="2"
                />
                {/* Bottom Stress Triangle */}
                <polygon
                  points={`200,100 ${200 + (isSagging ? 60 : -60)},180 200,180`}
                  fill={isSagging ? 'url(#tensGrad)' : 'url(#compGrad)'}
                  stroke={isSagging ? '#3b82f6' : '#f43f5e'}
                  strokeWidth="2"
                />

                {/* Top Fiber Label */}
                <text
                  x={200 + (isSagging ? -70 : 70)}
                  y="18"
                  fill={isSagging ? '#f43f5e' : '#60a5fa'}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="bold"
                  textAnchor={isSagging ? 'end' : 'start'}
                >
                  {isSagging ? `σ_top = ${absStress.toFixed(2)} MPa (C)` : `σ_top = ${absStress.toFixed(2)} MPa (T)`}
                </text>

                {/* Bottom Fiber Label */}
                <text
                  x={200 + (isSagging ? 70 : -70)}
                  y="190"
                  fill={isSagging ? '#60a5fa' : '#f43f5e'}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="bold"
                  textAnchor={isSagging ? 'start' : 'end'}
                >
                  {isSagging ? `σ_bot = ${absStress.toFixed(2)} MPa (T)` : `σ_bot = ${absStress.toFixed(2)} MPa (C)`}
                </text>
              </>
            ) : (
              <text x="210" y="104" fill="#94a3b8" fontSize="11" fontFamily="monospace">
                Zero Bending Stress (σ = 0)
              </text>
            )}
          </svg>
        </div>

        {/* Numeric Bending Stress Breakdown */}
        <div className="space-y-3 text-xs">
          <div className="p-3 bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl space-y-1">
            <div className="flex items-center justify-between font-bold text-rose-800 dark:text-rose-300">
              <span className="flex items-center gap-1.5">
                <ArrowUp className="w-3.5 h-3.5 text-rose-500" /> Top Fiber Stress (y = +h/2)
              </span>
              <span className="font-mono">{isSagging ? 'COMPRESSION' : 'TENSION'}</span>
            </div>
            <div className="text-xl font-mono font-extrabold text-rose-700 dark:text-rose-400">
              {absStress.toFixed(2)} <span className="text-xs font-normal">MPa (N/mm²)</span>
            </div>
            <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
              {isSagging
                ? 'Top fibers squeezed together under positive sagging curvature.'
                : 'Top fibers stretched under negative hogging curvature.'}
            </p>
          </div>

          <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-xl space-y-1">
            <div className="flex items-center justify-between font-bold text-blue-800 dark:text-blue-300">
              <span className="flex items-center gap-1.5">
                <ArrowDown className="w-3.5 h-3.5 text-blue-500" /> Bottom Fiber Stress (y = -h/2)
              </span>
              <span className="font-mono">{isSagging ? 'TENSION' : 'COMPRESSION'}</span>
            </div>
            <div className="text-xl font-mono font-extrabold text-blue-700 dark:text-blue-400">
              {absStress.toFixed(2)} <span className="text-xs font-normal">MPa (N/mm²)</span>
            </div>
            <p className="text-[11px] text-blue-700/80 dark:text-blue-300/80">
              {isSagging
                ? 'Bottom fibers stretched in tension — requires main rebar reinforcement in concrete beams.'
                : 'Bottom fibers compressed under hogging moment.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BeamStressVisualizer = React.memo(BeamStressVisualizerComponent);
