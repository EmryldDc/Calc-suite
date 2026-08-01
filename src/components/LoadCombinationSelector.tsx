import React, { useState } from 'react';
import { LoadCombinationMode, LoadCombinationFactors, BeamConfig } from '../types/engineering';
import { getCombinationFactors } from '../utils/beamAnalysis';
import { Sliders, ShieldAlert, Sparkles, Check, Zap, Info, ShieldCheck } from 'lucide-react';

interface LoadCombinationSelectorProps {
  config: BeamConfig;
  onChangeConfig: (updated: BeamConfig) => void;
}

export const LoadCombinationSelector: React.FC<LoadCombinationSelectorProps> = ({
  config,
  onChangeConfig,
}) => {
  const currentMode: LoadCombinationMode = config.combinationMode || 'sls-unfactored';
  const factors = getCombinationFactors(currentMode, config.customFactors);

  const [customDead, setCustomDead] = useState<number>(config.customFactors?.deadFactor || 1.35);
  const [customLive, setCustomLive] = useState<number>(config.customFactors?.liveFactor || 1.50);

  const handleModeSelect = (mode: LoadCombinationMode) => {
    let updatedCustom = config.customFactors;
    if (mode === 'custom') {
      updatedCustom = { deadFactor: customDead, liveFactor: customLive };
    }
    onChangeConfig({
      ...config,
      combinationMode: mode,
      customFactors: updatedCustom,
    });
  };

  const handleCustomFactorChange = (type: 'dead' | 'live', value: number) => {
    const validVal = Math.max(0, value);
    const updatedCustom = {
      deadFactor: type === 'dead' ? validVal : customDead,
      liveFactor: type === 'live' ? validVal : customLive,
    };
    if (type === 'dead') setCustomDead(validVal);
    if (type === 'live') setCustomLive(validVal);

    onChangeConfig({
      ...config,
      combinationMode: 'custom',
      customFactors: updatedCustom,
    });
  };

  const COMBINATION_OPTIONS: {
    id: LoadCombinationMode;
    title: string;
    code: string;
    deadFactor: number;
    liveFactor: number;
    badge: string;
    description: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'sls-unfactored',
      title: 'SLS Unfactored (Working Loads)',
      code: '1.00 G + 1.00 Q',
      deadFactor: 1.0,
      liveFactor: 1.0,
      badge: 'SLS Serviceability',
      description: 'Used for elastic deflection, vibration, and crack width verification.',
      icon: ShieldCheck,
    },
    {
      id: 'uls-eurocode',
      title: 'ULS Eurocode (EN 1990)',
      code: '1.35 G + 1.50 Q',
      deadFactor: 1.35,
      liveFactor: 1.5,
      badge: 'ULS Ultimate (EC)',
      description: 'Standard European ultimate limit state design factors for flexure & shear.',
      icon: ShieldAlert,
    },
    {
      id: 'uls-lrfd',
      title: 'ULS LRFD (ASCE 7 / AISC)',
      code: '1.20 D + 1.60 L',
      deadFactor: 1.2,
      liveFactor: 1.6,
      badge: 'ULS LRFD (US)',
      description: 'North American load and resistance factor design combination.',
      icon: Zap,
    },
    {
      id: 'custom',
      title: 'Custom Safety Factors',
      code: `${customDead.toFixed(2)} G + ${customLive.toFixed(2)} Q`,
      deadFactor: customDead,
      liveFactor: customLive,
      badge: 'Custom Factors',
      description: 'User-specified partial safety factor multipliers for dead & live loads.',
      icon: Sliders,
    },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Load Combination & Partial Safety Factors</span>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                ULS / SLS Modes
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select design state factors (γG for Dead Loads, γQ for Live Loads) applied to reaction & diagram calculations
            </p>
          </div>
        </div>

        {/* Current Factors Indicator */}
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl text-xs font-mono">
          <span className="text-slate-500 font-semibold">Active Design Load:</span>
          <span className="font-bold text-indigo-600 dark:text-indigo-400">
            {factors.deadFactor.toFixed(2)}·G + {factors.liveFactor.toFixed(2)}·Q
          </span>
        </div>
      </div>

      {/* Mode Buttons Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {COMBINATION_OPTIONS.map((opt) => {
          const isSelected = currentMode === opt.id;
          const IconComp = opt.icon;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleModeSelect(opt.id)}
              className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between space-y-3 cursor-pointer ${
                isSelected
                  ? 'bg-indigo-50/70 dark:bg-indigo-950/50 border-indigo-500 ring-2 ring-indigo-500/30 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {opt.badge}
                </span>
                {isSelected ? (
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <IconComp className="w-4 h-4 text-slate-400" />
                )}
              </div>

              <div>
                <div className="font-bold text-xs">{opt.title}</div>
                <div className="text-sm font-mono font-black text-indigo-600 dark:text-indigo-400 mt-1">
                  {opt.code}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-tight">
                  {opt.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Factor Inputs if 'custom' is selected */}
      {currentMode === 'custom' && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl flex flex-wrap items-center gap-6 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
              Custom Factor γG (Dead Load):
            </span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="5"
              value={customDead}
              onChange={(e) => handleCustomFactorChange('dead', parseFloat(e.target.value) || 0)}
              className="w-20 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
              Custom Factor γQ (Live Load):
            </span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="5"
              value={customLive}
              onChange={(e) => handleCustomFactorChange('live', parseFloat(e.target.value) || 0)}
              className="w-20 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
            />
          </div>

          <p className="text-[11px] text-amber-700 dark:text-amber-400 italic">
            Applied formula: Total Load = ({customDead} × Dead Load) + ({customLive} × Live Load)
          </p>
        </div>
      )}
    </div>
  );
};
