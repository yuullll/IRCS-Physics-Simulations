// Pure physics & AP Physics C: Electricity & Magnetism CED Topic 11.3 calculations
// Topic 11.3: Resistance, Resistivity, and Ohm's Law
// LO 11.3.A (Describe resistance of an object using physical properties)
//   EK 11.3.A.1 (Resistance opposes charge motion)
//   EK 11.3.A.2 (R = ρℓ/A; ρ material property; ρ increases with T for conductors; R = ∫ ρ(ℓ)dℓ / A)
// LO 11.3.B (Describe electrical characteristics of circuit elements)
//   EK 11.3.B.1 (Ohm's law I = ΔV/R; ohmic constant R & constant ρ regardless of T; Joule heating; slope of I vs ΔV = 1/R)
// Suggested Skills: 1.B, 2.B, 2.D, 3.A, 3.B

export type Resistance113Mode =
  | 'geometry_resistivity'
  | 'nonuniform_integral'
  | 'ohms_law_iv'
  | 'unknown_lab_3a';

export type Resistance113SkillTab = '1B' | '2B' | '2D' | '3A' | '3B';

export type ResistorMaterialId =
  | 'copper'
  | 'aluminum'
  | 'tungsten'
  | 'nichrome'
  | 'graphite';

export type ResistivityProfileId =
  | 'uniform'
  | 'linear_gradient'
  | 'quadratic_core'
  | 'exponential_doped';

export type SpecimenTypeId =
  | 'ohmic_resistor'
  | 'tungsten_filament'
  | 'semiconductor_diode';

export type UnknownSampleId = 'alloy_x' | 'alloy_y' | 'alloy_z';

export interface ResistorMaterialMeta {
  id: ResistorMaterialId;
  name: string;
  rho20: number; // Ω·m at 20 °C
  alphaPerC: number; // Temperature coefficient of resistivity (1/°C)
  colorHex: string;
  description: string;
}

export const RESISTOR_MATERIALS: Record<ResistorMaterialId, ResistorMaterialMeta> = {
  copper: {
    id: 'copper',
    name: 'Copper',
    rho20: 1.68e-8,
    alphaPerC: 0.0039,
    colorHex: '#d97706',
    description: 'Low-resistivity metallic conductor; ρ rises linearly with lattice thermal vibration.',
  },
  aluminum: {
    id: 'aluminum',
    name: 'Aluminum',
    rho20: 2.82e-8,
    alphaPerC: 0.0040,
    colorHex: '#94a3b8',
    description: 'Lightweight metal with ~1.7× the resistivity of copper.',
  },
  tungsten: {
    id: 'tungsten',
    name: 'Tungsten',
    rho20: 5.6e-8,
    alphaPerC: 0.0045,
    colorHex: '#cbd5e1',
    description: 'High-melting filament metal with strong positive temperature coefficient.',
  },
  nichrome: {
    id: 'nichrome',
    name: 'Nichrome',
    rho20: 1.1e-6,
    alphaPerC: 0.0004,
    colorHex: '#64748b',
    description: 'Heating-element alloy (~65× higher ρ than copper) with very stable α.',
  },
  graphite: {
    id: 'graphite',
    name: 'Carbon Graphite',
    rho20: 3.5e-5,
    alphaPerC: -0.0005,
    colorHex: '#334155',
    description: 'Non-metallic semimetal with high ρ and slight negative temperature coefficient.',
  },
};

export interface UnknownSampleMeta {
  id: UnknownSampleId;
  label: string;
  trueRhoOhmM: number; // Ω·m
  radiusMm: number; // Fixed sample wire radius in mm
  colorHex: string;
  closestMaterialHint: string;
}

export const UNKNOWN_SAMPLES: Record<UnknownSampleId, UnknownSampleMeta> = {
  alloy_x: {
    id: 'alloy_x',
    label: 'Unknown Alloy X',
    trueRhoOhmM: 4.9e-7, // Constantan-like
    radiusMm: 0.4,
    colorHex: '#38bdf8',
    closestMaterialHint: 'Constantan (4.9 × 10⁻⁷ Ω·m)',
  },
  alloy_y: {
    id: 'alloy_y',
    label: 'Unknown Alloy Y',
    trueRhoOhmM: 1.1e-6, // Nichrome
    radiusMm: 0.5,
    colorHex: '#f59e0b',
    closestMaterialHint: 'Nichrome (1.1 × 10⁻⁶ Ω·m)',
  },
  alloy_z: {
    id: 'alloy_z',
    label: 'Unknown Alloy Z',
    trueRhoOhmM: 2.2e-7, // Brass/Manganin-like
    radiusMm: 0.3,
    colorHex: '#34d399',
    closestMaterialHint: 'Manganin-Bronze (2.2 × 10⁻⁷ Ω·m)',
  },
};

export interface IvTrialPoint {
  deltaVV: number;
  currentA: number;
}

