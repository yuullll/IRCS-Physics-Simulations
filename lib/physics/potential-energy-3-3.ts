// Pure physics engine for AP Physics C: Mechanics — Topic 3.3: Potential Energy
// Covers Learning Objective 3.3.A (EK 3.3.A.1 – 3.3.A.8) and Suggested Skills 1.C, 2.A, 2.B, 3.B.

export type Potential33Mode =
  | 'energy_well'
  | 'spring_gravity_ref'
  | 'universal_gravity'
  | 'multi_body_pairs';

export type PotentialCurveId =
  | 'double_well'
  | 'harmonic'
  | 'barrier_well'
  | 'gaussian_hill';

export type EquilibriumKind = 'stable' | 'unstable';

export interface EquilibriumPoint33 {
  xM: number;
  uJ: number;
  d2Udx2: number;
  kind: EquilibriumKind;
  label: string;
}

export interface Potential33Params {
  mode: Potential33Mode;

  // Mode 1: 1D Potential Energy Landscape U(x), F_x = -dU/dx & Equilibrium (3.3.A.4–3.3.A.6)
  curveId: PotentialCurveId;
  wellScale: number; // energy amplitude multiplier (0.5..3.5)
  wellOffsetJ: number; // arbitrary constant U0 shift (-6..+6 J) — proves 3.3.A.3 leaves F_x unchanged!
  particleMassKg: number; // 0.5..5.0 kg
  particleXM: number; // current x position (-3.0..3.0 m)
  particleVxMs: number; // current velocity along x (m/s)
  mechEnergyJ: number; // total mechanical energy E = K + U (J)
  wellStartXM: number; // lower limit a for Delta U = -int_a^b F dx

  // Mode 2: Reference Zero (U=0), Ideal Spring U_s & Near-Surface Delta U_g (3.3.A.1, 3.3.A.3, 3.3.A.7.i, 3.3.A.7.iii)
  refMassKg: number; // 1.0..8.0 kg
  springK: number; // 10..120 N/m
  heightStartM: number; // y_a (0.5..5.0 m)
  heightCurrentM: number; // y_b (0.5..5.0 m)
  refZeroYM: number; // observer's chosen y_ref where U_g = 0 (0.0..5.0 m)
  springDeltaXM: number; // spring stretch (+) or compression (-) (-1.4..+1.4 m)
  systemIncludesFields: boolean; // true: Block+Spring+Earth; false: Block Only (3.3.A.1)

  // Mode 3: Universal Gravitation U_g = -G m1 m2 / r vs. Near-Surface m g Delta y (3.3.A.7.ii–iii)
  planetMassEarths: number; // 0.25..2.5 M_earth
  planetRadiusEarths: number; // 0.6..1.8 R_earth
  probeMassKg: number; // 100..5000 kg
  altitudeRatio: number; // h / R_planet (0.02..3.00)

  // Mode 4: 3-Body Pairwise Potential Energy System (3.3.A.8)
  pairM1: number; // in 10^6 kg (1.0..10.0)
  pairM2: number; // in 10^6 kg (1.0..10.0)
  pairM3: number; // in 10^6 kg (1.0..10.0)
  pairBaseM: number; // r_12 separation (2.5..8.5 m)
  pairApexXM: number; // x_3 (-3.0..3.0 m)
  pairApexYM: number; // y_3 (1.5..6.5 m)

  // Shared display overlays
  showForceVectors: boolean;
  showSlopeTangent: boolean;
  showEquilibriumPins: boolean;
  showEnergyBars: boolean;
}

export interface EnergyWellMetrics {
  xM: number;
  uJ: number;
  uAtStartJ: number;
  deltaUJ: number;
  workByConservativeJ: number;
  dUdx: number;
  forceXN: number;
  d2Udx2: number;
  accelXMs2: number;
  kineticEnergyJ: number;
  speedMs: number;
  mechEnergyJ: number;
  equilibria: EquilibriumPoint33[];
  nearestEquilibrium: EquilibriumPoint33 | null;
  localStability: 'stable_zone' | 'unstable_zone' | 'inflection';
  turningPointsXM: number[];
  inForbiddenRegion: boolean;
}

export interface SpringGravityRefMetrics {
  yStartM: number;
  yCurrentM: number;
  deltaYM: number;
  refZeroYM: number;
  ugStartJ: number;
  ugCurrentJ: number;
  deltaUgJ: number;
  usJ: number;
  springForceN: number;
  gravityForceN: number;
  totalSystemUJ: number;
  effectiveSystemUJ: number; // 0 if single-object system (3.3.A.1)
  systemHasPotentialEnergy: boolean;
}

export interface UniversalGravityMetrics {
  planetMassKg: number;
  planetRadiusM: number;
  altitudeM: number;
  radialDistanceM: number;
  surfaceGMs2: number;
  uSurfaceMJ: number; // megajoules
  uCurrentMJ: number; // megajoules
  deltaUExactMJ: number;
  deltaUNearSurfaceMJ: number;
  percentError: number; // exact = (h/R) * 100%
  gravForceN: number;
  escapeSpeedKms: number;
  nearSurfaceAccurate: boolean; // h/R <= 0.05 (<= 5% error)
}

export interface MultiBodyPairMetrics {
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  p3: { x: number; y: number };
  r12M: number;
  r13M: number;
  r23M: number;
  u12J: number;
  u13J: number;
  u23J: number;
  uTotalJ: number;
  pairCount: number;
  f12N: number;
  f13N: number;
  f23N: number;
  netForce1: { x: number; y: number };
  netForce2: { x: number; y: number };
  netForce3: { x: number; y: number };
}

export interface Potential33Evaluation {
  mode: Potential33Mode;
  well: EnergyWellMetrics;
  springRef: SpringGravityRefMetrics;
  universal: UniversalGravityMetrics;
  pairs: MultiBodyPairMetrics;
  headlineInsight: string;
}

export interface PotentialTrialPoint33 {
  id: string;
  mode: Potential33Mode;
  label: string;
  xVal: number;
  yVal: number;
  auxVal: number;
}

export interface ChartSeriesPoint33 {
  x: number;
  y: number;
  y2?: number;
}

export interface DerivationStep33 {
  label: string;
  formula: string;
  detail: string;
}

export interface QuantitativeCheck33 {
  id: string;
  mode: Potential33Mode;
  ek: string;
  prompt: string;
  given: string;
  options: string[];
  correctIndex: number;
  solutionSteps: string;
}

export interface ClaimAudit33 {
  id: string;
  ek: string;
  claim: string;
  verdict: 'Supported' | 'Refuted';
  reasoning: string;
  preset: Partial<Potential33Params>;
}

export const G_ACCEL_33 = 9.81;
export const G_UNIVERSAL = 6.6743e-11;
export const EARTH_MASS_KG = 5.972e24;
export const EARTH_RADIUS_M = 6.371e6;
export const PAIR_MASS_UNIT_KG = 1e6; // 10^6 kg so real SI G produces crisp Joule values

export const DEFAULT_POTENTIAL_33_PARAMS: Potential33Params = {
  mode: 'energy_well',

  curveId: 'double_well',
  wellScale: 1.8,
  wellOffsetJ: 0.0,
  particleMassKg: 1.5,
  particleXM: 1.25,
  particleVxMs: 1.4,
  mechEnergyJ: 5.8,
  wellStartXM: -2.0,

  refMassKg: 2.5,
  springK: 48.0,
  heightStartM: 1.2,
  heightCurrentM: 3.4,
  refZeroYM: 0.0,
  springDeltaXM: 0.75,
  systemIncludesFields: true,

  planetMassEarths: 1.0,
  planetRadiusEarths: 1.0,
  probeMassKg: 1000,
  altitudeRatio: 0.65,

  pairM1: 4.5,
  pairM2: 6.0,
  pairM3: 5.0,
  pairBaseM: 5.0,
  pairApexXM: 0.0,
  pairApexYM: 4.0,

  showForceVectors: true,
  showSlopeTangent: true,
  showEquilibriumPins: true,
  showEnergyBars: true,
};

