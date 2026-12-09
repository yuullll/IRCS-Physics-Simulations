/**
 * AP Physics C: Mechanics — Unit 7, Topic 7.5: Simple and Physical Pendulums
 * Pure deterministic physics & pedagogy engine (zero React / Three.js imports).
 *
 * Course Framework V.1 Reference (Pages 132–133):
 * - LO 7.5.A: Describe the properties of a physical pendulum.
 * - EK 7.5.A.1: A physical pendulum is a rigid body that undergoes oscillation about a fixed axis.
 * - EK 7.5.A.2: For small amplitudes of motion, T_phys = 2π √(I / (m g d)), derived via Newton's 2nd law for rotation.
 * - EK 7.5.A.2.i: Gravity on center of mass exerts restoring torque τ = -m g d sinθ.
 * - EK 7.5.A.2.ii: Small-angle approximation sinθ ≈ θ ⇒ τ = -m g d θ = I α.
 * - EK 7.5.A.2.iii: Second-order SHM differential equation d²θ/dt² = -ω² θ.
 * - EK 7.5.A.3: Simple pendulum is a special case (point mass at ℓ): T_p = 2π √(ℓ / g).
 * - EK 7.5.A.4: Torsion pendulum obeys I α = -k Δθ (exact linear rotational SHM in horizontal plane).
 * - Suggested Skills: 1.B, 2.A, 2.B, 3.A, 3.B
 */

export type Shm75Mode =
  | 'physical_pendulum_lab'
  | 'simple_vs_physical'
  | 'torsion_pendulum'
  | 'experimental_lab';

export type RigidBodyShapeId =
  | 'uniform_rod'
  | 'solid_disk'
  | 'thin_hoop'
  | 'solid_sphere';

export type TorsionRotorId =
  | 'solid_disk'
  | 'thin_hoop'
  | 'uniform_bar';

export type PlanetGravityId = 'earth' | 'moon' | 'mars' | 'jupiter';

export type ExperimentProtocolId =
  | 'measure_g_simple'
  | 'measure_icm_physical'
  | 'measure_k_torsion';

export type DerivationTopicId =
  | 'physical_ode'
  | 'simple_special_case'
  | 'parallel_axis_min'
  | 'torsion_shm';

export interface Shm75Params {
  mode: Shm75Mode;
  isPlaying: boolean;
  simSpeed: number;

  // Mode 1: Rigid body physical pendulum
  bodyShape: RigidBodyShapeId;
  massKg: number;          // 0.5 .. 6.0 kg
  bodySizeM: number;       // Rod length L (0.6..2.4 m) OR Disk/Hoop/Sphere radius R (0.3..1.2 m)
  pivotFracOfMax: number;  // 0.15 .. 1.0 of max pivot distance (0.5*L for rod, 1.0*R for circular)
  releaseAngleDeg: number; // 5 .. 75 deg
  planet: PlanetGravityId;

  // Mode 2: Simple vs Physical comparison
  compareLengthM: number;       // 0.6 .. 2.4 m
  compareBody: 'end_rod' | 'rim_hoop' | 'rim_disk';

  // Mode 3: Torsion pendulum (EK 7.5.A.4)
  torsionRotor: TorsionRotorId;
  torsionConstantK: number; // 0.2 .. 4.0 N·m/rad
  rotorMassKg: number;      // 0.5 .. 5.0 kg
  rotorRadiusM: number;     // 0.2 .. 0.8 m
  addedRimMassKg: number;   // 0 .. 2.0 kg (each of 2 symmetric masses)
  addedRimRadiusFrac: number; // 0.3 .. 1.0 of rotorRadiusM
  torsionAngleDeg: number;  // 15 .. 135 deg (exact SHM even at large angles!)

  // Mode 4: Experimental Linearization Lab (Skills 1.B & 3.A)
  experimentProtocol: ExperimentProtocolId;
  experimentTrialCount: number; // 1 .. 5 collected trials
  includeStopwatchJitter: boolean;

  // Skill 2.A selected derivation
  derivationTopic: DerivationTopicId;

  // Visual toggles
  showTorqueVectors: boolean;
  showEquivalentSimple: boolean;
  showSmallAngleGhost: boolean;
  showCenterOfMass: boolean;
}

export const PLANET_GRAVITIES: Record<
  PlanetGravityId,
  { name: string; g: number }
> = {
  earth: { name: 'Earth', g: 9.81 },
  moon: { name: 'Moon', g: 1.62 },
  mars: { name: 'Mars', g: 3.72 },
  jupiter: { name: 'Jupiter', g: 24.79 },
};

export const DEFAULT_SHM75_PARAMS: Shm75Params = {
  mode: 'physical_pendulum_lab',
  isPlaying: true,
  simSpeed: 1.0,

  bodyShape: 'uniform_rod',
  massKg: 2.0,
  bodySizeM: 1.5,
  pivotFracOfMax: 1.0, // End of rod (d = L/2) or Rim of disk/hoop/sphere (d = R)
  releaseAngleDeg: 12,
  planet: 'earth',

  compareLengthM: 1.5,
  compareBody: 'end_rod',

  torsionRotor: 'solid_disk',
  torsionConstantK: 1.2,
  rotorMassKg: 2.0,
  rotorRadiusM: 0.5,
  addedRimMassKg: 0.0,
  addedRimRadiusFrac: 0.85,
  torsionAngleDeg: 65,

  experimentProtocol: 'measure_icm_physical',
  experimentTrialCount: 5,
  includeStopwatchJitter: false,

  derivationTopic: 'physical_ode',

  showTorqueVectors: true,
  showEquivalentSimple: true,
  showSmallAngleGhost: true,
  showCenterOfMass: true,
};

