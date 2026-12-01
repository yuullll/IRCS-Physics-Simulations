/**
 * Pure Physics Engine & Pedagogical Builders for AP Physics C: Mechanics
 * Topic 4.2: Change in Momentum and Impulse (CED Pages 83–84)
 *
 * Learning Objective 4.2.A:
 *   Describe the impulse delivered to an object or system.
 *   4.2.A.1: F_net = dp/dt
 *   4.2.A.2: J = ∫ F_net(t) dt
 *   4.2.A.3: Impulse is a vector quantity with the same direction as F_net.
 *   4.2.A.4: Impulse equals the area under the F_net(t) graph.
 *   4.2.A.5: F_net equals the slope of the p(t) graph.
 *
 * Learning Objective 4.2.B:
 *   Describe the relationship between impulse and change in momentum.
 *   4.2.B.1: Δp = p - p_0
 *   4.2.B.2.i: J = ∫ F_net(t) dt = Δp
 *   4.2.B.2.ii: Constant mass => F_net = dp/dt = m dv/dt = m a
 *   4.2.B.2.iii: Constant velocity, changing mass => F_net = dp/dt = (dm/dt) v
 *
 * Suggested Skills: 1.C, 2.A, 2.C, 3.C
 */

export type Impulse42Mode =
  | 'force_integral'
  | 'vector_impulse'
  | 'cushion_compare'
  | 'variable_mass';

export type ForcePulseProfile = 'constant' | 'triangular' | 'sinusoidal' | 'biphasic';
export type Impulse42ChartKind = 'primary' | 'secondary' | 'tertiary';

export interface Impulse42Params {
  mode: Impulse42Mode;

  // Mode 1: Force-Time Integral & p(t) Slope Lab
  pulseProfile: ForcePulseProfile;
  massKg: number;
  v0Ms: number;
  peakForceN: number;
  pulseStartS: number;
  pulseDurationS: number;
  simTimeS: number;

  // Mode 2: 2D Vector Impulse & Direction Alignment Lab
  vecMassKg: number;
  vecV0Ms: number;
  vecAngle0Deg: number;
  vecVfMs: number;
  vecAngleFDeg: number;
  vecContactS: number;
  vecAnimT: number;

  // Mode 3: Cushioning vs. Rebound Comparator (Skill 2.C)
  massAKg: number;
  v0AMs: number;
  restitutionA: number;
  durationAS: number;
  massBKg: number;
  v0BMs: number;
  restitutionB: number;
  durationBS: number;
  compareTimeS: number;

  // Mode 4: Variable-Mass Constant-Velocity System (4.2.B.2.iii)
  baseMassKg: number;
  dmDtKgS: number;
  constVelMs: number;
  varDurationS: number;
  varTimeS: number;

  // Visual Overlays
  showVectors: boolean;
  showAreaRibbon: boolean;
  showSlopeTangent: boolean;
}

export const DEFAULT_IMPULSE_42_PARAMS: Impulse42Params = {
  mode: 'force_integral',

  pulseProfile: 'triangular',
  massKg: 2.0,
  v0Ms: 2.0,
  peakForceN: 24.0,
  pulseStartS: 0.4,
  pulseDurationS: 1.2,
  simTimeS: 1.6,

  vecMassKg: 2.0,
  vecV0Ms: 6.0,
  vecAngle0Deg: 0,
  vecVfMs: 6.0,
  vecAngleFDeg: 90,
  vecContactS: 0.1,
  vecAnimT: 0.68,

  massAKg: 2.0,
  v0AMs: 6.0,
  restitutionA: 0.0,
  durationAS: 0.08,
  massBKg: 2.0,
  v0BMs: 6.0,
  restitutionB: 0.0,
  durationBS: 0.4,
  compareTimeS: 0.95,

  baseMassKg: 2.0,
  dmDtKgS: 3.0,
  constVelMs: 4.0,
  varDurationS: 4.0,
  varTimeS: 2.0,

  showVectors: true,
  showAreaRibbon: true,
  showSlopeTangent: true,
};

export function clamp(val: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, val));
}

export const TOTAL_SIM_WINDOW_S = 2.6;
export const COMPARE_IMPACT_START_S = 0.45;
export const COMPARE_TOTAL_WINDOW_S = 1.6;

/**
 * Exact instantaneous net external force F_net(t) for the 4 pulse shapes.
 */
export function evalForceProfile(
  profile: ForcePulseProfile,
  peakForceN: number,
  tStart: number,
  durationS: number,
  t: number,
): number {
  const dt = Math.max(0.05, durationS);
  const u = (t - tStart) / dt;
  if (u < 0 || u > 1) return 0;

  if (profile === 'constant') {
    return peakForceN;
  }
  if (profile === 'triangular') {
    return u <= 0.5 ? peakForceN * (2 * u) : peakForceN * (2 * (1 - u));
  }
  if (profile === 'sinusoidal') {
    return peakForceN * Math.sin(Math.PI * u);
  }
  // biphasic
  return peakForceN * Math.sin(2 * Math.PI * u);
}

/**
 * Exact analytic integral J(t) = ∫_{t_start}^{t} F_net(τ) dτ.
 */
export function evalImpulseIntegral(
  profile: ForcePulseProfile,
  peakForceN: number,
  tStart: number,
  durationS: number,
  t: number,
): number {
  const dt = Math.max(0.05, durationS);
  const u = clamp((t - tStart) / dt, 0, 1);
  if (u <= 0) return 0;

  if (profile === 'constant') {
    return peakForceN * dt * u;
  }
  if (profile === 'triangular') {
    return u <= 0.5
      ? peakForceN * dt * u * u
      : peakForceN * dt * (0.5 - (1 - u) * (1 - u));
  }
  if (profile === 'sinusoidal') {
    return ((peakForceN * dt) / Math.PI) * (1 - Math.cos(Math.PI * u));
  }
  // biphasic: ∫_0^u F_peak * dt * sin(2πξ) dξ = (F_peak * dt / (2π)) * (1 - cos(2πu))
  return ((peakForceN * dt) / (2 * Math.PI)) * (1 - Math.cos(2 * Math.PI * u));
}

export interface ForceIntegralSolution {
  profile: ForcePulseProfile;
  massKg: number;
  v0Ms: number;
  peakForceN: number;
  tStart: number;
  tEnd: number;
  durationS: number;
  simTimeS: number;
  fNowN: number;
  slopeDpDtN: number;
  accelMs2: number;
  jNowNs: number;
  jTotalNs: number;
  fAvgN: number;
  p0KgMs: number;
  pNowKgMs: number;
  pFinalKgMs: number;
  deltaPKgMs: number;
  vNowMs: number;
  vFinalMs: number;
  midpointExcursionNs: number;
  cartPosM: number;
}

export function solveForceIntegral(
  profile: ForcePulseProfile,
  massKg: number,
  v0Ms: number,
  peakForceN: number,
  pulseStartS: number,
  pulseDurationS: number,
  simTimeS: number,
): ForceIntegralSolution {
  const m = Math.max(0.1, massKg);
  const dt = Math.max(0.05, pulseDurationS);
  const tStart = clamp(pulseStartS, 0.1, 1.2);
  const tEnd = tStart + dt;
  const tNow = clamp(simTimeS, 0, TOTAL_SIM_WINDOW_S);

  const fNowN = evalForceProfile(profile, peakForceN, tStart, dt, tNow);
  const slopeDpDtN = fNowN;
  const accelMs2 = fNowN / m;
  const jNowNs = evalImpulseIntegral(profile, peakForceN, tStart, dt, tNow);
  const jTotalNs = evalImpulseIntegral(profile, peakForceN, tStart, dt, tEnd);
  const fAvgN = jTotalNs / dt;
  const midpointExcursionNs = evalImpulseIntegral(
    profile,
    peakForceN,
    tStart,
    dt,
    tStart + dt * 0.5,
  );

  const p0KgMs = m * v0Ms;
  const pNowKgMs = p0KgMs + jNowNs;
  const pFinalKgMs = p0KgMs + jTotalNs;
  const deltaPKgMs = jTotalNs;
  const vNowMs = pNowKgMs / m;
  const vFinalMs = pFinalKgMs / m;

  // Integrate displacement from t = 0..tNow using midpoint quadrature for smooth cart motion
  const steps = 48;
  const h = tNow / steps;
  let disp = 0;
  for (let i = 0; i < steps; i++) {
    const tm = (i + 0.5) * h;
    const vm = v0Ms + evalImpulseIntegral(profile, peakForceN, tStart, dt, tm) / m;
    disp += vm * h;
  }
  const cartPosM = disp;

  return {
    profile,
    massKg: m,
    v0Ms,
    peakForceN,
    tStart,
    tEnd,
    durationS: dt,
    simTimeS: tNow,
    fNowN,
    slopeDpDtN,
    accelMs2,
    jNowNs,
    jTotalNs,
    fAvgN,
    p0KgMs,
    pNowKgMs,
    pFinalKgMs,
    deltaPKgMs,
    vNowMs,
    vFinalMs,
    midpointExcursionNs,
    cartPosM,
  };
}

