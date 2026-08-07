import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, AlertTriangle, Box, Info, Sliders, ArrowRightLeft } from 'lucide-react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { SkeletonScreen } from './SkeletonScreen';

interface AxialForceViewProps {
  config: BeamConfig;
  result: AnalysisResult;
}

export const AxialForceView: React.FC<AxialForceViewProps> = ({ config, result }) => {
  // Axial Loads State along beam span
  const [axialPointLoads, setAxialPointLoads] = useState<
    { id: string; magnitude: number; position: number }[]
  >([
    { id: 'ax-1', magnitude: 120, position: 0 }, // +120 kN Tension at x=0
    { id: 'ax-2', magnitude: -80, position: config.length / 2 }, // -80 kN Compression at midspan
  ]);

  // Section & Material Props for Stress & Deformation
  const [crossSectionAreaA, setCrossSectionAreaA] = useState<number>(4500); // mm2
  const [sectionModulusZ, setSectionModulusZ] = useState<number>(350); // cm3
  const [youngsModulusE, setYoungsModulusE] = useState<number>(200); // GPa
  const [yieldStrengthFy, setYieldStrengthFy] = useState<number>(355); // MPa

  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => setIsCalculating(false), 250);
    return () => clearTimeout(timer);
  }, [config, axialPointLoads, crossSectionAreaA, youngsModulusE]);

  if (isCalculating) {
    return (
      <SkeletonScreen
        title="Computing Axial Force Diagram (AFD) & Axial Stresses..."
        subtitle="Evaluating N(x) distribution, normal stress σ = N/A ± M/Z, and axial elongation..."
        variant="analysis"
      />
    );
  }

  // Calculate Axial Force N(x) along length
  const sampleCount = 21;
  const step = config.length / (sampleCount - 1);
  const stations = Array.from({ length: sampleCount }, (_, i) => i * step);

  const afdData = stations.map((x) => {
    // Sum axial forces to left of x
    let axialN = 0;
    axialPointLoads.forEach((pl) => {
      if (pl.position <= x) {
        axialN += pl.magnitude;
      }
    });

    // Bending Moment M from main beam result
    const dp = result.dataPoints.find((p) => Math.abs(p.x - x) < step) || result.dataPoints[0];
    const bendingM = dp ? dp.moment : 0; // kN·m

    // Stresses
    const axialStressMpa = (axialN * 1000) / (crossSectionAreaA || 1);
    const bendingStressMpa = (bendingM * 1e6) / ((sectionModulusZ || 1) * 1000);
    const totalTopStressMpa = axialStressMpa + bendingStressMpa;
    const totalBotStressMpa = axialStressMpa - bendingStressMpa;

    return {
      x,
      axialN,
      axialStressMpa,
      bendingM,
      totalTopStressMpa,
      totalBotStressMpa,
    };
  });

  // Calculate total elongation delta = (N * L) / (A * E)
  // Average axial force
  const avgAxialN = afdData.reduce((acc, p) => acc + p.axialN, 0) / afdData.length;
  const elongationMm = (avgAxialN * 1000 * (config.length * 1000)) / ((crossSectionAreaA || 1) * (youngsModulusE * 1000));

  const maxAxialAbsN = Math.max(...afdData.map((p) => Math.abs(p.axialN)), 1);
  const maxTotalStressAbs = Math.max(...afdData.map((p) => Math.max(Math.abs(p.totalTopStressMpa), Math.abs(p.totalBotStressMpa))), 1);

  const isSafe = maxTotalStressAbs <= yieldStrengthFy;

  // Render 2D SVG path for AFD
  const afdPointsStr = afdData
    .map((pt) => {
      const px = 40 + (pt.x / (config.length || 1)) * 480;
      const py = 70 - (pt.axialN / maxAxialAbsN) * 45;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');
  const afdPolygonStr = `40,70 ${afdPointsStr} 520,70`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-indigo-950 text-white p-6 rounded-3xl shadow-xl border border-sky-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-sky-600/30 text-sky-400 border border-sky-500/30 shadow-inner">
            <Activity className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-extrabold uppercase text-sky-400 tracking-wider bg-sky-900/50 px-2.5 py-0.5 rounded-full border border-sky-700/50">
                Axial Force Diagram (AFD)
              </span>
              <span className="text-xs font-mono text-slate-400">Combined Axial + Flexure</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1">
              Axial Force Distribution & Combined Stress Engine
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
              Calculates axial forces N(x), elongation delta = (N × L)/(A × E), combined axial-flexural stresses sigma = N/A ± M/Z, and renders 2D AFD & 3D stress diagrams.
            </p>
          </div>
        </div>

        {/* Safety Badge */}
        <div className={`p-4 rounded-2xl border text-right flex items-center gap-3 ${
          isSafe
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
        }`}>
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wide opacity-80">
              Max Combined Stress
            </div>
            <div className="text-2xl font-black font-mono">
              {maxTotalStressAbs.toFixed(1)} MPa
            </div>
            <div className="text-[11px] font-bold">
              {isSafe ? `✓ PASS (< f_y = ${yieldStrengthFy} MPa)` : '❌ FAIL (STRESS OVERLOAD)'}
            </div>
          </div>
          {isSafe ? <ShieldCheck className="w-8 h-8 text-emerald-400" /> : <AlertTriangle className="w-8 h-8 text-rose-400" />}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs */}
        <div className="lg:col-span-5 space-y-5">
          {/* Axial Load Controls */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-500" />
                <span>1. Applied Axial Point Loads</span>
              </h3>
              <button
                onClick={() =>
                  setAxialPointLoads((prev) => [
                    ...prev,
                    { id: `ax-${Date.now()}`, magnitude: 50, position: config.length / 2 },
                  ])
                }
                className="text-[10px] font-bold text-sky-600 dark:text-sky-400 hover:underline"
              >
                + Add Axial Load
              </button>
            </div>

            <div className="space-y-2">
              {axialPointLoads.map((pl, idx) => (
                <div key={pl.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                  <div className="grid grid-cols-2 gap-2 flex-1">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        Force N (kN) [+Tens, -Comp]
                      </label>
                      <input
                        type="number"
                        step="10"
                        value={pl.magnitude}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setAxialPointLoads((prev) =>
                            prev.map((p) => (p.id === pl.id ? { ...p, magnitude: val } : p))
                          );
                        }}
                        className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                        Position x (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max={config.length}
                        value={pl.position}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setAxialPointLoads((prev) =>
                            prev.map((p) => (p.id === pl.id ? { ...p, position: val } : p))
                          );
                        }}
                        className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>
                  {axialPointLoads.length > 1 && (
                    <button
                      onClick={() =>
                        setAxialPointLoads((prev) => prev.filter((p) => p.id !== pl.id))
                      }
                      className="text-rose-500 text-xs font-bold px-2 py-1 hover:bg-rose-50 dark:hover:bg-rose-950 rounded"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section Props */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Activity className="w-4 h-4 text-indigo-500" />
              <span>2. Section Modulus & Material Properties</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Area A (mm²)
                </label>
                <input
                  type="number"
                  step="100"
                  value={crossSectionAreaA}
                  onChange={(e) => setCrossSectionAreaA(parseFloat(e.target.value) || 100)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Section Modulus Z (cm³)
                </label>
                <input
                  type="number"
                  step="10"
                  value={sectionModulusZ}
                  onChange={(e) => setSectionModulusZ(parseFloat(e.target.value) || 10)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Modulus E (GPa)
                </label>
                <input
                  type="number"
                  step="10"
                  value={youngsModulusE}
                  onChange={(e) => setYoungsModulusE(parseFloat(e.target.value) || 200)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Yield f_y (MPa)
                </label>
                <input
                  type="number"
                  step="10"
                  value={yieldStrengthFy}
                  onChange={(e) => setYieldStrengthFy(parseFloat(e.target.value) || 355)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Output & Diagrams */}
        <div className="lg:col-span-7 space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Max Axial Force N_max</span>
              <div className="text-xl font-black text-sky-600 dark:text-sky-400 mt-1 font-mono">
                {maxAxialAbsN.toFixed(1)} kN
              </div>
              <span className="text-[10px] text-slate-500">Tension / Compression</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Elongation \delta</span>
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
                {elongationMm.toFixed(3)} mm
              </div>
              <span className="text-[10px] text-slate-500">Axial Displacement</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Axial Stress \sigma_N</span>
              <div className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1 font-mono">
                {((maxAxialAbsN * 1000) / (crossSectionAreaA || 1)).toFixed(1)} MPa
              </div>
              <span className="text-[10px] text-slate-500">Pure Axial Stress</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Combined Stress</span>
              <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
                {maxTotalStressAbs.toFixed(1)} MPa
              </div>
              <span className="text-[10px] text-slate-500">\sigma_N \pm \sigma_M</span>
            </div>
          </div>

          {/* 2D AFD & 3D Stress Panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 2D Axial Force Diagram (AFD) */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  2D Axial Force Diagram (AFD)
                </span>
                <span className="text-[10px] font-mono text-sky-600 font-bold">N_max = {maxAxialAbsN} kN</span>
              </div>

              <div className="w-full flex justify-center py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800">
                <svg viewBox="0 0 560 140" className="w-full max-h-[180px]">
                  {/* Baseline N = 0 */}
                  <line x1="40" y1="70" x2="520" y2="70" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4,3" />
                  <text x="30" y="73" fontSize="9" fill="#64748b" textAnchor="end" fontFamily="monospace">0</text>
                  <text x="530" y="73" fontSize="9" fill="#64748b" textAnchor="start" fontFamily="monospace">N (kN)</text>

                  {/* AFD Polygon */}
                  <polygon points={afdPolygonStr} fill="#e0f2fe" opacity="0.85" />
                  <polyline points={afdPointsStr} fill="none" stroke="#0284c7" strokeWidth="2.5" />
                </svg>
              </div>
            </div>

            {/* 3D Axial Stress Vector Rendering */}
            <div className="p-4 rounded-2xl bg-slate-950 text-white border border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                  <Box className="w-4 h-4 text-sky-400" />
                  3D Spatial Axial Stress Field
                </span>
                <span className="text-[10px] font-mono text-slate-400">3D Volumetric</span>
              </div>

              <div className="w-full flex justify-center py-2 bg-slate-900/80 rounded-xl border border-slate-800">
                <svg viewBox="0 0 240 180" className="w-full max-h-[180px]">
                  <g transform="translate(120, 90) scale(0.9)">
                    {/* 3D Member Cylinder/Prism */}
                    <polygon points="-70,-20 70,-20 70,20 -70,20" fill="#38bdf8" opacity="0.8" stroke="#0284c7" strokeWidth="1.5" />
                    <ellipse cx="70" cy="0" rx="12" ry="20" fill="#0284c7" opacity="0.9" />

                    {/* Axial Vector Arrows */}
                    <line x1="-100" y1="0" x2="-70" y2="0" stroke="#ef4444" strokeWidth="3" />
                    <polygon points="-65,0 -75,-5 -75,5" fill="#ef4444" />

                    <line x1="70" y1="0" x2="100" y2="0" stroke="#ef4444" strokeWidth="3" />
                    <polygon points="105,0 95,-5 95,5" fill="#ef4444" />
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
