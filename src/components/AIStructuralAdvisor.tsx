import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { SteelSection } from '../data/steelSections';
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Layers,
  ArrowRight,
  TrendingDown,
  Info,
} from 'lucide-react';

interface AIStructuralAdvisorProps {
  config: BeamConfig;
  result: AnalysisResult;
  selectedSection?: SteelSection | null;
}

interface AIAnalysisReport {
  safetyStatus: 'PASS' | 'WARNING' | 'CRITICAL_DEFECT';
  summaryTitle: string;
  governingMode: string;
  bendingStressCheck: string;
  shearStressCheck: string;
  deflectionCheck: string;
  recommendedSections: Array<{
    designation: string;
    weightKgM: number;
    flexuralCapacityKnM: number;
    reason: string;
  }>;
  engineeringRecommendations: string[];
}

export const AIStructuralAdvisor: React.FC<AIStructuralAdvisorProps> = ({
  config,
  result,
  selectedSection,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [report, setReport] = useState<AIAnalysisReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRunAiAudit = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config,
          result,
          selectedSection,
        }),
      });

      const resData = await response.json();

      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to complete AI structural audit.');
      }

      setReport(resData.data);
    } catch (err: any) {
      console.error('AI Structural Audit Error:', err);
      setError(err.message || 'Error executing AI analysis.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-900/60 rounded-xl p-5 text-white shadow-xl space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-900/50 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-lg bg-indigo-600/30 text-indigo-400 border border-indigo-500/40">
            <Sparkles className="w-5 h-5 text-indigo-300 animate-pulse" />
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>Gemini AI Structural Code Compliance Reviewer</span>
              <span className="text-[10px] font-mono uppercase bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/30">
                AISC / Eurocode 3
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Instant AI verification of section adequacy, governing failure modes & standard section optimization
            </p>
          </div>
        </div>

        <button
          onClick={handleRunAiAudit}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs border border-indigo-400/40 transition shadow-md shadow-indigo-900/50 disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing Beam Statics...</span>
            </>
          ) : (
            <>
              <Cpu className="w-4 h-4" />
              <span>Run Gemini AI Structural Audit</span>
            </>
          )}
        </button>
      </div>

      {/* Error banner if any */}
      {error && (
        <div className="p-3 bg-rose-950/80 border border-rose-800 text-rose-200 rounded-lg text-xs flex items-center gap-2">
          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Prompt Callout when no report generated yet */}
      {!report && !loading && !error && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 text-center space-y-2">
          <div className="inline-flex p-3 rounded-full bg-indigo-950 text-indigo-400 border border-indigo-800/80 mb-1">
            <Sparkles className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-200">
            Ready for Automated Code Safety Audit & Steel Optimization
          </h4>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            Click <strong className="text-indigo-300">"Run Gemini AI Structural Audit"</strong> to evaluate bending moment capacity M_max = {(result.maxMoment?.value ?? result.maxMomentAbs?.value ?? 0).toFixed(2)} kN·m against standard AISC / Eurocode profiles and receive optimal member recommendations.
          </p>
        </div>
      )}

      {/* Report Display */}
      {report && (
        <div className="space-y-4 pt-1">
          {/* Status & Governing Mode Banner */}
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              report.safetyStatus === 'PASS'
                ? 'bg-emerald-950/60 border-emerald-800 text-emerald-100'
                : report.safetyStatus === 'WARNING'
                ? 'bg-amber-950/60 border-amber-800 text-amber-100'
                : 'bg-rose-950/60 border-rose-800 text-rose-100'
            }`}
          >
            <div className="flex items-center gap-3">
              {report.safetyStatus === 'PASS' ? (
                <ShieldCheck className="w-7 h-7 text-emerald-400" />
              ) : report.safetyStatus === 'WARNING' ? (
                <AlertTriangle className="w-7 h-7 text-amber-400" />
              ) : (
                <XCircle className="w-7 h-7 text-rose-400" />
              )}
              <div>
                <div className="text-xs font-mono uppercase tracking-wider font-bold">
                  {report.safetyStatus === 'PASS'
                    ? 'DESIGN SUITABLE & COMPLIANT'
                    : report.safetyStatus === 'WARNING'
                    ? 'DESIGN ADEQUATE WITH WARNINGS'
                    : 'UNSAFE / CAPACITY EXCEEDED'}
                </div>
                <h4 className="text-base font-extrabold">{report.summaryTitle}</h4>
              </div>
            </div>

            <div className="font-mono text-xs bg-black/40 px-3 py-1.5 rounded-lg border border-white/10">
              <span className="text-slate-400">Governing Limit State: </span>
              <span className="font-bold text-white">{report.governingMode}</span>
            </div>
          </div>

          {/* Stress Checks Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="text-[11px] font-sans font-semibold text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" /> Bending Stress σ_max
              </div>
              <p className="text-slate-200 leading-snug">{report.bendingStressCheck}</p>
            </div>

            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="text-[11px] font-sans font-semibold text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> Shear Stress τ_max
              </div>
              <p className="text-slate-200 leading-snug">{report.shearStressCheck}</p>
            </div>

            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="text-[11px] font-sans font-semibold text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" /> Deflection Limit δ_max
              </div>
              <p className="text-slate-200 leading-snug">{report.deflectionCheck}</p>
            </div>
          </div>

          {/* Recommended Standard Steel Profiles */}
          {report.recommendedSections && report.recommendedSections.length > 0 && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-400" /> AI Recommended Standard Steel Profiles
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
                {report.recommendedSections.map((sec, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-indigo-950/40 border border-indigo-900/70 rounded-lg space-y-1.5 hover:border-indigo-500/60 transition"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-100">
                      <span className="text-indigo-300 text-sm">{sec.designation}</span>
                      <span className="text-[10px] text-slate-400">{sec.weightKgM} kg/m</span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Capacity: <span className="font-bold text-emerald-400">{sec.flexuralCapacityKnM} kN·m</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans leading-tight">
                      {sec.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Practical Engineering Recommendations */}
          {report.engineeringRecommendations && report.engineeringRecommendations.length > 0 && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-blue-400" /> Structural Detailing Action Items
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {report.engineeringRecommendations.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