export interface VectorImpulseSolution {
  massKg: number;
  v0Ms: number;
  angle0Deg: number;
  vfMs: number;
  angleFDeg: number;
  contactS: number;
  p0x: number;
  p0y: number;
  p0Mag: number;
  pfx: number;
  pfy: number;
  pfMag: number;
  jx: number;
  jy: number;
  jMag: number;
  jAngleDeg: number;
  fAvgX: number;
  fAvgY: number;
  fAvgMag: number;
  fAvgAngleDeg: number;
  deltaKJ: number;
}

export function solveVectorImpulse(
  massKg: number,
  v0Ms: number,
  angle0Deg: number,
  vfMs: number,
  angleFDeg: number,
  contactS: number,
): VectorImpulseSolution {
  const m = Math.max(0.1, massKg);
  const dt = Math.max(0.01, contactS);
  const r0 = (angle0Deg * Math.PI) / 180;
  const rf = (angleFDeg * Math.PI) / 180;

  const p0x = m * v0Ms * Math.cos(r0);
  const p0y = m * v0Ms * Math.sin(r0);
  const p0Mag = Math.hypot(p0x, p0y);

  const pfx = m * vfMs * Math.cos(rf);
  const pfy = m * vfMs * Math.sin(rf);
  const pfMag = Math.hypot(pfx, pfy);

  const jx = pfx - p0x;
  const jy = pfy - p0y;
  const jMag = Math.hypot(jx, jy);
  const jAngleDeg =
    jMag > 1e-8 ? ((Math.atan2(jy, jx) * 180) / Math.PI + 360) % 360 : 0;

  const fAvgX = jx / dt;
  const fAvgY = jy / dt;
  const fAvgMag = jMag / dt;
  const fAvgAngleDeg = jAngleDeg; // 4.2.A.3: J is strictly parallel to F_net

  const deltaKJ = 0.5 * m * (vfMs * vfMs - v0Ms * v0Ms);

  return {
    massKg: m,
    v0Ms,
    angle0Deg,
    vfMs,
    angleFDeg,
    contactS: dt,
    p0x,
    p0y,
    p0Mag,
    pfx,
    pfy,
    pfMag,
    jx,
    jy,
    jMag,
    jAngleDeg,
    fAvgX,
    fAvgY,
    fAvgMag,
    fAvgAngleDeg,
    deltaKJ,
  };
}

export interface CushionLaneSolution {
  massKg: number;
  v0Ms: number;
  vfMs: number;
  restitution: number;
  durationS: number;
  p0KgMs: number;
  pfKgMs: number;
  jTotalNs: number;
  fAvgN: number;
  fPeakN: number;
  fNowN: number;
  pNowKgMs: number;
  compressionFrac: number;
  cartOffsetFromWallM: number;
}

function solveSingleCushionLane(
  massKg: number,
  v0Ms: number,
  restitution: number,
  durationS: number,
  tNow: number,
): CushionLaneSolution {
  const m = Math.max(0.1, massKg);
  const v0 = Math.max(0.1, v0Ms);
  const e = clamp(restitution, 0, 1);
  const dt = Math.max(0.02, durationS);

  const vfMs = -e * v0;
  const p0KgMs = m * v0;
  const pfKgMs = m * vfMs;
  const jTotalNs = pfKgMs - p0KgMs; // negative (wall pushes left)
  const fAvgN = jTotalNs / dt;
  const fPeakN = (Math.PI / 2) * fAvgN;

  let fNowN = 0;
  let pNowKgMs = p0KgMs;
  let compressionFrac = 0;
  let cartOffsetFromWallM = 0;

  if (tNow < COMPARE_IMPACT_START_S) {
    fNowN = 0;
    pNowKgMs = p0KgMs;
    compressionFrac = 0;
    cartOffsetFromWallM = -(COMPARE_IMPACT_START_S - tNow) * v0 * 0.48;
  } else if (tNow <= COMPARE_IMPACT_START_S + dt) {
    const u = (tNow - COMPARE_IMPACT_START_S) / dt;
    fNowN = fPeakN * Math.sin(Math.PI * u);
    pNowKgMs = p0KgMs + 0.5 * jTotalNs * (1 - Math.cos(Math.PI * u));
    compressionFrac = Math.sin(Math.PI * u);
    cartOffsetFromWallM = 0.28 * dt * 2.0 * Math.sin(Math.PI * u);
  } else {
    fNowN = 0;
    pNowKgMs = pfKgMs;
    compressionFrac = 0;
    const elapsedPost = tNow - (COMPARE_IMPACT_START_S + dt);
    cartOffsetFromWallM = elapsedPost * vfMs * 0.48;
  }

  return {
    massKg: m,
    v0Ms: v0,
    vfMs,
    restitution: e,
    durationS: dt,
    p0KgMs,
    pfKgMs,
    jTotalNs,
    fAvgN,
    fPeakN,
    fNowN,
    pNowKgMs,
    compressionFrac,
    cartOffsetFromWallM,
  };
}

export interface CushionCompareSolution {
  laneA: CushionLaneSolution;
  laneB: CushionLaneSolution;
  jRatioBtoA: number;
  fPeakRatioBtoA: number;
  fAvgRatioBtoA: number;
  durationRatioBtoA: number;
  equalImpulse: boolean;
  bounceVsStick: boolean;
}

export function solveCushionCompare(
  massAKg: number,
  v0AMs: number,
  restitutionA: number,
  durationAS: number,
  massBKg: number,
  v0BMs: number,
  restitutionB: number,
  durationBS: number,
  compareTimeS: number,
): CushionCompareSolution {
  const tNow = clamp(compareTimeS, 0, COMPARE_TOTAL_WINDOW_S);
  const laneA = solveSingleCushionLane(massAKg, v0AMs, restitutionA, durationAS, tNow);
  const laneB = solveSingleCushionLane(massBKg, v0BMs, restitutionB, durationBS, tNow);

  const absJA = Math.abs(laneA.jTotalNs);
  const absJB = Math.abs(laneB.jTotalNs);
  const jRatioBtoA = absJA > 1e-9 ? absJB / absJA : 1;
  const fPeakRatioBtoA =
    Math.abs(laneA.fPeakN) > 1e-9 ? Math.abs(laneB.fPeakN) / Math.abs(laneA.fPeakN) : 1;
  const fAvgRatioBtoA =
    Math.abs(laneA.fAvgN) > 1e-9 ? Math.abs(laneB.fAvgN) / Math.abs(laneA.fAvgN) : 1;
  const durationRatioBtoA = laneB.durationS / laneA.durationS;

  const equalImpulse = Math.abs(jRatioBtoA - 1) < 0.03;
  const bounceVsStick =
    Math.abs(laneA.restitution - laneB.restitution) > 0.5 &&
    Math.abs(durationRatioBtoA - 1) < 0.15;

  return {
    laneA,
    laneB,
    jRatioBtoA,
    fPeakRatioBtoA,
    fAvgRatioBtoA,
    durationRatioBtoA,
    equalImpulse,
    bounceVsStick,
  };
}

export interface VariableMassSolution {
  baseMassKg: number;
  dmDtKgS: number;
  constVelMs: number;
  durationS: number;
  tNowS: number;
  mNowKg: number;
  mAddedKg: number;
  p0KgMs: number;
  pNowKgMs: number;
  deltaPKgMs: number;
  fNetN: number;
  slopeDpDtN: number;
  jNowNs: number;
  accelMs2: number;
  powerRequiredW: number;
  kineticGainRateW: number;
}

export function solveVariableMass(
  baseMassKg: number,
  dmDtKgS: number,
  constVelMs: number,
  varDurationS: number,
  varTimeS: number,
): VariableMassSolution {
  const m0 = Math.max(0.5, baseMassKg);
  const rate = Math.max(0, dmDtKgS);
  const v = Math.max(0, constVelMs);
  const dur = Math.max(0.5, varDurationS);
  const t = clamp(varTimeS, 0, dur);

  const mAddedKg = rate * t;
  const mNowKg = m0 + mAddedKg;
  const p0KgMs = m0 * v;
  const pNowKgMs = mNowKg * v;
  const deltaPKgMs = mAddedKg * v;
  const fNetN = rate * v; // 4.2.B.2.iii: F_net = dp/dt = (dm/dt) v
  const slopeDpDtN = fNetN;
  const jNowNs = fNetN * t;
  const accelMs2 = 0;
  const powerRequiredW = fNetN * v;
  const kineticGainRateW = 0.5 * rate * v * v;

  return {
    baseMassKg: m0,
    dmDtKgS: rate,
    constVelMs: v,
    durationS: dur,
    tNowS: t,
    mNowKg,
    mAddedKg,
    p0KgMs,
    pNowKgMs,
    deltaPKgMs,
    fNetN,
    slopeDpDtN,
    jNowNs,
    accelMs2,
    powerRequiredW,
    kineticGainRateW,
  };
}

