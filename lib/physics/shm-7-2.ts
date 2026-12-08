/**
 * AP Physics C: Mechanics — Unit 7, Topic 7.2: Frequency and Period of SHM
 *
 * Pure deterministic physics & pedagogy engine (zero React / Three.js imports).
 *
 * Course and Exam Description (CED V.1, p. 128):
 * - LO 7.2.A: Describe the frequency and period of an object exhibiting SHM.
 * - EK 7.2.A.1: T = 2*pi / omega = 1 / f
 * - EK 7.2.A.1.i: T_s = 2*pi * sqrt(m / k)  (object-ideal-spring oscillator)
 * - EK 7.2.A.1.ii: T_p = 2*pi * sqrt(l / g) (simple pendulum, small angle)
 * - Suggested Skills: 1.C, 2.A, 2.D, 3.B
 */

export type Shm72Mode =
  | 'omega_period_freq'
  | 'spring_oscillator'
  | 'simple_pendulum'
  | 'paired_race_lab';

export type PlanetPresetId = 'moon' | 'mars' | 'earth' | 'jupiter' | 'custom';

export type SpringArrangement = 'single' | 'parallel' | 'series' | 'half_cut';

export type ScaleFactorOption = 0.25 | 0.5 | 1 | 2 | 4;

export type QualitativeCurveId =
  | 'T_vs_m'
  | 'T2_vs_m'
  | 'T_vs_k'
  | 'f_vs_k'
  | 'T_vs_l'
  | 'T2_vs_l'
  | 'T_vs_g'
  | 'T_vs_A'
  | 'f_vs_T';

export type DerivationId =
  | 'omega_T_f'
  | 'spring_period'
  | 'pendulum_period'
  | 'matched_spring_pendulum';

export interface Shm72Params {
  mode: Shm72Mode;
  /** Mode 1: directly controlled angular frequency omega (rad/s) */
  omegaDriver: number;
  /** Mode 1 / 2 / 4: linear oscillation amplitude A (m) */
  amplitude: number;
  /** Initial phase angle phi (deg) */
  phaseOffsetDeg: number;
  /** Modes 2 & 4: block mass m (kg) */
  mass: number;
  /** Modes 2 & 4: single-spring constant k (N/m) */
  springK: number;
  /** Modes 2 & 4: spring configuration */
  springArrangement: SpringArrangement;
  /** Modes 3 & 4: simple pendulum length l (m) */
  pendulumLength: number;
  /** Modes 3 & 4: initial angular displacement theta_0 (deg) */
  pendulumAngleDeg: number;
  /** Modes 3 & 4: pendulum bob mass (kg) — demonstrates mass independence */
  pendulumMass: number;
  /** Modes 2, 3, 4: gravitational field strength g (m/s^2) */
  gravity: number;
  /** Active planetary gravity preset */
  planetId: PlanetPresetId;
  /** Enable side-by-side Comparison Oscillator B in Modes 2 & 3 */
  compareEnabled: boolean;
  /** Mode 2 comparison B mass multiplier */
  scaleMassB: ScaleFactorOption;
  /** Mode 2 comparison B spring constant multiplier */
  scaleKB: ScaleFactorOption;
  /** Mode 2 comparison B amplitude multiplier */
  scaleAmplitudeB: ScaleFactorOption;
  /** Mode 3 comparison B length multiplier */
  scaleLengthB: ScaleFactorOption;
  /** Mode 3 comparison B gravity multiplier */
  scaleGravityB: ScaleFactorOption;
  /** Mode 3 comparison B bob mass multiplier */
  scalePendMassB: ScaleFactorOption;
}

export interface PlanetPreset {
  id: Exclude<PlanetPresetId, 'custom'>;
  name: string;
  gravity: number;
  subtitle: string;
  accentHex: string;
}

export const PLANET_PRESETS: PlanetPreset[] = [
  {
    id: 'moon',
    name: 'Moon',
    gravity: 1.62,
    subtitle: 'g ≈ 0.165 g⊕',
    accentHex: '#94a3b8',
  },
  {
    id: 'mars',
    name: 'Mars',
    gravity: 3.71,
    subtitle: 'g ≈ 0.378 g⊕',
    accentHex: '#f97316',
  },
  {
    id: 'earth',
    name: 'Earth',
    gravity: 9.81,
    subtitle: 'Standard g',
    accentHex: '#10b981',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    gravity: 24.79,
    subtitle: 'g ≈ 2.53 g⊕',
    accentHex: '#f59e0b',
  },
];

export const SPRING_ARRANGEMENTS: {
  id: SpringArrangement;
  label: string;
  shortFormula: string;
  kMultiplier: number;
  periodFactorLabel: string;
  note: string;
}[] = [
  {
    id: 'single',
    label: 'Single Spring',
    shortFormula: 'k_eff = k',
    kMultiplier: 1,
    periodFactorLabel: '1.00 T₀',
    note: 'Standard ideal massless spring of constant k.',
  },
  {
    id: 'parallel',
    label: 'Two Parallel',
    shortFormula: 'k_eff = 2k',
    kMultiplier: 2,
    periodFactorLabel: 'T₀ / √2',
    note: 'Identical springs side-by-side share displacement so forces add: F = -2kx.',
  },
  {
    id: 'series',
    label: 'Two in Series',
    shortFormula: 'k_eff = k/2',
    kMultiplier: 0.5,
    periodFactorLabel: '√2 · T₀',
    note: 'Identical springs end-to-end share tension and double stretch: k_eff = k/2.',
  },
  {
    id: 'half_cut',
    label: 'Cut in Half',
    shortFormula: 'k_eff = 2k',
    kMultiplier: 2,
    periodFactorLabel: 'T₀ / √2',
    note: 'Cutting a uniform spring to half its length doubles its stiffness: k_half = 2k.',
  },
];

export const SCALE_FACTOR_OPTIONS: ScaleFactorOption[] = [0.25, 0.5, 1, 2, 4];

