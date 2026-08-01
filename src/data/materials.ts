export interface MaterialPreset {
  id: string;
  name: string;
  category: 'steel' | 'concrete' | 'timber' | 'aluminum' | 'custom';
  youngsModulusGPa: number; // Young's modulus E in GPa
  densityKgM3: number;       // Density in kg/m³
  yieldStrengthMPa: number;  // Yield / compressive strength in MPa
  poissonsRatio: number;
  description: string;
  color: string;
}

export const MATERIAL_PRESETS: MaterialPreset[] = [
  {
    id: 'structural-steel',
    name: 'Structural Steel (S275 / A36)',
    category: 'steel',
    youngsModulusGPa: 200,
    densityKgM3: 7850,
    yieldStrengthMPa: 275,
    poissonsRatio: 0.30,
    description: 'High elasticity & strength, standard structural steel for frames & I-beams.',
    color: 'bg-slate-700 text-slate-100 border-slate-600',
  },
  {
    id: 'high-strength-steel',
    name: 'High Strength Steel (S355 / Grade 50)',
    category: 'steel',
    youngsModulusGPa: 210,
    densityKgM3: 7850,
    yieldStrengthMPa: 355,
    poissonsRatio: 0.30,
    description: 'Heavy industrial structural steel for high-rise buildings & bridges.',
    color: 'bg-indigo-900 text-indigo-100 border-indigo-700',
  },
  {
    id: 'reinforced-concrete',
    name: 'Reinforced Concrete (C30/37)',
    category: 'concrete',
    youngsModulusGPa: 30,
    densityKgM3: 2500,
    yieldStrengthMPa: 30,
    poissonsRatio: 0.20,
    description: 'Heavy self-weight, moderate E-modulus, standard for cast-in-place floor slabs.',
    color: 'bg-stone-600 text-stone-100 border-stone-500',
  },
  {
    id: 'structural-timber',
    name: 'Structural Timber (C24 Softwood)',
    category: 'timber',
    youngsModulusGPa: 11,
    densityKgM3: 500,
    yieldStrengthMPa: 24,
    poissonsRatio: 0.35,
    description: 'Lightweight natural material with lower E-modulus, popular for roof joists & residential frames.',
    color: 'bg-amber-800 text-amber-100 border-amber-700',
  },
  {
    id: 'glulam-timber',
    name: 'Glued Laminated Timber (GL28h)',
    category: 'timber',
    youngsModulusGPa: 12.6,
    densityKgM3: 550,
    yieldStrengthMPa: 28,
    poissonsRatio: 0.35,
    description: 'Engineered timber product with higher stiffness & consistent grain strength.',
    color: 'bg-amber-900 text-amber-100 border-amber-800',
  },
  {
    id: 'structural-aluminum',
    name: 'Structural Aluminum (6061-T6)',
    category: 'aluminum',
    youngsModulusGPa: 70,
    densityKgM3: 2700,
    yieldStrengthMPa: 240,
    poissonsRatio: 0.33,
    description: 'Lightweight corrosion-resistant metal, ~1/3 density of steel.',
    color: 'bg-cyan-800 text-cyan-100 border-cyan-700',
  },
];