export interface Impulse42Evaluation {
  integral: ForceIntegralSolution;
  vector: VectorImpulseSolution;
  cushion: CushionCompareSolution;
  varMass: VariableMassSolution;
  keyInsight: string;
}

export function evaluateImpulse42(params: Impulse42Params): Impulse42Evaluation {
  const integral = solveForceIntegral(
    params.pulseProfile,
    params.massKg,
    params.v0Ms,
    params.peakForceN,
    params.pulseStartS,
    params.pulseDurationS,
    params.simTimeS,
  );
  const vector = solveVectorImpulse(
    params.vecMassKg,
    params.vecV0Ms,
    params.vecAngle0Deg,
    params.vecVfMs,
    params.vecAngleFDeg,
    params.vecContactS,
  );
  const cushion = solveCushionCompare(
    params.massAKg,
    params.v0AMs,
    params.restitutionA,
    params.durationAS,
    params.massBKg,
    params.v0BMs,
    params.restitutionB,
    params.durationBS,
    params.compareTimeS,
  );
  const varMass = solveVariableMass(
    params.baseMassKg,
    params.dmDtKgS,
    params.constVelMs,
    params.varDurationS,
    params.varTimeS,
  );

  let keyInsight = '';
  if (params.mode === 'force_integral') {
    if (params.pulseProfile === 'biphasic') {
      keyInsight = `EK 4.2.A.4 & 4.2.A.5 (Biphasic): Positive area (+${integral.midpointExcursionNs.toFixed(1)} N·s) and negative area cancel over the full pulse so J_net = 0 N·s and p returns to p₀ = ${integral.p0KgMs.toFixed(1)} kg·m/s.`;
    } else {
      keyInsight = `EK 4.2.A.4 & 4.2.A.5: Shaded area ∫F(t)dt = ${integral.jNowNs.toFixed(1)} N·s equals Δp = p − p₀ = ${(integral.pNowKgMs - integral.p0KgMs).toFixed(1)} kg·m/s, while slope dp/dt = F_net(t) = ${integral.fNowN.toFixed(1)} N.`;
    }
  } else if (params.mode === 'vector_impulse') {
    keyInsight = `EK 4.2.A.3 & 4.2.B.1: Vector subtraction J = p_f − p_0 gives |J| = ${vector.jMag.toFixed(1)} N·s directed at θ_J = ${vector.jAngleDeg.toFixed(0)}°, matching F_avg direction θ_F = ${vector.fAvgAngleDeg.toFixed(0)}° (even if |p_f| = |p_0|!).`;
  } else if (params.mode === 'cushion_compare') {
    if (cushion.equalImpulse) {
      keyInsight = `Skill 2.C Cushioning: Equal Δp (${Math.abs(cushion.laneA.jTotalNs).toFixed(1)} N·s), yet stretching contact time ${cushion.durationRatioBtoA.toFixed(1)}× drops peak impact force on Lane B to ${(cushion.fPeakRatioBtoA * 100).toFixed(0)}% of rigid Lane A.`;
    } else if (cushion.bounceVsStick) {
      keyInsight = `Skill 2.C Bounce vs. Stick: Rebounding (e_A=${cushion.laneA.restitution.toFixed(1)}) reverses momentum and delivers ${Math.abs(cushion.laneA.jTotalNs / Math.max(1e-6, cushion.laneB.jTotalNs)).toFixed(2)}× as much impulse and peak force as sticking (e_B=${cushion.laneB.restitution.toFixed(1)})!`;
    } else {
      keyInsight = `Skill 2.C Impulse Compare: |J_B|/|J_A| = ${cushion.jRatioBtoA.toFixed(2)}× and peak force ratio |F_peak,B|/|F_peak,A| = ${cushion.fPeakRatioBtoA.toFixed(2)}× across Δt_A=${cushion.laneA.durationS.toFixed(2)}s vs Δt_B=${cushion.laneB.durationS.toFixed(2)}s.`;
    }
  } else {
    keyInsight = `EK 4.2.B.2.iii (Variable Mass): Despite zero acceleration (a = 0, v = ${varMass.constVelMs.toFixed(1)} m/s), falling mass at dm/dt = ${varMass.dmDtKgS.toFixed(1)} kg/s requires F_net = dp/dt = (dm/dt)v = ${varMass.fNetN.toFixed(1)} N!`;
  }

  return { integral, vector, cushion, varMass, keyInsight };
}

/* ========================================================================== */
/* CHART & GRAPH BUILDERS (SUGGESTED SKILL 1.C)                               */
/* ========================================================================== */

export interface ChartDataPoint {
  x: number;
  y: number;
}

export interface ChartRefLine {
  axis: 'x' | 'y';
  value: number;
  label: string;
  color: string;
}

export interface ImpulseChartData {
  title: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curveA: ChartDataPoint[];
  curveB?: ChartDataPoint[];
  curveALabel: string;
  curveBLabel?: string;
  shadeAreaA?: boolean;
  shadeUpToX?: number;
  tangentSegment?: { x1: number; y1: number; x2: number; y2: number; label: string };
  currentPoint: ChartDataPoint;
  secondaryPoint?: ChartDataPoint;
  refLines: ChartRefLine[];
  qualitativeTakeaway: string;
}

export interface ImpulseTrialPoint {
  id: string;
  mode: Impulse42Mode;
  label: string;
  xPrimary: number;
  yPrimary: number;
  xSecondary: number;
  ySecondary: number;
  xTertiary: number;
  yTertiary: number;
}

export const INITIAL_IMPULSE_TRIALS_42: ImpulseTrialPoint[] = [
  {
    id: 'init-imp-1',
    mode: 'force_integral',
    label: 't=1.0s (midpoint)',
    xPrimary: 1.0,
    yPrimary: 24.0,
    xSecondary: 1.0,
    ySecondary: 11.2,
    xTertiary: 1.0,
    yTertiary: 5.6,
  },
];

export function getChartTabLabels42(
  mode: Impulse42Mode,
): Array<{ id: Impulse42ChartKind; label: string }> {
  if (mode === 'force_integral') {
    return [
      { id: 'primary', label: 'F(t) Area' },
      { id: 'secondary', label: 'p(t) Slope' },
      { id: 'tertiary', label: 'v(t)' },
    ];
  }
  if (mode === 'vector_impulse') {
    return [
      { id: 'primary', label: 'p_y vs p_x' },
      { id: 'secondary', label: 'F_x, F_y(t)' },
      { id: 'tertiary', label: 'p_x, p_y(t)' },
    ];
  }
  if (mode === 'cushion_compare') {
    return [
      { id: 'primary', label: 'F(t) Spikes' },
      { id: 'secondary', label: 'p(t) A vs B' },
      { id: 'tertiary', label: 'F_avg vs Δt' },
    ];
  }
  return [
    { id: 'primary', label: 'p(t) & m(t)' },
    { id: 'secondary', label: 'F vs dm/dt' },
    { id: 'tertiary', label: 'J(t) = Δp' },
  ];
}