export interface PhysicalPendulumMetrics {
  shape: RigidBodyShapeId;
  shapeLabel: string;
  sizeLabel: string;
  massKg: number;
  gMS2: number;
  maxPivotM: number;
  pivotDistDM: number;       // d from pivot to CM
  iCmKgM2: number;           // I_cm
  iPivotKgM2: number;        // I = I_cm + m d^2
  eqSimpleLengthM: number;   // l_eq = I / (m d)
  dMinPeriodM: number;       // sqrt(I_cm / m)
  tMinPeriodSec: number;     // 2pi sqrt(2 d_min / g)
  omegaShmRadS: number;      // sqrt(m g d / I)
  periodShmSec: number;      // 2pi sqrt(I / (m g d))
  periodExactSec: number;    // exact nonlinear RK4 period at releaseAngleDeg
  smallAngleTorqueErrPct: number; // |theta - sin(theta)| / theta * 100
  periodDeviationPct: number;     // (T_exact - T_shm) / T_shm * 100
  maxTorqueExactNM: number;  // m g d sin(theta0)
  maxTorqueShmNM: number;    // m g d theta0
  maxAlphaRadS2: number;     // m g d theta0 / I
  icmFormulaText: string;
}

export interface SimpleVsPhysicalMetrics {
  lengthM: number;
  gMS2: number;
  simplePeriodShmSec: number;
  simplePeriodExactSec: number;
  physicalLabel: string;
  physicalEqLengthM: number;
  physicalPeriodShmSec: number;
  physicalPeriodExactSec: number;
  periodRatioPhysToSimple: number; // e.g. sqrt(2/3) = 0.8165 for end-pivoted rod!
  fasterWinner: 'physical' | 'simple' | 'tie';
}

export interface TorsionPendulumMetrics {
  rotor: TorsionRotorId;
  rotorLabel: string;
  iBaseKgM2: number;
  iAddedKgM2: number;
  iTotalKgM2: number;
  torsionK: number;         // N·m/rad
  omegaRadS: number;        // sqrt(k / I)
  periodSec: number;        // 2pi sqrt(I / k)
  frequencyHz: number;
  theta0Rad: number;
  maxTorqueNM: number;      // k * theta0
  maxAlphaRadS2: number;    // (k / I) * theta0
  maxEnergyJ: number;       // 1/2 k theta0^2
  dependsOnGravity: boolean; // false!
  needsSmallAngle: boolean;  // false!
}

export interface PeriodVsPivotPoint {
  dM: number;
  periodSec: number;
  eqLengthM: number;
}

export interface TorqueCurvePoint {
  thetaDeg: number;
  thetaRad: number;
  tauExactNM: number;
  tauLinearNM: number;
}

export interface AngleWaveformPoint {
  tNorm: number;
  tSec: number;
  thetaExactDeg: number;
  thetaShmDeg: number;
  alphaRadS2: number;
}

export interface ExperimentTrialPoint {
  trial: number;
  independentLabel: string;
  independentVal: number;
  measuredPeriodSec: number;
  plotX: number;
  plotY: number;
}

export interface ExperimentAnalysis {
  protocol: ExperimentProtocolId;
  title: string;
  scientificQuestion: string;
  xAxisLabel: string;
  yAxisLabel: string;
  linearEquation: string;
  trials: ExperimentTrialPoint[];
  slope: number;
  intercept: number;
  rSquared: number;
  slopeUnits: string;
  interceptUnits: string;
  extractedName: string;
  extractedValue: number;
  extractedUnits: string;
  trueValue: number;
  percentError: number;
  procedureSteps: string[];
  controlledVariables: string[];
}

export interface InstantPendulumState {
  thetaExactRad: number;
  thetaShmRad: number;
  omegaRadS: number;
  alphaRadS2: number;
  torqueNM: number;
  // For Mode 2 comparison (second oscillator)
  compareThetaRad: number;
}

export interface Shm75ComputedState {
  physical: PhysicalPendulumMetrics;
  compare: SimpleVsPhysicalMetrics;
  torsion: TorsionPendulumMetrics;
  periodVsPivot: PeriodVsPivotPoint[];
  torqueCurve: TorqueCurvePoint[];
  waveform: AngleWaveformPoint[];
  experiment: ExperimentAnalysis;
}

// ---------------------------------------------------------------------------
// RK4 Exact Nonlinear Pendulum Solver (d^2 theta / dt^2 = -w0^2 sin(theta))
// ---------------------------------------------------------------------------

