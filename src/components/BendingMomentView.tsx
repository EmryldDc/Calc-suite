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
import { Activity, Compass, Flame, Maximize2, Search, Table, ArrowUpDown } from 'lucide-react';

interface BendingMomentViewProps {
  config: BeamConfig;
  result: AnalysisResult;
  selectedX?: number | null;
  onSelectPosition?: (x: number) => void;
}

const BendingMomentViewComponent: React.FC<BendingMomentViewProps> = ({
  config,
  result,
  selectedX,
  onSelectPosition,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [invertY, setInvertY] = useState(false); // Sagging positive downwards (standard structural convention option)
  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => setIsCalculating(false), 250);
    return () => clearTimeout(timer);
  }, [config]);

  if (isCalculating) {
    return (
      <SkeletonScreen
        title="Computing Bending Moment Diagram (BMD)..."
        subtitle="Double-integrating load distributions, zero-shear inflection locations, and peak M_max..."
        variant="analysis"
      />
    );
  }

  // Chart dataset with optional Y inversion for traditional structural engineering drawings (sagging plotted downwards)
  const chartData = result.dataPoints.map((dp) => {
    const displayM = invertY ? -dp.moment : dp.moment;
    return {
      x: dp.x,
      moment: dp.moment,
      displayM,
      posM: displayM > 0 ? displayM : 0,
      negM: displayM < 0 ? displayM : 0,
    };
  });

  const filteredStations = result.stations.filter(
    (st) =>
      st.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      st.x.toString().includes(searchTerm) ||
      st.moment.toString().includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      {/* 1. Header Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Maximum Sagging Moment (+M) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Max Sagging Moment (+M)</span>
            <Flame className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            +{result.maxBendingMoment.value} <span className="text-xs font-normal">kN·m</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            Peak Location: x = {result.maxBendingMoment.location} m
          </div>
        </div>

        {/* Maximum Hogging Moment (-M) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Max Hogging Moment (-M)</span>
            <Activity className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
            {result.minBendingMoment.value} <span className="text-xs font-normal">kN·m</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            Peak Location: x = {result.minBendingMoment.location} m
          </div>
        </div>

        {/* Governing Maximum Absolute Moment */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Governing Moment |M<sub>max</sub>|</span>
            <Maximize2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {result.maxMomentAbs.value} <span className="text-xs font-normal">kN·m</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            Critical Section: x = {result.maxMomentAbs.location} m
          </div>
        </div>

        {/* Zero Shear Point (Peak Moment) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <span>Zero Shear (Peak M)</span>
            <Compass className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 truncate">
            {result.zeroShearPoints.length > 0
              ? `x = ${result.zeroShearPoints.join(', ')}m`
              : 'At Support'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            dM/dx = V = 0 inflection point
          </div>
        </div>
      </div>

      {/* 2. Interactive Bending Moment Diagram (BMD) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Interactive Bending Moment Diagram (BMD)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Plotting M(x) in kN·m along beam span (0 to {config.length}m)
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setInvertY(!invertY)}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
              title="Toggle Sagging Downward vs Upward plotting"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-indigo-500" />
              <span>{invertY ? 'Plotting Sagging Down' : 'Plotting Sagging Up'}</span>
            </button>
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
                <linearGradient id="posMomentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="negMomentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.05} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.5} />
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
                unit=" kN·m"
                label={{ value: invertY ? 'Inverted Moment (-M)' : 'Bending Moment M (kN·m)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
              />

              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900 border border-slate-700 text-white rounded-lg p-2.5 shadow-xl font-mono text-xs space-y-1">
                        <div className="text-indigo-400 font-bold border-b border-slate-800 pb-1">
                          Station Position: x = {data.x} m
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-300">Bending Moment M:</span>
                          <span
                            className={`font-bold ${
                              data.moment >= 0 ? 'text-indigo-400' : 'text-rose-400'
                            }`}
                          >
                            {data.moment > 0 ? `+${data.moment}` : data.moment} kN·m
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {data.moment > 0 ? 'Tension in bottom fiber (Sagging)' : data.moment < 0 ? 'Tension in top fiber (Hogging)' : 'Zero Moment'}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              {/* Zero Baseline */}
              <ReferenceLine y={0} stroke="#475569" strokeWidth={2} />

              {/* Zero Shear / Peak Moment Marker Lines */}
              {result.zeroShearPoints.map((zx, idx) => (
                <ReferenceLine
                  key={idx}
                  x={zx}
                  stroke="#10b981"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                  label={{ value: 'Peak M', position: 'top', fill: '#10b981', fontSize: 10 }}
                />
              ))}

              {/* Selected Position Vertical Reference */}
              {selectedX !== undefined && selectedX !== null && (
                <ReferenceLine x={selectedX} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={2} />
              )}

              {/* Positive and Negative Moment Curves */}
              <Area
                type="monotone"
                dataKey="posM"
                fill="url(#posMomentGrad)"
                stroke="none"
                baseValue={0}
              />
              <Area
                type="monotone"
                dataKey="negM"
                fill="url(#negMomentGrad)"
                stroke="none"
                baseValue={0}
              />

              {/* Bending Moment Line Curve */}
              <Line
                type="monotone"
                dataKey="displayM"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 6, fill: '#6366f1', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Tabulated Station Results */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Table className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Tabulated Bending Moment Results
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search station..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 uppercase font-semibold text-[11px] font-mono">
              <tr>
                <th className="py-2.5 px-3">Position x (m)</th>
                <th className="py-2.5 px-3">Moment M (kN·m)</th>
                <th className="py-2.5 px-3">Curvature State</th>
                <th className="py-2.5 px-3">Description / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
              {filteredStations.map((st, i) => (
                <tr
                  key={i}
                  className="hover:bg-indigo-50/50 dark:hover:bg-slate-800/50 cursor-pointer transition"
                  onClick={() => onSelectPosition && onSelectPosition(st.x)}
                >
                  <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">
                    {st.x.toFixed(2)} m
                  </td>
                  <td className={`py-2.5 px-3 font-bold ${st.moment >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {st.moment > 0 ? `+${st.moment.toFixed(2)}` : st.moment.toFixed(2)} kN·m
                  </td>
                  <td className="py-2.5 px-3">
                    {st.moment > 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                        Sagging (+M)
                      </span>
                    ) : st.moment < 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                        Hogging (-M)
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        Inflection / Zero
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

export const BendingMomentView = React.memo(BendingMomentViewComponent);
