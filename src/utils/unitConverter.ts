import { UnitCategory, UnitDefinition } from '../types/engineering';

export interface UnitCategoryConfig {
  id: UnitCategory;
  name: string;
  iconName: string;
  baseUnit: string;
  description: string;
  notes: string[];
  units: UnitDefinition[];
}

export const UNIT_CATEGORIES: Record<UnitCategory, UnitCategoryConfig> = {
  force: {
    id: 'force',
    name: 'Force',
    iconName: 'Zap',
    baseUnit: 'N',
    description: 'Mechanical force and axial load units',
    notes: [
      '1 kN = 1,000 N = 10³ N',
      '1 MN = 1,000,000 N = 10⁶ N',
      '1 lbf (Pound-force) ≈ 4.44822 N',
      '1 kip (Kilo-pound) = 1,000 lbf ≈ 4.44822 kN',
      '1 kgf (Kilogram-force) ≈ 9.80665 N',
    ],
    units: [
      { id: 'N', name: 'Newton', symbol: 'N', toBaseFactor: 1 },
      { id: 'kN', name: 'Kilonewton', symbol: 'kN', toBaseFactor: 1e3 },
      { id: 'MN', name: 'Meganewton', symbol: 'MN', toBaseFactor: 1e6 },
      { id: 'lbf', name: 'Pound-force', symbol: 'lbf', toBaseFactor: 4.4482216152605 },
      { id: 'kip', name: 'Kip (1000 lbf)', symbol: 'kip', toBaseFactor: 4448.2216152605 },
      { id: 'kgf', name: 'Kilogram-force', symbol: 'kgf', toBaseFactor: 9.80665 },
    ],
  },

  stress: {
    id: 'stress',
    name: 'Stress / Pressure',
    iconName: 'Gauge',
    baseUnit: 'Pa',
    description: 'Structural stress, concrete strength, and soil pressure',
    notes: [
      '1 N/mm² = 1 MPa (Crucial structural equivalence)',
      '1 kN/mm² = 1,000 N/mm² = 1,000 MPa = 1 GPa',
      '1 kN/m² = 0.001 N/mm² = 1 kPa (Soil bearing capacity)',
      '1 psi ≈ 6,894.76 Pa',
      'Example: 2,500 kN/m² = 2.5 N/mm² = 2.5 MPa',
    ],
    units: [
      { id: 'Pa', name: 'Pascal', symbol: 'Pa', toBaseFactor: 1 },
      { id: 'kPa', name: 'Kilopascal', symbol: 'kPa', toBaseFactor: 1e3 },
      { id: 'MPa', name: 'Megapascal', symbol: 'MPa', toBaseFactor: 1e6, description: 'Equivalent to N/mm²' },
      { id: 'GPa', name: 'Gigapascal', symbol: 'GPa', toBaseFactor: 1e9, description: 'Elastic Modulus E' },
      { id: 'N_mm2', name: 'Newton per mm²', symbol: 'N/mm²', toBaseFactor: 1e6, description: '1 N/mm² = 1 MPa' },
      { id: 'kN_mm2', name: 'Kilonewton per mm²', symbol: 'kN/mm²', toBaseFactor: 1e9, description: '1 kN/mm² = 1000 N/mm²' },
      { id: 'kN_m2', name: 'Kilonewton per m²', symbol: 'kN/m²', toBaseFactor: 1e3, description: '1 kN/m² = 0.001 N/mm²' },
      { id: 'psi', name: 'Pounds per sq inch', symbol: 'psi', toBaseFactor: 6894.757293168361 },
      { id: 'ksi', name: 'Kips per sq inch', symbol: 'ksi', toBaseFactor: 6894757.293168361 },
      { id: 'bar', name: 'Bar', symbol: 'bar', toBaseFactor: 1e5 },
    ],
  },

  length: {
    id: 'length',
    name: 'Length',
    iconName: 'Ruler',
    baseUnit: 'm',
    description: 'Linear dimensions, beam spans, and cross-section depth',
    notes: [
      '1 m = 1,000 mm = 100 cm',
      '1 inch = 25.4 mm (Exact)',
      '1 foot = 12 inches = 0.3048 m',
    ],
    units: [
      { id: 'mm', name: 'Millimeter', symbol: 'mm', toBaseFactor: 0.001 },
      { id: 'cm', name: 'Centimeter', symbol: 'cm', toBaseFactor: 0.01 },
      { id: 'm', name: 'Meter', symbol: 'm', toBaseFactor: 1 },
      { id: 'km', name: 'Kilometer', symbol: 'km', toBaseFactor: 1000 },
      { id: 'in', name: 'Inch', symbol: 'in', toBaseFactor: 0.0254 },
      { id: 'ft', name: 'Foot', symbol: 'ft', toBaseFactor: 0.3048 },
      { id: 'yd', name: 'Yard', symbol: 'yd', toBaseFactor: 0.9144 },
    ],
  },

  area: {
    id: 'area',
    name: 'Area',
    iconName: 'Square',
    baseUnit: 'm²',
    description: 'Cross-sectional area and slab dimensions',
    notes: [
      '1 m² = 1,000,000 mm² = 10⁶ mm²',
      '1 cm² = 100 mm²',
      '1 ft² = 144 in² ≈ 0.092903 m²',
    ],
    units: [
      { id: 'mm2', name: 'Square Millimeter', symbol: 'mm²', toBaseFactor: 1e-6 },
      { id: 'cm2', name: 'Square Centimeter', symbol: 'cm²', toBaseFactor: 1e-4 },
      { id: 'm2', name: 'Square Meter', symbol: 'm²', toBaseFactor: 1 },
      { id: 'in2', name: 'Square Inch', symbol: 'in²', toBaseFactor: 0.00064516 },
      { id: 'ft2', name: 'Square Foot', symbol: 'ft²', toBaseFactor: 0.09290304 },
      { id: 'yd2', name: 'Square Yard', symbol: 'yd²', toBaseFactor: 0.83612736 },
    ],
  },

  volume: {
    id: 'volume',
    name: 'Volume',
    iconName: 'Box',
    baseUnit: 'm³',
    description: 'Concrete pour volumes and fluid capacities',
    notes: [
      '1 m³ = 1,000 Liters = 1,000,000,000 mm³',
      '1 Liter = 1 dm³ = 0.001 m³',
      '1 ft³ = 1,728 in³ ≈ 28.3168 Liters',
    ],
    units: [
      { id: 'mm3', name: 'Cubic Millimeter', symbol: 'mm³', toBaseFactor: 1e-9 },
      { id: 'cm3', name: 'Cubic Centimeter', symbol: 'cm³', toBaseFactor: 1e-6 },
      { id: 'm3', name: 'Cubic Meter', symbol: 'm³', toBaseFactor: 1 },
      { id: 'l', name: 'Liter', symbol: 'L', toBaseFactor: 0.001 },
      { id: 'in3', name: 'Cubic Inch', symbol: 'in³', toBaseFactor: 0.000016387064 },
      { id: 'ft3', name: 'Cubic Foot', symbol: 'ft³', toBaseFactor: 0.028316846592 },
      { id: 'gal', name: 'US Gallon', symbol: 'gal', toBaseFactor: 0.003785411784 },
    ],
  },

  moment: {
    id: 'moment',
    name: 'Moment / Torque',
    iconName: 'RotateCw',
    baseUnit: 'N·m',
    description: 'Bending moment and torsional resistance',
    notes: [
      '1 kN·m = 1,000 N·m = 10⁶ N·mm',
      '1 MN·m = 1,000 kN·m',
      '1 lbf·ft ≈ 1.35582 N·m',
      '1 kip·ft = 1,000 lbf·ft ≈ 1.35582 kN·m',
    ],
    units: [
      { id: 'Nm', name: 'Newton Meter', symbol: 'N·m', toBaseFactor: 1 },
      { id: 'kNm', name: 'Kilonewton Meter', symbol: 'kN·m', toBaseFactor: 1e3 },
      { id: 'MNm', name: 'Meganewton Meter', symbol: 'MN·m', toBaseFactor: 1e6 },
      { id: 'lbfft', name: 'Pound-force Foot', symbol: 'lbf·ft', toBaseFactor: 1.3558179483314 },
      { id: 'lbfin', name: 'Pound-force Inch', symbol: 'lbf·in', toBaseFactor: 0.1129848290276 },
      { id: 'kipft', name: 'Kip Foot', symbol: 'kip·ft', toBaseFactor: 1355.8179483314 },
    ],
  },
};

