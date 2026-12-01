export type Collisions44Mode =
  | 'elastic_exchange'
  | 'inelastic_spectrum'
  | 'perfectly_inelastic'
  | 'collision_classifier';

export type PerfectlyInelasticRig = 'velcro_track' | 'ballistic_pendulum';

export type CollisionClassification =
  | 'elastic'
  | 'partially_inelastic'
  | 'perfectly_inelastic'
  | 'super_elastic';

export type Collisions44ChartKind = 'energy_time' | 'ke_vs_e' | 'momentum_time';

export interface Collisions44Params {
  mode: Collisions44Mode;
  // Shared / Mode 1 & 2 & 3 track parameters
  m1Kg: number;
  v1iMs: number;
  m2Kg: number;
  v2iMs: number;
  restitution: number; // 0..1 (locked to 1 in elastic_exchange, 0 in perfectly_inelastic, editable in inelastic_spectrum)
  simTimeS: number; // 0..TOTAL_WINDOW_44_S
  // Mode 3 Ballistic Pendulum sub-rig
  inelasticRig: PerfectlyInelasticRig;
  bulletMassKg: number; // projectile mass in kg (0.05..1.5)
  bulletSpeedMs: number; // incoming projectile speed (4..24 m/s)
  blockMassKg: number; // pendulum block mass (1..8 kg)
  pendulumLengthM: number; // cord length L (1.2..2.6 m)
  // Mode 4 Mystery Classifier
  mysteryCaseId: string;
  // Visual overlays
  showVectors: boolean;
  showEnergyTowers: boolean;
  showThermalGlow: boolean;
}

export interface MysteryCollisionCase {
  id: string;
  label: string;
  shortTitle: string;
  apparatus: string;
  m1Kg: number;
  m2Kg: number;
  v1iMs: number;
  v2iMs: number;
  v1fMs: number;
  v2fMs: number;
  expectedClass: CollisionClassification;
  effectiveRestitution: number;
  evidenceNote: string;
}

export interface Collisions44TrialPoint {
  id: string;
  mode: Collisions44Mode;
  label: string;
  timeS: number;
  restitution: number;
  kSysNowJ: number;
  kSysFinalJ: number;
  deltaEncJ: number;
  pSysKgMs: number;
}

export interface TrackCollisionState {
  tImpactS: number;
  contactDurationS: number;
  phase: 'before' | 'contact' | 'after';
  contactProgress: number; // 0 before, 0..1 during contact, 1 after
  compression01: number; // 0 outside contact, peaks at 1 mid-contact
  // Initial
  p1i: number;
  p2i: number;
  pSysI: number;
  k1i: number;
  k2i: number;
  kSysI: number;
  // Final
  v1f: number;
  v2f: number;
  p1f: number;
  p2f: number;
  pSysF: number;
  k1f: number;
  k2f: number;
  kSysF: number;
  // Instantaneous at simTimeS
  x1M: number;
  x2M: number;
  xCmM: number;
  v1Now: number;
  v2Now: number;
  vCmMs: number;
  p1Now: number;
  p2Now: number;
  pSysNow: number;
  k1Now: number;
  k2Now: number;
  kSysNow: number;
  uSpringNow: number; // transient elastic storage during contact (J)
  eNcNow: number; // cumulative nonconservative energy transformed (J)
  // Audits
  deltaK1: number;
  deltaK2: number;
  deltaKSys: number;
  deltaEncFinal: number; // = -deltaKSys (or negative if super-elastic)
  keRetainedFraction: number; // K_sys,f / K_sys,i
  keLostPercent: number;
  reducedMassKg: number;
  vRelBeforeMs: number;
  vRelAfterMs: number;
  effectiveRestitution: number;
  // Thermal / Deformation / Sound breakdown (for EK 4.4.A.4)
  thermalJ: number;
  deformationJ: number;
  soundJ: number;
  // Classification
  classification: CollisionClassification;
  classificationLabel: string;
  individualKeChanged: boolean;
  isStuckTogether: boolean;
}

export interface BallisticPendulumState {
  tImpactS: number;
  tPeakS: number;
  phase: 'approach' | 'capture' | 'swing' | 'peak_hold';
  bulletMassKg: number;
  blockMassKg: number;
  totalMassKg: number;
  bulletSpeedMs: number;
  pendulumLengthM: number;
  // Immediately before capture
  pBefore: number;
  kBeforeJ: number;
  // Immediately after capture (EK 4.4.A.5)
  vAfterCaptureMs: number;
  pAfter: number;
  kAfterCaptureJ: number;
  deltaEncCaptureJ: number;
  keRetainedFraction: number; // exact m1 / (m1 + m2)
  keLostPercent: number;
  // Peak swing (mechanical energy conserved during swing)
  hMaxM: number;
  thetaMaxRad: number;
  thetaMaxDeg: number;
  // Instantaneous at simTimeS
  bulletX: number;
  thetaNowRad: number;
  hNowM: number;
  kNowJ: number;
  uGravNowJ: number;
  eNcNowJ: number;
  isEmbedded: boolean;
}

export interface Collisions44Evaluation {
  mode: Collisions44Mode;
  isBallisticActive: boolean;
  track: TrackCollisionState;
  ballistic: BallisticPendulumState;
  activeMystery: MysteryCollisionCase;
  keyInsight: string;
  activeEkCodes: string[];
}

export interface EnergyBarItem {
  label: string;
  before: number;
  after: number;
  color: string;
  unit: string;
}

export interface CalculationStep44 {
  step: string;
  equation: string;
  substitution: string;
  result: string;
}

export interface ScalingRow44 {
  variable: string;
  change: string;
  quantity: string;
  predictedFactor: string;
  currentValue: string;
  scaledValue: string;
}

