import {
  BeamConfig,
  AnalysisResult,
  Reactions,
  BeamDataPoint,
  StationResult,
  PresetScenario,
  MaterialProps,
  DeflectionPoint,
  DeflectionAnalysisResult,
  LoadCombinationMode,
  LoadCombinationFactors,
} from '../types/engineering';

/**
 * Returns safety factor multipliers for Dead (G/D) and Live (Q/L) loads.
 */
export function getCombinationFactors(
  mode?: LoadCombinationMode,
  customFactors?: LoadCombinationFactors
): LoadCombinationFactors {
  switch (mode) {
    case 'uls-eurocode':
      return { deadFactor: 1.35, liveFactor: 1.50 };
    case 'uls-lrfd':
      return { deadFactor: 1.20, liveFactor: 1.60 };
    case 'custom':
      return customFactors || { deadFactor: 1.35, liveFactor: 1.50 };
    case 'sls-unfactored':
    default:
      return { deadFactor: 1.0, liveFactor: 1.0 };
  }
}

/**
 * Calculates support reactions, shear forces, and bending moments along a beam.
 */
export function analyzeBeam(config: BeamConfig): AnalysisResult {
  const factors = getCombinationFactors(config.combinationMode, config.customFactors);

  // Apply load combination factors to point loads and UDLs
  const pointLoads = config.pointLoads.map((p) => {
    const factor = p.loadType === 'live' ? factors.liveFactor : factors.deadFactor;
    return { ...p, magnitude: p.magnitude * factor };
  });

  const udls = config.udls.map((u) => {
    const isDead = u.loadType === 'dead' || u.id === 'self-weight-udl';
    const factor = isDead ? factors.deadFactor : factors.liveFactor;
    return { ...u, magnitude: u.magnitude * factor };
  });

  const { length: L, supportType } = config;

  // Validation safety check
  const safeL = Math.max(0.1, L);

  // 1. Calculate total loads & moments about x=0
  let totalPointLoad = 0;
  let momentAboutA = 0; // Clockwise moment about A due to applied loads

  pointLoads.forEach((load) => {
    const validPos = Math.min(Math.max(0, load.position), safeL);
    totalPointLoad += load.magnitude;
    momentAboutA += load.magnitude * validPos;
  });

  let totalUDL = 0;
  udls.forEach((udl) => {
    const start = Math.min(Math.max(0, udl.startPos), safeL);
    const end = Math.min(Math.max(start, udl.endPos), safeL);
    const span = end - start;
    const force = udl.magnitude * span;
    const centroid = start + span / 2;
    totalUDL += force;
    momentAboutA += force * centroid;
  });

  const totalVerticalLoad = totalPointLoad + totalUDL;

  // 2. Compute Reactions
  const reactions: Reactions = { Ra: 0, Rb: 0, Ma: 0 };

  if (supportType === 'simply-supported') {
    reactions.Rb = momentAboutA / safeL;
    reactions.Ra = totalVerticalLoad - reactions.Rb;
    reactions.Ma = 0;
  } else {
    // Cantilever fixed at x=0, free at x=L
    reactions.Ra = totalVerticalLoad;
    reactions.Rb = 0;
    // Counter-clockwise reaction moment at A to resist clockwise load moment
    reactions.Ma = -momentAboutA;
  }

  // 3. Build key station points (Discontinuities & boundary locations)
  const stationSet = new Set<number>();
  stationSet.add(0);
  stationSet.add(safeL);

  pointLoads.forEach((load) => {
    const pos = Math.min(Math.max(0, load.position), safeL);
    stationSet.add(pos);
  });

  udls.forEach((udl) => {
    const start = Math.min(Math.max(0, udl.startPos), safeL);
    const end = Math.min(Math.max(start, udl.endPos), safeL);
    stationSet.add(start);
    stationSet.add(end);
  });

  // Collect sorted unique station positions
  const rawStations = Array.from(stationSet).sort((a, b) => a - b);

  // Helper functions for V(x) and M(x) at any section x
  // side: -1 for left of point, +1 for right of point
  const calculateShearAt = (x: number, side: number = 0): number => {
    let V = reactions.Ra;

    // Point loads
    pointLoads.forEach((load) => {
      const pPos = Math.min(Math.max(0, load.position), safeL);
      if (side < 0) {
        if (pPos < x) V -= load.magnitude;
      } else if (side > 0) {
        if (pPos <= x) V -= load.magnitude;
      } else {
        if (pPos < x) V -= load.magnitude;
        else if (pPos === x) V -= load.magnitude / 2; // average
      }
    });

    // UDLs
    udls.forEach((udl) => {
      const start = Math.min(Math.max(0, udl.startPos), safeL);
      const end = Math.min(Math.max(start, udl.endPos), safeL);
      if (x <= start) {
        // No contribution
      } else if (x >= end) {
        V -= udl.magnitude * (end - start);
      } else {
        V -= udl.magnitude * (x - start);
      }
    });

    return V;
  };

  const calculateMomentAt = (x: number): number => {
    let M = reactions.Ma + reactions.Ra * x;

    // Point loads
    pointLoads.forEach((load) => {
      const pPos = Math.min(Math.max(0, load.position), safeL);
      if (x > pPos) {
        M -= load.magnitude * (x - pPos);
      }
    });

    // UDLs
    udls.forEach((udl) => {
      const start = Math.min(Math.max(0, udl.startPos), safeL);
      const end = Math.min(Math.max(start, udl.endPos), safeL);
      if (x > start) {
        if (x >= end) {
          const force = udl.magnitude * (end - start);
          const centroid = (start + end) / 2;
          M -= force * (x - centroid);
        } else {
          const span = x - start;
          const force = udl.magnitude * span;
          const centroid = start + span / 2;
          M -= force * (x - centroid);
        }
      }
    });

    return M;
  };

  // 4. Find Zero Shear Locations (Internal Max/Min Bending Moment Points)
  const zeroShearPoints: number[] = [];
  const resolution = 180;
  const dx = safeL / resolution;

  let prevV = calculateShearAt(0, 1);
  for (let i = 1; i <= resolution; i++) {
    const x1 = (i - 1) * dx;
    const x2 = i * dx;
    const v1 = calculateShearAt(x1, 1);
    const v2 = calculateShearAt(x2, -1);

    // If sign flips or crosses zero
    if ((v1 > 0 && v2 < 0) || (v1 < 0 && v2 > 0)) {
      // Linear interpolation to find exact root if within UDL
      const zeroX = x1 + (x2 - x1) * (Math.abs(v1) / (Math.abs(v1) + Math.abs(v2)));
      if (zeroX > 0 && zeroX < safeL) {
        zeroShearPoints.push(Number(zeroX.toFixed(4)));
      }
    }
  }

  // 5. Generate complete grid of data points with step jump resolution for point loads
  const samplePoints: { x: number; side: number }[] = [];
  const eps = 0.00001; // Tiny delta to create vertical shear step rendering

  // Combine rawStations, zeroShearPoints, and regular linear sampling
  const allKeyPositions = new Set<number>([...rawStations, ...zeroShearPoints]);
  for (let i = 0; i <= resolution; i++) {
    allKeyPositions.add(Number((i * dx).toFixed(4)));
  }

  const sortedPositions = Array.from(allKeyPositions).sort((a, b) => a - b);

  sortedPositions.forEach((xPos) => {
    // Check if this position has a point load or support reaction
    const isPointLoadPos = pointLoads.some(p => Math.abs(p.position - xPos) < 1e-5);
    const isSupportPos = (xPos === 0 && Math.abs(reactions.Ra) > 1e-4) || 
                         (Math.abs(xPos - safeL) < 1e-5 && Math.abs(reactions.Rb) > 1e-4);

    if ((isPointLoadPos || isSupportPos) && xPos > 0 && xPos < safeL) {
      samplePoints.push({ x: Math.max(0, xPos - eps), side: -1 });
      samplePoints.push({ x: Math.min(safeL, xPos + eps), side: 1 });
    } else if (xPos === 0) {
      samplePoints.push({ x: 0, side: 1 });
    } else if (Math.abs(xPos - safeL) < 1e-5) {
      samplePoints.push({ x: safeL, side: -1 });
    } else {
      samplePoints.push({ x: xPos, side: 0 });
    }
  });

  const dataPoints: BeamDataPoint[] = samplePoints.map((pt) => {
    const V = calculateShearAt(pt.x, pt.side);
    const M = calculateMomentAt(pt.x);
    return {
      x: Number(pt.x.toFixed(3)),
      shear: Number(V.toFixed(3)),
      moment: Number(M.toFixed(3)),
    };
  });

  // 6. Max / Min calculations
  let maxPosV = { value: -Infinity, location: 0 };
  let maxNegV = { value: Infinity, location: 0 };
  let maxAbsV = { value: 0, location: 0 };

  let maxPosM = { value: -Infinity, location: 0 };
  let minNegM = { value: Infinity, location: 0 };
  let maxAbsM = { value: 0, location: 0 };

  dataPoints.forEach((pt) => {
    if (pt.shear > maxPosV.value) maxPosV = { value: pt.shear, location: pt.x };
    if (pt.shear < maxNegV.value) maxNegV = { value: pt.shear, location: pt.x };
    if (Math.abs(pt.shear) > maxAbsV.value) maxAbsV = { value: Math.abs(pt.shear), location: pt.x };

    if (pt.moment > maxPosM.value) maxPosM = { value: pt.moment, location: pt.x };
    if (pt.moment < minNegM.value) minNegM = { value: pt.moment, location: pt.x };
    if (Math.abs(pt.moment) > maxAbsM.value) maxAbsM = { value: Math.abs(pt.moment), location: pt.x };
  });

  // Clean up initial extremes if zero loads
  if (maxPosV.value === -Infinity) maxPosV = { value: 0, location: 0 };
  if (maxNegV.value === Infinity) maxNegV = { value: 0, location: 0 };
  if (maxPosM.value === -Infinity) maxPosM = { value: 0, location: 0 };
  if (minNegM.value === Infinity) minNegM = { value: 0, location: 0 };

  // 7. Generate tabulated key station summaries
  const stations: StationResult[] = rawStations.map((xVal) => {
    const shear = calculateShearAt(xVal, 1);
    const moment = calculateMomentAt(xVal);

    let desc = `Station at x = ${xVal.toFixed(2)}m`;
    if (xVal === 0) {
      desc = supportType === 'simply-supported' ? 'Left Support (Pin A)' : 'Fixed Support (A)';
    } else if (xVal === safeL) {
      desc = supportType === 'simply-supported' ? 'Right Support (Roller B)' : 'Free End (B)';
    } else {
      const pl = pointLoads.find(p => Math.abs(p.position - xVal) < 1e-4);
      const udlStart = udls.find(u => Math.abs(u.startPos - xVal) < 1e-4);
      const udlEnd = udls.find(u => Math.abs(u.endPos - xVal) < 1e-4);

      const notes: string[] = [];
      if (pl) notes.push(`Point Load ${pl.magnitude}kN`);
      if (udlStart) notes.push(`UDL Start (${udlStart.magnitude}kN/m)`);
      if (udlEnd) notes.push(`UDL End`);
      if (notes.length > 0) desc = notes.join(', ');
    }

    return {
      x: Number(xVal.toFixed(2)),
      shear: Number(shear.toFixed(2)),
      moment: Number(moment.toFixed(2)),
      description: desc,
    };
  });

  // Verify equilibrium
  const isEquilibriumValid = Math.abs(reactions.Ra + reactions.Rb - totalVerticalLoad) < 1e-2;

  return {
    reactions: {
      Ra: Number(reactions.Ra.toFixed(2)),
      Rb: Number(reactions.Rb.toFixed(2)),
      Ma: Number(reactions.Ma.toFixed(2)),
    },
    dataPoints,
    maxPositiveShear: { value: Number(maxPosV.value.toFixed(2)), location: maxPosV.location },
    maxNegativeShear: { value: Number(maxNegV.value.toFixed(2)), location: maxNegV.location },
    maxShearAbs: { value: Number(maxAbsV.value.toFixed(2)), location: maxAbsV.location },
    maxShear: { value: Number(maxAbsV.value.toFixed(2)), location: maxAbsV.location },
    maxBendingMoment: { value: Number(maxPosM.value.toFixed(2)), location: maxPosM.location },
    minBendingMoment: { value: Number(minNegM.value.toFixed(2)), location: minNegM.location },
    maxMomentAbs: { value: Number(maxAbsM.value.toFixed(2)), location: maxAbsM.location },
    maxMoment: { value: Number(maxAbsM.value.toFixed(2)), location: maxAbsM.location },
    zeroShearPoints,
    stations,
    isEquilibriumValid,
    totalVerticalLoad: Number(totalVerticalLoad.toFixed(2)),
  };
}

