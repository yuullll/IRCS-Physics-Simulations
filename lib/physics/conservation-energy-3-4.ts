// Pure physics engine for AP Physics C: Mechanics — Topic 3.4: Conservation of Energy
// Covers Learning Objectives 3.4.A, 3.4.B, 3.4.C (EK 3.4.A.1–3.4.C.3, Boundary Statement)
// and Suggested Skills 1.B, 2.A, 2.C, 3.A, 3.B.

export type Conservation34Mode =
  | 'coaster_track'
  | 'spring_launcher'
  | 'system_boundary'
  | 'pendulum_peg';

export type SystemBoundaryChoice34 =
  | 'block_only'
  | 'block_earth'
  | 'block_earth_ramp';

export interface Conservation34Params {
  mode: Conservation34Mode;

  // Mode 1: Roller Coaster Track + Friction/Thermal Dissipation (3.4.B.1-2, 3.4.C.1-2)
  coasterMassKg: number; // 1.0..6.0 kg
  coasterStartHeightM: number; // 2.0..5.0 m
  coasterInitSpeedMs: number; // 0.0..5.0 m/s
  coasterMuK: number; // 0.00..0.22
  coasterProgress: number; // 0..1 along x in [0, 10] m
  coasterCompareBProgress: number; // 0..1 second probe location for 2.C comparison

  // Mode 2: Spring-Block-Ramp Reversible Transformation (3.4.A.2, 3.4.B.1-2)
  launcherMassKg: number; // 0.5..4.0 kg
  launcherK: number; // 40..280 N/m
  launcherCompressM: number; // 0.25..1.10 m
  launcherRampDeg: number; // 15..50 deg
  launcherMuK: number; // 0.00..0.25
  launcherProgress: number; // 0..1 across spring expansion -> flat -> ramp climb

  // Mode 3: Interactive System Boundary Selector (3.4.A.1-2, 3.4.B.3-4, 3.4.C.1-3)
  boundaryChoice: SystemBoundaryChoice34;
  boundaryMassKg: number; // 1.0..6.0 kg
  boundaryRampHeightM: number; // 1.5..4.5 m
  boundaryRampDeg: number; // 20..45 deg
  boundaryMuK: number; // 0.00..0.30
  boundaryExtForceN: number; // -15..+25 N external push/pull parallel to ramp
  boundaryProgress: number; // 0..1 slide down ramp

  // Mode 4: Pendulum, Peg & Thermal/Sound Dissipation (3.4.B.1-2, 3.4.C.2, Boundary Statement)
  pendMassKg: number; // 0.5..4.0 kg
  pendLengthM: number; // 1.6..3.2 m
  pendInitAngleDeg: number; // 20..72 deg
  pendPegDepthRatio: number; // 0.00..0.60 fraction of L below pivot
  pendDamping: number; // 0.00..0.18 thermal + acoustic dissipation per swing
  pendPhaseRad: number; // continuous phase for live swing animation

  // Shared visual overlays
  showEnergyPillars: boolean;
  showVelocityVector: boolean;
  showThermalGlow: boolean;
  showReferenceHeight: boolean;
}

export interface CoasterStatePoint {
  xM: number;
  yM: number;
  slopeDyDx: number;
  kineticJ: number;
  potentialJ: number;
  mechJ: number;
  thermalJ: number;
  totalJ: number;
  speedMs: number;
  stalled: boolean;
}

export interface CoasterMetrics34 {
  current: CoasterStatePoint;
  pointA: CoasterStatePoint;
  pointB: CoasterStatePoint;
  initialTotalJ: number;
  maxReachableProgress: number;
  conservesMechanical: boolean;
}

export interface SpringLauncherMetrics34 {
  phaseLabel: 'Compressing / Launching' | 'Flat Runout' | 'Climbing Ramp';
  xWorldM: number;
  yWorldM: number;
  springCompressionM: number;
  usJ: number;
  kineticJ: number;
  ugJ: number;
  thermalJ: number;
  mechJ: number;
  totalJ: number;
  initialUsJ: number;
  speedMs: number;
  idealMaxHeightM: number;
  actualMaxHeightM: number;
  launchSpeedMs: number;
}

export interface SystemBoundaryMetrics34 {
  rampLengthM: number;
  sTraveledM: number;
  currentHeightM: number;
  speedMs: number;
  kineticJ: number;
  ugJ: number;
  thermalJ: number;
  workGravityJ: number;
  workFrictionJ: number;
  workExternalHandJ: number;
  // Energy accounting INSIDE the chosen system boundary
  systemInitialEJ: number;
  systemCurrentEJ: number;
  systemDeltaEJ: number;
  externalWorkCrossingBoundaryJ: number;
  systemHasPotentialEnergy: boolean;
  systemHasThermalInside: boolean;
  systemTotalConserved: boolean;
  includedEnergiesLabel: string;
  externalForcesLabel: string;
}

export interface PendulumPegMetrics34 {
  angleRad: number;
  effectiveRadiusM: number;
  pivotX: number;
  pivotY: number;
  pegY: number;
  pegEngaged: boolean;
  bobX: number;
  bobY: number;
  bobHeightAboveLowestM: number;
  initialHeightM: number;
  currentMaxHeightM: number;
  rightSidePeakAngleDeg: number;
  kineticJ: number;
  ugJ: number;
  mechJ: number;
  thermalSoundJ: number;
  totalJ: number;
  speedMs: number;
  cycleIndex: number;
}

export interface Conservation34Evaluation {
  mode: Conservation34Mode;
  coaster: CoasterMetrics34;
  launcher: SpringLauncherMetrics34;
  boundary: SystemBoundaryMetrics34;
  pendulum: PendulumPegMetrics34;
  headlineInsight: string;
}

export interface ConservationTrialPoint34 {
  id: string;
  mode: Conservation34Mode;
  label: string;
  xVal: number;
  yVal: number;
  auxVal: number;
}

export interface ChartSeries34 {
  title: string;
  xLabel: string;
  yLabel: string;
  points: Array<{ x: number; y: number; y2?: number; y3?: number }>;
  currentPoint: { x: number; y: number };
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  primaryLabel: string;
  secondaryLabel?: string;
  tertiaryLabel?: string;
}

export interface DerivationStep34 {
  label: string;
  formula: string;
  detail: string;
}

export interface ComparisonRow34 {
  quantity: string;
  stateA: string;
  stateB: string;
  deltaOrRatio: string;
}