export const INITIAL_POTENTIAL_TRIALS_33: PotentialTrialPoint33[] = [
  {
    id: 'seed-well',
    mode: 'energy_well',
    label: 'Stable min x = +2.0 m',
    xVal: 2.0,
    yVal: 0.0,
    auxVal: 0.0,
  },
  {
    id: 'seed-spring',
    mode: 'spring_gravity_ref',
    label: 'Ref y₀ = 0.0 m',
    xVal: 3.4,
    yVal: 83.39,
    auxVal: 53.96,
  },
  {
    id: 'seed-univ',
    mode: 'universal_gravity',
    label: 'h = 0.65 R',
    xVal: 1.65,
    yVal: -37918,
    auxVal: 24647,
  },
  {
    id: 'seed-pairs',
    mode: 'multi_body_pairs',
    label: 'Equilateral-like r₁₂=5m',
    xVal: 5.0,
    yVal: -1028.7,
    auxVal: 3,
  },
];

export function clamp33(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Evaluates 1D potential energy U(x), first derivative dU/dx,
 * second derivative d2U/dx2, and conservative force F_x = -dU/dx.
 */
export function evaluatePotentialCurve33(
  curveId: PotentialCurveId,
  x: number,
  scale: number,
  offsetJ: number,
): {
  uJ: number;
  dUdx: number;
  d2Udx2: number;
  forceXN: number;
} {
  const s = clamp33(scale, 0.4, 4.0);
  if (curveId === 'double_well') {
    // U(x) = s * (0.25 x^4 - 2 x^2 + 4) + offsetJ
    // Minima at x = ±2 m (U = offsetJ), Local maximum at x = 0 (U = 4s + offsetJ)
    const x2 = x * x;
    const uJ = s * (0.25 * x2 * x2 - 2 * x2 + 4) + offsetJ;
    const dUdx = s * (x * x2 - 4 * x);
    const d2Udx2 = s * (3 * x2 - 4);
    return { uJ, dUdx, d2Udx2, forceXN: -dUdx };
  }

  if (curveId === 'harmonic') {
    // Ideal spring potential U(x) = 1/2 * k_eff * x^2 + offsetJ, k_eff = 3.2 * s
    const kEff = 3.2 * s;
    const uJ = 0.5 * kEff * x * x + offsetJ;
    const dUdx = kEff * x;
    const d2Udx2 = kEff;
    return { uJ, dUdx, d2Udx2, forceXN: -dUdx };
  }

  if (curveId === 'barrier_well') {
    // U(x) = s * (x^3 / 3 - 2.25 x + 2.6) + offsetJ
    // Unstable max at x = -1.5 m, Stable min at x = +1.5 m
    const uJ = s * ((x * x * x) / 3 - 2.25 * x + 2.6) + offsetJ;
    const dUdx = s * (x * x - 2.25);
    const d2Udx2 = s * (2 * x);
    return { uJ, dUdx, d2Udx2, forceXN: -dUdx };
  }

  // gaussian_hill: U(x) = 5 * s * exp(-0.45 x^2) + offsetJ
  // Unstable local max at x = 0
  const e = Math.exp(-0.45 * x * x);
  const uJ = 5 * s * e + offsetJ;
  const dUdx = -4.5 * s * x * e;
  const d2Udx2 = 4.5 * s * (0.9 * x * x - 1) * e;
  return { uJ, dUdx, d2Udx2, forceXN: -dUdx };
}

/**
 * Exact analytical equilibrium positions (where F_x = -dU/dx = 0) and stability classifications (3.3.A.6).
 */
export function getEquilibriumPoints33(
  curveId: PotentialCurveId,
  scale: number,
  offsetJ: number,
): EquilibriumPoint33[] {
  const roots: number[] =
    curveId === 'double_well'
      ? [-2.0, 0.0, 2.0]
      : curveId === 'harmonic'
        ? [0.0]
        : curveId === 'barrier_well'
          ? [-1.5, 1.5]
          : [0.0];

  return roots.map(xM => {
    const { uJ, d2Udx2 } = evaluatePotentialCurve33(curveId, xM, scale, offsetJ);
    const kind: EquilibriumKind = d2Udx2 >= 0 ? 'stable' : 'unstable';
    const label =
      kind === 'stable'
        ? `Stable min (${xM >= 0 ? '+' : ''}${xM.toFixed(1)} m)`
        : `Unstable max (${xM >= 0 ? '+' : ''}${xM.toFixed(1)} m)`;
    return { xM, uJ, d2Udx2, kind, label };
  });
}

/**
 * Finds approximate turning points x where U(x) = E within [-3.2, 3.2] m via sign-change bisection.
 */
export function findTurningPoints33(
  curveId: PotentialCurveId,
  scale: number,
  offsetJ: number,
  mechEnergyJ: number,
): number[] {
  const xMin = -3.15;
  const xMax = 3.15;
  const steps = 160;
  const dx = (xMax - xMin) / steps;
  const roots: number[] = [];

  let prevX = xMin;
  let prevDiff = evaluatePotentialCurve33(curveId, prevX, scale, offsetJ).uJ - mechEnergyJ;

  for (let i = 1; i <= steps; i++) {
    const curX = xMin + i * dx;
    const curDiff = evaluatePotentialCurve33(curveId, curX, scale, offsetJ).uJ - mechEnergyJ;

    if (prevDiff === 0) {
      roots.push(prevX);
    } else if (prevDiff * curDiff < 0) {
      let lo = prevX;
      let hi = curX;
      let fLo = prevDiff;
      for (let b = 0; b < 18; b++) {
        const mid = 0.5 * (lo + hi);
        const fMid = evaluatePotentialCurve33(curveId, mid, scale, offsetJ).uJ - mechEnergyJ;
        if (fLo * fMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
      roots.push(0.5 * (lo + hi));
    }

    prevX = curX;
    prevDiff = curDiff;
  }

  return roots;
}

/**
 * Symplectic Velocity-Verlet step for conservative 1D motion in U(x), preserving E = K + U.
 */
export function stepParticleInWell33(
  params: Potential33Params,
  dt: number,
): { xM: number; vxMs: number; mechEnergyJ: number } {
  const m = clamp33(params.particleMassKg, 0.5, 5.0);
  const substeps = 4;
  const h = clamp33(dt, 0.001, 0.04) / substeps;

  let x = clamp33(params.particleXM, -3.05, 3.05);
  let v = clamp33(params.particleVxMs, -14, 14);

  for (let i = 0; i < substeps; i++) {
    const f0 = evaluatePotentialCurve33(params.curveId, x, params.wellScale, params.wellOffsetJ).forceXN;
    const a0 = f0 / m;
    const vHalf = v + 0.5 * a0 * h;
    x = x + vHalf * h;

    // Elastic reflection at lab track endstops so marble stays on stage
    if (x < -3.0) {
      x = -3.0;
      v = Math.abs(vHalf);
      continue;
    }
    if (x > 3.0) {
      x = 3.0;
      v = -Math.abs(vHalf);
      continue;
    }

    const f1 = evaluatePotentialCurve33(params.curveId, x, params.wellScale, params.wellOffsetJ).forceXN;
    const a1 = f1 / m;
    v = vHalf + 0.5 * a1 * h;
  }

  const uFinal = evaluatePotentialCurve33(params.curveId, x, params.wellScale, params.wellOffsetJ).uJ;
  const kFinal = 0.5 * m * v * v;
  return { xM: x, vxMs: v, mechEnergyJ: uFinal + kFinal };
}

export function evaluatePotential33(params: Potential33Params): Potential33Evaluation {
  // 1. Mode 1: 1D Potential Energy Well
  const mWell = clamp33(params.particleMassKg, 0.5, 5.0);
  const xM = clamp33(params.particleXM, -3.1, 3.1);
  const evalAtX = evaluatePotentialCurve33(params.curveId, xM, params.wellScale, params.wellOffsetJ);
  const evalAtStart = evaluatePotentialCurve33(
    params.curveId,
    clamp33(params.wellStartXM, -3.1, 3.1),
    params.wellScale,
    params.wellOffsetJ,
  );
  const deltaUJ = evalAtX.uJ - evalAtStart.uJ;
  const workByConservativeJ = -deltaUJ; // 3.3.A.4: Delta U = -W_cf
  const kineticFromV = 0.5 * mWell * params.particleVxMs * params.particleVxMs;
  const mechEnergyJ = evalAtX.uJ + kineticFromV;
  const inForbiddenRegion = mechEnergyJ + 1e-6 < evalAtX.uJ;
  const kineticEnergyJ = Math.max(0, kineticFromV);
  const speedMs = Math.sqrt((2 * kineticEnergyJ) / mWell);
  const equilibria = getEquilibriumPoints33(params.curveId, params.wellScale, params.wellOffsetJ);
  const turningPointsXM = findTurningPoints33(
    params.curveId,
    params.wellScale,
    params.wellOffsetJ,
    mechEnergyJ,
  );

  let nearestEquilibrium: EquilibriumPoint33 | null = null;
  let bestDist = Infinity;
  for (const eq of equilibria) {
    const d = Math.abs(eq.xM - xM);
    if (d < bestDist) {
      bestDist = d;
      nearestEquilibrium = eq;
    }
  }

  const localStability: EnergyWellMetrics['localStability'] =
    evalAtX.d2Udx2 > 0.15
      ? 'stable_zone'
      : evalAtX.d2Udx2 < -0.15
        ? 'unstable_zone'
        : 'inflection';

  const well: EnergyWellMetrics = {
    xM,
    uJ: evalAtX.uJ,
    uAtStartJ: evalAtStart.uJ,
    deltaUJ,
    workByConservativeJ,
    dUdx: evalAtX.dUdx,
    forceXN: evalAtX.forceXN,
    d2Udx2: evalAtX.d2Udx2,
    accelXMs2: evalAtX.forceXN / mWell,
    kineticEnergyJ,
    speedMs,
    mechEnergyJ,
    equilibria,
    nearestEquilibrium,
    localStability,
    turningPointsXM,
    inForbiddenRegion,
  };

  // 2. Mode 2: Reference Zero (U=0), Spring U_s & Near-Surface Delta U_g
  const mRef = clamp33(params.refMassKg, 0.5, 10.0);
  const k = clamp33(params.springK, 5, 150);
  const yStartM = clamp33(params.heightStartM, 0.2, 5.0);
  const yCurrentM = clamp33(params.heightCurrentM, 0.2, 5.0);
  const refZeroYM = clamp33(params.refZeroYM, 0.0, 5.0);
  const dxSpring = clamp33(params.springDeltaXM, -1.5, 1.5);

  const deltaYM = yCurrentM - yStartM;
  const ugStartJ = mRef * G_ACCEL_33 * (yStartM - refZeroYM);
  const ugCurrentJ = mRef * G_ACCEL_33 * (yCurrentM - refZeroYM);
  const deltaUgJ = ugCurrentJ - ugStartJ; // strictly = m g Delta y, independent of refZeroYM
  const usJ = 0.5 * k * dxSpring * dxSpring;
  const springForceN = -k * dxSpring;
  const gravityForceN = -mRef * G_ACCEL_33;
  const totalSystemUJ = ugCurrentJ + usJ;
  const effectiveSystemUJ = params.systemIncludesFields ? totalSystemUJ : 0;

  const springRef: SpringGravityRefMetrics = {
    yStartM,
    yCurrentM,
    deltaYM,
    refZeroYM,
    ugStartJ,
    ugCurrentJ,
    deltaUgJ,
    usJ,
    springForceN,
    gravityForceN,
    totalSystemUJ,
    effectiveSystemUJ,
    systemHasPotentialEnergy: params.systemIncludesFields,
  };

  // 3. Mode 3: Universal Gravitation vs. Near-Surface
  const M = clamp33(params.planetMassEarths, 0.2, 3.0) * EARTH_MASS_KG;
  const R = clamp33(params.planetRadiusEarths, 0.5, 2.0) * EARTH_RADIUS_M;
  const mProbe = clamp33(params.probeMassKg, 50, 10000);
  const hOverR = clamp33(params.altitudeRatio, 0.01, 3.5);
  const altitudeM = hOverR * R;
  const r = R + altitudeM;

  const surfaceGMs2 = (G_UNIVERSAL * M) / (R * R);
  const uSurfaceJ = -(G_UNIVERSAL * M * mProbe) / R;
  const uCurrentJ = -(G_UNIVERSAL * M * mProbe) / r;
  const deltaUExactJ = uCurrentJ - uSurfaceJ; // > 0 as probe climbs outward
  const deltaUNearSurfaceJ = mProbe * surfaceGMs2 * altitudeM;
  const percentError =
    deltaUExactJ > 1e-9 ? ((deltaUNearSurfaceJ - deltaUExactJ) / deltaUExactJ) * 100 : 0;
  const gravForceN = (G_UNIVERSAL * M * mProbe) / (r * r);
  const escapeSpeedKms = Math.sqrt((2 * G_UNIVERSAL * M) / r) / 1000;

  const universal: UniversalGravityMetrics = {
    planetMassKg: M,
    planetRadiusM: R,
    altitudeM,
    radialDistanceM: r,
    surfaceGMs2,
    uSurfaceMJ: uSurfaceJ / 1e6,
    uCurrentMJ: uCurrentJ / 1e6,
    deltaUExactMJ: deltaUExactJ / 1e6,
    deltaUNearSurfaceMJ: deltaUNearSurfaceJ / 1e6,
    percentError,
    gravForceN,
    escapeSpeedKms,
    nearSurfaceAccurate: hOverR <= 0.05,
  };

  // 4. Mode 4: 3-Body Pairwise Potential Energy System
  const m1Kg = clamp33(params.pairM1, 0.5, 12.0) * PAIR_MASS_UNIT_KG;
  const m2Kg = clamp33(params.pairM2, 0.5, 12.0) * PAIR_MASS_UNIT_KG;
  const m3Kg = clamp33(params.pairM3, 0.5, 12.0) * PAIR_MASS_UNIT_KG;
  const baseM = clamp33(params.pairBaseM, 2.0, 9.0);
  const apexX = clamp33(params.pairApexXM, -3.5, 3.5);
  const apexY = clamp33(params.pairApexYM, 1.2, 7.0);

  const p1 = { x: -baseM * 0.5, y: 0 };
  const p2 = { x: baseM * 0.5, y: 0 };
  const p3 = { x: apexX, y: apexY };

  const r12M = Math.max(0.5, Math.hypot(p2.x - p1.x, p2.y - p1.y));
  const r13M = Math.max(0.5, Math.hypot(p3.x - p1.x, p3.y - p1.y));
  const r23M = Math.max(0.5, Math.hypot(p3.x - p2.x, p3.y - p2.y));

  const u12J = -(G_UNIVERSAL * m1Kg * m2Kg) / r12M;
  const u13J = -(G_UNIVERSAL * m1Kg * m3Kg) / r13M;
  const u23J = -(G_UNIVERSAL * m2Kg * m3Kg) / r23M;
  const uTotalJ = u12J + u13J + u23J;

  const f12N = (G_UNIVERSAL * m1Kg * m2Kg) / (r12M * r12M);
  const f13N = (G_UNIVERSAL * m1Kg * m3Kg) / (r13M * r13M);
  const f23N = (G_UNIVERSAL * m2Kg * m3Kg) / (r23M * r23M);

  const u12x = (p2.x - p1.x) / r12M;
  const u12y = (p2.y - p1.y) / r12M;
  const u13x = (p3.x - p1.x) / r13M;
  const u13y = (p3.y - p1.y) / r13M;
  const u23x = (p3.x - p2.x) / r23M;
  const u23y = (p3.y - p2.y) / r23M;

  const netForce1 = { x: f12N * u12x + f13N * u13x, y: f12N * u12y + f13N * u13y };
  const netForce2 = { x: -f12N * u12x + f23N * u23x, y: -f12N * u12y + f23N * u23y };
  const netForce3 = { x: -f13N * u13x - f23N * u23x, y: -f13N * u13y - f23N * u23y };

  const pairs: MultiBodyPairMetrics = {
    p1,
    p2,
    p3,
    r12M,
    r13M,
    r23M,
    u12J,
    u13J,
    u23J,
    uTotalJ,
    pairCount: 3,
    f12N,
    f13N,
    f23N,
    netForce1,
    netForce2,
    netForce3,
  };

  // Dynamic headline insight grounded in CED 3.3.A
  let headlineInsight = '';
  if (params.mode === 'energy_well') {
    const dirWord =
      Math.abs(well.forceXN) < 0.08
        ? 'zero (at equilibrium)'
        : well.forceXN > 0
          ? 'rightward (+x, downhill)'
          : 'leftward (−x, downhill)';
    const stabWord =
      well.localStability === 'stable_zone'
        ? 'concave-up stable basin (d²U/dx² > 0)'
        : well.localStability === 'unstable_zone'
          ? 'concave-down unstable crest (d²U/dx² < 0)'
          : 'inflection zone (d²U/dx² ≈ 0)';
    headlineInsight = `At x = ${well.xM.toFixed(2)} m, slope dU/dx = ${well.dUdx.toFixed(2)} N, so F_x = −dU/dx = ${well.forceXN.toFixed(2)} N points ${dirWord} inside a ${stabWord}.`;
  } else if (params.mode === 'spring_gravity_ref') {
    headlineInsight = !params.systemIncludesFields
      ? 'Block-Only System (3.3.A.1): A single isolated object cannot store potential energy (U_sys = 0 J); gravity and spring forces act externally.'
      : `Shifting the U_g = 0 datum to y₀ = ${springRef.refZeroYM.toFixed(2)} m changes U_g to ${springRef.ugCurrentJ.toFixed(1)} J, yet ΔU_g = mgΔy = ${springRef.deltaUgJ.toFixed(1)} J remains invariant; U_s = ½k(Δx)² = ${springRef.usJ.toFixed(1)} J ≥ 0.`;
  } else if (params.mode === 'universal_gravity') {
    headlineInsight = universal.nearSurfaceAccurate
      ? `Near surface (h/R = ${params.altitudeRatio.toFixed(2)}): ΔU_near = mgh matches exact −GMm/r within ${universal.percentError.toFixed(1)}% error.`
      : `At altitude h = ${params.altitudeRatio.toFixed(2)} R, universal U_g = −GMm/r gives ΔU = ${universal.deltaUExactMJ.toFixed(0)} MJ, whereas constant-g mgh overestimates by ${universal.percentError.toFixed(1)}%.`;
  } else {
    headlineInsight = `3-body system has 3 unique pairs (3.3.A.8): U_total = U₁₂ (${pairs.u12J.toFixed(0)} J) + U₁₃ (${pairs.u13J.toFixed(0)} J) + U₂₃ (${pairs.u23J.toFixed(0)} J) = ${pairs.uTotalJ.toFixed(0)} J (scalar sum, no double-counting).`;
  }

  return {
    mode: params.mode,
    well,
    springRef,
    universal,
    pairs,
    headlineInsight,
  };
}

/**
 * Generates clean curve samples for the right-panel 1.C SVG graphs.
 */
export function buildChartSeries33(
  params: Potential33Params,
  subChart: 'primary' | 'secondary' | 'energy',
): {
  title: string;
  xLabel: string;
  yLabel: string;
  points: ChartSeriesPoint33[];
  currentPoint: { x: number; y: number };
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  secondaryLabel?: string;
  horizontalRefY?: number;
  horizontalRefLabel?: string;
} {
  const ev = evaluatePotential33(params);

  if (params.mode === 'energy_well') {
    const xMin = -3.0;
    const xMax = 3.0;
    const n = 72;
    const points: ChartSeriesPoint33[] = [];
    let yMin = Infinity;
    let yMax = -Infinity;

    for (let i = 0; i <= n; i++) {
      const x = xMin + (i / n) * (xMax - xMin);
      const c = evaluatePotentialCurve33(params.curveId, x, params.wellScale, params.wellOffsetJ);
      if (subChart === 'primary') {
        points.push({ x, y: c.uJ });
        yMin = Math.min(yMin, c.uJ);
        yMax = Math.max(yMax, c.uJ);
      } else if (subChart === 'secondary') {
        points.push({ x, y: c.forceXN });
        yMin = Math.min(yMin, c.forceXN);
        yMax = Math.max(yMax, c.forceXN);
      } else {
        const k = Math.max(0, ev.well.mechEnergyJ - c.uJ);
        points.push({ x, y: k, y2: c.uJ });
        yMin = Math.min(yMin, 0, c.uJ);
        yMax = Math.max(yMax, k, c.uJ, ev.well.mechEnergyJ);
      }
    }

    if (subChart === 'primary') {
      yMin = Math.min(yMin, ev.well.mechEnergyJ) - 1.5;
      yMax = Math.max(yMax, ev.well.mechEnergyJ) + 1.5;
      return {
        title: 'Potential Energy U(x) & Turning Points',
        xLabel: 'Position x (m)',
        yLabel: 'U(x) (J)',
        points,
        currentPoint: { x: ev.well.xM, y: ev.well.uJ },
        xMin,
        xMax,
        yMin,
        yMax,
        horizontalRefY: ev.well.mechEnergyJ,
        horizontalRefLabel: `E = ${ev.well.mechEnergyJ.toFixed(1)} J`,
      };
    }

    if (subChart === 'secondary') {
      const pad = Math.max(2, (yMax - yMin) * 0.14);
      return {
        title: 'Conservative Force F_x(x) = −dU/dx',
        xLabel: 'Position x (m)',
        yLabel: 'F_x (N)',
        points,
        currentPoint: { x: ev.well.xM, y: ev.well.forceXN },
        xMin,
        xMax,
        yMin: yMin - pad,
        yMax: yMax + pad,
        horizontalRefY: 0,
        horizontalRefLabel: 'F_x = 0 (Eq.)',
      };
    }

    const pad = Math.max(1.5, (yMax - yMin) * 0.12);
    return {
      title: 'Kinetic K(x) = E − U(x) vs. Position',
      xLabel: 'Position x (m)',
      yLabel: 'Energy (J)',
      points,
      currentPoint: { x: ev.well.xM, y: ev.well.kineticEnergyJ },
      xMin,
      xMax,
      yMin: yMin - pad,
      yMax: yMax + pad,
      secondaryLabel: 'U(x)',
      horizontalRefY: ev.well.mechEnergyJ,
      horizontalRefLabel: `E = ${ev.well.mechEnergyJ.toFixed(1)} J`,
    };
  }

  if (params.mode === 'spring_gravity_ref') {
    if (subChart === 'primary') {
      // U_g(y) vs y (showing vertical shift when y_ref moves, while slope mg stays constant)
      const xMin = 0;
      const xMax = 5.0;
      const points: ChartSeriesPoint33[] = [];
      let yMin = 0;
      let yMax = 0;
      for (let i = 0; i <= 50; i++) {
        const y = (i / 50) * xMax;
        const ug = params.refMassKg * G_ACCEL_33 * (y - params.refZeroYM);
        const ugZeroFloor = params.refMassKg * G_ACCEL_33 * y;
        points.push({ x: y, y: ug, y2: ugZeroFloor });
        yMin = Math.min(yMin, ug, ugZeroFloor);
        yMax = Math.max(yMax, ug, ugZeroFloor);
      }
      const pad = Math.max(15, (yMax - yMin) * 0.12);
      return {
        title: 'U_g(y) vs. Height (Datum Shift Invariance)',
        xLabel: 'Height y (m)',
        yLabel: 'U_g (J)',
        points,
        currentPoint: { x: ev.springRef.yCurrentM, y: ev.springRef.ugCurrentJ },
        xMin,
        xMax,
        yMin: yMin - pad,
        yMax: yMax + pad,
        secondaryLabel: 'U_g (y₀=0)',
        horizontalRefY: 0,
        horizontalRefLabel: `U_g = 0 at y₀ = ${params.refZeroYM.toFixed(1)} m`,
      };
    }

    if (subChart === 'secondary') {
      // Ideal spring U_s(Delta x) = 1/2 k (Delta x)^2
      const xMin = -1.5;
      const xMax = 1.5;
      const points: ChartSeriesPoint33[] = [];
      const uMax = 0.5 * params.springK * 1.5 * 1.5;
      for (let i = 0; i <= 60; i++) {
        const dx = xMin + (i / 60) * (xMax - xMin);
        points.push({ x: dx, y: 0.5 * params.springK * dx * dx });
      }
      return {
        title: 'Ideal Spring U_s = ½k(Δx)² (Symmetric ≥ 0)',
        xLabel: 'Displacement Δx (m)',
        yLabel: 'U_s (J)',
        points,
        currentPoint: { x: params.springDeltaXM, y: ev.springRef.usJ },
        xMin,
        xMax,
        yMin: -Math.max(4, uMax * 0.08),
        yMax: Math.max(10, uMax * 1.12),
        horizontalRefY: 0,
        horizontalRefLabel: 'Min at Δx = 0',
      };
    }

    // Hooke's law F_s = -dU_s/dx = -k Delta x
    const xMin = -1.5;
    const xMax = 1.5;
    const fMax = params.springK * 1.5;
    const points: ChartSeriesPoint33[] = [];
    for (let i = 0; i <= 50; i++) {
      const dx = xMin + (i / 50) * (xMax - xMin);
      points.push({ x: dx, y: -params.springK * dx });
    }
    return {
      title: 'Restoring Force F_s = −dU_s/dx = −kΔx',
      xLabel: 'Displacement Δx (m)',
      yLabel: 'F_s (N)',
      points,
      currentPoint: { x: params.springDeltaXM, y: ev.springRef.springForceN },
      xMin,
      xMax,
      yMin: -fMax * 1.15,
      yMax: fMax * 1.15,
      horizontalRefY: 0,
      horizontalRefLabel: 'F_s = 0',
    };
  }

  if (params.mode === 'universal_gravity') {
    const xMin = 1.0;
    const xMax = 4.0; // r / R_planet
    const M = ev.universal.planetMassKg;
    const R = ev.universal.planetRadiusM;
    const m = params.probeMassKg;
    const g0 = ev.universal.surfaceGMs2;
    const uSurfMJ = ev.universal.uSurfaceMJ;

    if (subChart === 'primary') {
      const points: ChartSeriesPoint33[] = [];
      for (let i = 0; i <= 60; i++) {
        const ratio = xMin + (i / 60) * (xMax - xMin);
        const r = ratio * R;
        const uMJ = -(G_UNIVERSAL * M * m) / r / 1e6;
        // Tangent linear approximation starting at surface U(R) + m g0 (r - R)
        const uLinearMJ = uSurfMJ + (m * g0 * (r - R)) / 1e6;
        points.push({ x: ratio, y: uMJ, y2: Math.min(uLinearMJ, -uSurfMJ * 0.45) });
      }
      return {
        title: 'Universal U_g(r) = −GMm/r vs. Linear Tangent',
        xLabel: 'Radius Ratio r / R',
        yLabel: 'U_g (MJ)',
        points,
        currentPoint: { x: 1 + params.altitudeRatio, y: ev.universal.uCurrentMJ },
        xMin,
        xMax,
        yMin: uSurfMJ * 1.12,
        yMax: Math.max(5000, -uSurfMJ * 0.28),
        secondaryLabel: 'Near-surface tangent',
        horizontalRefY: 0,
        horizontalRefLabel: 'U_g(∞) = 0',
      };
    }

    if (subChart === 'secondary') {
      // Delta U exact vs mgh over h/R in [0, 3]
      const points: ChartSeriesPoint33[] = [];
      let yMax = 10;
      for (let i = 0; i <= 60; i++) {
        const hr = (i / 60) * 3.0;
        const h = hr * R;
        const dExact = (G_UNIVERSAL * M * m * (1 / R - 1 / (R + h))) / 1e6;
        const dNear = (m * g0 * h) / 1e6;
        points.push({ x: hr, y: dExact, y2: dNear });
        yMax = Math.max(yMax, dExact, dNear);
      }
      return {
        title: 'ΔU_exact vs. Near-Surface mgh',
        xLabel: 'Altitude Ratio h / R',
        yLabel: 'ΔU (MJ)',
        points,
        currentPoint: { x: params.altitudeRatio, y: ev.universal.deltaUExactMJ },
        xMin: 0,
        xMax: 3.0,
        yMin: 0,
        yMax: yMax * 1.08,
        secondaryLabel: 'mgh approx',
      };
    }

    // Radial force magnitude F_g(r) = GMm/r^2
    const fSurf = (G_UNIVERSAL * M * m) / (R * R);
    const points: ChartSeriesPoint33[] = [];
    for (let i = 0; i <= 60; i++) {
      const ratio = xMin + (i / 60) * (xMax - xMin);
      const f = fSurf / (ratio * ratio);
      points.push({ x: ratio, y: f / 1000, y2: fSurf / 1000 });
    }
    return {
      title: 'Gravity Force F_g = GMm/r² vs. Constant mg',
      xLabel: 'Radius Ratio r / R',
      yLabel: 'Force (kN)',
      points,
      currentPoint: { x: 1 + params.altitudeRatio, y: ev.universal.gravForceN / 1000 },
      xMin,
      xMax,
      yMin: 0,
      yMax: (fSurf / 1000) * 1.14,
      secondaryLabel: 'Constant mg₀',
    };
  }

  // Mode 4: 3-Body Pairwise System — vary base separation r_12 or apex height y_3
  const m1Kg = params.pairM1 * PAIR_MASS_UNIT_KG;
  const m2Kg = params.pairM2 * PAIR_MASS_UNIT_KG;
  const m3Kg = params.pairM3 * PAIR_MASS_UNIT_KG;

  if (subChart === 'primary') {
    const xMin = 2.5;
    const xMax = 8.5;
    const points: ChartSeriesPoint33[] = [];
    let yMin = 0;
    for (let i = 0; i <= 55; i++) {
      const b = xMin + (i / 55) * (xMax - xMin);
      const r13 = Math.hypot(params.pairApexXM + b * 0.5, params.pairApexYM);
      const r23 = Math.hypot(params.pairApexXM - b * 0.5, params.pairApexYM);
      const u12 = -(G_UNIVERSAL * m1Kg * m2Kg) / b;
      const uTot = u12 - (G_UNIVERSAL * m1Kg * m3Kg) / r13 - (G_UNIVERSAL * m2Kg * m3Kg) / r23;
      points.push({ x: b, y: uTot, y2: u12 });
      yMin = Math.min(yMin, uTot);
    }
    return {
      title: 'Total U_sys = U₁₂ + U₁₃ + U₂₃ vs. Base r₁₂',
      xLabel: 'Base Separation r₁₂ (m)',
      yLabel: 'Potential Energy (J)',
      points,
      currentPoint: { x: params.pairBaseM, y: ev.pairs.uTotalJ },
      xMin,
      xMax,
      yMin: yMin * 1.12,
      yMax: Math.abs(yMin) * 0.08,
      secondaryLabel: 'Pair U₁₂ only',
      horizontalRefY: 0,
      horizontalRefLabel: 'U = 0 (Unbound)',
    };
  }

  // Vary apex height y_3
  const xMin = 1.5;
  const xMax = 6.5;
  const points: ChartSeriesPoint33[] = [];
  let yMin = 0;
  for (let i = 0; i <= 55; i++) {
    const y3 = xMin + (i / 55) * (xMax - xMin);
    const r13 = Math.hypot(params.pairApexXM + params.pairBaseM * 0.5, y3);
    const r23 = Math.hypot(params.pairApexXM - params.pairBaseM * 0.5, y3);
    const u12 = -(G_UNIVERSAL * m1Kg * m2Kg) / params.pairBaseM;
    const u1323 = -(G_UNIVERSAL * m1Kg * m3Kg) / r13 - (G_UNIVERSAL * m2Kg * m3Kg) / r23;
    const uTot = u12 + u1323;
    points.push({ x: y3, y: subChart === 'secondary' ? u1323 : uTot, y2: u12 });
    yMin = Math.min(yMin, uTot, u1323);
  }
  return {
    title:
      subChart === 'secondary'
        ? 'Apex Pairs (U₁₃ + U₂₃) vs. Height y₃'
        : 'Total Pairwise Sum U_total vs. Height y₃',
    xLabel: 'Mass m₃ Height y₃ (m)',
    yLabel: 'Potential Energy (J)',
    points,
    currentPoint: {
      x: params.pairApexYM,
      y: subChart === 'secondary' ? ev.pairs.u13J + ev.pairs.u23J : ev.pairs.uTotalJ,
    },
    xMin,
    xMax,
    yMin: yMin * 1.12,
    yMax: Math.abs(yMin) * 0.08,
    secondaryLabel: 'Constant U₁₂',
    horizontalRefY: 0,
    horizontalRefLabel: 'U = 0',
  };
}

export function buildDerivationSteps33(
  params: Potential33Params,
  ev: Potential33Evaluation,
): DerivationStep33[] {
  if (params.mode === 'energy_well') {
    const curveFormula =
      params.curveId === 'double_well'
        ? `U(x) = ${params.wellScale.toFixed(1)}(¼x⁴ − 2x² + 4) + (${params.wellOffsetJ.toFixed(1)})`
        : params.curveId === 'harmonic'
          ? `U(x) = ½(${(3.2 * params.wellScale).toFixed(1)})x² + (${params.wellOffsetJ.toFixed(1)})`
          : params.curveId === 'barrier_well'
            ? `U(x) = ${params.wellScale.toFixed(1)}(⅓x³ − 2.25x + 2.6) + (${params.wellOffsetJ.toFixed(1)})`
            : `U(x) = ${(5 * params.wellScale).toFixed(1)}·e^(−0.45x²) + (${params.wellOffsetJ.toFixed(1)})`;

    return [
      {
        label: '1. Potential Energy Function (3.3.A.2–3)',
        formula: curveFormula,
        detail: `Adding constant U₀ = ${params.wellOffsetJ.toFixed(1)} J shifts every U(x) value equally without altering slopes or dynamics.`,
      },
      {
        label: '2. Integral Definition (3.3.A.4)',
        formula: `ΔU = −∫ F_x dx = U(${ev.well.xM.toFixed(2)}) − U(${params.wellStartXM.toFixed(1)}) = ${ev.well.deltaUJ.toFixed(2)} J`,
        detail: `Work done by the internal conservative force is W_cf = −ΔU = ${ev.well.workByConservativeJ.toFixed(2)} J.`,
      },
      {
        label: '3. Derivative Force Law (3.3.A.5)',
        formula: `F_x = −dU/dx = −(${ev.well.dUdx.toFixed(2)}) = ${ev.well.forceXN.toFixed(2)} N`,
        detail: `Force always points toward decreasing U(x). Acceleration a_x = F_x/m = ${ev.well.accelXMs2.toFixed(2)} m/s².`,
      },
      {
        label: '4. Second-Derivative Stability Test (3.3.A.6)',
        formula: `d²U/dx² = ${ev.well.d2Udx2.toFixed(2)} N/m  →  ${ev.well.localStability === 'stable_zone' ? 'Concave Up (Restoring)' : ev.well.localStability === 'unstable_zone' ? 'Concave Down (Runaway)' : 'Inflection'}`,
        detail: 'Local minima (dU/dx = 0, d²U/dx² > 0) are stable equilibria; local maxima (dU/dx = 0, d²U/dx² < 0) are unstable.',
      },
    ];
  }

  if (params.mode === 'spring_gravity_ref') {
    return [
      {
        label: '1. System Boundary Check (3.3.A.1)',
        formula: params.systemIncludesFields
          ? 'System = {Block + Spring + Earth} → Internal Conservative Forces'
          : 'System = {Block Only} → U_system = 0 J (No internal PE)',
        detail:
          'Potential energy exists only for systems of two or more objects interacting through conservative forces.',
      },
      {
        label: '2. Observer Reference Zero (3.3.A.3)',
        formula: `U_g(y) = mg(y − y₀) = (${params.refMassKg.toFixed(1)})(9.81)(${params.heightCurrentM.toFixed(2)} − ${params.refZeroYM.toFixed(2)}) = ${ev.springRef.ugCurrentJ.toFixed(1)} J`,
        detail: 'Setting y₀ above the block makes U_g negative, which is completely valid physics.',
      },
      {
        label: '3. Invariant Gravitational Change (3.3.A.7.iii)',
        formula: `ΔU_g = U_g(y₂) − U_g(y₁) = mgΔy = ${ev.springRef.deltaUgJ.toFixed(1)} J`,
        detail: 'The constant −mgy₀ cancels identically in every physical change ΔU_g.',
      },
      {
        label: '4. Ideal Elastic Potential Energy (3.3.A.7.i)',
        formula: `U_s = −∫ (−kx) dx = ½k(Δx)² = ½(${params.springK.toFixed(0)})(${params.springDeltaXM.toFixed(2)})² = ${ev.springRef.usJ.toFixed(1)} J`,
        detail: 'Because (Δx)² ≥ 0, compressing or stretching an ideal spring by |Δx| stores identical positive U_s.',
      },
    ];
  }

  if (params.mode === 'universal_gravity') {
    return [
      {
        label: '1. Conservative Radial Force Integral (3.3.A.4)',
        formula: 'ΔU_g = −∫[∞→r] (−GMm/r′²) dr′ = −GMm/r',
        detail: 'Setting U_g(∞) = 0 makes every bound configuration negative: U_g(r) < 0.',
      },
      {
        label: '2. Universal Potential at Current r (3.3.A.7.ii)',
        formula: `U_g(r) = −GMm/(R + h) = ${ev.universal.uCurrentMJ.toFixed(0)} MJ`,
        detail: `At surface r = R, U_g(R) = ${ev.universal.uSurfaceMJ.toFixed(0)} MJ. Climbing outward increases U_g (less negative).`,
      },
      {
        label: '3. Exact vs. Near-Surface Change (3.3.A.7.iii)',
        formula: `ΔU_exact = GMm(1/R − 1/(R+h)) = m g₀ h / (1 + h/R) = ${ev.universal.deltaUExactMJ.toFixed(0)} MJ`,
        detail: `Uniform-field mgh = ${ev.universal.deltaUNearSurfaceMJ.toFixed(0)} MJ overestimates ΔU by exactly (h/R)·100% = ${ev.universal.percentError.toFixed(1)}%.`,
      },
      {
        label: '4. Recovering Force via −dU/dr (3.3.A.5)',
        formula: `F_r = −d(−GMm/r)/dr = −GMm/r² = −${(ev.universal.gravForceN / 1000).toFixed(2)} kN`,
        detail: 'Negative sign means radial force points inward toward smaller r (decreasing U_g).',
      },
    ];
  }

  return [
    {
      label: '1. Pairwise Scalar Summation Rule (3.3.A.8)',
      formula: 'U_total = Σ(i < j) U_ij = U₁₂ + U₁₃ + U₂₃',
      detail: 'Count each unique pair exactly once. For N = 3 masses, there are N(N−1)/2 = 3 pairs.',
    },
    {
      label: '2. Pair (1, 2) Interaction',
      formula: `U₁₂ = −Gm₁m₂/r₁₂ = ${ev.pairs.u12J.toFixed(1)} J  (r₁₂ = ${ev.pairs.r12M.toFixed(2)} m)`,
      detail: 'Scalar quantity—no x/y components or trig angles needed to add potential energies.',
    },
    {
      label: '3. Apex Pairs (1, 3) & (2, 3)',
      formula: `U₁₃ = ${ev.pairs.u13J.toFixed(1)} J,   U₂₃ = ${ev.pairs.u23J.toFixed(1)} J`,
      detail: `Distances r₁₃ = ${ev.pairs.r13M.toFixed(2)} m and r₂₃ = ${ev.pairs.r23M.toFixed(2)} m.`,
    },
    {
      label: '4. Total System Potential Energy',
      formula: `U_total = ${ev.pairs.uTotalJ.toFixed(1)} J`,
      detail: 'External work required to separate all three masses completely to infinity equals −U_total > 0.',
    },
  ];
}

export const SKILL_1C_DRILLS_33: Array<{
  id: string;
  mode: Potential33Mode;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}> = [
  {
    id: '1c-well-force-sign',
    mode: 'energy_well',
    prompt: 'On a U(x) graph, where the curve slopes steeply UPWARD to the right (dU/dx > 0), which way does the conservative force F_x point?',
    options: [
      'Leftward (−x), toward lower potential energy',
      'Rightward (+x), up the potential energy hill',
      'Zero, because force depends only on U(x), not its slope',
    ],
    correctIndex: 0,
    explanation: 'CED 3.3.A.5: F_x = −dU/dx. A positive slope gives a negative (leftward) force pointing strictly downhill.',
  },
  {
    id: '1c-ref-shift',
    mode: 'spring_gravity_ref',
    prompt: 'An observer raises the U_g = 0 reference line from the floor to the ceiling. How does the graph of U_g(y) vs. y change?',
    options: [
      'Shifts vertically downward with the exact same slope +mg',
      'Flips upside down so its slope becomes −mg',
      'Stays fixed at the origin while the slope halves',
    ],
    correctIndex: 0,
    explanation: 'CED 3.3.A.3: Changing y₀ subtracts a constant mgy₀ from U_g(y), shifting the line vertically while preserving slope mg and every ΔU_g.',
  },
  {
    id: '1c-univ-curve',
    mode: 'universal_gravity',
    prompt: 'Which feature correctly describes the graph of universal gravitational potential energy U_g(r) = −GMm/r for r ≥ R?',
    options: [
      'Negative everywhere, concave-down, rising asymptotically toward U_g = 0 as r → ∞',
      'Positive everywhere, falling like 1/r² toward zero as r → ∞',
      'A straight line of constant slope +mg for all r from R to ∞',
    ],
    correctIndex: 0,
    explanation: 'CED 3.3.A.7.ii: U_g(r) = −GMm/r is negative, increases with r (dU/dr = +GMm/r² > 0), and approaches 0 as r → ∞.',
  },
  {
    id: '1c-pairs-count',
    mode: 'multi_body_pairs',
    prompt: 'If a fourth spherical mass m₄ is brought from infinity into a 3-mass system, how many total pair terms appear in U_total?',
    options: [
      '6 unique pairs: N(N−1)/2 = 4×3/2',
      '4 pairs, one for each mass in the system',
      '12 pairs, counting both U_ij and U_ji separately',
    ],
    correctIndex: 0,
    explanation: 'CED 3.3.A.8: U_total sums every distinct pair once: U₁₂ + U₁₃ + U₁₄ + U₂₃ + U₂₄ + U₃₄ (6 pairs).',
  },
];

export const SKILL_2A_DRILLS_33: Array<{
  id: string;
  mode: Potential33Mode;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}> = [
  {
    id: '2a-double-well-eq',
    mode: 'energy_well',
    prompt: 'Given U(x) = a(¼x⁴ − 2x² + 4) with a > 0, find the conservative force F_x(x) and classify x = 0.',
    options: [
      'F_x = −a(x³ − 4x); x = 0 is an unstable equilibrium (U″(0) = −4a < 0)',
      'F_x = +a(x³ − 4x); x = 0 is a stable equilibrium (U″(0) > 0)',
      'F_x = −a(x³ − 4x); x = 0 is a stable minimum',
    ],
    correctIndex: 0,
    explanation: 'F_x = −dU/dx = −a(x³ − 4x) vanishes at x = 0, ±2. Since d²U/dx² = a(3x² − 4) = −4a < 0 at x = 0, it is a local max (unstable).',
  },
  {
    id: '2a-spring-int',
    mode: 'spring_gravity_ref',
    prompt: 'Using ΔU = −∫ F_s dx for an ideal spring F_s = −kx from x = 0 to x = Δx, derive U_s(Δx).',
    options: [
      'U_s = −∫₀^Δx (−kx) dx = +½k(Δx)²',
      'U_s = +∫₀^Δx (−kx) dx = −½k(Δx)²',
      'U_s = −(−kΔx) = +kΔx',
    ],
    correctIndex: 0,
    explanation: 'The two minus signs cancel: ΔU_s = −∫₀^Δx (−kx) dx = +½k(Δx)², always non-negative for stretch or compression.',
  },
  {
    id: '2a-univ-escape',
    mode: 'universal_gravity',
    prompt: 'Derive the exact potential energy change ΔU_g when lifting mass m from r = R to r = 2R.',
    options: [
      'ΔU_g = (−GMm/2R) − (−GMm/R) = +GMm/(2R) = ½ mg₀R',
      'ΔU_g = mg₀(2R − R) = +mg₀R',
      'ΔU_g = −GMm/(2R)',
    ],
    correctIndex: 0,
    explanation: 'Exact ΔU_g = GMm(1/R − 1/2R) = +GMm/(2R) = ½ mg₀R—exactly half of the naive uniform-field estimate mg₀R!',
  },
  {
    id: '2a-pairs-sym',
    mode: 'multi_body_pairs',
    prompt: 'Three equal masses m sit at the vertices of an equilateral triangle of side L. Derive U_total.',
    options: [
      'U_total = −3Gm²/L',
      'U_total = −6Gm²/L',
      'U_total = −Gm²/L',
    ],
    correctIndex: 0,
    explanation: 'Three unique pairs each contribute −Gm²/L, so scalar sum U_total = 3(−Gm²/L) = −3Gm²/L.',
  },
];

export const SKILL_2B_CHECKS_33: QuantitativeCheck33[] = [
  {
    id: '2b-slope-force',
    mode: 'energy_well',
    ek: '3.3.A.5',
    prompt: 'Calculate F_x when U(x) = 3x² − 12x + 5 (J) at position x = 3.0 m.',
    given: 'U(x) = 3x² − 12x + 5 J, x = 3.0 m',
    options: ['−6.0 N', '+6.0 N', '−18.0 N', '0.0 N'],
    correctIndex: 0,
    solutionSteps: 'dU/dx = 6x − 12. At x = 3.0 m, dU/dx = 6(3) − 12 = +6.0 N. Therefore F_x = −dU/dx = −6.0 N.',
  },
  {
    id: '2b-spring-energy',
    mode: 'spring_gravity_ref',
    ek: '3.3.A.7.i',
    prompt: 'An ideal spring (k = 80 N/m) is compressed by Δx = −0.50 m. What elastic potential energy U_s is stored?',
    given: 'k = 80 N/m, Δx = −0.50 m',
    options: ['+10.0 J', '−10.0 J', '+20.0 J', '+40.0 J'],
    correctIndex: 0,
    solutionSteps: 'U_s = ½k(Δx)² = 0.5 × 80 × (−0.50)² = 40 × 0.25 = +10.0 J (positive for compression too!).',
  },
  {
    id: '2b-univ-error',
    mode: 'universal_gravity',
    ek: '3.3.A.7.ii–iii',
    prompt: 'A 1000 kg satellite is lifted from Earth’s surface (r = R, U = −62.5 GJ) to r = 2R. Find exact ΔU_g.',
    given: 'U(R) = −62.5 GJ, r_f = 2R',
    options: ['+31.25 GJ', '+62.5 GJ', '−31.25 GJ', '+15.6 GJ'],
    correctIndex: 0,
    solutionSteps: 'At 2R, U(2R) = U(R)/2 = −31.25 GJ. ΔU_g = U(2R) − U(R) = −31.25 − (−62.5) = +31.25 GJ.',
  },
  {
    id: '2b-three-body',
    mode: 'multi_body_pairs',
    ek: '3.3.A.8',
    prompt: 'Three pairs have U₁₂ = −300 J, U₁₃ = −200 J, and U₂₃ = −250 J. What is U_total of the 3-body system?',
    given: 'U₁₂ = −300 J, U₁₃ = −200 J, U₂₃ = −250 J',
    options: ['−750 J', '−1500 J', '−250 J', '+750 J'],
    correctIndex: 0,
    solutionSteps: 'Potential energy is a scalar summed over unique pairs: U_total = −300 + (−200) + (−250) = −750 J.',
  },
];

export const SKILL_3B_CLAIMS_33: ClaimAudit33[] = [
  {
    id: '3b-single-object',
    ek: '3.3.A.1',
    claim: 'A single brick hovering 3 m above the floor has gravitational potential energy mgh even if Earth is excluded from the chosen system.',
    verdict: 'Refuted',
    reasoning: 'Potential energy belongs to a system of ≥2 objects interacting via conservative forces. A brick-only system has U = 0; gravity is an external force doing work on it.',
    preset: {
      mode: 'spring_gravity_ref',
      systemIncludesFields: false,
      heightCurrentM: 3.4,
      refZeroYM: 0.0,
    },
  },
  {
    id: '3b-ref-zero',
    ek: '3.3.A.3',
    claim: 'Raising the U_g = 0 reference datum above the moving block makes U_g negative, yet ΔU_g = mgΔy stays completely unchanged.',
    verdict: 'Supported',
    reasoning: 'The observer freely defines U = 0. Shifting y₀ adds the same constant −mgy₀ to both initial and final U_g, so ΔU_g and F_g = −dU/dy are invariant.',
    preset: {
      mode: 'spring_gravity_ref',
      systemIncludesFields: true,
      heightStartM: 1.2,
      heightCurrentM: 3.0,
      refZeroYM: 4.5,
    },
  },
  {
    id: '3b-unstable-eq',
    ek: '3.3.A.6.ii & iv',
    claim: 'A marble nudged slightly off a local maximum of U(x) experiences a force in the SAME direction as its displacement, accelerating away.',
    verdict: 'Supported',
    reasoning: 'Just right of a local peak (Δx > 0), dU/dx < 0 so F_x = −dU/dx > 0 (rightward, same direction as Δx)—runaway unstable equilibrium.',
    preset: {
      mode: 'energy_well',
      curveId: 'double_well',
      wellScale: 2.0,
      particleXM: 0.25,
      particleVxMs: 0.3,
    },
  },
  {
    id: '3b-near-surface-fail',
    ek: '3.3.A.7.ii–iii',
    claim: 'At an altitude equal to Earth’s radius (h = R), ΔU_g = mgh is still accurate to within 5% of −GMm/r.',
    verdict: 'Refuted',
    reasoning: 'Because ΔU_exact = mgh/(1 + h/R), at h = R the uniform-field formula mgh overestimates ΔU_g by 100% (2× too large!).',
    preset: {
      mode: 'universal_gravity',
      planetMassEarths: 1.0,
      planetRadiusEarths: 1.0,
      probeMassKg: 1000,
      altitudeRatio: 1.0,
    },
  },
  {
    id: '3b-pairwise-sum',
    ek: '3.3.A.8',
    claim: 'The total gravitational potential energy of 3 stars is the scalar sum of all 3 unique pair energies U₁₂ + U₁₃ + U₂₃, with no directional components.',
    verdict: 'Supported',
    reasoning: 'Potential energy is a scalar (3.3.A.2) and sums over every distinct pair i < j (3.3.A.8), regardless of triangle angles.',
    preset: {
      mode: 'multi_body_pairs',
      pairM1: 5.0,
      pairM2: 5.0,
      pairM3: 5.0,
      pairBaseM: 4.5,
      pairApexXM: 0.0,
      pairApexYM: 3.9,
    },
  },
];