export interface Resistance113Params {
  mode: Resistance113Mode;
  isPlaying: boolean;

  // Mode 1: Geometry & Resistivity (EK 11.3.A.1 & 11.3.A.2.i-ii)
  material: ResistorMaterialId;
  lengthM: number; // 0.2 to 3.0 m
  radiusMm: number; // 0.3 to 2.5 mm
  temperatureC: number; // 20 to 400 °C
  appliedVoltageM1V: number; // 1 to 12 V (for carrier drift visual)

  // Mode 2: Nonuniform Resistivity Integral (EK 11.3.A.2.iii)
  profile: ResistivityProfileId;
  baseRhoMicroOhmM: number; // 1.0 to 20.0 μΩ·m
  gradientBeta: number; // 0.5 to 4.0
  barLengthM: number; // 0.5 to 3.0 m
  barAreaMm2: number; // 0.5 to 5.0 mm²
  sliceCountN: number; // 4 to 32
  probeFrac: number; // 0.05 to 0.95 along bar

  // Mode 3: Ohm's Law & Ohmic vs Non-Ohmic (EK 11.3.B.1.i-iv)
  specimen: SpecimenTypeId;
  deltaVV: number; // 0 to 12 V
  nominalROhm: number; // 2 to 20 Ω
  recordedTrials: IvTrialPoint[];

  // Mode 4: Experimental Unknown Resistivity Lab (Skill 3.A & 2.B)
  unknownSample: UnknownSampleId;
  probeLengthM: number; // 0.2 to 2.0 m
  labVoltageV: number; // 2 to 12 V

  // Visual overlays
  showLatticeMotion: boolean;
  showVectorField: boolean;
}

export const DEFAULT_RESISTANCE113_PARAMS: Resistance113Params = {
  mode: 'geometry_resistivity',
  isPlaying: true,

  material: 'nichrome',
  lengthM: 1.2,
  radiusMm: 0.6,
  temperatureC: 20,
  appliedVoltageM1V: 6.0,

  profile: 'linear_gradient',
  baseRhoMicroOhmM: 4.0,
  gradientBeta: 2.0,
  barLengthM: 1.5,
  barAreaMm2: 1.5,
  sliceCountN: 12,
  probeFrac: 0.5,

  specimen: 'ohmic_resistor',
  deltaVV: 6.0,
  nominalROhm: 6.0,
  recordedTrials: [
    { deltaVV: 2.0, currentA: 2.0 / 6.0 },
    { deltaVV: 6.0, currentA: 1.0 },
    { deltaVV: 10.0, currentA: 10.0 / 6.0 },
  ],

  unknownSample: 'alloy_x',
  probeLengthM: 1.0,
  labVoltageV: 6.0,

  showLatticeMotion: true,
  showVectorField: true,
};

export interface GeometryResult {
  material: ResistorMaterialMeta;
  rhoAtTOhmM: number;
  areaM2: number;
  areaMm2: number;
  resistanceOhm: number;
  currentA: number;
  powerW: number;
  tempFactor: number;
  // Reference points for R vs L and R vs r graphs
  rAtDoubleL: number;
  rAtDoubleR: number;
  rAtConstantVolStretch2L: number;
}

export interface NonuniformIntegralResult {
  rhoAtProbeMicroOhmM: number;
  dRAtProbeOhm: number;
  exactResistanceOhm: number;
  riemannResistanceOhm: number;
  uniformBaselineOhm: number;
  integralMultiplier: number; // R_exact / (ρ0 L / A)
  percentError: number;
  formulaLabel: string;
  samples: Array<{ xNorm: number; rhoMicroOhmM: number }>;
}

export interface OhmsLawResult {
  specimenLabel: string;
  isOhmic: boolean;
  currentA: number;
  effectiveROhm: number;
  differentialROhm: number; // dV / dI at current ΔV
  powerW: number;
  estimatedTempC: number;
  ivSlopeS: number; // slope of I vs ΔV = 1 / R_diff (in S = A/V)
  curvePoints: Array<{ v: number; i: number }>;
  ohmicReferencePoints: Array<{ v: number; i: number }>;
}

export interface UnknownLabResult {
  sample: UnknownSampleMeta;
  areaM2: number;
  areaMm2: number;
  measuredResistanceOhm: number;
  measuredCurrentA: number;
  slopeRvsLOhmPerM: number; // true ρ / A
  inferredRhoOhmM: number;
  trialTable: Array<{
    lengthM: number;
    resistanceOhm: number;
    currentA: number;
  }>;
}

export interface Resistance113Result {
  geometry: GeometryResult;
  integral: NonuniformIntegralResult;
  ohmsLaw: OhmsLawResult;
  unknownLab: UnknownLabResult;
  activePrimaryLabel: string;
  activePrimaryValue: string;
  activeSecondaryLabel: string;
  activeSecondaryValue: string;
  activeThirdLabel: string;
  activeThirdValue: string;
  activeStatusLabel: string;
}

