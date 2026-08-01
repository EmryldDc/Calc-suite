import React, { useState, useMemo } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { analyzeBeam } from '../utils/beamAnalysis';
import {
  Layers,
  Scale,
  TrendingDown,
  Activity,
  Flame,
  Zap,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts';

interface LoadCaseComparatorViewProps {
  currentConfig: BeamConfig;
  currentResult: AnalysisResult;
}

export const LoadCaseComparatorView: React.FC<LoadCaseComparatorViewProps> = ({
  currentConfig,
  currentResult,
}) => {
  // Load Factor Multipliers for Combinations
  const [ulsDeadFactor, setUlsDeadFactor] = useState<number>(1.2);
  const [ulsLiveFactor, setUlsLiveFactor] = useState<number>(1.6);
  const [windFactor, setWindFactor] = useState<number>(1.0);

  // Compute Load Combination 1: Serviceability (1.0D + 1.0L) -> Current Config
  const serviceResult = currentResult;

  // Compute Load Combination 2: Ultimate ULS (1.2D + 1.6L)
  const ulsConfig = useMemo<BeamConfig>(() => {
    return {
      ...currentConfig,
      pointLoads: currentConfig.pointLoads.map((pl) => ({
        ...pl,
        magnitude: Number((pl.magnitude * ulsLiveFactor).toFixed(2)),
      })),
      udls: currentConfig.udls.map((u) => ({
        ...u,
        magnitude: Number((u.magnitude * ulsDeadFactor).toFixed(2)),
      })),
    };
  }, [currentConfig, ulsDeadFactor, ulsLiveFactor]);

  const ulsResult = useMemo(() => analyzeBeam(ulsConfig), [ulsConfig]);

  // Compute Load Combination 3: Wind/Lateral (0.9D + 1.0W)
  const windConfig = useMemo<BeamConfig>(() => {
    return {
      ...currentConfig,
      pointLoads: currentConfig.pointLoads.map((pl) => ({
        ...pl,
        magnitude: Number((pl.magnitude * windFactor * 1.3).toFixed(2)),
      })),
      udls: currentConfig.udls.map((u) => ({
        ...u,
        magnitude: Number((u.magnitude * 0.9).toFixed(2)),
      })),
    };
  }, [currentConfig, windFactor]);

  const windResult = useMemo(() => analyzeBeam(windConfig), [windConfig]);

  // Combined Envelope Data Points for Recharts
  const envelopeChartData = useMemo(() => {
    const numPoints = serviceResult.dataPoints.length;
    return serviceResult.dataPoints.map((pt, idx) => {
      const ulsPt = ulsResult.dataPoints[idx] || pt;
      const windPt = windResult.dataPoints[idx] || pt;
      return {
        x: pt.x,
        momentService: pt.moment,
        momentULS: ulsPt.moment,
        momentWind: windPt.moment,
        shearService: pt.shear,
        shearULS: ulsPt.shear,
      };
    });
  }, [serviceResult, ulsResult, windResult]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
              <Scale className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Multi-Load Combination Matrix & Structural Envelope (SLS / ULS)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Side-by-side comparison of Serviceability (SLS 1.0D+1.0L), Ultimate Strength (ULS 1.2D+1.6L), and Wind Load Cases
              </p>
            </div>
          </div>
        </div>

        {/* Load Factors Adjuster Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 font-mono text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
              ULS Dead Load Factor (γ_G)
            </label>
            <input
              type="number"
              step="0.05"
              value={ulsDeadFactor}
              onChange={(e) => setUlsDeadFactor(parseFloat(e.target.value) || 1.2)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1 text-slate-900 dark:text-slate-100 font-bold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
              ULS Live Load Factor (γ_Q)
            </label>
            <input
              type="number"
              step="0.05"
              value={ulsLiveFactor}
              onChange={(e) => setUlsLiveFactor(parseFloat(e.target.value) || 1.6)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1 text-slate-900 dark:text-slate-100 font-bold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
              Wind Factor (γ_W)
            </label>
            <input
              type="number"
              step="0.05"
              value={windFactor}
              onChange={(e) => setWindFactor(parseFloat(e.target.value) || 1.0)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1 text-slate-900 dark:text-slate-100 font-bold"
            />
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        {/* Combo 1: Service SLS */}
        <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-blue-100 dark:border-blue-900/40 pb-2">
            <div>
              <span className="text-[10px] font-extrabold uppercase bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">
                Case 1: SLS Service
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">1.0D + 1.0L</h4>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Reaction R_A:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{serviceResult.reactions.Ra.toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Reaction R_B:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{serviceResult.reactions.Rb.toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Max Shear V_max:</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">{(serviceResult.maxShear?.value ?? serviceResult.maxShearAbs?.value ?? 0).toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Max Moment M_max:</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">{(serviceResult.maxMoment?.value ?? serviceResult.maxMomentAbs?.value ?? 0).toFixed(2)} kN·m</span>
            </div>
          </div>
        </div>

        {/* Combo 2: Ultimate ULS */}
        <div className="bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-800/80 rounded-xl p-4 shadow-sm space-y-3 ring-1 ring-indigo-500/20">
          <div className="flex items-center justify-between border-b border-indigo-100 dark:border-indigo-900/40 pb-2">
            <div>
              <span className="text-[10px] font-extrabold uppercase bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded">
                Case 2: ULS Ultimate
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                {ulsDeadFactor}D + {ulsLiveFactor}L
              </h4>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Reaction R_A:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{ulsResult.reactions.Ra.toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Reaction R_B:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{ulsResult.reactions.Rb.toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Max Shear V_max:</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">{(ulsResult.maxShear?.value ?? ulsResult.maxShearAbs?.value ?? 0).toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Max Moment M_max:</span>
              <span className="font-bold text-rose-600 dark:text-rose-400 font-extrabold">
                {(ulsResult.maxMoment?.value ?? ulsResult.maxMomentAbs?.value ?? 0).toFixed(2)} kN·m
              </span>
            </div>
          </div>
        </div>

        {/* Combo 3: Wind Case */}
        <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/60 rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-900/40 pb-2">
            <div>
              <span className="text-[10px] font-extrabold uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">
                Case 3: Wind / Lateral
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">0.9D + 1.0W</h4>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Reaction R_A:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{windResult.reactions.Ra.toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Reaction R_B:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{windResult.reactions.Rb.toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Max Shear V_max:</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">{(windResult.maxShear?.value ?? windResult.maxShearAbs?.value ?? 0).toFixed(2)} kN</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Max Moment M_max:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{(windResult.maxMoment?.value ?? windResult.maxMomentAbs?.value ?? 0).toFixed(2)} kN·m</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bending Moment Envelope Curve Comparison Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white shadow-lg space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Flame className="w-4 h-4 text-indigo-400" /> Bending Moment Envelope Comparison M(x)
          </h3>
          <span className="text-[10px] font-mono text-slate-400">
            Governing M_max = {(ulsResult.maxMoment?.value ?? ulsResult.maxMomentAbs?.value ?? 0).toFixed(2)} kN·m
          </span>
        </div>

        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={envelopeChartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis dataKey="x" stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `${val}m`} />
              <YAxis stroke="#94a3b8" fontSize={11} reversed={true} label={{ value: 'Bending Moment (kN·m)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', fontSize: 12 }}
                formatter={(val: any) => [`${Number(val).toFixed(2)} kN·m`]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.5} />
              <Line type="monotone" dataKey="momentService" name="SLS (1.0D + 1.0L)" stroke="#3b82f6" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="momentULS" name="ULS (1.2D + 1.6L)" stroke="#f43f5e" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="momentWind" name="Wind (0.9D + 1.0W)" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
