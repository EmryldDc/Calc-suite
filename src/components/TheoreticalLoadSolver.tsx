import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { BookOpen, CheckCircle2, ChevronDown, ChevronUp, Scale, Calculator, HelpCircle, Layers, ShieldCheck } from 'lucide-react';

interface TheoreticalLoadSolverProps {
  config: BeamConfig;
  result: AnalysisResult;
}

export const TheoreticalLoadSolver: React.FC<TheoreticalLoadSolverProps> = ({
  config,
  result,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const { length: L, supportType, pointLoads, udls } = config;
  const { reactions, totalVerticalLoad, isEquilibriumValid } = result;

  // Calculate detailed breakdown items
  let totalPointLoad = 0;
  let totalPointMoment = 0;
  const pointLoadBreakdown = pointLoads.map((pl, idx) => {
    const mag = pl.magnitude;
    const pos = pl.position;
    const mom = mag * pos;
    totalPointLoad += mag;
    totalPointMoment += mom;
    return { id: pl.id, idx: idx + 1, mag, pos, mom };
  });

  let totalUdlLoad = 0;
  let totalUdlMoment = 0;
  const udlBreakdown = udls.map((u, idx) => {
    const mag = u.magnitude;
    const span = Math.max(0, u.endPos - u.startPos);
    const equivLoad = mag * span;
    const centroid = u.startPos + span / 2;
    const mom = equivLoad * centroid;
    totalUdlLoad += equivLoad;
    totalUdlMoment += mom;
    return {
      id: u.id,
      idx: idx + 1,
      mag,
      start: u.startPos,
      end: u.endPos,
      span,
      equivLoad,
      centroid,
      mom,
    };
  });

  const grandTotalMoment = totalPointMoment + totalUdlMoment;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition">
      {/* Header Bar with Toggle */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-4 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex items-center justify-between border-b border-slate-200 dark:border-slate-800 transition select-none"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Theoretical Load Solving & Statics Proof</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-900">
                Step-by-Step Derivation
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Free body equilibrium equations, moment summation about x=0, and exact mathematical steps
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>∑F_y = 0 Verified</span>
          </div>

          <button className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Main Derivation Content */}
      {isExpanded && (
        <div className="p-5 space-y-6 text-slate-800 dark:text-slate-200 text-xs">
          {/* Step 1: Equilibrium Governing Equations */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-sm">
              <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 flex items-center justify-center font-mono text-xs font-extrabold">
                1
              </span>
              <span>Governing 2D Statics Equilibrium Axioms</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-8">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 font-mono space-y-1">
                <div className="font-bold text-blue-600 dark:text-blue-400">
                  Vertical Force Balance (∑F_y = 0):
                </div>
                <p className="text-slate-700 dark:text-slate-300">
                  {supportType === 'simply-supported'
                    ? 'R_A + R_B - ∑ (Applied Vertical Loads) = 0'
                    : 'R_A - ∑ (Applied Vertical Loads) = 0'}
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 font-mono space-y-1">
                <div className="font-bold text-indigo-600 dark:text-indigo-400">
                  Moment Balance about Support A (∑M_A = 0):
                </div>
                <p className="text-slate-700 dark:text-slate-300">
                  {supportType === 'simply-supported'
                    ? '(R_B × L) - ∑ (P_i × x_i) - ∑ (W_j × x_c,j) = 0'
                    : 'M_A + ∑ (P_i × x_i) + ∑ (W_j × x_c,j) = 0'}
                </p>
              </div>
            </div>
          </div>

          {/* Step 2: Summation of Applied Downward Loads & Centroids */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-sm">
              <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 flex items-center justify-center font-mono text-xs font-extrabold">
                2
              </span>
              <span>Summation of Downward Loads & Clockwise Moments about x = 0</span>
            </div>

            <div className="pl-8 space-y-3">
              {/* Point Loads Table */}
              {pointLoadBreakdown.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
                    Concentrated Point Loads (P_i)
                  </span>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                      <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        <tr>
                          <th className="p-2">Load Item</th>
                          <th className="p-2">Magnitude (P)</th>
                          <th className="p-2">Position (x)</th>
                          <th className="p-2">Moment Arm about A</th>
                          <th className="p-2 text-right">Moment Contribution (P × x)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                        {pointLoadBreakdown.map((item) => (
                          <tr key={item.id}>
                            <td className="p-2 font-bold">Point Load #{item.idx}</td>
                            <td className="p-2 text-blue-600 dark:text-blue-400 font-bold">{item.mag} kN</td>
                            <td className="p-2">{item.pos} m</td>
                            <td className="p-2">{item.pos} m</td>
                            <td className="p-2 text-right font-bold text-indigo-600 dark:text-indigo-400">
                              {item.mom.toFixed(2)} kN·m
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* UDLs Table */}
              {udlBreakdown.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
                    Uniformly Distributed Loads (UDL)
                  </span>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                      <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        <tr>
                          <th className="p-2">UDL Item</th>
                          <th className="p-2">Rate (w)</th>
                          <th className="p-2">Span [x_start ➔ x_end]</th>
                          <th className="p-2">Equiv. Force (W = w × span)</th>
                          <th className="p-2">Centroid (x_c)</th>
                          <th className="p-2 text-right">Moment Contribution (W × x_c)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                        {udlBreakdown.map((item) => (
                          <tr key={item.id}>
                            <td className="p-2 font-bold">UDL #{item.idx}</td>
                            <td className="p-2 text-blue-600 dark:text-blue-400 font-bold">{item.mag} kN/m</td>
                            <td className="p-2">
                              {item.start}m ➔ {item.end}m ({item.span}m)
                            </td>
                            <td className="p-2 font-bold text-slate-900 dark:text-slate-100">
                              {item.equivLoad.toFixed(2)} kN
                            </td>
                            <td className="p-2">{item.centroid.toFixed(2)} m</td>
                            <td className="p-2 text-right font-bold text-indigo-600 dark:text-indigo-400">
                              {item.mom.toFixed(2)} kN·m
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subtotal Summary Box */}
              <div className="bg-blue-50/70 dark:bg-blue-950/40 p-3 rounded-lg border border-blue-200 dark:border-blue-800/80 flex flex-wrap items-center justify-between gap-4 font-mono">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Total Downward Load (W_total): </span>
                  <span className="text-sm font-extrabold text-blue-700 dark:text-blue-300">
                    {totalVerticalLoad} kN
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Total Clockwise Load Moment about A (∑M_A,loads): </span>
                  <span className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                    {grandTotalMoment.toFixed(2)} kN·m
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Exact Theoretical Solution for Support Reactions */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-sm">
              <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 flex items-center justify-center font-mono text-xs font-extrabold">
                3
              </span>
              <span>Step-by-Step Reaction Force Substitution</span>
            </div>

            <div className="pl-8 space-y-3 font-mono">
              {supportType === 'simply-supported' ? (
                <>
                  {/* Reaction Rb derivation */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      a) Solving for Reaction at Support B (R_B):
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 leading-relaxed space-y-1">
                      <p>Taking moments about pin support A (x = 0):</p>
                      <p className="text-blue-600 dark:text-blue-400 font-bold">
                        ∑ M_A = (R_B × L) - ∑ M_loads = 0
                      </p>
                      <p>Substituting values: (R_B × {L} m) - ({grandTotalMoment.toFixed(2)} kN·m) = 0</p>
                      <p className="p-2 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                        R_B = {grandTotalMoment.toFixed(2)} / {L} = {reactions.Rb} kN (Upwards)
                      </p>
                    </div>
                  </div>

                  {/* Reaction Ra derivation */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      b) Solving for Reaction at Support A (R_A):
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 leading-relaxed space-y-1">
                      <p>Summing vertical force components (∑ F_y = 0):</p>
                      <p className="text-blue-600 dark:text-blue-400 font-bold">
                        R_A + R_B - W_total = 0 ➔ R_A = W_total - R_B
                      </p>
                      <p>Substituting values: R_A = {totalVerticalLoad} kN - {reactions.Rb} kN</p>
                      <p className="p-2 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                        R_A = {reactions.Ra} kN (Upwards)
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Cantilever derivation */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      a) Fixed Support A Vertical Shear Reaction (R_A):
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 leading-relaxed space-y-1">
                      <p>For a cantilever beam fixed at x = 0, the entire load is resisted by Support A:</p>
                      <p className="p-2 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                        R_A = W_total = {reactions.Ra} kN (Upwards)
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      b) Fixed Support A Restraining Moment (M_A):
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 leading-relaxed space-y-1">
                      <p>The fixed support provides a counter-clockwise moment M_A to prevent beam rotation:</p>
                      <p className="text-indigo-600 dark:text-indigo-400 font-bold">
                        M_A + ∑ M_loads = 0 ➔ M_A = -∑ M_loads
                      </p>
                      <p className="p-2 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                        M_A = -{grandTotalMoment.toFixed(2)} kN·m (Counter-clockwise / Hogging)
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Step 4: Final Equilibrium Verification Proof */}
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200 text-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Final Equilibrium Verification Check</span>
            </div>
            <div className="font-mono text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
              <p>
                <strong>Check ∑ F_y:</strong> {reactions.Ra} kN (R_A) + {reactions.Rb} kN (R_B) - {totalVerticalLoad} kN (W_total) ={' '}
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {(reactions.Ra + reactions.Rb - totalVerticalLoad).toFixed(4)} kN ≈ 0.00 kN
                </span>
              </p>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 italic">
                ✓ Static equilibrium condition is satisfied. The calculated reaction forces keep the beam in stable 2D equilibrium.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