export function buildImpulseChartData42(
  params: Impulse42Params,
  evaluation: Impulse42Evaluation,
  kind: Impulse42ChartKind,
): ImpulseChartData {
  if (params.mode === 'force_integral') {
    const s = evaluation.integral;
    if (kind === 'primary') {
      const fMax = Math.max(12, Math.abs(s.peakForceN) * 1.2);
      const curveA: ChartDataPoint[] = [];
      for (let i = 0; i <= 78; i++) {
        const t = (i / 78) * TOTAL_SIM_WINDOW_S;
        curveA.push({
          x: t,
          y: evalForceProfile(s.profile, s.peakForceN, s.tStart, s.durationS, t),
        });
      }
      return {
        title: `Net External Force F_net(t) · Area J = ${s.jNowNs.toFixed(1)} N·s`,
        xLabel: 'Time t (s)',
        yLabel: 'Net Force F_net (N)',
        xMin: 0,
        xMax: TOTAL_SIM_WINDOW_S,
        yMin: s.profile === 'biphasic' || s.peakForceN < 0 ? -fMax : -fMax * 0.15,
        yMax: s.peakForceN < 0 && s.profile !== 'biphasic' ? fMax * 0.15 : fMax,
        curveA,
        curveALabel: 'F_net(t)',
        shadeAreaA: true,
        shadeUpToX: s.simTimeS,
        currentPoint: { x: s.simTimeS, y: s.fNowN },
        refLines: [
          { axis: 'y', value: 0, label: '0 N', color: '#64748b' },
          { axis: 'y', value: s.fAvgN, label: `F_avg=${s.fAvgN.toFixed(1)}`, color: '#f59e0b' },
        ],
        qualitativeTakeaway:
          'EK 4.2.A.4: Signed area between F_net(t) and the time axis equals impulse J = Δp. Areas below the axis subtract from momentum.',
      };
    }

    if (kind === 'secondary') {
      const pVals: number[] = [];
      const curveA: ChartDataPoint[] = [];
      for (let i = 0; i <= 65; i++) {
        const t = (i / 65) * TOTAL_SIM_WINDOW_S;
        const pVal =
          s.p0KgMs + evalImpulseIntegral(s.profile, s.peakForceN, s.tStart, s.durationS, t);
        pVals.push(pVal);
        curveA.push({ x: t, y: pVal });
      }
      const pMinRaw = Math.min(...pVals, 0);
      const pMaxRaw = Math.max(...pVals, 10);
      const pad = Math.max(6, (pMaxRaw - pMinRaw) * 0.18);
      const halfSpan = 0.28;
      return {
        title: `Momentum p(t) · Slope dp/dt = ${s.slopeDpDtN.toFixed(1)} N`,
        xLabel: 'Time t (s)',
        yLabel: 'Momentum p (kg·m/s)',
        xMin: 0,
        xMax: TOTAL_SIM_WINDOW_S,
        yMin: pMinRaw - pad,
        yMax: pMaxRaw + pad,
        curveA,
        curveALabel: 'p(t) = p₀ + J(t)',
        tangentSegment: {
          x1: s.simTimeS - halfSpan,
          y1: s.pNowKgMs - s.slopeDpDtN * halfSpan,
          x2: s.simTimeS + halfSpan,
          y2: s.pNowKgMs + s.slopeDpDtN * halfSpan,
          label: `slope = ${s.slopeDpDtN.toFixed(1)} N`,
        },
        currentPoint: { x: s.simTimeS, y: s.pNowKgMs },
        refLines: [
          { axis: 'y', value: s.p0KgMs, label: `p₀=${s.p0KgMs.toFixed(1)}`, color: '#38bdf8' },
        ],
        qualitativeTakeaway:
          'EK 4.2.A.5: The tangent slope of p(t) at any instant equals F_net(t). Zero force gives a flat horizontal line; peak force gives the steepest slope.',
      };
    }

    // tertiary: v(t)
    const vVals: number[] = [];
    const curveA: ChartDataPoint[] = [];
    for (let i = 0; i <= 65; i++) {
      const t = (i / 65) * TOTAL_SIM_WINDOW_S;
      const vVal =
        s.v0Ms + evalImpulseIntegral(s.profile, s.peakForceN, s.tStart, s.durationS, t) / s.massKg;
      vVals.push(vVal);
      curveA.push({ x: t, y: vVal });
    }
    const vMin = Math.min(...vVals, 0) - 2;
    const vMax = Math.max(...vVals, 4) + 2;
    return {
      title: 'Velocity v(t) = v₀ + J(t)/m (Constant Mass 4.2.B.2.ii)',
      xLabel: 'Time t (s)',
      yLabel: 'Velocity v (m/s)',
      xMin: 0,
      xMax: TOTAL_SIM_WINDOW_S,
      yMin: vMin,
      yMax: vMax,
      curveA,
      curveALabel: `v(t) (m=${s.massKg.toFixed(1)} kg)`,
      currentPoint: { x: s.simTimeS, y: s.vNowMs },
      refLines: [{ axis: 'y', value: 0, label: '0 m/s', color: '#64748b' }],
      qualitativeTakeaway:
        'EK 4.2.B.2.ii: For constant mass, Δv = J/m and dv/dt = F_net/m, so v(t) mirrors the shape of p(t) scaled by 1/m.',
    };
  }

  if (params.mode === 'vector_impulse') {
    const v = evaluation.vector;
    if (kind === 'primary') {
      const bound = Math.max(10, v.p0Mag * 1.35, v.pfMag * 1.35, v.jMag * 1.1);
      return {
        title: 'Momentum Space: p_0 + J = p_f',
        xLabel: 'p_x (kg·m/s)',
        yLabel: 'p_y (kg·m/s)',
        xMin: -bound,
        xMax: bound,
        yMin: -bound,
        yMax: bound,
        curveA: [
          { x: 0, y: 0 },
          { x: v.p0x, y: v.p0y },
          { x: v.pfx, y: v.pfy },
          { x: 0, y: 0 },
        ],
        curveALabel: 'Vector triangle (p₀ → p_f)',
        currentPoint: { x: v.pfx, y: v.pfy },
        secondaryPoint: { x: v.p0x, y: v.p0y },
        refLines: [
          { axis: 'x', value: 0, label: '', color: '#475569' },
          { axis: 'y', value: 0, label: '', color: '#475569' },
        ],
        qualitativeTakeaway:
          'EK 4.2.A.3 & 4.2.B.1: Vector J = p_f − p_0 closes the vector triangle from the tip of p_0 (amber) to the tip of p_f (emerald).',
      };
    }

    if (kind === 'secondary') {
      const bound = Math.max(30, Math.abs(v.fAvgX) * 1.8, Math.abs(v.fAvgY) * 1.8);
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const t = u * v.contactS;
        const shape = (Math.PI / 2) * Math.sin(Math.PI * u);
        curveA.push({ x: t, y: v.fAvgX * shape });
        curveB.push({ x: t, y: v.fAvgY * shape });
      }
      return {
        title: 'Contact Force Components F_x(t) & F_y(t)',
        xLabel: 'Contact Time t (s)',
        yLabel: 'Force Component (N)',
        xMin: 0,
        xMax: v.contactS,
        yMin: -bound,
        yMax: bound,
        curveA,
        curveB,
        curveALabel: 'F_x(t)',
        curveBLabel: 'F_y(t)',
        currentPoint: { x: v.contactS * 0.5, y: v.fAvgX * (Math.PI / 2) },
        secondaryPoint: { x: v.contactS * 0.5, y: v.fAvgY * (Math.PI / 2) },
        refLines: [{ axis: 'y', value: 0, label: '0 N', color: '#64748b' }],
        qualitativeTakeaway:
          'Integrating F_x(t) and F_y(t) independently yields J_x = Δp_x and J_y = Δp_y, keeping net impulse parallel to net force.',
      };
    }

    // tertiary: p_x(t), p_y(t)
    const bound = Math.max(8, v.p0Mag * 1.3, v.pfMag * 1.3);
    const curveA: ChartDataPoint[] = [];
    const curveB: ChartDataPoint[] = [];
    for (let i = 0; i <= 50; i++) {
      const u = i / 50;
      const frac = 0.5 * (1 - Math.cos(Math.PI * u));
      curveA.push({ x: u * v.contactS, y: v.p0x + v.jx * frac });
      curveB.push({ x: u * v.contactS, y: v.p0y + v.jy * frac });
    }
    return {
      title: 'Component Transition p_x(t) & p_y(t) During Contact',
      xLabel: 'Contact Time t (s)',
      yLabel: 'Momentum Component (kg·m/s)',
      xMin: 0,
      xMax: v.contactS,
      yMin: -bound,
      yMax: bound,
      curveA,
      curveB,
      curveALabel: 'p_x(t)',
      curveBLabel: 'p_y(t)',
      currentPoint: { x: v.contactS, y: v.pfx },
      secondaryPoint: { x: v.contactS, y: v.pfy },
      refLines: [{ axis: 'y', value: 0, label: '0', color: '#64748b' }],
      qualitativeTakeaway:
        'Each vector component obeys J_i = Δp_i independently during the contact interval Δt.',
    };
  }

  if (params.mode === 'cushion_compare') {
    const c = evaluation.cushion;
    if (kind === 'primary') {
      const fMaxMag = Math.max(
        40,
        Math.abs(c.laneA.fPeakN) * 1.15,
        Math.abs(c.laneB.fPeakN) * 1.15,
      );
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * COMPARE_TOTAL_WINDOW_S;
        const uA = (t - COMPARE_IMPACT_START_S) / c.laneA.durationS;
        const uB = (t - COMPARE_IMPACT_START_S) / c.laneB.durationS;
        curveA.push({
          x: t,
          y: uA >= 0 && uA <= 1 ? Math.abs(c.laneA.fPeakN) * Math.sin(Math.PI * uA) : 0,
        });
        curveB.push({
          x: t,
          y: uB >= 0 && uB <= 1 ? Math.abs(c.laneB.fPeakN) * Math.sin(Math.PI * uB) : 0,
        });
      }
      return {
        title: 'Impact Force Magnitude |F(t)|: Lane A vs. Lane B',
        xLabel: 'Time t (s)',
        yLabel: 'Impact Force |F| (N)',
        xMin: 0,
        xMax: COMPARE_TOTAL_WINDOW_S,
        yMin: 0,
        yMax: fMaxMag,
        curveA,
        curveB,
        curveALabel: `Lane A (Δt=${c.laneA.durationS.toFixed(2)}s)`,
        curveBLabel: `Lane B (Δt=${c.laneB.durationS.toFixed(2)}s)`,
        shadeAreaA: true,
        currentPoint: { x: params.compareTimeS, y: Math.abs(c.laneA.fNowN) },
        secondaryPoint: { x: params.compareTimeS, y: Math.abs(c.laneB.fNowN) },
        refLines: [
          {
            axis: 'y',
            value: Math.abs(c.laneA.fAvgN),
            label: `F_avg,A=${Math.abs(c.laneA.fAvgN).toFixed(0)}N`,
            color: '#34d399',
          },
          {
            axis: 'y',
            value: Math.abs(c.laneB.fAvgN),
            label: `F_avg,B=${Math.abs(c.laneB.fAvgN).toFixed(0)}N`,
            color: '#f59e0b',
          },
        ],
        qualitativeTakeaway:
          'Skill 2.C: For equal impulse (equal area under curve), extending Δt produces a wider, shorter force pulse—dramatically lowering peak force!',
      };
    }

    if (kind === 'secondary') {
      const pBound = Math.max(
        15,
        c.laneA.p0KgMs * 1.2,
        c.laneB.p0KgMs * 1.2,
      );
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      for (let i = 0; i <= 70; i++) {
        const t = (i / 70) * COMPARE_TOTAL_WINDOW_S;
        const sA = solveSingleCushionLane(
          c.laneA.massKg,
          c.laneA.v0Ms,
          c.laneA.restitution,
          c.laneA.durationS,
          t,
        );
        const sB = solveSingleCushionLane(
          c.laneB.massKg,
          c.laneB.v0Ms,
          c.laneB.restitution,
          c.laneB.durationS,
          t,
        );
        curveA.push({ x: t, y: sA.pNowKgMs });
        curveB.push({ x: t, y: sB.pNowKgMs });
      }
      return {
        title: 'Momentum Transition p(t): Lane A vs. Lane B',
        xLabel: 'Time t (s)',
        yLabel: 'Momentum p (kg·m/s)',
        xMin: 0,
        xMax: COMPARE_TOTAL_WINDOW_S,
        yMin: -pBound,
        yMax: pBound,
        curveA,
        curveB,
        curveALabel: 'Cart A p(t)',
        curveBLabel: 'Cart B p(t)',
        currentPoint: { x: params.compareTimeS, y: c.laneA.pNowKgMs },
        secondaryPoint: { x: params.compareTimeS, y: c.laneB.pNowKgMs },
        refLines: [{ axis: 'y', value: 0, label: '0', color: '#64748b' }],
        qualitativeTakeaway:
          'A gentler slope dp/dt on Lane B spreads the same momentum change Δp over a longer contact interval Δt.',
      };
    }

    // tertiary: F_avg vs duration Δt
    const curveA: ChartDataPoint[] = [];
    const curveB: ChartDataPoint[] = [];
    for (let i = 0; i <= 40; i++) {
      const dt = 0.04 + (i / 40) * 0.76;
      curveA.push({ x: dt, y: Math.abs(c.laneA.jTotalNs) / dt });
      curveB.push({ x: dt, y: Math.abs(c.laneB.jTotalNs) / dt });
    }
    const yMax = Math.max(
      120,
      Math.abs(c.laneA.fAvgN) * 1.25,
      Math.abs(c.laneB.fAvgN) * 1.25,
    );
    return {
      title: 'Inverse Scaling: Average Force |F_avg| = |J| / Δt',
      xLabel: 'Collision Duration Δt (s)',
      yLabel: 'Average Force |F_avg| (N)',
      xMin: 0.04,
      xMax: 0.8,
      yMin: 0,
      yMax: Math.min(yMax, 900),
      curveA,
      curveB,
      curveALabel: `|J_A|=${Math.abs(c.laneA.jTotalNs).toFixed(1)} N·s`,
      curveBLabel: `|J_B|=${Math.abs(c.laneB.jTotalNs).toFixed(1)} N·s`,
      currentPoint: { x: c.laneA.durationS, y: Math.abs(c.laneA.fAvgN) },
      secondaryPoint: { x: c.laneB.durationS, y: Math.abs(c.laneB.fAvgN) },
      refLines: [],
      qualitativeTakeaway:
        'Holding Δp fixed gives an inverse 1/Δt hyperbola: doubling impact duration halves average impact force.',
    };
  }

  // variable_mass
  const vm = evaluation.varMass;
  if (kind === 'primary') {
    const pFinal = (vm.baseMassKg + vm.dmDtKgS * vm.durationS) * vm.constVelMs;
    const curveA: ChartDataPoint[] = [
      { x: 0, y: vm.p0KgMs },
      { x: vm.durationS, y: pFinal },
    ];
    return {
      title: `Linear Momentum Growth p(t) · Slope dp/dt = ${vm.fNetN.toFixed(1)} N`,
      xLabel: 'Time t (s)',
      yLabel: 'System Momentum p (kg·m/s)',
      xMin: 0,
      xMax: vm.durationS,
      yMin: 0,
      yMax: Math.max(25, pFinal * 1.15),
      curveA,
      curveALabel: 'p(t) = (m₀ + (dm/dt)t)v',
      tangentSegment: {
        x1: Math.max(0, vm.tNowS - 0.5),
        y1: vm.pNowKgMs - vm.fNetN * Math.min(0.5, vm.tNowS),
        x2: Math.min(vm.durationS, vm.tNowS + 0.5),
        y2: vm.pNowKgMs + vm.fNetN * Math.min(0.5, vm.durationS - vm.tNowS),
        label: `dp/dt = ${vm.fNetN.toFixed(1)} N`,
      },
      currentPoint: { x: vm.tNowS, y: vm.pNowKgMs },
      refLines: [
        { axis: 'y', value: vm.p0KgMs, label: `p₀=${vm.p0KgMs.toFixed(1)}`, color: '#38bdf8' },
      ],
      qualitativeTakeaway:
        'EK 4.2.B.2.iii: Even though velocity is constant (dv/dt = 0), p(t) rises linearly with slope dp/dt = (dm/dt)v = F_net.',
    };
  }

  if (kind === 'secondary') {
    const curveA: ChartDataPoint[] = [
      { x: 0, y: 0 },
      { x: 10, y: 10 * vm.constVelMs },
    ];
    return {
      title: 'Required Drive Force F_net = (dm/dt)v vs Intake Rate',
      xLabel: 'Mass Intake Rate dm/dt (kg/s)',
      yLabel: 'Net Force F_net (N)',
      xMin: 0,
      xMax: 10,
      yMin: 0,
      yMax: Math.max(40, 10 * vm.constVelMs * 1.1),
      curveA,
      curveALabel: `Slope = v = ${vm.constVelMs.toFixed(1)} m/s`,
      currentPoint: { x: vm.dmDtKgS, y: vm.fNetN },
      refLines: [],
      qualitativeTakeaway:
        'F_net is directly proportional to dm/dt when cruising velocity v is constant.',
    };
  }

  // tertiary: J(t) = delta p(t)
  const jFinal = vm.fNetN * vm.durationS;
  return {
    title: 'Delivered Impulse J(t) = Δp(t) = F_net · t',
    xLabel: 'Time t (s)',
    yLabel: 'Impulse J = Δp (N·s)',
    xMin: 0,
    xMax: vm.durationS,
    yMin: 0,
    yMax: Math.max(25, jFinal * 1.15),
    curveA: [
      { x: 0, y: 0 },
      { x: vm.durationS, y: jFinal },
    ],
    curveALabel: 'J(t) = Δp(t)',
    currentPoint: { x: vm.tNowS, y: vm.jNowNs },
    refLines: [],
    qualitativeTakeaway:
      'Every N·s of horizontal impulse delivered by the drive motor goes directly into raising the momentum of newly added mass from 0 to v.',
  };
}