export function cleanZero(v: number, eps = 1e-6): number {
  return Math.abs(v) < eps ? 0 : v;
}

export function formatResistance(rOhm: number): string {
  if (!Number.isFinite(rOhm)) return '∞ Ω';
  if (rOhm >= 1000) return `${(rOhm / 1000).toFixed(2)} kΩ`;
  if (rOhm >= 10) return `${rOhm.toFixed(2)} Ω`;
  if (rOhm >= 0.1) return `${rOhm.toFixed(3)} Ω`;
  return `${(rOhm * 1000).toFixed(2)} mΩ`;
}

export function formatResistivity(rhoOhmM: number): string {
  if (rhoOhmM === 0) return '0 Ω·m';
  const exp = Math.floor(Math.log10(Math.abs(rhoOhmM)));
  const mant = rhoOhmM / Math.pow(10, exp);
  return `${mant.toFixed(2)}×10^${exp} Ω·m`;
}

// ============================================================================
// MODE 1: GEOMETRY & RESISTIVITY (EK 11.3.A.1 & 11.3.A.2.i–ii)
// ============================================================================
export function evaluateGeometryResistivity(p: Resistance113Params): GeometryResult {
  const mat = RESISTOR_MATERIALS[p.material];
  const l = Math.max(0.1, p.lengthM);
  const rM = Math.max(0.05, p.radiusMm) * 1e-3;
  const areaM2 = Math.PI * rM * rM;
  const areaMm2 = Math.PI * p.radiusMm * p.radiusMm;

  const deltaT = p.temperatureC - 20;
  const tempFactor = Math.max(0.25, 1 + mat.alphaPerC * deltaT);
  const rhoT = mat.rho20 * tempFactor;

  const resistanceOhm = (rhoT * l) / areaM2;
  const currentA = resistanceOhm > 1e-9 ? p.appliedVoltageM1V / resistanceOhm : 0;
  const powerW = p.appliedVoltageM1V * currentA;

  return {
    material: mat,
    rhoAtTOhmM: rhoT,
    areaM2,
    areaMm2,
    resistanceOhm,
    currentA,
    powerW,
    tempFactor,
    rAtDoubleL: resistanceOhm * 2,
    rAtDoubleR: resistanceOhm / 4,
    rAtConstantVolStretch2L: resistanceOhm * 4,
  };
}

// ============================================================================
// MODE 2: NONUNIFORM RESISTIVITY INTEGRAL R = ∫ ρ(ℓ) dℓ / A (EK 11.3.A.2.iii)
// ============================================================================
export function evalRhoProfileFactor(
  profile: ResistivityProfileId,
  xNorm: number,
  beta: number,
): number {
  const u = Math.max(0, Math.min(1, xNorm));
  if (profile === 'uniform') return 1;
  if (profile === 'linear_gradient') return 1 + beta * u;
  if (profile === 'quadratic_core') return 1 + beta * u * u;
  return Math.exp(beta * u);
}

export function evaluateNonuniformIntegral(p: Resistance113Params): NonuniformIntegralResult {
  const rho0OhmM = Math.max(0.1, p.baseRhoMicroOhmM) * 1e-6;
  const L = Math.max(0.2, p.barLengthM);
  const A = Math.max(0.1, p.barAreaMm2) * 1e-6;
  const beta = Math.max(0.1, p.gradientBeta);
  const n = Math.max(4, Math.min(64, Math.round(p.sliceCountN)));

  const uniformBaselineOhm = (rho0OhmM * L) / A;

  let integralMultiplier = 1;
  let formulaLabel = 'R = ρ₀L / A';
  if (p.profile === 'linear_gradient') {
    integralMultiplier = 1 + beta / 2;
    formulaLabel = 'R = (ρ₀L/A)(1 + β/2)';
  } else if (p.profile === 'quadratic_core') {
    integralMultiplier = 1 + beta / 3;
    formulaLabel = 'R = (ρ₀L/A)(1 + β/3)';
  } else if (p.profile === 'exponential_doped') {
    integralMultiplier = (Math.exp(beta) - 1) / beta;
    formulaLabel = 'R = (ρ₀L/A)(e^β − 1)/β';
  }

  const exactResistanceOhm = uniformBaselineOhm * integralMultiplier;

  // Midpoint Riemann sum with N slices
  const dx = L / n;
  let riemannSum = 0;
  for (let i = 0; i < n; i++) {
    const uMid = (i + 0.5) / n;
    const rhoMid = rho0OhmM * evalRhoProfileFactor(p.profile, uMid, beta);
    riemannSum += (rhoMid * dx) / A;
  }

  const rhoAtProbeFactor = evalRhoProfileFactor(p.profile, p.probeFrac, beta);
  const rhoAtProbeMicroOhmM = p.baseRhoMicroOhmM * rhoAtProbeFactor;
  const dRAtProbeOhm = ((rhoAtProbeMicroOhmM * 1e-6) * dx) / A;

  const percentError =
    exactResistanceOhm > 1e-9
      ? (Math.abs(riemannSum - exactResistanceOhm) / exactResistanceOhm) * 100
      : 0;

  const samples: Array<{ xNorm: number; rhoMicroOhmM: number }> = [];
  for (let k = 0; k <= 40; k++) {
    const u = k / 40;
    samples.push({
      xNorm: u,
      rhoMicroOhmM: p.baseRhoMicroOhmM * evalRhoProfileFactor(p.profile, u, beta),
    });
  }

  return {
    rhoAtProbeMicroOhmM,
    dRAtProbeOhm,
    exactResistanceOhm,
    riemannResistanceOhm: riemannSum,
    uniformBaselineOhm,
    integralMultiplier,
    percentError,
    formulaLabel,
    samples,
  };
}

