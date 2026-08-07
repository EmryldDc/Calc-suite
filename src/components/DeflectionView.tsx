import React, { useState, useEffect } from 'react';
import { BeamConfig, AnalysisResult, MaterialProps } from '../types/engineering';
import { calculateDeflection } from '../utils/beamAnalysis';
import { SkeletonScreen } from './SkeletonScreen';
import { LoadInputs } from './LoadInputs';
import {
  TrendingDown,
  Gauge,
  CheckCircle2,
  AlertTriangle,
  Info,
  HelpCircle,
  Layers,
  Ruler,
  Maximize2,
  Minimize2,
  Calculator,
  RotateCw,
  Box,
} from 'lucide-react';

interface DeflectionViewProps {
  config: BeamConfig;
  onUpdateConfig: (newConfig: BeamConfig) => void;
  result: AnalysisResult;
  selectedX: number | null;
  onSelectPosition: (x: number) => void;
}

const MATERIAL_PRESETS = [
  { name: 'Structural Steel', E: 200, defaultI: 12000, desc: 'E = 200 GPa' },
  { name: 'Reinforced Concrete', E: 25, defaultI: 40000, desc: 'E = 25 GPa' },
  { name: 'Glulam Timber', E: 12, defaultI: 18000, desc: 'E = 12 GPa' },
  { name: 'Structural Aluminum', E: 70, defaultI: 10000, desc: 'E = 70 GPa' },
];