/* ========================================================================== */
/* SYMBOLIC DERIVATION STEPS (SUGGESTED SKILL 2.A)                            */
/* ========================================================================== */

export interface DerivationStep42 {
  step: number;
  title: string;
  equation: string;
  note: string;
}

export function buildDerivationSteps42(
  params: Impulse42Params,
  evaluation: Impulse42Evaluation,
): DerivationStep42[] {
  if (params.mode === 'force_integral') {
    const s = evaluation.integral;
    return [
      {
        step: 1,
        title: 'Rate of Momentum Change (4.2.A.1 & 4.2.A.5)',
        equation: `F_net(t) = dp/dt  ⇒  at t=${s.simTimeS.toFixed(2)}s, slope = ${s.slopeDpDtN.toFixed(1)} N`,
        note: 'The instantaneous net external force equals the tangent slope of p(t).',
      },
      {
        step: 2,
        title: 'Integral Definition of Impulse (4.2.A.2 & 4.2.A.4)',
        equation: `J(t) = ∫_{t₁}^{t} F_net(τ) dτ = ${s.jNowNs.toFixed(2)} N·s`,
        note: `Full pulse [${s.tStart.toFixed(2)}, ${s.tEnd.toFixed(2)}]s encloses total signed area J_tot = ${s.jTotalNs.toFixed(2)} N·s.`,
      },
      {
        step: 3,
        title: 'Impulse–Momentum Theorem (4.2.B.1 & 4.2.B.2.i)',
        equation: `p(t) = p₀ + J(t) = ${s.p0KgMs.toFixed(1)} + (${s.jNowNs.toFixed(1)}) = ${s.pNowKgMs.toFixed(1)} kg·m/s`,
        note: 'Impulse delivered to the cart equals its exact change in momentum Δp = p − p₀.',
      },
      {
        step: 4,
        title: "Recover Newton's 2nd Law for Constant Mass (4.2.B.2.ii)",
        equation: `F_net = d(mv)/dt = m(dv/dt) = ma  ⇒  a = ${s.accelMs2.toFixed(2)} m/s²`,
        note: 'Because dm/dt = 0 here, changing momentum reduces directly to m·a.',
      },
    ];
  }

  if (params.mode === 'vector_impulse') {
    const v = evaluation.vector;
    return [
      {
        step: 1,
        title: 'Initial & Final Momentum Vectors',
        equation: `p₀ = (${v.p0x.toFixed(1)}, ${v.p0y.toFixed(1)}) kg·m/s  |  p_f = (${v.pfx.toFixed(1)}, ${v.pfy.toFixed(1)}) kg·m/s`,
        note: 'Resolve each velocity vector into orthogonal x and y components.',
      },
      {
        step: 2,
        title: 'Vector Subtraction Δp = p_f − p_0 (4.2.B.1)',
        equation: `J = Δp = (${v.jx.toFixed(1)}, ${v.jy.toFixed(1)}) N·s  ⇒  |J| = ${v.jMag.toFixed(2)} N·s`,
        note: 'Even when |v_f| = |v_0| (pure direction change), Δp ≠ 0!',
      },
      {
        step: 3,
        title: 'Direction Alignment J ∥ F_net (4.2.A.3)',
        equation: `θ_J = atan2(J_y, J_x) = ${v.jAngleDeg.toFixed(1)}° = θ_F`,
        note: 'Impulse is a vector whose direction is always identical to the net external force.',
      },
      {
        step: 4,
        title: 'Average Net Force During Contact',
        equation: `F_avg = J / Δt = ${v.jMag.toFixed(1)} / ${v.contactS.toFixed(2)} = ${v.fAvgMag.toFixed(1)} N`,
        note: 'Dividing by scalar Δt > 0 scales magnitude without altering direction.',
      },
    ];
  }

  if (params.mode === 'cushion_compare') {
    const c = evaluation.cushion;
    return [
      {
        step: 1,
        title: 'Compute Change in Momentum Δp = m(v_f − v_0)',
        equation: `J_A = ${c.laneA.jTotalNs.toFixed(1)} N·s  |  J_B = ${c.laneB.jTotalNs.toFixed(1)} N·s`,
        note: 'With v_f = −e v_0, rebounding (e > 0) produces Δp = −m v_0 (1 + e).',
      },
      {
        step: 2,
        title: 'Relate Average Force to Contact Duration Δt',
        equation: `F_avg = Δp / Δt  ⇒  |F_avg,A|=${Math.abs(c.laneA.fAvgN).toFixed(1)} N, |F_avg,B|=${Math.abs(c.laneB.fAvgN).toFixed(1)} N`,
        note: 'For identical Δp, average impact force is strictly inversely proportional to Δt.',
      },
      {
        step: 3,
        title: 'Integrate Half-Sine Pulse for Peak Force',
        equation: `∫₀^{Δt} F_peak sin(πt/Δt) dt = (2/π) F_peak Δt = |J|`,
        note: `Peak force is (π/2) × |F_avg|: |F_peak,A| = ${Math.abs(c.laneA.fPeakN).toFixed(1)} N vs |F_peak,B| = ${Math.abs(c.laneB.fPeakN).toFixed(1)} N.`,
      },
      {
        step: 4,
        title: 'Compare Peak Force Ratio (Skill 2.C)',
        equation: `|F_peak,B| / |F_peak,A| = ${c.fPeakRatioBtoA.toFixed(2)}×`,
        note: 'Airbags and crumple zones work by increasing Δt without changing total impulse J.',
      },
    ];
  }

  const vm = evaluation.varMass;
  return [
    {
      step: 1,
      title: 'Apply Product Rule to p(t) = m(t) v(t)',
      equation: `F_net = dp/dt = m(dv/dt) + (dm/dt)v`,
      note: 'Both mass m(t) and velocity v(t) can vary with time in general open systems.',
    },
    {
      step: 2,
      title: 'Impose Constant Velocity Condition dv/dt = 0 (4.2.B.2.iii)',
      equation: `F_net = (dm/dt) v = (${vm.dmDtKgS.toFixed(1)} kg/s)(${vm.constVelMs.toFixed(1)} m/s) = ${vm.fNetN.toFixed(1)} N`,
      note: 'Even at zero acceleration, a nonzero net external force is required to accelerate incoming sand from rest up to speed v.',
    },
    {
      step: 3,
      title: 'Integrate Force Over Time for Impulse J',
      equation: `J(t) = ∫₀^t F_net dτ = (dm/dt) v t = ${vm.jNowNs.toFixed(1)} N·s`,
      note: 'Constant dm/dt and constant v yield a steady force and linearly growing impulse.',
    },
    {
      step: 4,
      title: 'Verify Impulse–Momentum Equality J = Δp',
      equation: `Δp(t) = (m(t) − m₀) v = ${vm.mAddedKg.toFixed(1)} × ${vm.constVelMs.toFixed(1)} = ${vm.deltaPKgMs.toFixed(1)} kg·m/s`,
      note: 'J(t) matches Δp(t) identically while a = 0!',
    },
  ];
}

