/**
 * AP Physics C: Mechanics — Unit 7, Topic 7.1: Defining Simple Harmonic Motion (SHM)
 * Pure deterministic physics & pedagogy engine (zero React / Three.js imports).
 *
 * Course Framework V.1 Reference (Page 127):
 * - LO 7.1.A: Describe simple harmonic motion.
 * - EK 7.1.A.1: Simple harmonic motion is a special case of periodic motion.
 * - EK 7.1.A.2: SHM results when the magnitude of the restoring force exerted on an object
 *   is proportional to that object's displacement from its equilibrium position (F_x = -k Δx).
 * - EK 7.1.A.2.i: A restoring force is a force that is exerted in a direction opposite to
 *   the object's displacement from an equilibrium position.
 * - EK 7.1.A.2.ii: An equilibrium position is a location at which the net force exerted on
 *   an object or system is zero.
 * - Suggested Skills: 1.A, 2.C, 3.B, 3.C
 */

export type Shm71Mode =
  | 'periodic_vs_shm'
  | 'equilibrium_shift'
  | 'restoring_anatomy'
  | 'physical_systems_test';

export type ForceLawId =
  | 'linear_shm'
  | 'constant_v'
  | 'cubic_hardening'
  | 'wall_bounce';

export type PhysicalSystemId =
  | 'dual_spring'
  | 'pendulum_angle'
  | 'buoyant_cylinder'
  | 'unstable_hill';

export type LandmarkKey =
  | 'pos_amp'
  | 'pos_half'
  | 'eq_left'
  | 'neg_amp'
  | 'eq_right';

export interface Shm71Params {
  mode: Shm71Mode;
  isPlaying: boolean;
  simSpeed: number;

  // Shared core physical parameters
  massKg: number;       // 0.5 .. 5.0 kg
  stiffnessK: number;   // 10 .. 100 N/m
  amplitudeM: number;   // 0.2 .. 1.4 m

  // Mode 1: Periodic vs. SHM force law selector
  forceLaw: ForceLawId;

  // Mode 2: Equilibrium & Net-Force-Zero lab
  inclineDeg: number;     // 0 (horizontal) .. 90 (vertical)
  externalBiasN: number;  // -15 .. +15 N constant axial force

  // Mode 3: Restoring Force Anatomy & Skill 2.C comparator
  phaseDeg: number;            // 0 .. 360 deg (for scrubbing or snapshot inspection)
  compareLocA: LandmarkKey;
  compareLocB: LandmarkKey;
  scenarioBAmplitudeScale: number; // 0.5 .. 2.0
  scenarioBStiffnessScale: number; // 0.5 .. 2.0

  // Mode 4: Physical Systems SHM Diagnostic
  physicalSystem: PhysicalSystemId;
  secondStiffnessK2: number;      // 10 .. 80 N/m for dual spring
  pendulumAngleDeg: number;       // 5 .. 80 deg
  pendulumLengthM: number;        // 0.6 .. 2.8 m
  buoyAreaM2: number;             // 0.008 .. 0.030 m^2
  hillIsStable: boolean;          // true = stable valley (-kx), false = unstable hilltop (+kx)

  // Visual toggles
  showForceVector: boolean;
  showDisplacementVector: boolean;
  showVelocityVector: boolean;
  showAccelVector: boolean;
  showGhostShm: boolean;
}

export const GRAVITY_G = 9.81; // m/s^2
export const WATER_DENSITY = 1000; // kg/m^3

// Reference length scale for constant-V and cubic laws so F_0 and beta are independent of amplitude A
export const CONSTANT_V_REF_DIST = 0.6; // m -> F_0 = k * 0.6
export const CUBIC_REF_DIST = 0.8;      // m -> beta = k / 0.8^2

export const DEFAULT_SHM71_PARAMS: Shm71Params = {
  mode: 'periodic_vs_shm',
  isPlaying: true,
  simSpeed: 1.0,

  massKg: 2.0,
  stiffnessK: 32,
  amplitudeM: 0.8,

  forceLaw: 'linear_shm',

  inclineDeg: 90,
  externalBiasN: 0,

  phaseDeg: 35,
  compareLocA: 'pos_amp',
  compareLocB: 'eq_left',
  scenarioBAmplitudeScale: 2.0,
  scenarioBStiffnessScale: 1.0,

  physicalSystem: 'pendulum_angle',
  secondStiffnessK2: 24,
  pendulumAngleDeg: 12,
  pendulumLengthM: 1.5,
  buoyAreaM2: 0.015,
  hillIsStable: false,

  showForceVector: true,
  showDisplacementVector: true,
  showVelocityVector: true,
  showAccelVector: true,
  showGhostShm: true,
};

export interface ForceCurvePoint {
  dx: number;
  forceActual: number;
  forceLinearRef: number;
}

export interface WaveformPoint {
  tNorm: number; // 0 .. 1 (one period)
  tSec: number;
  dx: number;
  v: number;
  a: number;
  fNet: number;
  dxShmRef: number;
}

export interface ShmCriteriaAudit {
  isPeriodic: boolean;
  hasEquilibriumZeroNetForce: boolean;
  isRestoringForce: boolean;
  isLinearProportional: boolean;
  isExactShm: boolean;
  isApproximateShm: boolean;
  classificationLabel: string;
  classificationTone: 'emerald' | 'amber' | 'rose' | 'sky';
  rSquaredLinearity: number; // 0..1
  maxLinearErrorPct: number;
  effectiveK: number; // N/m (signed: positive for restoring, negative for unstable)
  periodSec: number | null; // null for unstable runaway
  shmReferencePeriodSec: number;
  amplitudeDependsOnA: string; // e.g. 'Independent (T = const)' | 'Increases (T ∝ √A)' | 'Decreases (T ∝ 1/A)'
  equationDisplay: string;
}

export interface InstantKinematics {
  dx: number;      // displacement from equilibrium (m)
  sActual: number; // coordinate relative to unstretched natural length (m)
  v: number;       // velocity (m/s)
  a: number;       // acceleration (m/s^2)
  fNet: number;    // net axial force (N)
  fSpring: number; // spring / buoyant / tangential component (N)
  fConst: number;  // constant gravity/bias component (N)
  dxShmGhost: number; // reference SHM ghost displacement (m)
  isOppositeDirection: boolean; // F_net * dx <= 0
}

export interface EquilibriumAnalysis {
  inclineDeg: number;
  fGravityParallelN: number;
  fExternalBiasN: number;
  fConstantTotalN: number;
  xNaturalM: number;       // always 0
  xEquilibriumM: number;   // (mg sinθ + F_ext) / k
  fSpringAtEqN: number;    // -fConstantTotalN
  fNetAtEqN: number;       // 0 exactly
  fNetAtNaturalN: number;  // fConstantTotalN
  effectiveK: number;      // k unchanged!
  omegaRadS: number;
  periodSec: number;
  maxDisplacementM: number;
}

export interface LandmarkSnapshot {
  key: LandmarkKey;
  label: string;
  shortLabel: string;
  phaseDeg: number;
  dx: number;
  v: number;
  a: number;
  fNet: number;
  dxSign: '+' | '0' | '−';
  fSign: '+' | '0' | '−';
  vSign: '+' | '0' | '−';
  aSign: '+' | '0' | '−';
}

export interface ScenarioComparisonResult {
  locA: LandmarkSnapshot;
  locB: LandmarkSnapshot;
  ratioAbsDx: string;
  ratioAbsF: string;
  ratioAbsA: string;
  ratioAbsV: string;
  scenarioA: {
    label: string;
    amplitudeM: number;
    kEff: number;
    fMaxN: number;
    aMaxMS2: number;
    vMaxMS: number;
    periodSec: number | null;
  };
  scenarioB: {
    label: string;
    amplitudeM: number;
    kEff: number;
    fMaxN: number;
    aMaxMS2: number;
    vMaxMS: number;
    periodSec: number | null;
  };
  periodRatioBtoA: number | null;
  fMaxRatioBtoA: number;
  aMaxRatioBtoA: number;
}