// ============================================================================
// MODE 3: OHM'S LAW I = ΔV / R & OHMIC VS. NON-OHMIC (EK 11.3.B.1.i–iv)
// ============================================================================
export function computeSpecimenCurrentA(
  specimen: SpecimenTypeId,
  v: number,
  r0: number,
): number {
  const voltage = Math.max(0, v);
  const rBase = Math.max(1, r0);
  if (voltage <= 1e-6) return 0;

  if (specimen === 'ohmic_resistor') {
    // Strictly obeys Ohm's law: constant R for all ΔV and T (EK 11.3.B.1.i-ii)
    return voltage / rBase;
  }

  if (specimen === 'tungsten_filament') {
    // Self-heating filament: R(V) increases with voltage/power, so I(V) bends downward
    // Smooth physical model: R_eff(V) = R_0 * (1 + 0.14 * V^1.35)
    const rEff = rBase * (1 + 0.14 * Math.pow(voltage, 1.35));
    return voltage / rEff;
  }

  // Semiconductor / NTC non-ohmic element: low conduction until ~2V, then sharp exponential rise
  const iRaw = (0.14 / rBase) * (Math.exp(0.32 * voltage) - 1);
  return Math.min(8.0, iRaw);
}

export function evaluateOhmsLaw(p: Resistance113Params): OhmsLawResult {
  const v = Math.max(0, p.deltaVV);
  const r0 = Math.max(1, p.nominalROhm);
  const currentA = computeSpecimenCurrentA(p.specimen, v, r0);

  const effectiveROhm = currentA > 1e-5 ? v / currentA : r0;

  // Numerical slope dI/dV at operating point (S = A/V)
  const dv = 0.05;
  const vLow = Math.max(0, v - dv);
  const vHigh = v + dv;
  const iLow = computeSpecimenCurrentA(p.specimen, vLow, r0);
  const iHigh = computeSpecimenCurrentA(p.specimen, vHigh, r0);
  const ivSlopeS = (iHigh - iLow) / Math.max(1e-4, vHigh - vLow);
  const differentialROhm = ivSlopeS > 1e-5 ? 1 / ivSlopeS : Infinity;

  const powerW = v * currentA;
  // Joule heating temperature rise (EK 11.3.B.1.iii): Ohmic resistor still warms up,
  // even though its idealized ohmic resistivity remains constant!
  const estimatedTempC =
    p.specimen === 'tungsten_filament'
      ? 22 + powerW * 85
      : 22 + powerW * 12;

  const curvePoints: Array<{ v: number; i: number }> = [];
  const ohmicReferencePoints: Array<{ v: number; i: number }> = [];
  for (let k = 0; k <= 48; k++) {
    const vk = (k / 48) * 12.0;
    curvePoints.push({ v: vk, i: computeSpecimenCurrentA(p.specimen, vk, r0) });
    ohmicReferencePoints.push({ v: vk, i: vk / r0 });
  }

  const labelMap: Record<SpecimenTypeId, string> = {
    ohmic_resistor: 'Ohmic Resistor (Constant R)',
    tungsten_filament: 'Non-Ohmic Filament (R ↑ with T)',
    semiconductor_diode: 'Non-Ohmic Diode / NTC',
  };

  return {
    specimenLabel: labelMap[p.specimen],
    isOhmic: p.specimen === 'ohmic_resistor',
    currentA: cleanZero(currentA),
    effectiveROhm,
    differentialROhm,
    powerW: cleanZero(powerW),
    estimatedTempC,
    ivSlopeS,
    curvePoints,
    ohmicReferencePoints,
  };
}

