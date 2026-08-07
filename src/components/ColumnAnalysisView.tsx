import React, { useState, useEffect } from 'react';
import { Columns, ShieldCheck, AlertCircle, Info, RefreshCw, Box, Layers, Activity } from 'lucide-react';
import { SkeletonScreen } from './SkeletonScreen';

export const ColumnAnalysisView: React.FC = () => {
  // Column Geometry & Properties
  const [height, setHeight] = useState<number>(4.0); // m
  const [effectiveLengthFactor, setEffectiveLengthFactor] = useState<number>(1.0); // K (Pinned-Pinned = 1.0, Fixed-Fixed = 0.5, Cantilever = 2.0)
  const [sectionShape, setSectionShape] = useState<'rectangular' | 'circular' | 'ibeam' | 'hollow'>('rectangular');
  const [width, setWidth] = useState<number>(300); // mm
  const [depth, setDepth] = useState<number>(300); // mm
  const [diameter, setDiameter] = useState<number>(300); // mm
  
  // Materials
  const [youngsModulusE, setYoungsModulusE] = useState<number>(200); // GPa (200 for Steel, 30 for Concrete)
  const [yieldStrengthFy, setYieldStrengthFy] = useState<number>(355); // MPa
  
  // Loads
  const [axialLoadPu, setAxialLoadPu] = useState<number>(450); // kN
  const [bendingMomentMu, setBendingMomentMu] = useState<number>(35); // kN·m

  // 3D View rotation controls
  const [viewAngleX, setViewAngleX] = useState<number>(20);
  const [viewAngleY, setViewAngleY] = useState<number>(35);

  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => setIsCalculating(false), 250);
    return () => clearTimeout(timer);
  }, [height, effectiveLengthFactor, sectionShape, width, depth, diameter, youngsModulusE, yieldStrengthFy, axialLoadPu, bendingMomentMu]);

  if (isCalculating) {
    return (
      <SkeletonScreen
        title="Computing Column Buckling & Euler P_cr Matrix..."
        subtitle="Evaluating slenderness ratio λ = KL/r, Euler buckling load, and P-M interaction diagram..."
        variant="analysis"
      />
    );
  }

  // Calculations
  let areaA = 0; // mm2
  let momentOfInertiaI = 0; // mm4
  let sectionModulusZ = 0; // mm3
  let radiusGyrationR = 0; // mm

  if (sectionShape === 'rectangular') {
    areaA = width * depth;
    momentOfInertiaI = (width * Math.pow(depth, 3)) / 12;
    sectionModulusZ = (width * Math.pow(depth, 2)) / 6;
    radiusGyrationR = Math.sqrt(momentOfInertiaI / areaA);
  } else if (sectionShape === 'circular') {
    areaA = (Math.PI * Math.pow(diameter, 2)) / 4;
    momentOfInertiaI = (Math.PI * Math.pow(diameter, 4)) / 64;
    sectionModulusZ = (Math.PI * Math.pow(diameter, 3)) / 32;
    radiusGyrationR = diameter / 4;
  } else if (sectionShape === 'ibeam') {
    // Standard I-section approx (b=width, h=depth, tf=12mm, tw=8mm)
    const tf = 12;
    const tw = 8;
    areaA = 2 * (width * tf) + (depth - 2 * tf) * tw;
    const Iouter = (width * Math.pow(depth, 3)) / 12;
    const Iinner = ((width - tw) * Math.pow(depth - 2 * tf, 3)) / 12;
    momentOfInertiaI = Iouter - Iinner;
    sectionModulusZ = momentOfInertiaI / (depth / 2);
    radiusGyrationR = Math.sqrt(momentOfInertiaI / areaA);
  } else {
    // Square hollow section (t=10mm)
    const t = 10;
    areaA = width * depth - (width - 2 * t) * (depth - 2 * t);
    momentOfInertiaI = (width * Math.pow(depth, 3) - (width - 2 * t) * Math.pow(depth - 2 * t, 3)) / 12;
    sectionModulusZ = momentOfInertiaI / (depth / 2);
    radiusGyrationR = Math.sqrt(momentOfInertiaI / areaA);
  }

  // Effective Length L_e
  const effectiveLengthLe = height * effectiveLengthFactor * 1000; // mm
  const slendernessRatio = effectiveLengthLe / (radiusGyrationR || 1);

  // Euler Critical Buckling Load P_cr = (pi^2 * E * I) / (L_e)^2 in kN
  // E in GPa = N/mm2 * 10^3 -> E * 10^3 * I / Le^2 in N -> divide by 1000 for kN
  const eulerPcrKn = (Math.PI * Math.PI * (youngsModulusE * 1000) * momentOfInertiaI) / Math.pow(effectiveLengthLe, 2) / 1000;
  
  // Nominal Axial Yield Strength P_y = A * f_y / 1000
  const axialCapacityPyKn = (areaA * yieldStrengthFy) / 1000;

  // AISC/Eurocode Column Nominal Capacity P_n
  // Slenderness parameter lambda_c = sqrt(Py / Pcr)
  const lambdaC = Math.sqrt(axialCapacityPyKn / (eulerPcrKn || 1));
  let nominalPnKn = 0;
  if (lambdaC <= 1.5) {
    nominalPnKn = axialCapacityPyKn * Math.pow(0.658, Math.pow(lambdaC, 2));
  } else {
    nominalPnKn = axialCapacityPyKn * (0.877 / Math.pow(lambdaC, 2));
  }

  // Moment Capacity M_n
  const momentCapacityMnKnm = (sectionModulusZ * yieldStrengthFy) / 1e6;

  // Combined Interaction Ratio = (P_u / P_n) + (M_u / M_n)
  const axialRatio = axialLoadPu / (nominalPnKn || 1);
  const flexuralRatio = bendingMomentMu / (momentCapacityMnKnm || 1);
  const interactionRatio = axialRatio + flexuralRatio;
  const isSafe = interactionRatio <= 1.0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-3xl shadow-xl border border-blue-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-500/30 shadow-inner">
            <Columns className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-extrabold uppercase text-blue-400 tracking-wider bg-blue-900/50 px-2.5 py-0.5 rounded-full border border-blue-700/50">
                AISC 360 / Eurocode 3
              </span>
              <span className="text-xs font-mono text-slate-400">Column Design Module</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1">
              Column Buckling & Combined 3D Axial Stress Analyzer
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
              Calculates slenderness ratio lambda, Euler critical buckling load P_cr, axial-moment interaction ratio, and renders interactive 2D elevation & 3D buckled section geometry.
            </p>
          </div>
        </div>

        {/* Safety Indicator Badge */}
        <div className={`p-4 rounded-2xl border text-right flex items-center gap-3 ${
          isSafe
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
        }`}>
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wide opacity-80">
              Interaction Check
            </div>
            <div className="text-2xl font-black font-mono">
              {(interactionRatio * 100).toFixed(1)}%
            </div>
            <div className="text-[11px] font-bold">
              {isSafe ? '✓ PASS (SAFE DESIGN)' : '❌ FAIL (OVERLOADED)'}
            </div>
          </div>
          {isSafe ? <ShieldCheck className="w-8 h-8 text-emerald-400" /> : <AlertCircle className="w-8 h-8 text-rose-400" />}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Input Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Columns className="w-4 h-4 text-blue-500" />
              <span>1. Column Geometry & Boundary Conditions</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Unbraced Height H (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  max="20"
                  value={height}
                  onChange={(e) => setHeight(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Effective Length K Factor
                </label>
                <select
                  value={effectiveLengthFactor}
                  onChange={(e) => setEffectiveLengthFactor(parseFloat(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value={1.0}>Pinned - Pinned (K = 1.0)</option>
                  <option value={0.5}>Fixed - Fixed (K = 0.5)</option>
                  <option value={0.7}>Fixed - Pinned (K = 0.7)</option>
                  <option value={2.0}>Fixed - Free Cantilever (K = 2.0)</option>
                </select>
              </div>
            </div>

            {/* Section Shape Selection */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cross-Section Shape
              </label>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {(['rectangular', 'circular', 'ibeam', 'hollow'] as const).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => setSectionShape(shape)}
                    className={`py-1.5 rounded-lg text-[10px] font-extrabold capitalize transition ${
                      sectionShape === shape
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>

            {/* Dimensions based on shape */}
            {sectionShape !== 'circular' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Width b (mm)
                  </label>
                  <input
                    type="number"
                    step="10"
                    min="50"
                    value={width}
                    onChange={(e) => setWidth(parseFloat(e.target.value) || 50)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Depth h (mm)
                  </label>
                  <input
                    type="number"
                    step="10"
                    min="50"
                    value={depth}
                    onChange={(e) => setDepth(parseFloat(e.target.value) || 50)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Diameter D (mm)
                </label>
                <input
                  type="number"
                  step="10"
                  min="50"
                  value={diameter}
                  onChange={(e) => setDiameter(parseFloat(e.target.value) || 50)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            )}
          </div>

          {/* Load & Material Inputs */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Activity className="w-4 h-4 text-amber-500" />
              <span>2. Loading & Material Strength</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Axial Load P_u (kN)
                </label>
                <input
                  type="number"
                  step="10"
                  min="0"
                  value={axialLoadPu}
                  onChange={(e) => setAxialLoadPu(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold font-mono text-blue-600 dark:text-blue-400 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Bending Moment M_u (kN·m)
                </label>
                <input
                  type="number"
                  step="5"
                  min="0"
                  value={bendingMomentMu}
                  onChange={(e) => setBendingMomentMu(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold font-mono text-indigo-600 dark:text-indigo-400 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Young's Modulus E (GPa)
                </label>
                <input
                  type="number"
                  step="10"
                  value={youngsModulusE}
                  onChange={(e) => setYoungsModulusE(parseFloat(e.target.value) || 200)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Yield Strength f_y (MPa)
                </label>
                <input
                  type="number"
                  step="10"
                  value={yieldStrengthFy}
                  onChange={(e) => setYieldStrengthFy(parseFloat(e.target.value) || 355)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Visualizers & Calculation Output */}
        <div className="lg:col-span-7 space-y-6">
          {/* Key Calculation Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Slenderness \lambda</span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1 font-mono">
                {slendernessRatio.toFixed(1)}
              </div>
              <span className="text-[10px] text-slate-500">L_e / r</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Euler P_cr</span>
              <div className="text-xl font-black text-cyan-600 dark:text-cyan-400 mt-1 font-mono">
                {eulerPcrKn.toFixed(0)} kN
              </div>
              <span className="text-[10px] text-slate-500">Critical Buckling</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Capacity P_n</span>
              <div className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1 font-mono">
                {nominalPnKn.toFixed(0)} kN
              </div>
              <span className="text-[10px] text-slate-500">Buckling Axial</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Moment M_n</span>
              <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
                {momentCapacityMnKnm.toFixed(1)} kN·m
              </div>
              <span className="text-[10px] text-slate-500">Flexural Capacity</span>
            </div>
          </div>

          {/* 2D Elevation & 3D Visualizer Panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 2D Elevation Diagram */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  2D Buckling Elevation Diagram
                </span>
                <span className="text-[10px] font-mono text-slate-400">K = {effectiveLengthFactor}</span>
              </div>

              <div className="w-full flex justify-center py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800">
                <svg viewBox="0 0 200 240" className="w-full max-h-[220px]">
                  {/* Top Axial Load Vector */}
                  <line x1="100" y1="10" x2="100" y2="35" stroke="#ef4444" strokeWidth="3" />
                  <polygon points="100,38 95,28 105,28" fill="#ef4444" />
                  <text x="100" y="8" fontSize="10" fill="#dc2626" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    P_u = {axialLoadPu} kN
                  </text>

                  {/* Top Support */}
                  <rect x="70" y="38" width="60" height="6" fill="#475569" rx="1" />

                  {/* Buckled Deflection Curve */}
                  <path
                    d={`M 100 44 Q ${100 + (axialLoadPu > nominalPnKn ? 35 : 15)} 130 100 216`}
                    fill="none"
                    stroke={isSafe ? '#3b82f6' : '#f43f5e'}
                    strokeWidth="4"
                    strokeDasharray={isSafe ? 'none' : '4,2'}
                  />

                  {/* Straight Reference Centerline */}
                  <line x1="100" y1="44" x2="100" y2="216" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />

                  {/* Bottom Support */}
                  <polygon points="100,216 88,230 112,230" fill="#3b82f6" />
                  <line x1="80" y1="230" x2="120" y2="230" stroke="#1e293b" strokeWidth="2" />

                  {/* Mid-height deflection callout */}
                  <text x="155" y="130" fontSize="9" fill="#64748b" textAnchor="middle" fontFamily="monospace">
                    L_e = {(effectiveLengthLe / 1000).toFixed(2)}m
                  </text>
                </svg>
              </div>
            </div>

            {/* 3D Column Section & Buckling Mesh */}
            <div className="p-4 rounded-2xl bg-slate-950 text-white border border-slate-800 shadow-sm space-y-2 relative">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                  <Box className="w-4 h-4 text-blue-400" />
                  3D Spatial Column Section
                </span>
                <span className="text-[10px] font-mono text-slate-400">Interactive 3D</span>
              </div>

              {/* 3D Canvas Box */}
              <div className="w-full flex justify-center py-2 bg-slate-900/80 rounded-xl border border-slate-800 relative overflow-hidden">
                <svg viewBox="0 0 240 220" className="w-full max-h-[220px]">
                  <g transform={`translate(120, 110) rotate(${viewAngleX}) scale(0.95)`}>
                    {/* Isometric 3D Column Prism */}
                    {/* Top Face */}
                    <polygon
                      points="-30,-70 30,-80 50,-65 -10,-55"
                      fill="#3b82f6"
                      opacity="0.9"
                      stroke="#60a5fa"
                      strokeWidth="1.5"
                    />
                    {/* Front Face */}
                    <polygon
                      points="-30,-70 -10,-55 -10,65 -30,50"
                      fill="#1d4ed8"
                      opacity="0.85"
                      stroke="#3b82f6"
                      strokeWidth="1.5"
                    />
                    {/* Side Face */}
                    <polygon
                      points="-10,-55 50,-65 50,55 -10,65"
                      fill="#1e40af"
                      opacity="0.75"
                      stroke="#2563eb"
                      strokeWidth="1.5"
                    />

                    {/* 3D Axial Force Arrow Top */}
                    <line x1="10" y1="-120" x2="10" y2="-70" stroke="#f43f5e" strokeWidth="3" />
                    <polygon points="10,-65 4,-75 16,-75" fill="#f43f5e" />

                    {/* Section Dimension Lines */}
                    <text x="-40" y="0" fontSize="9" fill="#93c5fd" fontFamily="monospace">
                      {depth}mm
                    </text>
                    <text x="20" y="75" fontSize="9" fill="#93c5fd" fontFamily="monospace">
                      {width}mm
                    </text>
                  </g>
                </svg>

                {/* 3D Rotation Controls Overlay */}
                <div className="absolute bottom-2 right-2 flex gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
                  <button
                    onClick={() => setViewAngleX((prev) => (prev + 15) % 360)}
                    className="p-1 text-[10px] text-slate-300 hover:text-white font-mono"
                  >
                    Rotate 3D
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Calculation Summary Table */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800 pb-2">
              Detailed Structural Section Properties & Buckling Breakdown
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Cross Area A</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{areaA.toFixed(0)} mm²</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Inertia I_x</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{(momentOfInertiaI / 1e4).toFixed(1)} cm⁴</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Radius Gyration r</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{radiusGyrationR.toFixed(1)} mm</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Section Modulus Z</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{(sectionModulusZ / 1e3).toFixed(1)} cm³</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Nominal Yield P_y</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{axialCapacityPyKn.toFixed(0)} kN</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Combined Stress</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {((axialLoadPu * 1000) / areaA + (bendingMomentMu * 1e6) / sectionModulusZ).toFixed(1)} MPa
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
