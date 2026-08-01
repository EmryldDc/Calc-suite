export type SupportType = 'simply-supported' | 'cantilever';
export type LoadType = 'dead' | 'live';
export type LoadCombinationMode = 'sls-unfactored' | 'uls-eurocode' | 'uls-lrfd' | 'custom';

export interface LoadCombinationFactors {
  deadFactor: number; // gamma_G or 1.2/1.35
  liveFactor: number; // gamma_Q or 1.6/1.5
}

export interface PointLoad {
  id: string;
  magnitude: number; // in kN (positive downwards)
  position: number;  // in meters from x=0
  loadType?: LoadType;
}

export interface UDL {
  id: string;
  magnitude: number; // in kN/m (positive downwards)
  startPos: number;  // in meters
  endPos: number;    // in meters
  loadType?: LoadType;
}

export interface BeamConfig {
  length: number;           // Beam span in meters
  supportType: SupportType; // 'simply-supported' or 'cantilever'
  pointLoads: PointLoad[];
  udls: UDL[];
  combinationMode?: LoadCombinationMode;
  customFactors?: LoadCombinationFactors;
}

export interface Reactions {
  Ra: number; // Vertical reaction at A (x=0) in kN
  Rb: number; // Vertical reaction at B (x=L) in kN (0 for cantilever)
  Ma: number; // Fixed moment reaction at A (x=0) in kN·m (0 for simply supported)
}

export interface BeamDataPoint {
  x: number;       // Position along beam (m)
  shear: number;   // Shear force V (kN)
  moment: number;  // Bending moment M (kN·m)
  isStation?: boolean;
  label?: string;
}

export interface StationResult {
  x: number;
  shear: number;
  moment: number;
  description: string;
}

export interface AnalysisResult {
  reactions: Reactions;
  dataPoints: BeamDataPoint[];
  maxPositiveShear: { value: number; location: number };
  maxNegativeShear: { value: number; location: number };
  maxShearAbs: { value: number; location: number };
  maxShear: { value: number; location: number };
  maxBendingMoment: { value: number; location: number };
  minBendingMoment: { value: number; location: number };
  maxMomentAbs: { value: number; location: number };
  maxMoment: { value: number; location: number };
  zeroShearPoints: number[];
  stations: StationResult[];
  isEquilibriumValid: boolean;
  totalVerticalLoad: number;
}

export interface SavedCase {
  id: string;
  title: string;
  date: string;
  config: BeamConfig;
}

// Deflection Analysis Types
export interface MaterialProps {
  youngsModulusE: number;  // in GPa (e.g. 200 for Structural Steel, 25 for Concrete)
  momentOfInertiaI: number; // in cm^4 (e.g. 10000 cm^4)
}

export interface DeflectionPoint {
  x: number;             // position along beam in meters
  deflectionMm: number;  // deflection in mm (positive downward)
  slopeRad: number;      // slope theta in radians
  slopeDeg: number;      // slope in degrees
}

export interface DeflectionAnalysisResult {
  points: DeflectionPoint[];
  maxDeflectionMm: number;
  maxDeflectionLocation: number;
  maxSlopeRad: number;
  maxSlopeDeg: number;
  flexuralRigidityEI: number; // in kN·m²
  allowableDeflectionL250: number; // in mm
  allowableDeflectionL360: number; // in mm
  isWithinL250: boolean;
  isWithinL360: boolean;
}

// Unit Converter Types
export type UnitCategory = 'force' | 'stress' | 'length' | 'area' | 'volume' | 'moment';

export interface UnitDefinition {
  id: string;
  name: string;
  symbol: string;
  toBaseFactor: number; // Factor to convert to base unit
  description?: string;
}

// Preset Load Scenarios
export interface PresetScenario {
  id: string;
  name: string;
  description: string;
  config: BeamConfig;
}