export interface ProcedureDesign34 {
  id: string;
  mode: Conservation34Mode;
  question: string;
  apparatus: string[];
  measurements: string[];
  linearizationPrompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClaimAudit34 {
  id: string;
  ek: string;
  claim: string;
  verdict: 'Supported' | 'Refuted';
  reasoning: string;
  preset: Partial<Conservation34Params>;
}

export const G_ACCEL_34 = 9.81;

export const DEFAULT_CONSERVATION_34_PARAMS: Conservation34Params = {
  mode: 'coaster_track',

  coasterMassKg: 2.0,
  coasterStartHeightM: 4.2,
  coasterInitSpeedMs: 1.5,
  coasterMuK: 0.0,
  coasterProgress: 0.35,
  coasterCompareBProgress: 0.72,

  launcherMassKg: 1.5,
  launcherK: 160,
  launcherCompressM: 0.75,
  launcherRampDeg: 30,
  launcherMuK: 0.0,
  launcherProgress: 0.42,

  boundaryChoice: 'block_earth',
  boundaryMassKg: 2.5,
  boundaryRampHeightM: 3.2,
  boundaryRampDeg: 32,
  boundaryMuK: 0.16,
  boundaryExtForceN: 0.0,
  boundaryProgress: 0.65,

  pendMassKg: 1.5,
  pendLengthM: 2.4,
  pendInitAngleDeg: 54,
  pendPegDepthRatio: 0.45,
  pendDamping: 0.0,
  pendPhaseRad: 0.9,

  showEnergyPillars: true,
  showVelocityVector: true,
  showThermalGlow: true,
  showReferenceHeight: true,
};

export const INITIAL_CONSERVATION_TRIALS_34: ConservationTrialPoint34[] = [
  {
    id: 'seed-coaster',
    mode: 'coaster_track',
    label: 'Valley x = 3.5 m',
    xVal: 3.5,
    yVal: 66.2,
    auxVal: 84.6,
  },
  {
    id: 'seed-launcher',
    mode: 'spring_launcher',
    label: 'Launch release',
    xVal: 0.35,
    yVal: 45.0,
    auxVal: 0.0,
  },
  {
    id: 'seed-boundary',
    mode: 'system_boundary',
    label: 'Mid-ramp s = 3.0 m',
    xVal: 0.5,
    yVal: 39.2,
    auxVal: 78.5,
  },
  {
    id: 'seed-pend',
    mode: 'pendulum_peg',
    label: 'Bottom θ = 0°',
    xVal: 0.0,
    yVal: 14.6,
    auxVal: 0.0,
  },
];

export function clamp34(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Smooth analytical roller coaster height profile y(x) for x in [0, 10] m.
 * Starts at y(0) = h0, drops into a deep valley around x = 3.5 m (y ≈ 0.35 m),
 * climbs an intermediate crest at x = 6.7 m (y ≈ 0.68 h0), dips at x = 8.8 m,
 * and rises smoothly at x = 10 m to y = 0.85 h0.
 */
export function coasterProfileAtX34(
  xM: number,
  h0: number,
): { yM: number; slopeDyDx: number } {
  const x = clamp34(xM, 0, 10);
  const t = x / 10; // 0..1
  // Smooth cosine + damped harmonic blend guaranteeing y(0) = h0 and valley near 0.35 m
  const base =
    0.52 * h0 +
    0.48 * h0 * Math.cos(Math.PI * 2.55 * t) * Math.exp(-0.32 * t) -
    0.16 * h0 * Math.sin(Math.PI * 1.2 * t);

  // Analytical derivative via small central difference for exact normal/arc-length integration
  const eps = 1e-4;
  const evalRaw = (u: number) => {
    const tt = clamp34(u, 0, 10) / 10;
    const raw =
      0.52 * h0 +
      0.48 * h0 * Math.cos(Math.PI * 2.55 * tt) * Math.exp(-0.32 * tt) -
      0.16 * h0 * Math.sin(Math.PI * 1.2 * tt);
    return Math.max(0.25, raw);
  };
  const y0 = evalRaw(0);
  const shift = h0 - y0;
  const yM = Math.max(0.25, evalRaw(x) + shift * Math.exp(-3.5 * t));
  const yPlus = Math.max(0.25, evalRaw(Math.min(10, x + eps)) + shift * Math.exp(-3.5 * (Math.min(10, x + eps) / 10)));
  const yMinus = Math.max(0.25, evalRaw(Math.max(0, x - eps)) + shift * Math.exp(-3.5 * (Math.max(0, x - eps) / 10)));
  const slopeDyDx = (yPlus - yMinus) / Math.max(1e-6, Math.min(10, x + eps) - Math.max(0, x - eps));

  return { yM: Number.isFinite(yM) ? yM : Math.max(0.25, base), slopeDyDx };
}

/**
 * Integrates energy along the coaster track from x = 0 to targetProgress * 10 m,
 * accounting for kinetic friction dissipation dE_th = mu_k * m * g * cos(theta) ds = mu_k * m * g * dx.
 * (Using ds * cos(theta) = dx gives an exact, clean work integral on gentle slopes!)
 */
export function evaluateCoasterAtProgress34(
  params: Conservation34Params,
  progress: number,
): CoasterStatePoint {
  const m = clamp34(params.coasterMassKg, 0.5, 10);
  const h0 = clamp34(params.coasterStartHeightM, 1.5, 5.5);
  const v0 = clamp34(params.coasterInitSpeedMs, 0, 8);
  const muK = clamp34(params.coasterMuK, 0, 0.35);

  const initialU = m * G_ACCEL_34 * h0;
  const initialK = 0.5 * m * v0 * v0;
  const initialTotal = initialU + initialK;

  const targetX = clamp34(progress, 0, 1) * 10;
  const steps = 60;
  const dx = targetX / steps;

  let curX = 0;
  let thermalJ = 0;
  let stalled = false;

  for (let i = 1; i <= steps; i++) {
    const nextX = i * dx;
    const { yM } = coasterProfileAtX34(nextX, h0);
    const uNext = m * G_ACCEL_34 * yM;
    // Friction work magnitude along segment: dE_th = mu_k * m * g * dx (normal component mg cos theta * ds = mg dx)
    const dThermal = muK * m * G_ACCEL_34 * dx;
    const availK = initialTotal - uNext - (thermalJ + dThermal);

    if (availK < 0) {
      stalled = true;
      break;
    }
    thermalJ += dThermal;
    curX = nextX;
  }

  const { yM, slopeDyDx } = coasterProfileAtX34(curX, h0);
  const potentialJ = m * G_ACCEL_34 * yM;
  const kineticJ = Math.max(0, initialTotal - potentialJ - thermalJ);
  const mechJ = kineticJ + potentialJ;
  const totalJ = mechJ + thermalJ;
  const speedMs = Math.sqrt((2 * kineticJ) / m);

  return {
    xM: curX,
    yM,
    slopeDyDx,
    kineticJ,
    potentialJ,
    mechJ,
    thermalJ,
    totalJ,
    speedMs,
    stalled,
  };
}

export function evaluateSpringLauncher34(params: Conservation34Params): SpringLauncherMetrics34 {
  const m = clamp34(params.launcherMassKg, 0.5, 6);
  const k = clamp34(params.launcherK, 20, 350);
  const x0 = clamp34(params.launcherCompressM, 0.15, 1.2);
  const thetaRad = (clamp34(params.launcherRampDeg, 10, 55) * Math.PI) / 180;
  const muK = clamp34(params.launcherMuK, 0, 0.35);
  const p = clamp34(params.launcherProgress, 0, 1);

  const initialUsJ = 0.5 * k * x0 * x0;
  const idealMaxHeightM = initialUsJ / (m * G_ACCEL_34);

  // Flat section length after release = 1.6 m
  const flatLen = 1.6;
  const fFricFlat = muK * m * G_ACCEL_34;
  // Energy remaining after spring expansion (friction acts during expansion x0 and flat runout)
  const thermalAfterExpand = fFricFlat * x0;
  const kAtRelease = Math.max(0, initialUsJ - thermalAfterExpand);
  const launchSpeedMs = Math.sqrt((2 * kAtRelease) / m);

  const thermalAfterFlat = fFricFlat * (x0 + flatLen);
  const kAtRampBase = Math.max(0, initialUsJ - thermalAfterFlat);
  // Up the ramp: m g s sin(theta) + mu_k m g cos(theta) s = kAtRampBase
  const denom = m * G_ACCEL_34 * (Math.sin(thetaRad) + muK * Math.cos(thetaRad));
  const maxRampDist = denom > 1e-6 ? kAtRampBase / denom : 0;
  const actualMaxHeightM = maxRampDist * Math.sin(thetaRad);

  // Split progress p in [0, 1] into 3 phases:
  // [0, 0.30]: Spring decompresses from x0 -> 0
  // [0.30, 0.52]: Block glides across flat zone (length 1.6 m)
  // [0.52, 1.00]: Block climbs ramp up to actualMaxHeightM (or stalls if friction ate energy)
  let phaseLabel: SpringLauncherMetrics34['phaseLabel'] = 'Compressing / Launching';
  let springCompressionM = x0;
  let usJ = initialUsJ;
  let ugJ = 0;
  let thermalJ = 0;
  let xWorldM = -x0;
  let yWorldM = 0;

  if (p <= 0.3) {
    phaseLabel = 'Compressing / Launching';
    const frac = p / 0.3;
    springCompressionM = x0 * (1 - frac);
    const dist = x0 * frac;
    usJ = 0.5 * k * springCompressionM * springCompressionM;
    thermalJ = Math.min(initialUsJ - usJ, fFricFlat * dist);
    ugJ = 0;
    xWorldM = -springCompressionM;
    yWorldM = 0;
  } else if (p <= 0.52) {
    phaseLabel = 'Flat Runout';
    const frac = (p - 0.3) / 0.22;
    springCompressionM = 0;
    usJ = 0;
    const distFlat = frac * flatLen;
    const maxFlatDist = fFricFlat > 1e-6 ? Math.min(flatLen, kAtRelease / fFricFlat) : flatLen;
    const actualFlat = Math.min(distFlat, maxFlatDist);
    thermalJ = Math.min(initialUsJ, fFricFlat * (x0 + actualFlat));
    ugJ = 0;
    xWorldM = actualFlat;
    yWorldM = 0;
  } else {
    phaseLabel = 'Climbing Ramp';
    const frac = (p - 0.52) / 0.48;
    springCompressionM = 0;
    usJ = 0;
    const sClimb = frac * maxRampDist;
    const h = sClimb * Math.sin(thetaRad);
    ugJ = m * G_ACCEL_34 * h;
    thermalJ = Math.min(
      initialUsJ - ugJ,
      thermalAfterFlat + muK * m * G_ACCEL_34 * Math.cos(thetaRad) * sClimb,
    );
    xWorldM = flatLen + sClimb * Math.cos(thetaRad);
    yWorldM = h;
  }

  const kineticJ = Math.max(0, initialUsJ - usJ - ugJ - thermalJ);
  const mechJ = kineticJ + usJ + ugJ;
  const totalJ = mechJ + thermalJ;
  const speedMs = Math.sqrt((2 * kineticJ) / m);

  return {
    phaseLabel,
    xWorldM,
    yWorldM,
    springCompressionM,
    usJ,
    kineticJ,
    ugJ,
    thermalJ,
    mechJ,
    totalJ,
    initialUsJ,
    speedMs,
    idealMaxHeightM,
    actualMaxHeightM,
    launchSpeedMs,
  };
}

export function evaluateSystemBoundary34(params: Conservation34Params): SystemBoundaryMetrics34 {
  const m = clamp34(params.boundaryMassKg, 0.5, 10);
  const h = clamp34(params.boundaryRampHeightM, 1.0, 5.0);
  const thetaRad = (clamp34(params.boundaryRampDeg, 15, 50) * Math.PI) / 180;
  const muK = clamp34(params.boundaryMuK, 0, 0.4);
  const fExt = clamp34(params.boundaryExtForceN, -20, 30);
  const p = clamp34(params.boundaryProgress, 0, 1);

  const rampLengthM = h / Math.sin(thetaRad);
  const fGravParallel = m * G_ACCEL_34 * Math.sin(thetaRad);
  const fFricMag = muK * m * G_ACCEL_34 * Math.cos(thetaRad);
  const fNetDown = fGravParallel - fFricMag + fExt;

  // If net force down ramp is <= 0, block stays at top (cannot slide downward from rest)
  const sTraveledM = fNetDown > 0 ? p * rampLengthM : 0;
  const currentHeightM = h - sTraveledM * Math.sin(thetaRad);

  const workGravityJ = fGravParallel * sTraveledM; // > 0 going down
  const workFrictionJ = -fFricMag * sTraveledM; // <= 0 opposing motion
  const workExternalHandJ = fExt * sTraveledM;

  const kineticJ = Math.max(0, workGravityJ + workFrictionJ + workExternalHandJ);
  const speedMs = Math.sqrt((2 * kineticJ) / m);
  const ugInitialJ = m * G_ACCEL_34 * h;
  const ugJ = m * G_ACCEL_34 * currentHeightM;
  const thermalJ = -workFrictionJ; // >= 0

  let systemInitialEJ = 0;
  let systemCurrentEJ = 0;
  let externalWorkCrossingBoundaryJ = 0;
  let systemHasPotentialEnergy = false;
  let systemHasThermalInside = false;
  let includedEnergiesLabel = 'K only (3.4.A.1)';
  let externalForcesLabel = 'Gravity + Friction + Hand';

  if (params.boundaryChoice === 'block_only') {
    // 3.4.A.1: Single-object system has ONLY kinetic energy K!
    systemInitialEJ = 0;
    systemCurrentEJ = kineticJ;
    externalWorkCrossingBoundaryJ = workGravityJ + workFrictionJ + workExternalHandJ;
    systemHasPotentialEnergy = false;
    systemHasThermalInside = false;
    includedEnergiesLabel = 'K only (Single Object · 3.4.A.1)';
    externalForcesLabel = 'F_g, f_k, F_ext all external';
  } else if (params.boundaryChoice === 'block_earth') {
    // 3.4.A.2 & 3.4.C.3: System has K + U_g; gravity is internal, friction & hand are external
    systemInitialEJ = ugInitialJ;
    systemCurrentEJ = kineticJ + ugJ;
    externalWorkCrossingBoundaryJ = workFrictionJ + workExternalHandJ;
    systemHasPotentialEnergy = true;
    systemHasThermalInside = false;
    includedEnergiesLabel = 'K + U_g (Mechanical Energy)';
    externalForcesLabel = 'f_k & F_ext cross boundary';
  } else {
    // 3.4.B.3 & 3.4.C.1: System includes Block + Earth + Ramp -> K + U_g + E_th all internal!
    systemInitialEJ = ugInitialJ;
    systemCurrentEJ = kineticJ + ugJ + thermalJ;
    externalWorkCrossingBoundaryJ = workExternalHandJ;
    systemHasPotentialEnergy = true;
    systemHasThermalInside = true;
    includedEnergiesLabel = 'K + U_g + E_th (Closed w/ F_ext=0)';
    externalForcesLabel = Math.abs(fExt) < 1e-4 ? 'None (W_ext = 0 · Isolated)' : 'F_ext only';
  }

  const systemDeltaEJ = systemCurrentEJ - systemInitialEJ;
  const systemTotalConserved = Math.abs(externalWorkCrossingBoundaryJ) < 1e-4;

  return {
    rampLengthM,
    sTraveledM,
    currentHeightM,
    speedMs,
    kineticJ,
    ugJ,
    thermalJ,
    workGravityJ,
    workFrictionJ,
    workExternalHandJ,
    systemInitialEJ,
    systemCurrentEJ,
    systemDeltaEJ,
    externalWorkCrossingBoundaryJ,
    systemHasPotentialEnergy,
    systemHasThermalInside,
    systemTotalConserved,
    includedEnergiesLabel,
    externalForcesLabel,
  };
}

export function evaluatePendulumPeg34(params: Conservation34Params): PendulumPegMetrics34 {
  const m = clamp34(params.pendMassKg, 0.5, 5);
  const L = clamp34(params.pendLengthM, 1.4, 3.4);
  const theta0 = (clamp34(params.pendInitAngleDeg, 15, 78) * Math.PI) / 180;
  const pegRatio = clamp34(params.pendPegDepthRatio, 0, 0.62);
  const damping = clamp34(params.pendDamping, 0, 0.2);

  const pivotX = 0;
  const pivotY = L + 0.45;
  const pegDepth = pegRatio * L;
  const pegY = pivotY - pegDepth;
  const shortR = Math.max(0.45, L - pegDepth);

  const initialHeightM = L * (1 - Math.cos(theta0));
  const totalJ = m * G_ACCEL_34 * initialHeightM;

  // Exponential mechanical energy decay when damping > 0 (thermal + acoustic dissipation)
  const phase = Math.max(0, params.pendPhaseRad);
  const cycleIndex = Math.floor(phase / (2 * Math.PI));
  const decayFactor = Math.exp(-damping * (phase / Math.PI));
  const mechJ = totalJ * decayFactor;
  const thermalSoundJ = Math.max(0, totalJ - mechJ);
  const currentMaxHeightM = mechJ / (m * G_ACCEL_34);

  // Instantaneous height fraction follows sin^2(phase) cleanly between 0 (bottom) and currentMaxHeightM (turning points)
  const swingSign = Math.cos(phase); // -1 at left peak? Actually cos(0)=+1 (left release), 0 at bottom, -1 at right peak!
  // Let's map: cos(phase) > 0 => LEFT side (free radius L), cos(phase) < 0 => RIGHT side (peg engaged if pegRatio > 0.02)
  const heightFrac = swingSign * swingSign;
  const bobHeightAboveLowestM = currentMaxHeightM * heightFrac;
  const ugJ = m * G_ACCEL_34 * bobHeightAboveLowestM;
  const kineticJ = Math.max(0, mechJ - ugJ);
  const speedMs = Math.sqrt((2 * kineticJ) / m);

  const pegEngaged = pegRatio > 0.02 && swingSign < 0;
  const effectiveRadiusM = pegEngaged ? shortR : L;

  // Compute exact angle for this height on the active radius: h = R (1 - cos(alpha)) => cos(alpha) = 1 - h/R
  const cosAlpha = clamp34(1 - bobHeightAboveLowestM / effectiveRadiusM, -0.98, 1);
  const absAlpha = Math.acos(cosAlpha);
  const angleRad = swingSign >= 0 ? -absAlpha : absAlpha; // negative X on left, positive X on right

  // Compute maximum right-side angle achievable at currentMaxHeightM with the peg
  const cosRightPeak = clamp34(1 - currentMaxHeightM / shortR, -0.99, 1);
  const rightSidePeakAngleDeg = (Math.acos(cosRightPeak) * 180) / Math.PI;

  const anchorY = pegEngaged ? pegY : pivotY;
  const bobX = pivotX + effectiveRadiusM * Math.sin(angleRad);
  const bobY = anchorY - effectiveRadiusM * Math.cos(angleRad);

  return {
    angleRad,
    effectiveRadiusM,
    pivotX,
    pivotY,
    pegY,
    pegEngaged,
    bobX,
    bobY,
    bobHeightAboveLowestM,
    initialHeightM,
    currentMaxHeightM,
    rightSidePeakAngleDeg,
    kineticJ,
    ugJ,
    mechJ,
    thermalSoundJ,
    totalJ,
    speedMs,
    cycleIndex,
  };
}

export function evaluateConservation34(params: Conservation34Params): Conservation34Evaluation {
  // Mode 1: Roller Coaster
  const current = evaluateCoasterAtProgress34(params, params.coasterProgress);
  const pointA = evaluateCoasterAtProgress34(params, 0.0);
  const pointB = evaluateCoasterAtProgress34(params, params.coasterCompareBProgress);
  const initialTotalJ = pointA.totalJ;
  const coaster: CoasterMetrics34 = {
    current,
    pointA,
    pointB,
    initialTotalJ,
    maxReachableProgress: current.stalled ? params.coasterProgress : 1.0,
    conservesMechanical: params.coasterMuK < 1e-4,
  };

  // Mode 2: Spring Launcher
  const launcher = evaluateSpringLauncher34(params);

  // Mode 3: System Boundary
  const boundary = evaluateSystemBoundary34(params);

  // Mode 4: Pendulum & Peg
  const pendulum = evaluatePendulumPeg34(params);

  let headlineInsight = '';
  if (params.mode === 'coaster_track') {
    headlineInsight =
      params.coasterMuK < 1e-4
        ? `Frictionless track (3.4.C.2): E_mech = K (${current.kineticJ.toFixed(1)} J) + U_g (${current.potentialJ.toFixed(1)} J) = ${current.mechJ.toFixed(1)} J stays strictly constant along the entire coaster.`
        : `With friction μ_k = ${params.coasterMuK.toFixed(2)}, mechanical energy drops by ${current.thermalJ.toFixed(1)} J into thermal energy, yet E_total = K + U_g + E_th = ${current.totalJ.toFixed(1)} J stays conserved (3.4.C.1).`;
  } else if (params.mode === 'spring_launcher') {
    headlineInsight = `Reversible 3-way transfer (3.4.A.2): U_s (${launcher.usJ.toFixed(1)} J) → K (${launcher.kineticJ.toFixed(1)} J) → U_g (${launcher.ugJ.toFixed(1)} J) + E_th (${launcher.thermalJ.toFixed(1)} J) = ${launcher.totalJ.toFixed(1)} J total.`;
  } else if (params.mode === 'system_boundary') {
    headlineInsight =
      params.boundaryChoice === 'block_only'
        ? `Block-Only System (3.4.A.1): Single object stores only K = ${boundary.kineticJ.toFixed(1)} J; external work W_ext = ${boundary.externalWorkCrossingBoundaryJ.toFixed(1)} J = ΔK.`
        : params.boundaryChoice === 'block_earth'
          ? `Block+Earth System (3.4.C.3): Δ(K+U_g) = ${boundary.systemDeltaEJ.toFixed(1)} J equals external work crossing boundary W_ext = ${boundary.externalWorkCrossingBoundaryJ.toFixed(1)} J.`
          : boundary.systemTotalConserved
            ? `Block+Earth+Ramp System (3.4.B.3): W_ext = 0, so Δ(K + U_g + E_th) = 0 J — total system energy (${boundary.systemCurrentEJ.toFixed(1)} J) is constant!`
            : `Block+Earth+Ramp + External Push: Δ(K + U_g + E_th) = ${boundary.systemDeltaEJ.toFixed(1)} J = W_hand (${boundary.workExternalHandJ.toFixed(1)} J).`;
  } else {
    headlineInsight =
      params.pendDamping < 1e-4
        ? `Stationary peg does zero work (3.4.C.2): bob reaches the exact same max height h = ${pendulum.currentMaxHeightM.toFixed(2)} m at a steeper angle (${pendulum.rightSidePeakAngleDeg.toFixed(0)}° vs ${params.pendInitAngleDeg.toFixed(0)}°).`
        : `Thermal & acoustic damping dissipates ${pendulum.thermalSoundJ.toFixed(1)} J (Boundary Statement), lowering peak height from ${pendulum.initialHeightM.toFixed(2)} m to ${pendulum.currentMaxHeightM.toFixed(2)} m while E_total stays conserved.`;
  }

  return {
    mode: params.mode,
    coaster,
    launcher,
    boundary,
    pendulum,
    headlineInsight,
  };
}

export function buildChartSeries34(
  params: Conservation34Params,
  subChart: 'energy' | 'speed' | 'loss',
): ChartSeries34 {
  const ev = evaluateConservation34(params);

  if (params.mode === 'coaster_track') {
    const pts: ChartSeries34['points'] = [];
    let yMax = 10;
    for (let i = 0; i <= 50; i++) {
      const p = i / 50;
      const st = evaluateCoasterAtProgress34(params, p);
      if (subChart === 'energy') {
        pts.push({ x: st.xM, y: st.kineticJ, y2: st.potentialJ, y3: st.mechJ });
        yMax = Math.max(yMax, st.totalJ);
      } else if (subChart === 'speed') {
        pts.push({ x: st.xM, y: st.speedMs });
        yMax = Math.max(yMax, st.speedMs);
      } else {
        pts.push({ x: st.xM, y: st.mechJ, y2: st.thermalJ, y3: st.totalJ });
        yMax = Math.max(yMax, st.totalJ);
      }
    }

    if (subChart === 'energy') {
      return {
        title: 'K(x), U_g(x) & E_mech(x) Along Track',
        xLabel: 'Horizontal Position x (m)',
        yLabel: 'Energy (J)',
        points: pts,
        currentPoint: { x: ev.coaster.current.xM, y: ev.coaster.current.kineticJ },
        xMin: 0,
        xMax: 10,
        yMin: 0,
        yMax: yMax * 1.12,
        primaryLabel: 'K(x)',
        secondaryLabel: 'U_g(x)',
        tertiaryLabel: 'E_mech',
      };
    }
    if (subChart === 'speed') {
      return {
        title: 'Coaster Speed v(x) from Energy Balance',
        xLabel: 'Horizontal Position x (m)',
        yLabel: 'Speed v (m/s)',
        points: pts,
        currentPoint: { x: ev.coaster.current.xM, y: ev.coaster.current.speedMs },
        xMin: 0,
        xMax: 10,
        yMin: 0,
        yMax: Math.max(4, yMax * 1.15),
        primaryLabel: 'v(x)',
      };
    }
    return {
      title: 'E_mech vs Thermal E_th & Total E',
      xLabel: 'Horizontal Position x (m)',
      yLabel: 'Energy (J)',
      points: pts,
      currentPoint: { x: ev.coaster.current.xM, y: ev.coaster.current.mechJ },
      xMin: 0,
      xMax: 10,
      yMin: 0,
      yMax: yMax * 1.12,
      primaryLabel: 'E_mech',
      secondaryLabel: 'E_th',
      tertiaryLabel: 'E_total',
    };
  }

  if (params.mode === 'spring_launcher') {
    const pts: ChartSeries34['points'] = [];
    let yMax = Math.max(10, ev.launcher.initialUsJ);
    for (let i = 0; i <= 50; i++) {
      const p = i / 50;
      const st = evaluateSpringLauncher34({ ...params, launcherProgress: p });
      if (subChart === 'energy') {
        pts.push({ x: p * 100, y: st.kineticJ, y2: st.usJ, y3: st.ugJ });
      } else if (subChart === 'speed') {
        pts.push({ x: p * 100, y: st.speedMs });
        yMax = Math.max(yMax, st.speedMs);
      } else {
        pts.push({ x: p * 100, y: st.mechJ, y2: st.thermalJ, y3: st.totalJ });
      }
    }
    if (subChart === 'energy') {
      return {
        title: 'U_s → K → U_g Energy Transformation',
        xLabel: 'Launch & Climb Progress (%)',
        yLabel: 'Energy (J)',
        points: pts,
        currentPoint: { x: params.launcherProgress * 100, y: ev.launcher.kineticJ },
        xMin: 0,
        xMax: 100,
        yMin: 0,
        yMax: ev.launcher.initialUsJ * 1.12,
        primaryLabel: 'K',
        secondaryLabel: 'U_s',
        tertiaryLabel: 'U_g',
      };
    }
    if (subChart === 'speed') {
      return {
        title: 'Block Speed v Across Launch & Ramp',
        xLabel: 'Launch & Climb Progress (%)',
        yLabel: 'Speed v (m/s)',
        points: pts,
        currentPoint: { x: params.launcherProgress * 100, y: ev.launcher.speedMs },
        xMin: 0,
        xMax: 100,
        yMin: 0,
        yMax: Math.max(4, yMax * 1.15),
        primaryLabel: 'v',
      };
    }
    return {
      title: 'Mechanical E_mech vs. Thermal Dissipation',
      xLabel: 'Launch & Climb Progress (%)',
      yLabel: 'Energy (J)',
      points: pts,
      currentPoint: { x: params.launcherProgress * 100, y: ev.launcher.mechJ },
      xMin: 0,
      xMax: 100,
      yMin: 0,
      yMax: ev.launcher.initialUsJ * 1.12,
      primaryLabel: 'E_mech',
      secondaryLabel: 'E_th',
      tertiaryLabel: 'E_total',
    };
  }

  if (params.mode === 'system_boundary') {
    const pts: ChartSeries34['points'] = [];
    let yMin = 0;
    let yMax = 20;
    for (let i = 0; i <= 40; i++) {
      const p = i / 40;
      const st = evaluateSystemBoundary34({ ...params, boundaryProgress: p });
      if (subChart === 'energy') {
        pts.push({
          x: p * 100,
          y: st.systemCurrentEJ,
          y2: st.kineticJ,
          y3: st.systemInitialEJ,
        });
        yMin = Math.min(yMin, st.systemCurrentEJ);
        yMax = Math.max(yMax, st.systemCurrentEJ, st.systemInitialEJ, st.kineticJ);
      } else if (subChart === 'speed') {
        pts.push({ x: p * 100, y: st.speedMs });
        yMax = Math.max(yMax, st.speedMs);
      } else {
        pts.push({
          x: p * 100,
          y: st.systemDeltaEJ,
          y2: st.externalWorkCrossingBoundaryJ,
        });
        yMin = Math.min(yMin, st.systemDeltaEJ, st.externalWorkCrossingBoundaryJ);
        yMax = Math.max(yMax, st.systemDeltaEJ, st.externalWorkCrossingBoundaryJ);
      }
    }

    if (subChart === 'energy') {
      return {
        title: 'Total System Energy E_sys vs. Slide Progress',
        xLabel: 'Slide Progress (%)',
        yLabel: 'Energy (J)',
        points: pts,
        currentPoint: { x: params.boundaryProgress * 100, y: ev.boundary.systemCurrentEJ },
        xMin: 0,
        xMax: 100,
        yMin: yMin - 5,
        yMax: yMax * 1.14,
        primaryLabel: 'E_sys',
        secondaryLabel: 'K',
        tertiaryLabel: 'E_sys,0',
      };
    }
    if (subChart === 'speed') {
      return {
        title: 'Block Speed v(s) (Independent of System Choice!)',
        xLabel: 'Slide Progress (%)',
        yLabel: 'Speed v (m/s)',
        points: pts,
        currentPoint: { x: params.boundaryProgress * 100, y: ev.boundary.speedMs },
        xMin: 0,
        xMax: 100,
        yMin: 0,
        yMax: Math.max(4, yMax * 1.15),
        primaryLabel: 'v(s)',
      };
    }
    return {
      title: 'System Change ΔE_sys = External Work W_ext',
      xLabel: 'Slide Progress (%)',
      yLabel: 'Energy Transfer (J)',
      points: pts,
      currentPoint: { x: params.boundaryProgress * 100, y: ev.boundary.systemDeltaEJ },
      xMin: 0,
      xMax: 100,
      yMin: Math.min(-10, yMin * 1.15),
      yMax: Math.max(10, yMax * 1.15),
      primaryLabel: 'ΔE_sys',
      secondaryLabel: 'W_ext',
    };
  }

  // Mode 4: Pendulum & Peg over 2 full cycles (phase 0..4pi)
  const pts: ChartSeries34['points'] = [];
  const totalE = Math.max(5, ev.pendulum.totalJ);
  let yMax = totalE;
  for (let i = 0; i <= 60; i++) {
    const ph = (i / 60) * Math.PI * 4;
    const st = evaluatePendulumPeg34({ ...params, pendPhaseRad: ph });
    if (subChart === 'energy') {
      pts.push({ x: ph / Math.PI, y: st.kineticJ, y2: st.ugJ, y3: st.mechJ });
    } else if (subChart === 'speed') {
      pts.push({ x: ph / Math.PI, y: st.speedMs });
      yMax = Math.max(yMax, st.speedMs);
    } else {
      pts.push({ x: ph / Math.PI, y: st.mechJ, y2: st.thermalSoundJ, y3: st.totalJ });
    }
  }
  const curPhaseUnits = (params.pendPhaseRad % (Math.PI * 4)) / Math.PI;
  if (subChart === 'energy') {
    return {
      title: 'Pendulum K, U_g & E_mech Across Swings',
      xLabel: 'Swing Phase (π rad)',
      yLabel: 'Energy (J)',
      points: pts,
      currentPoint: { x: curPhaseUnits, y: ev.pendulum.kineticJ },
      xMin: 0,
      xMax: 4,
      yMin: 0,
      yMax: totalE * 1.14,
      primaryLabel: 'K',
      secondaryLabel: 'U_g',
      tertiaryLabel: 'E_mech',
    };
  }
  if (subChart === 'speed') {
    return {
      title: 'Pendulum Bob Speed v Across Swings',
      xLabel: 'Swing Phase (π rad)',
      yLabel: 'Speed v (m/s)',
      points: pts,
      currentPoint: { x: curPhaseUnits, y: ev.pendulum.speedMs },
      xMin: 0,
      xMax: 4,
      yMin: 0,
      yMax: Math.max(3, yMax * 1.15),
      primaryLabel: 'v',
    };
  }
  return {
    title: 'E_mech Decay into Thermal & Sound Energy',
    xLabel: 'Swing Phase (π rad)',
    yLabel: 'Energy (J)',
    points: pts,
    currentPoint: { x: curPhaseUnits, y: ev.pendulum.mechJ },
    xMin: 0,
    xMax: 4,
    yMin: 0,
    yMax: totalE * 1.14,
    primaryLabel: 'E_mech',
    secondaryLabel: 'E_th+snd',
    tertiaryLabel: 'E_total',
  };
}

export function buildDerivationSteps34(
  params: Conservation34Params,
  ev: Conservation34Evaluation,
): DerivationStep34[] {
  if (params.mode === 'coaster_track') {
    return [
      {
        label: '1. Mechanical Energy Definition (3.4.B.1)',
        formula: `E_mech = K + U_g = ½mv² + mgy`,
        detail: `At start (x=0, y=${params.coasterStartHeightM.toFixed(1)}m), E_0 = ${ev.coaster.initialTotalJ.toFixed(1)} J.`,
      },
      {
        label: '2. Conservation Balance (3.4.B.2 & 3.4.C.1)',
        formula: `K_i + U_gi = K_f + U_gf + E_th`,
        detail: `At x = ${ev.coaster.current.xM.toFixed(1)} m: ${ev.coaster.current.kineticJ.toFixed(1)} + ${ev.coaster.current.potentialJ.toFixed(1)} + ${ev.coaster.current.thermalJ.toFixed(1)} = ${ev.coaster.current.totalJ.toFixed(1)} J.`,
      },
      {
        label: '3. Solve for Speed v(x) (2.A)',
        formula: `v = √(v₀² + 2g(y₀ − y) − 2E_th/m) = ${ev.coaster.current.speedMs.toFixed(2)} m/s`,
        detail: 'When μ_k = 0 (E_th = 0), speed depends ONLY on vertical drop (y₀ − y) and is independent of mass m!',
      },
    ];
  }

  if (params.mode === 'spring_launcher') {
    return [
      {
        label: '1. Multi-Object Reversible System (3.4.A.2)',
        formula: `E_mech = K + U_s + U_g = ½mv² + ½k(Δx)² + mgy`,
        detail: `Initial elastic energy U_s0 = ½(${params.launcherK})(${params.launcherCompressM.toFixed(2)})² = ${ev.launcher.initialUsJ.toFixed(1)} J.`,
      },
      {
        label: '2. Launch Speed Expression (μ_k = 0)',
        formula: `½k(Δx₀)² = ½mv_launch²  ⇒  v = Δx₀√(k/m)`,
        detail: `Actual release speed with μ_k=${params.launcherMuK.toFixed(2)}: v = ${ev.launcher.launchSpeedMs.toFixed(2)} m/s.`,
      },
      {
        label: '3. Maximum Ramp Height h_max',
        formula: `h_max = ½k(Δx₀)² / (mg) = ${ev.launcher.idealMaxHeightM.toFixed(2)} m (ideal)  vs.  ${ev.launcher.actualMaxHeightM.toFixed(2)} m (actual)`,
        detail: 'Without friction, h_max depends only on k, Δx₀, m, g—NOT on ramp angle θ!',
      },
    ];
  }

  if (params.mode === 'system_boundary') {
    return [
      {
        label: '1. Choose System Boundary (3.4.A & 3.4.C)',
        formula: `Selected: ${ev.boundary.includedEnergiesLabel}`,
        detail: `Forces crossing the boundary: ${ev.boundary.externalForcesLabel}.`,
      },
      {
        label: '2. Work–Energy Accounting Identity (3.4.B.4)',
        formula: `ΔE_system = W_external  →  ${ev.boundary.systemDeltaEJ.toFixed(1)} J = ${ev.boundary.externalWorkCrossingBoundaryJ.toFixed(1)} J`,
        detail: 'Changing the system boundary changes WHICH terms are internal vs. W_ext, never the physical motion v(s)!',
      },
      {
        label: '3. Condition for Constant System Energy (3.4.B.3)',
        formula: `W_ext = 0  ⇒  E_sys = K + U_g + E_th = const`,
        detail: 'Including Block + Earth + Ramp with F_ext = 0 makes the system closed and energy strictly constant.',
      },
    ];
  }

  return [
    {
      label: '1. Initial Potential Energy (3.4.B.1)',
      formula: `U_g0 = mgL(1 − cos θ₀) = ${ev.pendulum.totalJ.toFixed(2)} J`,
      detail: `Released from θ₀ = ${params.pendInitAngleDeg.toFixed(0)}°, initial vertical height h₀ = ${ev.pendulum.initialHeightM.toFixed(2)} m.`,
    },
    {
      label: '2. Stationary Peg Constraint (3.4.C.2)',
      formula: `W_peg = ∫ F_peg · dr = 0  ⇒  h_right = h_left = ${ev.pendulum.currentMaxHeightM.toFixed(2)} m`,
      detail: `Shorter radius r = L − d = ${(params.pendLengthM * (1 - params.pendPegDepthRatio)).toFixed(2)} m forces a steeper angle (${ev.pendulum.rightSidePeakAngleDeg.toFixed(0)}°).`,
    },
    {
      label: '3. Thermal & Sound Dissipation (Boundary Statement)',
      formula: `E_total = K + U_g + E_th+sound = ${ev.pendulum.totalJ.toFixed(2)} J`,
      detail: `Dissipated so far: ${ev.pendulum.thermalSoundJ.toFixed(2)} J. Total energy remains conserved in all interactions.`,
    },
  ];
}

export function buildComparisonRows34(
  params: Conservation34Params,
  ev: Conservation34Evaluation,
): { headerA: string; headerB: string; rows: ComparisonRow34[] } {
  if (params.mode === 'coaster_track') {
    const a = ev.coaster.pointA;
    const b = ev.coaster.pointB;
    return {
      headerA: `Start A (x=0.0m)`,
      headerB: `Probe B (x=${b.xM.toFixed(1)}m)`,
      rows: [
        {
          quantity: 'Height y',
          stateA: `${a.yM.toFixed(2)} m`,
          stateB: `${b.yM.toFixed(2)} m`,
          deltaOrRatio: `Δy = ${(b.yM - a.yM).toFixed(2)} m`,
        },
        {
          quantity: 'Kinetic K',
          stateA: `${a.kineticJ.toFixed(1)} J`,
          stateB: `${b.kineticJ.toFixed(1)} J`,
          deltaOrRatio: `ΔK = ${(b.kineticJ - a.kineticJ) >= 0 ? '+' : ''}${(b.kineticJ - a.kineticJ).toFixed(1)} J`,
        },
        {
          quantity: 'Potential U_g',
          stateA: `${a.potentialJ.toFixed(1)} J`,
          stateB: `${b.potentialJ.toFixed(1)} J`,
          deltaOrRatio: `ΔU = ${(b.potentialJ - a.potentialJ).toFixed(1)} J`,
        },
        {
          quantity: 'Mech E_mech',
          stateA: `${a.mechJ.toFixed(1)} J`,
          stateB: `${b.mechJ.toFixed(1)} J`,
          deltaOrRatio: `ΔE_m = ${(b.mechJ - a.mechJ).toFixed(1)} J`,
        },
        {
          quantity: 'Total E_tot',
          stateA: `${a.totalJ.toFixed(1)} J`,
          stateB: `${b.totalJ.toFixed(1)} J`,
          deltaOrRatio: `ΔE_tot = 0.0 J`,
        },
      ],
    };
  }

  if (params.mode === 'spring_launcher') {
    const ideal = evaluateSpringLauncher34({ ...params, launcherMuK: 0, launcherProgress: 1 });
    const actual = evaluateSpringLauncher34({ ...params, launcherProgress: 1 });
    return {
      headerA: 'Ideal (μ_k=0)',
      headerB: `Actual (μ_k=${params.launcherMuK.toFixed(2)})`,
      rows: [
        {
          quantity: 'Initial U_s0',
          stateA: `${ideal.initialUsJ.toFixed(1)} J`,
          stateB: `${actual.initialUsJ.toFixed(1)} J`,
          deltaOrRatio: 'Same input',
        },
        {
          quantity: 'Launch v',
          stateA: `${ideal.launchSpeedMs.toFixed(2)} m/s`,
          stateB: `${actual.launchSpeedMs.toFixed(2)} m/s`,
          deltaOrRatio: `${((actual.launchSpeedMs / Math.max(0.01, ideal.launchSpeedMs)) * 100).toFixed(0)}%`,
        },
        {
          quantity: 'Max Height h',
          stateA: `${ideal.idealMaxHeightM.toFixed(2)} m`,
          stateB: `${actual.actualMaxHeightM.toFixed(2)} m`,
          deltaOrRatio: `Δh = ${(actual.actualMaxHeightM - ideal.idealMaxHeightM).toFixed(2)} m`,
        },
        {
          quantity: 'Thermal E_th',
          stateA: '0.0 J',
          stateB: `${actual.thermalJ.toFixed(1)} J`,
          deltaOrRatio: `+${actual.thermalJ.toFixed(1)} J loss`,
        },
      ],
    };
  }

  if (params.mode === 'system_boundary') {
    const sysSingle = evaluateSystemBoundary34({ ...params, boundaryChoice: 'block_only' });
    const sysFull = evaluateSystemBoundary34({ ...params, boundaryChoice: 'block_earth_ramp' });
    return {
      headerA: 'Block Only',
      headerB: 'Block+Earth+Ramp',
      rows: [
        {
          quantity: 'PE Inside?',
          stateA: 'No (0 J)',
          stateB: `Yes (${sysFull.ugJ.toFixed(1)} J)`,
          deltaOrRatio: '3.4.A.1 vs .2',
        },
        {
          quantity: 'W_ext Crossing',
          stateA: `${sysSingle.externalWorkCrossingBoundaryJ.toFixed(1)} J`,
          stateB: `${sysFull.externalWorkCrossingBoundaryJ.toFixed(1)} J`,
          deltaOrRatio: 'Boundary shift',
        },
        {
          quantity: 'ΔE_system',
          stateA: `${sysSingle.systemDeltaEJ.toFixed(1)} J`,
          stateB: `${sysFull.systemDeltaEJ.toFixed(1)} J`,
          deltaOrRatio: 'ΔE = W_ext',
        },
        {
          quantity: 'Block Speed v',
          stateA: `${sysSingle.speedMs.toFixed(2)} m/s`,
          stateB: `${sysFull.speedMs.toFixed(2)} m/s`,
          deltaOrRatio: 'Identical!',
        },
      ],
    };
  }

  return {
    headerA: 'Left Free Swing',
    headerB: 'Right Peg Swing',
    rows: [
      {
        quantity: 'Arc Radius',
        stateA: `${params.pendLengthM.toFixed(2)} m`,
        stateB: `${(params.pendLengthM * (1 - params.pendPegDepthRatio)).toFixed(2)} m`,
        deltaOrRatio: `−${(params.pendPegDepthRatio * 100).toFixed(0)}%`,
      },
      {
        quantity: 'Max Height h',
        stateA: `${ev.pendulum.initialHeightM.toFixed(2)} m`,
        stateB: `${ev.pendulum.currentMaxHeightM.toFixed(2)} m`,
        deltaOrRatio: params.pendDamping < 1e-4 ? 'Equal (h_R = h_L)' : 'Damped',
      },
      {
        quantity: 'Peak Angle θ',
        stateA: `${params.pendInitAngleDeg.toFixed(0)}°`,
        stateB: `${ev.pendulum.rightSidePeakAngleDeg.toFixed(0)}°`,
        deltaOrRatio: 'Steeper w/ peg',
      },
      {
        quantity: 'Peg Work W',
        stateA: '0.0 J',
        stateB: '0.0 J',
        deltaOrRatio: 'v_peg = 0',
      },
    ],
  };
}

export const SKILL_1B_DRILLS_34: Array<{
  id: string;
  mode: Conservation34Mode;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}> = [
  {
    id: '1b-coaster-flat',
    mode: 'coaster_track',
    prompt: 'When plotting K(x), U_g(x), and E_mech(x) on the same axes for a frictionless coaster, what shape does E_mech(x) have?',
    options: [
      'A horizontal line with zero slope equal to K(0) + U_g(0)',
      'A mirror image of the coaster track y(x)',
      'A steadily increasing straight line',
    ],
    correctIndex: 0,
    explanation: 'CED 3.4.C.2: With W_ext = 0 and no nonconservative interactions, E_mech = K + U_g is strictly constant at every x.',
  },
  {
    id: '1b-launcher-slope',
    mode: 'spring_launcher',
    prompt: 'If you plot maximum ramp height h_max vs. (Δx₀)² for a frictionless spring launcher, what does the slope equal?',
    options: [
      'k / (2mg)',
      '2mg / k',
      'k sin(θ) / m',
    ],
    correctIndex: 0,
    explanation: 'From ½k(Δx₀)² = mgh_max, h_max = [k/(2mg)](Δx₀)², a straight line through the origin with slope k/(2mg) independent of θ.',
  },
  {
    id: '1b-boundary-delta',
    mode: 'system_boundary',
    prompt: 'On a plot of ΔE_sys vs. W_ext across any chosen system boundary, what is the slope of the line?',
    options: [
      'Exactly +1 (dimensionless), because ΔE_sys = W_ext always',
      'Zero for open systems and +1 for closed systems',
      'Equal to −μ_k for rough ramps',
    ],
    correctIndex: 0,
    explanation: 'CED 3.4.B.4: Any change in a system’s total energy equals the net energy transferred across its boundary (ΔE_sys = W_ext).',
  },
  {
    id: '1b-pend-decay',
    mode: 'pendulum_peg',
    prompt: 'When air drag and acoustic losses act on a swinging pendulum, how do E_mech(t) and E_total(t) appear on a graph?',
    options: [
      'E_mech decreases while E_th+sound rises by the exact same amount so E_total stays flat',
      'Both E_mech and E_total decay together toward zero',
      'E_mech oscillates symmetrically while E_total drops each swing',
    ],
    correctIndex: 0,
    explanation: 'CED 3.4.C.1 & Boundary Statement: Mechanical energy dissipates into thermal/sound energy, keeping total universe energy constant.',
  },
];

export const SKILL_2A_DRILLS_34: Array<{
  id: string;
  mode: Conservation34Mode;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}> = [
  {
    id: '2a-coaster-v',
    mode: 'coaster_track',
    prompt: 'A coaster car starts from rest at height H and slides without friction to height h. Derive its speed v.',
    options: [
      'v = √(2g(H − h))',
      'v = √(2mg(H − h))',
      'v = g(H − h)',
    ],
    correctIndex: 0,
    explanation: 'mgH = mgh + ½mv² ⇒ mass m cancels, giving v = √(2g(H − h)).',
  },
  {
    id: '2a-launcher-h',
    mode: 'spring_launcher',
    prompt: 'A spring (k) compressed by x₀ launches mass m up a rough ramp (angle θ, friction μ_k) starting immediately at the ramp base. Derive max distance s up the ramp.',
    options: [
      's = k x₀² / [2mg(sin θ + μ_k cos θ)]',
      's = k x₀² / (2mg sin θ)',
      's = k x₀ / [mg(sin θ + μ_k cos θ)]',
    ],
    correctIndex: 0,
    explanation: '½kx₀² = mg(s sin θ) + (μ_k mg cos θ)s ⇒ solving for s yields k x₀² / [2mg(sin θ + μ_k cos θ)].',
  },
  {
    id: '2a-boundary-k',
    mode: 'system_boundary',
    prompt: 'For the Block-Only system sliding distance L down a rough incline (angle θ, friction μ_k) from rest, express ΔK.',
    options: [
      'ΔK = W_g + W_f = mgL sin θ − μ_k mgL cos θ',
      'ΔK = −μ_k mgL cos θ (because gravity is internal)',
      'ΔK = 0 because total energy is conserved',
    ],
    correctIndex: 0,
    explanation: 'In the Block-Only system (3.4.A.1), both gravity and friction are external forces doing work W_ext = ΔK.',
  },
  {
    id: '2a-pend-peg-angle',
    mode: 'pendulum_peg',
    prompt: 'A pendulum of length L released from θ₀ = 60° hits a peg at depth d = L/2 below the pivot. Find cos(θ_right) at the right turning point.',
    options: [
      'cos(θ_right) = 0 (so θ_right = 90°, same height h = L/2)',
      'cos(θ_right) = 0.5 (so θ_right = 60°)',
      'cos(θ_right) = −0.5 (so θ_right = 120°)',
    ],
    correctIndex: 0,
    explanation: 'Initial height h = L(1 − cos 60°) = L/2. With shorter radius r = L/2, h = r(1 − cos θ_R) ⇒ L/2 = (L/2)(1 − cos θ_R) ⇒ cos θ_R = 0 (90°).',
  },
];

export const SKILL_2C_DRILLS_34: Array<{
  id: string;
  mode: Conservation34Mode;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}> = [
  {
    id: '2c-mass-double',
    mode: 'coaster_track',
    prompt: 'Compare Car 1 (mass m) and Car 2 (mass 2m) released from rest at the same height on a frictionless coaster. At the bottom valley:',
    options: [
      'Same speed v, but Car 2 has twice the kinetic energy (2K)',
      'Car 2 has twice the speed and twice the kinetic energy',
      'Both have the same speed and the same kinetic energy',
    ],
    correctIndex: 0,
    explanation: 'v = √(2gΔy) is independent of mass, while K = mgΔy scales linearly with mass m.',
  },
  {
    id: '2c-steep-ramp',
    mode: 'spring_launcher',
    prompt: 'Compare a 20° frictionless ramp vs. a 45° frictionless ramp fed by the same spring launch. Which gives a greater maximum vertical height h_max?',
    options: [
      'Both reach the exact same maximum vertical height h_max',
      'The 20° ramp reaches a higher vertical height because it is gentler',
      'The 45° ramp reaches a higher vertical height because it is shorter',
    ],
    correctIndex: 0,
    explanation: 'Without friction, mgh_max = ½kx₀² has no dependence on ramp angle θ (though distance along the ramp is longer on the 20° ramp).',
  },
  {
    id: '2c-sys-compare',
    mode: 'system_boundary',
    prompt: 'Two students analyze the same block sliding down a rough ramp: Student A picks {Block Only}, Student B picks {Block+Earth+Ramp}. Compare their predicted final block speeds.',
    options: [
      'Identical final speed, even though ΔE_sys ≠ 0 for A and ΔE_sys = 0 for B',
      'Student B predicts a higher speed because E_sys is conserved',
      'Student A predicts zero speed because there is no potential energy',
    ],
    correctIndex: 0,
    explanation: 'System selection changes energy bookkeeping (internal vs. external work), never the physical reality of the block’s motion.',
  },
  {
    id: '2c-peg-height',
    mode: 'pendulum_peg',
    prompt: 'Compare the pendulum’s maximum height on the right side WITH a stationary peg vs. WITHOUT a peg (negligible damping).',
    options: [
      'Equal maximum height, but larger maximum angle with the peg',
      'Lower maximum height with the peg because the peg removes energy',
      'Higher maximum height with the peg because the radius shrinks',
    ],
    correctIndex: 0,
    explanation: 'The stationary peg exerts force over zero displacement (W_peg = 0), so mechanical energy and max vertical height are unchanged.',
  },
];

export const SKILL_3A_PROCEDURES_34: ProcedureDesign34[] = [
  {
    id: '3a-coaster-fric',
    mode: 'coaster_track',
    question: 'Design an experiment to determine thermal energy dissipated E_th on a curved track between start (y₀) and finish (y_f).',
    apparatus: ['Photogate speed sensor at start & end', 'Meterstick for vertical heights y₀, y_f', 'Electronic balance for car mass m'],
    measurements: ['Measure m, y₀, y_f, v₀, and v_f across 5 release heights'],
    linearizationPrompt: 'How do you calculate the dissipated thermal energy E_th from your raw measurements?',
    options: [
      'Compute E_th = [mg(y₀ − y_f) + ½m(v₀² − v_f²)] = −ΔE_mech',
      'Compute E_th = ½m v_f² directly without measuring heights',
      'Compute E_th = mg(y₀ + y_f) and ignore initial speed',
    ],
    correctIndex: 0,
    explanation: 'CED 3.A & 3.4.B.2: E_th = E_mech,initial − E_mech,final directly quantifies energy converted to heat/sound.',
  },
  {
    id: '3a-launcher-k',
    mode: 'spring_launcher',
    question: 'Design a lab procedure to determine an unknown spring constant k using a frictionless inclined track.',
    apparatus: ['Mass block (known m)', 'Meterstick & caliper for Δx₀ and h_max', 'Low-friction ramp'],
    measurements: ['Vary compression Δx₀ across 5 trials and measure max vertical height h_max'],
    linearizationPrompt: 'Which graph produces a straight line whose slope yields spring constant k?',
    options: [
      'Plot mgh_max (vertical) vs. ½(Δx₀)² (horizontal); slope = k',
      'Plot h_max (vertical) vs. Δx₀ (horizontal); slope = k',
      'Plot Δx₀ (vertical) vs. ramp angle θ (horizontal); slope = k',
    ],
    correctIndex: 0,
    explanation: 'Since mgh_max = k · [½(Δx₀)²], plotting U_g,max vs. ½(Δx₀)² linearizes the quadratic relation with slope equal to k.',
  },
  {
    id: '3a-boundary-mu',
    mode: 'system_boundary',
    question: 'Design an experiment to measure μ_k of a rough incline using conservation of energy.',
    apparatus: ['Motion detector / photogate at bottom of ramp', 'Protractor for θ & meterstick for ramp length L', 'Block of mass m'],
    measurements: ['Release from rest at top (height L sin θ) and measure final speed v_f at bottom for several lengths L'],
    linearizationPrompt: 'Plot v_f² vs. L. How is μ_k extracted from the straight-line slope S?',
    options: [
      'S = 2g(sin θ − μ_k cos θ)  ⇒  μ_k = tan θ − S / (2g cos θ)',
      'S = 2g μ_k  ⇒  μ_k = S / (2g)',
      'S = g sin θ / μ_k  ⇒  μ_k = g sin θ / S',
    ],
    correctIndex: 0,
    explanation: 'From ½mv_f² = mgL sin θ − μ_k mgL cos θ, v_f² = 2g(sin θ − μ_k cos θ)·L, which is linear in L with slope S.',
  },
  {
    id: '3a-pend-loss',
    mode: 'pendulum_peg',
    question: 'Design a procedure to verify that a stationary peg conserves mechanical energy while quantifying air-drag loss per cycle.',
    apparatus: ['Video tracker / protractor scale behind pendulum', 'Meterstick for L and peg depth d'],
    measurements: ['Record left release height h_0 and right peak height h_1 with and without the peg over multiple swings'],
    linearizationPrompt: 'What experimental result confirms the peg itself does zero work?',
    options: [
      'Peak height h_1 with the peg matches peak height h_1 without the peg (within uncertainty), despite a larger right angle',
      'Right peak angle θ_R equals left release angle θ_0 when the peg is inserted',
      'Tension in the string remains constant before and after hitting the peg',
    ],
    correctIndex: 0,
    explanation: 'Matching peak vertical height h_1 with vs. without the peg proves W_peg = 0 even as the swing angle increases.',
  },
];

export const SKILL_3B_CLAIMS_34: ClaimAudit34[] = [
  {
    id: '3b-single-object-k',
    ek: '3.4.A.1',
    claim: 'A system containing ONLY a sliding block (excluding Earth and ramp) has gravitational potential energy mgh inside the system.',
    verdict: 'Refuted',
    reasoning: 'CED 3.4.A.1 explicitly states a single-object system can ONLY have kinetic energy. Gravity does external work across the boundary.',
    preset: {
      mode: 'system_boundary',
      boundaryChoice: 'block_only',
      boundaryMuK: 0.12,
      boundaryExtForceN: 0,
      boundaryProgress: 0.72,
    },
  },
  {
    id: '3b-closed-system-select',
    ek: '3.4.B.3 & 3.4.C.1',
    claim: 'Even when kinetic friction heats a rough ramp, we can select a system (Block + Earth + Ramp) whose total energy remains strictly constant.',
    verdict: 'Supported',
    reasoning: 'When no external forces cross the {Block+Earth+Ramp} boundary (F_ext = 0), friction is internal: mechanical energy converts into thermal energy inside the system so ΔE_total = 0.',
    preset: {
      mode: 'system_boundary',
      boundaryChoice: 'block_earth_ramp',
      boundaryMuK: 0.22,
      boundaryExtForceN: 0,
      boundaryProgress: 0.85,
    },
  },
  {
    id: '3b-coaster-thermal',
    ek: '3.4.C.1 & Boundary',
    claim: 'When friction slows a roller coaster down, energy is destroyed so the total energy of the universe decreases.',
    verdict: 'Refuted',
    reasoning: 'Energy is conserved in all interactions (3.4.C.1). Friction dissipates mechanical energy into thermal energy and sound, keeping K + U_g + E_th constant.',
    preset: {
      mode: 'coaster_track',
      coasterMuK: 0.14,
      coasterStartHeightM: 4.4,
      coasterInitSpeedMs: 2.0,
      coasterProgress: 0.68,
    },
  },
  {
    id: '3b-peg-height-claim',
    ek: '3.4.C.2',
    claim: 'When a swinging pendulum catches a stationary horizontal peg below the pivot, the shorter radius prevents the bob from reaching its original release height.',
    verdict: 'Refuted',
    reasoning: 'The stationary peg does zero work on the string/bob (displacement at peg = 0). Without damping, E_mech is constant so the bob rises to the exact same height at a larger angle.',
    preset: {
      mode: 'pendulum_peg',
      pendInitAngleDeg: 55,
      pendPegDepthRatio: 0.48,
      pendDamping: 0.0,
      pendPhaseRad: Math.PI, // right turning point!
    },
  },
  {
    id: '3b-spring-reversible',
    ek: '3.4.A.2 & 3.4.B.2',
    claim: 'A spring-block-Earth system can reversibly exchange elastic potential energy into kinetic and gravitational potential energy while keeping total mechanical energy constant if μ_k = 0.',
    verdict: 'Supported',
    reasoning: 'CED 3.4.A.2 & 3.4.C.2: Both the ideal spring and gravity are conservative internal interactions, so U_s + K + U_g remains strictly invariant.',
    preset: {
      mode: 'spring_launcher',
      launcherK: 180,
      launcherCompressM: 0.85,
      launcherMuK: 0.0,
      launcherProgress: 0.82,
    },
  },
];
