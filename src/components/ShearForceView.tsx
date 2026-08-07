import React, { useState, useEffect } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { SkeletonScreen } from './SkeletonScreen';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { Shield, ArrowUpRight, ArrowDownRight, Maximize2, Search, Table } from 'lucide-react';

interface ShearForceViewProps {
  config: BeamConfig;
  result: AnalysisResult;
  selectedX?: number | null;
  onSelectPosition?: (x: number) => void;
}

const ShearForceViewComponent: React.FC<ShearForceViewProps> = ({
  config,
  result,
  selectedX,
  onSelectPosition,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => setIsCalculating(false), 250);
    return () => clearTimeout(timer);
  }, [config]);

  if (isCalculating) {
    return (
      <SkeletonScreen
        title="Computing Shear Force Diagram (SFD)..."
        subtitle="Evaluating support reactions, point load step discontinuities, and UDL integration..."
        variant="analysis"
      />
    );
  }

  // Prepare chart data splitting into positive and negative areas for clean dual coloring
  const chartData = result.dataPoints.map((dp) => ({
    x: dp.x,
    shear: dp.shear,
    posShear: dp.shear > 0 ? dp.shear : 0,
    negShear: dp.shear < 0 ? dp.shear : 0,
  }));

  const filteredStations = result.stations.filter(
    (st) =>
      st.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      st.x.toString().includes(searchTerm) ||
      st.shear.toString().includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      {/* 1. Header Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Support Reactions */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Support Reactions</span>
            <Shield className="w-4 h-4 text-blue-500" />
          </div>
          {config.supportType === 'simply-supported' ? (
            <div className="space-y-1 font-mono">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">R<sub>A</sub> (x=0m):</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{result.reactions.Ra} kN</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">R<sub>B</sub> (x={config.length}m):</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{result.reactions.Rb} kN</span>
              </div>
            </div>
          ) : (
            <div className="space-y-1 font-mono">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">R<sub>A</sub> (x=0m):</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{result.reactions.Ra} kN</span>
              </div>
              <div className="flex justify-between text-xs text-rose-500 font-semibold pt-1">
                <span>Reaction Moment M<sub>A</sub>:</span>
                <span>{result.reactions.Ma} kN·m</span>
              </div>
            </div>
          )}
        </div>

        {/* Max Positive Shear */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Max Positive Shear (+V)</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            +{result.maxPositiveShear.value} <span className="text-xs font-normal">kN</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            Location: x = {result.maxPositiveShear.location} m
          </div>
        </div>

        {/* Max Negative Shear */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Max Negative Shear (-V)</span>
            <ArrowDownRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
            {result.maxNegativeShear.value} <span className="text-xs font-normal">kN</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            Location: x = {result.maxNegativeShear.location} m
          </div>
        </div>

        {/* Governing Maximum Absolute Shear */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Governing Shear |V<sub>max</sub>|</span>
            <Maximize2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {result.maxShearAbs.value} <span className="text-xs font-normal">kN</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            Critical Section: x = {result.maxShearAbs.location} m
          </div>
        </div>
      </div>

      {/* 2. Interactive Shear Force Diagram (SFD) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Interactive Shear Force Diagram (SFD)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Plotting V(x) in kN along beam length (0 to {config.length}m)
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-blue-500/80"></span>
              <span className="text-slate-600 dark:text-slate-300">Positive Shear (+V)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-rose-500/80"></span>
              <span className="text-slate-600 dark:text-slate-300">Negative Shear (-V)</span>
            </div>
          </div>
        </div>

        <div className="h-[340px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 25 }}
              onClick={(e) => {
                if (e && e.activeLabel !== undefined && onSelectPosition) {
                  onSelectPosition(Number(e.activeLabel));
                }
              }}
            >
              <defs>
                <linearGradient id="posShearGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="negShearGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.05} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.6} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />

              <XAxis
                dataKey="x"
                type="number"
                domain={[0, config.length]}
                tickCount={11}
                unit="m"
                stroke="#64748b"
                fontSize={11}
                label={{ value: 'Distance along beam x (m)', position: 'insideBottom', offset: -15, fill: '#64748b', fontSize: 11 }}
              />

              <YAxis
                stroke="#64748b"
                fontSize={11}
                unit=" kN"
                label={{ value: 'Shear Force V (kN)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
              />

              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900 border border-slate-700 text-white rounded-lg p-2.5 shadow-xl font-mono text-xs space-y-1">
                        <div className="text-blue-400 font-bold border-b border-slate-800 pb-1">
                          Station Position: x = {data.x} m
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-300">Shear Force V:</span>
                          <span
                            className={`font-bold ${
                              data.shear >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {data.shear > 0 ? `+${data.shear}` : data.shear} kN
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              {/* Zero Baseline */}
              <ReferenceLine y={0} stroke="#475569" strokeWidth={2} />

              {/* Selected Position Vertical Reference */}
              {selectedX !== undefined && selectedX !== null && (
                <ReferenceLine x={selectedX} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={2} />
              )}

              {/* Positive and Negative Shear Areas */}
              <Area
                type="stepAfter"
                dataKey="posShear"
                fill="url(#posShearGrad)"
                stroke="none"
                baseValue={0}
              />
              <Area
                type="stepAfter"
                dataKey="negShear"
                fill="url(#negShearGrad)"
                stroke="none"
                baseValue={0}
              />

              {/* Primary Shear Force Step Line */}
              <Line
                type="stepAfter"
                dataKey="shear"
                stroke="#2563eb"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 6, fill: '#3b82f6', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Tabulated Station Results */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Table className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Tabulated Key Station Shear Results
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search station or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 uppercase font-semibold text-[11px] font-mono">
              <tr>
                <th className="py-2.5 px-3">Position x (m)</th>
                <th className="py-2.5 px-3">Shear Force V (kN)</th>
                <th className="py-2.5 px-3">Shear State</th>
                <th className="py-2.5 px-3">Description / Structural Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
              {filteredStations.map((st, i) => (
                <tr
                  key={i}
                  className="hover:bg-blue-50/50 dark:hover:bg-slate-800/50 cursor-pointer transition"
                  onClick={() => onSelectPosition && onSelectPosition(st.x)}
                >
                  <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">
                    {st.x.toFixed(2)} m
                  </td>
                  <td className={`py-2.5 px-3 font-bold ${st.shear >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {st.shear > 0 ? `+${st.shear.toFixed(2)}` : st.shear.toFixed(2)} kN
                  </td>
                  <td className="py-2.5 px-3">
                    {st.shear > 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                        Positive (+V)
                      </span>
                    ) : st.shear < 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                        Negative (-V)
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        Zero (Peak Moment)
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-slate-600 dark:text-slate-400">
                    {st.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const ShearForceView = React.memo(ShearForceViewComponent);
