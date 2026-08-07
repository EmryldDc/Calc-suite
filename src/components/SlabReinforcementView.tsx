import React, { useState } from 'react';
import { Layers, ShieldCheck, AlertTriangle, Box, Info, CheckCircle2 } from 'lucide-react';

export const SlabReinforcementView: React.FC = () => {
  // Slab Geometry
  const [slabType, setSlabType] = useState<'one-way' | 'two-way'>('one-way');
  const [thicknessH, setThicknessH] = useState<number>(200); // mm
  const [concreteCover, setConcreteCover] = useState<number>(30); // mm
  const [designMomentMu, setDesignMomentMu] = useState<number>(38.5); // kN·m/m
  const [designShearVu, setDesignShearVu] = useState<number>(45.0); // kN/m

  // Materials
  const [fckConcrete, setFckConcrete] = useState<number>(30); // MPa (C30/37)
  const [fyRebar, setFyRebar] = useState<number>(500); // MPa (B500B)

  // Rebar Layout Selection
  const [barDiameter, setBarDiameter] = useState<number>(12); // mm (H12)
  const [barSpacing, setBarSpacing] = useState<number>(150); // mm c/c

  // 3D View rotation
  const [view3DAngle, setView3DAngle] = useState<number>(30);

  // Calculations
  const effectiveDepthD = thicknessH - concreteCover - barDiameter / 2; // mm
  const b = 1000; // mm width per meter strip

  // K factor = M_u / (b * d^2 * f_ck)
  const K = (designMomentMu * 1e6) / (b * Math.pow(effectiveDepthD, 2) * fckConcrete);
  
  // Lever arm z = d * [0.5 + sqrt(0.25 - K/1.134)] <= 0.95d
  let zRatio = 0.5 + Math.sqrt(Math.max(0, 0.25 - K / 1.134));
  if (zRatio > 0.95) zRatio = 0.95;
  const leverArmZ = effectiveDepthD * zRatio;

  // Required Steel Area As,req (mm2/m)
  const requiredAs = (designMomentMu * 1e6) / (0.87 * fyRebar * leverArmZ);

  // Minimum Steel Area As,min = 0.26 * (fctm/fy) * b * d >= 0.0013 * b * d
  const fctm = 0.3 * Math.pow(fckConcrete, 2 / 3);
  const minAs = Math.max(0.26 * (fctm / fyRebar) * b * effectiveDepthD, 0.0013 * b * effectiveDepthD);

  // Provided Steel Area As,prov (mm2/m) = (1000 / S) * (pi * phi^2 / 4)
  const singleBarArea = (Math.PI * Math.pow(barDiameter, 2)) / 4;
  const providedAs = (1000 / (barSpacing || 150)) * singleBarArea;

  const isBendingPass = providedAs >= requiredAs && providedAs >= minAs;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-950 text-white p-6 rounded-3xl shadow-xl border border-emerald-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 shadow-inner">
            <Layers className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-extrabold uppercase text-emerald-400 tracking-wider bg-emerald-900/50 px-2.5 py-0.5 rounded-full border border-emerald-700/50">
                Eurocode 2 / ACI 318
              </span>
              <span className="text-xs font-mono text-slate-400">RC Slab Reinforcement Engine</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1">
              Reinforced Concrete Slab & 3D Rebar Cage Designer
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
              Calculates lever arm z, required rebar area A_s,req, provided mesh area A_s,prov, and renders 2D cross-section callouts & 3D translucent slab mesh geometry.
            </p>
          </div>
        </div>

        {/* Status Indicator */}
        <div className={`p-4 rounded-2xl border text-right flex items-center gap-3 ${
          isBendingPass
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
        }`}>
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wide opacity-80">
              Rebar Provision Ratio
            </div>
            <div className="text-2xl font-black font-mono">
              {((providedAs / (requiredAs || 1)) * 100).toFixed(0)}%
            </div>
            <div className="text-[11px] font-bold">
              {isBendingPass ? '✓ PASS (ADEQUATE REBAR)' : '❌ FAIL (UNDER-REINFORCED)'}
            </div>
          </div>
          {isBendingPass ? <ShieldCheck className="w-8 h-8 text-emerald-400" /> : <AlertTriangle className="w-8 h-8 text-rose-400" />}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Parameters */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Layers className="w-4 h-4 text-emerald-500" />
              <span>1. Slab Geometry & Loading</span>
            </h3>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                Slab Action Type
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  onClick={() => setSlabType('one-way')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    slabType === 'one-way'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  One-Way Slab
                </button>
                <button
                  onClick={() => setSlabType('two-way')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    slabType === 'two-way'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Two-Way Slab
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Slab Thickness h (mm)
                </label>
                <input
                  type="number"
                  step="10"
                  min="100"
                  value={thicknessH}
                  onChange={(e) => setThicknessH(parseFloat(e.target.value) || 100)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Concrete Cover c (mm)
                </label>
                <input
                  type="number"
                  step="5"
                  value={concreteCover}
                  onChange={(e) => setConcreteCover(parseFloat(e.target.value) || 20)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Design Moment M_u (kN·m/m)
                </label>
                <input
                  type="number"
                  step="5"
                  value={designMomentMu}
                  onChange={(e) => setDesignMomentMu(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Design Shear V_u (kN/m)
                </label>
                <input
                  type="number"
                  step="5"
                  value={designShearVu}
                  onChange={(e) => setDesignShearVu(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold font-mono text-teal-600 dark:text-teal-400 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Rebar Selection Box */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <CheckCircle2 className="w-4 h-4 text-teal-500" />
              <span>2. Rebar Diameter & Spacing Selection</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Bar Diameter \phi (mm)
                </label>
                <select
                  value={barDiameter}
                  onChange={(e) => setBarDiameter(parseInt(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value={8}>H8 (8 mm)</option>
                  <option value={10}>H10 (10 mm)</option>
                  <option value={12}>H12 (12 mm)</option>
                  <option value={16}>H16 (16 mm)</option>
                  <option value={20}>H20 (20 mm)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Bar Spacing S (mm c/c)
                </label>
                <select
                  value={barSpacing}
                  onChange={(e) => setBarSpacing(parseInt(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value={100}>100 mm c/c</option>
                  <option value={125}>125 mm c/c</option>
                  <option value={150}>150 mm c/c</option>
                  <option value={175}>175 mm c/c</option>
                  <option value={200}>200 mm c/c</option>
                  <option value={250}>250 mm c/c</option>
                  <option value={300}>300 mm c/c</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Visualizers & Output */}
        <div className="lg:col-span-7 space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Effective Depth d</span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1 font-mono">
                {effectiveDepthD.toFixed(0)} mm
              </div>
              <span className="text-[10px] text-slate-500">h - c - \phi/2</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Required A_s,req</span>
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
                {requiredAs.toFixed(0)} mm²/m
              </div>
              <span className="text-[10px] text-slate-500">Flexural Steel</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Provided A_s,prov</span>
              <div className="text-xl font-black text-teal-600 dark:text-teal-400 mt-1 font-mono">
                {providedAs.toFixed(0)} mm²/m
              </div>
              <span className="text-[10px] text-slate-500">H{barDiameter} @ {barSpacing}mm</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Min Steel A_s,min</span>
              <div className="text-xl font-black text-slate-700 dark:text-slate-300 mt-1 font-mono">
                {minAs.toFixed(0)} mm²/m
              </div>
              <span className="text-[10px] text-slate-500">Code Minimum</span>
            </div>
          </div>

          {/* 2D & 3D Visualizer Panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 2D Cross Section */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  2D Slab Rebar Section Detail
                </span>
                <span className="text-[10px] font-mono text-slate-400">c = {concreteCover}mm</span>
              </div>

              <div className="w-full flex justify-center py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800">
                <svg viewBox="0 0 280 180" className="w-full max-h-[200px]">
                  {/* Concrete Body Rect */}
                  <rect x="30" y="30" width="220" height="110" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" rx="4" />

                  {/* Top Cover Line */}
                  <line x1="30" y1="45" x2="250" y2="45" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />

                  {/* Main Bottom Reinforcement Bars (Circles) */}
                  {[50, 90, 130, 170, 210].map((bx, idx) => (
                    <circle key={idx} cx={bx} cy="120" r="6" fill="#10b981" stroke="#047857" strokeWidth="1.5" />
                  ))}

                  {/* Transverse Distribution Bar */}
                  <line x1="40" y1="126" x2="240" y2="126" stroke="#0d9488" strokeWidth="3" />

                  {/* Dimension Annotations */}
                  <text x="258" y="85" fontSize="9" fill="#475569" fontFamily="monospace">
                    h={thicknessH}mm
                  </text>
                  <text x="140" y="155" fontSize="9" fill="#047857" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    H{barDiameter} @ {barSpacing}mm c/c
                  </text>
                </svg>
              </div>
            </div>

            {/* 3D Slab Mesh Visualizer */}
            <div className="p-4 rounded-2xl bg-slate-950 text-white border border-slate-800 shadow-sm space-y-2 relative">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Box className="w-4 h-4 text-emerald-400" />
                  3D Spatial Rebar Cage Mesh
                </span>
                <button
                  onClick={() => setView3DAngle((prev) => (prev + 20) % 360)}
                  className="text-[10px] font-mono text-emerald-300 hover:text-white"
                >
                  Rotate 3D
                </button>
              </div>

              <div className="w-full flex justify-center py-2 bg-slate-900/80 rounded-xl border border-slate-800">
                <svg viewBox="0 0 240 180" className="w-full max-h-[200px]">
                  <g transform={`translate(120, 90) rotate(${view3DAngle}) scale(0.85)`}>
                    {/* Translucent Concrete Slab Outline */}
                    <polygon points="-70,-30 40,-50 90,20 -20,40" fill="#334155" opacity="0.4" stroke="#64748b" strokeWidth="1" />
                    <polygon points="-70,-30 -20,40 -20,70 -70,0" fill="#1e293b" opacity="0.5" stroke="#475569" strokeWidth="1" />

                    {/* 3D Rebar Grid (Emerald Lines) */}
                    {[-40, -10, 20, 50].map((gx, idx) => (
                      <line key={`x-${idx}`} x1={gx} y1={20 - gx * 0.2} x2={gx + 50} y2={-30 - gx * 0.2} stroke="#10b981" strokeWidth="2" />
                    ))}
                    {[-20, 0, 20].map((gy, idx) => (
                      <line key={`y-${idx}`} x1={-30 + gy} y1={25 + gy * 0.5} x2={60 + gy} y2={-25 + gy * 0.5} stroke="#14b8a6" strokeWidth="2" />
                    ))}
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