/**
 * Converts a value from one unit to another within the same category.
 */
export function convertUnit(
  categoryKey: UnitCategory,
  value: number,
  fromUnitId: string,
  toUnitId: string
): number {
  const category = UNIT_CATEGORIES[categoryKey];
  if (!category) return value;

  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);

  if (!fromUnit || !toUnit || fromUnit.toBaseFactor === 0 || toUnit.toBaseFactor === 0) {
    return value;
  }

  // Convert to base unit, then convert to target unit
  const baseValue = value * fromUnit.toBaseFactor;
  const convertedValue = baseValue / toUnit.toBaseFactor;

  return convertedValue;
}

/**
 * Formats numbers for engineering precision (supports up to 6 decimal places or scientific notation)
 */
export function formatEngineeringNumber(val: number, precision: number = 4): string {
  if (isNaN(val) || !isFinite(val)) return '0';
  if (val === 0) return '0';

  const absVal = Math.abs(val);
  if (absVal < 0.00001 || absVal >= 1e8) {
    return val.toExponential(4);
  }

  // Round to specified precision decimal places
  const factor = Math.pow(10, precision);
  const rounded = Math.round(val * factor) / factor;
  return rounded.toLocaleString('en-US', {
    maximumFractionDigits: precision,
    minimumFractionDigits: 0,
  });
}