export interface QuizItem44 {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClaimCard44 {
  id: string;
  ekCode: string;
  statement: string;
  isTrue: boolean;
  justification: string;
  preset: Partial<Collisions44Params>;
}

export const GRAVITY_44 = 9.81;
export const TOTAL_WINDOW_44_S = 3.6;
export const IMPACT_TIME_44_S = 1.4;
export const CONTACT_DURATION_44_S = 0.24;

export function clamp44(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export const MYSTERY_CASES_44: MysteryCollisionCase[] = [
  {
    id: 'mystery_a',
    label: 'Trial A · Magnetic Bumpers',
    shortTitle: 'Trial A',
    apparatus: 'Repelling neodymium magnetic bumpers on air track',
    m1Kg: 2.0,
    m2Kg: 4.0,
    v1iMs: 6.0,
    v2iMs: 0.0,
    v1fMs: -2.0,
    v2fMs: 4.0,
    expectedClass: 'elastic',
    effectiveRestitution: 1.0,
    evidenceNote:
      'K_i = 36.0 J and K_f = 4.0 + 32.0 = 36.0 J (ΔK = 0 J) while individual K₁ and K₂ change (4.4.A.1–2).',
  },
  {
    id: 'mystery_b',
    label: 'Trial B · Rubber Bumpers',
    shortTitle: 'Trial B',
    apparatus: 'Soft elastomer bumpers rebounding on air track',
    m1Kg: 2.0,
    m2Kg: 3.0,
    v1iMs: 6.0,
    v2iMs: -1.0,
    v1fMs: -0.72,
    v2fMs: 3.48,
    expectedClass: 'partially_inelastic',
    effectiveRestitution: 0.6,
    evidenceNote:
      'Carts bounce apart, yet K_i = 37.5 J > K_f = 18.69 J (ΔE_nc = +18.81 J lost to heat/deformation, 4.4.A.3–4).',
  },
  {
    id: 'mystery_c',
    label: 'Trial C · Clay Couplers',
    shortTitle: 'Trial C',
    apparatus: 'Modeling-clay nose cones locking on impact',
    m1Kg: 2.0,
    m2Kg: 4.0,
    v1iMs: 6.0,
    v2iMs: 0.0,
    v1fMs: 2.0,
    v2fMs: 2.0,
    expectedClass: 'perfectly_inelastic',
    effectiveRestitution: 0.0,
    evidenceNote:
      'Carts stick together with identical final velocity v₁f = v₂f = 2.0 m/s; K drops from 36.0 J to 12.0 J (4.4.A.5).',
  },
  {
    id: 'mystery_d',
    label: 'Trial D · Head-On Damped',
    shortTitle: 'Trial D',
    apparatus: 'Opposing equal-mass carts with foam pads',
    m1Kg: 3.0,
    m2Kg: 3.0,
    v1iMs: 4.0,
    v2iMs: -4.0,
    v1fMs: -2.0,
    v2fMs: 2.0,
    expectedClass: 'partially_inelastic',
    effectiveRestitution: 0.5,
    evidenceNote:
      'Total momentum stays 0 kg·m/s, but K falls from 48.0 J to 12.0 J (75% transformed into thermal & pad deformation).',
  },
  {
    id: 'mystery_e',
    label: 'Trial E · Spring-Trigger Kick',
    shortTitle: 'Trial E',
    apparatus: 'Latched compressed internal spring releases during impact',
    m1Kg: 2.0,
    m2Kg: 2.0,
    v1iMs: 4.0,
    v2iMs: 0.0,
    v1fMs: -1.0,
    v2fMs: 5.0,
    expectedClass: 'super_elastic',
    effectiveRestitution: 1.5,
    evidenceNote:
      'Momentum is still conserved (8.0 kg·m/s), but K_f = 26.0 J > K_i = 16.0 J (+10 J released from stored spring energy).',
  },
];

export const DEFAULT_COLLISIONS_44_PARAMS: Collisions44Params = {
  mode: 'elastic_exchange',
  m1Kg: 2.0,
  v1iMs: 6.0,
  m2Kg: 4.0,
  v2iMs: 0.0,
  restitution: 1.0,
  simTimeS: 2.15,
  inelasticRig: 'velcro_track',
  bulletMassKg: 0.25,
  bulletSpeedMs: 16.0,
  blockMassKg: 2.25,
  pendulumLengthM: 1.8,
  mysteryCaseId: 'mystery_b',
  showVectors: true,
  showEnergyTowers: true,
  showThermalGlow: true,
};

export const INITIAL_TRIALS_44: Collisions44TrialPoint[] = [
  {
    id: 'init-e1',
    mode: 'elastic_exchange',
    label: 'e=1.00 (2kg→4kg)',
    timeS: 2.4,
    restitution: 1.0,
    kSysNowJ: 36.0,
    kSysFinalJ: 36.0,
    deltaEncJ: 0.0,
    pSysKgMs: 12.0,
  },
  {
    id: 'init-in06',
    mode: 'inelastic_spectrum',
    label: 'e=0.60',
    timeS: 2.4,
    restitution: 0.6,
    kSysNowJ: 20.64,
    kSysFinalJ: 20.64,
    deltaEncJ: 15.36,
    pSysKgMs: 12.0,
  },
  {
    id: 'init-pi0',
    mode: 'perfectly_inelastic',
    label: 'e=0.00 (stuck)',
    timeS: 2.4,
    restitution: 0.0,
    kSysNowJ: 12.0,
    kSysFinalJ: 12.0,
    deltaEncJ: 24.0,
    pSysKgMs: 12.0,
  },
];

export function classifyCollision(
  kSysI: number,
  kSysF: number,
  v1f: number,
  v2f: number,
  v1i: number,
  v2i: number,
): { classification: CollisionClassification; label: string } {
  const relClosing = Math.abs(v1i - v2i);
  if (relClosing < 1e-4) {
    return { classification: 'elastic', label: 'No Relative Impact' };
  }
  const deltaK = kSysF - kSysI;
  const tol = Math.max(0.05, 0.005 * Math.max(kSysI, 1));
  if (deltaK > tol) {
    return { classification: 'super_elastic', label: 'Energy Added (Super-Elastic)' };
  }
  if (Math.abs(deltaK) <= tol) {
    return { classification: 'elastic', label: 'Elastic Collision (K_i = K_f)' };
  }
  if (Math.abs(v1f - v2f) < 0.03) {
    return { classification: 'perfectly_inelastic', label: 'Perfectly Inelastic (Stuck)' };
  }
  return { classification: 'partially_inelastic', label: 'Inelastic Collision (K_f < K_i)' };
}

/**
 * Computes exact 1D collision kinematics, energy partition, transient spring
 * storage, and nonconservative thermal/deformation dissipation over time.
 */
export function evaluateTrackCollision(
  m1: number,
  v1i: number,
  m2: number,
  v2i: number,
  restitution: number,
  simTimeS: number,
  overrideFinal?: { v1f: number; v2f: number },
): TrackCollisionState {
  const tImpact = IMPACT_TIME_44_S;
  const dtC = CONTACT_DURATION_44_S;
  const tStart = tImpact - dtC * 0.5;
  const tEnd = tImpact + dtC * 0.5;
  const t = clamp44(simTimeS, 0, TOTAL_WINDOW_44_S);

  const M = m1 + m2;
  const mu = (m1 * m2) / M;
  const p1i = m1 * v1i;
  const p2i = m2 * v2i;
  const pSysI = p1i + p2i;
  const vCm = pSysI / M;

  const k1i = 0.5 * m1 * v1i * v1i;
  const k2i = 0.5 * m2 * v2i * v2i;
  const kSysI = k1i + k2i;

  const willCollide = overrideFinal ? true : v1i > v2i + 1e-4;
  let v1f: number;
  let v2f: number;
  if (overrideFinal) {
    v1f = overrideFinal.v1f;
    v2f = overrideFinal.v2f;
  } else if (willCollide) {
    v1f = ((m1 - restitution * m2) * v1i + (1 + restitution) * m2 * v2i) / M;
    v2f = ((m2 - restitution * m1) * v2i + (1 + restitution) * m1 * v1i) / M;
  } else {
    v1f = v1i;
    v2f = v2i;
  }

  const p1f = m1 * v1f;
  const p2f = m2 * v2f;
  const pSysF = p1f + p2f;
  const k1f = 0.5 * m1 * v1f * v1f;
  const k2f = 0.5 * m2 * v2f * v2f;
  const kSysF = k1f + k2f;

  const deltaK1 = k1f - k1i;
  const deltaK2 = k2f - k2i;
  const deltaKSys = kSysF - kSysI;
  const deltaEncFinal = -deltaKSys; // positive when KE is lost to heat/deformation

  const vRelBefore = v1i - v2i;
  const vRelAfter = v2f - v1f;
  const effectiveRestitution =
    Math.abs(vRelBefore) > 1e-5 ? vRelAfter / vRelBefore : restitution;

  // Smooth S-curve velocity transition across [tStart, tEnd] preserving exact p_sys(t) = const
  // s(u) = 0.5 * (1 - cos(pi * u)) for u in [0, 1]
  // Integral of s(u) from 0 to u is 0.5*u - sin(pi*u)/(2*pi)
  let phase: 'before' | 'contact' | 'after' = 'before';
  let u = 0;
  let s = 0;
  let compression01 = 0;

  if (!willCollide || t <= tStart) {
    phase = 'before';
    u = 0;
    s = 0;
    compression01 = 0;
  } else if (t < tEnd) {
    phase = 'contact';
    u = (t - tStart) / dtC;
    s = 0.5 * (1 - Math.cos(Math.PI * u));
    compression01 = Math.sin(Math.PI * u);
  } else {
    phase = 'after';
    u = 1;
    s = 1;
    compression01 = 0;
  }

  const v1Now = v1i + (v1f - v1i) * s;
  const v2Now = v2i + (v2f - v2i) * s;
  const p1Now = m1 * v1Now;
  const p2Now = m2 * v2Now;
  const pSysNow = p1Now + p2Now;
  const k1Now = 0.5 * m1 * v1Now * v1Now;
  const k2Now = 0.5 * m2 * v2Now * v2Now;
  const kSysNow = k1Now + k2Now;

  // Nonconservative loss grows monotonically through contact via s(u); transient spring energy is the rest
  const eNcNow = deltaEncFinal > 0 ? deltaEncFinal * s : 0;
  const uSpringNow =
    phase === 'contact' ? Math.max(0, kSysI - kSysNow - eNcNow) : 0;

  // Positions anchored so carts meet cleanly at x_contact with center separation d = 1.24 m
  // Visual track spans [-6.5, +6.5]; scale kinematic displacement gently so carts remain inside frame
  const posScale = 0.28;
  const halfSep = 0.62;
  const xContactCenter = clamp44(vCm * (tImpact - 1.4) * posScale, -1.0, 1.0);
  const x1AtContact = xContactCenter - halfSep;
  const x2AtContact = xContactCenter + halfSep;

  const integralDisp = (vi: number, vf: number, timeS: number) => {
    if (!willCollide) {
      return vi * (timeS - tImpact) * posScale;
    }
    if (timeS <= tStart) {
      // Displacement from tImpact back to timeS
      const dispStartToImpact =
        (vi * (dtC * 0.5) + (vf - vi) * dtC * (0.25 - 1 / (2 * Math.PI))) * posScale;
      return -dispStartToImpact + vi * (timeS - tStart) * posScale;
    }
    if (timeS < tEnd) {
      const uu = (timeS - tStart) / dtC;
      const intFromStart =
        (vi * (timeS - tStart) +
          (vf - vi) * dtC * (0.5 * uu - Math.sin(Math.PI * uu) / (2 * Math.PI))) *
        posScale;
      const dispStartToImpact =
        (vi * (dtC * 0.5) + (vf - vi) * dtC * (0.25 - 1 / (2 * Math.PI))) * posScale;
      return intFromStart - dispStartToImpact;
    }
    const dispImpactToEnd =
      (vi * (dtC * 0.5) + (vf - vi) * dtC * (0.25 + 1 / (2 * Math.PI))) * posScale;
    return dispImpactToEnd + vf * (timeS - tEnd) * posScale;
  };

  const x1M = clamp44(x1AtContact + integralDisp(v1i, v1f, t), -5.6, 5.2);
  const x2M = clamp44(x2AtContact + integralDisp(v2i, v2f, t), -5.2, 5.6);
  const xCmM = (m1 * x1M + m2 * x2M) / M;

  const keRetainedFraction = kSysI > 1e-6 ? kSysF / kSysI : 1;
  const keLostPercent = kSysI > 1e-6 ? Math.max(0, ((kSysI - kSysF) / kSysI) * 100) : 0;

  const posLoss = Math.max(0, deltaEncFinal);
  const thermalJ = posLoss * 0.68;
  const deformationJ = posLoss * 0.24;
  const soundJ = posLoss * 0.08;

  const { classification, label } = classifyCollision(kSysI, kSysF, v1f, v2f, v1i, v2i);

  return {
    tImpactS: tImpact,
    contactDurationS: dtC,
    phase,
    contactProgress: s,
    compression01,
    p1i,
    p2i,
    pSysI,
    k1i,
    k2i,
    kSysI,
    v1f,
    v2f,
    p1f,
    p2f,
    pSysF,
    k1f,
    k2f,
    kSysF,
    x1M,
    x2M,
    xCmM,
    v1Now,
    v2Now,
    vCmMs: vCm,
    p1Now,
    p2Now,
    pSysNow,
    k1Now,
    k2Now,
    kSysNow,
    uSpringNow,
    eNcNow,
    deltaK1,
    deltaK2,
    deltaKSys,
    deltaEncFinal,
    keRetainedFraction,
    keLostPercent,
    reducedMassKg: mu,
    vRelBeforeMs: vRelBefore,
    vRelAfterMs: vRelAfter,
    effectiveRestitution,
    thermalJ,
    deformationJ,
    soundJ,
    classification,
    classificationLabel: label,
    individualKeChanged: Math.abs(deltaK1) > 0.05 || Math.abs(deltaK2) > 0.05,
    isStuckTogether: Math.abs(v1f - v2f) < 0.03 && willCollide,
  };
}

/**
 * Evaluates the AP Physics C classic Ballistic Pendulum:
 * Stage 1 (t = 0.85s): Perfectly inelastic capture (p conserved, K_f/K_i = m1/(m1+m2))
 * Stage 2 (t > 0.95s): Pendulum swing conserving mechanical energy (K + U_g = K_after)
 */
export function evaluateBallisticPendulum(
  bulletMassKg: number,
  bulletSpeedMs: number,
  blockMassKg: number,
  pendulumLengthM: number,
  simTimeS: number,
): BallisticPendulumState {
  const m1 = Math.max(0.05, bulletMassKg);
  const m2 = Math.max(0.5, blockMassKg);
  const M = m1 + m2;
  const v0 = Math.max(1, bulletSpeedMs);
  const L = clamp44(pendulumLengthM, 1.0, 2.8);

  const pBefore = m1 * v0;
  const kBeforeJ = 0.5 * m1 * v0 * v0;

  const vAfterCaptureMs = pBefore / M;
  const pAfter = M * vAfterCaptureMs;
  const kAfterCaptureJ = 0.5 * M * vAfterCaptureMs * vAfterCaptureMs;
  const deltaEncCaptureJ = kBeforeJ - kAfterCaptureJ;
  const keRetainedFraction = m1 / M;
  const keLostPercent = (1 - keRetainedFraction) * 100;

  const hMaxRaw = (vAfterCaptureMs * vAfterCaptureMs) / (2 * GRAVITY_44);
  const hMaxM = Math.min(hMaxRaw, 1.85 * L);
  const cosTheta = clamp44(1 - hMaxM / L, -0.85, 1);
  const thetaMaxRad = Math.acos(cosTheta);
  const thetaMaxDeg = (thetaMaxRad * 180) / Math.PI;

  const tImpactS = 0.85;
  const captureDur = 0.12;
  const omega = Math.sqrt(GRAVITY_44 / L);
  const quarterPeriod = Math.PI / (2 * omega);
  const tPeakS = tImpactS + captureDur + quarterPeriod;
  const t = clamp44(simTimeS, 0, TOTAL_WINDOW_44_S);

  let phase: 'approach' | 'capture' | 'swing' | 'peak_hold' = 'approach';
  let bulletX = -4.2;
  let thetaNowRad = 0;
  let hNowM = 0;
  let kNowJ = kBeforeJ;
  let uGravNowJ = 0;
  let eNcNowJ = 0;
  let isEmbedded = false;

  if (t < tImpactS) {
    phase = 'approach';
    const frac = t / tImpactS;
    bulletX = -4.2 + frac * 3.72; // reaches block left face at -0.48
    kNowJ = kBeforeJ;
  } else if (t < tImpactS + captureDur) {
    phase = 'capture';
    const u = (t - tImpactS) / captureDur;
    const s = 0.5 * (1 - Math.cos(Math.PI * u));
    isEmbedded = true;
    bulletX = -0.48 + 0.48 * s;
    eNcNowJ = deltaEncCaptureJ * s;
    kNowJ = kBeforeJ - eNcNowJ;
    uGravNowJ = 0;
  } else {
    isEmbedded = true;
    bulletX = 0;
    eNcNowJ = deltaEncCaptureJ;
    const swingElapsed = t - (tImpactS + captureDur);
    // Smooth half-oscillation up to peak and gently returning
    const sinArg = omega * swingElapsed;
    thetaNowRad = thetaMaxRad * Math.sin(sinArg);
    // Keep non-negative forward swing for clear height visualization
    if (swingElapsed >= quarterPeriod && swingElapsed < quarterPeriod + 0.55) {
      phase = 'peak_hold';
      thetaNowRad = thetaMaxRad;
    } else if (swingElapsed >= quarterPeriod + 0.55) {
      phase = 'swing';
      const returnT = swingElapsed - 0.55;
      thetaNowRad = thetaMaxRad * Math.sin(omega * returnT);
    } else {
      phase = 'swing';
    }
    hNowM = L * (1 - Math.cos(thetaNowRad));
    uGravNowJ = Math.min(kAfterCaptureJ, M * GRAVITY_44 * hNowM);
    kNowJ = Math.max(0, kAfterCaptureJ - uGravNowJ);
  }

  return {
    tImpactS,
    tPeakS,
    phase,
    bulletMassKg: m1,
    blockMassKg: m2,
    totalMassKg: M,
    bulletSpeedMs: v0,
    pendulumLengthM: L,
    pBefore,
    kBeforeJ,
    vAfterCaptureMs,
    pAfter,
    kAfterCaptureJ,
    deltaEncCaptureJ,
    keRetainedFraction,
    keLostPercent,
    hMaxM,
    thetaMaxRad,
    thetaMaxDeg,
    bulletX,
    thetaNowRad,
    hNowM,
    kNowJ,
    uGravNowJ,
    eNcNowJ,
    isEmbedded,
  };
}

export function evaluateCollisions44(params: Collisions44Params): Collisions44Evaluation {
  const activeMystery =
    MYSTERY_CASES_44.find(c => c.id === params.mysteryCaseId) ?? MYSTERY_CASES_44[1];

  const isBallisticActive =
    params.mode === 'perfectly_inelastic' && params.inelasticRig === 'ballistic_pendulum';

  let track: TrackCollisionState;
  if (params.mode === 'elastic_exchange') {
    track = evaluateTrackCollision(
      params.m1Kg,
      params.v1iMs,
      params.m2Kg,
      params.v2iMs,
      1.0,
      params.simTimeS,
    );
  } else if (params.mode === 'inelastic_spectrum') {
    track = evaluateTrackCollision(
      params.m1Kg,
      params.v1iMs,
      params.m2Kg,
      params.v2iMs,
      params.restitution,
      params.simTimeS,
    );
  } else if (params.mode === 'perfectly_inelastic') {
    track = evaluateTrackCollision(
      params.m1Kg,
      params.v1iMs,
      params.m2Kg,
      params.v2iMs,
      0.0,
      params.simTimeS,
    );
  } else {
    track = evaluateTrackCollision(
      activeMystery.m1Kg,
      activeMystery.v1iMs,
      activeMystery.m2Kg,
      activeMystery.v2iMs,
      activeMystery.effectiveRestitution,
      params.simTimeS,
      { v1f: activeMystery.v1fMs, v2f: activeMystery.v2fMs },
    );
  }

  const ballistic = evaluateBallisticPendulum(
    params.bulletMassKg,
    params.bulletSpeedMs,
    params.blockMassKg,
    params.pendulumLengthM,
    params.simTimeS,
  );

  let keyInsight = '';
  let activeEkCodes: string[] = [];

  if (params.mode === 'elastic_exchange') {
    activeEkCodes = ['4.4.A.1', '4.4.A.2'];
    keyInsight = `Elastic (e = 1.00): Total K_sys is conserved (${track.kSysI.toFixed(1)} J → ${track.kSysF.toFixed(1)} J), while individual energies transfer (K₁: ${track.k1i.toFixed(1)}→${track.k1f.toFixed(1)} J, K₂: ${track.k2i.toFixed(1)}→${track.k2f.toFixed(1)} J).`;
  } else if (params.mode === 'inelastic_spectrum') {
    activeEkCodes = ['4.4.A.3', '4.4.A.4'];
    if (params.restitution >= 0.995) {
      keyInsight = `At e = 1.00 the bumpers are perfectly elastic (ΔE_nc = 0 J). Lower restitution e to see nonconservative forces convert K_sys into thermal & deformation energy.`;
    } else {
      keyInsight = `Inelastic (e = ${params.restitution.toFixed(2)}): K_sys drops from ${track.kSysI.toFixed(1)} J to ${track.kSysF.toFixed(1)} J — ΔE_nc = ${track.deltaEncFinal.toFixed(1)} J (${track.keLostPercent.toFixed(0)}%) transforms into thermal, deformation & sound energy.`;
    }
  } else if (isBallisticActive) {
    activeEkCodes = ['4.4.A.3', '4.4.A.4', '4.4.A.5'];
    keyInsight = `Ballistic Pendulum (4.4.A.5): Perfectly inelastic capture locks v_f = ${ballistic.vAfterCaptureMs.toFixed(2)} m/s, losing ${ballistic.keLostPercent.toFixed(1)}% of K_i (${ballistic.deltaEncCaptureJ.toFixed(1)} J); only remaining K_f = ${ballistic.kAfterCaptureJ.toFixed(1)} J lifts the block to h_max = ${ballistic.hMaxM.toFixed(2)} m.`;
  } else if (params.mode === 'perfectly_inelastic') {
    activeEkCodes = ['4.4.A.3', '4.4.A.4', '4.4.A.5'];
    keyInsight = `Perfectly Inelastic (e = 0): Carts stick together at v_f = ${track.v1f.toFixed(2)} m/s, maximizing momentum-conserving kinetic loss (ΔK = ${track.deltaKSys.toFixed(1)} J, ${(track.keRetainedFraction * 100).toFixed(1)}% retained).`;
  } else {
    activeEkCodes = ['4.4.A', '4.4.A.1', '4.4.A.3', '4.4.A.5'];
    keyInsight = `${activeMystery.label}: Compare K_i = ${track.kSysI.toFixed(1)} J vs. K_f = ${track.kSysF.toFixed(1)} J and check whether v₁f = v₂f (${track.v1f.toFixed(2)} vs ${track.v2f.toFixed(2)} m/s) to classify this interaction.`;
  }

  return {
    mode: params.mode,
    isBallisticActive,
    track,
    ballistic,
    activeMystery,
    keyInsight,
    activeEkCodes,
  };
}

/**
 * Skill 1.A — Builds energy & momentum bar chart model (Before vs After).
 */
export function buildEnergyBarModel44(ev: Collisions44Evaluation): {
  title: string;
  energyBars: EnergyBarItem[];
  momentumBars: EnergyBarItem[];
  maxEnergyJ: number;
  maxAbsMomentum: number;
} {
  if (ev.isBallisticActive) {
    const b = ev.ballistic;
    const energyBars: EnergyBarItem[] = [
      { label: 'K_proj', before: b.kBeforeJ, after: 0, color: '#34d399', unit: 'J' },
      { label: 'K_sys', before: b.kBeforeJ, after: b.kAfterCaptureJ, color: '#38bdf8', unit: 'J' },
      { label: 'U_g(peak)', before: 0, after: b.kAfterCaptureJ, color: '#fbbf24', unit: 'J' },
      { label: 'E_nc(heat)', before: 0, after: b.deltaEncCaptureJ, color: '#fb7185', unit: 'J' },
    ];
    const momentumBars: EnergyBarItem[] = [
      { label: 'p_sys', before: b.pBefore, after: b.pAfter, color: '#38bdf8', unit: 'kg·m/s' },
    ];
    return {
      title: 'Ballistic Capture Energy & Momentum Audit (J)',
      energyBars,
      momentumBars,
      maxEnergyJ: Math.max(10, b.kBeforeJ * 1.15),
      maxAbsMomentum: Math.max(2, Math.abs(b.pBefore) * 1.25),
    };
  }

  const t = ev.track;
  const energyBars: EnergyBarItem[] = [
    { label: 'K₁', before: t.k1i, after: t.k1f, color: '#34d399', unit: 'J' },
    { label: 'K₂', before: t.k2i, after: t.k2f, color: '#fbbf24', unit: 'J' },
    { label: 'K_sys', before: t.kSysI, after: t.kSysF, color: '#38bdf8', unit: 'J' },
    {
      label: 'E_nc',
      before: 0,
      after: Math.max(0, t.deltaEncFinal),
      color: '#fb7185',
      unit: 'J',
    },
  ];
  const momentumBars: EnergyBarItem[] = [
    { label: 'p₁', before: t.p1i, after: t.p1f, color: '#34d399', unit: 'kg·m/s' },
    { label: 'p₂', before: t.p2i, after: t.p2f, color: '#fbbf24', unit: 'kg·m/s' },
    { label: 'p_sys', before: t.pSysI, after: t.pSysF, color: '#38bdf8', unit: 'kg·m/s' },
  ];
  const maxEnergyJ = Math.max(10, t.kSysI, t.kSysF, Math.abs(t.deltaEncFinal)) * 1.15;
  const maxAbsMomentum =
    Math.max(
      2,
      Math.abs(t.p1i),
      Math.abs(t.p2i),
      Math.abs(t.p1f),
      Math.abs(t.p2f),
      Math.abs(t.pSysI),
    ) * 1.25;

  return {
    title: 'System Energy & Momentum Bar Chart (Before → After)',
    energyBars,
    momentumBars,
    maxEnergyJ,
    maxAbsMomentum,
  };
}

/**
 * Skill 1.A — Builds quantitative curves for K(t), K_f(e), or p(t).
 */
export function buildCollisionsChart44(
  params: Collisions44Params,
  ev: Collisions44Evaluation,
  kind: Collisions44ChartKind,
): {
  title: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  series: Array<{
    name: string;
    color: string;
    dashed?: boolean;
    points: Array<{ x: number; y: number }>;
  }>;
  markerX: number;
  markerY: number;
} {
  const N = 60;

  if (kind === 'ke_vs_e') {
    const m1 = ev.isBallisticActive
      ? params.bulletMassKg
      : params.mode === 'collision_classifier'
        ? ev.activeMystery.m1Kg
        : params.m1Kg;
    const m2 = ev.isBallisticActive
      ? params.blockMassKg
      : params.mode === 'collision_classifier'
        ? ev.activeMystery.m2Kg
        : params.m2Kg;
    const v1i = ev.isBallisticActive
      ? params.bulletSpeedMs
      : params.mode === 'collision_classifier'
        ? ev.activeMystery.v1iMs
        : params.v1iMs;
    const v2i = ev.isBallisticActive
      ? 0
      : params.mode === 'collision_classifier'
        ? ev.activeMystery.v2iMs
        : params.v2iMs;

    const mu = (m1 * m2) / (m1 + m2);
    const kI = 0.5 * m1 * v1i * v1i + 0.5 * m2 * v2i * v2i;
    const vRel = v1i - v2i;
    const ptsKf: Array<{ x: number; y: number }> = [];
    const ptsEnc: Array<{ x: number; y: number }> = [];
    const ptsKi: Array<{ x: number; y: number }> = [];

    for (let i = 0; i <= N; i++) {
      const eVal = i / N;
      const loss = 0.5 * mu * vRel * vRel * (1 - eVal * eVal);
      ptsKf.push({ x: eVal, y: Math.max(0, kI - loss) });
      ptsEnc.push({ x: eVal, y: loss });
      ptsKi.push({ x: eVal, y: kI });
    }

    const activeE = ev.isBallisticActive
      ? 0
      : clamp44(ev.track.effectiveRestitution, 0, 1);
    const activeKf = ev.isBallisticActive
      ? ev.ballistic.kAfterCaptureJ
      : ev.track.kSysF;

    return {
      title: 'Final K_sys & Nonconservative Loss ΔE_nc vs. Restitution e',
      xLabel: 'Restitution e',
      yLabel: 'Energy (J)',
      xMin: 0,
      xMax: 1,
      yMin: 0,
      yMax: Math.max(10, kI * 1.15),
      series: [
        { name: 'K_sys,i', color: '#94a3b8', dashed: true, points: ptsKi },
        { name: 'K_sys,f(e)', color: '#38bdf8', points: ptsKf },
        { name: 'ΔE_nc(e)', color: '#fb7185', points: ptsEnc },
      ],
      markerX: activeE,
      markerY: activeKf,
    };
  }

  if (kind === 'momentum_time') {
    const ptsP1: Array<{ x: number; y: number }> = [];
    const ptsP2: Array<{ x: number; y: number }> = [];
    const ptsPsys: Array<{ x: number; y: number }> = [];
    let minP = 0;
    let maxP = 1;

    for (let i = 0; i <= N; i++) {
      const tS = (i / N) * TOTAL_WINDOW_44_S;
      const st =
        params.mode === 'collision_classifier'
          ? evaluateTrackCollision(
              ev.activeMystery.m1Kg,
              ev.activeMystery.v1iMs,
              ev.activeMystery.m2Kg,
              ev.activeMystery.v2iMs,
              ev.activeMystery.effectiveRestitution,
              tS,
              { v1f: ev.activeMystery.v1fMs, v2f: ev.activeMystery.v2fMs },
            )
          : evaluateTrackCollision(
              params.m1Kg,
              params.v1iMs,
              params.m2Kg,
              params.v2iMs,
              params.mode === 'elastic_exchange'
                ? 1
                : params.mode === 'perfectly_inelastic'
                  ? 0
                  : params.restitution,
              tS,
            );
      ptsP1.push({ x: tS, y: st.p1Now });
      ptsP2.push({ x: tS, y: st.p2Now });
      ptsPsys.push({ x: tS, y: st.pSysNow });
      minP = Math.min(minP, st.p1Now, st.p2Now, st.pSysNow);
      maxP = Math.max(maxP, st.p1Now, st.p2Now, st.pSysNow);
    }

    const span = Math.max(4, maxP - minP);
    return {
      title: 'Momentum Conservation Check p(t) vs. Time',
      xLabel: 'Time t (s)',
      yLabel: 'Momentum (kg·m/s)',
      xMin: 0,
      xMax: TOTAL_WINDOW_44_S,
      yMin: minP - span * 0.15,
      yMax: maxP + span * 0.15,
      series: [
        { name: 'p₁(t)', color: '#34d399', points: ptsP1 },
        { name: 'p₂(t)', color: '#fbbf24', points: ptsP2 },
        { name: 'p_sys', color: '#38bdf8', dashed: true, points: ptsPsys },
      ],
      markerX: params.simTimeS,
      markerY: ev.track.pSysNow,
    };
  }

  // Default: energy_time
  if (ev.isBallisticActive) {
    const ptsK: Array<{ x: number; y: number }> = [];
    const ptsU: Array<{ x: number; y: number }> = [];
    const ptsEnc: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= N; i++) {
      const tS = (i / N) * TOTAL_WINDOW_44_S;
      const st = evaluateBallisticPendulum(
        params.bulletMassKg,
        params.bulletSpeedMs,
        params.blockMassKg,
        params.pendulumLengthM,
        tS,
      );
      ptsK.push({ x: tS, y: st.kNowJ });
      ptsU.push({ x: tS, y: st.uGravNowJ });
      ptsEnc.push({ x: tS, y: st.eNcNowJ });
    }
    return {
      title: 'Ballistic Energy Partition K(t), U_g(t), E_nc(t)',
      xLabel: 'Time t (s)',
      yLabel: 'Energy (J)',
      xMin: 0,
      xMax: TOTAL_WINDOW_44_S,
      yMin: 0,
      yMax: Math.max(10, ev.ballistic.kBeforeJ * 1.15),
      series: [
        { name: 'K(t)', color: '#38bdf8', points: ptsK },
        { name: 'U_g(t)', color: '#fbbf24', points: ptsU },
        { name: 'E_nc(t)', color: '#fb7185', points: ptsEnc },
      ],
      markerX: params.simTimeS,
      markerY: ev.ballistic.kNowJ,
    };
  }

  const ptsK1: Array<{ x: number; y: number }> = [];
  const ptsK2: Array<{ x: number; y: number }> = [];
  const ptsKsys: Array<{ x: number; y: number }> = [];
  const ptsEnc: Array<{ x: number; y: number }> = [];
  let maxE = 10;

  for (let i = 0; i <= N; i++) {
    const tS = (i / N) * TOTAL_WINDOW_44_S;
    const st =
      params.mode === 'collision_classifier'
        ? evaluateTrackCollision(
            ev.activeMystery.m1Kg,
            ev.activeMystery.v1iMs,
            ev.activeMystery.m2Kg,
            ev.activeMystery.v2iMs,
            ev.activeMystery.effectiveRestitution,
            tS,
            { v1f: ev.activeMystery.v1fMs, v2f: ev.activeMystery.v2fMs },
          )
        : evaluateTrackCollision(
            params.m1Kg,
            params.v1iMs,
            params.m2Kg,
            params.v2iMs,
            params.mode === 'elastic_exchange'
              ? 1
              : params.mode === 'perfectly_inelastic'
                ? 0
                : params.restitution,
            tS,
          );
    ptsK1.push({ x: tS, y: st.k1Now });
    ptsK2.push({ x: tS, y: st.k2Now });
    ptsKsys.push({ x: tS, y: st.kSysNow });
    ptsEnc.push({ x: tS, y: st.eNcNow });
    maxE = Math.max(maxE, st.kSysNow, st.kSysI, st.kSysF, st.eNcNow);
  }

  return {
    title: 'Kinetic Energy K₁(t), K₂(t), K_sys(t) & E_nc(t)',
    xLabel: 'Time t (s)',
    yLabel: 'Energy (J)',
    xMin: 0,
    xMax: TOTAL_WINDOW_44_S,
    yMin: 0,
    yMax: maxE * 1.15,
    series: [
      { name: 'K₁(t)', color: '#34d399', points: ptsK1 },
      { name: 'K₂(t)', color: '#fbbf24', points: ptsK2 },
      { name: 'K_sys', color: '#38bdf8', points: ptsKsys },
      { name: 'E_nc', color: '#fb7185', dashed: true, points: ptsEnc },
    ],
    markerX: params.simTimeS,
    markerY: ev.track.kSysNow,
  };
}

/**
 * Skill 2.B — Logical computational pathway with SI units for current parameters.
 */
export function buildCalculationSteps44(
  params: Collisions44Params,
  ev: Collisions44Evaluation,
): CalculationStep44[] {
  if (ev.isBallisticActive) {
    const b = ev.ballistic;
    return [
      {
        step: '1. Initial Projectile Momentum & KE',
        equation: 'p_i = m₁ v₁i ,   K_i = ½ m₁ v₁i²',
        substitution: `${b.bulletMassKg.toFixed(2)}×${b.bulletSpeedMs.toFixed(1)} , ½(${b.bulletMassKg.toFixed(2)})(${b.bulletSpeedMs.toFixed(1)})²`,
        result: `p_i = ${b.pBefore.toFixed(2)} kg·m/s, K_i = ${b.kBeforeJ.toFixed(2)} J`,
      },
      {
        step: '2. Perfectly Inelastic Capture (EK 4.4.A.5)',
        equation: 'v_f = m₁ v₁i / (m₁ + m₂)',
        substitution: `${b.pBefore.toFixed(2)} / (${b.bulletMassKg.toFixed(2)} + ${b.blockMassKg.toFixed(2)})`,
        result: `v_f = ${b.vAfterCaptureMs.toFixed(2)} m/s`,
      },
      {
        step: '3. Post-Capture KE & Nonconservative Loss (4.4.A.4)',
        equation: 'K_f = ½(m₁+m₂)v_f² ,  ΔE_nc = K_i − K_f',
        substitution: `K_f = ${b.kAfterCaptureJ.toFixed(2)} J  (${(b.keRetainedFraction * 100).toFixed(1)}% = m₁/(m₁+m₂))`,
        result: `ΔE_nc = ${b.deltaEncCaptureJ.toFixed(2)} J lost`,
      },
      {
        step: '4. Maximum Swing Height (Swing Energy Conserved)',
        equation: 'h_max = v_f² / (2g)',
        substitution: `(${b.vAfterCaptureMs.toFixed(2)})² / (2 × 9.81)`,
        result: `h_max = ${b.hMaxM.toFixed(3)} m  (θ_max = ${b.thetaMaxDeg.toFixed(1)}°)`,
      },
    ];
  }

  const t = ev.track;
  const m1 =
    params.mode === 'collision_classifier' ? ev.activeMystery.m1Kg : params.m1Kg;
  const m2 =
    params.mode === 'collision_classifier' ? ev.activeMystery.m2Kg : params.m2Kg;
  const v1i =
    params.mode === 'collision_classifier' ? ev.activeMystery.v1iMs : params.v1iMs;
  const v2i =
    params.mode === 'collision_classifier' ? ev.activeMystery.v2iMs : params.v2iMs;

  return [
    {
      step: '1. Initial System Kinetic Energy & Momentum',
      equation: 'K_sys,i = ½m₁v₁i² + ½m₂v₂i²',
      substitution: `½(${m1.toFixed(1)})(${v1i.toFixed(1)})² + ½(${m2.toFixed(1)})(${v2i.toFixed(1)})²`,
      result: `K_sys,i = ${t.kSysI.toFixed(2)} J  (p_sys = ${t.pSysI.toFixed(2)} kg·m/s)`,
    },
    {
      step: '2. Post-Collision Velocities (Momentum Conserved)',
      equation:
        t.isStuckTogether
          ? 'v_f = (m₁v₁i + m₂v₂i) / (m₁ + m₂)'
          : 'v₁f, v₂f from p_i = p_f and e = (v₂f − v₁f)/(v₁i − v₂i)',
      substitution: `e = ${t.effectiveRestitution.toFixed(2)},  m₁+m₂ = ${(m1 + m2).toFixed(1)} kg`,
      result: `v₁f = ${t.v1f.toFixed(2)} m/s,  v₂f = ${t.v2f.toFixed(2)} m/s`,
    },
    {
      step: '3. Final Individual & Total Kinetic Energies',
      equation: 'K_sys,f = K₁f + K₂f = ½m₁v₁f² + ½m₂v₂f²',
      substitution: `${t.k1f.toFixed(2)} J + ${t.k2f.toFixed(2)} J`,
      result: `K_sys,f = ${t.kSysF.toFixed(2)} J`,
    },
    {
      step: '4. Energy Audit & Classification (LO 4.4.A)',
      equation: 'ΔK_sys = K_sys,f − K_sys,i = −½μ(v₁i−v₂i)²(1−e²)',
      substitution: `${t.kSysF.toFixed(2)} − ${t.kSysI.toFixed(2)}  (μ = ${t.reducedMassKg.toFixed(2)} kg)`,
      result: `ΔK = ${t.deltaKSys >= 0 ? '+' : ''}${t.deltaKSys.toFixed(2)} J · ${t.classificationLabel}`,
    },
  ];
}

/**
 * Skill 2.D — Functional dependence & scaling predictions table.
 */
export function buildScalingRows44(
  params: Collisions44Params,
  ev: Collisions44Evaluation,
): ScalingRow44[] {
  if (ev.isBallisticActive) {
    const b = ev.ballistic;
    const retained2xM2 = b.bulletMassKg / (b.bulletMassKg + 2 * b.blockMassKg);
    return [
      {
        variable: 'Projectile speed v₁i',
        change: '2× faster',
        quantity: 'Peak height h_max ∝ v₁i²',
        predictedFactor: '4×',
        currentValue: `${b.hMaxM.toFixed(2)} m`,
        scaledValue: `${(b.hMaxM * 4).toFixed(2)} m`,
      },
      {
        variable: 'Projectile speed v₁i',
        change: '2× faster',
        quantity: 'Energy lost ΔE_nc ∝ v₁i²',
        predictedFactor: '4×',
        currentValue: `${b.deltaEncCaptureJ.toFixed(1)} J`,
        scaledValue: `${(b.deltaEncCaptureJ * 4).toFixed(1)} J`,
      },
      {
        variable: 'Projectile speed v₁i',
        change: '2× faster',
        quantity: 'Retained fraction K_f/K_i',
        predictedFactor: '1× (const)',
        currentValue: `${(b.keRetainedFraction * 100).toFixed(1)}%`,
        scaledValue: `${(b.keRetainedFraction * 100).toFixed(1)}%`,
      },
      {
        variable: 'Block mass m₂',
        change: '2× heavier',
        quantity: 'Retained K_f/K_i = m₁/(m₁+m₂)',
        predictedFactor: `${(retained2xM2 / b.keRetainedFraction).toFixed(2)}×`,
        currentValue: `${(b.keRetainedFraction * 100).toFixed(1)}%`,
        scaledValue: `${(retained2xM2 * 100).toFixed(1)}%`,
      },
    ];
  }

  const t = ev.track;
  const eNow = clamp44(t.effectiveRestitution, 0, 1);
  const lossNow = Math.max(0, t.deltaEncFinal);
  const halfELoss =
    0.5 *
    t.reducedMassKg *
    t.vRelBeforeMs *
    t.vRelBeforeMs *
    (1 - (0.5 * eNow) * (0.5 * eNow));
  const stickyLoss = 0.5 * t.reducedMassKg * t.vRelBeforeMs * t.vRelBeforeMs;

  return [
    {
      variable: 'Both initial speeds',
      change: '2× faster',
      quantity: 'System K_sys,i & ΔE_nc ∝ v²',
      predictedFactor: '4×',
      currentValue: `${t.kSysI.toFixed(1)} J`,
      scaledValue: `${(t.kSysI * 4).toFixed(1)} J`,
    },
    {
      variable: 'Both masses m₁, m₂',
      change: '2× heavier',
      quantity: 'Final speeds v₁f, v₂f',
      predictedFactor: '1× (const)',
      currentValue: `${t.v1f.toFixed(2)}, ${t.v2f.toFixed(2)} m/s`,
      scaledValue: `${t.v1f.toFixed(2)}, ${t.v2f.toFixed(2)} m/s`,
    },
    {
      variable: 'Restitution e',
      change: 'e → e/2',
      quantity: 'Thermal loss ΔE_nc ∝ (1 − e²)',
      predictedFactor:
        lossNow > 0.05 ? `${(halfELoss / lossNow).toFixed(2)}×` : '0 → >0 J',
      currentValue: `${lossNow.toFixed(1)} J`,
      scaledValue: `${halfELoss.toFixed(1)} J`,
    },
    {
      variable: 'Coupler type',
      change: 'Switch to e = 0',
      quantity: 'Maximum KE loss ΔE_nc,max',
      predictedFactor: '100% of K_rel',
      currentValue: `${lossNow.toFixed(1)} J`,
      scaledValue: `${stickyLoss.toFixed(1)} J`,
    },
  ];
}

export const CALCULATION_QUIZZES_44: QuizItem44[] = [
  {
    id: 'calc-1',
    prompt:
      'A 2.0 kg cart moving at +6.0 m/s strikes a stationary 4.0 kg cart and sticks to it. What is ΔK_sys?',
    options: ['-24.0 J (24.0 J lost)', '-12.0 J (12.0 J lost)', '0 J (conserved)', '-36.0 J (all lost)'],
    correctIndex: 0,
    explanation:
      'v_f = (2×6)/(2+4) = 2.0 m/s. K_i = ½(2)(36) = 36 J, K_f = ½(6)(4) = 12 J, so ΔK_sys = 12 − 36 = −24.0 J.',
  },
  {
    id: 'calc-2',
    prompt:
      'A 0.25 kg projectile at 16 m/s embeds in a 2.25 kg ballistic pendulum block. What fraction of K_i remains right after capture?',
    options: ['10% (m₁/(m₁+m₂))', '50%', '90%', '100%'],
    correctIndex: 0,
    explanation:
      'For v₂i = 0 perfectly inelastic capture, K_f/K_i = m₁/(m₁+m₂) = 0.25/2.50 = 0.10 (10% retained; 90% becomes heat/deformation).',
  },
  {
    id: 'calc-3',
    prompt:
      'Cart 1 (3.0 kg, +4.0 m/s) collides head-on with Cart 2 (3.0 kg, −4.0 m/s). After impact v₁f = −2.0 m/s and v₂f = +2.0 m/s. Classify the collision:',
    options: [
      'Inelastic (K drops 48 J → 12 J)',
      'Elastic (objects bounce apart)',
      'Perfectly inelastic',
      'Momentum is not conserved',
    ],
    correctIndex: 0,
    explanation:
      'Bouncing apart does NOT guarantee elasticity! K_i = 48 J while K_f = 12 J, so K_f < K_i ⇒ inelastic (4.4.A.3).',
  },
];

export const SCALING_QUIZZES_44: QuizItem44[] = [
  {
    id: 'scale-1',
    prompt:
      'In an inelastic collision with fixed masses and restitution e = 0.5, the initial relative speed doubles. How does thermal energy ΔE_nc change?',
    options: ['Increases by 4×', 'Increases by 2×', 'Stays constant', 'Decreases by ½'],
    correctIndex: 0,
    explanation:
      'ΔE_nc = ½ μ (v₁i − v₂i)² (1 − e²), which scales quadratically with relative speed: (2)² = 4×.',
  },
  {
    id: 'scale-2',
    prompt:
      'In a ballistic pendulum (v₂i = 0), if you double the projectile’s launch speed v₁i, the maximum rise height h_max scales by:',
    options: ['4×', '2×', '√2×', '1× (unchanged)'],
    correctIndex: 0,
    explanation:
      'v_f ∝ v₁i and h_max = v_f²/(2g) ∝ v₁i², so doubling launch speed quadruples the peak swing height.',
  },
  {
    id: 'scale-3',
    prompt:
      'A cart hits a stationary identical cart (m₁ = m₂) in a perfectly inelastic collision. Compared to m₂ = 3m₁, the fraction of KE retained is:',
    options: ['Larger (50% vs 25%)', 'Smaller (25% vs 50%)', 'Equal (50% both)', 'Zero in both'],
    correctIndex: 0,
    explanation:
      'K_f/K_i = m₁/(m₁+m₂). For m₂ = m₁, 1/2 = 50% is retained; for m₂ = 3m₁, only 1/4 = 25% is retained.',
  },
];

export const CLAIM_CARDS_44: ClaimCard44[] = [
  {
    id: 'claim-1',
    ekCode: '4.4.A.2',
    statement:
      'In an elastic collision, each individual object must keep its own initial kinetic energy (K₁f = K₁i and K₂f = K₂i).',
    isTrue: false,
    justification:
      'FALSE (EK 4.4.A.2). Only TOTAL system kinetic energy is conserved (K_sys,i = K_sys,f). Individual kinetic energies routinely transfer—for equal masses with v₂i = 0, Cart 1 drops to 0 J while Cart 2 gains 100% of K_i.',
    preset: {
      mode: 'elastic_exchange',
      m1Kg: 3.0,
      v1iMs: 6.0,
      m2Kg: 3.0,
      v2iMs: 0.0,
      restitution: 1.0,
      simTimeS: 2.3,
    },
  },
  {
    id: 'claim-2',
    ekCode: '4.4.A.3',
    statement:
      'Whenever two colliding objects rebound and separate after impact, the collision must be elastic.',
    isTrue: false,
    justification:
      'FALSE (EK 4.4.A.3 & 4.4.A.4). Partially inelastic collisions (0 < e < 1) rebound apart yet still lose kinetic energy to thermal, sound, and deformation energy (K_sys,f < K_sys,i).',
    preset: {
      mode: 'inelastic_spectrum',
      m1Kg: 2.0,
      v1iMs: 6.0,
      m2Kg: 3.0,
      v2iMs: -1.0,
      restitution: 0.55,
      simTimeS: 2.3,
    },
  },
  {
    id: 'claim-3',
    ekCode: '4.4.A.5',
    statement:
      'In a perfectly inelastic collision where a moving cart latches onto a stationary cart, 100% of the initial kinetic energy is lost.',
    isTrue: false,
    justification:
      'FALSE (EK 4.4.A.5). Momentum conservation forces the coupled pair to keep moving at v_f = m₁v₁i/(m₁+m₂) ≠ 0, retaining fraction K_f/K_i = m₁/(m₁+m₂) > 0 of the initial kinetic energy.',
    preset: {
      mode: 'perfectly_inelastic',
      inelasticRig: 'velcro_track',
      m1Kg: 3.0,
      v1iMs: 6.0,
      m2Kg: 3.0,
      v2iMs: 0.0,
      restitution: 0.0,
      simTimeS: 2.3,
    },
  },
  {
    id: 'claim-4',
    ekCode: '4.4.A.4–5',
    statement:
      'In a ballistic pendulum, linear momentum is conserved during capture (not KE), whereas mechanical energy is conserved during the upward swing.',
    isTrue: true,
    justification:
      'TRUE (EK 4.4.A.4 & 4.4.A.5). Nonconservative friction/deformation during embedding dissipates ΔE_nc = (m₂/(m₁+m₂))K_i; after capture, gravity converts remaining K_f cleanly into U_g = (m₁+m₂)gh_max.',
    preset: {
      mode: 'perfectly_inelastic',
      inelasticRig: 'ballistic_pendulum',
      bulletMassKg: 0.25,
      bulletSpeedMs: 16.0,
      blockMassKg: 2.25,
      pendulumLengthM: 1.8,
      simTimeS: 1.65,
    },
  },
];