// ============================================================================
// MODE 4: EXPERIMENTAL UNKNOWN RESISTIVITY LAB (Skill 3.A & 2.B)
// ============================================================================
export function evaluateUnknownLab(p: Resistance113Params): UnknownLabResult {
  const sample = UNKNOWN_SAMPLES[p.unknownSample];
  const rM = sample.radiusMm * 1e-3;
  const areaM2 = Math.PI * rM * rM;
  const areaMm2 = Math.PI * sample.radiusMm * sample.radiusMm;
  const slopeRvsL = sample.trueRhoOhmM / areaM2;

  const measuredResistanceOhm = slopeRvsL * Math.max(0.1, p.probeLengthM);
  const measuredCurrentA = p.labVoltageV / measuredResistanceOhm;
  const inferredRhoOhmM = slopeRvsL * areaM2;

  const lengths = [0.4, 0.8, 1.2, 1.6, 2.0];
  const trialTable = lengths.map((len) => {
    const r = slopeRvsL * len;
    return {
      lengthM: len,
      resistanceOhm: r,
      currentA: p.labVoltageV / r,
    };
  });

  return {
    sample,
    areaM2,
    areaMm2,
    measuredResistanceOhm,
    measuredCurrentA,
    slopeRvsLOhmPerM: slopeRvsL,
    inferredRhoOhmM,
    trialTable,
  };
}

export function computeResistance113State(p: Resistance113Params): Resistance113Result {
  const geometry = evaluateGeometryResistivity(p);
  const integral = evaluateNonuniformIntegral(p);
  const ohmsLaw = evaluateOhmsLaw(p);
  const unknownLab = evaluateUnknownLab(p);

  if (p.mode === 'geometry_resistivity') {
    return {
      geometry,
      integral,
      ohmsLaw,
      unknownLab,
      activePrimaryLabel: 'Resistance R',
      activePrimaryValue: formatResistance(geometry.resistanceOhm),
      activeSecondaryLabel: 'Resistivity ρ(T)',
      activeSecondaryValue: formatResistivity(geometry.rhoAtTOhmM),
      activeThirdLabel: 'Area A = πr²',
      activeThirdValue: `${geometry.areaMm2.toFixed(2)} mm²`,
      activeStatusLabel: `${geometry.material.name} @ ${p.temperatureC}°C`,
    };
  }

  if (p.mode === 'nonuniform_integral') {
    return {
      geometry,
      integral,
      ohmsLaw,
      unknownLab,
      activePrimaryLabel: 'Exact ∫ρ dℓ/A',
      activePrimaryValue: formatResistance(integral.exactResistanceOhm),
      activeSecondaryLabel: `Riemann (${p.sliceCountN})`,
      activeSecondaryValue: formatResistance(integral.riemannResistanceOhm),
      activeThirdLabel: 'Uniform Base',
      activeThirdValue: formatResistance(integral.uniformBaselineOhm),
      activeStatusLabel: `×${integral.integralMultiplier.toFixed(2)} vs Uniform`,
    };
  }

  if (p.mode === 'ohms_law_iv') {
    return {
      geometry,
      integral,
      ohmsLaw,
      unknownLab,
      activePrimaryLabel: 'Current I',
      activePrimaryValue: `${ohmsLaw.currentA.toFixed(2)} A`,
      activeSecondaryLabel: 'Slope dI/dV',
      activeSecondaryValue: `${ohmsLaw.ivSlopeS.toFixed(3)} S`,
      activeThirdLabel: 'R = ΔV / I',
      activeThirdValue: formatResistance(ohmsLaw.effectiveROhm),
      activeStatusLabel: ohmsLaw.isOhmic ? 'Ohmic (Linear)' : 'Non-Ohmic (Curved)',
    };
  }

  return {
    geometry,
    integral,
    ohmsLaw,
    unknownLab,
    activePrimaryLabel: 'Measured R',
    activePrimaryValue: formatResistance(unknownLab.measuredResistanceOhm),
    activeSecondaryLabel: 'Current I',
    activeSecondaryValue: `${unknownLab.measuredCurrentA.toFixed(2)} A`,
    activeThirdLabel: 'Slope R/ℓ',
    activeThirdValue: `${unknownLab.slopeRvsLOhmPerM.toFixed(2)} Ω/m`,
    activeStatusLabel: unknownLab.sample.label,
  };
}

// ============================================================================
// AP PHYSICS C: E&M — TOPIC 11.3 SUGGESTED SKILLS BUILDERS (1.B, 2.B, 2.D, 3.A, 3.B)
// ============================================================================

export interface Skill2BCalculationStep {
  label: string;
  expression: string;
  valueWithUnits: string;
}

export interface Skill2BPathway {
  title: string;
  ekTag: string;
  targetQuantity: string;
  steps: Skill2BCalculationStep[];
  finalAnswer: string;
}

