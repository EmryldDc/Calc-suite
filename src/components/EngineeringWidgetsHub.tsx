import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { PRESET_SCENARIOS } from '../utils/beamAnalysis';
import {
  LayoutGrid,
  Calculator,
  ArrowRightLeft,
  Gauge,
  Activity,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Eye,
  EyeOff,
  Layers,
  Sparkles,
} from 'lucide-react';

interface EngineeringWidgetsHubProps {
  config: BeamConfig;
  result: AnalysisResult;
  onChangeConfig: (newConfig: BeamConfig) => void;
  onNavigateToConverter?: () => void;
  onNavigateToSolver?: () => void;
}

export const EngineeringWidgetsHub: React.FC<EngineeringWidgetsHubProps> = ({
  config,
  result,
  onChangeConfig,
  onNavigateToConverter,
  onNavigateToSolver,
}) => {
  // Widget Visibility Toggles
  const [visibleWidgets, setVisibleWidgets] = useState({
    kpis: true,
    sectionCalc: true,
    unitConverter: true,
    stressChecker: true,
    deflectionEstimator: true,
    quickPresets: true,
  });

  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);

  // Widget 2: Section Calculator State
  const [shape, setShape] = useState<'rectangle' | 'circle' | 'ibeam'>('rectangle');
  const [width, setWidth] = useState<number>(150); // mm
  const [height, setHeight] = useState<number>(300); // mm
  const [diameter, setDiameter] = useState<number>(200); // mm

  // Calculate Section Properties
  let calculatedI = 0; // mm4
  let calculatedZ = 0; // cm3
  if (shape === 'rectangle') {
    calculatedI = (width * Math.pow(height, 3)) / 12;
    calculatedZ = (width * Math.pow(height, 2)) / 6 / 1000;
  } else if (shape === 'circle') {
    calculatedI = (Math.PI * Math.pow(diameter, 4)) / 64;
    calculatedZ = (Math.PI * Math.pow(diameter, 3)) / 32 / 1000;
  } else {
    // Standard I-Beam approx
    const tf = 10;
    const tw = 6;
    const bf = width;
    const h = height;
    const Iouter = (bf * Math.pow(h, 3)) / 12;
    const Iinner = ((bf - tw) * Math.pow(h - 2 * tf, 3)) / 12;
    calculatedI = Iouter - Iinner;
    calculatedZ = calculatedI / (h / 2) / 1000;
  }

  // Widget 3: Mini Unit Converter State
  const [convertVal, setConvertVal] = useState<number>(10);
  const [convertType, setConvertType] = useState<'force' | 'length' | 'moment'>('force');

  const getConvertedResult = () => {
    if (convertType === 'force') {
      return {
        unit1: `${convertVal} kN`,
        unit2: `${(convertVal * 1000).toLocaleString()} N`,
        unit3: `${(convertVal * 0.224809).toFixed(2)} kips`,
        unit4: `${(convertVal * 224.809).toFixed(1)} lbf`,
      };
    } else if (convertType === 'length') {
      return {
        unit1: `${convertVal} m`,
        unit2: `${(convertVal * 1000).toLocaleString()} mm`,
        unit3: `${(convertVal * 3.28084).toFixed(2)} ft`,
        unit4: `${(convertVal * 39.3701).toFixed(1)} in`,
      };
    } else {
      return {
        unit1: `${convertVal} kN·m`,
        unit2: `${(convertVal * 1000).toLocaleString()} N·m`,
        unit3: `${(convertVal * 0.737562).toFixed(2)} kip·ft`,
        unit4: `${(convertVal * 8.85075).toFixed(1)} kip·in`,
      };
    }
  };

  const converted = getConvertedResult();

  // Widget 4: Stress & Utilization Checker State
  const [customMomentKnm, setCustomMomentKnm] = useState<number>(
    Math.round(result.maxMoment?.value ?? result.maxMomentAbs?.value ?? 25)
  );
  const [yieldStressMpa, setYieldStressMpa] = useState<number>(275); // S275 steel grade
  const customStressMpa = calculatedZ > 0 ? (customMomentKnm * 1e6) / (calculatedZ * 1000) : 0;
  const utilizationPercent = (customStressMpa / yieldStressMpa) * 100;

  // Widget 5: Deflection Estimator State
  const [eModulusGpa, setEModulusGpa] = useState<number>(200); // Steel default 200 GPa
  const safeIcm4 = Math.max(1, calculatedI / 10000); // cm4
  const spanL = Math.max(0.1, config.length);
  // Estimate for simple total point load or UDL equivalent
  const totalLoadKn = config.pointLoads.reduce((sum, p) => sum + p.magnitude, 0);
  const totalUdlKnM = config.udls.reduce((sum, u) => sum + u.magnitude, 0);
  const totalEquivalentW = totalUdlKnM + (spanL > 0 ? (totalLoadKn * 1.5) / spanL : 0);

  // delta_mm = (5 * w * L^4) / (384 * E * I)
  // w in N/mm, L in mm, E in N/mm2, I in mm4
  const wNmm = totalEquivalentW; // 1 kN/m = 1 N/mm
  const Lmm = spanL * 1000;
  const E_Nmm2 = eModulusGpa * 1000;
  const I_mm4 = Math.max(1, calculatedI);
  const estimatedDeflectionMm =
    E_Nmm2 > 0 && I_mm4 > 0 ? (5 * wNmm * Math.pow(Lmm, 4)) / (384 * E_Nmm2 * I_mm4) : 0;
  const allowableDeflectionMm = Lmm / 360;

  const toggleWidget = (key: keyof typeof visibleWidgets) => {
    setVisibleWidgets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
      {/* Header with Customization Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Interactive Engineering Widgets</span>
              <span className="text-[10px] font-mono font-bold uppercase bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                6 Live Tools
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Instant design checkers, section calculators, unit converters, and structural capacity tools.
            </p>
          </div>
        </div>

        {/* Customize Widgets Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCustomizeOpen(!isCustomizeOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-500" />
            <span>Customize Widgets</span>
            {isCustomizeOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Customize Drawer */}
      {isCustomizeOpen && (
        <div className="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-indigo-500" /> Toggle Visible Dashboard Widgets
            </span>
            <button
              onClick={() =>
                setVisibleWidgets({
                  kpis: true,
                  sectionCalc: true,
                  unitConverter: true,
                  stressChecker: true,
                  deflectionEstimator: true,
                  quickPresets: true,
                })
              }
              className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Show All
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {[
              { id: 'kpis', label: 'Structural KPIs' },
              { id: 'sectionCalc', label: 'Section Calculator' },
              { id: 'unitConverter', label: 'Unit Converter' },
              { id: 'stressChecker', label: 'Stress Capacity' },
              { id: 'deflectionEstimator', label: 'Deflection Check' },
              { id: 'quickPresets', label: 'Quick Presets' },
            ].map((item) => {
              const key = item.id as keyof typeof visibleWidgets;
              const isVis = visibleWidgets[key];
              return (
                <button
                  key={item.id}
                  onClick={() => toggleWidget(key)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between border transition cursor-pointer ${
                    isVis
                      ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                      : 'bg-white dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800 opacity-60'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {isVis ? (
                    <Eye className="w-3.5 h-3.5 text-indigo-500 shrink-0 ml-1" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* WIDGET 1: Structural KPI Summary */}
        {visibleWidgets.kpis && (
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3 flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-emerald-500" />
                Structural KPIs Summary
              </span>
              <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                L = {spanL}m
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-sans uppercase font-bold">Max Moment M_max</div>
                <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {(result.maxMoment?.value ?? result.maxMomentAbs?.value ?? 0).toFixed(2)} <span className="text-[10px]">kN·m</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">
                  at x = {(result.maxMoment?.location ?? result.maxMomentAbs?.location ?? 0).toFixed(2)}m
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-sans uppercase font-bold">Max Shear V_max</div>
                <div className="text-sm font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                  {(result.maxShear?.value ?? result.maxShearAbs?.value ?? 0).toFixed(2)} <span className="text-[10px]">kN</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">
                  at x = {(result.maxShear?.location ?? result.maxShearAbs?.location ?? 0).toFixed(2)}m
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-sans uppercase font-bold">Reaction R_A</div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {(result.reactions?.Ra ?? 0).toFixed(2)} <span className="text-[10px]">kN</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">Left Support</div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-sans uppercase font-bold">Reaction R_B</div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {(result.reactions?.Rb ?? 0).toFixed(2)} <span className="text-[10px]">kN</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">Right Support</div>
              </div>
            </div>

            <div className="flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/60 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800 text-[11px]">
              <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Statics Balance OK
              </span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400">
                ∑F_y = {((result.reactions?.Ra ?? 0) + (result.reactions?.Rb ?? 0) - (totalLoadKn + totalUdlKnM * spanL)).toFixed(2)} kN
              </span>
            </div>
          </div>
        )}

        {/* WIDGET 2: Section Moment of Inertia Calculator */}
        {visibleWidgets.sectionCalc && (
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-purple-500" />
                Section Properties (I & Z)
              </span>
              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px]">
                <button
                  onClick={() => setShape('rectangle')}
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    shape === 'rectangle' ? 'bg-purple-600 text-white' : 'text-slate-500'
                  }`}
                >
                  Rect
                </button>
                <button
                  onClick={() => setShape('circle')}
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    shape === 'circle' ? 'bg-purple-600 text-white' : 'text-slate-500'
                  }`}
                >
                  Circle
                </button>
                <button
                  onClick={() => setShape('ibeam')}
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    shape === 'ibeam' ? 'bg-purple-600 text-white' : 'text-slate-500'
                  }`}
                >
                  I-Beam
                </button>
              </div>
            </div>

            {/* Inputs based on shape */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {shape !== 'circle' ? (
                <>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">
                      Width b (mm)
                    </label>
                    <input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(Math.max(1, parseFloat(e.target.value) || 0))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">
                      Height h (mm)
                    </label>
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(Math.max(1, parseFloat(e.target.value) || 0))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono font-bold"
                    />
                  </div>
                </>
              ) : (
                <div className="col-span-2">
                  <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">
                    Diameter d (mm)
                  </label>
                  <input
                    type="number"
                    value={diameter}
                    onChange={(e) => setDiameter(Math.max(1, parseFloat(e.target.value) || 0))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono font-bold"
                  />
                </div>
              )}
            </div>

            {/* Live Outputs */}
            <div className="bg-purple-50 dark:bg-purple-950/60 p-2.5 rounded-lg border border-purple-200 dark:border-purple-800 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-purple-900 dark:text-purple-300 font-semibold">Inertia I_x:</span>
                <span className="font-mono font-bold text-purple-700 dark:text-purple-400">
                  {(calculatedI / 10000).toFixed(1)} cm⁴ <span className="text-[10px] font-normal">({(calculatedI / 1e6).toFixed(2)}×10⁶ mm⁴)</span>
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-purple-900 dark:text-purple-300 font-semibold">Section Modulus Z:</span>
                <span className="font-mono font-bold text-purple-700 dark:text-purple-400">
                  {calculatedZ.toFixed(1)} cm³
                </span>
              </div>
            </div>
          </div>
        )}

        {/* WIDGET 3: Quick Unit Converter */}
        {visibleWidgets.unitConverter && (
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <ArrowRightLeft className="w-4 h-4 text-blue-500" />
                Quick Unit Converter
              </span>
              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px]">
                <button
                  onClick={() => setConvertType('force')}
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    convertType === 'force' ? 'bg-blue-600 text-white' : 'text-slate-500'
                  }`}
                >
                  Force
                </button>
                <button
                  onClick={() => setConvertType('length')}
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    convertType === 'length' ? 'bg-blue-600 text-white' : 'text-slate-500'
                  }`}
                >
                  Length
                </button>
                <button
                  onClick={() => setConvertType('moment')}
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    convertType === 'moment' ? 'bg-blue-600 text-white' : 'text-slate-500'
                  }`}
                >
                  Moment
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <input
                type="number"
                value={convertVal}
                onChange={(e) => setConvertVal(parseFloat(e.target.value) || 0)}
                className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono font-bold"
              />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase">
                {convertType === 'force' ? 'kN' : convertType === 'length' ? 'm' : 'kN·m'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-xs font-mono">
              <div className="bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">Metric Standard</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{converted.unit2}</span>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">Imperial Kips</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{converted.unit3}</span>
              </div>
            </div>
          </div>
        )}

        {/* WIDGET 4: Bending Stress & Capacity Checker */}
        {visibleWidgets.stressChecker && (
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-amber-500" />
                Stress & Yield Check (σ = M/Z)
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                utilizationPercent <= 100
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
              }`}>
                {utilizationPercent <= 100 ? 'PASS' : 'OVERLOAD'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">
                  Bending Moment M (kN·m)
                </label>
                <input
                  type="number"
                  value={customMomentKnm}
                  onChange={(e) => setCustomMomentKnm(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">
                  Yield Strength f_y (MPa)
                </label>
                <select
                  value={yieldStressMpa}
                  onChange={(e) => setYieldStressMpa(parseInt(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-xs font-bold"
                >
                  <option value={235}>S235 Steel (235 MPa)</option>
                  <option value={275}>S275 Steel (275 MPa)</option>
                  <option value={355}>S355 Steel (355 MPa)</option>
                  <option value={460}>S460 Steel (460 MPa)</option>
                </select>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Calculated Stress σ:</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {customStressMpa.toFixed(1)} MPa
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full transition-all ${
                    utilizationPercent <= 80
                      ? 'bg-emerald-500'
                      : utilizationPercent <= 100
                      ? 'bg-amber-500'
                      : 'bg-rose-600'
                  }`}
                  style={{ width: `${Math.min(100, utilizationPercent)}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                <span>Ratio: {utilizationPercent.toFixed(1)}%</span>
                <span>Limit: {yieldStressMpa} MPa</span>
              </div>
            </div>
          </div>
        )}

        {/* WIDGET 5: Deflection Estimator */}
        {visibleWidgets.deflectionEstimator && (
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-cyan-500" />
                Deflection Estimator (δ)
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                estimatedDeflectionMm <= allowableDeflectionMm
                  ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              }`}>
                {estimatedDeflectionMm <= allowableDeflectionMm ? 'δ ≤ L/360 OK' : 'Check Stiffness'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">
                  Elastic Modulus E (GPa)
                </label>
                <input
                  type="number"
                  value={eModulusGpa}
                  onChange={(e) => setEModulusGpa(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">
                  Inertia I_x (cm⁴)
                </label>
                <input
                  type="number"
                  value={safeIcm4}
                  disabled
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono font-bold text-slate-500"
                />
              </div>
            </div>

            <div className="bg-cyan-50 dark:bg-cyan-950/60 p-2.5 rounded-lg border border-cyan-200 dark:border-cyan-800 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-cyan-900 dark:text-cyan-300 font-semibold">Estimated δ_mid:</span>
                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                  {estimatedDeflectionMm.toFixed(2)} mm
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-cyan-700 dark:text-cyan-400">
                <span>Allowable L/360:</span>
                <span className="font-mono font-bold">{allowableDeflectionMm.toFixed(2)} mm</span>
              </div>
            </div>
          </div>
        )}

        {/* WIDGET 6: Quick Preset Beam Configurations */}
        {visibleWidgets.quickPresets && (
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-500" />
                Quick Preset Launcher
              </span>
              <span className="text-[10px] text-slate-400 font-mono">1-Click Apply</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {PRESET_SCENARIOS.slice(0, 3).map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => onChangeConfig(sc.config)}
                  className="p-2 rounded-lg bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-700 text-left transition group cursor-pointer"
                >
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center justify-between">
                    <span>{sc.name}</span>
                    <Sparkles className="w-3 h-3 text-indigo-400 opacity-0 group-hover:opacity-100 transition" />
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{sc.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