export function integratePendulumPeriod(
  omega0: number,
  theta0Rad: number,
  numSamples = 96,
): {
  exactPeriod: number;
  samples: Array<{ tNorm: number; theta: number; omega: number; alpha: number }>;
} {
  const clamped = Math.max(0.01, Math.min(Math.PI * 0.48, Math.abs(theta0Rad)));
  const tShm = (2 * Math.PI) / Math.max(1e-6, omega0);
  const dtFine = Math.max(tShm / 3600, 1e-4);

  let th = clamped;
  let om = 0;
  let t = 0;
  let tQuarter = tShm / 4;
  const w2 = omega0 * omega0;

  for (let i = 0; i < 25000; i++) {
    const thPrev = th;
    const tPrev = t;

    const k1t = om;
    const k1o = -w2 * Math.sin(th);
    const k2t = om + 0.5 * dtFine * k1o;
    const k2o = -w2 * Math.sin(th + 0.5 * dtFine * k1t);
    const k3t = om + 0.5 * dtFine * k2o;
    const k3o = -w2 * Math.sin(th + 0.5 * dtFine * k2t);
    const k4t = om + dtFine * k3o;
    const k4o = -w2 * Math.sin(th + dtFine * k3t);

    th += (dtFine / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
    om += (dtFine / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
    t += dtFine;

    if (thPrev > 0 && th <= 0) {
      const frac = thPrev / (thPrev - th);
      tQuarter = tPrev + frac * dtFine;
      break;
    }
  }

  const exactPeriod = 4 * tQuarter;
  const dtSample = exactPeriod / numSamples;
  const sub = 6;
  const h = dtSample / sub;

  const samples: Array<{ tNorm: number; theta: number; omega: number; alpha: number }> = [];
  th = clamped;
  om = 0;
  samples.push({ tNorm: 0, theta: th, omega: om, alpha: -w2 * Math.sin(th) });

  for (let s = 1; s <= numSamples; s++) {
    for (let j = 0; j < sub; j++) {
      const k1t = om;
      const k1o = -w2 * Math.sin(th);
      const k2t = om + 0.5 * h * k1o;
      const k2o = -w2 * Math.sin(th + 0.5 * h * k1t);
      const k3t = om + 0.5 * h * k2o;
      const k3o = -w2 * Math.sin(th + 0.5 * h * k2t);
      const k4t = om + h * k3o;
      const k4o = -w2 * Math.sin(th + h * k3t);
      th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
      om += (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
    }
    if (s === numSamples) {
      th = clamped;
      om = 0;
    }
    samples.push({
      tNorm: s / numSamples,
      theta: th,
      omega: om,
      alpha: -w2 * Math.sin(th),
    });
  }

  return { exactPeriod, samples };
}

function getRigidBodyGeometry(shape: RigidBodyShapeId, massKg: number, sizeM: number) {
  if (shape === 'uniform_rod') {
    return {
      shapeLabel: 'Uniform Thin Rod',
      sizeLabel: `L = ${sizeM.toFixed(2)} m`,
      iCm: (1 / 12) * massKg * sizeM * sizeM,
      maxPivotM: 0.5 * sizeM,
      icmFormulaText: 'I_cm = (1/12) m L²',
    };
  }
  if (shape === 'solid_disk') {
    const R = sizeM * 0.55;
    return {
      shapeLabel: 'Solid Uniform Disk',
      sizeLabel: `R = ${R.toFixed(2)} m`,
      iCm: 0.5 * massKg * R * R,
      maxPivotM: R,
      icmFormulaText: 'I_cm = ½ m R²',
    };
  }
  if (shape === 'thin_hoop') {
    const R = sizeM * 0.55;
    return {
      shapeLabel: 'Thin Circular Hoop',
      sizeLabel: `R = ${R.toFixed(2)} m`,
      iCm: massKg * R * R,
      maxPivotM: R,
      icmFormulaText: 'I_cm = m R²',
    };
  }
  const R = sizeM * 0.55;
  return {
    shapeLabel: 'Solid Uniform Sphere',
    sizeLabel: `R = ${R.toFixed(2)} m`,
    iCm: 0.4 * massKg * R * R,
    maxPivotM: R,
    icmFormulaText: 'I_cm = (2/5) m R²',
  };
}

// Deterministic small pseudo-random jitter for optional stopwatch error
const JITTER_OFFSETS = [0.006, -0.008, 0.005, -0.004, 0.007];

export function computeLinearRegression(
  pts: Array<{ x: number; y: number }>,
): { slope: number; intercept: number; rSquared: number } {
  const n = pts.length;
  if (n < 2) {
    return { slope: 0, intercept: pts[0]?.y ?? 0, rSquared: 1 };
  }
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
    sxx += p.x * p.x;
    sxy += p.x * p.y;
  }
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-12) return { slope: 0, intercept: sy / n, rSquared: 1 };
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;

  const meanY = sy / n;
  let ssTot = 0;
  let ssRes = 0;
  for (const p of pts) {
    const pred = slope * p.x + intercept;
    ssTot += (p.y - meanY) ** 2;
    ssRes += (p.y - pred) ** 2;
  }
  const rSquared = ssTot < 1e-12 ? 1 : Math.max(0, 1 - ssRes / ssTot);
  return { slope, intercept, rSquared };
}

/**
 * Evaluate exact instantaneous angular motion at simulation time tSec.
 */
export function evaluateShm75AtTime(
  params: Shm75Params,
  state: Shm75ComputedState,
  tSec: number,
): InstantPendulumState {
  // Mode 3: Torsion Pendulum (exact sinusoidal SHM even at large angles!)
  if (params.mode === 'torsion_pendulum') {
    const tr = state.torsion;
    const th = tr.theta0Rad * Math.cos(tr.omegaRadS * tSec);
    const om = -tr.theta0Rad * tr.omegaRadS * Math.sin(tr.omegaRadS * tSec);
    const tau = -tr.torsionK * th;
    return {
      thetaExactRad: th,
      thetaShmRad: th,
      omegaRadS: om,
      alphaRadS2: tau / tr.iTotalKgM2,
      torqueNM: tau,
      compareThetaRad: th,
    };
  }

  // Mode 2: Simple vs Physical Race
  if (params.mode === 'simple_vs_physical') {
    const theta0 = (params.releaseAngleDeg * Math.PI) / 180;
    const wSimple = (2 * Math.PI) / state.compare.simplePeriodExactSec;
    const wPhys = (2 * Math.PI) / state.compare.physicalPeriodExactSec;
    const thSimple = theta0 * Math.cos(wSimple * tSec);
    const thPhys = theta0 * Math.cos(wPhys * tSec);
    const wShmPhys = (2 * Math.PI) / state.compare.physicalPeriodShmSec;
    return {
      thetaExactRad: thPhys,
      thetaShmRad: theta0 * Math.cos(wShmPhys * tSec),
      omegaRadS: -theta0 * wPhys * Math.sin(wPhys * tSec),
      alphaRadS2: -(wPhys * wPhys) * thPhys,
      torqueNM: -params.massKg * state.compare.gMS2 * (params.compareLengthM * 0.5) * Math.sin(thPhys),
      compareThetaRad: thSimple,
    };
  }

  // Mode 1 (Physical Pendulum) & Mode 4 (Experimental Lab uses active pendulum rig)
  const ph = state.physical;
  const theta0 = (params.releaseAngleDeg * Math.PI) / 180;
  const thetaShmRad = theta0 * Math.cos(ph.omegaShmRadS * tSec);

  // Interpolate exact RK4 waveform
  const wf = state.waveform;
  if (wf.length >= 2) {
    const exactT = ph.periodExactSec;
    const tau = ((tSec % exactT) + exactT) % exactT;
    const u = (tau / exactT) * (wf.length - 1);
    const idx = Math.min(Math.floor(u), wf.length - 2);
    const frac = u - idx;
    const thDeg = wf[idx].thetaExactDeg + (wf[idx + 1].thetaExactDeg - wf[idx].thetaExactDeg) * frac;
    const thRad = (thDeg * Math.PI) / 180;
    const tauNM = -ph.massKg * ph.gMS2 * ph.pivotDistDM * Math.sin(thRad);
    return {
      thetaExactRad: thRad,
      thetaShmRad,
      omegaRadS: -theta0 * ph.omegaShmRadS * Math.sin(ph.omegaShmRadS * tSec),
      alphaRadS2: tauNM / ph.iPivotKgM2,
      torqueNM: tauNM,
      compareThetaRad: thetaShmRad,
    };
  }

  const tauNM = -ph.massKg * ph.gMS2 * ph.pivotDistDM * Math.sin(thetaShmRad);
  return {
    thetaExactRad: thetaShmRad,
    thetaShmRad,
    omegaRadS: -theta0 * ph.omegaShmRadS * Math.sin(ph.omegaShmRadS * tSec),
    alphaRadS2: tauNM / ph.iPivotKgM2,
    torqueNM: tauNM,
    compareThetaRad: thetaShmRad,
  };
}

// ---------------------------------------------------------------------------
// Master Compute Function
// ---------------------------------------------------------------------------

export function computeShm75State(params: Shm75Params): Shm75ComputedState {
  const g = PLANET_GRAVITIES[params.planet].g;
  const m = params.massKg;
  const theta0Rad = (params.releaseAngleDeg * Math.PI) / 180;

  // 1. Physical Pendulum (Mode 1)
  const geom = getRigidBodyGeometry(params.bodyShape, m, params.bodySizeM);
  const d = Math.max(0.08 * geom.maxPivotM, params.pivotFracOfMax * geom.maxPivotM);
  const iCm = geom.iCm;
  const iPivot = iCm + m * d * d;
  const eqLen = iPivot / (m * d);
  const omegaShm = Math.sqrt((m * g * d) / iPivot);
  const periodShm = (2 * Math.PI) / omegaShm;
  const dMin = Math.sqrt(iCm / m);
  const tMin = 2 * Math.PI * Math.sqrt((2 * dMin) / g);

  const rkPhys = integratePendulumPeriod(omegaShm, theta0Rad, 96);
  const periodExact = rkPhys.exactPeriod;
  const smallErrPct =
    theta0Rad > 1e-5 ? (Math.abs(theta0Rad - Math.sin(theta0Rad)) / theta0Rad) * 100 : 0;
  const periodDevPct = ((periodExact - periodShm) / periodShm) * 100;

  const physical: PhysicalPendulumMetrics = {
    shape: params.bodyShape,
    shapeLabel: geom.shapeLabel,
    sizeLabel: geom.sizeLabel,
    massKg: m,
    gMS2: g,
    maxPivotM: geom.maxPivotM,
    pivotDistDM: d,
    iCmKgM2: iCm,
    iPivotKgM2: iPivot,
    eqSimpleLengthM: eqLen,
    dMinPeriodM: dMin,
    tMinPeriodSec: tMin,
    omegaShmRadS: omegaShm,
    periodShmSec: periodShm,
    periodExactSec: periodExact,
    smallAngleTorqueErrPct: smallErrPct,
    periodDeviationPct: periodDevPct,
    maxTorqueExactNM: m * g * d * Math.sin(theta0Rad),
    maxTorqueShmNM: m * g * d * theta0Rad,
    maxAlphaRadS2: (m * g * d * theta0Rad) / iPivot,
    icmFormulaText: geom.icmFormulaText,
  };

  // 2. Simple vs Physical Race (Mode 2)
  const Lcmp = params.compareLengthM;
  const wSimpleCmp = Math.sqrt(g / Lcmp);
  const simpleTShm = (2 * Math.PI) / wSimpleCmp;
  const simpleTExact = integratePendulumPeriod(wSimpleCmp, theta0Rad, 48).exactPeriod;

  let physLabelCmp = 'End-Pivoted Rod (L = ℓ)';
  let physEqLenCmp = (2 / 3) * Lcmp;
  if (params.compareBody === 'rim_hoop') {
    physLabelCmp = 'Rim-Pivoted Hoop (2R = ℓ)';
    physEqLenCmp = Lcmp; // diameter 2R = Lcmp => l_eq = 2R = Lcmp (exact tie!)
  } else if (params.compareBody === 'rim_disk') {
    physLabelCmp = 'Rim-Pivoted Disk (2R = ℓ)';
    physEqLenCmp = 0.75 * Lcmp; // R = Lcmp/2 => l_eq = 3R/2 = 0.75 Lcmp
  }
  const wPhysCmp = Math.sqrt(g / physEqLenCmp);
  const physTShm = (2 * Math.PI) / wPhysCmp;
  const physTExact = integratePendulumPeriod(wPhysCmp, theta0Rad, 48).exactPeriod;
  const ratioPhysToSimp = physTShm / simpleTShm;

  const compare: SimpleVsPhysicalMetrics = {
    lengthM: Lcmp,
    gMS2: g,
    simplePeriodShmSec: simpleTShm,
    simplePeriodExactSec: simpleTExact,
    physicalLabel: physLabelCmp,
    physicalEqLengthM: physEqLenCmp,
    physicalPeriodShmSec: physTShm,
    physicalPeriodExactSec: physTExact,
    periodRatioPhysToSimple: ratioPhysToSimp,
    fasterWinner:
      Math.abs(ratioPhysToSimp - 1) < 1e-4
        ? 'tie'
        : ratioPhysToSimp < 1
          ? 'physical'
          : 'simple',
  };

  // 3. Torsion Pendulum (Mode 3 — EK 7.5.A.4)
  const Mtor = params.rotorMassKg;
  const Rtor = params.rotorRadiusM;
  let iBase = 0.5 * Mtor * Rtor * Rtor;
  let rotorLabel = 'Solid Disk (½MR²)';
  if (params.torsionRotor === 'thin_hoop') {
    iBase = Mtor * Rtor * Rtor;
    rotorLabel = 'Thin Hoop (MR²)';
  } else if (params.torsionRotor === 'uniform_bar') {
    // Bar of total length L = 2R pivoted at center: I = 1/12 M (2R)^2 = 1/3 M R^2
    iBase = (1 / 3) * Mtor * Rtor * Rtor;
    rotorLabel = 'Uniform Bar (1/12 ML²)';
  }
  const rAdd = params.addedRimRadiusFrac * Rtor;
  const iAdded = 2 * params.addedRimMassKg * rAdd * rAdd;
  const iTotTors = iBase + iAdded;
  const kTors = params.torsionConstantK;
  const wTors = Math.sqrt(kTors / iTotTors);
  const tTors = (2 * Math.PI) / wTors;
  const thTorsRad = (params.torsionAngleDeg * Math.PI) / 180;

  const torsion: TorsionPendulumMetrics = {
    rotor: params.torsionRotor,
    rotorLabel,
    iBaseKgM2: iBase,
    iAddedKgM2: iAdded,
    iTotalKgM2: iTotTors,
    torsionK: kTors,
    omegaRadS: wTors,
    periodSec: tTors,
    frequencyHz: 1 / tTors,
    theta0Rad: thTorsRad,
    maxTorqueNM: kTors * thTorsRad,
    maxAlphaRadS2: (kTors * thTorsRad) / iTotTors,
    maxEnergyJ: 0.5 * kTors * thTorsRad * thTorsRad,
    dependsOnGravity: false,
    needsSmallAngle: false,
  };

  // 4. Quantitative Curve 1: Period T(d) vs Pivot Distance d (Mode 1)
  const periodVsPivot: PeriodVsPivotPoint[] = [];
  const dMinScan = 0.12 * geom.maxPivotM;
  const dMaxScan = geom.maxPivotM;
  for (let i = 0; i <= 40; i++) {
    const dVal = dMinScan + ((dMaxScan - dMinScan) * i) / 40;
    const iVal = iCm + m * dVal * dVal;
    const eqL = iVal / (m * dVal);
    periodVsPivot.push({
      dM: dVal,
      periodSec: 2 * Math.PI * Math.sqrt(eqL / g),
      eqLengthM: eqL,
    });
  }

  // 5. Quantitative Curve 2: Restoring Torque τ(θ) vs θ
  const torqueCurve: TorqueCurvePoint[] = [];
  const maxDegPlot = params.mode === 'torsion_pendulum' ? params.torsionAngleDeg : Math.max(25, params.releaseAngleDeg);
  for (let i = 0; i <= 40; i++) {
    const deg = -maxDegPlot + (2 * maxDegPlot * i) / 40;
    const rad = (deg * Math.PI) / 180;
    if (params.mode === 'torsion_pendulum') {
      const tau = -kTors * rad;
      torqueCurve.push({ thetaDeg: deg, thetaRad: rad, tauExactNM: tau, tauLinearNM: tau });
    } else {
      torqueCurve.push({
        thetaDeg: deg,
        thetaRad: rad,
        tauExactNM: -m * g * d * Math.sin(rad),
        tauLinearNM: -m * g * d * rad,
      });
    }
  }

  // 6. Waveform θ(t) over 1 exact period
  const waveform: AngleWaveformPoint[] = rkPhys.samples.map((s) => {
    const tSec = s.tNorm * periodExact;
    return {
      tNorm: s.tNorm,
      tSec,
      thetaExactDeg: (s.theta * 180) / Math.PI,
      thetaShmDeg: params.releaseAngleDeg * Math.cos(omegaShm * tSec),
      alphaRadS2: s.alpha,
    };
  });

  // 7. Mode 4 Experimental Linearization Analysis (Skills 1.B & 3.A)
  const trialCount = Math.max(2, Math.min(5, params.experimentTrialCount));
  let experiment: ExperimentAnalysis;

  if (params.experimentProtocol === 'measure_g_simple') {
    const lengths = [0.4, 0.8, 1.2, 1.6, 2.0].slice(0, trialCount);
    const trials: ExperimentTrialPoint[] = lengths.map((len, idx) => {
      const jitter = params.includeStopwatchJitter ? 1 + JITTER_OFFSETS[idx] : 1;
      const tMeas = 2 * Math.PI * Math.sqrt(len / g) * jitter;
      return {
        trial: idx + 1,
        independentLabel: `ℓ = ${len.toFixed(1)} m`,
        independentVal: len,
        measuredPeriodSec: tMeas,
        plotX: len,
        plotY: tMeas * tMeas,
      };
    });
    const reg = computeLinearRegression(trials.map((tr) => ({ x: tr.plotX, y: tr.plotY })));
    const gExp = reg.slope > 1e-6 ? (4 * Math.PI * Math.PI) / reg.slope : g;
    experiment = {
      protocol: 'measure_g_simple',
      title: 'Measure Local Gravity g (Simple Pendulum)',
      scientificQuestion: 'How can a simple pendulum determine gravitational field strength g via linearized graphing?',
      xAxisLabel: 'String Length ℓ (m)',
      yAxisLabel: 'Period Squared T² (s²)',
      linearEquation: 'T² = (4π² / g) ℓ',
      trials,
      slope: reg.slope,
      intercept: reg.intercept,
      rSquared: reg.rSquared,
      slopeUnits: 's²/m',
      interceptUnits: 's²',
      extractedName: 'g_exp',
      extractedValue: gExp,
      extractedUnits: 'm/s²',
      trueValue: g,
      percentError: (Math.abs(gExp - g) / g) * 100,
      procedureSteps: [
        'Measure length ℓ from pivot to bob center of mass with a meterstick.',
        'Release from small angle θ₀ ≤ 10° so sinθ ≈ θ (EK 7.5.A.2.ii).',
        'Time 10 full oscillations with a photogate/stopwatch and divide by 10 to find T.',
        'Repeat for 5 lengths ℓ; plot T² vs. ℓ and extract g = 4π² / slope.',
      ],
      controlledVariables: ['Small release angle θ₀ ≤ 10°', 'Compact dense bob (point-mass model)', 'Fixed rigid support'],
    };
  } else if (params.experimentProtocol === 'measure_icm_physical') {
    const dList = [0.22, 0.34, 0.46, 0.60, 0.74].map((f) => f * geom.maxPivotM).slice(0, trialCount);
    const trials: ExperimentTrialPoint[] = dList.map((dVal, idx) => {
      const jitter = params.includeStopwatchJitter ? 1 + JITTER_OFFSETS[idx] : 1;
      const iVal = iCm + m * dVal * dVal;
      const tMeas = 2 * Math.PI * Math.sqrt(iVal / (m * g * dVal)) * jitter;
      return {
        trial: idx + 1,
        independentLabel: `d = ${dVal.toFixed(2)} m`,
        independentVal: dVal,
        measuredPeriodSec: tMeas,
        plotX: dVal * dVal,
        plotY: tMeas * tMeas * dVal,
      };
    });
    const reg = computeLinearRegression(trials.map((tr) => ({ x: tr.plotX, y: tr.plotY })));
    // T^2 d = (4pi^2 / g) d^2 + (4pi^2 I_cm) / (m g)
    const iCmExp = (m * g * reg.intercept) / (4 * Math.PI * Math.PI);
    experiment = {
      protocol: 'measure_icm_physical',
      title: 'Measure Unknown I_cm (Physical Pendulum)',
      scientificQuestion: 'How can shifting the pivot distance d determine a rigid body’s unknown I_cm?',
      xAxisLabel: 'Pivot Distance Squared d² (m²)',
      yAxisLabel: 'T² d (s²·m)',
      linearEquation: 'T² d = (4π² / g) d² + (4π² I_cm) / (m g)',
      trials,
      slope: reg.slope,
      intercept: reg.intercept,
      rSquared: reg.rSquared,
      slopeUnits: 's²/m',
      interceptUnits: 's²·m',
      extractedName: 'I_cm,exp',
      extractedValue: iCmExp,
      extractedUnits: 'kg·m²',
      trueValue: iCm,
      percentError: (Math.abs(iCmExp - iCm) / Math.max(1e-6, iCm)) * 100,
      procedureSteps: [
        'Balance rigid body on a knife-edge to locate its Center of Mass (CM) and measure mass m.',
        'Mount pivot pin at 5 distances d from CM; release at small angle θ₀ ≤ 10°.',
        'Measure period T over 10 oscillations for each pivot distance d.',
        'Plot T²d vs. d²; verify slope ≈ 4π²/g and extract I_cm = (m g · y-intercept) / (4π²).',
      ],
      controlledVariables: ['Same rigid body mass m', 'Small angle θ₀ ≤ 10°', 'Low-friction knife-edge/bearing pivot'],
    };
  } else {
    // Measure torsion constant k from T^2 vs I = I_0 + 2 m_add r^2
    const rList = [0.0, 0.25, 0.50, 0.75, 1.0].map((f) => f * Rtor).slice(0, trialCount);
    const mAddFixed = Math.max(0.5, params.addedRimMassKg || 1.0);
    const trials: ExperimentTrialPoint[] = rList.map((rVal, idx) => {
      const jitter = params.includeStopwatchJitter ? 1 + JITTER_OFFSETS[idx] : 1;
      const iVal = iBase + 2 * mAddFixed * rVal * rVal;
      const tMeas = 2 * Math.PI * Math.sqrt(iVal / kTors) * jitter;
      return {
        trial: idx + 1,
        independentLabel: `I = ${iVal.toFixed(2)} kg·m²`,
        independentVal: iVal,
        measuredPeriodSec: tMeas,
        plotX: iVal,
        plotY: tMeas * tMeas,
      };
    });
    const reg = computeLinearRegression(trials.map((tr) => ({ x: tr.plotX, y: tr.plotY })));
    const kExp = reg.slope > 1e-6 ? (4 * Math.PI * Math.PI) / reg.slope : kTors;
    experiment = {
      protocol: 'measure_k_torsion',
      title: 'Measure Wire Torsion Constant k',
      scientificQuestion: 'How can adding known symmetric masses determine a suspension wire’s torsion constant k?',
      xAxisLabel: 'Total Rotational Inertia I (kg·m²)',
      yAxisLabel: 'Period Squared T² (s²)',
      linearEquation: 'T² = (4π² / k) I',
      trials,
      slope: reg.slope,
      intercept: reg.intercept,
      rSquared: reg.rSquared,
      slopeUnits: 's²/(kg·m²)',
      interceptUnits: 's²',
      extractedName: 'k_exp',
      extractedValue: kExp,
      extractedUnits: 'N·m/rad',
      trueValue: kTors,
      percentError: (Math.abs(kExp - kTors) / kTors) * 100,
      procedureSteps: [
        'Suspend the horizontal disk from the wire at its CM so it oscillates purely in the horizontal plane.',
        'Place two symmetric masses at radius r to vary known inertia I = I_disk + 2 m_add r².',
        'Twist through an elastic angle Δθ (even large angles work since Iα = −kΔθ is exact!) and time 10 cycles.',
        'Plot T² vs. I and extract torsion constant k = 4π² / slope.',
      ],
      controlledVariables: ['Fixed wire length & gauge (constant k)', 'Symmetric placement about CM', 'Elastic wire limit'],
    };
  }

  return {
    physical,
    compare,
    torsion,
    periodVsPivot,
    torqueCurve,
    waveform,
    experiment,
  };
}

// ---------------------------------------------------------------------------
// Curated CED Suggested Skill Content (2.A Derivations + 2.B / 3.A / 3.B Checks)
// ---------------------------------------------------------------------------

export interface SymbolicDerivation {
  id: DerivationTopicId;
  title: string;
  cedRef: string;
  steps: Array<{ label: string; math: string; note: string }>;
  finalResult: string;
}

export const SYMBOLIC_DERIVATIONS: Record<DerivationTopicId, SymbolicDerivation> = {
  physical_ode: {
    id: 'physical_ode',
    title: 'Physical Pendulum ODE & Period T_phys',
    cedRef: 'EK 7.5.A.2 & 7.5.A.2.i–iii',
    steps: [
      { label: '1. Gravity Restoring Torque', math: 'τ = −m g d sinθ', note: 'Gravity acts at CM (distance d from pivot).' },
      { label: '2. Rotational 2nd Law', math: 'I α = I (d²θ/dt²) = −m g d sinθ', note: 'Fixed-axis rotation about pivot.' },
      { label: '3. Small-Angle Approximation', math: 'sinθ ≈ θ  ⇒  d²θ/dt² = −(m g d / I) θ', note: 'Matches SHM ODE d²θ/dt² = −ω²θ.' },
      { label: '4. Identify ω and Period', math: 'ω = √(m g d / I)  ⇒  T_phys = 2π √(I / (m g d))', note: 'Valid for small amplitudes.' },
    ],
    finalResult: 'T_phys = 2π √(I / (m g d))',
  },
  simple_special_case: {
    id: 'simple_special_case',
    title: 'Simple Pendulum as Special Case of Physical Pendulum',
    cedRef: 'EK 7.5.A.3',
    steps: [
      { label: '1. Start with General Physical Period', math: 'T_phys = 2π √(I / (m g d))', note: 'Applies to any rigid body.' },
      { label: '2. Point-Mass Idealization', math: 'I = m ℓ²,   d = ℓ', note: 'All mass concentrated at distance ℓ.' },
      { label: '3. Substitute & Cancel m and ℓ', math: 'T_p = 2π √(m ℓ² / (m g ℓ)) = 2π √(ℓ / g)', note: 'Mass cancels completely!' },
    ],
    finalResult: 'T_p = 2π √(ℓ / g)',
  },
  parallel_axis_min: {
    id: 'parallel_axis_min',
    title: 'Parallel-Axis Rod Period & Minimum-Period Pivot d_min',
    cedRef: 'EK 7.5.A.1–2',
    steps: [
      { label: '1. Parallel-Axis Theorem', math: 'I = I_cm + m d²', note: 'For uniform rod: I_cm = (1/12) m L².' },
      { label: '2. End-Pivoted Rod (d = L/2)', math: 'I = (1/3) m L² ⇒ T = 2π √(2L / (3g))', note: 'Shorter period than simple pendulum of length L!' },
      { label: '3. Minimize T²(d) via Calculus', math: 'd/dd [(I_cm/d) + m d] = −I_cm/d² + m = 0', note: 'Set derivative of equivalent length to zero.' },
      { label: '4. Optimal Pivot Distance', math: 'd_min = √(I_cm / m)  (Rod: L / √12 ≈ 0.289 L)', note: 'Moving closer OR farther from CM increases T!' },
    ],
    finalResult: 'd_min = √(I_cm / m),  ℓ_eq,min = 2 d_min',
  },
  torsion_shm: {
    id: 'torsion_shm',
    title: 'Torsion Pendulum SHM Period',
    cedRef: 'EK 7.5.A.4',
    steps: [
      { label: '1. Linear Torsional Restoring Torque', math: 'τ = −k Δθ', note: 'k is wire torsion constant (N·m/rad).' },
      { label: '2. Newton’s 2nd Law for Rotation', math: 'I α = I (d²θ/dt²) = −k Δθ', note: 'No small-angle approximation required!' },
      { label: '3. Match SHM ODE', math: 'd²θ/dt² = −(k / I) Δθ  ⇒  ω = √(k / I)', note: 'Gravity g does not enter the equation.' },
      { label: '4. Torsion Period', math: 'T_tors = 2π √(I / k)', note: 'Works identically in zero-g space!' },
    ],
    finalResult: 'T_tors = 2π √(I / k)',
  },
};

export interface Skill75Question {
  id: string;
  skill: '2.A' | '2.B' | '3.A' | '3.B';
  prompt: string;
  choices: string[];
  correctIndex: number;
  cedRef: string;
  explanation: string;
  applyPreset?: Partial<Shm75Params>;
}

export const SKILL_75_QUESTIONS: Skill75Question[] = [
  // Skill 2.A
  {
    id: 'q2a-hoop-rim',
    skill: '2.A',
    prompt:
      'A thin circular hoop of mass M and radius R (I_cm = MR²) hangs from a nail on its rim (d = R). What is its small-angle period T?',
    choices: ['2π √(R / g)', '2π √(3R / (2g))', '2π √(2R / g)', '2π √(R / (2g))'],
    correctIndex: 2,
    cedRef: 'EK 7.5.A.2',
    explanation:
      'By Parallel-Axis Theorem, I = MR² + MR² = 2MR². Thus T = 2π√(2MR² / (MgR)) = 2π√(2R/g), identical to a simple pendulum of length 2R (its diameter)!',
    applyPreset: { mode: 'physical_pendulum_lab', bodyShape: 'thin_hoop', pivotFracOfMax: 1.0 },
  },
  {
    id: 'q2a-disk-rim',
    skill: '2.A',
    prompt:
      'A uniform solid disk of radius R (I_cm = ½MR²) oscillates about a pin at its outer rim (d = R). What is its equivalent simple-pendulum length ℓ_eq = I/(Md)?',
    choices: ['½ R', 'R', '3/2 R', '2 R'],
    correctIndex: 2,
    cedRef: 'EK 7.5.A.2 & 7.5.A.3',
    explanation:
      'I = ½MR² + MR² = (3/2)MR², so ℓ_eq = I/(MR) = (3/2)R.',
    applyPreset: { mode: 'physical_pendulum_lab', bodyShape: 'solid_disk', pivotFracOfMax: 1.0 },
  },
  // Skill 2.B
  {
    id: 'q2b-rod-period',
    skill: '2.B',
    prompt:
      'A uniform meterstick (L = 1.50 m) pivots at one end on Earth (g = 9.81 m/s²). Using T = 2π√(2L/(3g)), what is its small-angle period?',
    choices: ['1.64 s', '2.01 s', '2.46 s', '3.01 s'],
    correctIndex: 1,
    cedRef: 'EK 7.5.A.2',
    explanation:
      'ℓ_eq = (2/3)(1.50 m) = 1.00 m, so T = 2π√(1.00 / 9.81) = 2.006 s ≈ 2.01 s!',
    applyPreset: { mode: 'physical_pendulum_lab', bodyShape: 'uniform_rod', bodySizeM: 1.5, pivotFracOfMax: 1.0, planet: 'earth' },
  },
  {
    id: 'q2b-torsion-calc',
    skill: '2.B',
    prompt:
      'A horizontal disk of inertia I = 0.25 kg·m² hangs from a wire with torsion constant k = 1.0 N·m/rad. What is its oscillation period T_tors?',
    choices: ['1.57 s', '3.14 s', '6.28 s', '0.50 s'],
    correctIndex: 1,
    cedRef: 'EK 7.5.A.4',
    explanation:
      'T_tors = 2π√(I/k) = 2π√(0.25 / 1.0) = 2π(0.5) = π ≈ 3.14 s.',
    applyPreset: { mode: 'torsion_pendulum', torsionRotor: 'solid_disk', rotorMassKg: 2.0, rotorRadiusM: 0.5, addedRimMassKg: 0, torsionConstantK: 1.0 },
  },
  // Skill 3.A
  {
    id: 'q3a-linearize-icm',
    skill: '3.A',
    prompt:
      'A student varies pivot distance d on a rigid rod and measures period T to determine unknown I_cm from a linear graph. Which quantities should be plotted on the vertical and horizontal axes?',
    choices: [
      'T on vertical vs. d on horizontal',
      'T² d on vertical vs. d² on horizontal',
      'T² on vertical vs. d on horizontal',
      '1/T on vertical vs. m on horizontal',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.5.A.2 & Skill 3.A',
    explanation:
      'Multiplying T² = 4π²(I_cm + md²)/(mgd) by d yields T²d = (4π²/g)d² + (4π²I_cm)/(mg), a straight line in d² whose y-intercept yields I_cm!',
    applyPreset: { mode: 'experimental_lab', experimentProtocol: 'measure_icm_physical' },
  },
  {
    id: 'q3a-error-reduction',
    skill: '3.A',
    prompt:
      'Which experimental modification best reduces systematic deviation from T_p = 2π√(ℓ/g) AND minimizes stopwatch reaction-time uncertainty?',
    choices: [
      'Release from θ₀ = 60° and time a single half-swing.',
      'Release from θ₀ ≤ 10° and time 10 consecutive full periods, then divide by 10.',
      'Double the bob mass while releasing from 45°.',
      'Use a very short string ℓ = 5 cm so T is tiny.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.5.A.2.ii & Skill 3.A',
    explanation:
      'Keeping θ₀ ≤ 10° keeps the small-angle error below 0.5% (7.5.A.2.ii), while timing 10 cycles reduces reaction-time uncertainty per period by a factor of 10.',
    applyPreset: { mode: 'experimental_lab', experimentProtocol: 'measure_g_simple' },
  },
  // Skill 3.B
  {
    id: 'q3b-rod-vs-simple',
    skill: '3.B',
    prompt:
      'A uniform rod of length L pivoted at its top end and a simple pendulum of string length L are released together from 10°. Which returns to vertical first?',
    choices: [
      'The simple pendulum, because all its mass is farther from the pivot.',
      'The uniform rod, because its equivalent length is ℓ_eq = (2/3)L < L.',
      'Both arrive simultaneously because both have total length L.',
      'Whichever has the larger mass m.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.5.A.2 & 7.5.A.3',
    explanation:
      'For the rod, T_rod = 2π√(2L/(3g)) ≈ 0.816 T_p < T_p, because its mass is distributed closer to the pivot (smaller I/(md)), so it oscillates faster!',
    applyPreset: { mode: 'simple_vs_physical', compareBody: 'end_rod', releaseAngleDeg: 10 },
  },
  {
    id: 'q3b-torsion-moon',
    skill: '3.B',
    prompt:
      'Both a physical rod pendulum and a horizontal wire torsion pendulum have T = 2.0 s on Earth. If taken to the Moon (g_Moon ≈ g/6), how do their periods compare?',
    choices: [
      'Both periods increase by √6.',
      'The physical pendulum slows down (T increases by √6), while the torsion pendulum stays at 2.0 s.',
      'The torsion pendulum speeds up while the physical pendulum stays at 2.0 s.',
      'Both stay at 2.0 s because mass did not change.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.5.A.2 & 7.5.A.4',
    explanation:
      'Gravity supplies the restoring torque for the physical pendulum (T ∝ 1/√g), whereas wire elasticity supplies τ = −kΔθ for the torsion pendulum (T = 2π√(I/k), independent of g)!',
    applyPreset: { mode: 'torsion_pendulum', planet: 'moon' },
  },
  {
    id: 'q3b-pivot-near-cm',
    skill: '3.B',
    prompt:
      'As a rigid rod’s pivot pin is moved very close to its center of mass (d → 0), what happens to its oscillation period T_phys?',
    choices: [
      'T_phys approaches zero (infinitely fast oscillation).',
      'T_phys increases without bound (T → ∞) because gravitational restoring torque mgdθ vanishes while I ≈ I_cm stays nonzero.',
      'T_phys remains constant because L did not change.',
      'T_phys decreases until d = 0, where it reaches T_min.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.5.A.2 & 7.5.A.2.i',
    explanation:
      'As d → 0, I → I_cm > 0 while the restoring torque lever arm d → 0, so T_phys = 2π√(I/(mgd)) → ∞.',
    applyPreset: { mode: 'physical_pendulum_lab', bodyShape: 'uniform_rod', pivotFracOfMax: 0.16 },
  },
];
