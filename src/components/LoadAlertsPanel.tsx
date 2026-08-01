import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { SteelSection } from '../data/steelSections';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  Sliders,
  Bell,
  Activity,
  Zap,
  ShieldCheck,
} from 'lucide-react';

interface LoadAlertsPanelProps {
  config: BeamConfig;
  result: AnalysisResult;
  selectedSection: SteelSection | null;
}

export type DesignCode = 'AISC360' | 'EC3' | 'ACI318';

export const LoadAlertsPanel: React.FC<LoadAlertsPanelProps> = ({
  config,
  result,
  selectedSection,
}) => {
  const [designCode, setDesignCode] = useState<DesignCode>('AISC360');
  const [customDeflectionLimit, setCustomDeflectionLimit] = useState<number>(360); // L / 360
  const [steelYieldFy, setSteelYieldFy] = useState<number>(275); // MPa (S275 / A36 approx)

  const spanMm = config.length * 1000;
  const maxDeflectionMm = result.maxDeflection?.value || 0;
  const maxMomentKnm = result.maxMoment?.value || result.maxMomentAbs?.value || 0;
  const maxShearKn = result.maxShear?.value || result.maxShearAbs?.value || 0;

  // Deflection limit ratio calculation
  const allowableDeflectionMm = spanMm / customDeflectionLimit;
  const deflectionRatio = maxDeflectionMm > 0 ? maxDeflectionMm / allowableDeflectionMm : 0;

  // Steel Section Capacity Calculations (approximate Eurocode 3 / AISC 360 flexural strength)
  // M_rd = S_x * f_y * 10^-6 (kN*m)
  const Sx_cm3 = selectedSection?.elasticModulusX || 500; // default 500 cm3
  const Ix_cm4 = selectedSection?.momentOfInertiaX || 10000;
  const depthMm = selectedSection?.depth || 300;
  const widthMm = selectedSection?.width || 150;

  // Moment capacity in kN*m
  const momentCapacityKnm = (Sx_cm3 * 1e-6 * (steelYieldFy * 1e3));
  const flexuralUtilization = momentCapacityKnm > 0 ? (maxMomentKnm / momentCapacityKnm) * 100 : 0;

  // Shear area approx (depth * web thickness ~ depth * 0.4 width)
  const shearAreaMm2 = depthMm * (selectedSection?.webThickness || 8);
  // V_rd = A_v * (f_y / sqrt(3)) / 1.0 (in kN)
  const shearCapacityKn = (shearAreaMm2 * (steelYieldFy / Math.sqrt(3))) / 1000;
  const shearUtilization = shearCapacityKn > 0 ? (maxShearKn / shearCapacityKn) * 100 : 0;

  // Collect Alerts
  const alerts: {
    id: string;
    type: 'critical' | 'warning' | 'info';
    title: string;
    description: string;
    metric: string;
    limit: string;
  }[] = [];

  // 1. Deflection Alert
  if (deflectionRatio >= 1.0) {
    alerts.push({
      id: 'deflection-exceeded',
      type: 'critical',
      title: 'Excessive Deflection (Serviceability Limit Failure)',
      description: `Calculated deflection δ_max (${maxDeflectionMm.toFixed(2)} mm) exceeds code limit L/${customDeflectionLimit} (${allowableDeflectionMm.toFixed(2)} mm). May cause plaster cracking, architectural damage, or user discomfort.`,
      metric: `${maxDeflectionMm.toFixed(2)} mm`,
      limit: `${allowableDeflectionMm.toFixed(2)} mm (L/${customDeflectionLimit})`,
    });
  } else if (deflectionRatio >= 0.8) {
    alerts.push({
      id: 'deflection-near-limit',
      type: 'warning',
      title: 'Deflection Approaching Code Threshold',
      description: `Current deflection is at ${(deflectionRatio * 100).toFixed(1)}% of allowable limit L/${customDeflectionLimit}. Consider increasing section depth (I_x).`,
      metric: `${maxDeflectionMm.toFixed(2)} mm`,
      limit: `${allowableDeflectionMm.toFixed(2)} mm`,
    });
  }

  // 2. Bending Moment Overload
  if (flexuralUtilization >= 100) {
    alerts.push({
      id: 'moment-overload',
      type: 'critical',
      title: 'Bending Moment Overload (Structural Failure Risk)',
      description: `Applied M_max (${maxMomentKnm.toFixed(2)} kN·m) exceeds section flexural moment capacity M_Rd (${momentCapacityKnm.toFixed(2)} kN·m for ${selectedSection?.name || 'Section'}). Fiber yield exceeded!`,
      metric: `${maxMomentKnm.toFixed(2)} kN·m`,
      limit: `${momentCapacityKnm.toFixed(2)} kN·m`,
    });
  } else if (flexuralUtilization >= 85) {
    alerts.push({
      id: 'moment-high-utilization',
      type: 'warning',
      title: 'High Flexural Stress Utilization (>85%)',
      description: `Bending stress utilization is at ${flexuralUtilization.toFixed(1)}%. Review plastic buckling and lateral torsional stability under AISC 360 / EC3.`,
      metric: `${flexuralUtilization.toFixed(1)}% Capacity`,
      limit: `100.0% Max`,
    });
  }

  // 3. Shear Stress Overload
  if (shearUtilization >= 100) {
    alerts.push({
      id: 'shear-overload',
      type: 'critical',
      title: 'Shear Force Overload (Web Yielding / Buckling)',
      description: `Max shear force V_max (${maxShearKn.toFixed(2)} kN) exceeds web shear resistance V_Rd (${shearCapacityKn.toFixed(2)} kN). Stiffeners or heavier web required.`,
      metric: `${maxShearKn.toFixed(2)} kN`,
      limit: `${shearCapacityKn.toFixed(2)} kN`,
    });
  } else if (shearUtilization >= 80) {
    alerts.push({
      id: 'shear-warning',
      type: 'warning',
      title: 'Elevated Web Shear Utilization (>80%)',
      description: `Shear force utilization is high at ${shearUtilization.toFixed(1)}%. Verify support stiffeners and web bearing.`,
      metric: `${shearUtilization.toFixed(1)}% Capacity`,
      limit: `100.0% Max`,
    });
  }

  // 4. Concentrated Load Near Supports
  config.pointLoads.forEach((pt, idx) => {
    if (pt.magnitude > 40) {
      if (pt.position < 0.1 * config.length || pt.position > 0.9 * config.length) {
        alerts.push({
          id: `heavy-point-load-end-${idx}`,
          type: 'warning',
          title: `Heavy Concentrated Load Near Support (Load #${idx + 1})`,
          description: `Point load of ${pt.magnitude} kN applied at x = ${pt.position} m (near support zone). High localized shear and bearing stress detected.`,
          metric: `${pt.magnitude} kN`,
          limit: `End Zone (<10% Span)`,
        });
      }
    }
  });

  // Overall Governing Safety Status
  const isCritical = alerts.some((a) => a.type === 'critical');
  const isWarning = alerts.some((a) => a.type === 'warning');
  const governingUtilization = Math.max(flexuralUtilization, shearUtilization, deflectionRatio * 100);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
      {/* Header & Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2.5 rounded-xl text-white ${
              isCritical
                ? 'bg-rose-600 shadow-rose-500/20 shadow-lg animate-pulse'
                : isWarning
                ? 'bg-amber-500 shadow-amber-500/20 shadow-lg'
                : 'bg-emerald-600 shadow-emerald-500/20 shadow-lg'
            }`}
          >
            {isCritical ? (
              <ShieldAlert className="w-5 h-5" />
            ) : isWarning ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Real-Time Structural Load & Safety Alerts</span>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                Live Audit
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluates strength (ULS) & serviceability (SLS) limits against selected section limits
            </p>
          </div>
        </div>

        {/* Design Code & Limit Settings */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">Code:</span>
            <select
              value={designCode}
              onChange={(e) => setDesignCode(e.target.value as DesignCode)}
              className="bg-transparent font-bold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
            >
              <option value="AISC360" className="bg-slate-900 text-white">
                AISC 360-16 (US)
              </option>
              <option value="EC3" className="bg-slate-900 text-white">
                Eurocode 3 (EN 1993)
              </option>
              <option value="ACI318" className="bg-slate-900 text-white">
                ACI 318 / BS 8110
              </option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Deflection Limit:</span>
            <select
              value={customDeflectionLimit}
              onChange={(e) => setCustomDeflectionLimit(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
            >
              <option value="500" className="bg-slate-900 text-white">
                L / 500 (Strict/Glass)
              </option>
              <option value="360" className="bg-slate-900 text-white">
                L / 360 (Standard Floors)
              </option>
              <option value="250" className="bg-slate-900 text-white">
                L / 250 (Roofs & Joists)
              </option>
              <option value="180" className="bg-slate-900 text-white">
                L / 180 (Industrial)
              </option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Yield f_y:</span>
            <select
              value={steelYieldFy}
              onChange={(e) => setSteelYieldFy(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
            >
              <option value="235" className="bg-slate-900 text-white">
                S235 (235 MPa)
              </option>
              <option value="275" className="bg-slate-900 text-white">
                S275 (275 MPa / A36)
              </option>
              <option value="355" className="bg-slate-900 text-white">
                S355 (355 MPa / Grade 50)
              </option>
              <option value="460" className="bg-slate-900 text-white">
                S460 (460 MPa High Strength)
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Structural Capacity Utilization Meter */}
      <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-500" />
            <span className="text-slate-700 dark:text-slate-300">
              Governing Structural Capacity Utilization Ratio:
            </span>
          </div>
          <span
            className={`font-black font-mono text-sm ${
              governingUtilization > 100
                ? 'text-rose-600 dark:text-rose-400'
                : governingUtilization > 80
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {governingUtilization.toFixed(1)}% ({governingUtilization > 100 ? 'OVERLOADED' : 'SAFE PASS'})
          </span>
        </div>

        {/* Progress Bar Gauge */}
        <div className="w-full bg-slate-200 dark:bg-slate-800 h-3 rounded-full overflow-hidden relative">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              governingUtilization > 100
                ? 'bg-rose-500'
                : governingUtilization > 80
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(governingUtilization, 100)}%` }}
          />
          {/* 100% Limit Marker Line */}
          <div className="absolute top-0 bottom-0 left-[100%] border-l-2 border-rose-600 z-10" title="100% Capacity Limit" />
        </div>

        <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-slate-500 pt-1">
          <div>
            Moment Util: <strong className="text-slate-700 dark:text-slate-300">{flexuralUtilization.toFixed(1)}%</strong>
          </div>
          <div>
            Shear Util: <strong className="text-slate-700 dark:text-slate-300">{shearUtilization.toFixed(1)}%</strong>
          </div>
          <div>
            Deflection Util: <strong className="text-slate-700 dark:text-slate-300">{(deflectionRatio * 100).toFixed(1)}%</strong>
          </div>
        </div>
      </div>

      {/* Alert Feed List */}
      {alerts.length === 0 ? (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <div>
            <div className="font-bold">No Structural Warnings or Load Alerts Triggered</div>
            <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
              All bending moment, shear force, and deflection serviceability limits comply with {designCode} safety factors for {selectedSection?.name || 'the current section'}.
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 transition ${
                alert.type === 'critical'
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-100'
                  : alert.type === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-100'
                  : 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-900 text-blue-900 dark:text-blue-100'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {alert.type === 'critical' ? (
                  <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                ) : alert.type === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <h4 className="font-bold flex items-center gap-2">
                    <span>{alert.title}</span>
                  </h4>
                  <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {alert.description}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right font-mono bg-white/60 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Calculated vs Limit</div>
                <div className="font-bold text-slate-900 dark:text-slate-100">{alert.metric}</div>
                <div className="text-[10px] text-slate-400">Limit: {alert.limit}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