export const DEFAULT_SHM72_PARAMS: Shm72Params = {
  mode: 'omega_period_freq',
  omegaDriver: 3.14,
  amplitude: 0.7,
  phaseOffsetDeg: 0,
  mass: 1.0,
  springK: 16.0,
  springArrangement: 'single',
  pendulumLength: 1.0,
  pendulumAngleDeg: 12,
  pendulumMass: 1.0,
  gravity: 9.81,
  planetId: 'earth',
  compareEnabled: true,
  scaleMassB: 4,
  scaleKB: 1,
  scaleAmplitudeB: 1,
  scaleLengthB: 4,
  scaleGravityB: 1,
  scalePendMassB: 1,
};

export interface Shm72DerivedMetrics {
  /** Effective spring constant accounting for arrangement */
  kEff: number;
  /** Primary oscillator angular frequency omega (rad/s) */
  omegaA: number;
  /** Primary oscillator period T (s) */
  periodA: number;
  /** Primary oscillator frequency f (Hz) */
  frequencyA: number;
  /** Comparison / secondary oscillator angular frequency (rad/s) */
  omegaB: number;
  /** Comparison / secondary oscillator period (s) */
  periodB: number;
  /** Comparison / secondary oscillator frequency (Hz) */
  frequencyB: number;
  /** Dimensionless ratio T_B / T_A */
  periodRatioBtoA: number;
  /** Dimensionless ratio f_B / f_A */
  freqRatioBtoA: number;
  /** Dimensionless ratio omega_B / omega_A */
  omegaRatioBtoA: number;
  /** Spring oscillator period T_s (s) */
  springPeriod: number;
  springFrequency: number;
  springOmega: number;
  /** Simple pendulum small-angle SHM period T_p (s) */
  pendulumSmallAnglePeriod: number;
  pendulumSmallAngleFreq: number;
  pendulumSmallAngleOmega: number;
  /** Exact nonlinear pendulum period via AGM elliptic integral (s) */
  pendulumExactPeriod: number;
  /** Percentage difference between exact nonlinear and small-angle SHM period */
  pendulumSmallAngleErrorPct: number;
  /** True when initial pendulum angle is within AP small-angle regime (<= 15 deg) */
  isSmallAngleValid: boolean;
  /** Length l = m*g/k_eff that makes T_p = T_s at the current gravity */
  matchedPendulumLength: number;
  /** True when T_p and T_s match within 1.5% in Paired Race mode */
  isPairedSynchronized: boolean;
  /** Identity check: |T * f - 1| */
  periodFreqProduct: number;
  /** Identity check: 2*pi / omega */
  twoPiOverOmega: number;
}

export interface Shm72InstantState {
  t: number;
  /** Primary normalized displacement in [-1, 1] */
  normA: number;
  /** Secondary / comparison normalized displacement in [-1, 1] */
  normB: number;
  /** Primary physical displacement: x (m) for spring/phasor, theta (rad) for pendulum */
  dispA: number;
  /** Primary physical velocity: v (m/s) or angular velocity (rad/s) */
  velA: number;
  /** Primary physical acceleration: a (m/s^2) or alpha (rad/s^2) */
  accA: number;
  /** Secondary physical displacement */
  dispB: number;
  /** Secondary physical velocity */
  velB: number;
  /** Mode 1 reference circle angle (rad) */
  phasorAngleRad: number;
  /** Completed cycles for Oscillator A */
  cyclesA: number;
  /** Completed cycles for Oscillator B */
  cyclesB: number;
  /** Progress within current period [0, 1) for A */
  cycleFractionA: number;
  /** Progress within current period [0, 1) for B */
  cycleFractionB: number;
  /** Paired mode spring x(t) (m) */
  springX: number;
  /** Paired mode pendulum theta(t) (rad) */
  pendulumThetaRad: number;
}

/**
 * Computes effective spring constant k_eff from arrangement.
 */
export function getEffectiveSpringK(
  springK: number,
  arrangement: SpringArrangement
): number {
  const safeK = Math.max(0.5, springK);
  switch (arrangement) {
    case 'parallel':
    case 'half_cut':
      return 2 * safeK;
    case 'series':
      return 0.5 * safeK;
    case 'single':
    default:
      return safeK;
  }
}

/**
 * Arithmetic-Geometric Mean (AGM) used to evaluate the exact complete
 * elliptic integral of the first kind for a nonlinear simple pendulum:
 *   T_exact = T_small / AGM(1, cos(theta0 / 2))
 */
export function computePendulumExactPeriodFactor(theta0Rad: number): number {
  const absTheta = Math.min(Math.abs(theta0Rad), Math.PI - 1e-4);
  if (absTheta < 1e-6) return 1;
  let a = 1;
  let b = Math.cos(absTheta / 2);
  for (let i = 0; i < 8; i += 1) {
    const nextA = 0.5 * (a + b);
    const nextB = Math.sqrt(a * b);
    a = nextA;
    b = nextB;
    if (Math.abs(a - b) < 1e-12) break;
  }
  return 1 / a;
}

/**
 * Length l = (m * g) / k_eff that yields T_p = T_s at the given gravity.
 */
export function computeMatchedPendulumLength(
  mass: number,
  kEff: number,
  gravity: number
): number {
  const safeM = Math.max(0.05, mass);
  const safeK = Math.max(0.5, kEff);
  const safeG = Math.max(0.1, gravity);
  return (safeM * safeG) / safeK;
}

/**
 * Computes all exact AP Physics C Topic 7.2 derived quantities.
 */
