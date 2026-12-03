export type Inertia54Mode =
  | 'discrete_system'
  | 'rod_integral'
  | 'coaxial_rings'
  | 'parallel_axis';

export type RodDensityProfile =
  | 'uniform'
  | 'linear'
  | 'quadratic'
  | 'edge_heavy';

export type ParallelAxisShape = 'rod' | 'disk' | 'hoop' | 'plate';

export type Inertia54SkillTab = '1B' | '2A' | '2C' | '3A' | '3B';

export interface DiscreteMassItem {
  id: 'm1' | 'm2' | 'm3';
  label: string;
  color: string;
  massKg: number;
  radiusM: number;
  angleDeg: number;
}

export interface Inertia54Params {
  mode: Inertia54Mode;
  isPlaying: boolean;
  appliedTorqueNm: number;
  masses: [DiscreteMassItem, DiscreteMassItem, DiscreteMassItem];
  rodMassKg: number;
  rodLengthM: number;
  rodAxisFraction: number;
  rodDensityProfile: RodDensityProfile;
  rodSlicesN: number;
  rodActiveSliceIndex: number;
  ringTotalMassKg: number;
  ringInnerRadiusM: number;
  ringOuterRadiusM: number;
  ringDensityExponent: 0 | 1 | 2;
  ringSlicesN: number;
  ringActiveSliceIndex: number;
  parallelShape: ParallelAxisShape;
  parallelMassKg: number;
  parallelDimM: number;
  parallelOffsetDM: number;
}

export interface DiscreteMassBreakdown {
  id: 'm1' | 'm2' | 'm3';
  label: string;
  color: string;
  massKg: number;
  radiusM: number;
  angleDeg: number;
  inertiaKgM2: number;
  shareFraction: number;
}

export interface DiscreteSystemResult {
  items: DiscreteMassBreakdown[];
  totalMassKg: number;
  totalInertiaKgM2: number;
  radiusOfGyrationM: number;
  angularAccelRadS2: number;
}

export interface RodSliceData {
  index: number;
  xCenterM: number;
  dxM: number;
  lambdaKgPerM: number;
  dmKg: number;
  rFromAxisM: number;
  dIKgM2: number;
  normalizedDensity: number;
}

export interface RodIntegralResult {
  totalMassKg: number;
  lengthM: number;
  axisXM: number;
  cmXM: number;
  offsetFromCmM: number;
  exactInertiaKgM2: number;
  icmKgM2: number;
  parallelShiftKgM2: number;
  riemannInertiaKgM2: number;
  riemannErrorPercent: number;
  dimensionlessFactor: number;
  icmFractionLabel: string;
  densityFormulaText: string;
  angularAccelRadS2: number;
  slices: RodSliceData[];
  activeSlice: RodSliceData;
}

export interface RingSliceData {
  index: number;
  rInnerM: number;
  rOuterM: number;
  rMidM: number;
  drM: number;
  sigmaKgPerM2: number;
  dmKg: number;
  dIKgM2: number;
  normalizedDensity: number;
}

export interface CoaxialRingsResult {
  totalMassKg: number;
  innerRadiusM: number;
  outerRadiusM: number;
  densityExponent: 0 | 1 | 2;
  annulusInertiaKgM2: number;
  riemannInertiaKgM2: number;
  riemannErrorPercent: number;
  hoopInertiaKgM2: number;
  diskInertiaKgM2: number;
  shapeFactor: number;
  hoopAlphaRadS2: number;
  diskAlphaRadS2: number;
  annulusAlphaRadS2: number;
  diskToHoopAccelRatio: number;
  slices: RingSliceData[];
  activeSlice: RingSliceData;
}

export interface ParallelAxisResult {
  shape: ParallelAxisShape;
  shapeLabel: string;
  icmFormulaLabel: string;
  massKg: number;
  dimM: number;
  offsetDM: number;
  icmKgM2: number;
  shiftMd2KgM2: number;
  iParallelKgM2: number;
  ratioToIcm: number;
  isAtMinimum: boolean;
  alphaAtCmRadS2: number;
  alphaAtOffsetRadS2: number;
}

export interface Inertia54Result {
  mode: Inertia54Mode;
  activeInertiaKgM2: number;
  activeMassKg: number;
  activeAngularAccelRadS2: number;
  radiusOfGyrationM: number;
  discrete: DiscreteSystemResult;
  rod: RodIntegralResult;
  coaxial: CoaxialRingsResult;
  parallel: ParallelAxisResult;
}

export interface GraphPoint {
  x: number;
  y: number;
  label?: string;
  color?: string;
}

export interface Skill1BGraphSpec {
  title: string;
  subtitle: string;
  xLabel: string;
  yLabel: string;
  xUnit: string;
  yUnit: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curve: GraphPoint[];
  fillArea?: boolean;
  referenceLineY?: { value: number; label: string; color: string };
  verticalMarkers?: Array<{ x: number; label: string; color: string; dashed?: boolean }>;
  plottedPoints: GraphPoint[];
  caption: string;
  tableRows: Array<{ col1: string; col2: string; col3: string; highlight?: boolean }>;
  tableHeaders: [string, string, string];
}

export interface Skill2ADerivationStep {
  stepNumber: number;
  title: string;
  symbolic: string;
  explanation: string;
  numericNote?: string;
}

export interface Skill2AConfig {
  title: string;
  objectiveTag: string;
  finalSymbolic: string;
  finalNumeric: string;
  steps: Skill2ADerivationStep[];
}

export interface Skill2CComparisonRow {
  label: string;
  formula: string;
  inertiaKgM2: number;
  ratioToBase: number;
  alphaRadS2: number;
  accent: string;
  isCurrent?: boolean;
}

export interface Skill2CConfig {
  title: string;
  prompt: string;
  baseLabel: string;
  rows: Skill2CComparisonRow[];
  takeaway: string;
}

export interface Skill3AProcedureStep {
  index: number;
  action: string;
  measurement: string;
  purpose: string;
}

export interface Skill3AConfig {
  question: string;
  apparatus: string[];
  steps: Skill3AProcedureStep[];
  linearizationPlot: {
    xAxis: string;
    yAxis: string;
    slopeMeaning: string;
    interceptMeaning: string;
  };
  checkQuestion: {
    prompt: string;
    options: Array<{ id: string; text: string; isCorrect: boolean; feedback: string }>;
  };
}

export interface Skill3BClaimCard {
  id: string;
  ekCode: string;
  claim: string;
  verdict: 'supported' | 'refuted';
  reasoning: string;
  presetLabel: string;
  presetParams: Partial<Inertia54Params>;
}

