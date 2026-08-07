import React, { useState, useEffect } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { SkeletonScreen } from './SkeletonScreen';
import { BeamVisualizer } from './BeamVisualizer';
import { Beam3DVisualizer } from './Beam3DVisualizer';
import { LoadAlertsPanel } from './LoadAlertsPanel';
import { LoadInputs } from './LoadInputs';
import { ShearForceView } from './ShearForceView';
import { BendingMomentView } from './BendingMomentView';
import { RecentCalculations } from './RecentCalculations';
import { UnitConversionLogSection } from './UnitConversionLogSection';
import { TheoreticalLoadSolver } from './TheoreticalLoadSolver';
import { BeamProbeSlider } from './BeamProbeSlider';
import { InteractiveLoadSliders } from './InteractiveLoadSliders';
import { BeamStressVisualizer } from './BeamStressVisualizer';
import { AIStructuralAdvisor } from './AIStructuralAdvisor';
import { SectionLibraryModal } from './SectionLibraryModal';
import { LoadCaseComparatorView } from './LoadCaseComparatorView';
import { LoadCombinationSelector } from './LoadCombinationSelector';
import { EngineeringWidgetsHub } from './EngineeringWidgetsHub';
import { SteelSection, STEEL_SECTIONS } from '../data/steelSections';
import { MaterialPreset, MATERIAL_PRESETS } from '../data/materials';
import { PRESET_SCENARIOS } from '../utils/beamAnalysis';
import { FileText, Download, Save, RefreshCw, CheckCircle2, ShieldAlert, Sparkles, Layers, Box, Monitor } from 'lucide-react';
import { exportToPDF, exportToCSV } from '../utils/exportUtils';

import { NavTab } from './Sidebar';
import { Columns, Network, Landmark, ArrowUpDown, ArrowRight } from 'lucide-react';