/**
 * Built-in Preset Scenarios for quick engineering testing & demonstration
 */
export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'ss-center-point',
    name: 'Simply Supported - Midspan Point Load',
    description: '10m span with 50 kN concentrated point load at x = 5m',
    config: {
      length: 10,
      supportType: 'simply-supported',
      pointLoads: [{ id: 'p1', magnitude: 50, position: 5 }],
      udls: [],
    },
  },
  {
    id: 'ss-full-udl',
    name: 'Simply Supported - Uniformly Distributed Load',
    description: '8m span with 12 kN/m full-length UDL',
    config: {
      length: 8,
      supportType: 'simply-supported',
      pointLoads: [],
      udls: [{ id: 'u1', magnitude: 12, startPos: 0, endPos: 8 }],
    },
  },
  {
    id: 'ss-combined-load',
    name: 'Simply Supported - Combined Point & UDL',
    description: '12m span with partial 15 kN/m UDL (x=2m to 8m) and 30 kN load at x=9m',
    config: {
      length: 12,
      supportType: 'simply-supported',
      pointLoads: [{ id: 'p1', magnitude: 30, position: 9 }],
      udls: [{ id: 'u1', magnitude: 15, startPos: 2, endPos: 8 }],
    },
  },
  {
    id: 'cantilever-end-load',
    name: 'Cantilever - End Concentrated Load',
    description: '5m cantilever beam with 25 kN point load at the free tip x = 5m',
    config: {
      length: 5,
      supportType: 'cantilever',
      pointLoads: [{ id: 'p1', magnitude: 25, position: 5 }],
      udls: [],
    },
  },
  {
    id: 'cantilever-udl',
    name: 'Cantilever - Full Uniform Load',
    description: '6m cantilever beam with 10 kN/m uniform load over full span',
    config: {
      length: 6,
      supportType: 'cantilever',
      pointLoads: [],
      udls: [{ id: 'u1', magnitude: 10, startPos: 0, endPos: 6 }],
    },
  },
];