export function buildSkill2BPathway(p: Resistance113Params): Skill2BPathway {
  if (p.mode === 'geometry_resistivity') {
    const g = evaluateGeometryResistivity(p);
    return {
      title: 'Calculate Resistance from Physical Properties',
      ekTag: 'EK 11.3.A.2',
      targetQuantity: 'R = ρ(T)ℓ / A',
      steps: [
        {
          label: '1. Cross-sectional Area',
          expression: `A = πr² = π(${p.radiusMm.toFixed(2)}×10⁻³ m)²`,
          valueWithUnits: `${g.areaM2.toExponential(2)} m²`,
        },
        {
          label: '2. Resistivity at T',
          expression: `ρ(${p.temperatureC}°C) = ρ₂₀[1 + α(T − 20)]`,
          valueWithUnits: formatResistivity(g.rhoAtTOhmM),
        },
        {
          label: '3. Geometric Resistance',
          expression: `R = ρℓ / A = ρ(${p.lengthM.toFixed(2)} m) / A`,
          valueWithUnits: formatResistance(g.resistanceOhm),
        },
        {
          label: '4. Ohm’s Law Current',
          expression: `I = ΔV / R = ${p.appliedVoltageM1V.toFixed(1)} V / R`,
          valueWithUnits: `${g.currentA.toFixed(2)} A`,
        },
      ],
      finalAnswer: `R = ${formatResistance(g.resistanceOhm)}`,
    };
  }

  if (p.mode === 'nonuniform_integral') {
    const ig = evaluateNonuniformIntegral(p);
    return {
      title: 'Evaluate Nonuniform Resistivity Integral',
      ekTag: 'EK 11.3.A.2.iii',
      targetQuantity: 'R = ∫₀ᴸ (ρ(x)/A) dx',
      steps: [
        {
          label: '1. Uniform Baseline',
          expression: `R₀ = ρ₀L/A = (${p.baseRhoMicroOhmM.toFixed(1)} μΩ·m)(${p.barLengthM.toFixed(2)} m) / (${p.barAreaMm2.toFixed(2)} mm²)`,
          valueWithUnits: formatResistance(ig.uniformBaselineOhm),
        },
        {
          label: '2. Analytical Integral Factor',
          expression: ig.formulaLabel,
          valueWithUnits: `×${ig.integralMultiplier.toFixed(3)}`,
        },
        {
          label: '3. Riemann Sum Check',
          expression: `Σ (ρ(xᵢ) Δx / A) over N = ${p.sliceCountN} slices`,
          valueWithUnits: `${formatResistance(ig.riemannResistanceOhm)} (${ig.percentError.toFixed(2)}% err)`,
        },
      ],
      finalAnswer: `R_exact = ${formatResistance(ig.exactResistanceOhm)}`,
    };
  }

  if (p.mode === 'ohms_law_iv') {
    const o = evaluateOhmsLaw(p);
    return {
      title: 'Extract Resistance from I vs. ΔV Slope',
      ekTag: 'EK 11.3.B.1.iv',
      targetQuantity: 'R = 1 / (dI/dΔV)',
      steps: [
        {
          label: '1. Measured Operating Point',
          expression: `ΔV = ${p.deltaVV.toFixed(2)} V, I = ${o.currentA.toFixed(3)} A`,
          valueWithUnits: `P = ${o.powerW.toFixed(2)} W`,
        },
        {
          label: '2. Slope of I vs. ΔV Graph',
          expression: 'm = ΔI / Δ(ΔV) = 1 / R',
          valueWithUnits: `${o.ivSlopeS.toFixed(4)} A/V`,
        },
        {
          label: '3. Reciprocal Slope Resistance',
          expression: 'R_slope = 1 / m',
          valueWithUnits: formatResistance(o.differentialROhm),
        },
      ],
      finalAnswer: o.isOhmic
        ? `R = ${formatResistance(o.effectiveROhm)} (constant)`
        : `R_eff = ${formatResistance(o.effectiveROhm)} (varies!)`,
    };
  }

  const ul = evaluateUnknownLab(p);
  return {
    title: 'Determine Unknown Resistivity ρ from R vs. ℓ Slope',
    ekTag: 'EK 11.3.A.2 & Skill 2.B',
    targetQuantity: 'ρ = (Slope of R vs. ℓ) × A',
    steps: [
      {
        label: '1. Ohm’s Law at Probe ℓ',
        expression: `R = ΔV / I = ${p.labVoltageV.toFixed(1)} V / ${ul.measuredCurrentA.toFixed(2)} A`,
        valueWithUnits: formatResistance(ul.measuredResistanceOhm),
      },
      {
        label: '2. Linear Slope of R vs. ℓ',
        expression: 'm = ΔR / Δℓ = ρ / A',
        valueWithUnits: `${ul.slopeRvsLOhmPerM.toFixed(3)} Ω/m`,
      },
      {
        label: '3. Wire Cross-Sectional Area',
        expression: `A = π(${ul.sample.radiusMm.toFixed(2)} mm)²`,
        valueWithUnits: `${ul.areaM2.toExponential(2)} m²`,
      },
      {
        label: '4. Unknown Resistivity ρ',
        expression: 'ρ = m · A',
        valueWithUnits: formatResistivity(ul.inferredRhoOhmM),
      },
    ],
    finalAnswer: `ρ = ${formatResistivity(ul.inferredRhoOhmM)}`,
  };
}

