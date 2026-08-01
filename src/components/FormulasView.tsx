import React, { useState } from 'react';
import { Search, BookOpen, Calculator, HelpCircle, Check, Copy } from 'lucide-react';

interface FormulaCard {
  id: string;
  category: 'simply-supported' | 'cantilever' | 'general' | 'deflection';
  title: string;
  formula: string;
  description: string;
  variables: { name: string; symbol: string; unit: string }[];
  example?: string;
}

const FORMULAS_DATA: FormulaCard[] = [
  {
    id: 'ss-center-load',
    category: 'simply-supported',
    title: 'Simply Supported Beam - Midspan Point Load',
    formula: 'R_A = R_B = P/2  |  V_max = P/2  |  M_max = (P · L) / 4',
    description: 'Concentrated load P applied at exact center (x = L/2) of a simply supported span L.',
    variables: [
      { name: 'Concentrated Point Load', symbol: 'P', unit: 'kN' },
      { name: 'Span Length', symbol: 'L', unit: 'm' },
      { name: 'Maximum Bending Moment', symbol: 'M_max', unit: 'kN·m' },
      { name: 'Maximum Shear Force', symbol: 'V_max', unit: 'kN' },
    ],
    example: 'For P = 40 kN, L = 6m: R_A = 20 kN, M_max = (40 × 6) / 4 = 60 kN·m',
  },
  {
    id: 'ss-full-udl',
    category: 'simply-supported',
    title: 'Simply Supported Beam - Full Uniform Load (UDL)',
    formula: 'R_A = R_B = (w · L) / 2  |  V_max = (w · L) / 2  |  M_max = (w · L²) / 8',
    description: 'Uniformly distributed load w over entire span length L. Moment diagram forms a smooth parabolic curve.',
    variables: [
      { name: 'Uniform Distributed Load', symbol: 'w', unit: 'kN/m' },
      { name: 'Span Length', symbol: 'L', unit: 'm' },
      { name: 'Midspan Bending Moment', symbol: 'M_max', unit: 'kN·m' },
    ],
    example: 'For w = 15 kN/m, L = 8m: R_A = 60 kN, M_max = (15 × 8²) / 8 = 120 kN·m',
  },
  {
    id: 'ss-eccentric-load',
    category: 'simply-supported',
    title: 'Simply Supported Beam - Point Load at Distance a',
    formula: 'R_A = (P · b) / L  |  R_B = (P · a) / L  |  M_max = (P · a · b) / L',
    description: 'Point load P located at distance a from left support A and b from right support B (where a + b = L).',
    variables: [
      { name: 'Point Load', symbol: 'P', unit: 'kN' },
      { name: 'Distance from A', symbol: 'a', unit: 'm' },
      { name: 'Distance from B', symbol: 'b', unit: 'm' },
    ],
  },
  {
    id: 'cantilever-end-load',
    category: 'cantilever',
    title: 'Cantilever Beam - End Concentrated Load',
    formula: 'R_A = P  |  M_A = P · L  |  V(x) = P  |  M(x) = -P · (L - x)',
    description: 'Fixed support at x = 0 with point load P at the free end x = L. Maximum hogging moment occurs at fixed support A.',
    variables: [
      { name: 'End Point Load', symbol: 'P', unit: 'kN' },
      { name: 'Cantilever Span', symbol: 'L', unit: 'm' },
      { name: 'Fixed Moment Reaction', symbol: 'M_A', unit: 'kN·m' },
    ],
    example: 'For P = 25 kN, L = 4m: R_A = 25 kN, M_A = 25 × 4 = 100 kN·m (Hogging)',
  },
  {
    id: 'cantilever-udl',
    category: 'cantilever',
    title: 'Cantilever Beam - Full Uniform Load (UDL)',
    formula: 'R_A = w · L  |  M_A = (w · L²) / 2  |  V(x) = w · (L - x)',
    description: 'Uniformly distributed load w over full cantilever length L. Moment varies quadratically to zero at free end.',
    variables: [
      { name: 'Uniform Load', symbol: 'w', unit: 'kN/m' },
      { name: 'Cantilever Span', symbol: 'L', unit: 'm' },
      { name: 'Support Moment Reaction', symbol: 'M_A', unit: 'kN·m' },
    ],
  },
  {
    id: 'moment-force',
    category: 'general',
    title: 'Bending Moment & Torque Definition',
    formula: 'M = F · d',
    description: 'Moment equals perpendicular force magnitude F multiplied by perpendicular lever arm distance d.',
    variables: [
      { name: 'Moment', symbol: 'M', unit: 'N·m / kN·m' },
      { name: 'Applied Force', symbol: 'F', unit: 'N / kN' },
      { name: 'Lever Arm Distance', symbol: 'd', unit: 'm' },
    ],
  },
  {
    id: 'axial-stress',
    category: 'general',
    title: 'Direct Normal Stress Formula',
    formula: 'σ = F / A',
    description: 'Normal compressive or tensile stress σ equals axial force F divided by cross-sectional area A.',
    variables: [
      { name: 'Normal Stress', symbol: 'σ', unit: 'N/mm² (MPa)' },
      { name: 'Axial Load', symbol: 'F', unit: 'N / kN' },
      { name: 'Cross-Section Area', symbol: 'A', unit: 'mm² / m²' },
    ],
  },
  {
    id: 'shear-stress',
    category: 'general',
    title: 'Average Direct Shear Stress',
    formula: 'τ = V / A',
    description: 'Average shear stress τ equals vertical shear force V divided by shear area A.',
    variables: [
      { name: 'Shear Stress', symbol: 'τ', unit: 'N/mm² (MPa)' },
      { name: 'Shear Force', symbol: 'V', unit: 'kN' },
      { name: 'Shear Area', symbol: 'A', unit: 'mm²' },
    ],
  },
  {
    id: 'flexural-bending-stress',
    category: 'general',
    title: 'Flexural Bending Stress Equation (Euler-Bernoulli)',
    formula: 'σ = (M · y) / I = M / Z',
    description: 'Bending stress σ at distance y from neutral axis. Z = I / y is the elastic section modulus.',
    variables: [
      { name: 'Bending Stress', symbol: 'σ', unit: 'N/mm² (MPa)' },
      { name: 'Bending Moment', symbol: 'M', unit: 'N·mm' },
      { name: 'Second Moment of Area', symbol: 'I', unit: 'mm⁴' },
      { name: 'Elastic Section Modulus', symbol: 'Z', unit: 'mm³' },
    ],
  },
  {
    id: 'deflection-ss-udl',
    category: 'deflection',
    title: 'Max Deflection - Simply Supported Full UDL',
    formula: 'δ_max = (5 · w · L⁴) / (384 · E · I)',
    description: 'Maximum midspan elastic deflection δ for a simply supported beam with full uniform load w.',
    variables: [
      { name: 'Max Deflection', symbol: 'δ_max', unit: 'mm' },
      { name: 'Modulus of Elasticity', symbol: 'E', unit: 'GPa' },
      { name: 'Moment of Inertia', symbol: 'I', unit: 'mm⁴' },
    ],
  },
];