/**
  * Calculates the elastic curve elastic deflection y(x) and slope theta(x) along the beam
  * using double numerical integration of bending moment M(x) / EI.
  */
export function calculateDeflection(
  config: BeamConfig,
  material: MaterialProps,
  numPoints: number = 250
): DeflectionAnalysisResult {
  const factors = getCombinationFactors(config.combinationMode, config.customFactors);

  const pointLoads = config.pointLoads.map((p) => {
    const factor = p.loadType === 'live' ? factors.liveFactor : factors.deadFactor;
    return { ...p, magnitude: p.magnitude * factor };
  });

  const udls = config.udls.map((u) => {
    const isDead = u.loadType === 'dead' || u.id === 'self-weight-udl';
    const factor = isDead ? factors.deadFactor : factors.liveFactor;
    return { ...u, magnitude: u.magnitude * factor };
  });

  const { length: L, supportType } = config;
  const safeL = Math.max(0.1, L);

  // Flexural Rigidity EI in kN·m²
  // E is in GPa (10^6 kN/m²), I is in cm^4 (10^-8 m^4) -> EI = E * I * 0.01 kN·m²
  const safeE = Math.max(0.1, material.youngsModulusE);
  const safeI = Math.max(1, material.momentOfInertiaI);
  const flexuralRigidityEI = safeE * safeI * 0.01; // kN·m²

  // Get reaction forces to evaluate M(x) at any section x
  const analysis = analyzeBeam(config);
  const { Ra, Ma } = analysis.reactions;

  const calculateMomentAt = (x: number): number => {
    let M = Ma + Ra * x;

    pointLoads.forEach((load) => {
      const pPos = Math.min(Math.max(0, load.position), safeL);
      if (x > pPos) {
        M -= load.magnitude * (x - pPos);
      }
    });

    udls.forEach((udl) => {
      const start = Math.min(Math.max(0, udl.startPos), safeL);
      const end = Math.min(Math.max(start, udl.endPos), safeL);
      if (x > start) {
        if (x >= end) {
          const force = udl.magnitude * (end - start);
          const centroid = (start + end) / 2;
          M -= force * (x - centroid);
        } else {
          const span = x - start;
          const force = udl.magnitude * span;
          const centroid = start + span / 2;
          M -= force * (x - centroid);
        }
      }
    });

    return M;
  };

  const N = Math.max(50, numPoints);
  const dx = safeL / N;

  const xVals: number[] = [];
  const mVals: number[] = [];

  for (let i = 0; i <= N; i++) {
    const x = i * dx;
    xVals.push(x);
    mVals.push(calculateMomentAt(x));
  }

  // First integral: S_i = integral_0^x (M / EI) dx
  const sVals: number[] = new Array(N + 1).fill(0);
  for (let i = 1; i <= N; i++) {
    const mPrev = mVals[i - 1] / flexuralRigidityEI;
    const mCurr = mVals[i] / flexuralRigidityEI;
    sVals[i] = sVals[i - 1] + 0.5 * (mPrev + mCurr) * dx;
  }

  // Second integral: D_i = integral_0^x S dx
  const dVals: number[] = new Array(N + 1).fill(0);
  for (let i = 1; i <= N; i++) {
    dVals[i] = dVals[i - 1] + 0.5 * (sVals[i - 1] + sVals[i]) * dx;
  }

  // Determine integration constants C1, C2 based on boundary conditions
  let C1 = 0;
  let C2 = 0;

  if (supportType === 'simply-supported') {
    // y(0) = 0 => C2 = 0
    // y(L) = D_N + C1 * L = 0 => C1 = -D_N / L
    C2 = 0;
    C1 = -dVals[N] / safeL;
  } else {
    // Cantilever: fixed at x = 0
    // theta(0) = 0 => C1 = 0
    // y(0) = 0 => C2 = 0
    C1 = 0;
    C2 = 0;
  }

  // Calculate slope and deflection at each node
  const points: DeflectionPoint[] = [];
  let maxDeflectionMm = 0;
  let maxDeflectionLocation = 0;
  let maxSlopeRad = 0;

  for (let i = 0; i <= N; i++) {
    const x = xVals[i];
    const slopeRad = sVals[i] + C1;
    const slopeDeg = (slopeRad * 180) / Math.PI;

    // Downward deflection in meters
    const deflectionMeters = dVals[i] + C1 * x + C2;
    const deflectionMm = deflectionMeters * 1000;

    points.push({
      x: Number(x.toFixed(3)),
      deflectionMm: Number(deflectionMm.toFixed(3)),
      slopeRad: Number(slopeRad.toFixed(6)),
      slopeDeg: Number(slopeDeg.toFixed(4)),
    });

    const absDefl = Math.abs(deflectionMm);
    if (absDefl >= Math.abs(maxDeflectionMm)) {
      maxDeflectionMm = deflectionMm;
      maxDeflectionLocation = x;
    }

    if (Math.abs(slopeRad) > Math.abs(maxSlopeRad)) {
      maxSlopeRad = slopeRad;
    }
  }

  const allowableDeflectionL250 = (safeL * 1000) / 250;
  const allowableDeflectionL360 = (safeL * 1000) / 360;

  const absMaxDefl = Math.abs(maxDeflectionMm);

  return {
    points,
    maxDeflectionMm: Number(maxDeflectionMm.toFixed(2)),
    maxDeflectionLocation: Number(maxDeflectionLocation.toFixed(2)),
    maxSlopeRad: Number(maxSlopeRad.toFixed(6)),
    maxSlopeDeg: Number(((maxSlopeRad * 180) / Math.PI).toFixed(3)),
    flexuralRigidityEI: Number(flexuralRigidityEI.toFixed(2)),
    allowableDeflectionL250: Number(allowableDeflectionL250.toFixed(2)),
    allowableDeflectionL360: Number(allowableDeflectionL360.toFixed(2)),
    isWithinL250: absMaxDefl <= allowableDeflectionL250,
    isWithinL360: absMaxDefl <= allowableDeflectionL360,
  };
}