/* ========================================================================== */
/* COMPARISON TABLE BUILDER (SUGGESTED SKILL 2.C)                             */
/* ========================================================================== */

export interface ComparisonRow42 {
  quantity: string;
  colALabel: string;
  colAValue: string;
  colBLabel: string;
  colBValue: string;
  relation: string;
}

export function buildComparisonRows42(
  params: Impulse42Params,
  evaluation: Impulse42Evaluation,
): ComparisonRow42[] {
  if (params.mode === 'force_integral') {
    const s = evaluation.integral;
    return [
      {
        quantity: 'Momentum State',
        colALabel: 'Initial p₀',
        colAValue: `${s.p0KgMs.toFixed(1)} kg·m/s`,
        colBLabel: 'Current p(t)',
        colBValue: `${s.pNowKgMs.toFixed(1)} kg·m/s`,
        relation: `Δp = ${(s.pNowKgMs - s.p0KgMs).toFixed(1)}`,
      },
      {
        quantity: 'Impulse vs. Δp',
        colALabel: '∫F dt',
        colAValue: `${s.jNowNs.toFixed(2)} N·s`,
        colBLabel: 'p(t) − p₀',
        colBValue: `${(s.pNowKgMs - s.p0KgMs).toFixed(2)}`,
        relation: 'Exact Match (4.2.B.2.i)',
      },
      {
        quantity: 'Force vs. p(t) Slope',
        colALabel: 'F_net(t)',
        colAValue: `${s.fNowN.toFixed(1)} N`,
        colBLabel: 'dp/dt',
        colBValue: `${s.slopeDpDtN.toFixed(1)} N`,
        relation: 'Exact Match (4.2.A.5)',
      },
      {
        quantity: 'Pulse Average vs. Peak',
        colALabel: 'F_peak',
        colAValue: `${s.peakForceN.toFixed(1)} N`,
        colBLabel: 'F_avg',
        colBValue: `${s.fAvgN.toFixed(1)} N`,
        relation: `J_tot = ${s.jTotalNs.toFixed(1)} N·s`,
      },
    ];
  }

  if (params.mode === 'vector_impulse') {
    const v = evaluation.vector;
    return [
      {
        quantity: 'x-Momentum & Impulse',
        colALabel: 'p_0x → p_fx',
        colAValue: `${v.p0x.toFixed(1)} → ${v.pfx.toFixed(1)}`,
        colBLabel: 'J_x',
        colBValue: `${v.jx.toFixed(1)} N·s`,
        relation: 'J_x = p_fx − p_0x',
      },
      {
        quantity: 'y-Momentum & Impulse',
        colALabel: 'p_0y → p_fy',
        colAValue: `${v.p0y.toFixed(1)} → ${v.pfy.toFixed(1)}`,
        colBLabel: 'J_y',
        colBValue: `${v.jy.toFixed(1)} N·s`,
        relation: 'J_y = p_fy − p_0y',
      },
      {
        quantity: 'Direction Alignment',
        colALabel: 'θ_J',
        colAValue: `${v.jAngleDeg.toFixed(1)}°`,
        colBLabel: 'θ_F_avg',
        colBValue: `${v.fAvgAngleDeg.toFixed(1)}°`,
        relation: 'J ∥ F_net (4.2.A.3)',
      },
      {
        quantity: 'Vector |J| vs Scalar ΔK',
        colALabel: '|J|',
        colAValue: `${v.jMag.toFixed(1)} N·s`,
        colBLabel: 'ΔK',
        colBValue: `${v.deltaKJ.toFixed(1)} J`,
        relation: v.deltaKJ === 0 && v.jMag > 0 ? '|J|>0 even if ΔK=0!' : 'Vector vs Scalar',
      },
    ];
  }

  if (params.mode === 'cushion_compare') {
    const c = evaluation.cushion;
    return [
      {
        quantity: 'Collision Duration Δt',
        colALabel: 'Lane A',
        colAValue: `${c.laneA.durationS.toFixed(2)} s`,
        colBLabel: 'Lane B',
        colBValue: `${c.laneB.durationS.toFixed(2)} s`,
        relation: `B/A = ${c.durationRatioBtoA.toFixed(2)}×`,
      },
      {
        quantity: 'Total Impulse |J|',
        colALabel: 'Lane A',
        colAValue: `${Math.abs(c.laneA.jTotalNs).toFixed(1)} N·s`,
        colBLabel: 'Lane B',
        colBValue: `${Math.abs(c.laneB.jTotalNs).toFixed(1)} N·s`,
        relation: `B/A = ${c.jRatioBtoA.toFixed(2)}×`,
      },
      {
        quantity: 'Average Force |F_avg|',
        colALabel: 'Lane A',
        colAValue: `${Math.abs(c.laneA.fAvgN).toFixed(1)} N`,
        colBLabel: 'Lane B',
        colBValue: `${Math.abs(c.laneB.fAvgN).toFixed(1)} N`,
        relation: `B/A = ${c.fAvgRatioBtoA.toFixed(2)}×`,
      },
      {
        quantity: 'Peak Force |F_peak|',
        colALabel: 'Lane A',
        colAValue: `${Math.abs(c.laneA.fPeakN).toFixed(1)} N`,
        colBLabel: 'Lane B',
        colBValue: `${Math.abs(c.laneB.fPeakN).toFixed(1)} N`,
        relation: `B/A = ${c.fPeakRatioBtoA.toFixed(2)}×`,
      },
    ];
  }

  const vm = evaluation.varMass;
  return [
    {
      quantity: 'System Mass m(t)',
      colALabel: 'm₀',
      colAValue: `${vm.baseMassKg.toFixed(1)} kg`,
      colBLabel: 'm(t)',
      colBValue: `${vm.mNowKg.toFixed(1)} kg`,
      relation: `+${vm.mAddedKg.toFixed(1)} kg`,
    },
    {
      quantity: 'Momentum p(t)',
      colALabel: 'p₀',
      colAValue: `${vm.p0KgMs.toFixed(1)} kg·m/s`,
      colBLabel: 'p(t)',
      colBValue: `${vm.pNowKgMs.toFixed(1)} kg·m/s`,
      relation: `Δp = +${vm.deltaPKgMs.toFixed(1)}`,
    },
    {
      quantity: 'Impulse vs. Δp',
      colALabel: 'J(t)',
      colAValue: `${vm.jNowNs.toFixed(1)} N·s`,
      colBLabel: 'Δp(t)',
      colBValue: `${vm.deltaPKgMs.toFixed(1)} kg·m/s`,
      relation: 'J = Δp = (dm/dt)vt',
    },
    {
      quantity: 'Force vs. Acceleration',
      colALabel: 'F_net',
      colAValue: `${vm.fNetN.toFixed(1)} N`,
      colBLabel: 'a = dv/dt',
      colBValue: `${vm.accelMs2.toFixed(1)} m/s²`,
      relation: 'F_net > 0 yet a = 0!',
    },
  ];
}