const DeflectionViewComponent: React.FC<DeflectionViewProps> = ({
  config,
  onUpdateConfig,
  result,
  selectedX,
  onSelectPosition,
}) => {
  // Material state
  const [material, setMaterial] = useState<MaterialProps>({
    youngsModulusE: 200, // GPa
    momentOfInertiaI: 12000, // cm^4
  });

  // Section shape quick calculator state
  const [showSectionCalc, setShowSectionCalc] = useState<boolean>(false);
  const [sectionType, setSectionType] = useState<'rect' | 'circle'>('rect');
  const [rectWidth, setRectWidth] = useState<number>(150); // mm
  const [rectHeight, setRectHeight] = useState<number>(300); // mm
  const [circleDiameter, setCircleDiameter] = useState<number>(200); // mm

  // Hover position state for interactive elastic curve inspection
  const [hoverX, setHoverX] = useState<number | null>(selectedX);
  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => setIsCalculating(false), 250);
    return () => clearTimeout(timer);
  }, [config, material]);

  if (isCalculating) {
    return (
      <SkeletonScreen
        title="Computing Elastic Curve & Curvature (M/EI)..."
        subtitle="Double-integrating moment function v''(x) = -M(x)/EI with boundary conditions..."
        variant="analysis"
      />
    );
  }

  const deflectionResult = calculateDeflection(config, material, 300);
  const {
    points,
    maxDeflectionMm,
    maxDeflectionLocation,
    maxSlopeRad,
    maxSlopeDeg,
    flexuralRigidityEI,
    allowableDeflectionL250,
    allowableDeflectionL360,
    isWithinL250,
    isWithinL360,
  } = deflectionResult;

  const L = Math.max(0.1, config.length);

  // Apply quick section calculation
  const handleApplySectionCalc = () => {
    let computedI = 12000;
    if (sectionType === 'rect') {
      // I = b * h^3 / 12 in mm^4 -> divide by 10,000 for cm^4
      const b = Math.max(1, rectWidth);
      const h = Math.max(1, rectHeight);
      computedI = (b * Math.pow(h, 3)) / (12 * 10000);
    } else {
      // I = pi * d^4 / 64 in mm^4 -> divide by 10,000 for cm^4
      const d = Math.max(1, circleDiameter);
      computedI = (Math.PI * Math.pow(d, 4)) / (64 * 10000);
    }
    setMaterial((prev) => ({
      ...prev,
      momentOfInertiaI: Number(computedI.toFixed(2)),
    }));
  };

  // Find hovered deflection point
  const activeInspectionX = hoverX !== null ? hoverX : maxDeflectionLocation;
  const activePt = points.reduce((prev, curr) =>
    Math.abs(curr.x - activeInspectionX) < Math.abs(prev.x - activeInspectionX) ? curr : prev
  , points[0]);

  // SVG dimensions for elastic curve chart
  const svgWidth = 800;
  const svgHeight = 240;
  const paddingX = 60;
  const paddingY = 40;
  const chartW = svgWidth - 2 * paddingX;
  const chartH = svgHeight - 2 * paddingY;
  const originY = paddingY + chartH / 3;

  // Find max absolute deflection for scaling curve in SVG
  const absMaxDefl = Math.max(0.1, Math.abs(maxDeflectionMm));
  const maxScaleMm = Math.max(absMaxDefl * 1.3, allowableDeflectionL250 * 1.1);

  // Map x (m) to SVG pixel
  const getSvgX = (x: number) => paddingX + (x / L) * chartW;
  // Map deflection (mm) to SVG pixel (positive downward deflection goes down in SVG)
  const getSvgY = (deflMm: number) => originY + (deflMm / maxScaleMm) * (chartH / 2);

  // Build SVG path string for elastic curve
  const pathD = points.reduce((acc, pt, i) => {
    const sx = getSvgX(pt.x);
    const sy = getSvgY(pt.deflectionMm);
    return `${acc} ${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)},${sy.toFixed(1)}`;
  }, '');

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              <TrendingDown className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Elastic Curve & Deflection Analysis
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Calculates exact flexural deflection y(x) and rotation slope θ(x) via double integration of bending moment
          </p>
        </div>

        {/* Quick status summary pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-900 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-bold flex items-center gap-2">
            <span>EI Rigidity:</span>
            <span>{flexuralRigidityEI.toLocaleString()} kN·m²</span>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold flex items-center gap-1.5 ${
              isWithinL250
                ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/80 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
          >
            {isWithinL250 ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>L/250 PASS ({allowableDeflectionL250.toFixed(1)}mm limit)</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <span>L/250 EXCEEDED ({allowableDeflectionL250.toFixed(1)}mm limit)</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Material & Section Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Material Elasticity & Section Inertia Settings
            </h2>
          </div>

          <button
            onClick={() => setShowSectionCalc(!showSectionCalc)}
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            <Box className="w-3.5 h-3.5" />
            <span>{showSectionCalc ? 'Hide Section Calculator' : 'Calculate I from Section Dimensions'}</span>
          </button>
        </div>

        {/* Preset Material Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Quick Material Presets:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MATERIAL_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() =>
                  setMaterial({ youngsModulusE: preset.E, momentOfInertiaI: preset.defaultI })
                }
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  material.youngsModulusE === preset.E
                    ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-400 dark:border-indigo-600 ring-2 ring-indigo-500/20'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                  {preset.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  {preset.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Numerical Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Young's Modulus (E)</span>
              <span className="text-[11px] text-slate-400 font-mono">GPa</span>
            </label>
            <input
              type="number"
              step="1"
              min="1"
              value={material.youngsModulusE}
              onChange={(e) =>
                setMaterial({ ...material, youngsModulusE: parseFloat(e.target.value) || 200 })
              }
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Moment of Inertia (I)</span>
              <span className="text-[11px] text-slate-400 font-mono">cm⁴</span>
            </label>
            <input
              type="number"
              step="100"
              min="1"
              value={material.momentOfInertiaI}
              onChange={(e) =>
                setMaterial({ ...material, momentOfInertiaI: parseFloat(e.target.value) || 10000 })
              }
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Computed Flexural Rigidity (EI)</span>
              <span className="text-[11px] text-slate-400 font-mono">kN·m²</span>
            </label>
            <div className="w-full px-3 py-2 bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/80 rounded-lg text-sm font-mono font-extrabold text-indigo-700 dark:text-indigo-300">
              {flexuralRigidityEI.toLocaleString()} kN·m²
            </div>
          </div>
        </div>

        {/* Section Dimension Calculator Dropdown */}
        {showSectionCalc && (
          <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 font-mono text-xs">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-indigo-500" />
              <span>Section Moment of Inertia (I) Geometry Calculator</span>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="sectType"
                  checked={sectionType === 'rect'}
                  onChange={() => setSectionType('rect')}
                  className="accent-indigo-600"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Rectangular Section (b × h)
                </span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="sectType"
                  checked={sectionType === 'circle'}
                  onChange={() => setSectionType('circle')}
                  className="accent-indigo-600"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Solid Circular Section (D)
                </span>
              </label>
            </div>

            {sectionType === 'rect' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Width b (mm):</span>
                  <input
                    type="number"
                    value={rectWidth}
                    onChange={(e) => setRectWidth(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-bold"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Height h (mm):</span>
                  <input
                    type="number"
                    value={rectHeight}
                    onChange={(e) => setRectHeight(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-bold"
                  />
                </div>
                <button
                  onClick={handleApplySectionCalc}
                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition"
                >
                  Set Calculated I
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Diameter D (mm):</span>
                  <input
                    type="number"
                    value={circleDiameter}
                    onChange={(e) => setCircleDiameter(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-bold"
                  />
                </div>
                <div></div>
                <button
                  onClick={handleApplySectionCalc}
                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition"
                >
                  Set Calculated I
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Peak Deflection & Limits Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Peak Deflection Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Peak Elastic Deflection (δ_max)
          </div>
          <div className="text-2xl font-mono font-extrabold text-indigo-600 dark:text-indigo-400 flex items-baseline gap-1">
            <span>{Math.abs(maxDeflectionMm).toFixed(2)}</span>
            <span className="text-xs font-normal text-slate-500">mm</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            Located at <strong className="text-slate-800 dark:text-slate-200">x = {maxDeflectionLocation.toFixed(2)}m</strong>
          </p>
        </div>

        {/* Peak Rotation / Slope Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Maximum Slope / Rotation (θ_max)
          </div>
          <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-slate-100 flex items-baseline gap-1">
            <span>{maxSlopeDeg.toFixed(3)}°</span>
            <span className="text-xs font-normal text-slate-500">deg</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            {maxSlopeRad.toFixed(5)} rad at end supports
          </p>
        </div>

        {/* L/250 Standard Limit Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>L/250 Limit</span>
            <span className="text-[10px] text-slate-400">({allowableDeflectionL250.toFixed(1)} mm)</span>
          </div>
          <div
            className={`text-lg font-bold font-mono flex items-center gap-1.5 ${
              isWithinL250 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isWithinL250 ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <span>PASS</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <span>EXCEEDED</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isWithinL250 ? 'Deflection within L/250 code limit' : 'Requires stiffer section or reduced load'}
          </p>
        </div>

        {/* L/360 Ceiling Limit Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>L/360 Limit</span>
            <span className="text-[10px] text-slate-400">({allowableDeflectionL360.toFixed(1)} mm)</span>
          </div>
          <div
            className={`text-lg font-bold font-mono flex items-center gap-1.5 ${
              isWithinL360 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isWithinL360 ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <span>PASS</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <span>EXCEEDED</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isWithinL360 ? 'Deflection within strict L/360 limit' : 'May cause ceiling finish cracking'}
          </p>
        </div>
      </div>

      {/* Interactive Elastic Curve Visualizer */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Interactive Beam Elastic Curve Diagram</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
                y(x) Deformed Axis
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hover along the beam to inspect exact deflection δ(x) and rotation angle θ(x) at any station
            </p>
          </div>

          {/* Active Inspection Inspector readout */}
          <div className="bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-xs flex items-center gap-3">
            <div>
              <span className="text-slate-400">x: </span>
              <strong className="text-slate-900 dark:text-slate-100">{activePt.x.toFixed(2)}m</strong>
            </div>
            <div>
              <span className="text-slate-400">δ(x): </span>
              <strong className="text-indigo-600 dark:text-indigo-400">{Math.abs(activePt.deflectionMm).toFixed(2)}mm</strong>
            </div>
            <div>
              <span className="text-slate-400">θ(x): </span>
              <strong className="text-slate-700 dark:text-slate-300">{activePt.slopeDeg.toFixed(3)}°</strong>
            </div>
          </div>
        </div>

        {/* SVG Container */}
        <div className="relative bg-slate-950 rounded-xl p-4 overflow-hidden shadow-inner border border-slate-800">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto select-none cursor-crosshair"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const ratio = Math.max(0, Math.min(1, (clickX - (paddingX * rect.width) / svgWidth) / ((chartW * rect.width) / svgWidth)));
              const posX = Number((ratio * L).toFixed(2));
              setHoverX(posX);
              onSelectPosition(posX);
            }}
            onMouseLeave={() => setHoverX(null)}
          >
            {/* Grid Lines */}
            <line x1={paddingX} y1={originY} x2={svgWidth - paddingX} y2={originY} stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />

            {/* Undeformed Axis Line */}
            <line x1={paddingX} y1={originY} x2={svgWidth - paddingX} y2={originY} stroke="#64748b" strokeWidth="2" opacity="0.6" />

            {/* Support Symbols */}
            {/* Left Support A */}
            <polygon
              points={`${paddingX},${originY} ${paddingX - 10},${originY + 16} ${paddingX + 10},${originY + 16}`}
              fill="#3b82f6"
              stroke="#1d4ed8"
              strokeWidth="1.5"
            />
            {/* Right Support B */}
            {config.supportType === 'simply-supported' ? (
              <g>
                <polygon
                  points={`${svgWidth - paddingX},${originY} ${svgWidth - paddingX - 10},${originY + 14} ${svgWidth - paddingX + 10},${originY + 14}`}
                  fill="#10b981"
                  stroke="#047857"
                  strokeWidth="1.5"
                />
                <circle cx={svgWidth - paddingX - 6} cy={originY + 18} r="3" fill="#047857" />
                <circle cx={svgWidth - paddingX + 6} cy={originY + 18} r="3" fill="#047857" />
              </g>
            ) : null}

            {/* Elastic Curve Path */}
            <path d={pathD} fill="none" stroke="#6366f1" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

            {/* Allowable Limit Ghost Lines */}
            {allowableDeflectionL250 > 0 && (
              <line
                x1={paddingX}
                y1={getSvgY(allowableDeflectionL250)}
                x2={svgWidth - paddingX}
                y2={getSvgY(allowableDeflectionL250)}
                stroke="#f43f5e"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.6"
              />
            )}

            {/* Peak Deflection Point Marker */}
            {(() => {
              const peakPt = points.reduce(
                (prev, curr) => (Math.abs(curr.deflectionMm) > Math.abs(prev.deflectionMm) ? curr : prev),
                points[0]
              );
              const px = getSvgX(peakPt.x);
              const py = getSvgY(peakPt.deflectionMm);

              return (
                <g>
                  {/* Vertical dimension line from original beam axis to peak curve */}
                  <line x1={px} y1={originY} x2={px} y2={py} stroke="#818cf8" strokeWidth="1.5" strokeDasharray="2 2" />
                  {/* Glowing dot */}
                  <circle cx={px} cy={py} r="6" fill="#818cf8" stroke="#ffffff" strokeWidth="2" />
                  {/* Label pill */}
                  <g transform={`translate(${Math.min(svgWidth - 140, Math.max(80, px - 60))}, ${py > originY ? py + 18 : py - 28})`}>
                    <rect x="0" y="0" width="130" height="22" rx="6" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1" />
                    <text x="65" y="15" fill="#e0e7ff" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                      δ_max = {Math.abs(peakPt.deflectionMm).toFixed(2)}mm
                    </text>
                  </g>
                </g>
              );
            })()}

            {/* Hover / Crosshair Line */}
            {activePt && (
              <g>
                <line x1={getSvgX(activePt.x)} y1={paddingY} x2={getSvgX(activePt.x)} y2={svgHeight - paddingY} stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
                <circle cx={getSvgX(activePt.x)} cy={getSvgY(activePt.deflectionMm)} r="5" fill="#38bdf8" />
              </g>
            )}

            {/* Span Axis Labels */}
            <text x={paddingX} y={svgHeight - 12} fill="#94a3b8" fontSize="10" fontFamily="monospace">
              x = 0.00m
            </text>
            <text x={svgWidth - paddingX} y={svgHeight - 12} fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="end">
              x = {L.toFixed(2)}m
            </text>
            <text x={svgWidth / 2} y={svgHeight - 12} fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">
              Span L = {L.toFixed(2)}m
            </text>
          </svg>
        </div>
      </div>

      {/* Loads Configurator Controls */}
      <LoadInputs config={config} onUpdateConfig={onUpdateConfig} />

      {/* Tabulated Station Deflections Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Ruler className="w-4 h-4 text-indigo-500" />
            <span>Station Deflection & Slope Data Table</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">Sampled every L/10</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="p-2.5">Station (x)</th>
                <th className="p-2.5">Deflection δ(x)</th>
                <th className="p-2.5">Slope θ(x) [deg]</th>
                <th className="p-2.5">Slope θ(x) [rad]</th>
                <th className="p-2.5 text-right">L/250 Ratio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {Array.from({ length: 11 }).map((_, idx) => {
                const xVal = (idx / 10) * L;
                const pt = points.reduce(
                  (prev, curr) => (Math.abs(curr.x - xVal) < Math.abs(prev.x - xVal) ? curr : prev),
                  points[0]
                );
                const ratio = Math.abs(pt.deflectionMm) / allowableDeflectionL250;

                return (
                  <tr
                    key={idx}
                    onClick={() => {
                      setHoverX(pt.x);
                      onSelectPosition(pt.x);
                    }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition"
                  >
                    <td className="p-2.5 font-bold text-slate-900 dark:text-slate-100">
                      {pt.x.toFixed(2)} m
                    </td>
                    <td className="p-2.5 font-bold text-indigo-600 dark:text-indigo-400">
                      {Math.abs(pt.deflectionMm).toFixed(2)} mm
                    </td>
                    <td className="p-2.5">{pt.slopeDeg.toFixed(3)}°</td>
                    <td className="p-2.5 text-slate-500">{pt.slopeRad.toFixed(5)} rad</td>
                    <td className="p-2.5 text-right font-bold">
                      <span
                        className={`px-2 py-0.5 rounded ${
                          ratio <= 1
                            ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {(ratio * 100).toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deflection Theory & Differential Equation Guide */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3 text-slate-800 dark:text-slate-200 text-xs">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-slate-100">
          <HelpCircle className="w-4 h-4 text-indigo-500" />
          <span>Deflection Theory & Double Integration Method</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono">
          <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5">
            <div className="font-bold text-indigo-600 dark:text-indigo-400">
              Governing Euler-Bernoulli Differential Equation:
            </div>
            <p className="text-slate-700 dark:text-slate-300">
              E · I · (d²y / dx²) = M(x)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">
              Integrate M(x)/EI once to obtain slope θ(x) = dy/dx, and integrate twice to obtain elastic curve deflection y(x).
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5">
            <div className="font-bold text-blue-600 dark:text-blue-400">
              Boundary Conditions for Integration Constants:
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-slate-700 dark:text-slate-300 text-[11px] font-sans">
              <li>
                <strong>Simply Supported:</strong> y(0) = 0 and y(L) = 0
              </li>
              <li>
                <strong>Cantilever (Fixed at A):</strong> θ(0) = 0 and y(0) = 0
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DeflectionView = React.memo(DeflectionViewComponent);