export function computeShm72Metrics(params: Shm72Params): Shm72DerivedMetrics {
  const safeM = Math.max(0.05, params.mass);
  const safeK = Math.max(0.5, params.springK);
  const kEff = getEffectiveSpringK(safeK, params.springArrangement);
  const safeL = Math.max(0.05, params.pendulumLength);
  const safeG = Math.max(0.2, params.gravity);
  const safeOmegaDriver = Math.max(0.2, params.omegaDriver);

  // Spring oscillator (EK 7.2.A.1.i)
  const springOmega = Math.sqrt(kEff / safeM);
  const springPeriod = (2 * Math.PI) / springOmega;
  const springFrequency = 1 / springPeriod;

  // Simple pendulum small-angle model (EK 7.2.A.1.ii)
  const pendulumSmallAngleOmega = Math.sqrt(safeG / safeL);
  const pendulumSmallAnglePeriod = (2 * Math.PI) / pendulumSmallAngleOmega;
  const pendulumSmallAngleFreq = 1 / pendulumSmallAnglePeriod;

  const theta0Rad = (params.pendulumAngleDeg * Math.PI) / 180;
  const exactFactor = computePendulumExactPeriodFactor(theta0Rad);
  const pendulumExactPeriod = pendulumSmallAnglePeriod * exactFactor;
  const pendulumSmallAngleErrorPct = (exactFactor - 1) * 100;
  const isSmallAngleValid = params.pendulumAngleDeg <= 15;

  const matchedPendulumLength = computeMatchedPendulumLength(safeM, kEff, safeG);
  const isPairedSynchronized =
    Math.abs(pendulumSmallAnglePeriod - springPeriod) /
      Math.max(springPeriod, 1e-6) <
    0.015;

  let omegaA = safeOmegaDriver;
  let periodA = (2 * Math.PI) / safeOmegaDriver;
  let frequencyA = 1 / periodA;

  let omegaB = omegaA;
  let periodB = periodA;
  let frequencyB = frequencyA;

  if (params.mode === 'spring_oscillator') {
    omegaA = springOmega;
    periodA = springPeriod;
    frequencyA = springFrequency;

    const massB = safeM * params.scaleMassB;
    const kB = kEff * params.scaleKB;
    omegaB = Math.sqrt(kB / massB);
    periodB = (2 * Math.PI) / omegaB;
    frequencyB = 1 / periodB;
  } else if (params.mode === 'simple_pendulum') {
    omegaA = pendulumSmallAngleOmega;
    periodA = pendulumSmallAnglePeriod;
    frequencyA = pendulumSmallAngleFreq;

    const lengthB = safeL * params.scaleLengthB;
    const gravityB = safeG * params.scaleGravityB;
    omegaB = Math.sqrt(gravityB / lengthB);
    periodB = (2 * Math.PI) / omegaB;
    frequencyB = 1 / periodB;
  } else if (params.mode === 'paired_race_lab') {
    // Primary A = Spring oscillator, Secondary B = Simple pendulum
    omegaA = springOmega;
    periodA = springPeriod;
    frequencyA = springFrequency;

    omegaB = pendulumSmallAngleOmega;
    periodB = pendulumSmallAnglePeriod;
    frequencyB = pendulumSmallAngleFreq;
  }

  return {
    kEff,
    omegaA,
    periodA,
    frequencyA,
    omegaB,
    periodB,
    frequencyB,
    periodRatioBtoA: periodB / Math.max(periodA, 1e-9),
    freqRatioBtoA: frequencyB / Math.max(frequencyA, 1e-9),
    omegaRatioBtoA: omegaB / Math.max(omegaA, 1e-9),
    springPeriod,
    springFrequency,
    springOmega,
    pendulumSmallAnglePeriod,
    pendulumSmallAngleFreq,
    pendulumSmallAngleOmega,
    pendulumExactPeriod,
    pendulumSmallAngleErrorPct,
    isSmallAngleValid,
    matchedPendulumLength,
    isPairedSynchronized,
    periodFreqProduct: periodA * frequencyA,
    twoPiOverOmega: (2 * Math.PI) / omegaA,
  };
}

/**
 * Evaluates exact instantaneous kinematic state at simulation time t (seconds).
 */
export function evaluateShm72AtTime(
  params: Shm72Params,
  t: number
): Shm72InstantState {
  const safeT = Math.max(0, t);
  const m = computeShm72Metrics(params);
  const phiRad = (params.phaseOffsetDeg * Math.PI) / 180;

  const phaseA = m.omegaA * safeT + phiRad;
  const phaseB = m.omegaB * safeT + phiRad;

  const normA = Math.cos(phaseA);
  const normB = Math.cos(phaseB);

  const cyclesA = safeT / Math.max(m.periodA, 1e-6);
  const cyclesB = safeT / Math.max(m.periodB, 1e-6);
  const cycleFractionA = cyclesA - Math.floor(cyclesA);
  const cycleFractionB = cyclesB - Math.floor(cyclesB);

  const theta0Rad = (params.pendulumAngleDeg * Math.PI) / 180;
  const springPhase = m.springOmega * safeT + phiRad;
  const pendPhase = m.pendulumSmallAngleOmega * safeT + phiRad;

  const springX = params.amplitude * Math.cos(springPhase);
  const pendulumThetaRad = theta0Rad * Math.cos(pendPhase);

  let dispA = params.amplitude * normA;
  let velA = -params.amplitude * m.omegaA * Math.sin(phaseA);
  let accA = -params.amplitude * m.omegaA * m.omegaA * normA;

  let dispB = params.amplitude * normB;
  let velB = -params.amplitude * m.omegaB * Math.sin(phaseB);

  if (params.mode === 'spring_oscillator') {
    const ampB = params.amplitude * params.scaleAmplitudeB;
    dispB = ampB * normB;
    velB = -ampB * m.omegaB * Math.sin(phaseB);
  } else if (params.mode === 'simple_pendulum') {
    dispA = theta0Rad * normA;
    velA = -theta0Rad * m.omegaA * Math.sin(phaseA);
    accA = -theta0Rad * m.omegaA * m.omegaA * normA;
    dispB = theta0Rad * normB;
    velB = -theta0Rad * m.omegaB * Math.sin(phaseB);
  } else if (params.mode === 'paired_race_lab') {
    dispA = springX;
    velA = -params.amplitude * m.springOmega * Math.sin(springPhase);
    accA = -params.amplitude * m.springOmega * m.springOmega * Math.cos(springPhase);
    dispB = pendulumThetaRad;
    velB = -theta0Rad * m.pendulumSmallAngleOmega * Math.sin(pendPhase);
  }

  return {
    t: safeT,
    normA,
    normB,
    dispA,
    velA,
    accA,
    dispB,
    velB,
    phasorAngleRad: phaseA,
    cyclesA,
    cyclesB,
    cycleFractionA,
    cycleFractionB,
    springX,
    pendulumThetaRad,
  };
}

