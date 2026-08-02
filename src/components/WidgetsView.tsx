import React from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { EngineeringWidgetsHub } from './EngineeringWidgetsHub';
import { LayoutGrid, Sparkles, Sliders, Layers, Info } from 'lucide-react';

interface WidgetsViewProps {
  config: BeamConfig;
  result: AnalysisResult;
  onChangeConfig: (newConfig: BeamConfig) => void;
  onNavigateToConverter?: () => void;
  onNavigateToSolver?: () => void;
}

export const WidgetsView: React.FC<WidgetsViewProps> = ({
  config,
  result,
  onChangeConfig,
  onNavigateToConverter,
  onNavigateToSolver,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-purple-950 text-white rounded-2xl p-6 shadow-md border border-indigo-800/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold uppercase tracking-wider">
              <LayoutGrid className="w-3.5 h-3.5 text-indigo-400" />
              <span>Civil & Structural Engineering Widgets</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-white">
              Interactive Design & Analysis Widgets
            </h1>
            <p className="text-xs text-indigo-200/80 max-w-2xl">
              Access real-time section property estimators, bending stress utilization checkers, structural KPI summaries, deflection checks, and unit conversion utilities.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onNavigateToSolver}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Exam Problem Solver</span>
            </button>
          </div>
        </div>

        {/* Subtle decorative glow background */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Main Interactive Widgets Hub */}
      <EngineeringWidgetsHub
        config={config}
        result={result}
        onChangeConfig={onChangeConfig}
        onNavigateToConverter={onNavigateToConverter}
        onNavigateToSolver={onNavigateToSolver}
      />

      {/* Helper Information Card */}
      <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-3">
        <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold text-slate-800 dark:text-slate-200">
            Widget Integration & Customization:
          </span>
          <p>
            All widgets interact directly with your active beam configuration and calculate engineering metrics in real-time. Use the "Customize Widgets" menu at the top right of the widget panel to toggle or re-order specific tools for your workflow.
          </p>
        </div>
      </div>
    </div>
  );
};
