import React, { useState } from 'react';
import { MaterialPreset, MATERIAL_PRESETS } from '../data/materials';
import { Layers, Scale, Info, Check, ShieldCheck, Zap, Sliders, Box, Feather } from 'lucide-react';

interface MaterialSelectorProps {
  selectedMaterial: MaterialPreset;
  onSelectMaterial: (material: MaterialPreset) => void;
  includeSelfWeight: boolean;
  onToggleSelfWeight: (enabled: boolean) => void;
  sectionAreaCm2: number;
  onChangeSectionAreaCm2?: (areaCm2: number) => void;
  beamLength: number;
  onApplySelfWeightUDL?: (selfWeightKnm: number) => void;
}

export const MaterialSelector: React.FC<MaterialSelectorProps> = ({
  selectedMaterial,
  onSelectMaterial,
  includeSelfWeight,
  onToggleSelfWeight,
  sectionAreaCm2,
  onChangeSectionAreaCm2,
  beamLength,
  onApplySelfWeightUDL,
}) => {
  const [customE, setCustomE] = useState<number>(selectedMaterial.youngsModulusGPa);
  const [customDensity, setCustomDensity] = useState<number>(selectedMaterial.densityKgM3);

  // Self-weight UDL calculation (kN/m):
  // Area (m²) = sectionAreaCm2 / 10,000
  // Weight Density (kN/m³) = density (kg/m³) * 9.81 / 1000
  // Self-Weight UDL (kN/m) = Area (m²) * Weight Density (kN/m³)
  const areaM2 = (sectionAreaCm2 || 60) / 10000;
  const currentDensity = selectedMaterial.id === 'custom' ? customDensity : selectedMaterial.densityKgM3;
  const weightDensityKnm3 = (currentDensity * 9.81) / 1000;
  const selfWeightKnm = Number((areaM2 * weightDensityKnm3).toFixed(3));
  const totalSelfWeightKn = Number((selfWeightKnm * beamLength).toFixed(2));

  const handlePresetClick = (mat: MaterialPreset) => {
    onSelectMaterial(mat);
    setCustomE(mat.youngsModulusGPa);
    setCustomDensity(mat.densityKgM3);
    
    // Default appropriate section area for material type if user wants reasonable presets
    let suggestedArea = sectionAreaCm2;
    if (mat.category === 'concrete' && sectionAreaCm2 < 200) {
      suggestedArea = 600; // 300x200mm beam = 600 cm²
      if (onChangeSectionAreaCm2) onChangeSectionAreaCm2(600);
    } else if (mat.category === 'timber' && sectionAreaCm2 < 100) {
      suggestedArea = 200; // 100x200mm beam = 200 cm²
      if (onChangeSectionAreaCm2) onChangeSectionAreaCm2(200);
    } else if (mat.category === 'steel' && sectionAreaCm2 > 300) {
      suggestedArea = 60; // Steel I-beam area ~60 cm²
      if (onChangeSectionAreaCm2) onChangeSectionAreaCm2(60);
    }

    if (includeSelfWeight && onApplySelfWeightUDL) {
      const newAreaM2 = suggestedArea / 10000;
      const newWeightDensity = (mat.densityKgM3 * 9.81) / 1000;
      const newSwKnm = Number((newAreaM2 * newWeightDensity).toFixed(3));
      onApplySelfWeightUDL(newSwKnm);
    }
  };

  const handleSelfWeightToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    onToggleSelfWeight(checked);
    if (onApplySelfWeightUDL) {
      onApplySelfWeightUDL(checked ? selfWeightKnm : 0);
    }
  };

  const handleAreaChange = (val: number) => {
    const validArea = Math.max(1, val);
    if (onChangeSectionAreaCm2) onChangeSectionAreaCm2(validArea);
    if (includeSelfWeight && onApplySelfWeightUDL) {
      const newAreaM2 = validArea / 10000;
      const newSwKnm = Number((newAreaM2 * weightDensityKnm3).toFixed(3));
      onApplySelfWeightUDL(newSwKnm);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-amber-600 text-white shadow-md shadow-amber-600/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Material Selector & Beam Self-Weight</span>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Auto E-Modulus & Density
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select standard engineering material (Steel, Concrete, Timber, Aluminum) to automatically populate E & ρ values.
            </p>
          </div>
        </div>

        {/* Self-Weight Active Checkbox */}
        <label className="flex items-center gap-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3 py-2 rounded-xl cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/40 transition">
          <input
            type="checkbox"
            checked={includeSelfWeight}
            onChange={handleSelfWeightToggle}
            className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
          />
          <div className="text-xs">
            <span className="font-bold text-amber-900 dark:text-amber-200 block">
              Include Self-Weight UDL
            </span>
            <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400">
              {includeSelfWeight ? `+${selfWeightKnm} kN/m active` : 'Off'}
            </span>
          </div>
        </label>
      </div>

      {/* Material Preset Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {MATERIAL_PRESETS.map((mat) => {
          const isSelected = selectedMaterial.id === mat.id;
          return (
            <button
              key={mat.id}
              type="button"
              onClick={() => handlePresetClick(mat)}
              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-2 cursor-pointer ${
                isSelected
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 ring-2 ring-amber-500/30 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {mat.category}
                </span>
                {isSelected && <Check className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
              </div>

              <div>
                <div className="font-bold text-xs line-clamp-1">{mat.name}</div>
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  E = {mat.youngsModulusGPa} GPa
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Material Properties & Cross Section Area Editor */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
          <span className="text-[10px] uppercase font-semibold text-slate-500 block">
            Elastic Modulus (E)
          </span>
          <div className="text-base font-black font-mono text-indigo-600 dark:text-indigo-400">
            {selectedMaterial.youngsModulusGPa} GPa
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">
            Auto-populated stiffness value for deflection calculations.
          </p>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
          <span className="text-[10px] uppercase font-semibold text-slate-500 block">
            Density (ρ)
          </span>
          <div className="text-base font-black font-mono text-amber-600 dark:text-amber-400">
            {selectedMaterial.densityKgM3} kg/m³
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">
            Unit weight = {weightDensityKnm3.toFixed(2)} kN/m³.
          </p>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
          <span className="text-[10px] uppercase font-semibold text-slate-500 block">
            Cross-Section Area (A)
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <input
              type="number"
              min="1"
              max="5000"
              value={sectionAreaCm2}
              onChange={(e) => handleAreaChange(parseFloat(e.target.value) || 1)}
              className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-0.5 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
            <span className="text-xs font-mono text-slate-400">cm²</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">
            ({(areaM2).toFixed(4)} m²)
          </p>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
          <span className="text-[10px] uppercase font-semibold text-slate-500 block">
            Self-Weight UDL
          </span>
          <div className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
            {selfWeightKnm} kN/m
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">
            Total self-weight = {totalSelfWeightKn} kN across {beamLength}m span.
          </p>
        </div>
      </div>
    </div>
  );
};