export interface Skill2DPrediction {
  id: string;
  ekTag: string;
  prompt: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  explanation: string;
  presetLabel: string;
  preset: Partial<Resistance113Params>;
}

export function buildSkill2DPredictions(): Skill2DPrediction[] {
  return [
    {
      id: 'pred-double-radius',
      ekTag: 'EK 11.3.A.2',
      prompt:
        'A uniform Nichrome wire has resistance R₀. If its radius is doubled (r → 2r) while keeping material, length ℓ, and temperature fixed, what is its new resistance?',
      options: [
        { id: 'r_half', label: 'R₀ / 2' },
        { id: 'r_quarter', label: 'R₀ / 4' },
        { id: 'r_double', label: '2 R₀' },
      ],
      correctOptionId: 'r_quarter',
      explanation:
        'Because A = πr² scales as r², doubling the radius quadruples cross-sectional area A → 4A, so R = ρℓ/A decreases by a factor of 4 (R₀/4).',
      presetLabel: 'Test r → 2r',
      preset: { mode: 'geometry_resistivity', material: 'nichrome', lengthM: 1.2, radiusMm: 1.2, temperatureC: 20 },
    },
    {
      id: 'pred-stretch-volume',
      ekTag: 'EK 11.3.A.2',
      prompt:
        'A cylindrical metal wire is drawn through a die at constant volume until its length doubles (ℓ → 2ℓ). By what factor does its resistance R change?',
      options: [
        { id: 'factor_2', label: '2× (doubles)' },
        { id: 'factor_4', label: '4× (quadruples)' },
        { id: 'factor_half', label: '1/2× (halves)' },
      ],
      correctOptionId: 'factor_4',
      explanation:
        'Constant volume V = Aℓ implies that doubling ℓ forces A → A/2. Thus R_new = ρ(2ℓ)/(A/2) = 4(ρℓ/A) = 4R₀!',
      presetLabel: 'Test 2ℓ, A/2',
      preset: { mode: 'geometry_resistivity', material: 'nichrome', lengthM: 2.4, radiusMm: 0.42, temperatureC: 20 },
    },
    {
      id: 'pred-linear-rho',
      ekTag: 'EK 11.3.A.2.iii',
      prompt:
        'A uniform bar of length L and area A has resistivity varying linearly from ρ₀ at x = 0 to 3ρ₀ at x = L (β = 2). Compared to a uniform bar of resistivity ρ₀, its total resistance is:',
      options: [
        { id: 'mult_1_5', label: '1.5× R_uniform' },
        { id: 'mult_2_0', label: '2.0× R_uniform' },
        { id: 'mult_3_0', label: '3.0× R_uniform' },
      ],
      correctOptionId: 'mult_2_0',
      explanation:
        'Integrating R = ∫₀ᴸ ρ₀(1 + 2x/L)/A dx = (ρ₀L/A)[1 + 2/2] = 2.0 × (ρ₀L/A), equal to the average resistivity (ρ₀ + 3ρ₀)/2 = 2ρ₀.',
      presetLabel: 'Load β = 2',
      preset: { mode: 'nonuniform_integral', profile: 'linear_gradient', gradientBeta: 2.0 },
    },
    {
      id: 'pred-ohmic-slope',
      ekTag: 'EK 11.3.B.1.iv',
      prompt:
        'Resistor A has twice the slope of Resistor B on a graph of Current I (vertical axis) vs. Potential Difference ΔV (horizontal axis). How do their resistances compare?',
      options: [
        { id: 'ra_half_rb', label: 'R_A = (1/2) R_B' },
        { id: 'ra_2_rb', label: 'R_A = 2 R_B' },
        { id: 'ra_eq_rb', label: 'R_A = R_B' },
      ],
      correctOptionId: 'ra_half_rb',
      explanation:
        'From I = (1/R)ΔV, the slope of I vs. ΔV equals 1/R (conductance). Twice the slope means half the resistance: R_A = R_B / 2.',
      presetLabel: 'Test I vs. ΔV',
      preset: { mode: 'ohms_law_iv', specimen: 'ohmic_resistor', nominalROhm: 4.0, deltaVV: 8.0 },
    },
  ];
}

export interface Skill3AProcedureStep {
  id: string;
  question: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  rationale: string;
}

