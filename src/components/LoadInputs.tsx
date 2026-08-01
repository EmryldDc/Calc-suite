import React, { useState } from 'react';
import { BeamConfig, PointLoad, UDL, SupportType, LoadType } from '../types/engineering';
import { PRESET_SCENARIOS } from '../utils/beamAnalysis';
import { MaterialPreset, MATERIAL_PRESETS } from '../data/materials';
import { MaterialSelector } from './MaterialSelector';
import { LoadCombinationSelector } from './LoadCombinationSelector';
import { Plus, Trash2, Sliders, AlertTriangle, Layers, RefreshCw, Feather, ShieldAlert } from 'lucide-react';

interface LoadInputsProps {
  config: BeamConfig;
  onChange: (newConfig: BeamConfig) => void;
  onReset: () => void;
  selectedMaterial?: MaterialPreset;
  onSelectMaterial?: (mat: MaterialPreset) => void;
  includeSelfWeight?: boolean;
  onToggleSelfWeight?: (enabled: boolean) => void;
  sectionAreaCm2?: number;
  onChangeSectionAreaCm2?: (areaCm2: number) => void;
  onApplySelfWeightUDL?: (selfWeightKnm: number) => void;
}

export const LoadInputs: React.FC<LoadInputsProps> = ({
  config,
  onChange,
  onReset,
  selectedMaterial = MATERIAL_PRESETS[0],
  onSelectMaterial,
  includeSelfWeight = false,
  onToggleSelfWeight,
  sectionAreaCm2 = 60,
  onChangeSectionAreaCm2,
  onApplySelfWeightUDL,
}) => {
  const [activeTab, setActiveTab] = useState<'material' | 'combination' | 'point' | 'udl' | 'presets'>('material');

  // Input validation warnings generator
  const getValidationWarnings = (): string[] => {
    const warnings: string[] = [];
    if (config.length <= 0) {
      warnings.push('Beam span must be greater than 0 meters.');
    }

    config.pointLoads.forEach((pl, i) => {
      if (pl.position < 0 || pl.position > config.length) {
        warnings.push(`Point Load #${i + 1} position (${pl.position}m) is outside beam span (0 - ${config.length}m).`);
      }
      if (pl.magnitude < 0) {
        warnings.push(`Point Load #${i + 1} has a negative magnitude.`);
      }
    });

    config.udls.forEach((udl, i) => {
      if (udl.startPos < 0 || udl.endPos > config.length) {
        warnings.push(`UDL #${i + 1} span (${udl.startPos}m to ${udl.endPos}m) exceeds beam length (0 - ${config.length}m).`);
      }
      if (udl.startPos >= udl.endPos) {
        warnings.push(`UDL #${i + 1} start position (${udl.startPos}m) must be less than end position (${udl.endPos}m).`);
      }
    });

    return warnings;
  };

  const warnings = getValidationWarnings();

  // Updates beam length and caps positions if necessary
  const handleLengthChange = (val: number) => {
    const newL = Math.max(0.1, val);
    const updatedPointLoads = config.pointLoads.map((pl) => ({
      ...pl,
      position: Math.min(pl.position, newL),
    }));
    const updatedUdls = config.udls.map((udl) => ({
      ...udl,
      startPos: Math.min(udl.startPos, newL - 0.1),
      endPos: Math.min(udl.endPos, newL),
    }));

    onChange({
      ...config,
      length: newL,
      pointLoads: updatedPointLoads,
      udls: updatedUdls,
    });
  };

  const handleSupportTypeChange = (st: SupportType) => {
    onChange({ ...config, supportType: st });
  };

  // Add Point Load
  const addPointLoad = () => {
    const newId = `pl_${Date.now()}`;
    const defaultPos = Number((config.length / 2).toFixed(2));
    const newPl: PointLoad = { id: newId, magnitude: 20, position: defaultPos, loadType: 'live' };
    onChange({
      ...config,
      pointLoads: [...config.pointLoads, newPl],
    });
  };

  const updatePointLoad = (id: string, field: keyof PointLoad, value: any) => {
    const updated = config.pointLoads.map((pl) => {
      if (pl.id === id) {
        if (field === 'loadType') {
          return { ...pl, loadType: value as LoadType };
        }
        let val = isNaN(value) ? 0 : value;
        if (field === 'position') {
          val = Math.min(Math.max(0, val), config.length);
        }
        return { ...pl, [field]: val };
      }
      return pl;
    });
    onChange({ ...config, pointLoads: updated });
  };

  const removePointLoad = (id: string) => {
    onChange({
      ...config,
      pointLoads: config.pointLoads.filter((pl) => pl.id !== id),
    });
  };

  // Add UDL
  const addUDL = () => {
    const newId = `udl_${Date.now()}`;
    const startPos = 0;
    const endPos = Number((config.length / 2).toFixed(2));
    const newUdl: UDL = { id: newId, magnitude: 10, startPos, endPos, loadType: 'live' };
    onChange({
      ...config,
      udls: [...config.udls, newUdl],
    });
  };

  const updateUDL = (id: string, field: keyof UDL, value: any) => {
    const updated = config.udls.map((udl) => {
      if (udl.id === id) {
        if (field === 'loadType') {
          return { ...udl, loadType: value as LoadType };
        }
        let val = isNaN(value) ? 0 : value;
        if (field === 'startPos') val = Math.min(Math.max(0, val), config.length);
        if (field === 'endPos') val = Math.min(Math.max(0, val), config.length);
        return { ...udl, [field]: val };
      }
      return udl;
    });
    onChange({ ...config, udls: updated });
  };

  const removeUDL = (id: string) => {
    onChange({
      ...config,
      udls: config.udls.filter((udl) => udl.id !== id),
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Beam Parameters & Load Configurator
          </h2>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-1.5 rounded-lg transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      {/* Validation Warning Alert */}
      {warnings.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg p-3 space-y-1 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Load Configuration Warning</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 pl-1 font-mono">
            {warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Primary Configuration: Length & Support Type */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Beam Length L (meters)
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.5"
              min="0.1"
              max="100"
              value={config.length}
              onChange={(e) => handleLengthChange(parseFloat(e.target.value))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="absolute right-3 top-2.5 text-xs font-mono text-slate-400">m</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Support Condition
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSupportTypeChange('simply-supported')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border transition text-center ${
                config.supportType === 'simply-supported'
                  ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
              }`}
            >
              Simply Supported
            </button>
            <button
              type="button"
              onClick={() => handleSupportTypeChange('cantilever')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border transition text-center ${
                config.supportType === 'cantilever'
                  ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
              }`}
            >
              Cantilever (Fixed A)
            </button>
          </div>
        </div>
      </div>

      {/* Sub Tabs: Point Loads / UDLs / Presets */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-4">
        <div className="flex border-b border-slate-200 dark:border-slate-800 flex-wrap">
          <button
            onClick={() => setActiveTab('material')}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'material'
                ? 'border-amber-600 text-amber-600 dark:border-amber-400 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <Feather className="w-3.5 h-3.5" /> Material & Self-Weight
          </button>
          <button
            onClick={() => setActiveTab('combination')}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'combination'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" /> Combination Factors (ULS/SLS)
          </button>
          <button
            onClick={() => setActiveTab('point')}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'point'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Point Loads ({config.pointLoads.length})
          </button>
          <button
            onClick={() => setActiveTab('udl')}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'udl'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Uniform Loads - UDL ({config.udls.length})
          </button>
          <button
            onClick={() => setActiveTab('presets')}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'presets'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Preset Scenarios
          </button>
        </div>

        {/* Tab: Material & Self Weight */}
        {activeTab === 'material' && (
          <MaterialSelector
            selectedMaterial={selectedMaterial}
            onSelectMaterial={(mat) => {
              if (onSelectMaterial) onSelectMaterial(mat);
            }}
            includeSelfWeight={includeSelfWeight}
            onToggleSelfWeight={(enabled) => {
              if (onToggleSelfWeight) onToggleSelfWeight(enabled);
            }}
            sectionAreaCm2={sectionAreaCm2}
            onChangeSectionAreaCm2={onChangeSectionAreaCm2}
            beamLength={config.length}
            onApplySelfWeightUDL={onApplySelfWeightUDL}
          />
        )}

        {/* Tab: Load Combination Mode */}
        {activeTab === 'combination' && (
          <LoadCombinationSelector config={config} onChangeConfig={onChange} />
        )}

        {/* Tab 1: Point Loads */}
        {activeTab === 'point' && (
          <div className="space-y-3">
            {config.pointLoads.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-2">
                No concentrated point loads applied. Click below to add a point load.
              </p>
            ) : (
              config.pointLoads.map((pl, idx) => (
                <div
                  key={pl.id}
                  className="flex flex-wrap items-center gap-3 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-lg border border-slate-200 dark:border-slate-700/60"
                >
                  <span className="text-xs font-bold text-slate-400 w-6">#{idx + 1}</span>
                  <div className="flex-1 min-w-[110px]">
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                      Magnitude (kN)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={pl.magnitude}
                      onChange={(e) => updatePointLoad(pl.id, 'magnitude', parseFloat(e.target.value))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono"
                    />
                  </div>

                  <div className="flex-1 min-w-[140px]">
                    <div className="flex justify-between items-center mb-0.5">
                      <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                        Position x (m)
                      </label>
                      <span className="text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400">
                        {pl.position.toFixed(2)}m
                      </span>
                    </div>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max={config.length}
                      value={pl.position}
                      onChange={(e) => updatePointLoad(pl.id, 'position', parseFloat(e.target.value))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono mb-1"
                    />
                    <input
                      type="range"
                      min="0"
                      max={config.length}
                      step="0.05"
                      value={pl.position}
                      onChange={(e) => updatePointLoad(pl.id, 'position', parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded appearance-none cursor-pointer accent-blue-600"
                    />
                  </div>

                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                      Load Type
                    </label>
                    <select
                      value={pl.loadType || 'live'}
                      onChange={(e) => updatePointLoad(pl.id, 'loadType', e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <option value="live">Live Load (Q / L)</option>
                      <option value="dead">Dead Load (G / D)</option>
                    </select>
                  </div>

                  <button
                    onClick={() => removePointLoad(pl.id)}
                    className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition"
                    title="Remove point load"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}

            <button
              onClick={addPointLoad}
              className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 text-blue-600 dark:text-blue-400 font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" /> Add Point Load (P)
            </button>
          </div>
        )}

        {/* Tab 2: UDLs */}
        {activeTab === 'udl' && (
          <div className="space-y-3">
            {config.udls.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-2">
                No uniformly distributed loads applied. Click below to add a UDL.
              </p>
            ) : (
              config.udls.map((udl, idx) => {
                const isSelfWeight = udl.id === 'self-weight-udl';
                return (
                  <div
                    key={udl.id}
                    className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-lg border border-slate-200 dark:border-slate-700/60 items-end"
                  >
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase mb-0.5">
                        UDL #{idx + 1} Magnitude (kN/m)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={udl.magnitude}
                        onChange={(e) => updateUDL(udl.id, 'magnitude', parseFloat(e.target.value))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-0.5">
                        <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                          Start Pos a (m)
                        </label>
                        <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {udl.startPos.toFixed(2)}m
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max={config.length}
                        value={udl.startPos}
                        onChange={(e) => updateUDL(udl.id, 'startPos', parseFloat(e.target.value))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono mb-1"
                      />
                      <input
                        type="range"
                        min="0"
                        max={config.length}
                        step="0.05"
                        value={udl.startPos}
                        onChange={(e) => updateUDL(udl.id, 'startPos', parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded appearance-none cursor-pointer accent-indigo-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-0.5">
                        <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                          End Pos b (m)
                        </label>
                        <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {udl.endPos.toFixed(2)}m
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max={config.length}
                        value={udl.endPos}
                        onChange={(e) => updateUDL(udl.id, 'endPos', parseFloat(e.target.value))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono mb-1"
                      />
                      <input
                        type="range"
                        min="0"
                        max={config.length}
                        step="0.05"
                        value={udl.endPos}
                        onChange={(e) => updateUDL(udl.id, 'endPos', parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded appearance-none cursor-pointer accent-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase mb-0.5">
                        Load Type
                      </label>
                      <select
                        value={isSelfWeight ? 'dead' : (udl.loadType || 'live')}
                        disabled={isSelfWeight}
                        onChange={(e) => updateUDL(udl.id, 'loadType', e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-60"
                      >
                        <option value="live">Live Load (Q / L)</option>
                        <option value="dead">Dead Load (G / D)</option>
                      </select>
                    </div>

                    <div className="flex justify-end">
                      <button
                        onClick={() => removeUDL(udl.id)}
                        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition"
                        title="Remove UDL"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}

            <button
              onClick={addUDL}
              className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 text-blue-600 dark:text-blue-400 font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" /> Add Uniform Distributed Load (w)
            </button>
          </div>
        )}

        {/* Tab 3: Preset Engineering Scenarios */}
        {activeTab === 'presets' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PRESET_SCENARIOS.map((scenario) => (
              <div
                key={scenario.id}
                onClick={() => onChange(scenario.config)}
                className="p-3 bg-slate-50 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 hover:border-blue-400 rounded-lg cursor-pointer transition space-y-1"
              >
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span>{scenario.name}</span>
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">Load Preset</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {scenario.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