// ---------------------------------------------------------------------------
// Skill 1.C — Qualitative Graph Sketches & Linearization Data
// ---------------------------------------------------------------------------

export interface QualitativeCurvePoint {
  x: number;
  y: number;
}

export interface QualitativeCurveSpec {
  id: QualitativeCurveId;
  shortLabel: string;
  title: string;
  xAxisLabel: string;
  yAxisLabel: string;
  equationLabel: string;
  shapeBadge: string;
  linearizationTip: string;
  domainMin: number;
  domainMax: number;
  rangeMin: number;
  rangeMax: number;
  points: QualitativeCurvePoint[];
  currentPoint: QualitativeCurvePoint;
  currentReadout: string;
}

export const QUALITATIVE_CURVE_OPTIONS: {
  id: QualitativeCurveId;
  shortLabel: string;
  group: 'spring' | 'pendulum' | 'general';
}[] = [
  { id: 'T_vs_m', shortLabel: 'T vs m', group: 'spring' },
  { id: 'T2_vs_m', shortLabel: 'T² vs m', group: 'spring' },
  { id: 'T_vs_k', shortLabel: 'T vs k', group: 'spring' },
  { id: 'T_vs_l', shortLabel: 'T vs l', group: 'pendulum' },
  { id: 'T2_vs_l', shortLabel: 'T² vs l', group: 'pendulum' },
  { id: 'T_vs_g', shortLabel: 'T vs g', group: 'pendulum' },
  { id: 'T_vs_A', shortLabel: 'T vs A', group: 'general' },
  { id: 'f_vs_T', shortLabel: 'f vs T', group: 'general' },
  { id: 'f_vs_k', shortLabel: 'f vs k', group: 'spring' },
];

