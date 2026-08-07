import React, { useState } from 'react';
import { Network, Activity, Box, ShieldCheck, AlertTriangle, Layers, Info } from 'lucide-react';

export const TrussAnalysisView: React.FC = () => {
  // Truss Config
  const [topology, setTopology] = useState<'pratt' | 'howe' | 'warren'>('pratt');
  const [spanL, setSpanL] = useState<number>(12); // meters
  const [heightH, setHeightH] = useState<number>(3); // meters
  const [panelsCount, setPanelsCount] = useState<number>(4); // e.g. 4 panels
  
  // Joint Load (kN) applied at bottom panel joints
  const [jointLoadP, setJointLoadP] = useState<number>(40); // kN per bottom joint
  const [steelAreaA, setSteelAreaA] = useState<number>(1500); // mm2
  const [yieldStrengthFy, setYieldStrengthFy] = useState<number>(275); // MPa

  // 3D Rotation State
  const [rotationAngle, setRotationAngle] = useState<number>(30);

  // Reaction Calculations
  // Total downward load on intermediate bottom joints
  const innerJointsCount = panelsCount - 1;
  const totalLoadKn = innerJointsCount * jointLoadP;
  const reactionA = totalLoadKn / 2;
  const reactionB = totalLoadKn / 2;

  // Geometry calculations
  const panelWidth = spanL / panelsCount;
  const theta = Math.atan(heightH / panelWidth); // rad
  const cosTheta = Math.cos(theta);
  const sinTheta = Math.sin(theta);

  // Member force calculations (simplified Method of Joints for Pratt/Howe/Warren)
  // Bottom Chord Max Tension (at center)
  const maxBottomTension = (totalLoadKn * spanL) / (8 * heightH); // M_max / H
  // Top Chord Max Compression
  const maxTopCompression = -(totalLoadKn * spanL) / (8 * heightH);
  // Diagonal Max Force
  const maxDiagonalForce = (reactionA / (sinTheta || 0.1)) * (topology === 'pratt' ? 1 : -1);

  // Maximum stress check
  const maxForceAbs = Math.max(Math.abs(maxBottomTension), Math.abs(maxTopCompression), Math.abs(maxDiagonalForce));
  const maxStressMpa = (maxForceAbs * 1000) / (steelAreaA || 1);
  const isSafe = maxStressMpa <= yieldStrengthFy;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-6 rounded-3xl shadow-xl border border-indigo-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 shadow-inner">
            <Network className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-extrabold uppercase text-indigo-400 tracking-wider bg-indigo-900/50 px-2.5 py-0.5 rounded-full border border-indigo-700/50">
                Method of Joints & Equilibrium
              </span>
              <span className="text-xs font-mono text-slate-400">2D & 3D Truss Engine</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1">
              Structural Truss & 3D Axial Member Force Analyzer
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
              Calculates joint reactions, chord tension/compression forces, member yield stresses, and renders 2D tension-compression member color maps alongside 3D space truss wireframes.
            </p>
          </div>
        </div>

        {/* Status Badge */}
        <div className={`p-4 rounded-2xl border text-right flex items-center gap-3 ${
          isSafe
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
        }`}>
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wide opacity-80">
              Max Member Stress
            </div>
            <div className="text-2xl font-black font-mono">
              {maxStressMpa.toFixed(1)} MPa
            </div>
            <div className="text-[11px] font-bold">
              {isSafe ? `✓ PASS (f_y = ${yieldStrengthFy} MPa)` : '❌ FAIL (YIELD EXCEEDED)'}
            </div>
          </div>
          {isSafe ? <ShieldCheck className="w-8 h-8 text-emerald-400" /> : <AlertTriangle className="w-8 h-8 text-rose-400" />}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-4 space-y-5">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Network className="w-4 h-4 text-indigo-500" />
              <span>1. Truss Topology & Span</span>
            </h3>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                Truss Pattern Type
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {(['pratt', 'howe', 'warren'] as const).map((pat) => (
                  <button
                    key={pat}
                    onClick={() => setTopology(pat)}
                    className={`py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition ${
                      topology === pat
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {pat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Span L (m)
                </label>
                <input
                  type="number"
                  step="1"
                  min="4"
                  value={spanL}
                  onChange={(e) => setSpanL(parseFloat(e.target.value) || 4)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Truss Height H (m)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={heightH}
                  onChange={(e) => setHeightH(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Panels Count N
                </label>
                <select
                  value={panelsCount}
                  onChange={(e) => setPanelsCount(parseInt(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value={2}>2 Panels</option>
                  <option value={4}>4 Panels</option>
                  <option value={6}>6 Panels</option>
                  <option value={8}>8 Panels</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Joint Load P (kN)
                </label>
                <input
                  type="number"
                  step="5"
                  value={jointLoadP}
                  onChange={(e) => setJointLoadP(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold font-mono text-indigo-600 dark:text-indigo-400 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Activity className="w-4 h-4 text-emerald-500" />
              <span>2. Member Section Properties</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Steel Member Area A (mm²)
                </label>
                <input
                  type="number"
                  step="100"
                  value={steelAreaA}
                  onChange={(e) => setSteelAreaA(parseFloat(e.target.value) || 100)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Steel Yield Strength f_y (MPa)
                </label>
                <input
                  type="number"
                  step="10"
                  value={yieldStrengthFy}
                  onChange={(e) => setYieldStrengthFy(parseFloat(e.target.value) || 275)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Visualizers & Summary */}
        <div className="lg:col-span-8 space-y-6">
          {/* Reaction & Member Force Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Reaction R_A = R_B</span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1 font-mono">
                {reactionA.toFixed(1)} kN
              </div>
              <span className="text-[10px] text-slate-500">Vertical Support</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Max Tension (+T)</span>
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
                +{maxBottomTension.toFixed(1)} kN
              </div>
              <span className="text-[10px] text-slate-500">Bottom Chord</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Max Compression (-C)</span>
              <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1 font-mono">
                {maxTopCompression.toFixed(1)} kN
              </div>
              <span className="text-[10px] text-slate-500">Top Chord</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Diagonal Axial</span>
              <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
                {maxDiagonalForce.toFixed(1)} kN
              </div>
              <span className="text-[10px] text-slate-500">Web Member</span>
            </div>
          </div>

          {/* 2D & 3D Diagrams */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 2D Color-Coded Member Force Diagram */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  2D Axial Member Force Map
                </span>
                <div className="flex gap-2 text-[10px] font-mono">
                  <span className="text-emerald-600 font-bold">■ Tension</span>
                  <span className="text-rose-600 font-bold">■ Compression</span>
                </div>
              </div>

              <div className="w-full flex justify-center py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800">
                <svg viewBox="0 0 320 160" className="w-full max-h-[200px]">
                  {/* Bottom Chord (Tension - Green) */}
                  <line x1="30" y1="110" x2="290" y2="110" stroke="#10b981" strokeWidth="4" />

                  {/* Top Chord (Compression - Red) */}
                  <line x1="70" y1="50" x2="250" y2="50" stroke="#f43f5e" strokeWidth="4" />

                  {/* Vertical & Diagonal Members */}
                  <line x1="30" y1="110" x2="70" y2="50" stroke="#f43f5e" strokeWidth="2.5" />
                  <line x1="290" y1="110" x2="250" y2="50" stroke="#f43f5e" strokeWidth="2.5" />
                  <line x1="70" y1="50" x2="70" y2="110" stroke="#64748b" strokeWidth="2" strokeDasharray="3,3" />
                  <line x1="250" y1="50" x2="250" y2="110" stroke="#64748b" strokeWidth="2" strokeDasharray="3,3" />
                  <line x1="70" y1="110" x2="160" y2="50" stroke="#10b981" strokeWidth="2.5" />
                  <line x1="250" y1="110" x2="160" y2="50" stroke="#10b981" strokeWidth="2.5" />
                  <line x1="160" y1="50" x2="160" y2="110" stroke="#f43f5e" strokeWidth="2.5" />

                  {/* Joint Nodes */}
                  <circle cx="30" cy="110" r="4" fill="#3b82f6" />
                  <circle cx="290" cy="110" r="4" fill="#3b82f6" />
                  <circle cx="70" cy="50" r="4" fill="#3b82f6" />
                  <circle cx="250" cy="50" r="4" fill="#3b82f6" />
                  <circle cx="160" cy="50" r="4" fill="#3b82f6" />
                  <circle cx="160" cy="110" r="4" fill="#3b82f6" />

                  {/* Supports */}
                  <polygon points="30,110 22,125 38,125" fill="#3b82f6" />
                  <polygon points="290,110 282,125 298,125" fill="#3b82f6" />

                  {/* Joint Load Arrow */}
                  <line x1="160" y1="115" x2="160" y2="140" stroke="#ef4444" strokeWidth="2.5" />
                  <polygon points="160,143 155,135 165,135" fill="#ef4444" />
                  <text x="160" y="153" fontSize="9" fill="#dc2626" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    P = {jointLoadP} kN
                  </text>
                </svg>
              </div>
            </div>

            {/* 3D Space Truss Visualizer */}
            <div className="p-4 rounded-2xl bg-slate-950 text-white border border-slate-800 shadow-sm space-y-2 relative">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <Box className="w-4 h-4 text-indigo-400" />
                  3D Spatial Space Truss Mesh
                </span>
                <button
                  onClick={() => setRotationAngle((prev) => (prev + 20) % 360)}
                  className="text-[10px] font-mono text-indigo-300 hover:text-white"
                >
                  Rotate 3D
                </button>
              </div>

              <div className="w-full flex justify-center py-2 bg-slate-900/80 rounded-xl border border-slate-800">
                <svg viewBox="0 0 240 180" className="w-full max-h-[200px]">
                  <g transform={`translate(120, 90) rotate(${rotationAngle}) scale(0.85)`}>
                    {/* Front Truss Plane */}
                    <line x1="-80" y1="30" x2="80" y2="30" stroke="#10b981" strokeWidth="2.5" />
                    <line x1="-50" y1="-30" x2="50" y2="-30" stroke="#f43f5e" strokeWidth="2.5" />
                    <line x1="-80" y1="30" x2="-50" y2="-30" stroke="#3b82f6" strokeWidth="2" />
                    <line x1="80" y1="30" x2="50" y2="-30" stroke="#3b82f6" strokeWidth="2" />

                    {/* Back Truss Plane Offset */}
                    <line x1="-60" y1="0" x2="100" y2="0" stroke="#047857" strokeWidth="2" strokeDasharray="3,3" />
                    <line x1="-30" y1="-60" x2="70" y2="-60" stroke="#be123c" strokeWidth="2" strokeDasharray="3,3" />

                    {/* Transverse Cross Bracing Connecting Front & Back */}
                    <line x1="-80" y1="30" x2="-60" y2="0" stroke="#6366f1" strokeWidth="1.5" />
                    <line x1="80" y1="30" x2="100" y2="0" stroke="#6366f1" strokeWidth="1.5" />
                    <line x1="-50" y1="-30" x2="-30" y2="-60" stroke="#6366f1" strokeWidth="1.5" />
                    <line x1="50" y1="-30" x2="70" y2="-60" stroke="#6366f1" strokeWidth="1.5" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