interface DashboardViewProps {
  config: BeamConfig;
  result: AnalysisResult;
  onChangeConfig: (newConfig: BeamConfig) => void;
  onReset: () => void;
  onOpenSavedModal: () => void;
  selectedX: number | null;
  onSelectPosition: (x: number) => void;
  onNavigateToConverter?: () => void;
  onNavigateToSummary?: () => void;
  onNavigateToSolver?: () => void;
  onNavigateToTab?: (tab: NavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  config,
  result,
  onChangeConfig,
  onReset,
  onOpenSavedModal,
  selectedX,
  onSelectPosition,
  onNavigateToConverter,
  onNavigateToSummary,
  onNavigateToSolver,
  onNavigateToTab,
}) => {
  const [isSectionModalOpen, setIsSectionModalOpen] = useState<boolean>(false);
  const [selectedSteelSection, setSelectedSteelSection] = useState<SteelSection | null>(STEEL_SECTIONS[0]);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => {
      setIsCalculating(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [config]);

  // Material & Self Weight state
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialPreset>(MATERIAL_PRESETS[0]);
  const [includeSelfWeight, setIncludeSelfWeight] = useState<boolean>(() =>
    config.udls.some((u) => u.id === 'self-weight-udl')
  );
  const [sectionAreaCm2, setSectionAreaCm2] = useState<number>(60);

  const currentProbedX = selectedX !== null ? selectedX : Number((config.length / 2).toFixed(2));
  
  // Find probed moment
  const activePoint = result.dataPoints.reduce(
    (prev, curr) => (Math.abs(curr.x - currentProbedX) < Math.abs(prev.x - currentProbedX) ? curr : prev),
    result.dataPoints[0] || { x: currentProbedX, shear: 0, moment: 0 }
  );

  const handleApplySelfWeight = (selfWeightKnM: number) => {
    // Add, update, or remove self weight UDL
    const existingIndex = config.udls.findIndex((u) => u.id === 'self-weight-udl');
    let updatedUdls = [...config.udls];

    if (selfWeightKnM > 0) {
      const swUdl = {
        id: 'self-weight-udl',
        magnitude: Number(selfWeightKnM.toFixed(3)),
        startPos: 0,
        endPos: config.length,
      };
      if (existingIndex >= 0) {
        updatedUdls[existingIndex] = swUdl;
      } else {
        updatedUdls.push(swUdl);
      }
    } else {
      updatedUdls = updatedUdls.filter((u) => u.id !== 'self-weight-udl');
    }

    onChangeConfig({
      ...config,
      udls: updatedUdls,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
            {result.isEquilibriumValid ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Statics Equilibrium Satisfied (∑F_y = 0)</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                <span>Equilibrium Verification Pending</span>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {onNavigateToSolver && (
            <button
              onClick={onNavigateToSolver}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white font-bold rounded-lg transition shadow-md cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Question Solver</span>
            </button>
          )}

          <button
            onClick={() => setIsSectionModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold rounded-lg transition"
          >
            <Box className="w-3.5 h-3.5 text-indigo-500" />
            <span>Steel Section Library ({selectedSteelSection?.name || 'Select'})</span>
          </button>

          <button
            onClick={onOpenSavedModal}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-lg transition"
          >
            <Save className="w-3.5 h-3.5 text-blue-500" />
            <span>Save / Load Cases</span>
          </button>

          <button
            onClick={() => exportToCSV(config, result)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-lg transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            <span>Export CSV</span>
          </button>

          {onNavigateToSummary && (
            <button
              onClick={onNavigateToSummary}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition shadow-sm cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Executive Summary</span>
            </button>
          )}

          <button
            onClick={() => exportToPDF(config, result)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Quick Scenario Preset Chips */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 pr-2 border-r border-slate-200 dark:border-slate-800">
          <Layers className="w-4 h-4 text-indigo-500" />
          <span>Quick Load Scenarios:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_SCENARIOS.map((scenario) => (
            <button
              key={scenario.id}
              onClick={() => onChangeConfig(scenario.config)}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition"
              title={scenario.description}
            >
              {scenario.name}
            </button>
          ))}
        </div>
      </div>

      {/* Structural Elements & 3D Interactive Launch Hub */}
      {onNavigateToTab && (
        <div className="p-5 rounded-3xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div>
              <span className="text-[10px] font-mono font-black uppercase text-amber-400 tracking-wider">
                Specialized Structural Engineering Suite
              </span>
              <h3 className="text-sm font-extrabold text-white mt-0.5">
                3D Elements, Foundation Footings & Truss Engines
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full">
              Full EC2 / AISC Solvers
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* 1. Footings */}
            <button
              onClick={() => onNavigateToTab('footings')}
              className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-amber-950/60 border border-slate-700/80 hover:border-amber-500/60 text-left transition group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Landmark className="w-4 h-4" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-1 transition" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 group-hover:text-amber-300">
                  Foundation Footings
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Pad bearing & 3D soil mesh
                </p>
              </div>
            </button>

            {/* 2. Columns */}
            <button
              onClick={() => onNavigateToTab('columns')}
              className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-blue-950/60 border border-slate-700/80 hover:border-blue-500/60 text-left transition group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  <Columns className="w-4 h-4" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-1 transition" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 group-hover:text-blue-300">
                  Columns & 3D Buckling
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Euler P_cr & interaction
                </p>
              </div>
            </button>

            {/* 3. Trusses */}
            <button
              onClick={() => onNavigateToTab('trusses')}
              className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-indigo-950/60 border border-slate-700/80 hover:border-indigo-500/60 text-left transition group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  <Network className="w-4 h-4" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 group-hover:text-indigo-300">
                  Truss & 3D Space Frame
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Joint statics & axial bars
                </p>
              </div>
            </button>

            {/* 4. Slabs */}
            <button
              onClick={() => onNavigateToTab('slabs')}
              className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-emerald-950/60 border border-slate-700/80 hover:border-emerald-500/60 text-left transition group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Layers className="w-4 h-4" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 group-hover:text-emerald-300">
                  RC Slab & 3D Rebar
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Mesh spacing & lever arm
                </p>
              </div>
            </button>

            {/* 5. Axial */}
            <button
              onClick={() => onNavigateToTab('axial')}
              className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-sky-950/60 border border-slate-700/80 hover:border-sky-500/60 text-left transition group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
                  <ArrowUpDown className="w-4 h-4" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-1 transition" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 group-hover:text-sky-300">
                  Axial Forces & AFD
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Combined stress & elongation
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Real-Time Structural Load Alerts System */}
      <LoadAlertsPanel
        config={config}
        result={result}
        selectedSection={selectedSteelSection}
      />

      {/* Interactive Engineering Widgets Hub */}
      <EngineeringWidgetsHub
        config={config}
        result={result}
        onChangeConfig={onChangeConfig}
        onNavigateToConverter={onNavigateToConverter}
        onNavigateToSolver={onNavigateToSolver}
      />

      {/* Gemini AI Structural Advisor */}
      <AIStructuralAdvisor
        config={config}
        result={result}
        selectedSection={selectedSteelSection}
      />

      {/* Recent Calculations Section (Firestore DB) */}
      <RecentCalculations
        onLoadCase={onChangeConfig}
        onOpenSavedModal={onOpenSavedModal}
        currentConfig={config}
      />

      {/* Session Unit Conversions Log Section */}
      <UnitConversionLogSection onNavigateToConverter={onNavigateToConverter} />

      {/* Dynamic Visual Load Position Sliders */}
      <InteractiveLoadSliders
        config={config}
        onChangeConfig={onChangeConfig}
      />

      {/* 2D Beam Physical Visualizer */}
      <BeamVisualizer
        config={config}
        result={result}
        selectedX={selectedX}
        onSelectPosition={onSelectPosition}
      />

      {/* 3D Premium Extruded Beam Visualizer */}
      <Beam3DVisualizer
        config={config}
        result={result}
      />

      {/* Interactive Beam Station Probe Slider */}
      <BeamProbeSlider
        config={config}
        result={result}
        selectedX={selectedX}
        onSelectPosition={onSelectPosition}
      />

      {/* Section Stress Visualizer (σ = My / I) for Probed Station */}
      <BeamStressVisualizer
        momentNm={activePoint.moment}
        selectedX={currentProbedX}
      />

      {/* Multi Load Case & Envelope Comparator */}
      <LoadCaseComparatorView
        currentConfig={config}
        currentResult={result}
      />

      {/* Theoretical Load Solving & Statics Derivation */}
      <TheoreticalLoadSolver config={config} result={result} />

      {/* Active Load Combination Mode & Safety Factors */}
      <LoadCombinationSelector
        config={config}
        onChangeConfig={onChangeConfig}
      />

      {/* Load Configurator Controls with Material & Self-Weight Engine */}
      <LoadInputs
        config={config}
        onChange={onChangeConfig}
        onReset={onReset}
        selectedMaterial={selectedMaterial}
        onSelectMaterial={(mat) => setSelectedMaterial(mat)}
        includeSelfWeight={includeSelfWeight}
        onToggleSelfWeight={(enabled) => setIncludeSelfWeight(enabled)}
        sectionAreaCm2={sectionAreaCm2}
        onChangeSectionAreaCm2={(area) => setSectionAreaCm2(area)}
        onApplySelfWeightUDL={handleApplySelfWeight}
      />

      {/* Direct Overview Diagram Tabs (Stacked Shear & Bending Views) */}
      <div className="space-y-6 border-t border-slate-200 dark:border-slate-800 pt-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <span>Structural Analysis Overview (SFD & BMD)</span>
        </h3>

        <ShearForceView
          config={config}
          result={result}
          selectedX={selectedX}
          onSelectPosition={onSelectPosition}
        />

        <BendingMomentView
          config={config}
          result={result}
          selectedX={selectedX}
          onSelectPosition={onSelectPosition}
        />
      </div>

      {/* Section Library Modal */}
      <SectionLibraryModal
        isOpen={isSectionModalOpen}
        onClose={() => setIsSectionModalOpen(false)}
        selectedSection={selectedSteelSection}
        onSelectSection={(sec) => setSelectedSteelSection(sec)}
        onApplySelfWeight={handleApplySelfWeight}
      />
    </div>
  );
};