export interface EvidenceSampleRow {
  dxM: number;
  fNetN: number;
  ratioNegFOverDx: number | null;
  expectedLinearFN: number;
  deviationPct: number;
  opposesDisplacement: boolean;
}

export interface PhysicalSystemDetails {
  systemId: PhysicalSystemId;
  name: string;
  restoringFormula: string;
  effectiveK: number;
  equilibriumDescription: string;
  pendulumAngleDeg: number;
  pendulumSmallAngleErrorPct: number;
  pendulumExactPeriodSec: number;
  pendulumShmPeriodSec: number;
  buoySubmersionEqM: number;
  dualSpringK1: number;
  dualSpringK2: number;
  dualSpringKEff: number;
  hillIsStable: boolean;
}

export interface Shm71ComputedState {
  criteria: ShmCriteriaAudit;
  forceCurve: ForceCurvePoint[];
  waveform: WaveformPoint[];
  equilibrium: EquilibriumAnalysis;
  landmarks: Record<LandmarkKey, LandmarkSnapshot>;
  comparison: ScenarioComparisonResult;
  evidenceRows: EvidenceSampleRow[];
  physicalDetails: PhysicalSystemDetails;
  /** Instantaneous snapshot at params.phaseDeg (used for static tables & scrubbing) */
  snapshotAtPhase: InstantKinematics;
}

// ---------------------------------------------------------------------------
// Exact Force Evaluation Functions
// ---------------------------------------------------------------------------

export function evaluateMode1Force(
  dx: number,
  law: ForceLawId,
  k: number,
  amplitudeM: number,
): number {
  if (law === 'linear_shm') {
    return -k * dx;
  }
  if (law === 'constant_v') {
    const f0 = k * CONSTANT_V_REF_DIST;
    if (Math.abs(dx) < 1e-6) return 0;
    return dx > 0 ? -f0 : f0;
  }
  if (law === 'cubic_hardening') {
    const beta = k / (CUBIC_REF_DIST * CUBIC_REF_DIST);
    return -beta * dx * dx * dx;
  }
  // wall_bounce: zero force inside (-A, A); sharp elastic wall impulse at boundaries
  if (Math.abs(dx) >= amplitudeM * 0.995) {
    const wallImpulseDisplay = k * amplitudeM * 1.45;
    return dx > 0 ? -wallImpulseDisplay : wallImpulseDisplay;
  }
  return 0;
}

/**
 * Exact complete elliptic integral K(1/sqrt(2)) * 4 = 7.416298709205487
 * Exact period of pure cubic oscillator m x'' = -beta x^3 with amplitude A:
 * T = 7.4162987092 / (A * sqrt(beta / m))
 */
export const CUBIC_PERIOD_CONSTANT = 7.416298709205487;

export function computeMode1Period(
  law: ForceLawId,
  m: number,
  k: number,
  A: number,
): number {
  if (law === 'linear_shm') {
    return 2 * Math.PI * Math.sqrt(m / k);
  }
  if (law === 'constant_v') {
    const f0 = k * CONSTANT_V_REF_DIST;
    const a0 = f0 / m;
    return 4 * Math.sqrt((2 * A) / a0);
  }
  if (law === 'cubic_hardening') {
    const beta = k / (CUBIC_REF_DIST * CUBIC_REF_DIST);
    return CUBIC_PERIOD_CONSTANT / (A * Math.sqrt(beta / m));
  }
  // wall_bounce: constant launch speed v0 = sqrt(k/m) * 0.8 (independent of A)
  const v0 = Math.sqrt(k / m) * 0.8;
  return (4 * A) / v0;
}

/**
 * High-accuracy RK4 integrator for one full period of any symmetric 1D oscillator
 * released from rest at x(0) = +A, v(0) = 0.
 */