export function buildSkill3AProcedure(): Skill3AProcedureStep[] {
  return [
    {
      id: 'proc-instruments',
      question:
        '1. To measure the resistivity ρ of an unknown cylindrical wire using a DC power supply, which instrument set & wiring is required?',
      options: [
        { id: 'av-meterstick', label: 'Ammeter in series, Voltmeter in parallel, Micrometer (for r), and Meterstick (for ℓ).' },
        { id: 'v-series', label: 'Voltmeter in series and Ammeter in parallel with a stopwatch.' },
        { id: 'thermometer-only', label: 'Only a thermometer and a protractor.' },
      ],
      correctOptionId: 'av-meterstick',
      rationale:
        'Series Ammeter + parallel Voltmeter determine R = ΔV/I; micrometer measures diameter/radius to compute A = πr²; meterstick measures active length ℓ.',
    },
    {
      id: 'proc-controls',
      question:
        '2. To reduce error from Joule heating (EK 11.3.A.2.ii & 11.3.B.1.iii) while measuring an ohmic metal wire’s resistivity ρ:',
      options: [
        { id: 'low-current', label: 'Use modest voltages/currents and take brief readings so wire temperature stays nearly constant.' },
        { id: 'max-voltage', label: 'Run maximum voltage continuously until the wire glows red-hot.' },
        { id: 'vary-radius', label: 'Change wire radius and length simultaneously in every trial.' },
      ],
      correctOptionId: 'low-current',
      rationale:
        'Large power dissipation P = I²R heats the wire, raising ρ(T) and curving the data away from a constant-ρ straight line.',
    },
    {
      id: 'proc-linearize',
      question:
        '3. After recording R = ΔV/I at five probe lengths ℓ, how should you graph the data to extract ρ with minimal uncertainty?',
      options: [
        { id: 'plot-r-vs-l', label: 'Plot R (vertical) vs. ℓ (horizontal); compute ρ = (best-fit slope) × A.' },
        { id: 'plot-i-vs-l', label: 'Plot I vs. ℓ and take the y-intercept as ρ.' },
        { id: 'single-point', label: 'Use only the shortest length trial and discard all other trials.' },
      ],
      correctOptionId: 'plot-r-vs-l',
      rationale:
        'Since R = (ρ/A)ℓ, plotting R vs. ℓ produces a straight line through the origin whose slope is ρ/A, so ρ = slope × (πr²).',
    },
  ];
}

export interface Skill3BClaim {
  id: string;
  ekTag: string;
  statement: string;
  isSupported: boolean;
  lawJustification: string;
  presetLabel: string;
  preset: Partial<Resistance113Params>;
}

export function buildSkill3BClaims(): Skill3BClaim[] {
  return [
    {
      id: 'claim-ohmic-temp',
      ekTag: 'EK 11.3.B.1.i–ii',
      statement:
        '“By definition in AP Physics C, an ohmic material has constant resistance for all currents and constant resistivity regardless of temperature.”',
      isSupported: true,
      lawJustification:
        'Supported by EK 11.3.B.1.i–ii: Ohmic materials obey Ohm’s law with constant R across all currents, and their resistivity ρ is constant regardless of temperature.',
      presetLabel: 'Load Ohmic',
      preset: { mode: 'ohms_law_iv', specimen: 'ohmic_resistor', deltaVV: 8.0, nominalROhm: 6.0 },
    },
    {
      id: 'claim-filament-ohmic',
      ekTag: 'EK 11.3.A.2.ii & 11.3.B.1.iii',
      statement:
        '“Because an incandescent tungsten filament glows hotter as ΔV increases, its I vs. ΔV graph curves downward — showing it is non-ohmic as R increases with temperature.”',
      isSupported: true,
      lawJustification:
        'Supported by EK 11.3.A.2.ii & 11.3.B.1.iii: Electrical energy converts into thermal energy, heating the conductor. Since metallic conductor resistivity increases with T, R rises and I grows slower than linearly with ΔV.',
      presetLabel: 'Load Filament',
      preset: { mode: 'ohms_law_iv', specimen: 'tungsten_filament', deltaVV: 10.0, nominalROhm: 4.0 },
    },
    {
      id: 'claim-slope-equals-r',
      ekTag: 'EK 11.3.B.1.iv',
      statement:
        '“On a graph with current I on the vertical axis and potential difference ΔV on the horizontal axis, the slope of the best-fit line equals the resistance R directly.”',
      isSupported: false,
      lawJustification:
        'Refuted by EK 11.3.B.1.iv: Since I = (1/R)ΔV, the slope of I vs. ΔV equals 1/R (not R!). You must take the reciprocal (R = 1/slope) to find resistance.',
      presetLabel: 'Check Graph',
      preset: { mode: 'ohms_law_iv', specimen: 'ohmic_resistor', deltaVV: 6.0, nominalROhm: 6.0 },
    },
    {
      id: 'claim-rho-depends-on-length',
      ekTag: 'EK 11.3.A.2.i',
      statement:
        '“Cutting a uniform copper wire in half cuts both its resistance R AND its material resistivity ρ in half.”',
      isSupported: false,
      lawJustification:
        'Refuted by EK 11.3.A.2.i: Resistivity ρ is a fundamental intrinsic property of the material’s atomic structure — cutting the wire halves R = ρℓ/A, while ρ remains unchanged.',
      presetLabel: 'Test Copper',
      preset: { mode: 'geometry_resistivity', material: 'copper', lengthM: 0.6, radiusMm: 0.6, temperatureC: 20 },
    },
  ];
}
