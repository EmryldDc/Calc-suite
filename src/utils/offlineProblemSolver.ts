import { BeamConfig, PointLoad, UDL, SupportType } from '../types/engineering';
import { analyzeBeam } from './beamAnalysis';

export interface SolvedOfflineProblem {
  problemTitle: string;
  memberType: 'beam' | 'column';
  length: number;
  supportType: SupportType;
  pointLoads: { magnitude: number; position: number; loadType?: 'live' | 'dead' }[];
  udls: { magnitude: number; startPos: number; endPos: number; loadType?: 'live' | 'dead' }[];
  combinationMode?: 'sls-unfactored' | 'uls-eurocode' | 'uls-lrfd' | 'custom';
  stepByStepSolution: string[];
  finalAnswerSummary: string;
  config: BeamConfig;
}

/**
 * Parses natural language structural engineering text offline using regex rules.
 */
export function parseAndSolveOfflineQuestion(questionText: string): SolvedOfflineProblem {
  const text = questionText.toLowerCase();

  // 1. Determine Member Type (Beam vs Column)
  let memberType: 'beam' | 'column' = 'beam';
  if (text.includes('column') || text.includes('pillar') || text.includes('vertical member') || text.includes('strut')) {
    memberType = 'column';
  }

  // 2. Determine Support Type
  let supportType: SupportType = 'simply-supported';
  if (text.includes('cantilever') || text.includes('fixed at left') || text.includes('fixed support') || text.includes('fixed base')) {
    supportType = 'cantilever';
  }

  // 3. Extract Length / Height (in meters)
  let length = 6.0;
  // Match patterns like "length 8 meters", "8m span", "5 meter column", "span of 10m", "length of 4 rounded to..."
  const lengthMatch = text.match(/(?:length|span|height|beam of|column of|span of)\s*(?:of|=|:)?\s*(\d+(?:\.\d+)?)\s*(?:m|meter|meters|ft)?/i) ||
                      text.match(/(\d+(?:\.\d+)?)\s*(?:m|meter|meters)\s*(?:span|beam|column|length|height)?/i);

  if (lengthMatch && lengthMatch[1]) {
    const val = parseFloat(lengthMatch[1]);
    if (!isNaN(val) && val > 0 && val <= 100) {
      length = val;
    }
  }

  // 4. Extract Point Loads
  // Matches "point load of 45 kN at 3 meters", "30 kN at 2.5m", "load 20 kN at x = 4m"
  const pointLoads: { magnitude: number; position: number; loadType?: 'live' | 'dead' }[] = [];

  // Check for dual/list point load patterns like "loads of 5kn and 2kn at a distance of 2m and 5m" or "loads of 5 kN and 2 kN at 2m and 5m"
  const dualListMatch = text.match(/loads?\s+of\s+(\d+(?:\.\d+)?)\s*(?:kn|kilonewton|kips)?\s*(?:and|,)\s*(\d+(?:\.\d+)?)\s*(?:kn|kilonewton|kips)?\s*at\s*(?:a\s+distance\s+of)?\s*(\d+(?:\.\d+)?)\s*(?:m|meter|meters)?\s*(?:and|,)?\s*(\d+(?:\.\d+)?)\s*(?:m|meter|meters)?/i);
  if (dualListMatch) {
    const mag1 = parseFloat(dualListMatch[1]);
    const mag2 = parseFloat(dualListMatch[2]);
    const pos1 = parseFloat(dualListMatch[3]);
    const pos2 = parseFloat(dualListMatch[4]);
    if (!isNaN(mag1) && !isNaN(pos1)) {
      pointLoads.push({ magnitude: mag1, position: Math.min(Math.max(0, pos1), length), loadType: 'live' });
    }
    if (!isNaN(mag2) && !isNaN(pos2)) {
      pointLoads.push({ magnitude: mag2, position: Math.min(Math.max(0, pos2), length), loadType: 'live' });
    }
  }

  if (pointLoads.length === 0) {
    const plRegex = /(?:point load|load|force|concentrated load|load of)?\s*(\d+(?:\.\d+)?)\s*(?:kn|kilonewton|kips|n)\s*(?:at|pos|position|located at|x\s*=\s*)\s*(\d+(?:\.\d+)?)\s*(?:m|meter|meters)?/gi;

    let match: RegExpExecArray | null;
    while ((match = plRegex.exec(text)) !== null) {
      const mag = parseFloat(match[1]);
      let pos = parseFloat(match[2]);
      if (!isNaN(mag) && !isNaN(pos)) {
        pos = Math.min(Math.max(0, pos), length);
        pointLoads.push({ magnitude: mag, position: pos, loadType: 'live' });
      }
    }
  }

  // Fallback pattern if point load wasn't captured above: e.g., "point load of 50kn at 3m"
  if (pointLoads.length === 0) {
    const altPl = text.match(/(\d+(?:\.\d+)?)\s*kn\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*m/i);
    if (altPl) {
      const mag = parseFloat(altPl[1]);
      let pos = parseFloat(altPl[2]);
      if (!isNaN(mag) && !isNaN(pos)) {
        pos = Math.min(Math.max(0, pos), length);
        pointLoads.push({ magnitude: mag, position: pos, loadType: 'live' });
      }
    }
  }

  // 5. Extract UDLs (Uniformly Distributed Loads)
  // Matches "uniform load of 15 kN/m between x = 1m and x = 6m", "udl of 10 kn/m over entire span"
  const udls: { magnitude: number; startPos: number; endPos: number; loadType?: 'live' | 'dead' }[] = [];
  const udlRegex = /(?:udl|uniform load|distributed load|uniform load of)?\s*(\d+(?:\.\d+)?)\s*(?:kn\/m|kilonewton\/m|kips\/ft|kn m)\s*(?:between|from|across|over|at)?\s*(?:x\s*=\s*)?(\d+(?:\.\d+)?)?\s*(?:m|meter)?\s*(?:to|and|-)?\s*(?:x\s*=\s*)?(\d+(?:\.\d+)?)?\s*(?:m|meter)?/gi;

  let udlMatch: RegExpExecArray | null;
  while ((udlMatch = udlRegex.exec(text)) !== null) {
    const mag = parseFloat(udlMatch[1]);
    let startPos = udlMatch[2] ? parseFloat(udlMatch[2]) : 0;
    let endPos = udlMatch[3] ? parseFloat(udlMatch[3]) : length;

    // Check if phrase says "entire span" or "whole beam"
    if (text.includes('entire span') || text.includes('whole beam') || text.includes('all through') || text.includes('entire length')) {
      startPos = 0;
      endPos = length;
    }

    if (!isNaN(mag)) {
      startPos = Math.min(Math.max(0, startPos), length);
      endPos = Math.min(Math.max(startPos, endPos), length);
      if (endPos > startPos) {
        udls.push({ magnitude: mag, startPos, endPos, loadType: 'live' });
      } else {
        // Full span default if endPos was equal or missing
        udls.push({ magnitude: mag, startPos: 0, endPos: length, loadType: 'live' });
      }
    }
  }

  // Default fallback if no loads parsed at all
  if (pointLoads.length === 0 && udls.length === 0) {
    pointLoads.push({ magnitude: 30, position: Number((length / 2).toFixed(2)), loadType: 'live' });
    udls.push({ magnitude: 10, startPos: 0, endPos: length, loadType: 'live' });
  }

  // Determine Combination Mode
  let combinationMode: 'sls-unfactored' | 'uls-eurocode' | 'uls-lrfd' | 'custom' = 'sls-unfactored';
  if (text.includes('eurocode') || text.includes('uls') || text.includes('1.35')) {
    combinationMode = 'uls-eurocode';
  } else if (text.includes('lrfd') || text.includes('asce') || text.includes('1.2d')) {
    combinationMode = 'uls-lrfd';
  }

  const config: BeamConfig = {
    length,
    supportType,
    pointLoads: pointLoads.map((p, idx) => ({ id: `offline-pl-${idx}`, ...p })),
    udls: udls.map((u, idx) => ({ id: `offline-udl-${idx}`, ...u })),
    combinationMode,
  };

  const result = analyzeBeam(config);

  // Generate Step-by-Step Derivation text
  const stepByStepSolution: string[] = [];

  // Step 1: Geometry & Load Identification
  stepByStepSolution.push(
    `Problem Classification: ${memberType.toUpperCase()} of length L = ${length} m with ${supportType === 'simply-supported' ? 'Simply Supported' : 'Cantilever'} boundary conditions.`
  );

  // Step 2: Sum of Vertical Forces & Moments
  if (supportType === 'simply-supported') {
    let sumMomentsText = `Taking moments about Left Support A (x = 0):\nΣ M_A = 0  ⇒  (R_B × ${length})`;
    let momentSum = 0;

    config.pointLoads.forEach((p) => {
      sumMomentsText += ` - (${p.magnitude} kN × ${p.position} m)`;
      momentSum += p.magnitude * p.position;
    });

    config.udls.forEach((u) => {
      const loadLength = u.endPos - u.startPos;
      const totalUdl = u.magnitude * loadLength;
      const centroid = u.startPos + loadLength / 2;
      sumMomentsText += ` - (${totalUdl.toFixed(1)} kN × ${centroid.toFixed(2)} m)`;
      momentSum += totalUdl * centroid;
    });

    sumMomentsText += ` = 0`;
    stepByStepSolution.push(sumMomentsText);
    stepByStepSolution.push(`Solving for Reactions: R_B = ${result.reactions.Rb} kN, R_A = ${result.reactions.Ra} kN.`);
  } else {
    stepByStepSolution.push(
      `Cantilever Fixed End Equilibrium at x = 0:\nVertical Reaction R_A = ${result.reactions.Ra} kN.\nFixed Support Moment M_A = ${result.reactions.Ma} kN·m.`
    );
  }

  // Step 3: Shear Force Diagram Derivation
  stepByStepSolution.push(
    `Shear Force Function V(x):\n• At x = 0 m: V(0⁺) = ${result.reactions.Ra} kN.\n• Absolute Maximum Shear Force |V_max| = ${result.maxShearAbs.value} kN at x = ${result.maxShearAbs.location} m.`
  );

  // Step 4: Bending Moment Diagram Derivation
  stepByStepSolution.push(
    `Bending Moment Function M(x):\n• Peak Bending Moment |M_max| = ${result.maxMomentAbs.value} kN·m located at x = ${result.maxMomentAbs.location} m.\n• Point of Zero Shear (dM/dx = 0) establishes the stationary moment section.`
  );

  // Step 5: Serviceability Deflection
  stepByStepSolution.push(
    `Elastic Deflection check: Maximum vertical deflection occurs near x = ${(length / 2).toFixed(2)} m with governing flexural rigidity EI.`
  );

  const title = `${memberType === 'column' ? 'Column' : 'Beam'} Statics (${supportType === 'simply-supported' ? 'Pin/Roller' : 'Cantilever'}, ${length}m span)`;

  const summary = `Parsed structural ${memberType} (${length}m, ${supportType}). Computed reactions: Ra = ${result.reactions.Ra} kN, Rb = ${result.reactions.Rb} kN (or Ma = ${result.reactions.Ma} kN·m). Maximum Shear V_max = ${result.maxShearAbs.value} kN; Maximum Bending Moment M_max = ${result.maxMomentAbs.value} kN·m.`;

  return {
    problemTitle: title,
    memberType,
    length,
    supportType,
    pointLoads,
    udls,
    combinationMode,
    stepByStepSolution,
    finalAnswerSummary: summary,
    config,
  };
}