export const DEFAULT_INERTIA54_PARAMS: Inertia54Params = {
  mode: 'discrete_system',
  isPlaying: false,
  appliedTorqueNm: 4.0,
  masses: [
    { id: 'm1', label: 'm₁', color: '#38bdf8', massKg: 2.0, radiusM: 0.6, angleDeg: 0 },
    { id: 'm2', label: 'm₂', color: '#34d399', massKg: 2.0, radiusM: 1.2, angleDeg: 120 },
    { id: 'm3', label: 'm₃', color: '#fbbf24', massKg: 1.5, radiusM: 1.6, angleDeg: 240 },
  ],
  rodMassKg: 3.0,
  rodLengthM: 2.4,
  rodAxisFraction: 0.5,
  rodDensityProfile: 'uniform',
  rodSlicesN: 16,
  rodActiveSliceIndex: 11,
  ringTotalMassKg: 4.0,
  ringInnerRadiusM: 0.55,
  ringOuterRadiusM: 1.15,
  ringDensityExponent: 0,
  ringSlicesN: 14,
  ringActiveSliceIndex: 9,
  parallelShape: 'rod',
  parallelMassKg: 3.0,
  parallelDimM: 2.4,
  parallelOffsetDM: 0.75,
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function sanitizeInertia54Params(raw: Inertia54Params): Inertia54Params {
  const outerR = clamp(raw.ringOuterRadiusM, 0.5, 1.8);
  const innerR = clamp(raw.ringInnerRadiusM, 0, Math.max(0, outerR - 0.05));
  const rodSlicesN = Math.round(clamp(raw.rodSlicesN, 6, 40));
  const ringSlicesN = Math.round(clamp(raw.ringSlicesN, 6, 28));

  return {
    ...raw,
    appliedTorqueNm: clamp(raw.appliedTorqueNm, 0.5, 12.0),
    masses: [
      {
        ...raw.masses[0],
        massKg: clamp(raw.masses[0].massKg, 0.2, 6.0),
        radiusM: clamp(raw.masses[0].radiusM, 0.1, 2.0),
      },
      {
        ...raw.masses[1],
        massKg: clamp(raw.masses[1].massKg, 0.2, 6.0),
        radiusM: clamp(raw.masses[1].radiusM, 0.1, 2.0),
      },
      {
        ...raw.masses[2],
        massKg: clamp(raw.masses[2].massKg, 0.2, 6.0),
        radiusM: clamp(raw.masses[2].radiusM, 0.1, 2.0),
      },
    ],
    rodMassKg: clamp(raw.rodMassKg, 0.5, 10.0),
    rodLengthM: clamp(raw.rodLengthM, 1.0, 4.0),
    rodAxisFraction: clamp(raw.rodAxisFraction, 0, 1),
    rodSlicesN,
    rodActiveSliceIndex: Math.round(clamp(raw.rodActiveSliceIndex, 0, rodSlicesN - 1)),
    ringTotalMassKg: clamp(raw.ringTotalMassKg, 0.5, 10.0),
    ringInnerRadiusM: innerR,
    ringOuterRadiusM: outerR,
    ringSlicesN,
    ringActiveSliceIndex: Math.round(clamp(raw.ringActiveSliceIndex, 0, ringSlicesN - 1)),
    parallelMassKg: clamp(raw.parallelMassKg, 0.5, 10.0),
    parallelDimM: clamp(raw.parallelDimM, 0.8, 3.2),
    parallelOffsetDM: clamp(raw.parallelOffsetDM, -1.5, 1.5),
  };
}

/**
 * Normalized dimensionless linear mass density weight w(u) on u = x/L in [0, 1],
 * satisfying integral_0^1 w(u) du = 1 so lambda(x) = (M / L) * w(x / L).
 */
export function evaluateRodWeight(profile: RodDensityProfile, u: number): number {
  const t = clamp(u, 0, 1);
  switch (profile) {
    case 'uniform':
      return 1;
    case 'linear':
      return 2 * t;
    case 'quadratic':
      return 3 * t * t;
    case 'edge_heavy': {
      const s = 2 * t - 1;
      return 0.5 * (1 + 3 * s * s);
    }
  }
}

export function getRodMoments(profile: RodDensityProfile): {
  mu1: number;
  mu2: number;
  icmFactor: number;
  icmFractionLabel: string;
  densityFormulaText: string;
  maxWeight: number;
} {
  switch (profile) {
    case 'uniform':
      return {
        mu1: 0.5,
        mu2: 1 / 3,
        icmFactor: 1 / 12,
        icmFractionLabel: '(1/12)ML²',
        densityFormulaText: 'λ(x) = M/L (uniform)',
        maxWeight: 1,
      };
    case 'linear':
      return {
        mu1: 2 / 3,
        mu2: 0.5,
        icmFactor: 1 / 18,
        icmFractionLabel: '(1/18)ML²',
        densityFormulaText: 'λ(x) = (2M/L²)x',
        maxWeight: 2,
      };
    case 'quadratic':
      return {
        mu1: 3 / 4,
        mu2: 3 / 5,
        icmFactor: 3 / 80,
        icmFractionLabel: '(3/80)ML²',
        densityFormulaText: 'λ(x) = (3M/L³)x²',
        maxWeight: 3,
      };
    case 'edge_heavy':
      return {
        mu1: 0.5,
        mu2: 11 / 30,
        icmFactor: 7 / 60,
        icmFractionLabel: '(7/60)ML²',
        densityFormulaText: 'λ(x) = (M/2L)[1 + 3(2x/L − 1)²]',
        maxWeight: 2,
      };
  }
}

export function computeDiscreteSystem(params: Inertia54Params): DiscreteSystemResult {
  const rawItems = params.masses.map((m) => ({
    ...m,
    inertiaKgM2: m.massKg * m.radiusM * m.radiusM,
  }));
  const totalMassKg = rawItems.reduce((acc, item) => acc + item.massKg, 0);
  const totalInertiaKgM2 = rawItems.reduce((acc, item) => acc + item.inertiaKgM2, 0);
  const items: DiscreteMassBreakdown[] = rawItems.map((item) => ({
    ...item,
    shareFraction: totalInertiaKgM2 > 1e-9 ? item.inertiaKgM2 / totalInertiaKgM2 : 0,
  }));

  return {
    items,
    totalMassKg,
    totalInertiaKgM2,
    radiusOfGyrationM: totalMassKg > 1e-9 ? Math.sqrt(totalInertiaKgM2 / totalMassKg) : 0,
    angularAccelRadS2: totalInertiaKgM2 > 1e-9 ? params.appliedTorqueNm / totalInertiaKgM2 : 0,
  };
}

export function computeRodIntegral(params: Inertia54Params): RodIntegralResult {
  const M = params.rodMassKg;
  const L = params.rodLengthM;
  const a = params.rodAxisFraction;
  const axisXM = a * L;
  const moments = getRodMoments(params.rodDensityProfile);
  const cmXM = moments.mu1 * L;
  const offsetFromCmM = axisXM - cmXM;
  const icmKgM2 = moments.icmFactor * M * L * L;
  const parallelShiftKgM2 = M * offsetFromCmM * offsetFromCmM;
  const exactInertiaKgM2 = M * L * L * (moments.mu2 - 2 * a * moments.mu1 + a * a);

  const N = params.rodSlicesN;
  const dxM = L / N;
  const slices: RodSliceData[] = [];
  let riemannInertiaKgM2 = 0;

  for (let i = 0; i < N; i++) {
    const xCenterM = (i + 0.5) * dxM;
    const u = xCenterM / L;
    const w = evaluateRodWeight(params.rodDensityProfile, u);
    const lambdaKgPerM = (M / L) * w;
    const dmKg = lambdaKgPerM * dxM;
    const rFromAxisM = Math.abs(xCenterM - axisXM);
    const dIKgM2 = rFromAxisM * rFromAxisM * dmKg;
    riemannInertiaKgM2 += dIKgM2;
    slices.push({
      index: i,
      xCenterM,
      dxM,
      lambdaKgPerM,
      dmKg,
      rFromAxisM,
      dIKgM2,
      normalizedDensity: clamp(w / moments.maxWeight, 0.12, 1),
    });
  }

  const activeIdx = Math.min(Math.max(0, params.rodActiveSliceIndex), slices.length - 1);
  const riemannErrorPercent =
    exactInertiaKgM2 > 1e-9
      ? (Math.abs(riemannInertiaKgM2 - exactInertiaKgM2) / exactInertiaKgM2) * 100
      : 0;

  return {
    totalMassKg: M,
    lengthM: L,
    axisXM,
    cmXM,
    offsetFromCmM,
    exactInertiaKgM2,
    icmKgM2,
    parallelShiftKgM2,
    riemannInertiaKgM2,
    riemannErrorPercent,
    dimensionlessFactor: exactInertiaKgM2 / (M * L * L),
    icmFractionLabel: moments.icmFractionLabel,
    densityFormulaText: moments.densityFormulaText,
    angularAccelRadS2: exactInertiaKgM2 > 1e-9 ? params.appliedTorqueNm / exactInertiaKgM2 : 0,
    slices,
    activeSlice: slices[activeIdx],
  };
}

export function computeCoaxialRings(params: Inertia54Params): CoaxialRingsResult {
  const M = params.ringTotalMassKg;
  const R1 = params.ringInnerRadiusM;
  const R2 = params.ringOuterRadiusM;
  const k = params.ringDensityExponent;

  // Exact integral for sigma(r) = C * r^k over [R1, R2]:
  // M = 2*pi*C*(R2^(k+2) - R1^(k+2))/(k+2)
  // I = 2*pi*C*(R2^(k+4) - R1^(k+4))/(k+4)
  //   = M * ((k+2)/(k+4)) * (R2^(k+4) - R1^(k+4)) / (R2^(k+2) - R1^(k+2))
  const denom = Math.pow(R2, k + 2) - Math.pow(R1, k + 2);
  const numer = Math.pow(R2, k + 4) - Math.pow(R1, k + 4);
  const annulusInertiaKgM2 =
    denom > 1e-12 ? M * ((k + 2) / (k + 4)) * (numer / denom) : M * R2 * R2;

  const C = denom > 1e-12 ? (M * (k + 2)) / (2 * Math.PI * denom) : 0;
  const maxSigma = C * Math.pow(R2, k);

  const N = params.ringSlicesN;
  const drM = (R2 - R1) / N;
  const slices: RingSliceData[] = [];
  let riemannInertiaKgM2 = 0;

  for (let i = 0; i < N; i++) {
    const rInnerM = R1 + i * drM;
    const rOuterM = rInnerM + drM;
    const rMidM = 0.5 * (rInnerM + rOuterM);
    const sigmaKgPerM2 = C * Math.pow(rMidM, k);
    const dmKg = sigmaKgPerM2 * 2 * Math.PI * rMidM * drM;
    const dIKgM2 = rMidM * rMidM * dmKg;
    riemannInertiaKgM2 += dIKgM2;
    slices.push({
      index: i,
      rInnerM,
      rOuterM,
      rMidM,
      drM,
      sigmaKgPerM2,
      dmKg,
      dIKgM2,
      normalizedDensity: maxSigma > 1e-9 ? clamp(sigmaKgPerM2 / maxSigma, 0.2, 1) : 1,
    });
  }

  const activeIdx = Math.min(Math.max(0, params.ringActiveSliceIndex), slices.length - 1);
  const hoopInertiaKgM2 = M * R2 * R2;
  const diskInertiaKgM2 = 0.5 * M * R2 * R2;
  const riemannErrorPercent =
    annulusInertiaKgM2 > 1e-9
      ? (Math.abs(riemannInertiaKgM2 - annulusInertiaKgM2) / annulusInertiaKgM2) * 100
      : 0;

  const hoopAlphaRadS2 = hoopInertiaKgM2 > 1e-9 ? params.appliedTorqueNm / hoopInertiaKgM2 : 0;
  const diskAlphaRadS2 = diskInertiaKgM2 > 1e-9 ? params.appliedTorqueNm / diskInertiaKgM2 : 0;
  const annulusAlphaRadS2 =
    annulusInertiaKgM2 > 1e-9 ? params.appliedTorqueNm / annulusInertiaKgM2 : 0;

  return {
    totalMassKg: M,
    innerRadiusM: R1,
    outerRadiusM: R2,
    densityExponent: k,
    annulusInertiaKgM2,
    riemannInertiaKgM2,
    riemannErrorPercent,
    hoopInertiaKgM2,
    diskInertiaKgM2,
    shapeFactor: hoopInertiaKgM2 > 1e-9 ? annulusInertiaKgM2 / hoopInertiaKgM2 : 1,
    hoopAlphaRadS2,
    diskAlphaRadS2,
    annulusAlphaRadS2,
    diskToHoopAccelRatio: hoopAlphaRadS2 > 1e-9 ? diskAlphaRadS2 / hoopAlphaRadS2 : 2,
    slices,
    activeSlice: slices[activeIdx],
  };
}

export function computeParallelAxis(params: Inertia54Params): ParallelAxisResult {
  const M = params.parallelMassKg;
  const dim = params.parallelDimM;
  const d = params.parallelOffsetDM;

  let shapeLabel = 'Uniform Thin Rod';
  let icmFormulaLabel = '(1/12)ML²';
  let icmKgM2 = (1 / 12) * M * dim * dim;

  if (params.parallelShape === 'disk') {
    shapeLabel = 'Solid Uniform Disk';
    icmFormulaLabel = '(1/2)MR²';
    const R = dim * 0.5;
    icmKgM2 = 0.5 * M * R * R;
  } else if (params.parallelShape === 'hoop') {
    shapeLabel = 'Thin Cylindrical Hoop';
    icmFormulaLabel = 'MR²';
    const R = dim * 0.5;
    icmKgM2 = M * R * R;
  } else if (params.parallelShape === 'plate') {
    shapeLabel = 'Rectangular Plate';
    icmFormulaLabel = '(1/12)M(a² + b²)';
    const a = dim;
    const b = 0.6 * dim;
    icmKgM2 = (1 / 12) * M * (a * a + b * b);
  }

  const shiftMd2KgM2 = M * d * d;
  const iParallelKgM2 = icmKgM2 + shiftMd2KgM2;
  const ratioToIcm = icmKgM2 > 1e-9 ? iParallelKgM2 / icmKgM2 : 1;

  return {
    shape: params.parallelShape,
    shapeLabel,
    icmFormulaLabel,
    massKg: M,
    dimM: dim,
    offsetDM: d,
    icmKgM2,
    shiftMd2KgM2,
    iParallelKgM2,
    ratioToIcm,
    isAtMinimum: Math.abs(d) < 0.015,
    alphaAtCmRadS2: icmKgM2 > 1e-9 ? params.appliedTorqueNm / icmKgM2 : 0,
    alphaAtOffsetRadS2: iParallelKgM2 > 1e-9 ? params.appliedTorqueNm / iParallelKgM2 : 0,
  };
}

export function computeInertia54State(rawParams: Inertia54Params): Inertia54Result {
  const params = sanitizeInertia54Params(rawParams);
  const discrete = computeDiscreteSystem(params);
  const rod = computeRodIntegral(params);
  const coaxial = computeCoaxialRings(params);
  const parallel = computeParallelAxis(params);

  let activeInertiaKgM2 = discrete.totalInertiaKgM2;
  let activeMassKg = discrete.totalMassKg;
  let activeAngularAccelRadS2 = discrete.angularAccelRadS2;

  if (params.mode === 'rod_integral') {
    activeInertiaKgM2 = rod.exactInertiaKgM2;
    activeMassKg = rod.totalMassKg;
    activeAngularAccelRadS2 = rod.angularAccelRadS2;
  } else if (params.mode === 'coaxial_rings') {
    activeInertiaKgM2 = coaxial.annulusInertiaKgM2;
    activeMassKg = coaxial.totalMassKg;
    activeAngularAccelRadS2 = coaxial.annulusAlphaRadS2;
  } else if (params.mode === 'parallel_axis') {
    activeInertiaKgM2 = parallel.iParallelKgM2;
    activeMassKg = parallel.massKg;
    activeAngularAccelRadS2 = parallel.alphaAtOffsetRadS2;
  }

  return {
    mode: params.mode,
    activeInertiaKgM2,
    activeMassKg,
    activeAngularAccelRadS2,
    radiusOfGyrationM: activeMassKg > 1e-9 ? Math.sqrt(activeInertiaKgM2 / activeMassKg) : 0,
    discrete,
    rod,
    coaxial,
    parallel,
  };
}

export function buildSkill1BGraph(
  params: Inertia54Params,
  result: Inertia54Result,
): Skill1BGraphSpec {
  if (params.mode === 'parallel_axis') {
    const p = result.parallel;
    const xMin = -1.5;
    const xMax = 1.5;
    const curve: GraphPoint[] = [];
    for (let i = 0; i <= 40; i++) {
      const d = xMin + (i / 40) * (xMax - xMin);
      curve.push({ x: d, y: p.icmKgM2 + p.massKg * d * d });
    }
    const yMaxRaw = p.icmKgM2 + p.massKg * 1.5 * 1.5;
    const yMax = Math.max(1, Math.ceil(yMaxRaw * 1.12));
    return {
      title: "Parallel Axis Curve I'(d) vs Offset d",
      subtitle: 'Quadratic minimum occurs strictly at d = 0 (through CM)',
      xLabel: 'Axis offset d',
      yLabel: "Rotational inertia I'",
      xUnit: 'm',
      yUnit: 'kg·m²',
      xMin,
      xMax,
      yMin: 0,
      yMax,
      curve,
      referenceLineY: { value: p.icmKgM2, label: `I_cm = ${p.icmKgM2.toFixed(2)}`, color: '#38bdf8' },
      verticalMarkers: [
        { x: 0, label: 'CM', color: '#38bdf8', dashed: true },
        { x: p.offsetDM, label: `d=${p.offsetDM.toFixed(2)}`, color: '#fbbf24', dashed: true },
      ],
      plottedPoints: [
        { x: 0, y: p.icmKgM2, label: 'Min (CM)', color: '#38bdf8' },
        { x: p.offsetDM, y: p.iParallelKgM2, label: `I'=${p.iParallelKgM2.toFixed(2)}`, color: '#fbbf24' },
      ],
      caption: "Slope of I' vs d² equals total mass M; y-intercept is I_cm.",
      tableHeaders: ['Axis Offset d (m)', 'Md² (kg·m²)', "I' (kg·m²)"],
      tableRows: [
        { col1: '0.00 (CM)', col2: '0.00', col3: p.icmKgM2.toFixed(2), highlight: p.isAtMinimum },
        {
          col1: `${p.offsetDM.toFixed(2)} (Now)`,
          col2: p.shiftMd2KgM2.toFixed(2),
          col3: p.iParallelKgM2.toFixed(2),
          highlight: !p.isAtMinimum,
        },
        {
          col1: '±1.20',
          col2: (p.massKg * 1.44).toFixed(2),
          col3: (p.icmKgM2 + p.massKg * 1.44).toFixed(2),
        },
      ],
    };
  }

  if (params.mode === 'rod_integral') {
    const r = result.rod;
    const curve: GraphPoint[] = [];
    let maxY = 0.5;
    for (let i = 0; i <= 48; i++) {
      const x = (i / 48) * r.lengthM;
      const w = evaluateRodWeight(params.rodDensityProfile, x / r.lengthM);
      const lambda = (r.totalMassKg / r.lengthM) * w;
      const y = (x - r.axisXM) * (x - r.axisXM) * lambda;
      if (y > maxY) maxY = y;
      curve.push({ x, y });
    }
    const yMax = Math.ceil(maxY * 1.18 * 10) / 10;
    const activeX = r.activeSlice.xCenterM;
    const activeY =
      (activeX - r.axisXM) * (activeX - r.axisXM) * r.activeSlice.lambdaKgPerM;
    return {
      title: 'Integrand Density r²λ(x) vs Position x',
      subtitle: 'Shaded area under curve equals I = ∫(x − x₀)²λ(x)dx',
      xLabel: 'Position x along rod',
      yLabel: 'Integrand r²λ(x)',
      xUnit: 'm',
      yUnit: 'kg·m',
      xMin: 0,
      xMax: r.lengthM,
      yMin: 0,
      yMax,
      curve,
      fillArea: true,
      verticalMarkers: [
        { x: r.axisXM, label: 'Axis', color: '#fbbf24', dashed: true },
        { x: r.cmXM, label: 'CM', color: '#38bdf8', dashed: true },
      ],
      plottedPoints: [
        { x: activeX, y: activeY, label: `dm #${r.activeSlice.index + 1}`, color: '#34d399' },
      ],
      caption: `Exact area = ${r.exactInertiaKgM2.toFixed(3)} kg·m²; ${params.rodSlicesN}-slice sum = ${r.riemannInertiaKgM2.toFixed(3)} kg·m².`,
      tableHeaders: ['Quantity', 'Formula', 'Value'],
      tableRows: [
        { col1: 'Exact ∫r²dm', col2: 'I_cm + M(x₀−x_cm)²', col3: `${r.exactInertiaKgM2.toFixed(3)} kg·m²`, highlight: true },
        { col1: `Riemann (N=${params.rodSlicesN})`, col2: 'Σ rᵢ² Δmᵢ', col3: `${r.riemannInertiaKgM2.toFixed(3)} kg·m²` },
        { col1: `Slice #${r.activeSlice.index + 1}`, col2: 'rᵢ² λ(xᵢ) Δx', col3: `${r.activeSlice.dIKgM2.toFixed(4)} kg·m²` },
      ],
    };
  }

  if (params.mode === 'coaxial_rings') {
    const c = result.coaxial;
    const curve: GraphPoint[] = [];
    const k = c.densityExponent;
    for (let i = 0; i <= 36; i++) {
      const r1 = (i / 36) * (c.outerRadiusM - 0.02);
      const denom = Math.pow(c.outerRadiusM, k + 2) - Math.pow(r1, k + 2);
      const numer = Math.pow(c.outerRadiusM, k + 4) - Math.pow(r1, k + 4);
      const val = denom > 1e-12 ? c.totalMassKg * ((k + 2) / (k + 4)) * (numer / denom) : c.hoopInertiaKgM2;
      curve.push({ x: r1, y: val });
    }
    const yMax = Math.ceil(c.hoopInertiaKgM2 * 1.15 * 10) / 10;
    return {
      title: 'Annulus Inertia I vs Inner Radius R₁',
      subtitle: 'Same total mass M & outer radius R₂: Solid Disk → Thin Hoop',
      xLabel: 'Inner radius R₁',
      yLabel: 'Rotational inertia I',
      xUnit: 'm',
      yUnit: 'kg·m²',
      xMin: 0,
      xMax: c.outerRadiusM,
      yMin: 0,
      yMax,
      curve,
      referenceLineY: {
        value: c.hoopInertiaKgM2,
        label: `Hoop MR₂² = ${c.hoopInertiaKgM2.toFixed(2)}`,
        color: '#fbbf24',
      },
      plottedPoints: [
        { x: 0, y: c.diskInertiaKgM2, label: 'Disk', color: '#38bdf8' },
        { x: c.innerRadiusM, y: c.annulusInertiaKgM2, label: 'Annulus', color: '#34d399' },
      ],
      caption: 'As R₁ → R₂ at fixed M, mass concentrates at the rim and I approaches MR₂².',
      tableHeaders: ['Body (Same M, R₂)', 'I / (MR₂²)', 'I (kg·m²)'],
      tableRows: [
        { col1: 'Solid Disk (R₁=0)', col2: '0.500', col3: c.diskInertiaKgM2.toFixed(2) },
        {
          col1: `Annulus (R₁=${c.innerRadiusM.toFixed(2)})`,
          col2: c.shapeFactor.toFixed(3),
          col3: c.annulusInertiaKgM2.toFixed(2),
          highlight: true,
        },
        { col1: 'Thin Hoop (R₁→R₂)', col2: '1.000', col3: c.hoopInertiaKgM2.toFixed(2) },
      ],
    };
  }

  // Discrete system: I_i vs r_i quadratic scaling curve for m1 plus all 3 plotted masses
  const d = result.discrete;
  const refMass = d.items[0].massKg;
  const curve: GraphPoint[] = [];
  for (let i = 0; i <= 32; i++) {
    const r = (i / 32) * 2.0;
    curve.push({ x: r, y: refMass * r * r });
  }
  const maxItemI = Math.max(...d.items.map((item) => item.inertiaKgM2), refMass * 4);
  const yMax = Math.max(1, Math.ceil(maxItemI * 1.15));

  return {
    title: 'Point-Mass Contribution Iᵢ = mᵢrᵢ² vs Radius r',
    subtitle: `Curve shows m₁ = ${refMass.toFixed(1)} kg; dots plot all 3 masses`,
    xLabel: 'Perpendicular radius r',
    yLabel: 'Contribution Iᵢ',
    xUnit: 'm',
    yUnit: 'kg·m²',
    xMin: 0,
    xMax: 2.0,
    yMin: 0,
    yMax,
    curve,
    plottedPoints: d.items.map((item) => ({
      x: item.radiusM,
      y: item.inertiaKgM2,
      label: item.label,
      color: item.color,
    })),
    caption: 'Doubling radius r quadruples Iᵢ because rotational inertia scales as r².',
    tableHeaders: ['Mass', 'r (m)', 'mᵢrᵢ² (kg·m²)'],
    tableRows: d.items.map((item) => ({
      col1: `${item.label} (${item.massKg.toFixed(1)} kg)`,
      col2: item.radiusM.toFixed(2),
      col3: `${item.inertiaKgM2.toFixed(2)} (${Math.round(item.shareFraction * 100)}%)`,
      highlight: item.shareFraction >= 0.45,
    })),
  };
}

export function buildSkill2ADerivation(
  params: Inertia54Params,
  result: Inertia54Result,
): Skill2AConfig {
  if (params.mode === 'rod_integral') {
    const r = result.rod;
    const isCenter = Math.abs(params.rodAxisFraction - 0.5) < 0.02;
    const isEnd = params.rodAxisFraction < 0.02 || params.rodAxisFraction > 0.98;
    const uniformClosed = isCenter
      ? 'I = (1/12)ML²'
      : isEnd
        ? 'I = (1/3)ML²'
        : `I = [(1/12) + (${(params.rodAxisFraction - 0.5).toFixed(2)})²]ML²`;

    return {
      title: 'Thin Rod Calculus Derivation',
      objectiveTag: 'LO 5.4.A • EK 5.4.A.4',
      finalSymbolic:
        params.rodDensityProfile === 'uniform'
          ? uniformClosed
          : `I = ${r.icmFractionLabel} + M(x₀ − x_cm)²`,
      finalNumeric: `I = ${r.exactInertiaKgM2.toFixed(3)} kg·m²`,
      steps: [
        {
          stepNumber: 1,
          title: 'Define differential mass dm',
          symbolic: `dm = λ(x) dx,  ${r.densityFormulaText}`,
          explanation: 'Slice the thin rod into elements of width dx at coordinate x ∈ [0, L].',
          numericNote: `Slice #${r.activeSlice.index + 1}: Δm = ${r.activeSlice.dmKg.toFixed(3)} kg`,
        },
        {
          stepNumber: 2,
          title: 'Express perpendicular distance r',
          symbolic: 'r(x) = |x − x₀|',
          explanation: 'Measure distance perpendicularly from the chosen pivot axis x₀.',
          numericNote: `x₀ = ${r.axisXM.toFixed(2)} m, active r = ${r.activeSlice.rFromAxisM.toFixed(2)} m`,
        },
        {
          stepNumber: 3,
          title: 'Set up the definite integral',
          symbolic: 'I = ∫₀ᴸ (x − x₀)² λ(x) dx',
          explanation: 'Integrate r² dm from the left end x = 0 to the right end x = L.',
        },
        {
          stepNumber: 4,
          title: 'Evaluate & cross-check via CM',
          symbolic: `I = ${r.dimensionlessFactor.toFixed(4)} ML² = I_cm + M(x₀ − x_cm)²`,
          explanation: 'Result matches parallel-axis shift from the exact center of mass.',
          numericNote: `${r.icmKgM2.toFixed(3)} + ${r.parallelShiftKgM2.toFixed(3)} = ${r.exactInertiaKgM2.toFixed(3)} kg·m²`,
        },
      ],
    };
  }

  if (params.mode === 'coaxial_rings') {
    const c = result.coaxial;
    const k = c.densityExponent;
    const sigmaExpr = k === 0 ? 'σ = M / [π(R₂² − R₁²)]' : `σ(r) = C·r${k === 2 ? '²' : ''}`;
    const closedExpr =
      k === 0
        ? 'I = (1/2)M(R₁² + R₂²)'
        : `I = (${k + 2}/${k + 4})M · (R₂^${k + 4} − R₁^${k + 4}) / (R₂^${k + 2} − R₁^${k + 2})`;

    return {
      title: 'Coaxial Ring Shell Integration',
      objectiveTag: 'LO 5.4.A • EK 5.4.A.4',
      finalSymbolic: closedExpr,
      finalNumeric: `I = ${c.annulusInertiaKgM2.toFixed(3)} kg·m²`,
      steps: [
        {
          stepNumber: 1,
          title: 'Choose concentric ring element dm',
          symbolic: 'dA = 2πr dr  ⇒  dm = σ(r)·2πr dr',
          explanation: 'Every point on a thin ring of radius r lies at the same distance r from the central axis.',
          numericNote: `Ring #${c.activeSlice.index + 1} at r = ${c.activeSlice.rMidM.toFixed(2)} m: Δm = ${c.activeSlice.dmKg.toFixed(3)} kg`,
        },
        {
          stepNumber: 2,
          title: 'Normalize areal density σ(r)',
          symbolic: `${sigmaExpr}`,
          explanation: 'Ensure ∫ dm from R₁ to R₂ equals total mass M.',
        },
        {
          stepNumber: 3,
          title: 'Integrate r² dm from R₁ to R₂',
          symbolic: `I = ∫[R₁→R₂] r² · σ(r)(2πr dr) = 2πC ∫ r^${k + 3} dr`,
          explanation: 'Factor out constants and integrate the power of r across the annular region.',
        },
        {
          stepNumber: 4,
          title: 'Verify limiting shapes',
          symbolic: 'R₁ → 0 ⇒ Solid Disk (½MR₂²)  |  R₁ → R₂ ⇒ Thin Hoop (MR₂²)',
          explanation: 'The single annular formula unifies both solid disks and thin cylindrical shells.',
          numericNote: `Shape factor I/(MR₂²) = ${c.shapeFactor.toFixed(3)}`,
        },
      ],
    };
  }

  if (params.mode === 'parallel_axis') {
    const p = result.parallel;
    return {
      title: 'Parallel Axis Theorem Derivation',
      objectiveTag: 'LO 5.4.B • EK 5.4.B.1–2',
      finalSymbolic: `I' = ${p.icmFormulaLabel} + Md²`,
      finalNumeric: `I' = ${p.iParallelKgM2.toFixed(3)} kg·m²`,
      steps: [
        {
          stepNumber: 1,
          title: 'Shift coordinates from CM',
          symbolic: 'r⃗_i′ = r⃗_i,cm − d⃗',
          explanation: 'Relate each mass element position to the offset parallel axis separated by distance d.',
        },
        {
          stepNumber: 2,
          title: 'Expand squared distance',
          symbolic: "I' = ∫ |r⃗_cm − d⃗|² dm = ∫ r²_cm dm − 2d⃗·∫ r⃗_cm dm + d²∫ dm",
          explanation: 'Apply the definition I = ∫ r² dm to the shifted coordinates.',
        },
        {
          stepNumber: 3,
          title: 'Eliminate the cross term at CM',
          symbolic: '∫ r⃗_cm dm = M·r⃗_cm,rel = 0',
          explanation: 'By definition of the center of mass, the linear cross-term vanishes identically.',
        },
        {
          stepNumber: 4,
          title: 'Combine I_cm and Md²',
          symbolic: `I' = I_cm + Md² = ${p.icmFormulaLabel} + Md²`,
          explanation: 'Since Md² ≥ 0, rotational inertia is strictly minimized when d = 0 (at CM).',
          numericNote: `${p.icmKgM2.toFixed(3)} + ${p.shiftMd2KgM2.toFixed(3)} = ${p.iParallelKgM2.toFixed(3)} kg·m²`,
        },
      ],
    };
  }

  const d = result.discrete;
  return {
    title: 'Discrete Rigid System Summation',
    objectiveTag: 'LO 5.4.A • EK 5.4.A.2–3',
    finalSymbolic: 'I_tot = Σ mᵢrᵢ² = m₁r₁² + m₂r₂² + m₃r₃²',
    finalNumeric: `I_tot = ${d.totalInertiaKgM2.toFixed(3)} kg·m²`,
    steps: [
      {
        stepNumber: 1,
        title: 'Single point-mass inertia',
        symbolic: 'Iᵢ = mᵢ rᵢ²',
        explanation: 'Use the perpendicular distance rᵢ from the rotation axis to each mass.',
      },
      {
        stepNumber: 2,
        title: 'Sum all discrete components',
        symbolic: 'I_tot = Σ Iᵢ = m₁r₁² + m₂r₂² + m₃r₃²',
        explanation: 'Rotational inertia is a scalar additive quantity for masses sharing the same axis.',
        numericNote: d.items.map((x) => x.inertiaKgM2.toFixed(2)).join(' + ') + ` = ${d.totalInertiaKgM2.toFixed(2)}`,
      },
      {
        stepNumber: 3,
        title: 'Connect to rotational resistance',
        symbolic: 'α = τ_net / I_tot',
        explanation: 'For the same applied torque τ, larger I_tot produces smaller angular acceleration α.',
        numericNote: `α = ${params.appliedTorqueNm.toFixed(1)} / ${d.totalInertiaKgM2.toFixed(2)} = ${d.angularAccelRadS2.toFixed(2)} rad/s²`,
      },
    ],
  };
}

export function buildSkill2CComparison(
  params: Inertia54Params,
  result: Inertia54Result,
): Skill2CConfig {
  const tau = params.appliedTorqueNm;
  if (params.mode === 'coaxial_rings') {
    const c = result.coaxial;
    return {
      title: 'Same-Mass, Same-Radius Shape Race',
      prompt: `Comparing equal-mass (M = ${c.totalMassKg.toFixed(1)} kg, R₂ = ${c.outerRadiusM.toFixed(2)} m) bodies under identical torque τ = ${tau.toFixed(1)} N·m:`,
      baseLabel: 'Solid Disk',
      rows: [
        {
          label: 'Solid Uniform Disk',
          formula: '½MR₂²',
          inertiaKgM2: c.diskInertiaKgM2,
          ratioToBase: 1,
          alphaRadS2: c.diskAlphaRadS2,
          accent: '#38bdf8',
        },
        {
          label: `Annulus (R₁=${c.innerRadiusM.toFixed(2)} m)`,
          formula: `${c.shapeFactor.toFixed(2)}MR₂²`,
          inertiaKgM2: c.annulusInertiaKgM2,
          ratioToBase: c.diskInertiaKgM2 > 1e-9 ? c.annulusInertiaKgM2 / c.diskInertiaKgM2 : 1,
          alphaRadS2: c.annulusAlphaRadS2,
          accent: '#34d399',
          isCurrent: true,
        },
        {
          label: 'Thin Hoop / Shell',
          formula: 'MR₂²',
          inertiaKgM2: c.hoopInertiaKgM2,
          ratioToBase: 2,
          alphaRadS2: c.hoopAlphaRadS2,
          accent: '#fbbf24',
        },
      ],
      takeaway: `The thin hoop has 2.0× the rotational inertia of the solid disk, so under the same torque the solid disk accelerates 2.0× faster (α_disk = ${c.diskAlphaRadS2.toFixed(2)} vs α_hoop = ${c.hoopAlphaRadS2.toFixed(2)} rad/s²).`,
    };
  }

  if (params.mode === 'rod_integral') {
    const r = result.rod;
    const M = r.totalMassKg;
    const L = r.lengthM;
    const iLeft = computeRodIntegral({ ...params, rodAxisFraction: 0 }).exactInertiaKgM2;
    const iRight = computeRodIntegral({ ...params, rodAxisFraction: 1 }).exactInertiaKgM2;
    const base = Math.max(1e-9, r.icmKgM2);
    return {
      title: 'Pivot Axis Location Comparison',
      prompt: `Same rod (M = ${M.toFixed(1)} kg, L = ${L.toFixed(1)} m, ${params.rodDensityProfile}) pivoted at different perpendicular axes:`,
      baseLabel: 'Through CM',
      rows: [
        {
          label: `Through CM (x=${r.cmXM.toFixed(2)} m)`,
          formula: r.icmFractionLabel,
          inertiaKgM2: r.icmKgM2,
          ratioToBase: 1,
          alphaRadS2: tau / base,
          accent: '#38bdf8',
          isCurrent: Math.abs(r.axisXM - r.cmXM) < 0.05,
        },
        {
          label: `Current Axis (x=${r.axisXM.toFixed(2)} m)`,
          formula: `${r.dimensionlessFactor.toFixed(3)}ML²`,
          inertiaKgM2: r.exactInertiaKgM2,
          ratioToBase: r.exactInertiaKgM2 / base,
          alphaRadS2: r.angularAccelRadS2,
          accent: '#34d399',
          isCurrent: true,
        },
        {
          label: 'Left End (x = 0)',
          formula: `${(iLeft / (M * L * L)).toFixed(3)}ML²`,
          inertiaKgM2: iLeft,
          ratioToBase: iLeft / base,
          alphaRadS2: tau / Math.max(1e-9, iLeft),
          accent: '#fbbf24',
        },
        {
          label: `Right End (x = ${L.toFixed(1)} m)`,
          formula: `${(iRight / (M * L * L)).toFixed(3)}ML²`,
          inertiaKgM2: iRight,
          ratioToBase: iRight / base,
          alphaRadS2: tau / Math.max(1e-9, iRight),
          accent: '#f472b6',
        },
      ],
      takeaway:
        params.rodDensityProfile === 'uniform'
          ? 'For a uniform rod, pivoting at an end yields 4.0× the inertia of pivoting at the center (⅓ML² vs ¹⁄₁₂ML²).'
          : 'For a nonuniform rod, pivoting at the lighter end yields a larger I than the heavier end because more mass sits far from the axis.',
    };
  }

  if (params.mode === 'parallel_axis') {
    const p = result.parallel;
    const base = Math.max(1e-9, p.icmKgM2);
    const iHalf = p.icmKgM2 + p.massKg * 0.5 * 0.5;
    const iOne = p.icmKgM2 + p.massKg * 1.0 * 1.0;
    return {
      title: 'Axis Offset Sensitivity Comparison',
      prompt: `Comparing ${p.shapeLabel} (M = ${p.massKg.toFixed(1)} kg) as the parallel axis shifts away from CM:`,
      baseLabel: 'CM Axis (d = 0)',
      rows: [
        {
          label: 'Through CM (d = 0 m)',
          formula: p.icmFormulaLabel,
          inertiaKgM2: p.icmKgM2,
          ratioToBase: 1,
          alphaRadS2: p.alphaAtCmRadS2,
          accent: '#38bdf8',
          isCurrent: p.isAtMinimum,
        },
        {
          label: 'Offset d = 0.50 m',
          formula: 'I_cm + 0.25M',
          inertiaKgM2: iHalf,
          ratioToBase: iHalf / base,
          alphaRadS2: tau / iHalf,
          accent: '#a78bfa',
        },
        {
          label: `Current d = ${Math.abs(p.offsetDM).toFixed(2)} m`,
          formula: 'I_cm + Md²',
          inertiaKgM2: p.iParallelKgM2,
          ratioToBase: p.ratioToIcm,
          alphaRadS2: p.alphaAtOffsetRadS2,
          accent: '#34d399',
          isCurrent: !p.isAtMinimum,
        },
        {
          label: 'Offset d = 1.00 m',
          formula: 'I_cm + 1.00M',
          inertiaKgM2: iOne,
          ratioToBase: iOne / base,
          alphaRadS2: tau / iOne,
          accent: '#fbbf24',
        },
      ],
      takeaway: `Shifting the axis by |d| = ${Math.abs(p.offsetDM).toFixed(2)} m multiplies rotational inertia by ${p.ratioToIcm.toFixed(2)}× and cuts angular acceleration to ${(100 / p.ratioToIcm).toFixed(0)}% of the CM value.`,
    };
  }

  const d = result.discrete;
  const compactI = d.items.reduce((sum, m) => sum + m.massKg * 0.5 * 0.5, 0);
  const rimI = d.items.reduce((sum, m) => sum + m.massKg * 1.5 * 1.5, 0);
  return {
    title: 'Mass Distribution Configuration Comparison',
    prompt: `Same total mass (M = ${d.totalMassKg.toFixed(1)} kg) arranged at different radial distances:`,
    baseLabel: 'All at r = 0.5 m',
    rows: [
      {
        label: 'Compact (all r = 0.5 m)',
        formula: '0.25·M_tot',
        inertiaKgM2: compactI,
        ratioToBase: 1,
        alphaRadS2: tau / Math.max(1e-9, compactI),
        accent: '#38bdf8',
      },
      {
        label: 'Current Arrangement',
        formula: 'Σ mᵢrᵢ²',
        inertiaKgM2: d.totalInertiaKgM2,
        ratioToBase: d.totalInertiaKgM2 / Math.max(1e-9, compactI),
        alphaRadS2: d.angularAccelRadS2,
        accent: '#34d399',
        isCurrent: true,
      },
      {
        label: 'Rim-Loaded (all r = 1.5 m)',
        formula: '2.25·M_tot',
        inertiaKgM2: rimI,
        ratioToBase: rimI / Math.max(1e-9, compactI),
        alphaRadS2: tau / Math.max(1e-9, rimI),
        accent: '#fbbf24',
      },
    ],
    takeaway: 'Tripling every mass radius from 0.5 m to 1.5 m increases rotational inertia by 9.0× while total mass stays completely unchanged.',
  };
}

export function buildSkill3AExperiment(
  params: Inertia54Params,
  result: Inertia54Result,
): Skill3AConfig {
  if (params.mode === 'parallel_axis') {
    const p = result.parallel;
    return {
      question: `How can you experimentally verify I' = I_cm + Md² and determine I_cm of a ${p.shapeLabel.toLowerCase()}?`,
      apparatus: [
        'Low-friction rotary motion sensor & spindle',
        'Step pulley of known radius r_p + hanging mass m_h',
        'Meterstick / caliper to measure offset d & mass scale',
      ],
      steps: [
        {
          index: 1,
          action: 'Mount rigid body at offset d = 0 (CM) and hang mass m_h over pulley r_p.',
          measurement: 'Record ω(t) during release; extract slope α = dω/dt.',
          purpose: 'Compute net torque τ = r_p·m_h(g − r_p·α) and I_exp = τ / α.',
        },
        {
          index: 2,
          action: 'Shift mounting hole to at least 5 parallel offsets d (e.g., 0.2 to 1.2 m).',
          measurement: 'Repeat torque-release trials 3× per offset to average α(d).',
          purpose: 'Reduce random timing error and map how I′ depends on d.',
        },
        {
          index: 3,
          action: 'Linearize data by plotting measured I′ on the vertical axis vs d² on the horizontal axis.',
          measurement: 'Fit a straight line I′ = (slope)·d² + (intercept).',
          purpose: 'Confirm slope matches total mass M and y-intercept equals I_cm.',
        },
      ],
      linearizationPlot: {
        xAxis: 'd² (m²)',
        yAxis: "Measured I' (kg·m²)",
        slopeMeaning: `Total mass M = ${p.massKg.toFixed(1)} kg`,
        interceptMeaning: `I_cm = ${p.icmKgM2.toFixed(2)} kg·m²`,
      },
      checkQuestion: {
        prompt: 'If you plot measured I′ vs d² for a rigid rod, what physical quantity equals the slope of the best-fit line?',
        options: [
          {
            id: 'opt-m',
            text: 'Total mass M of the rod',
            isCorrect: true,
            feedback: "Correct! Since I' = M(d²) + I_cm is linear in d², the slope equals M and the y-intercept equals I_cm.",
          },
          {
            id: 'opt-icm',
            text: 'Center-of-mass inertia I_cm',
            isCorrect: false,
            feedback: 'Not quite — I_cm is the vertical y-intercept (at d² = 0), whereas the slope is M.',
          },
          {
            id: 'opt-halfm',
            text: 'Half the total mass (½M)',
            isCorrect: false,
            feedback: 'The parallel-axis shift term is +Md² with coefficient 1, so the slope is M, not ½M.',
          },
        ],
      },
    };
  }

  return {
    question: 'How can you experimentally measure the rotational inertia I of a rigid turntable assembly?',
    apparatus: [
      'Rotary motion sensor (measures θ(t) and ω(t))',
      'String wrapped around hub of radius r_p + slotted masses m_h',
      'Digital balance & meterstick',
    ],
    steps: [
      {
        index: 1,
        action: 'Wrap string around pulley hub (radius r_p) and attach hanging mass m_h.',
        measurement: 'Release from rest and log ω(t); fit linear slope α = Δω/Δt.',
        purpose: 'Obtain angular acceleration α directly from velocity-time linearity.',
      },
      {
        index: 2,
        action: 'Compute string tension accounting for downward acceleration a = r_p·α.',
        measurement: 'Calculate τ = r_p·T = r_p·m_h(g − r_p·α) (not simply r_p·m_h·g!).',
        purpose: 'Eliminate systematic overestimation of torque when m_h accelerates.',
      },
      {
        index: 3,
        action: 'Repeat with 5+ different hanging masses m_h and plot τ vs α.',
        measurement: 'Extract best-fit slope Δτ / Δα and intercept τ_friction.',
        purpose: 'Slope yields I directly while y-intercept isolates constant bearing friction.',
      },
    ],
    linearizationPlot: {
      xAxis: 'Angular acceleration α (rad/s²)',
      yAxis: 'Applied torque τ (N·m)',
      slopeMeaning: `Rotational inertia I = ${result.activeInertiaKgM2.toFixed(2)} kg·m²`,
      interceptMeaning: 'Bearing friction torque τ_f (N·m)',
    },
    checkQuestion: {
      prompt: 'Why should students compute τ = r_p·m_h(g − r_p·α) instead of τ = r_p·m_h·g in a falling-mass inertia lab?',
      options: [
        {
          id: 'opt-tension',
          text: 'Tension T is smaller than m_h·g while the hanging mass accelerates downward',
          isCorrect: true,
          feedback: 'Correct! By Newton’s 2nd law on the hanging mass, m_h·g − T = m_h·a = m_h·r_p·α, so T = m_h(g − r_p·α).',
        },
        {
          id: 'opt-gravity',
          text: 'Gravitational acceleration g decreases as the disk spins faster',
          isCorrect: false,
          feedback: 'g remains constant (~9.8 m/s²); it is the string tension T that is less than m_h·g during downward acceleration.',
        },
        {
          id: 'opt-friction',
          text: 'Because rotational inertia only depends on total mass M',
          isCorrect: false,
          feedback: 'Rotational inertia depends on both mass and its radial distribution (r²), and tension still requires subtracting m_h·a.',
        },
      ],
    },
  };
}

export function buildSkill3BClaims(): Skill3BClaimCard[] {
  return [
    {
      id: 'claim-hoop-disk',
      ekCode: 'EK 5.4.A.1 & Boundary',
      claim: 'A thin hoop and a solid puck of identical mass M and radius R have the same rotational inertia because their total masses are equal.',
      verdict: 'refuted',
      reasoning:
        'Refuted. Rotational inertia depends on mass distribution as r². All of the hoop’s mass lies at r = R (I = MR²), whereas the solid puck’s mass is distributed from 0 to R (I = ½MR²), so I_hoop = 2·I_disk.',
      presetLabel: 'Compare Hoop vs Disk',
      presetParams: {
        mode: 'coaxial_rings',
        ringTotalMassKg: 4.0,
        ringInnerRadiusM: 0.05,
        ringOuterRadiusM: 1.2,
        ringDensityExponent: 0,
        isPlaying: true,
      },
    },
    {
      id: 'claim-r-squared',
      ekCode: 'EK 5.4.A.2–3',
      claim: 'Moving every point mass on a massless rigid frame to twice its original distance from the axis increases the system’s rotational inertia by a factor of 4.',
      verdict: 'supported',
      reasoning:
        'Supported. Since I_tot = Σ mᵢrᵢ², replacing each rᵢ with 2rᵢ gives Σ mᵢ(2rᵢ)² = 4 Σ mᵢrᵢ² = 4I_tot, cutting angular acceleration α = τ/I to one-quarter.',
      presetLabel: 'Test 2× Radius Shift',
      presetParams: {
        mode: 'discrete_system',
        masses: [
          { id: 'm1', label: 'm₁', color: '#38bdf8', massKg: 2.0, radiusM: 1.6, angleDeg: 0 },
          { id: 'm2', label: 'm₂', color: '#34d399', massKg: 2.0, radiusM: 1.6, angleDeg: 120 },
          { id: 'm3', label: 'm₃', color: '#fbbf24', massKg: 2.0, radiusM: 1.6, angleDeg: 240 },
        ],
        isPlaying: true,
      },
    },
    {
      id: 'claim-nonuniform-rod',
      ekCode: 'EK 5.4.A.4',
      claim: 'For a thin rod whose linear density increases linearly from left to right (λ = αx), pivoting at the heavier right end gives a smaller rotational inertia than pivoting at the lighter left end.',
      verdict: 'supported',
      reasoning:
        'Supported. With λ = αx, x_cm = ⅔L lies closer to the right end (d = ⅓L) than the left end (d = ⅔L). By I = ∫r²dm or I_cm + Md², I_right = ⅙ML² < I_left = ½ML².',
      presetLabel: 'Load Tapered Rod',
      presetParams: {
        mode: 'rod_integral',
        rodDensityProfile: 'linear',
        rodAxisFraction: 1.0,
        rodMassKg: 3.0,
        rodLengthM: 2.4,
      },
    },
    {
      id: 'claim-parallel-min',
      ekCode: 'EK 5.4.B.1–2',
      claim: 'No parallel axis in the same plane can give a rigid body a smaller rotational inertia than the axis passing through its center of mass.',
      verdict: 'supported',
      reasoning:
        'Supported. By the parallel axis theorem I′ = I_cm + Md², both M > 0 and d² ≥ 0, so I′ ≥ I_cm with strict equality if and only if d = 0 (axis passes through CM).',
      presetLabel: 'Inspect CM Minimum',
      presetParams: {
        mode: 'parallel_axis',
        parallelShape: 'rod',
        parallelOffsetDM: 0.0,
        parallelMassKg: 3.0,
        parallelDimM: 2.4,
      },
    },
  ];
}
