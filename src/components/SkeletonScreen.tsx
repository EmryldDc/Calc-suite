import React from 'react';
import { Cpu, RefreshCw, Layers } from 'lucide-react';

interface SkeletonScreenProps {
  title?: string;
  subtitle?: string;
  variant?: 'dashboard' | 'analysis' | '3d' | 'full';
}

export const SkeletonScreen: React.FC<SkeletonScreenProps> = ({
  title = 'Computing Structural Analysis',
  subtitle = 'Solving statics equations, shear forces, bending moments, and deflections...',
  variant = 'dashboard',
}) => {
  return (
    <div className="w-full space-y-6 animate-pulse">
      {/* Skeleton Header Badge */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 animate-spin">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-100">{title}</h3>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                Matrix Solver Active
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-400">
          <Cpu className="w-4 h-4 text-indigo-400 animate-bounce" />
          <span>FEM Engine Computing...</span>
        </div>
      </div>

      {/* Top Reaction & Metric Cards Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded-md"></div>
              <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800"></div>
            </div>
            <div className="h-7 w-28 bg-slate-300 dark:bg-slate-700/80 rounded-lg"></div>
            <div className="h-2.5 w-16 bg-slate-200 dark:bg-slate-800 rounded"></div>
          </div>
        ))}
      </div>

      {/* Main Diagram or Visualizer Skeleton */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="space-y-2">
            <div className="h-4 w-48 bg-slate-300 dark:bg-slate-700/80 rounded-md"></div>
            <div className="h-3 w-72 bg-slate-200 dark:bg-slate-800 rounded-md"></div>
          </div>
          <div className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
        </div>

        {/* Beam axis skeleton with support nodes */}
        <div className="relative h-44 bg-slate-100 dark:bg-slate-950/80 rounded-2xl border border-slate-200 dark:border-slate-800/80 flex flex-col justify-center items-center p-6 overflow-hidden">
          {/* Simulated beam line */}
          <div className="w-5/6 h-3 bg-gradient-to-r from-blue-500/40 via-indigo-500/60 to-purple-500/40 rounded-full my-auto relative">
            <div className="absolute left-0 -bottom-4 w-6 h-6 bg-slate-300 dark:bg-slate-700 rounded-md"></div>
            <div className="absolute right-0 -bottom-4 w-6 h-6 bg-slate-300 dark:bg-slate-700 rounded-full"></div>
            {/* Arrow placeholders */}
            <div className="absolute left-1/3 -top-8 w-2 h-8 bg-blue-500/50 rounded-full"></div>
            <div className="absolute right-1/4 -top-8 w-2 h-8 bg-indigo-500/50 rounded-full"></div>
          </div>
          <div className="mt-6 flex items-center gap-2 text-xs text-slate-400 font-mono">
            <Layers className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
            <span>Building 2D/3D FEM Mesh & Support Matrices...</span>
          </div>
        </div>

        {/* Chart curve skeleton waves */}
        <div className="h-32 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800/50 p-4 flex items-end justify-between gap-1">
          {[40, 65, 85, 95, 75, 50, 30, 45, 70, 90, 60, 35, 20].map((h, idx) => (
            <div
              key={idx}
              className="w-full bg-blue-500/20 dark:bg-blue-500/30 rounded-t-md transition-all duration-300"
              style={{ height: `${h}%` }}
            ></div>
          ))}
        </div>
      </div>
    </div>
  );
};