function integrateSymmetricOscillatorPeriod(
  A: number,
  periodEstimate: number,
  accelFn: (x: number) => number,
  numSamples: number,
): { exactPeriod: number; samples: Array<{ tNorm: number; x: number; v: number; a: number }> } {
  // First find exact quarter-period (first zero crossing of x from +A to 0) using fine RK4
  const dtFine = Math.max(periodEstimate / 4000, 1e-4);
  let x = A;
  let v = 0;
  let t = 0;
  let tQuarter = periodEstimate / 4;
  const maxSteps = 25000;

  for (let i = 0; i < maxSteps; i++) {
    const xPrev = x;
    const tPrev = t;

    const k1x = v;
    const k1v = accelFn(x);

    const k2x = v + 0.5 * dtFine * k1v;
    const k2v = accelFn(x + 0.5 * dtFine * k1x);

    const k3x = v + 0.5 * dtFine * k2v;
    const k3v = accelFn(x + 0.5 * dtFine * k2x);

    const k4x = v + dtFine * k3v;
    const k4v = accelFn(x + dtFine * k3x);

    x += (dtFine / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (dtFine / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    t += dtFine;

    if (xPrev > 0 && x <= 0) {
      const frac = xPrev / (xPrev - x);
      tQuarter = tPrev + frac * dtFine;
      break;
    }
  }

  const exactPeriod = 4 * tQuarter;

  // Now integrate cleanly over exactly 1 period with numSamples + 1 points
  const dtSample = exactPeriod / numSamples;
  const subSteps = 8;
  const h = dtSample / subSteps;

  const samples: Array<{ tNorm: number; x: number; v: number; a: number }> = [];
  x = A;
  v = 0;
  samples.push({ tNorm: 0, x, v, a: accelFn(x) });

  for (let s = 1; s <= numSamples; s++) {
    for (let j = 0; j < subSteps; j++) {
      const k1x = v;
      const k1v = accelFn(x);
      const k2x = v + 0.5 * h * k1v;
      const k2v = accelFn(x + 0.5 * h * k1x);
      const k3x = v + 0.5 * h * k2v;
      const k3v = accelFn(x + 0.5 * h * k2x);
      const k4x = v + h * k3v;
      const k4v = accelFn(x + h * k3x);
      x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    }
    if (s === numSamples) {
      x = A;
      v = 0;
    }
    samples.push({
      tNorm: s / numSamples,
      x,
      v,
      a: accelFn(x),
    });
  }

  return { exactPeriod, samples };
}

/**
 * Compute exact period of a simple pendulum released from angle theta0Rad.
 */
export function computeExactPendulumPeriod(lengthM: number, theta0Rad: number): number {
  const shmT = 2 * Math.PI * Math.sqrt(lengthM / GRAVITY_G);
  const clamped = Math.max(0.01, Math.min(Math.PI * 0.49, Math.abs(theta0Rad)));
  const { exactPeriod } = integrateSymmetricOscillatorPeriod(
    clamped,
    shmT * (1 + (clamped * clamped) / 16),
    (theta) => -(GRAVITY_G / lengthM) * Math.sin(theta),
    64,
  );
  return exactPeriod;
}

/**
 * Evaluate exact instantaneous kinematics at simulation time tSec for the current parameters.
 * Used both by the 3D viewport animation loop and static phase inspection.
 */
export function evaluateShm71AtTime(
  params: Shm71Params,
  tSec: number,
  precomputedWaveform?: WaveformPoint[],
): InstantKinematics {
  const m = params.massKg;
  const k = params.stiffnessK;
  const A = params.amplitudeM;
  const omegaShm = Math.sqrt(k / m);

  // Mode 2: Equilibrium shift (always exact SHM about x_eq!)
  if (params.mode === 'equilibrium_shift') {
    const rad = (params.inclineDeg * Math.PI) / 180;
    const fConst = m * GRAVITY_G * Math.sin(rad) + params.externalBiasN;
    const xEq = fConst / k;
    const dx = A * Math.cos(omegaShm * tSec);
    const v = -A * omegaShm * Math.sin(omegaShm * tSec);
    const fNet = -k * dx;
    const a = fNet / m;
    const sActual = xEq + dx;
    const fSpring = -k * sActual;
    return {
      dx,
      sActual,
      v,
      a,
      fNet,
      fSpring,
      fConst,
      dxShmGhost: dx,
      isOppositeDirection: dx * fNet <= 1e-9,
    };
  }

  // Mode 3: Restoring anatomy (exact horizontal SHM)
  if (params.mode === 'restoring_anatomy') {
    const dx = A * Math.cos(omegaShm * tSec);
    const v = -A * omegaShm * Math.sin(omegaShm * tSec);
    const fNet = -k * dx;
    const a = fNet / m;
    return {
      dx,
      sActual: dx,
      v,
      a,
      fNet,
      fSpring: fNet,
      fConst: 0,
      dxShmGhost: dx,
      isOppositeDirection: dx * fNet <= 1e-9,
    };
  }

  // Mode 4: Physical Systems Test
  if (params.mode === 'physical_systems_test') {
    if (params.physicalSystem === 'dual_spring') {
      const kEff = k + params.secondStiffnessK2;
      const w = Math.sqrt(kEff / m);
      const dx = A * Math.cos(w * tSec);
      const v = -A * w * Math.sin(w * tSec);
      const fNet = -kEff * dx;
      return {
        dx,
        sActual: dx,
        v,
        a: fNet / m,
        fNet,
        fSpring: fNet,
        fConst: 0,
        dxShmGhost: dx,
        isOppositeDirection: dx * fNet <= 1e-9,
      };
    }

    if (params.physicalSystem === 'buoyant_cylinder') {
      const kEff = WATER_DENSITY * GRAVITY_G * params.buoyAreaM2;
      const w = Math.sqrt(kEff / m);
      const buoyAmp = Math.min(A * 0.35, 0.35);
      const dx = buoyAmp * Math.cos(w * tSec);
      const v = -buoyAmp * w * Math.sin(w * tSec);
      const fNet = -kEff * dx;
      return {
        dx,
        sActual: dx,
        v,
        a: fNet / m,
        fNet,
        fSpring: fNet + m * GRAVITY_G,
        fConst: -m * GRAVITY_G,
        dxShmGhost: dx,
        isOppositeDirection: dx * fNet <= 1e-9,
      };
    }

    if (params.physicalSystem === 'unstable_hill') {
      if (params.hillIsStable) {
        const dx = A * Math.cos(omegaShm * tSec);
        const v = -A * omegaShm * Math.sin(omegaShm * tSec);
        const fNet = -k * dx;
        return {
          dx,
          sActual: dx,
          v,
          a: fNet / m,
          fNet,
          fSpring: fNet,
          fConst: 0,
          dxShmGhost: dx,
          isOppositeDirection: dx * fNet <= 1e-9,
        };
      }
      // Unstable hilltop: F = +k * dx (same direction as displacement!).
      // Release from tiny nudge dx0 = 0.08 m, repeat cleanly every cycle so user sees runaway divergence!
      const dx0 = 0.08;
      const maxX = Math.max(A, 1.0);
      const tRunaway = Math.acosh(maxX / dx0) / omegaShm;
      const cycle = tRunaway + 0.55; // brief pause at edge before reset
      const tau = ((tSec % cycle) + cycle) % cycle;
      const tEff = Math.min(tau, tRunaway);
      const dx = dx0 * Math.cosh(omegaShm * tEff);
      const v = tau <= tRunaway ? dx0 * omegaShm * Math.sinh(omegaShm * tEff) : 0;
      const fNet = +k * dx; // ANTI-restoring!
      const a = fNet / m;
      return {
        dx,
        sActual: dx,
        v,
        a,
        fNet,
        fSpring: fNet,
        fConst: 0,
        dxShmGhost: A * Math.cos(omegaShm * tSec),
        isOppositeDirection: dx * fNet <= 1e-9, // FALSE for dx > 0!
      };
    }

    // pendulum_angle: interpolate from exact RK4 waveform (stores arc displacement s = L * theta)
    const L = params.pendulumLengthM;
    const theta0 = (params.pendulumAngleDeg * Math.PI) / 180;
    const wShm = Math.sqrt(GRAVITY_G / L);
    const sAmp = L * theta0;
    const dxShmGhost = sAmp * Math.cos(wShm * tSec);

    if (precomputedWaveform && precomputedWaveform.length >= 2) {
      const exactT = precomputedWaveform[precomputedWaveform.length - 1].tSec;
      const tau = ((tSec % exactT) + exactT) % exactT;
      const u = (tau / exactT) * (precomputedWaveform.length - 1);
      const idx = Math.min(Math.floor(u), precomputedWaveform.length - 2);
      const frac = u - idx;
      const p0 = precomputedWaveform[idx];
      const p1 = precomputedWaveform[idx + 1];
      const dx = p0.dx + (p1.dx - p0.dx) * frac;
      const v = p0.v + (p1.v - p0.v) * frac;
      const theta = dx / L;
      const fNet = -m * GRAVITY_G * Math.sin(theta);
      return {
        dx,
        sActual: dx,
        v,
        a: fNet / m,
        fNet,
        fSpring: fNet,
        fConst: 0,
        dxShmGhost,
        isOppositeDirection: dx * fNet <= 1e-9,
      };
    }
    const theta = theta0 * Math.cos(wShm * tSec);
    const dx = L * theta;
    const fNet = -m * GRAVITY_G * Math.sin(theta);
    return {
      dx,
      sActual: dx,
      v: -L * theta0 * wShm * Math.sin(wShm * tSec),
      a: fNet / m,
      fNet,
      fSpring: fNet,
      fConst: 0,
      dxShmGhost,
      isOppositeDirection: dx * fNet <= 1e-9,
    };
  }

  // Mode 1: Periodic vs. SHM Force Laws
  const dxShmGhost = A * Math.cos(omegaShm * tSec);
  const law = params.forceLaw;

  if (law === 'linear_shm') {
    const dx = dxShmGhost;
    const v = -A * omegaShm * Math.sin(omegaShm * tSec);
    const fNet = -k * dx;
    return {
      dx,
      sActual: dx,
      v,
      a: fNet / m,
      fNet,
      fSpring: fNet,
      fConst: 0,
      dxShmGhost,
      isOppositeDirection: dx * fNet <= 1e-9,
    };
  }

  if (law === 'constant_v') {
    const f0 = k * CONSTANT_V_REF_DIST;
    const a0 = f0 / m;
    const T = computeMode1Period('constant_v', m, k, A);
    const tq = T / 4;
    const tau = ((tSec % T) + T) % T;
    const vPeak = a0 * tq;
    let dx = 0;
    let v = 0;
    let a = 0;

    if (tau < tq) {
      dx = A - 0.5 * a0 * tau * tau;
      v = -a0 * tau;
      a = -a0;
    } else if (tau < 2 * tq) {
      const u = tau - tq;
      dx = -vPeak * u + 0.5 * a0 * u * u;
      v = -vPeak + a0 * u;
      a = a0;
    } else if (tau < 3 * tq) {
      const u = tau - 2 * tq;
      dx = -A + 0.5 * a0 * u * u;
      v = a0 * u;
      a = a0;
    } else {
      const u = tau - 3 * tq;
      dx = vPeak * u - 0.5 * a0 * u * u;
      v = vPeak - a0 * u;
      a = -a0;
    }
    const fNet = m * a;
    return {
      dx,
      sActual: dx,
      v,
      a,
      fNet,
      fSpring: fNet,
      fConst: 0,
      dxShmGhost,
      isOppositeDirection: dx * fNet <= 1e-9,
    };
  }

  if (law === 'wall_bounce') {
    const v0 = Math.sqrt(k / m) * 0.8;
    const T = (4 * A) / v0;
    const halfT = T / 2;
    const tau = ((tSec % T) + T) % T;
    let dx = 0;
    let v = 0;
    if (tau < halfT) {
      dx = A - v0 * tau;
      v = -v0;
    } else {
      dx = -A + v0 * (tau - halfT);
      v = v0;
    }
    const nearWall = Math.abs(dx) >= A * 0.96;
    const fNet = nearWall ? (dx > 0 ? -k * A * 1.45 : k * A * 1.45) : 0;
    return {
      dx,
      sActual: dx,
      v,
      a: fNet / m,
      fNet,
      fSpring: fNet,
      fConst: 0,
      dxShmGhost,
      isOppositeDirection: dx * fNet <= 1e-9,
    };
  }

  // cubic_hardening: interpolate exact RK4 waveform
  if (precomputedWaveform && precomputedWaveform.length >= 2) {
    const exactT = precomputedWaveform[precomputedWaveform.length - 1].tSec;
    const tau = ((tSec % exactT) + exactT) % exactT;
    const u = (tau / exactT) * (precomputedWaveform.length - 1);
    const idx = Math.min(Math.floor(u), precomputedWaveform.length - 2);
    const frac = u - idx;
    const p0 = precomputedWaveform[idx];
    const p1 = precomputedWaveform[idx + 1];
    const dx = p0.dx + (p1.dx - p0.dx) * frac;
    const v = p0.v + (p1.v - p0.v) * frac;
    const beta = k / (CUBIC_REF_DIST * CUBIC_REF_DIST);
    const fNet = -beta * dx * dx * dx;
    return {
      dx,
      sActual: dx,
      v,
      a: fNet / m,
      fNet,
      fSpring: fNet,
      fConst: 0,
      dxShmGhost,
      isOppositeDirection: dx * fNet <= 1e-9,
    };
  }

  return {
    dx: dxShmGhost,
    sActual: dxShmGhost,
    v: -A * omegaShm * Math.sin(omegaShm * tSec),
    a: -(k / m) * dxShmGhost,
    fNet: -k * dxShmGhost,
    fSpring: -k * dxShmGhost,
    fConst: 0,
    dxShmGhost,
    isOppositeDirection: true,
  };
}

// ---------------------------------------------------------------------------
// Linearity R^2 Computation Helper
// ---------------------------------------------------------------------------

function computeLinearityMetrics(
  points: ForceCurvePoint[],
  refSlopeK: number,
): { rSquared: number; maxErrorPct: number } {
  if (points.length === 0) return { rSquared: 1, maxErrorPct: 0 };

  // Compute R^2 against ideal linear restoring model F_pred = -refSlopeK * dx (with refSlopeK > 0)
  const meanY = points.reduce((acc, p) => acc + p.forceActual, 0) / points.length;
  let ssTot = 0;
  let ssRes = 0;
  let maxErr = 0;
  const maxRefMag = Math.max(
    1e-6,
    ...points.map((p) => Math.abs(-refSlopeK * p.dx)),
  );

  for (const p of points) {
    const fPred = -refSlopeK * p.dx;
    ssTot += (p.forceActual - meanY) ** 2;
    ssRes += (p.forceActual - fPred) ** 2;
    const errPct = (Math.abs(p.forceActual - fPred) / maxRefMag) * 100;
    if (errPct > maxErr) maxErr = errPct;
  }

  const r2 = ssTot < 1e-9 ? 0 : Math.max(0, 1 - ssRes / ssTot);
  return {
    rSquared: r2,
    maxErrorPct: Math.min(200, maxErr),
  };
}

function getSignChar(val: number): '+' | '0' | '−' {
  if (Math.abs(val) < 1e-4) return '0';
  return val > 0 ? '+' : '−';
}

function formatRatio(num: number, den: number): string {
  const a = Math.abs(num);
  const b = Math.abs(den);
  if (a < 1e-4 && b < 1e-4) return 'Both 0';
  if (b < 1e-4) return '∞ (B = 0)';
  if (a < 1e-4) return '0 (A = 0)';
  return `${(a / b).toFixed(2)}×`;
}

// ---------------------------------------------------------------------------
// Main Master Computation Entry Point
// ---------------------------------------------------------------------------

export function computeShm71State(params: Shm71Params): Shm71ComputedState {
  const m = params.massKg;
  const k = params.stiffnessK;
  const A = params.amplitudeM;
  const shmRefT = 2 * Math.PI * Math.sqrt(m / k);

  // 1. Equilibrium analysis (Mode 2 always calculated for reference)
  const inclineRad = (params.inclineDeg * Math.PI) / 180;
  const fGravityParallelN = m * GRAVITY_G * Math.sin(inclineRad);
  const fConstantTotalN = fGravityParallelN + params.externalBiasN;
  const xEquilibriumM = fConstantTotalN / k;

  const equilibrium: EquilibriumAnalysis = {
    inclineDeg: params.inclineDeg,
    fGravityParallelN,
    fExternalBiasN: params.externalBiasN,
    fConstantTotalN,
    xNaturalM: 0,
    xEquilibriumM,
    fSpringAtEqN: -fConstantTotalN,
    fNetAtEqN: 0,
    fNetAtNaturalN: fConstantTotalN,
    effectiveK: k,
    omegaRadS: Math.sqrt(k / m),
    periodSec: shmRefT,
    maxDisplacementM: A,
  };

  // 2. Physical System details (Mode 4)
  const theta0Rad = (params.pendulumAngleDeg * Math.PI) / 180;
  const pendSmallErrPct =
    theta0Rad > 1e-5 ? (Math.abs(theta0Rad - Math.sin(theta0Rad)) / theta0Rad) * 100 : 0;
  const pendShmT = 2 * Math.PI * Math.sqrt(params.pendulumLengthM / GRAVITY_G);
  const pendExactT = computeExactPendulumPeriod(params.pendulumLengthM, theta0Rad);
  const buoyKEff = WATER_DENSITY * GRAVITY_G * params.buoyAreaM2;
  const buoySubmersionEqM = m / (WATER_DENSITY * params.buoyAreaM2);
  const dualKEff = k + params.secondStiffnessK2;

  const physicalDetails: PhysicalSystemDetails = {
    systemId: params.physicalSystem,
    name:
      params.physicalSystem === 'dual_spring'
        ? 'Opposing Dual Springs'
        : params.physicalSystem === 'pendulum_angle'
          ? 'Simple Pendulum (Small vs. Large θ)'
          : params.physicalSystem === 'buoyant_cylinder'
            ? 'Floating Buoyant Cylinder'
            : params.hillIsStable
              ? 'Stable Parabolic Valley'
              : 'Unstable Inverted Hilltop',
    restoringFormula:
      params.physicalSystem === 'dual_spring'
        ? `F_x = −(k₁ + k₂)Δx = −${dualKEff.toFixed(0)} Δx`
        : params.physicalSystem === 'pendulum_angle'
          ? 'F_t = −mg sin(s/L) ≈ −(mg/L) s'
          : params.physicalSystem === 'buoyant_cylinder'
            ? `F_y = −(ρgA)Δy = −${buoyKEff.toFixed(1)} Δy`
            : params.hillIsStable
              ? `F_x = −k Δx = −${k.toFixed(0)} Δx`
              : `F_x = +k Δx = +${k.toFixed(0)} Δx (NOT restoring!)`,
    effectiveK:
      params.physicalSystem === 'dual_spring'
        ? dualKEff
        : params.physicalSystem === 'pendulum_angle'
          ? (m * GRAVITY_G) / params.pendulumLengthM
          : params.physicalSystem === 'buoyant_cylinder'
            ? buoyKEff
            : params.hillIsStable
              ? k
              : -k,
    equilibriumDescription:
      params.physicalSystem === 'dual_spring'
        ? 'Center point where left and right spring forces cancel (ΣF = 0).'
        : params.physicalSystem === 'pendulum_angle'
          ? 'Lowest point θ = 0° where tension balances weight (F_t = 0).'
          : params.physicalSystem === 'buoyant_cylinder'
            ? `Submerged depth h_eq = ${(buoySubmersionEqM * 100).toFixed(1)} cm where F_buoy = mg.`
            : 'Apex/trough at Δx = 0 where slope is zero (ΣF = 0).',
    pendulumAngleDeg: params.pendulumAngleDeg,
    pendulumSmallAngleErrorPct: pendSmallErrPct,
    pendulumExactPeriodSec: pendExactT,
    pendulumShmPeriodSec: pendShmT,
    buoySubmersionEqM,
    dualSpringK1: k,
    dualSpringK2: params.secondStiffnessK2,
    dualSpringKEff: dualKEff,
    hillIsStable: params.hillIsStable,
  };

  // 3. Determine active effective stiffness, force evaluator, plot span, and waveform
  let activeSpanM = A;
  let refPositiveK = k;
  let actualForceAtDx = (dx: number): number => -k * dx;

  if (params.mode === 'periodic_vs_shm') {
    activeSpanM = A;
    refPositiveK = k;
    actualForceAtDx = (dx: number) => evaluateMode1Force(dx, params.forceLaw, k, A);
  } else if (params.mode === 'equilibrium_shift' || params.mode === 'restoring_anatomy') {
    activeSpanM = A;
    refPositiveK = k;
    actualForceAtDx = (dx: number) => -k * dx;
  } else {
    // Mode 4: physical_systems_test
    if (params.physicalSystem === 'dual_spring') {
      activeSpanM = A;
      refPositiveK = dualKEff;
      actualForceAtDx = (dx: number) => -dualKEff * dx;
    } else if (params.physicalSystem === 'pendulum_angle') {
      activeSpanM = params.pendulumLengthM * theta0Rad;
      refPositiveK = (m * GRAVITY_G) / params.pendulumLengthM;
      actualForceAtDx = (s: number) => -m * GRAVITY_G * Math.sin(s / params.pendulumLengthM);
    } else if (params.physicalSystem === 'buoyant_cylinder') {
      activeSpanM = Math.min(A * 0.35, 0.35);
      refPositiveK = buoyKEff;
      actualForceAtDx = (dy: number) => -buoyKEff * dy;
    } else {
      activeSpanM = A;
      refPositiveK = k;
      actualForceAtDx = (dx: number) => (params.hillIsStable ? -k * dx : +k * dx);
    }
  }

  // 4. Build Force vs Displacement curve (49 points from -span to +span)
  const forceCurve: ForceCurvePoint[] = [];
  const curveSteps = 48;
  for (let i = 0; i <= curveSteps; i++) {
    const frac = -1 + (2 * i) / curveSteps;
    const dx = frac * activeSpanM;
    forceCurve.push({
      dx,
      forceActual: actualForceAtDx(dx),
      forceLinearRef: -refPositiveK * dx,
    });
  }

  // Exclude boundary impulse ticks for wall_bounce R^2 evaluation (inside interval F = 0)
  const curveForFit =
    params.mode === 'periodic_vs_shm' && params.forceLaw === 'wall_bounce'
      ? forceCurve.filter((p) => Math.abs(p.dx) < activeSpanM * 0.95)
      : forceCurve;
  const { rSquared, maxErrorPct } = computeLinearityMetrics(curveForFit, refPositiveK);

  // 5. Build 1-period waveform (96 steps)
  const waveSteps = 96;
  const waveform: WaveformPoint[] = [];
  let activePeriodSec: number | null = shmRefT;
  let activeShmRefPeriodSec = shmRefT;

  if (params.mode === 'periodic_vs_shm' && params.forceLaw === 'cubic_hardening') {
    const beta = k / (CUBIC_REF_DIST * CUBIC_REF_DIST);
    const estT = computeMode1Period('cubic_hardening', m, k, A);
    const rk = integrateSymmetricOscillatorPeriod(
      A,
      estT,
      (x) => -(beta / m) * x * x * x,
      waveSteps,
    );
    activePeriodSec = rk.exactPeriod;
    activeShmRefPeriodSec = shmRefT;
    const wRef = (2 * Math.PI) / shmRefT;
    for (const pt of rk.samples) {
      const tSec = pt.tNorm * rk.exactPeriod;
      waveform.push({
        tNorm: pt.tNorm,
        tSec,
        dx: pt.x,
        v: pt.v,
        a: pt.a,
        fNet: m * pt.a,
        dxShmRef: A * Math.cos(wRef * tSec),
      });
    }
  } else if (params.mode === 'physical_systems_test' && params.physicalSystem === 'pendulum_angle') {
    const L = params.pendulumLengthM;
    const rk = integrateSymmetricOscillatorPeriod(
      theta0Rad,
      pendExactT,
      (theta) => -(GRAVITY_G / L) * Math.sin(theta),
      waveSteps,
    );
    activePeriodSec = rk.exactPeriod;
    activeShmRefPeriodSec = pendShmT;
    const wShm = Math.sqrt(GRAVITY_G / L);
    for (const pt of rk.samples) {
      const tSec = pt.tNorm * rk.exactPeriod;
      const s = L * pt.x;
      const v = L * pt.v;
      const a = L * pt.a;
      waveform.push({
        tNorm: pt.tNorm,
        tSec,
        dx: s,
        v,
        a,
        fNet: m * a,
        dxShmRef: L * theta0Rad * Math.cos(wShm * tSec),
      });
    }
  } else if (
    params.mode === 'physical_systems_test' &&
    params.physicalSystem === 'unstable_hill' &&
    !params.hillIsStable
  ) {
    activePeriodSec = null;
    activeShmRefPeriodSec = shmRefT;
    const dx0 = 0.08;
    const omega = Math.sqrt(k / m);
    const maxX = Math.max(A, 1.0);
    const tRunaway = Math.acosh(maxX / dx0) / omega;
    for (let i = 0; i <= waveSteps; i++) {
      const tNorm = i / waveSteps;
      const tSec = tNorm * tRunaway;
      const dx = dx0 * Math.cosh(omega * tSec);
      const v = dx0 * omega * Math.sinh(omega * tSec);
      const fNet = +k * dx;
      waveform.push({
        tNorm,
        tSec,
        dx,
        v,
        a: fNet / m,
        fNet,
        dxShmRef: A * Math.cos(omega * tSec),
      });
    }
  } else {
    // Closed-form exact periodic modes
    if (params.mode === 'periodic_vs_shm') {
      activePeriodSec = computeMode1Period(params.forceLaw, m, k, A);
      activeShmRefPeriodSec = shmRefT;
    } else if (params.mode === 'physical_systems_test' && params.physicalSystem === 'dual_spring') {
      activePeriodSec = 2 * Math.PI * Math.sqrt(m / dualKEff);
      activeShmRefPeriodSec = activePeriodSec;
    } else if (params.mode === 'physical_systems_test' && params.physicalSystem === 'buoyant_cylinder') {
      activePeriodSec = 2 * Math.PI * Math.sqrt(m / buoyKEff);
      activeShmRefPeriodSec = activePeriodSec;
    } else {
      activePeriodSec = shmRefT;
      activeShmRefPeriodSec = shmRefT;
    }

    for (let i = 0; i <= waveSteps; i++) {
      const tNorm = i / waveSteps;
      const tSec = tNorm * activePeriodSec;
      const inst = evaluateShm71AtTime(params, tSec);
      waveform.push({
        tNorm,
        tSec,
        dx: inst.dx,
        v: inst.v,
        a: inst.a,
        fNet: inst.fNet,
        dxShmRef: inst.dxShmGhost,
      });
    }
  }

  // 6. Build SHM Criteria Audit (directly mapping EK 7.1.A.1, 7.1.A.2, 7.1.A.2.i, 7.1.A.2.ii)
  let criteria: ShmCriteriaAudit;
  if (params.mode === 'periodic_vs_shm') {
    if (params.forceLaw === 'linear_shm') {
      criteria = {
        isPeriodic: true,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: true,
        isLinearProportional: true,
        isExactShm: true,
        isApproximateShm: false,
        classificationLabel: 'Exact SHM (F_x = −k Δx)',
        classificationTone: 'emerald',
        rSquaredLinearity: 1,
        maxLinearErrorPct: 0,
        effectiveK: k,
        periodSec: activePeriodSec,
        shmReferencePeriodSec: activeShmRefPeriodSec,
        amplitudeDependsOnA: 'Independent of A (T = 2π√(m/k))',
        equationDisplay: `F_x = −${k.toFixed(0)} Δx`,
      };
    } else if (params.forceLaw === 'constant_v') {
      const f0 = k * CONSTANT_V_REF_DIST;
      criteria = {
        isPeriodic: true,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: true,
        isLinearProportional: false,
        isExactShm: false,
        isApproximateShm: false,
        classificationLabel: 'Periodic, NOT SHM (Constant |F|)',
        classificationTone: 'amber',
        rSquaredLinearity: rSquared,
        maxLinearErrorPct: maxErrorPct,
        effectiveK: 0,
        periodSec: activePeriodSec,
        shmReferencePeriodSec: activeShmRefPeriodSec,
        amplitudeDependsOnA: 'Grows with A (T ∝ √A)',
        equationDisplay: `F_x = −${f0.toFixed(1)} sgn(Δx)`,
      };
    } else if (params.forceLaw === 'cubic_hardening') {
      const beta = k / (CUBIC_REF_DIST * CUBIC_REF_DIST);
      criteria = {
        isPeriodic: true,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: true,
        isLinearProportional: false,
        isExactShm: false,
        isApproximateShm: false,
        classificationLabel: 'Periodic, NOT SHM (Cubic F ∝ −Δx³)',
        classificationTone: 'amber',
        rSquaredLinearity: rSquared,
        maxLinearErrorPct: maxErrorPct,
        effectiveK: 0,
        periodSec: activePeriodSec,
        shmReferencePeriodSec: activeShmRefPeriodSec,
        amplitudeDependsOnA: 'Shrinks with A (T ∝ 1/A)',
        equationDisplay: `F_x = −${beta.toFixed(1)} (Δx)³`,
      };
    } else {
      criteria = {
        isPeriodic: true,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: false,
        isLinearProportional: false,
        isExactShm: false,
        isApproximateShm: false,
        classificationLabel: 'Periodic, NOT SHM (Free-Glide + Walls)',
        classificationTone: 'rose',
        rSquaredLinearity: 0,
        maxLinearErrorPct: 100,
        effectiveK: 0,
        periodSec: activePeriodSec,
        shmReferencePeriodSec: activeShmRefPeriodSec,
        amplitudeDependsOnA: 'Grows linearly with A (T ∝ A)',
        equationDisplay: 'F_x = 0 for |Δx| < A (Wall Impulse)',
      };
    }
  } else if (params.mode === 'equilibrium_shift') {
    criteria = {
      isPeriodic: true,
      hasEquilibriumZeroNetForce: true,
      isRestoringForce: true,
      isLinearProportional: true,
      isExactShm: true,
      isApproximateShm: false,
      classificationLabel: 'Exact SHM about Shifted x_eq',
      classificationTone: 'emerald',
      rSquaredLinearity: 1,
      maxLinearErrorPct: 0,
      effectiveK: k,
      periodSec: shmRefT,
      shmReferencePeriodSec: shmRefT,
      amplitudeDependsOnA: 'Independent of A, θ, g, and F_ext',
      equationDisplay: `F_net = −${k.toFixed(0)} (s − s_eq)`,
    };
  } else if (params.mode === 'restoring_anatomy') {
    criteria = {
      isPeriodic: true,
      hasEquilibriumZeroNetForce: true,
      isRestoringForce: true,
      isLinearProportional: true,
      isExactShm: true,
      isApproximateShm: false,
      classificationLabel: 'Exact SHM (F_x Always Opposes Δx)',
      classificationTone: 'emerald',
      rSquaredLinearity: 1,
      maxLinearErrorPct: 0,
      effectiveK: k,
      periodSec: shmRefT,
      shmReferencePeriodSec: shmRefT,
      amplitudeDependsOnA: 'Independent of A (T = 2π√(m/k))',
      equationDisplay: `F_x = −${k.toFixed(0)} Δx`,
    };
  } else {
    // Mode 4: physical_systems_test
    if (params.physicalSystem === 'dual_spring') {
      criteria = {
        isPeriodic: true,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: true,
        isLinearProportional: true,
        isExactShm: true,
        isApproximateShm: false,
        classificationLabel: 'Exact SHM (Linear Superposition)',
        classificationTone: 'emerald',
        rSquaredLinearity: 1,
        maxLinearErrorPct: 0,
        effectiveK: dualKEff,
        periodSec: activePeriodSec,
        shmReferencePeriodSec: activeShmRefPeriodSec,
        amplitudeDependsOnA: 'Independent of A (k_eff = k₁ + k₂)',
        equationDisplay: `F_x = −${dualKEff.toFixed(0)} Δx`,
      };
    } else if (params.physicalSystem === 'buoyant_cylinder') {
      criteria = {
        isPeriodic: true,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: true,
        isLinearProportional: true,
        isExactShm: true,
        isApproximateShm: false,
        classificationLabel: 'Exact SHM (Buoyant Restoring Force)',
        classificationTone: 'emerald',
        rSquaredLinearity: 1,
        maxLinearErrorPct: 0,
        effectiveK: buoyKEff,
        periodSec: activePeriodSec,
        shmReferencePeriodSec: activeShmRefPeriodSec,
        amplitudeDependsOnA: 'Independent of A (k_eff = ρgA)',
        equationDisplay: `F_y = −${buoyKEff.toFixed(1)} Δy`,
      };
    } else if (params.physicalSystem === 'pendulum_angle') {
      const isApprox = params.pendulumAngleDeg <= 15;
      criteria = {
        isPeriodic: true,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: true,
        isLinearProportional: isApprox,
        isExactShm: false,
        isApproximateShm: isApprox,
        classificationLabel: isApprox
          ? `Approx. SHM (θ₀ = ${params.pendulumAngleDeg}° ≤ 15°)`
          : `Periodic, Nonlinear (θ₀ = ${params.pendulumAngleDeg}° > 15°)`,
        classificationTone: isApprox ? 'sky' : 'amber',
        rSquaredLinearity: rSquared,
        maxLinearErrorPct: pendSmallErrPct,
        effectiveK: (m * GRAVITY_G) / params.pendulumLengthM,
        periodSec: activePeriodSec,
        shmReferencePeriodSec: pendShmT,
        amplitudeDependsOnA: isApprox
          ? 'Nearly independent (sinθ ≈ θ)'
          : `Increases with θ₀ (+${(((pendExactT - pendShmT) / pendShmT) * 100).toFixed(1)}%)`,
        equationDisplay: 'F_t = −mg sinθ',
      };
    } else {
      const stable = params.hillIsStable;
      criteria = {
        isPeriodic: stable,
        hasEquilibriumZeroNetForce: true,
        isRestoringForce: stable,
        isLinearProportional: stable,
        isExactShm: stable,
        isApproximateShm: false,
        classificationLabel: stable
          ? 'Exact SHM (Stable Valley: F = −kΔx)'
          : 'NOT SHM (Unstable Equilibrium: F = +kΔx)',
        classificationTone: stable ? 'emerald' : 'rose',
        rSquaredLinearity: stable ? 1 : 0,
        maxLinearErrorPct: stable ? 0 : 200,
        effectiveK: stable ? k : -k,
        periodSec: stable ? shmRefT : null,
        shmReferencePeriodSec: shmRefT,
        amplitudeDependsOnA: stable ? 'Independent of A' : 'Non-periodic runaway!',
        equationDisplay: stable ? `F_x = −${k.toFixed(0)} Δx` : `F_x = +${k.toFixed(0)} Δx`,
      };
    }
  }

  // 7. Landmark Snapshots & Skill 2.C Comparison
  const omegaBase = Math.sqrt(refPositiveK / m);
  const buildLandmark = (
    key: LandmarkKey,
    label: string,
    shortLabel: string,
    phaseDeg: number,
  ): LandmarkSnapshot => {
    const phi = (phaseDeg * Math.PI) / 180;
    const dx = activeSpanM * Math.cos(phi);
    const v = -activeSpanM * omegaBase * Math.sin(phi);
    const fNet = actualForceAtDx(dx);
    const a = fNet / m;
    return {
      key,
      label,
      shortLabel,
      phaseDeg,
      dx,
      v,
      a,
      fNet,
      dxSign: getSignChar(dx),
      fSign: getSignChar(fNet),
      vSign: getSignChar(v),
      aSign: getSignChar(a),
    };
  };

  const landmarks: Record<LandmarkKey, LandmarkSnapshot> = {
    pos_amp: buildLandmark('pos_amp', 'Right Turning Point (+A)', 'x = +A', 0),
    pos_half: buildLandmark('pos_half', 'Mid-Right (+½A, going left)', 'x = +½A', 60),
    eq_left: buildLandmark('eq_left', 'Equilibrium (0, going left)', 'x = 0 (←)', 90),
    neg_amp: buildLandmark('neg_amp', 'Left Turning Point (−A)', 'x = −A', 180),
    eq_right: buildLandmark('eq_right', 'Equilibrium (0, going right)', 'x = 0 (→)', 270),
  };

  const locA = landmarks[params.compareLocA];
  const locB = landmarks[params.compareLocB];

  // Scenario A vs Scenario B (Skill 2.C: Compare across two scenarios!)
  const aA = A;
  const kA = k;
  const aB = Number((A * params.scenarioBAmplitudeScale).toFixed(3));
  const kB = Number((k * params.scenarioBStiffnessScale).toFixed(2));

  const getScenarioMetrics = (amp: number, stiff: number, label: string) => {
    if (params.mode === 'periodic_vs_shm') {
      const fMax = Math.abs(evaluateMode1Force(amp, params.forceLaw, stiff, amp));
      const T = computeMode1Period(params.forceLaw, m, stiff, amp);
      const vMax =
        params.forceLaw === 'linear_shm'
          ? amp * Math.sqrt(stiff / m)
          : params.forceLaw === 'constant_v'
            ? Math.sqrt((2 * stiff * CONSTANT_V_REF_DIST * amp) / m)
            : params.forceLaw === 'cubic_hardening'
              ? Math.sqrt((stiff / (2 * m * CUBIC_REF_DIST * CUBIC_REF_DIST)) * amp ** 4)
              : Math.sqrt(stiff / m) * 0.8;
      return {
        label,
        amplitudeM: amp,
        kEff: stiff,
        fMaxN: fMax,
        aMaxMS2: fMax / m,
        vMaxMS: vMax,
        periodSec: T,
      };
    }
    const fMax = stiff * amp;
    const w = Math.sqrt(stiff / m);
    return {
      label,
      amplitudeM: amp,
      kEff: stiff,
      fMaxN: fMax,
      aMaxMS2: fMax / m,
      vMaxMS: amp * w,
      periodSec: (2 * Math.PI) / w,
    };
  };

  const scenarioA = getScenarioMetrics(aA, kA, 'Baseline (A₁, k₁)');
  const scenarioB = getScenarioMetrics(aB, kB, `Modified (${params.scenarioBAmplitudeScale.toFixed(1)}A, ${params.scenarioBStiffnessScale.toFixed(1)}k)`);

  const comparison: ScenarioComparisonResult = {
    locA,
    locB,
    ratioAbsDx: formatRatio(locA.dx, locB.dx),
    ratioAbsF: formatRatio(locA.fNet, locB.fNet),
    ratioAbsA: formatRatio(locA.a, locB.a),
    ratioAbsV: formatRatio(locA.v, locB.v),
    scenarioA,
    scenarioB,
    periodRatioBtoA:
      scenarioA.periodSec && scenarioB.periodSec
        ? scenarioB.periodSec / scenarioA.periodSec
        : null,
    fMaxRatioBtoA: scenarioA.fMaxN > 1e-6 ? scenarioB.fMaxN / scenarioA.fMaxN : 1,
    aMaxRatioBtoA: scenarioA.aMaxMS2 > 1e-6 ? scenarioB.aMaxMS2 / scenarioA.aMaxMS2 : 1,
  };

  // 8. Experimental Evidence Table (Skill 3.C — 5 displacement stations)
  const sampleFracs = [-1, -0.5, 0, 0.5, 1];
  const evidenceRows: EvidenceSampleRow[] = sampleFracs.map((frac) => {
    const dxM = frac * activeSpanM;
    const fNetN =
      params.mode === 'periodic_vs_shm' && params.forceLaw === 'wall_bounce' && Math.abs(frac) === 1
        ? 0 // interior sample right before wall (0.9A) or wall edge
        : actualForceAtDx(dxM);
    const evalDx =
      params.mode === 'periodic_vs_shm' && params.forceLaw === 'wall_bounce' && Math.abs(frac) === 1
        ? frac * activeSpanM * 0.9
        : dxM;
    const evalF =
      params.mode === 'periodic_vs_shm' && params.forceLaw === 'wall_bounce' && Math.abs(frac) === 1
        ? 0
        : fNetN;
    const expectedLinearFN = -refPositiveK * evalDx;
    const ratioNegFOverDx = Math.abs(evalDx) > 1e-5 ? -evalF / evalDx : null;
    const deviationPct =
      Math.abs(expectedLinearFN) > 1e-5
        ? (Math.abs(evalF - expectedLinearFN) / Math.abs(expectedLinearFN)) * 100
        : Math.abs(evalF) > 1e-5
          ? 100
          : 0;
    const opposesDisplacement = Math.abs(evalDx) < 1e-5 ? Math.abs(evalF) < 1e-5 : evalDx * evalF < -1e-6;
    return {
      dxM: evalDx,
      fNetN: evalF,
      ratioNegFOverDx,
      expectedLinearFN,
      deviationPct,
      opposesDisplacement,
    };
  });

  // 9. Static snapshot at params.phaseDeg
  const snapT =
    activePeriodSec !== null
      ? (params.phaseDeg / 360) * activePeriodSec
      : (params.phaseDeg / 360) * 1.2;
  const snapshotAtPhase = evaluateShm71AtTime(params, snapT, waveform);

  return {
    criteria,
    forceCurve,
    waveform,
    equilibrium,
    landmarks,
    comparison,
    evidenceRows,
    physicalDetails,
    snapshotAtPhase,
  };
}

// ---------------------------------------------------------------------------
// Curated AP Physics C Suggested Skill Banks (Skills 3.B & 3.C)
// ---------------------------------------------------------------------------

export interface Skill3BQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  cedRef: string;
  explanation: string;
  applyPreset?: Partial<Shm71Params>;
}

export const SKILL_3B_QUESTIONS: Skill3BQuestion[] = [
  {
    id: 'q3b-v-ramp',
    prompt:
      'A puck slides back and forth symmetrically on two frictionless tilted ramps meeting at x = 0, experiencing constant force magnitude F₀ directed toward x = 0. Which claim is correct?',
    choices: [
      'It executes SHM because the motion is periodic and the force always points toward equilibrium.',
      'It is periodic motion, NOT SHM, because |F_x| is constant rather than proportional to |Δx|.',
      'It is not periodic because the acceleration changes sign discontinuously at x = 0.',
      'It executes SHM only if the mass m is small.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.1.A.1 & 7.1.A.2',
    explanation:
      'SHM is a special case of periodic motion (7.1.A.1) that specifically requires |F_x| ∝ |Δx| (F_x = −kΔx, 7.1.A.2). Constant-magnitude restoring force is periodic with T ∝ √A, not SHM.',
    applyPreset: { mode: 'periodic_vs_shm', forceLaw: 'constant_v' },
  },
  {
    id: 'q3b-vertical-eq',
    prompt:
      'A block of mass m hangs from a vertical ideal spring (k). Where is the equilibrium position, and does gravity prevent SHM?',
    choices: [
      'Equilibrium is at the unstretched spring length; gravity breaks SHM.',
      'Equilibrium is at y_eq = mg/k where ΣF = 0, and F_net = −k(y − y_eq) still produces exact SHM.',
      'There is no equilibrium position because gravity always pulls downward.',
      'Equilibrium shifts downward and doubles the effective spring constant to 2k.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.1.A.2.ii & 7.1.A.2',
    explanation:
      'By EK 7.1.A.2.ii, equilibrium is where ΣF = 0 (ky_eq − mg = 0 ⇒ y_eq = mg/k). Measuring Δy from y_eq yields F_net = −kΔy with the exact same stiffness k.',
    applyPreset: { mode: 'equilibrium_shift', inclineDeg: 90, externalBiasN: 0 },
  },
  {
    id: 'q3b-turning-point',
    prompt:
      'At the instant a horizontal spring-block SHM oscillator reaches its positive extreme Δx = +A, what are its velocity v_x and net restoring force F_x?',
    choices: [
      'v_x = 0 and F_x = 0 because the block momentarily stops.',
      'v_x is maximum and F_x = −kA points toward equilibrium.',
      'v_x = 0, while F_x = −kA has maximum magnitude pointing in the negative direction.',
      'v_x = 0 and F_x = +kA points in the positive direction.',
    ],
    correctIndex: 2,
    cedRef: 'EK 7.1.A.2 & 7.1.A.2.i',
    explanation:
      'At Δx = +A, the block reverses direction (v_x = 0), while |F_x| = kA is maximum and directed opposite to +Δx (negative, toward equilibrium, EK 7.1.A.2.i).',
    applyPreset: { mode: 'restoring_anatomy', phaseDeg: 0, isPlaying: false },
  },
  {
    id: 'q3b-hilltop',
    prompt:
      'A particle obeys F_x = +kΔx near x = 0. At x = 0, F_net = 0. Does this system execute SHM when nudged slightly from x = 0?',
    choices: [
      'Yes, because F_x is proportional to Δx and F_net = 0 at x = 0.',
      'No, because F_x points in the SAME direction as Δx, so it is not a restoring force.',
      'Yes, provided the initial nudge Δx₀ is very small.',
      'No, because F_net ≠ 0 at x = 0.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.1.A.2.i & 7.1.A.2.ii',
    explanation:
      'Although x = 0 is an equilibrium location (ΣF = 0, 7.1.A.2.ii), F_x = +kΔx pushes the object AWAY from equilibrium instead of opposite to Δx (violating 7.1.A.2.i).',
    applyPreset: { mode: 'physical_systems_test', physicalSystem: 'unstable_hill', hillIsStable: false },
  },
];

export interface Skill3CQuestion {
  id: string;
  claim: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  cedRef: string;
  explanation: string;
  applyPreset?: Partial<Shm71Params>;
}

export const SKILL_3C_QUESTIONS: Skill3CQuestion[] = [
  {
    id: 'q3c-linear-graph',
    claim: 'An unknown oscillator executes Simple Harmonic Motion.',
    prompt: 'Which experimental graph provides direct sufficient evidence to justify this claim?',
    choices: [
      'A position-time graph that repeats every 2.0 s regardless of its shape.',
      'A net force vs. displacement-from-equilibrium graph that is a straight line through the origin with constant negative slope −k.',
      'A net force vs. displacement graph that is a straight line through the origin with positive slope +k.',
      'A velocity-time graph showing constant speed between two walls.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.1.A.2 & 7.1.A.2.i–ii',
    explanation:
      'A straight line through (0, 0) with negative slope −k proves equilibrium at Δx = 0 (7.1.A.2.ii), restoring direction opposite Δx (7.1.A.2.i), and exact linear proportionality F_x = −kΔx (7.1.A.2).',
    applyPreset: { mode: 'periodic_vs_shm', forceLaw: 'linear_shm' },
  },
  {
    id: 'q3c-cubic-table',
    claim: 'A nonlinear hardening spring (F_x = −βΔx³) does NOT undergo SHM.',
    prompt: 'Which evidence from a force-displacement data table best supports this claim?',
    choices: [
      'F_x is negative whenever Δx is positive.',
      'F_x = 0 when Δx = 0.',
      'Doubling Δx multiplies |F_x| by 8× instead of 2×, so the ratio −F_x/Δx is not constant.',
      'The mass returns to its starting position after one full cycle.',
    ],
    correctIndex: 2,
    cedRef: 'EK 7.1.A.2',
    explanation:
      'Even though F_x = 0 at equilibrium and opposes Δx, SHM requires −F_x/Δx = k = constant. Since |F_x| grows by 8× when Δx doubles, force is not proportional to Δx.',
    applyPreset: { mode: 'periodic_vs_shm', forceLaw: 'cubic_hardening' },
  },
  {
    id: 'q3c-pendulum-angle',
    claim: 'A simple pendulum released from 70° deviates noticeably from SHM, whereas at 10° it is well-modeled as SHM.',
    prompt: 'Which physical representation evidence justifies this distinction?',
    choices: [
      'At 70°, gravity stops acting downward on the bob.',
      'At 10°, sinθ agrees with θ within 0.5% so F_t ≈ −(mg/L)s is nearly linear; at 70°, sinθ falls >23% below θ, bending F_t(s) below the linear SHM line.',
      'At 70°, the equilibrium position moves away from θ = 0°.',
      'At 10°, the restoring force points away from θ = 0°.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.1.A.1 & 7.1.A.2',
    explanation:
      'The restoring tangential force is F_t = −mg sinθ. Only when θ is small does sinθ ≈ θ = s/L make F_t proportional to displacement s from equilibrium.',
    applyPreset: { mode: 'physical_systems_test', physicalSystem: 'pendulum_angle', pendulumAngleDeg: 70 },
  },
  {
    id: 'q3c-buoy-shm',
    claim: 'A vertical wooden cylinder bobbing in calm water undergoes SHM without any mechanical spring.',
    prompt: 'Which physical principle justifies this claim?',
    choices: [
      'All floating objects automatically move in circles.',
      'Water exerts zero force at the surface.',
      'When displaced by Δy from h_eq (where F_B = mg), the net buoyant restoring force is F_net = −(ρgA)Δy, matching F = −k_eff Δy.',
      'Buoyant force is constant regardless of submersion depth.',
    ],
    correctIndex: 2,
    cedRef: 'EK 7.1.A.2 & 7.1.A.2.ii',
    explanation:
      'SHM is defined by the force law F_net = −k_eff Δy about ΣF = 0, not by having a coiled spring. Buoyancy supplies a strictly linear restoring force with k_eff = ρgA.',
    applyPreset: { mode: 'physical_systems_test', physicalSystem: 'buoyant_cylinder' },
  },
];