/* ========================================================================== */
/* INTERACTIVE CHALLENGE BANKS (SKILLS 1.C, 2.A, 2.C, 3.C)                    */
/* ========================================================================== */

export interface SketchChallenge42 {
  id: string;
  ek: string;
  prompt: string;
  options: Array<{
    label: string;
    shape: 'step_ramp' | 'triangle_s_curve' | 'biphasic_bump' | 'const_slope' | 'flat_zero';
  }>;
  correctIndex: number;
  explanation: string;
}

export const SKETCH_CHALLENGES_42: SketchChallenge42[] = [
  {
    id: 'sk42-1',
    ek: '4.2.A.5 / 1.C',
    prompt: 'A constant net force F_0 > 0 acts on a cart from t₁ to t₂ and is zero otherwise. Which graph shows p(t)?',
    options: [
      { label: 'Flat then linear ramp then flat', shape: 'step_ramp' },
      { label: 'Smooth S-curve', shape: 'triangle_s_curve' },
      { label: 'Up-then-down bump', shape: 'biphasic_bump' },
      { label: 'Always constant horizontal', shape: 'flat_zero' },
    ],
    correctIndex: 0,
    explanation: 'Since dp/dt = F_net, p(t) is flat (slope 0) outside [t₁, t₂] and rises linearly (constant slope F_0) during [t₁, t₂].',
  },
  {
    id: 'sk42-2',
    ek: '4.2.A.4 / 1.C',
    prompt: 'A symmetric triangular force pulse acts from t₁ to t₂. How does p(t) evolve across [t₁, t₂]?',
    options: [
      { label: 'Constant slope ramp', shape: 'const_slope' },
      { label: 'Smooth S-curve (steepest at midpoint)', shape: 'triangle_s_curve' },
      { label: 'Returns back to p₀ at t₂', shape: 'biphasic_bump' },
      { label: 'Remains flat throughout', shape: 'flat_zero' },
    ],
    correctIndex: 1,
    explanation: 'Force starts at 0, peaks at midpoint (maximum slope dp/dt), and returns to 0—producing an S-shaped p(t) curve.',
  },
  {
    id: 'sk42-3',
    ek: '4.2.A.4 / 1.C',
    prompt: 'A biphasic force F_peak sin(2πu) pushes forward on [0, Δt/2] and equally backward on [Δt/2, Δt]. Sketch p(t).',
    options: [
      { label: 'Linear ramp upward', shape: 'const_slope' },
      { label: 'Rises then returns to p₀', shape: 'biphasic_bump' },
      { label: 'Rises forever', shape: 'step_ramp' },
      { label: 'Stays completely flat', shape: 'flat_zero' },
    ],
    correctIndex: 1,
    explanation: 'Positive area raises p to a peak at Δt/2, then equal negative area brings p back to p₀ at t = Δt (J_net = 0).',
  },
  {
    id: 'sk42-4',
    ek: '4.2.B.2.iii / 1.C',
    prompt: 'Sand falls vertically into a hopper cart towed at constant velocity v with steady dm/dt. Which graph shows p(t)?',
    options: [
      { label: 'Horizontal line (since a = 0)', shape: 'flat_zero' },
      { label: 'Linear increasing line (slope = v·dm/dt)', shape: 'const_slope' },
      { label: 'Up-then-down bump', shape: 'biphasic_bump' },
      { label: 'Flat then sudden jump', shape: 'step_ramp' },
    ],
    correctIndex: 1,
    explanation: 'Although v is constant, m(t) = m₀ + (dm/dt)t increases linearly, so p(t) = m(t)v rises linearly with slope F_net = (dm/dt)v.',
  },
];

