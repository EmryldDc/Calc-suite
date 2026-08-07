import React, { useState, useEffect } from 'react';
import { Layers, ShieldCheck, AlertTriangle, Download, Printer, RotateCw, Box, Sliders, CheckCircle2, ArrowDown } from 'lucide-react';
import { exportToPDF, exportToCSV } from '../utils/exportUtils';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { SkeletonScreen } from './SkeletonScreen';

export const FoundationFootingView: React.FC = () => {
  // Column loads
  const [columnLoadP, setColumnLoadP] = useState<number>(850); // kN (Service Load)
  const [columnMomentMx, setColumnMomentMx] = useState<number>(65); // kN.m
  const [columnMomentMy, setColumnMomentMy] = useState<number>(30); // kN.m
  const [soilBearingQallow, setSoilBearingQallow] = useState<number>(180); // kPa (kN/m2)

  // Footing Geometry
  const [footingLengthBx, setFootingLengthBx] = useState<number>(2.4); // m
  const [footingWidthBy, setFootingWidthBy] = useState<number>(2.4); // m
  const [footingThicknessH, setFootingThicknessH] = useState<number>(550); // mm
  const [concreteCover, setConcreteCover] = useState<number>(50); // mm

  // Column Stub Geometry
  const [colCx, setColCx] = useState<number>(400); // mm
  const [colCy, setColCy] = useState<number>(400); // mm

  // Material Properties
  const [concreteFck, setConcreteFck] = useState<number>(30); // MPa
  const [steelFyk, setSteelFyk] = useState<number>(500); // MPa
  const [rebarBarDia, setRebarBarDia] = useState<number>(16); // mm
  const [rebarSpacing, setRebarSpacing] = useState<number>(150); // mm c/c

  // 3D View interactive state
  const [rotX, setRotX] = useState<number>(25);
  const [rotY, setRotY] = useState<number>(45);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => setIsCalculating(false), 250);
    return () => clearTimeout(timer);
  }, [columnLoadP, columnMomentMx, columnMomentMy, soilBearingQallow, footingLengthBx, footingWidthBy, footingThicknessH, concreteFck, steelFyk]);

  if (isCalculating) {
    return (
      <SkeletonScreen
        title="Computing Foundation Soil Bearing & Punching Shear..."
        subtitle="Analyzing q_max = P/A ± M/Z pressure distribution, critical d/2 perimeter, and flexural reinforcement..."
        variant="analysis"
      />
    );
  }

  // Calculations
  const thicknessM = footingThicknessH / 1000;
  const selfWeightSw = footingLengthBx * footingWidthBy * thicknessM * 25; // kN (25 kN/m3 concrete)
  const totalVerticalP = columnLoadP + selfWeightSw;

  const areaFooting = footingLengthBx * footingWidthBy;
  const sectionModulusWx = (footingWidthBy * Math.pow(footingLengthBx, 2)) / 6;
  const sectionModulusWy = (footingLengthBx * Math.pow(footingWidthBy, 2)) / 6;

  // Soil Pressures
  const qAvg = totalVerticalP / (areaFooting || 1);
  const qExentricityX = columnMomentMx / (sectionModulusWx || 1);
  const qExentricityY = columnMomentMy / (sectionModulusWy || 1);

  const qMax = qAvg + qExentricityX + qExentricityY;
  const qMin = Math.max(0, qAvg - qExentricityX - qExentricityY);

  const bearingRatio = qMax / (soilBearingQallow || 1);
  const isBearingSafe = qMax <= soilBearingQallow;

  // Ultimate Design Calculations (ULS factors 1.35 Gk + 1.5 Qk ~ avg 1.4)
  const qUltMax = qMax * 1.4;
  const effectiveDepthD = footingThicknessH - concreteCover - rebarBarDia / 2; // mm

  // Flexure in X-direction (cantilever overhang from column face)
  const overhangX = (footingLengthBx * 1000 - colCx) / 2 / 1000; // m
  const ultimateMomentMedX = (qUltMax * footingWidthBy * Math.pow(overhangX, 2)) / 2; // kN.m

  // Required Reinforcement As,req (EC2 formula)
  const kValue = (ultimateMomentMedX * 1e6) / (footingWidthBy * 1000 * Math.pow(effectiveDepthD, 2) * concreteFck);
  const leverArmZ = Math.min(0.95 * effectiveDepthD, effectiveDepthD * (0.5 + Math.sqrt(Math.max(0.01, 0.25 - kValue / 1.134))));
  const requiredAsPerM = (ultimateMomentMedX * 1e6) / (0.87 * steelFyk * leverArmZ || 1); // mm2/m

  // Provided Reinforcement As,prov per meter
  const singleBarArea = (Math.PI * Math.pow(rebarBarDia, 2)) / 4;
  const providedAsPerM = (singleBarArea * 1000) / (rebarSpacing || 150); // mm2/m
  const isFlexureSafe = providedAsPerM >= requiredAsPerM;

  // Punching Shear at d/2 perimeter
  const punchingPerimeterU1 = 2 * (colCx + colCy) + 2 * Math.PI * (effectiveDepthD / 2); // mm
  const punchingVed = (qUltMax * (areaFooting - (colCx / 1000) * (colCy / 1000))) * 1000; // N
  const punchingStressVed = punchingVed / (punchingPerimeterU1 * effectiveDepthD || 1); // MPa
  const punchingAllowableVrdc = 0.12 * Math.pow(1 + Math.sqrt(200 / effectiveDepthD), 1) * Math.pow(100 * (providedAsPerM / (1000 * effectiveDepthD)) * concreteFck, 1 / 3);
  const isPunchingSafe = punchingStressVed <= Math.max(0.35, punchingAllowableVrdc);

  // Auto-size helper
  const handleAutoFitFooting = () => {
    const requiredArea = (columnLoadP * 1.1) / soilBearingQallow;
    const side = Math.ceil(Math.sqrt(requiredArea) * 10) / 10;
    setFootingLengthBx(Math.max(1.2, side));
    setFootingWidthBy(Math.max(1.2, side));
  };

  // Export handlers
  const handleExportPDF = () => {
    const dummyConfig: BeamConfig = {
      length: footingLengthBx,
      supportType: 'simply-supported',
      pointLoads: [{ id: 'pl-1', magnitude: totalVerticalP, position: footingLengthBx / 2 }],
      udls: [],
    };
    const dummyResult: AnalysisResult = {
      reactions: { Ra: totalVerticalP / 2, Rb: totalVerticalP / 2, Ma: 0 },
      dataPoints: [
        { x: 0, shear: totalVerticalP / 2, moment: 0 },
        { x: footingLengthBx / 2, shear: 0, moment: ultimateMomentMedX },
        { x: footingLengthBx, shear: -totalVerticalP / 2, moment: 0 },
      ],
      maxPositiveShear: { value: totalVerticalP / 2, location: 0 },
      maxNegativeShear: { value: -totalVerticalP / 2, location: footingLengthBx },
      maxShearAbs: { value: totalVerticalP / 2, location: 0 },
      maxShear: { value: totalVerticalP / 2, location: 0 },
      maxBendingMoment: { value: ultimateMomentMedX, location: footingLengthBx / 2 },
      minBendingMoment: { value: 0, location: 0 },
      maxMomentAbs: { value: ultimateMomentMedX, location: footingLengthBx / 2 },
      maxMoment: { value: ultimateMomentMedX, location: footingLengthBx / 2 },
      zeroShearPoints: [footingLengthBx / 2],
      stations: [],
      isEquilibriumValid: true,
      totalVerticalLoad: totalVerticalP,
    };
    exportToPDF(dummyConfig, dummyResult);
  };

  const handleExportCSV = () => {
    const dummyConfig: BeamConfig = {
      length: footingLengthBx,
      supportType: 'simply-supported',
      pointLoads: [{ id: 'pl-1', magnitude: totalVerticalP, position: footingLengthBx / 2 }],
      udls: [],
    };
    const dummyResult: AnalysisResult = {
      reactions: { Ra: totalVerticalP / 2, Rb: totalVerticalP / 2, Ma: 0 },
      dataPoints: [
        { x: 0, shear: totalVerticalP / 2, moment: 0 },
        { x: footingLengthBx / 2, shear: 0, moment: ultimateMomentMedX },
        { x: footingLengthBx, shear: -totalVerticalP / 2, moment: 0 },
      ],
      maxPositiveShear: { value: totalVerticalP / 2, location: 0 },
      maxNegativeShear: { value: -totalVerticalP / 2, location: footingLengthBx },
      maxShearAbs: { value: totalVerticalP / 2, location: 0 },
      maxShear: { value: totalVerticalP / 2, location: 0 },
      maxBendingMoment: { value: ultimateMomentMedX, location: footingLengthBx / 2 },
      minBendingMoment: { value: 0, location: 0 },
      maxMomentAbs: { value: ultimateMomentMedX, location: footingLengthBx / 2 },
      maxMoment: { value: ultimateMomentMedX, location: footingLengthBx / 2 },
      zeroShearPoints: [footingLengthBx / 2],
      stations: [],
      isEquilibriumValid: true,
      totalVerticalLoad: totalVerticalP,
    };
    exportToCSV(dummyConfig, dummyResult);
  };

  // Mouse handlers for 3D rotation
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setRotY((prev) => (prev + dx * 0.5) % 360);
    setRotX((prev) => Math.max(-80, Math.min(80, prev - dy * 0.5)));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => setIsDragging(false);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-stone-900 text-white p-6 rounded-3xl shadow-xl border border-amber-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-inner">
            <Layers className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-extrabold uppercase text-amber-400 tracking-wider bg-amber-900/50 px-2.5 py-0.5 rounded-full border border-amber-700/50">
                Foundation Engineering
              </span>
              <span className="text-xs font-mono text-slate-400">Isolated Pad Footing</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1">
              Foundation Footing & Soil Bearing Analyzer
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
              Calculates total vertical load, trapezoidal soil pressure distribution, flexural reinforcement mesh $A_s$, punching shear, and renders 3D interactive footing geometry.
            </p>
          </div>
        </div>

        {/* Action Buttons & Safety Badge */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg transition"
          >
            <Download className="w-4 h-4" />
            <span>Export Report (PDF)</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition"
            title="Export CSV Data"
          >
            <Printer className="w-4 h-4" />
          </button>

          <div
            className={`p-3 rounded-2xl border text-right flex items-center gap-3 ${
              isBearingSafe && isFlexureSafe && isPunchingSafe
                ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
            }`}
          >
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wide opacity-80">
                Soil Bearing Utilization
              </div>
              <div className="text-xl font-black font-mono">
                {(bearingRatio * 100).toFixed(1)}%
              </div>
              <div className="text-[10px] font-bold">
                {isBearingSafe ? '✓ PASS (< q_allow)' : '❌ OVERBEARING FAIL'}
              </div>
            </div>
            {isBearingSafe ? (
              <ShieldCheck className="w-7 h-7 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-7 h-7 text-rose-400" />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-5 space-y-5">
          {/* Column Loads & Soil Capacity */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-500" />
                <span>1. Service Loads & Soil Bearing</span>
              </h3>
              <button
                onClick={handleAutoFitFooting}
                className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 hover:underline bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20"
              >
                ⚡ Auto-Size Footing
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Axial Load P (kN)
                </label>
                <input
                  type="number"
                  step="50"
                  value={columnLoadP}
                  onChange={(e) => setColumnLoadP(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-amber-600 dark:text-amber-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Allowable Soil q_allow (kPa)
                </label>
                <input
                  type="number"
                  step="10"
                  value={soilBearingQallow}
                  onChange={(e) => setSoilBearingQallow(parseFloat(e.target.value) || 10)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Moment Mx (kN·m)
                </label>
                <input
                  type="number"
                  step="5"
                  value={columnMomentMx}
                  onChange={(e) => setColumnMomentMx(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Moment My (kN·m)
                </label>
                <input
                  type="number"
                  step="5"
                  value={columnMomentMy}
                  onChange={(e) => setColumnMomentMy(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
            </div>
          </div>

          {/* Geometry Controls */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-2">
              2. Footing & Column Pedestal Geometry
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Footing Length Bx (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={footingLengthBx}
                  onChange={(e) => setFootingLengthBx(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Footing Width By (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={footingWidthBy}
                  onChange={(e) => setFootingWidthBy(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Thickness h (mm)
                </label>
                <input
                  type="number"
                  step="50"
                  value={footingThicknessH}
                  onChange={(e) => setFootingThicknessH(parseFloat(e.target.value) || 200)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Column Stub cx × cy (mm)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="50"
                    value={colCx}
                    onChange={(e) => setColCx(parseFloat(e.target.value) || 200)}
                    className="w-1/2 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-center"
                  />
                  <input
                    type="number"
                    step="50"
                    value={colCy}
                    onChange={(e) => setColCy(parseFloat(e.target.value) || 200)}
                    className="w-1/2 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-center"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Concrete & Rebar Mesh Controls */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-2">
              3. Reinforcement Mesh & Materials
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Bar Diameter (mm)
                </label>
                <select
                  value={rebarBarDia}
                  onChange={(e) => setRebarBarDia(parseInt(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value={12}>H12 (113 mm²)</option>
                  <option value={16}>H16 (201 mm²)</option>
                  <option value={20}>H20 (314 mm²)</option>
                  <option value={25}>H25 (491 mm²)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Mesh Spacing (mm c/c)
                </label>
                <input
                  type="number"
                  step="25"
                  value={rebarSpacing}
                  onChange={(e) => setRebarSpacing(parseFloat(e.target.value) || 100)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Concrete f_ck (MPa)
                </label>
                <input
                  type="number"
                  step="5"
                  value={concreteFck}
                  onChange={(e) => setConcreteFck(parseFloat(e.target.value) || 20)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Steel f_yk (MPa)
                </label>
                <input
                  type="number"
                  step="50"
                  value={steelFyk}
                  onChange={(e) => setSteelFyk(parseFloat(e.target.value) || 400)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Output & Interactive Diagrams */}
        <div className="lg:col-span-7 space-y-6">
          {/* Output Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Total Vert Load P_tot</span>
              <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
                {totalVerticalP.toFixed(1)} kN
              </div>
              <span className="text-[10px] text-slate-500">Incl SW = {selfWeightSw.toFixed(1)} kN</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Max Soil Pressure q_max</span>
              <div
                className={`text-xl font-black mt-1 font-mono ${
                  isBearingSafe ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {qMax.toFixed(1)} kPa
              </div>
              <span className="text-[10px] text-slate-500">q_min = {qMin.toFixed(1)} kPa</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Req Rebar A_s,req</span>
              <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
                {requiredAsPerM.toFixed(0)} mm²/m
              </div>
              <span className="text-[10px] text-slate-500">Provided: {providedAsPerM.toFixed(0)} mm²/m</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Punching Shear</span>
              <div
                className={`text-xl font-black mt-1 font-mono ${
                  isPunchingSafe ? 'text-teal-600 dark:text-teal-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {punchingStressVed.toFixed(2)} MPa
              </div>
              <span className="text-[10px] text-slate-500">
                {isPunchingSafe ? '✓ Safe' : '❌ Add Thickness'}
              </span>
            </div>
          </div>

          {/* Interactive 3D Footing View */}
          <div className="p-5 rounded-3xl bg-slate-950 text-white border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Box className="w-5 h-5 text-amber-400" />
                <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                  Interactive 3D Foundation Footing Engine
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-mono text-slate-400">Drag to Rotate View</span>
                <button
                  onClick={() => {
                    setRotX(25);
                    setRotY(45);
                  }}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                  title="Reset Camera"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              className="w-full h-[320px] bg-slate-900/90 rounded-2xl border border-slate-800/80 relative overflow-hidden cursor-grab active:cursor-grabbing flex items-center justify-center select-none"
            >
              <svg viewBox="0 0 500 320" className="w-full h-full">
                <g transform={`translate(250, 160) rotate(${rotX}) rotate(${rotY}) scale(1.2)`}>
                  {/* Soil Boundary Mesh Box */}
                  <polygon
                    points="-120,60 0,110 120,60 0,10"
                    fill="#1e293b"
                    opacity="0.6"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />

                  {/* Footing Pad Box */}
                  <g transform="translate(0, -20)">
                    {/* Bottom Face */}
                    <polygon
                      points="-80,35 0,70 80,35 0,0"
                      fill="#78350f"
                      opacity="0.3"
                      stroke="#d97706"
                      strokeWidth="1"
                    />

                    {/* Side Faces */}
                    <polygon points="-80,35 0,70 0,45 -80,10" fill="#0284c7" opacity="0.6" stroke="#0369a1" />
                    <polygon points="0,70 80,35 80,10 0,45" fill="#0369a1" opacity="0.8" stroke="#075985" />

                    {/* Top Concrete Face */}
                    <polygon
                      points="-80,10 0,45 80,10 0,-25"
                      fill="#38bdf8"
                      opacity="0.85"
                      stroke="#0284c7"
                      strokeWidth="1.5"
                    />

                    {/* Rebar Mesh Grid on Top of Footing Cover */}
                    <g transform="translate(0, 5)" opacity="0.8">
                      <line x1="-60" y1="10" x2="60" y2="-20" stroke="#f59e0b" strokeWidth="1.5" />
                      <line x1="-50" y1="15" x2="70" y2="-15" stroke="#f59e0b" strokeWidth="1.5" />
                      <line x1="-40" y1="20" x2="80" y2="-10" stroke="#f59e0b" strokeWidth="1.5" />

                      <line x1="-60" y1="-10" x2="60" y2="20" stroke="#f59e0b" strokeWidth="1.5" />
                      <line x1="-70" y1="-5" x2="50" y2="25" stroke="#f59e0b" strokeWidth="1.5" />
                    </g>

                    {/* Column Stub / Pedestal */}
                    <g transform="translate(0, -35)">
                      <polygon points="-20,8 0,18 20,8 0,-2" fill="#0284c7" opacity="0.9" />
                      <polygon points="-20,8 0,18 0,-40 -20,-50" fill="#38bdf8" stroke="#0284c7" />
                      <polygon points="0,18 20,8 20,-50 0,-40" fill="#0284c7" stroke="#0369a1" />
                      <polygon points="-20,-50 0,-40 20,-50 0,-60" fill="#7dd3fc" stroke="#38bdf8" />

                      {/* Load Arrow down */}
                      <line x1="0" y1="-90" x2="0" y2="-60" stroke="#ef4444" strokeWidth="3" />
                      <polygon points="0,-55 -6,-65 6,-65" fill="#ef4444" />
                      <text x="10" y="-75" fill="#ef4444" fontSize="10" fontWeight="bold" fontFamily="monospace">
                        P = {columnLoadP} kN
                      </text>
                    </g>
                  </g>
                </g>
              </svg>

              <div className="absolute bottom-3 left-3 bg-slate-950/80 px-3 py-1.5 rounded-xl border border-slate-800 text-[10px] font-mono text-slate-300">
                Bx = {footingLengthBx}m | By = {footingWidthBy}m | h = {footingThicknessH}mm
              </div>
            </div>
          </div>

          {/* 2D Plan View & Rebar Callout */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                2D Footing Plan View & Rebar Mesh Layout
              </span>
              <span className="text-[10px] font-mono text-amber-600 font-bold">
                H{rebarBarDia} @ {rebarSpacing}mm c/c Bottom Both Ways
              </span>
            </div>

            <div className="w-full flex justify-center py-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800">
              <svg viewBox="0 0 360 220" className="w-full max-h-[220px]">
                {/* Footing Outline */}
                <rect x="50" y="20" width="260" height="180" fill="#f8fafc" stroke="#334155" strokeWidth="2" rx="4" />

                {/* Rebar Mesh Grid lines */}
                {Array.from({ length: 9 }).map((_, i) => (
                  <line
                    key={`rx-${i}`}
                    x1={60 + i * 30}
                    y1="30"
                    x2={60 + i * 30}
                    y2="190"
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                    strokeDasharray="3,2"
                  />
                ))}
                {Array.from({ length: 6 }).map((_, i) => (
                  <line
                    key={`ry-${i}`}
                    x1="60"
                    y1={35 + i * 28}
                    x2="300"
                    y2={35 + i * 28}
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                    strokeDasharray="3,2"
                  />
                ))}

                {/* Column Center Pedestal */}
                <rect x="155" y="85" width="50" height="50" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
                <line x1="155" y1="85" x2="205" y2="135" stroke="#0284c7" strokeWidth="1" />
                <line x1="205" y1="85" x2="155" y2="135" stroke="#0284c7" strokeWidth="1" />

                {/* Punching Shear Perimeter u1 (d/2 from column face) */}
                <rect
                  x="135"
                  y="65"
                  width="90"
                  height="90"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1.5"
                  strokeDasharray="4,4"
                  rx="15"
                />
                <text x="180" y="58" fill="#ef4444" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  u_1 Punching Perimeter
                </text>

                {/* Dimension Arrows */}
                <text x="180" y="14" fill="#64748b" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  Bx = {footingLengthBx} m
                </text>
                <text x="320" y="115" fill="#64748b" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace" transform="rotate(90, 320, 115)">
                  By = {footingWidthBy} m
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
