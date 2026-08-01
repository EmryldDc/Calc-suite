export interface SteelSection {
  id: string;
  name: string;
  category: 'AISC-W' | 'EUROCODE-IPE' | 'EUROCODE-HEB' | 'BOX-HSS' | 'PIPE' | 'RECTANGLE';
  depthMm: number; // Overall depth h in mm
  widthMm: number; // Flange width b in mm
  webThicknessMm: number; // t_w in mm
  flangeThicknessMm: number; // t_f in mm
  areaCm2: number; // Cross sectional area A in cm^2
  weightKgM: number; // Self weight in kg/m
  weightKnM: number; // Self weight in kN/m (kg/m * 0.00981)
  ixCm4: number; // Strong axis Moment of Inertia I_x in cm^4
  zxCm3: number; // Elastic Section Modulus Z_x in cm^3
  sxCm3: number; // Plastic Section Modulus S_x in cm^3
  rxCm: number; // Radius of Gyration r_x in cm
}

export const STEEL_SECTIONS: SteelSection[] = [
  // AISC W-Shapes
  {
    id: 'w12x26',
    name: 'W12 x 26',
    category: 'AISC-W',
    depthMm: 310,
    widthMm: 165,
    webThicknessMm: 5.8,
    flangeThicknessMm: 9.7,
    areaCm2: 49.4,
    weightKgM: 38.7,
    weightKnM: 0.38,
    ixCm4: 8490,
    zxCm3: 547,
    sxCm3: 613,
    rxCm: 13.1,
  },
  {
    id: 'w10x33',
    name: 'W10 x 33',
    category: 'AISC-W',
    depthMm: 247,
    widthMm: 202,
    webThicknessMm: 7.4,
    flangeThicknessMm: 11.0,
    areaCm2: 62.6,
    weightKgM: 49.1,
    weightKnM: 0.48,
    ixCm4: 7120,
    zxCm3: 577,
    sxCm3: 636,
    rxCm: 10.7,
  },
  {
    id: 'w14x34',
    name: 'W14 x 34',
    category: 'AISC-W',
    depthMm: 355,
    widthMm: 171,
    webThicknessMm: 7.2,
    flangeThicknessMm: 11.6,
    areaCm2: 64.5,
    weightKgM: 50.6,
    weightKnM: 0.50,
    ixCm4: 14150,
    zxCm3: 796,
    sxCm3: 893,
    rxCm: 14.8,
  },

  // Eurocode Profiles
  {
    id: 'ipe200',
    name: 'IPE 200',
    category: 'EUROCODE-IPE',
    depthMm: 200,
    widthMm: 100,
    webThicknessMm: 5.6,
    flangeThicknessMm: 8.5,
    areaCm2: 28.5,
    weightKgM: 22.4,
    weightKnM: 0.22,
    ixCm4: 1943,
    zxCm3: 194,
    sxCm3: 221,
    rxCm: 8.26,
  },
  {
    id: 'ipe300',
    name: 'IPE 300',
    category: 'EUROCODE-IPE',
    depthMm: 300,
    widthMm: 150,
    webThicknessMm: 7.1,
    flangeThicknessMm: 10.7,
    areaCm2: 53.8,
    weightKgM: 42.2,
    weightKnM: 0.41,
    ixCm4: 8356,
    zxCm3: 557,
    sxCm3: 628,
    rxCm: 12.5,
  },
  {
    id: 'heb200',
    name: 'HEB 200',
    category: 'EUROCODE-HEB',
    depthMm: 200,
    widthMm: 200,
    webThicknessMm: 9.0,
    flangeThicknessMm: 15.0,
    areaCm2: 78.1,
    weightKgM: 61.3,
    weightKnM: 0.60,
    ixCm4: 5696,
    zxCm3: 570,
    sxCm3: 643,
    rxCm: 8.54,
  },

  // Hollow Structural Sections (HSS / RHS)
  {
    id: 'hss150x150x8',
    name: 'HSS 150x150x8.0',
    category: 'BOX-HSS',
    depthMm: 150,
    widthMm: 150,
    webThicknessMm: 8.0,
    flangeThicknessMm: 8.0,
    areaCm2: 43.6,
    weightKgM: 34.2,
    weightKnM: 0.34,
    ixCm4: 1440,
    zxCm3: 192,
    sxCm3: 226,
    rxCm: 5.75,
  },
  {
    id: 'hss200x100x6',
    name: 'HSS 200x100x6.0',
    category: 'BOX-HSS',
    depthMm: 200,
    widthMm: 100,
    webThicknessMm: 6.0,
    flangeThicknessMm: 6.0,
    areaCm2: 33.7,
    weightKgM: 26.5,
    weightKnM: 0.26,
    ixCm4: 1780,
    zxCm3: 178,
    sxCm3: 215,
    rxCm: 7.27,
  },

  // Custom Rectangular default
  {
    id: 'rect200x400',
    name: 'Solid Concrete 200x400',
    category: 'RECTANGLE',
    depthMm: 400,
    widthMm: 200,
    webThicknessMm: 200,
    flangeThicknessMm: 400,
    areaCm2: 800,
    weightKgM: 192.0, // Concrete ~24kN/m^3
    weightKnM: 1.88,
    ixCm4: 106667,
    zxCm3: 5333,
    sxCm3: 8000,
    rxCm: 11.55,
  },
];