export interface DerivationChallenge42 {
  id: string;
  ek: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const DERIVATION_CHALLENGES_42: DerivationChallenge42[] = [
  {
    id: 'dc42-1',
    ek: '4.2.A.2 / 2.A',
    prompt: 'A force pulse F(t) = F_0 sin(π t / Δt) acts for 0 ≤ t ≤ Δt. Derive the total impulse J.',
    options: ['F_0 Δt', '(2/π) F_0 Δt', '(π/2) F_0 Δt', '0'],
    correctIndex: 1,
    explanation: '∫₀^{Δt} F_0 sin(πt/Δt) dt = F_0 (Δt/π) [-cos(πt/Δt)]₀^{Δt} = (2/π) F_0 Δt.',
  },
  {
    id: 'dc42-2',
    ek: '4.2.A.2 / 2.A',
    prompt: 'A linear ramp force F(t) = c t² acts from t = 0 to t = T on a block initially at rest. Find its speed v(T).',
    options: ['cT² / m', 'cT³ / (3m)', 'cT³ / (2m)', '2cT / m'],
    correctIndex: 1,
    explanation: 'J = ∫₀^T c t² dt = cT³/3 = m v(T) − 0, so v(T) = cT³/(3m).',
  },
  {
    id: 'dc42-3',
    ek: '4.2.B.1 / 2.A',
    prompt: 'A ball of mass m moving at +v₀ along +x bounces off a wall along +y at speed v₀. Find impulse magnitude |J|.',
    options: ['0', 'm v₀', '√2 m v₀', '2 m v₀'],
    correctIndex: 2,
    explanation: 'J = p_f − p_0 = (0, m v₀) − (m v₀, 0) = (-m v₀, m v₀), so |J| = √2 m v₀.',
  },
  {
    id: 'dc42-4',
    ek: '4.2.B.2.iii / 2.A',
    prompt: 'A freight car moving at constant velocity v collects rain falling vertically at rate β = dm/dt. Find required horizontal force F_net.',
    options: ['0', 'β v', '½ β v²', 'm v / β'],
    correctIndex: 1,
    explanation: 'By 4.2.B.2.iii, F_net = dp/dt = d(mv)/dt = (dm/dt)v = βv since dv/dt = 0.',
  },
  {
    id: 'dc42-5',
    ek: '4.2.A.5 / 2.A',
    prompt: 'An object’s momentum is p(t) = A t² − B t (in kg·m/s). Express the net external force F_net(t).',
    options: ['2 A t − B', 'A t³/3 − B t²/2', '2 A', 'A t − B'],
    correctIndex: 0,
    explanation: 'By 4.2.A.1 & 4.2.A.5, F_net(t) = dp/dt = d/dt(At² − Bt) = 2At − B.',
  },
];

export interface ComparisonChallenge42 {
  id: string;
  ek: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const COMPARISON_CHALLENGES_42: ComparisonChallenge42[] = [
  {
    id: 'cc42-1',
    ek: '4.2.B.1 / 2.C',
    prompt: 'Identical clay Ball A sticks to a wall (v_f = 0), while Rubber Ball B bounces back at -v₀. Compare |J_B| / |J_A|.',
    options: ['0.5', '1', '2', '4'],
    correctIndex: 2,
    explanation: '|Δp_A| = |0 − mv₀| = mv₀, whereas |Δp_B| = |-mv₀ − mv₀| = 2mv₀, so |J_B| / |J_A| = 2.',
  },
  {
    id: 'cc42-2',
    ek: '4.2.A.4 / 2.C',
    prompt: 'Two identical cars stop from speed v₀: Car B hits an attenuator taking 5× longer contact time (Δt_B = 5 Δt_A). Compare F_avg,B / F_avg,A.',
    options: ['1/25', '1/5', '1', '5'],
    correctIndex: 1,
    explanation: 'Both experience identical Δp = -mv₀, so F_avg = Δp/Δt scales as 1/Δt ⇒ F_avg,B / F_avg,A = 1/5.',
  },
  {
    id: 'cc42-3',
    ek: '4.2.A.4 / 2.C',
    prompt: 'Force Pulse X is constant F₀ over duration T; Pulse Y is triangular with peak 2F₀ over duration T. Compare J_Y / J_X.',
    options: ['1/2', '1', '2', '4'],
    correctIndex: 1,
    explanation: 'J_X = F₀ T; J_Y = ½ (2F₀) T = F₀ T. Both enclose the exact same area!',
  },
  {
    id: 'cc42-4',
    ek: '4.2.B.2.i / 2.C',
    prompt: 'Cart 1 (1 kg) and Cart 2 (4 kg) start from rest and receive identical impulse J for 2 s. Compare their final speeds v₁ / v₂.',
    options: ['1/4', '1/2', '2', '4'],
    correctIndex: 3,
    explanation: 'Equal J means equal final momentum p = mv, so v₁ / v₂ = m₂ / m₁ = 4 / 1 = 4.',
  },
  {
    id: 'cc42-5',
    ek: '4.2.B.2.iii / 2.C',
    prompt: 'Conveyor B runs at 2× the speed of Conveyor A while collecting sand at ½ the rate (dm/dt)_B = ½(dm/dt)_A. Compare F_net,B / F_net,A.',
    options: ['1/2', '1', '2', '4'],
    correctIndex: 1,
    explanation: 'F_net = (dm/dt) v ⇒ F_net,B / F_net,A = (1/2)(2) = 1.',
  },
];

export interface JustificationCard42 {
  id: string;
  ek: string;
  claim: string;
  isTrue: boolean;
  justification: string;
  testPreset: Partial<Impulse42Params>;
}

export const JUSTIFICATION_CARDS_42: JustificationCard42[] = [
  {
    id: 'jc42-1',
    ek: '4.2.A.3 / 4.2.B.1',
    claim: 'If a puck bounces off a barrier with the same speed (|v_f| = |v_0|) at a 90° turn, the net impulse delivered is zero.',
    isTrue: false,
    justification:
      'Refuted: Impulse J = Δp is a vector difference (4.2.A.3 & 4.2.B.1). Turning 90° changes momentum direction, giving |J| = √2 mv₀ > 0 even though ΔK = 0.',
    testPreset: {
      mode: 'vector_impulse',
      vecMassKg: 2.0,
      vecV0Ms: 6.0,
      vecAngle0Deg: 0,
      vecVfMs: 6.0,
      vecAngleFDeg: 90,
      vecContactS: 0.1,
    },
  },
  {
    id: 'jc42-2',
    ek: '4.2.A.4',
    claim: 'An airbag reduces injury by decreasing the total impulse Δp needed to stop a passenger.',
    isTrue: false,
    justification:
      'Refuted: The passenger’s Δp = 0 − mv₀ is fixed by mass and initial velocity. Cushioning increases impact duration Δt, lowering peak and average force F = Δp/Δt.',
    testPreset: {
      mode: 'cushion_compare',
      massAKg: 2.0,
      v0AMs: 6.0,
      restitutionA: 0.0,
      durationAS: 0.08,
      massBKg: 2.0,
      v0BMs: 6.0,
      restitutionB: 0.0,
      durationBS: 0.4,
      compareTimeS: 0.95,
    },
  },
  {
    id: 'jc42-3',
    ek: '4.2.B.2.iii',
    claim: 'An open railcar moving at constant velocity (a = 0) while collecting falling sand still requires a nonzero horizontal net external force.',
    isTrue: true,
    justification:
      'Supported: By 4.2.B.2.iii, F_net = dp/dt = (dm/dt)v > 0 because newly added sand must be accelerated up to the railcar’s horizontal speed v.',
    testPreset: {
      mode: 'variable_mass',
      baseMassKg: 2.0,
      dmDtKgS: 4.0,
      constVelMs: 5.0,
      varDurationS: 4.0,
      varTimeS: 2.0,
    },
  },
  {
    id: 'jc42-4',
    ek: '4.2.A.4',
    claim: 'If a net force pushes forward and then pushes equally backward for the same duration, the object’s final momentum equals its initial momentum.',
    isTrue: true,
    justification:
      'Supported: By 4.2.A.4, impulse is the signed area under F(t). Equal positive and negative areas cancel (J_net = 0), so p_f = p₀.',
    testPreset: {
      mode: 'force_integral',
      pulseProfile: 'biphasic',
      massKg: 2.0,
      v0Ms: 3.0,
      peakForceN: 24.0,
      pulseStartS: 0.4,
      pulseDurationS: 1.2,
      simTimeS: 1.6,
    },
  },
  {
    id: 'jc42-5',
    ek: '4.2.B.1',
    claim: 'A ball that bounces elastically back off a wall receives twice as much impulse as an identical ball that sticks to the wall.',
    isTrue: true,
    justification:
      'Supported: Sticking gives Δp = 0 − mv₀ = -mv₀, whereas elastic rebound gives Δp = -mv₀ − mv₀ = -2mv₀ (2× larger impulse magnitude).',
    testPreset: {
      mode: 'cushion_compare',
      massAKg: 2.0,
      v0AMs: 6.0,
      restitutionA: 1.0,
      durationAS: 0.18,
      massBKg: 2.0,
      v0BMs: 6.0,
      restitutionB: 0.0,
      durationBS: 0.18,
      compareTimeS: 0.95,
    },
  },
  {
    id: 'jc42-6',
    ek: '4.2.A.5',
    claim: 'At the exact instant a triangular force pulse reaches its peak, the slope of the momentum-time graph p(t) is zero.',
    isTrue: false,
    justification:
      'Refuted: By 4.2.A.5, the slope of p(t) equals F_net(t). At peak force, the slope dp/dt is at its MAXIMUM—zero slope only occurs when F_net = 0.',
    testPreset: {
      mode: 'force_integral',
      pulseProfile: 'triangular',
      massKg: 2.0,
      v0Ms: 2.0,
      peakForceN: 30.0,
      pulseStartS: 0.4,
      pulseDurationS: 1.2,
      simTimeS: 1.0,
    },
  },
];