export const FormulasView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Quick Playground Calculators State
  const [calcF, setCalcF] = useState<number>(150); // kN
  const [calcA, setCalcA] = useState<number>(500); // cm²
  const [calcD, setCalcD] = useState<number>(4.5); // m

  const filteredFormulas = FORMULAS_DATA.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.formula.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCopyFormula = (id: string, formula: string) => {
    navigator.clipboard.writeText(formula);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Playground calculated values
  const playMoment = (calcF * calcD).toFixed(2); // kN·m
  const areaMM2 = calcA * 100; // cm² to mm²
  const forceN = calcF * 1000; // kN to N
  const playStress = (areaMM2 > 0 ? forceN / areaMM2 : 0).toFixed(2); // MPa (N/mm²)

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Search & Filter Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Structural Engineering Formula Library
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search formulas (e.g., M = F*d, UDL)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { id: 'all', label: 'All Formulas' },
            { id: 'simply-supported', label: 'Simply Supported Beams' },
            { id: 'cantilever', label: 'Cantilever Beams' },
            { id: 'general', label: 'General Mechanics (M, σ, τ)' },
            { id: 'deflection', label: 'Beam Deflection' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Quick Formula Playground */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-900 border border-blue-800 rounded-xl p-5 text-white shadow-lg space-y-4">
        <div className="flex items-center gap-2 border-b border-blue-800/80 pb-3">
          <Calculator className="w-5 h-5 text-blue-400" />
          <h3 className="text-base font-bold text-blue-100">
            Interactive Structural Mechanics Playground
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-blue-200 mb-1">
              Applied Force F (kN)
            </label>
            <input
              type="number"
              value={calcF}
              onChange={(e) => setCalcF(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-800/90 border border-blue-700/60 rounded px-3 py-2 font-mono text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-blue-200 mb-1">
              Lever Arm Distance d (m)
            </label>
            <input
              type="number"
              step="0.1"
              value={calcD}
              onChange={(e) => setCalcD(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-800/90 border border-blue-700/60 rounded px-3 py-2 font-mono text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-blue-200 mb-1">
              Cross-Section Area A (cm²)
            </label>
            <input
              type="number"
              value={calcA}
              onChange={(e) => setCalcA(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-800/90 border border-blue-700/60 rounded px-3 py-2 font-mono text-sm text-white"
            />
          </div>
        </div>

        {/* Live Formula Outputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="bg-slate-800/80 border border-blue-700/40 rounded-lg p-3 flex justify-between items-center font-mono">
            <div>
              <div className="text-[10px] text-blue-300 font-bold uppercase">Bending Moment (M = F · d)</div>
              <div className="text-xs text-slate-400">{calcF} kN × {calcD} m</div>
            </div>
            <div className="text-xl font-bold text-emerald-400">{playMoment} kN·m</div>
          </div>

          <div className="bg-slate-800/80 border border-blue-700/40 rounded-lg p-3 flex justify-between items-center font-mono">
            <div>
              <div className="text-[10px] text-blue-300 font-bold uppercase">Direct Stress (σ = F / A)</div>
              <div className="text-xs text-slate-400">{calcF * 1000} N / {areaMM2} mm²</div>
            </div>
            <div className="text-xl font-bold text-blue-400">{playStress} N/mm² (MPa)</div>
          </div>
        </div>
      </div>

      {/* Formula Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredFormulas.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
                <button
                  onClick={() => handleCopyFormula(item.id, item.formula)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition"
                  title="Copy formula text"
                >
                  {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              {/* Formula Badge */}
              <div className="bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-lg p-3 font-mono text-sm font-bold text-blue-700 dark:text-blue-300 break-all text-center">
                {item.formula}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Variable definitions */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1.5 text-xs">
              <span className="font-bold text-[10px] uppercase text-slate-400 tracking-wider">
                Variable Legend:
              </span>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px]">
                {item.variables.map((v, idx) => (
                  <div key={idx} className="flex justify-between text-slate-700 dark:text-slate-300">
                    <span className="text-slate-500 dark:text-slate-400">{v.symbol}:</span>
                    <span className="truncate">{v.name} ({v.unit})</span>
                  </div>
                ))}
              </div>

              {item.example && (
                <div className="mt-2 bg-blue-50/70 dark:bg-blue-950/30 p-2 rounded text-[11px] font-mono text-blue-800 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40">
                  <strong>Example:</strong> {item.example}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