export function buildQualitativeCurve(
  curveId: QualitativeCurveId,
  params: Shm72Params,
  samples = 48
): QualitativeCurveSpec {
  const metrics = computeShm72Metrics(params);
  const kEff = metrics.kEff;
  const g = Math.max(0.5, params.gravity);
  const m = Math.max(0.2, params.mass);
  const l = Math.max(0.25, params.pendulumLength);
  const pts: QualitativeCurvePoint[] = [];

  const sampleRange = (xMin: number, xMax: number, fn: (x: number) => number) => {
    for (let i = 0; i <= samples; i += 1) {
      const x = xMin + (i / samples) * (xMax - xMin);
      pts.push({ x, y: fn(x) });
    }
  };

  switch (curveId) {
    case 'T_vs_m': {
      const xMin = 0;
      const xMax = 8;
      const fn = (x: number) => 2 * Math.PI * Math.sqrt(x / kEff);
      sampleRange(xMin, xMax, fn);
      const yMax = Math.max(fn(xMax) * 1.12, 1);
      return {
        id: curveId,
        shortLabel: 'T vs m',
        title: 'Spring Period vs. Mass',
        xAxisLabel: 'Mass m (kg)',
        yAxisLabel: 'Period T_s (s)',
        equationLabel: 'T_s = 2π√(m / k)  ∝ √m',
        shapeBadge: 'Concave-down √ curve through (0, 0)',
        linearizationTip:
          'To linearize lab data and find k, plot T² vs. m (straight line with slope 4π²/k).',
        domainMin: xMin,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: m, y: metrics.springPeriod },
        currentReadout: `m = ${m.toFixed(2)} kg → T_s = ${metrics.springPeriod.toFixed(2)} s`,
      };
    }

    case 'T2_vs_m': {
      const xMin = 0;
      const xMax = 8;
      const fn = (x: number) => (4 * Math.PI * Math.PI * x) / kEff;
      sampleRange(xMin, xMax, fn);
      const yMax = Math.max(fn(xMax) * 1.12, 1);
      const slope = (4 * Math.PI * Math.PI) / kEff;
      return {
        id: curveId,
        shortLabel: 'T² vs m',
        title: 'Linearized Spring Graph: T² vs. Mass',
        xAxisLabel: 'Mass m (kg)',
        yAxisLabel: 'T_s² (s²)',
        equationLabel: 'T_s² = (4π² / k) · m',
        shapeBadge: 'Linear through origin • Slope = 4π² / k',
        linearizationTip: `Current slope = ${slope.toFixed(2)} s²/kg, so k_eff = 4π² / slope = ${kEff.toFixed(1)} N/m.`,
        domainMin: xMin,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: m, y: metrics.springPeriod * metrics.springPeriod },
        currentReadout: `m = ${m.toFixed(2)} kg → T_s² = ${(metrics.springPeriod ** 2).toFixed(2)} s²`,
      };
    }

    case 'T_vs_k': {
      const xMin = 4;
      const xMax = 100;
      const fn = (x: number) => 2 * Math.PI * Math.sqrt(m / x);
      sampleRange(xMin, xMax, fn);
      const yMax = Math.max(fn(xMin) * 1.1, 1);
      return {
        id: curveId,
        shortLabel: 'T vs k',
        title: 'Spring Period vs. Spring Constant',
        xAxisLabel: 'Spring Constant k_eff (N/m)',
        yAxisLabel: 'Period T_s (s)',
        equationLabel: 'T_s = 2π√(m / k)  ∝ 1/√k',
        shapeBadge: 'Decreasing concave-up curve (asymptotic to 0)',
        linearizationTip:
          'Stiffer springs exert a larger restoring force per meter, snapping the mass back faster (smaller T).',
        domainMin: 0,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: Math.min(kEff, xMax), y: metrics.springPeriod },
        currentReadout: `k_eff = ${kEff.toFixed(1)} N/m → T_s = ${metrics.springPeriod.toFixed(2)} s`,
      };
    }

    case 'f_vs_k': {
      const xMin = 0;
      const xMax = 100;
      const fn = (x: number) => (1 / (2 * Math.PI)) * Math.sqrt(x / m);
      sampleRange(xMin, xMax, fn);
      const yMax = Math.max(fn(xMax) * 1.12, 0.5);
      return {
        id: curveId,
        shortLabel: 'f vs k',
        title: 'Spring Frequency vs. Spring Constant',
        xAxisLabel: 'Spring Constant k_eff (N/m)',
        yAxisLabel: 'Frequency f_s (Hz)',
        equationLabel: 'f_s = (1/2π)√(k / m)  ∝ √k',
        shapeBadge: 'Concave-down √ curve through (0, 0)',
        linearizationTip:
          'Quadrupling k doubles the oscillation frequency f_s and halves the period T_s.',
        domainMin: xMin,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: Math.min(kEff, xMax), y: metrics.springFrequency },
        currentReadout: `k_eff = ${kEff.toFixed(1)} N/m → f_s = ${metrics.springFrequency.toFixed(2)} Hz`,
      };
    }

    case 'T_vs_l': {
      const xMin = 0;
      const xMax = 3.5;
      const fn = (x: number) => 2 * Math.PI * Math.sqrt(x / g);
      sampleRange(xMin, xMax, fn);
      const yMax = Math.max(fn(xMax) * 1.12, 1);
      return {
        id: curveId,
        shortLabel: 'T vs l',
        title: 'Pendulum Period vs. Length',
        xAxisLabel: 'String Length l (m)',
        yAxisLabel: 'Period T_p (s)',
        equationLabel: 'T_p = 2π√(l / g)  ∝ √l',
        shapeBadge: 'Concave-down √ curve through (0, 0)',
        linearizationTip:
          'Independent of bob mass m and small angle θ₀. Quadrupling l doubles T_p.',
        domainMin: xMin,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: l, y: metrics.pendulumSmallAnglePeriod },
        currentReadout: `l = ${l.toFixed(2)} m → T_p = ${metrics.pendulumSmallAnglePeriod.toFixed(2)} s`,
      };
    }

    case 'T2_vs_l': {
      const xMin = 0;
      const xMax = 3.5;
      const fn = (x: number) => (4 * Math.PI * Math.PI * x) / g;
      sampleRange(xMin, xMax, fn);
      const yMax = Math.max(fn(xMax) * 1.12, 1);
      const slope = (4 * Math.PI * Math.PI) / g;
      return {
        id: curveId,
        shortLabel: 'T² vs l',
        title: 'Linearized Pendulum Graph: T² vs. Length',
        xAxisLabel: 'String Length l (m)',
        yAxisLabel: 'T_p² (s²)',
        equationLabel: 'T_p² = (4π² / g) · l',
        shapeBadge: 'Linear through origin • Slope = 4π² / g',
        linearizationTip: `AP Lab classic: measure slope = ${slope.toFixed(2)} s²/m, then extract g = 4π² / slope = ${g.toFixed(2)} m/s².`,
        domainMin: xMin,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: {
          x: l,
          y: metrics.pendulumSmallAnglePeriod * metrics.pendulumSmallAnglePeriod,
        },
        currentReadout: `l = ${l.toFixed(2)} m → T_p² = ${(metrics.pendulumSmallAnglePeriod ** 2).toFixed(2)} s²`,
      };
    }

    case 'T_vs_g': {
      const xMin = 1.2;
      const xMax = 25;
      const fn = (x: number) => 2 * Math.PI * Math.sqrt(l / x);
      sampleRange(xMin, xMax, fn);
      const yMax = Math.max(fn(xMin) * 1.1, 1);
      return {
        id: curveId,
        shortLabel: 'T vs g',
        title: 'Pendulum Period vs. Gravitational Field g',
        xAxisLabel: 'Gravity g (m/s²)',
        yAxisLabel: 'Period T_p (s)',
        equationLabel: 'T_p = 2π√(l / g)  ∝ 1/√g',
        shapeBadge: 'Decreasing concave-up curve (Moon → Jupiter)',
        linearizationTip:
          'Weaker gravity (e.g., Moon) weakens the tangential restoring torque, lengthening T_p. Spring period T_s would be a flat horizontal line!',
        domainMin: 0,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: g, y: metrics.pendulumSmallAnglePeriod },
        currentReadout: `g = ${g.toFixed(2)} m/s² → T_p = ${metrics.pendulumSmallAnglePeriod.toFixed(2)} s`,
      };
    }

    case 'T_vs_A': {
      const xMin = 0.1;
      const xMax = 1.2;
      const activeT = metrics.periodA;
      sampleRange(xMin, xMax, () => activeT);
      const yMax = Math.max(activeT * 1.8, 1);
      return {
        id: curveId,
        shortLabel: 'T vs A',
        title: 'Isochronism: Period vs. Amplitude A',
        xAxisLabel: 'Amplitude A (m)',
        yAxisLabel: 'Period T (s)',
        equationLabel: 'T = const (independent of A)',
        shapeBadge: 'Horizontal line • Zero slope (dT/dA = 0)',
        linearizationTip:
          'Doubling A doubles the path length AND doubles the restoring force & average speed, so total time per cycle T stays identical.',
        domainMin: 0,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: params.amplitude, y: activeT },
        currentReadout: `A = ${params.amplitude.toFixed(2)} m → T = ${activeT.toFixed(2)} s (constant)`,
      };
    }

    case 'f_vs_T':
    default: {
      const xMin = 0.4;
      const xMax = 5.0;
      const fn = (x: number) => 1 / x;
      sampleRange(xMin, xMax, fn);
      const yMax = fn(xMin) * 1.1;
      const clampedT = Math.min(Math.max(metrics.periodA, xMin), xMax);
      return {
        id: 'f_vs_T',
        shortLabel: 'f vs T',
        title: 'Reciprocal Relation: Frequency vs. Period',
        xAxisLabel: 'Period T (s)',
        yAxisLabel: 'Frequency f (Hz)',
        equationLabel: 'f = 1 / T = ω / (2π)',
        shapeBadge: 'Inverse hyperbola • Area T·f = 1 cycle',
        linearizationTip:
          'Period is seconds per cycle; frequency is cycles per second. Their product is always exactly 1.',
        domainMin: 0,
        domainMax: xMax,
        rangeMin: 0,
        rangeMax: yMax,
        points: pts,
        currentPoint: { x: clampedT, y: 1 / clampedT },
        currentReadout: `T = ${metrics.periodA.toFixed(2)} s → f = ${metrics.frequencyA.toFixed(2)} Hz`,
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Skill 2.A — Symbolic Derivation Pathways
// ---------------------------------------------------------------------------

export interface DerivationStep {
  stepNumber: number;
  label: string;
  equation: string;
  justification: string;
}

export interface SymbolicDerivation {
  id: DerivationId;
  shortTitle: string;
  goalTitle: string;
  cedRef: string;
  targetEquation: string;
  steps: DerivationStep[];
  liveSubstitution: (params: Shm72Params, metrics: Shm72DerivedMetrics) => string;
}

export const SYMBOLIC_DERIVATIONS: SymbolicDerivation[] = [
  {
    id: 'omega_T_f',
    shortTitle: 'T = 2π/ω = 1/f',
    goalTitle: 'Relate Angular Frequency ω, Period T, and Frequency f',
    cedRef: 'EK 7.2.A.1',
    targetEquation: 'T = 2π / ω = 1 / f',
    steps: [
      {
        stepNumber: 1,
        label: 'SHM Position Function',
        equation: 'x(t) = A cos(ωt + φ)',
        justification:
          'The argument (ωt + φ) is the phase angle in radians.',
      },
      {
        stepNumber: 2,
        label: 'One Full Cycle Condition',
        equation: 'x(t + T) = x(t)  ⇒  ω(t + T) = ωt + 2π',
        justification:
          'Cosine repeats identically every 2π radians; T is the time for one complete cycle.',
      },
      {
        stepNumber: 3,
        label: 'Solve for Period T',
        equation: 'ωT = 2π  ⇒  T = 2π / ω',
        justification:
          'Dividing one revolution (2π rad) by angular rate ω (rad/s) yields seconds per cycle.',
      },
      {
        stepNumber: 4,
        label: 'Define Frequency f',
        equation: 'f = 1 / T = ω / (2π)',
        justification:
          'Frequency counts cycles per second (Hz = s⁻¹), the exact reciprocal of period T.',
      },
    ],
    liveSubstitution: (_p, m) =>
      `ω = ${m.omegaA.toFixed(2)} rad/s ⇒ T = 2π/${m.omegaA.toFixed(2)} = ${m.periodA.toFixed(2)} s, f = 1/${m.periodA.toFixed(2)} = ${m.frequencyA.toFixed(2)} Hz`,
  },
  {
    id: 'spring_period',
    shortTitle: 'Spring T_s',
    goalTitle: 'Derive Object–Ideal-Spring Period T_s = 2π√(m/k)',
    cedRef: 'EK 7.2.A.1.i',
    targetEquation: 'T_s = 2π√(m / k)',
    steps: [
      {
        stepNumber: 1,
        label: "Newton's 2nd Law + Hooke's Law",
        equation: 'ΣF_x = -kx = m(d²x/dt²)',
        justification:
          'An ideal spring exerts a linear restoring force proportional to displacement x from equilibrium.',
      },
      {
        stepNumber: 2,
        label: 'SHM Differential Equation',
        equation: 'd²x/dt² = -(k / m) x',
        justification:
          'Compare directly with the defining SHM equation d²x/dt² = -ω²x.',
      },
      {
        stepNumber: 3,
        label: 'Identify Angular Frequency ω',
        equation: 'ω² = k / m  ⇒  ω = √(k / m)',
        justification:
          'Notice neither amplitude A nor gravity g enters the differential equation.',
      },
      {
        stepNumber: 4,
        label: 'Substitute into T = 2π / ω',
        equation: 'T_s = 2π / √(k / m) = 2π√(m / k)',
        justification:
          'Greater inertia (m) slows oscillation; greater stiffness (k) speeds oscillation.',
      },
    ],
    liveSubstitution: (p, m) =>
      `m = ${p.mass.toFixed(2)} kg, k_eff = ${m.kEff.toFixed(1)} N/m ⇒ T_s = 2π√(${p.mass.toFixed(2)}/${m.kEff.toFixed(1)}) = ${m.springPeriod.toFixed(2)} s`,
  },
  {
    id: 'pendulum_period',
    shortTitle: 'Pendulum T_p',
    goalTitle: 'Derive Small-Angle Simple Pendulum Period T_p = 2π√(l/g)',
    cedRef: 'EK 7.2.A.1.ii',
    targetEquation: 'T_p = 2π√(l / g)',
    steps: [
      {
        stepNumber: 1,
        label: 'Rotational Newton 2nd Law',
        equation: 'τ = -mgl sin(θ) = Iα = (ml²)(d²θ/dt²)',
        justification:
          'Gravity exerts a restoring torque about the pivot; a point-mass bob has I = ml².',
      },
      {
        stepNumber: 2,
        label: 'Cancel Bob Mass m',
        equation: 'd²θ/dt² = -(g / l) sin(θ)',
        justification:
          'Gravitational mass m and inertial mass m cancel identically — period is independent of bob mass.',
      },
      {
        stepNumber: 3,
        label: 'Small-Angle Approximation',
        equation: 'sin(θ) ≈ θ (in rad)  ⇒  d²θ/dt² ≈ -(g / l) θ',
        justification:
          'For θ ≲ 15°, sin(θ) matches θ within ~1%, yielding pure linear SHM with ω = √(g / l).',
      },
      {
        stepNumber: 4,
        label: 'Substitute into T = 2π / ω',
        equation: 'T_p = 2π / √(g / l) = 2π√(l / g)',
        justification:
          'Longer string increases period; stronger gravitational field g decreases period.',
      },
    ],
    liveSubstitution: (p, m) =>
      `l = ${p.pendulumLength.toFixed(2)} m, g = ${p.gravity.toFixed(2)} m/s² ⇒ T_p = 2π√(${p.pendulumLength.toFixed(2)}/${p.gravity.toFixed(2)}) = ${m.pendulumSmallAnglePeriod.toFixed(2)} s`,
  },
  {
    id: 'matched_spring_pendulum',
    shortTitle: 'Match T_s = T_p',
    goalTitle: 'Equate Spring & Pendulum Periods and Test Gravity Dependence',
    cedRef: 'EK 7.2.A.1.i & ii',
    targetEquation: 'l = mg / k  (matches at one g only)',
    steps: [
      {
        stepNumber: 1,
        label: 'Set Periods Equal',
        equation: 'T_s = T_p  ⇒  2π√(m / k) = 2π√(l / g)',
        justification:
          'Both systems oscillate in sync on Earth when their periods match.',
      },
      {
        stepNumber: 2,
        label: 'Square Both Sides & Solve for l',
        equation: 'm / k = l / g  ⇒  l = m g / k',
        justification:
          'Notice m g / k equals the static equilibrium stretch Δy_eq of the same mass hung vertically on that spring!',
      },
      {
        stepNumber: 3,
        label: 'Relocate Both to New Gravity g′',
        equation: 'T_s′ = 2π√(m / k) = T_s   vs.   T_p′ = T_p√(g / g′)',
        justification:
          'Moving from Earth to the Moon leaves T_s unchanged while stretching T_p by √(9.81 / 1.62) ≈ 2.46×.',
      },
    ],
    liveSubstitution: (p, m) =>
      `At g = ${p.gravity.toFixed(2)} m/s²: matched length l = mg/k_eff = ${m.matchedPendulumLength.toFixed(2)} m (current T_p/T_s = ${(m.pendulumSmallAnglePeriod / m.springPeriod).toFixed(2)}×)`,
  },
];

// ---------------------------------------------------------------------------
// Skill 2.D — Functional Dependence & Factor-of-Change Prediction
// ---------------------------------------------------------------------------

export interface ScalingPredictionResult {
  periodFactor: number;
  freqFactor: number;
  omegaFactor: number;
  periodFactorExactLabel: string;
  freqFactorExactLabel: string;
  explanation: string;
}

export function formatExactRootFactor(value: number): string {
  const known: { val: number; label: string }[] = [
    { val: 0.25, label: '1/4× (0.25×)' },
    { val: 1 / Math.sqrt(8), label: '1/(2√2)× (0.35×)' },
    { val: 0.5, label: '1/2× (0.50×)' },
    { val: 1 / Math.sqrt(2), label: '1/√2× (0.71×)' },
    { val: 1, label: '1× (Unchanged)' },
    { val: Math.SQRT2, label: '√2× (1.41×)' },
    { val: 2, label: '2× (Doubled)' },
    { val: Math.sqrt(8), label: '2√2× (2.83×)' },
    { val: 4, label: '4× (Quadrupled)' },
  ];
  for (const item of known) {
    if (Math.abs(value - item.val) < 1e-3) {
      return item.label;
    }
  }
  return `${value.toFixed(2)}×`;
}

export function computeSpringScalingPrediction(
  scaleM: number,
  scaleK: number,
  scaleA: number
): ScalingPredictionResult {
  const periodFactor = Math.sqrt(scaleM / scaleK);
  const freqFactor = 1 / periodFactor;
  return {
    periodFactor,
    freqFactor,
    omegaFactor: freqFactor,
    periodFactorExactLabel: formatExactRootFactor(periodFactor),
    freqFactorExactLabel: formatExactRootFactor(freqFactor),
    explanation: `T_s ∝ √(m/k) = √(${scaleM}/${scaleK}) = ${periodFactor.toFixed(2)}×. Scaling amplitude by ${scaleA}× does not change T_s or f_s.`,
  };
}

export function computePendulumScalingPrediction(
  scaleL: number,
  scaleG: number,
  scaleBobMass: number
): ScalingPredictionResult {
  const periodFactor = Math.sqrt(scaleL / scaleG);
  const freqFactor = 1 / periodFactor;
  return {
    periodFactor,
    freqFactor,
    omegaFactor: freqFactor,
    periodFactorExactLabel: formatExactRootFactor(periodFactor),
    freqFactorExactLabel: formatExactRootFactor(freqFactor),
    explanation: `T_p ∝ √(l/g) = √(${scaleL}/${scaleG}) = ${periodFactor.toFixed(2)}×. Scaling bob mass by ${scaleBobMass}× cancels out and leaves T_p unchanged.`,
  };
}

// ---------------------------------------------------------------------------
// Skill 3.B — Claim & Evidence Questions with One-Click 3D Presets
// ---------------------------------------------------------------------------

export interface Shm72Question {
  id: string;
  skillCode: '1.C' | '2.A' | '2.D' | '3.B';
  cedRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  presetLabel: string;
  presetPatch: Partial<Shm72Params>;
}

export const SHM72_QUESTIONS: Shm72Question[] = [
  {
    id: 'q-spring-amplitude-invariance',
    skillCode: '3.B',
    cedRef: 'EK 7.2.A.1.i',
    prompt:
      'Block B has the same mass m and spring constant k as Block A, but Block B is pulled to twice the amplitude (2A) before release. How does Block B’s period T_B compare to T_A?',
    choices: [
      'T_B = 2 T_A because it travels twice the distance each cycle.',
      'T_B = √2 T_A because elastic energy quadruples.',
      'T_B = T_A because T_s = 2π√(m/k) is independent of amplitude A.',
      'T_B = T_A / 2 because the maximum restoring force is doubled.',
    ],
    correctIndex: 2,
    explanation:
      'By EK 7.2.A.1.i, T_s = 2π√(m/k) contains no amplitude term. Doubling A doubles the restoring force and average speed by the same factor as the path length, so T_B = T_A exactly.',
    presetLabel: 'Load 2× Amplitude Comparison',
    presetPatch: {
      mode: 'spring_oscillator',
      mass: 1.0,
      springK: 16.0,
      springArrangement: 'single',
      compareEnabled: true,
      scaleMassB: 1,
      scaleKB: 1,
      scaleAmplitudeB: 2,
    },
  },
  {
    id: 'q-spring-quadruple-mass',
    skillCode: '2.D',
    cedRef: 'EK 7.2.A.1.i',
    prompt:
      'A mass m on an ideal spring oscillates with frequency f₀. If the mass is replaced with 4m on the same spring, what is the new frequency f′?',
    choices: ['4 f₀', '2 f₀', 'f₀ / 2', 'f₀ / 4'],
    correctIndex: 2,
    explanation:
      'Since T_s = 2π√(m/k), quadrupling m multiplies the period by √4 = 2 (T′ = 2T₀). Because f = 1/T (EK 7.2.A.1), the new frequency is f′ = f₀ / 2.',
    presetLabel: 'Load 4m Spring Comparison',
    presetPatch: {
      mode: 'spring_oscillator',
      mass: 1.0,
      springK: 16.0,
      springArrangement: 'single',
      compareEnabled: true,
      scaleMassB: 4,
      scaleKB: 1,
      scaleAmplitudeB: 1,
    },
  },
  {
    id: 'q-pendulum-mass-vs-length',
    skillCode: '3.B',
    cedRef: 'EK 7.2.A.1.ii',
    prompt:
      'Two small-angle simple pendulums hang in the same room. Pendulum B has 4× the bob mass of Pendulum A, while both have the same string length l. How do their periods compare?',
    choices: [
      'T_B = 2 T_A because the heavier bob has more rotational inertia.',
      'T_B = T_A because bob mass cancels in T_p = 2π√(l/g).',
      'T_B = T_A / 2 because gravitational torque is 4× larger.',
      'T_B = 4 T_A because I = ml² scales linearly with m.',
    ],
    correctIndex: 1,
    explanation:
      'Both restoring torque (τ = -mgl sin θ) and moment of inertia (I = ml²) scale linearly with bob mass m. Thus m cancels out completely, leaving T_p = 2π√(l/g).',
    presetLabel: 'Load 4× Bob Mass Pendulums',
    presetPatch: {
      mode: 'simple_pendulum',
      pendulumLength: 1.0,
      pendulumAngleDeg: 12,
      gravity: 9.81,
      planetId: 'earth',
      compareEnabled: true,
      scaleLengthB: 1,
      scaleGravityB: 1,
      scalePendMassB: 4,
    },
  },
  {
    id: 'q-earth-to-moon-pair',
    skillCode: '3.B',
    cedRef: 'EK 7.2.A.1.i & ii',
    prompt:
      'A spring-mass oscillator and a simple pendulum are tuned on Earth so T_s = T_p = 1.57 s. Both are flown to the Moon (g_Moon ≈ 1.62 m/s²). Which claim is correct on the Moon?',
    choices: [
      'Both T_s and T_p increase by the same factor √(g_Earth/g_Moon).',
      'T_s stays 1.57 s while T_p increases by √(9.81/1.62) ≈ 2.46×.',
      'T_p stays 1.57 s while T_s increases because weight is smaller.',
      'Both oscillators run faster because air resistance is gone.',
    ],
    correctIndex: 1,
    explanation:
      'The spring period T_s = 2π√(m/k) does not depend on g at all (gravity only shifts a vertical spring’s equilibrium position, not its period). The pendulum relies on gravity for restoring torque, so T_p = 2π√(l/g) grows by √(g_Earth / g_Moon) ≈ 2.46×.',
    presetLabel: 'Teleport Matched Pair to Moon',
    presetPatch: {
      mode: 'paired_race_lab',
      mass: 1.0,
      springK: 16.0,
      springArrangement: 'single',
      pendulumLength: (1.0 * 9.81) / 16.0,
      pendulumAngleDeg: 12,
      gravity: 1.62,
      planetId: 'moon',
    },
  },
  {
    id: 'q-cut-spring-half',
    skillCode: '2.A',
    cedRef: 'EK 7.2.A.1.i',
    prompt:
      'A uniform ideal spring of constant k is cut exactly in half, and the same mass m is attached to one half-spring. How does the new angular frequency ω′ compare to ω₀?',
    choices: ['ω′ = ω₀ / 2', 'ω′ = ω₀ / √2', 'ω′ = √2 · ω₀', 'ω′ = 2 ω₀'],
    correctIndex: 2,
    explanation:
      'Under the same tension F, half as many coils stretch only half as far (Δx/2), so k_half = 2k. Therefore ω′ = √(2k/m) = √2 · ω₀ and T′ = T₀ / √2.',
    presetLabel: 'Load Half-Cut Spring Lab',
    presetPatch: {
      mode: 'spring_oscillator',
      mass: 1.0,
      springK: 16.0,
      springArrangement: 'half_cut',
      compareEnabled: true,
      scaleMassB: 1,
      scaleKB: 0.5,
      scaleAmplitudeB: 1,
    },
  },
];

// ---------------------------------------------------------------------------
// CED Reference Metadata (Exact wording aligned with CED V.1 p. 128)
// ---------------------------------------------------------------------------

export const TOPIC_7_2_CED = {
  unitLabel: 'Unit 7: Oscillations',
  topicCode: '7.2',
  topicTitle: 'Frequency and Period of SHM',
  pageRef: 'AP Physics C: Mechanics CED V.1 • Page 128',
  learningObjective: {
    code: '7.2.A',
    text: 'Describe the frequency and period of an object exhibiting SHM.',
  },
  essentialKnowledge: [
    {
      code: '7.2.A.1',
      formula: 'T = 2π / ω = 1 / f',
      text: "The period of SHM is related to the angular frequency, ω, of the object's motion by T = 2π/ω = 1/f.",
    },
    {
      code: '7.2.A.1.i',
      formula: 'T_s = 2π √(m / k)',
      text: 'The period of an object–ideal-spring oscillator is given by T_s = 2π√(m/k).',
    },
    {
      code: '7.2.A.1.ii',
      formula: 'T_p = 2π √(l / g)',
      text: 'The period of a simple pendulum displaced by a small angle is given by T_p = 2π√(l/g).',
    },
  ],
  suggestedSkills: [
    {
      code: '1.C',
      title: 'Qualitative Sketches',
      text: 'Create qualitative sketches of graphs that represent features of a model or the behavior of the physical system.',
    },
    {
      code: '2.A',
      title: 'Symbolic Derivation',
      text: 'Derive a symbolic expression from known quantities by selecting and following a logical mathematical pathway.',
    },
    {
      code: '2.D',
      title: 'Functional Dependence',
      text: 'Predict new values or factors of change of physical quantities using functional dependence between variables.',
    },
    {
      code: '3.B',
      title: 'Apply Law / Claim',
      text: 'Apply an appropriate law, definition, theoretical relationship, or model to make a claim.',
    },
  ],
} as const;
