/**
 * Pure deterministic physics engine for AP Physics C: Mechanics
 * Unit 6: Energy and Momentum of Rotating Systems —
 * Topic 6.4: Conservation of Angular Momentum
 *
 * Course Framework Alignment (AP Physics C: Mechanics CED V.1, Pages 115–116):
 * - LO 6.4.A: Describe the behavior of a system using conservation of angular momentum.
 *   - EK 6.4.A.1: Total angular momentum of a system about an axis equals the sum of
 *     the angular momenta of its constituent parts (L_sys = ∑ L_i).
 *   - EK 6.4.A.2: Any change to a system's angular momentum is due to an interaction
 *     between the system and its surroundings.
 *   - EK 6.4.A.2.i: Equal and opposite angular impulses (J_{1->2} = -J_{2->1}, Newton's 3rd Law).
 *   - EK 6.4.A.2.ii: A system may be selected so total angular momentum is constant.
 *   - EK 6.4.A.2.iii: Angular speed of a nonrigid system may change without L changing
 *     when mass moves closer to or farther from the rotational axis (I_i ω_i = I_f ω_f).
 *   - EK 6.4.A.2.iv: If total L changes, ΔL equals external angular impulse J_ext = ∫ τ_ext dt.
 * - LO 6.4.B: Describe how the selection of a system determines whether the angular
 *   momentum of that system changes.
 *   - EK 6.4.B.1: Angular momentum is conserved in all interactions.
 *   - EK 6.4.B.2: ∑ τ_ext = 0 ⇒ L_sys = constant.
 *   - EK 6.4.B.3: ∑ τ_ext ≠ 0 ⇒ angular momentum transfers between system and environment.
 * - Suggested Skills: 1.C, 2.B, 3.B, 3.C
 *
 * Zero React or Three.js dependencies.
 */

export type AngCons64Mode =
  | 'nonrigid_skater'
  | 'clutch_disks'
  | 'dart_rod_collision'
  | 'system_boundary_torque';

export type AngCons64SkillTab = '1C' | '2B' | '3B' | '3C';

export type ClutchSystemSelection = 'both_disks' | 'disk1_only' | 'disk2_only';

export type RodSupportMode = 'pinned_end' | 'free_table';

export type TurntableBoundarySelection =
  | 'disk_and_walker'
  | 'disk_only'
  | 'walker_only';

export interface AngCons64Params {
  mode: AngCons64Mode;
  isPlaying: boolean;

  // Mode 1: Nonrigid Shape-Change Rotor (EK 6.4.A.2.iii, 6.4.A.2.iv)
  skaterCoreInertiaKgM2: number; // 0.5 – 4.0 kg·m²
  skaterMassEachKg: number; // 0.5 – 5.0 kg (two symmetric masses)
  skaterRadiusInitM: number; // 0.3 – 1.8 m
  skaterRadiusFinalM: number; // 0.2 – 1.8 m
  skaterOmegaInitRadS: number; // 1.0 – 8.0 rad/s
  skaterExtTorqueNm: number; // -3.0 – 3.0 N·m (0 = isolated)
  skaterMorphDurationS: number; // 1.0 – 4.0 s

  // Mode 2: Coaxial Clutch Disk Drop (EK 6.4.A.1, 6.4.A.2.i–ii, 6.4.B.1–3)
  clutchI1KgM2: number; // 1.0 – 8.0 kg·m² (lower disk)
  clutchOmega1RadS: number; // -8.0 – 8.0 rad/s
  clutchI2KgM2: number; // 1.0 – 8.0 kg·m² (upper disk)
  clutchOmega2RadS: number; // -8.0 – 8.0 rad/s
  clutchSlipDurationS: number; // 0.5 – 3.0 s
  clutchSelectedSystem: ClutchSystemSelection;

  // Mode 3: Dart–Rod Rotational Collision (EK 6.4.A.1, 6.4.A.2.ii, 6.4.B.2–3)
  rodSupport: RodSupportMode;
  dartMassKg: number; // 0.2 – 3.0 kg
  dartSpeedMs: number; // 2.0 – 16.0 m/s
  rodMassKg: number; // 1.0 – 8.0 kg
  rodLengthM: number; // 1.0 – 3.0 m
  impactFraction: number; // 0.2 – 1.0 (d / L_rod from pivot O)
  collisionElasticity: number; // 0 = perfectly inelastic stick, 1 = elastic rebound

  // Mode 4: System Boundary & Turntable Walker + External Brake (LO 6.4.B)
  turntableInertiaKgM2: number; // 4.0 – 24.0 kg·m²
  turntableRadiusM: number; // 1.2 – 3.0 m
  turntableOmegaInitRadS: number; // -3.0 – 3.0 rad/s
  walkerMassKg: number; // 20 – 90 kg
  walkerRelSpeedMs: number; // -3.0 – 3.0 m/s relative to rim (+ = CCW)
  turntableExtTorqueNm: number; // -15 – 15 N·m (0 = isolated from ground)
  turntableDurationS: number; // 1.0 – 4.0 s
  turntableBoundary: TurntableBoundarySelection;

  // Visual overlays
  showLVector: boolean;
  showSystemBoundary: boolean;
  showVelocityVectors: boolean;
  showLabels: boolean;
}

export const DEFAULT_ANGCONS64_PARAMS: AngCons64Params = {
  mode: 'nonrigid_skater',
  isPlaying: true,

  skaterCoreInertiaKgM2: 1.0,
  skaterMassEachKg: 2.0,
  skaterRadiusInitM: 1.5,
  skaterRadiusFinalM: 0.5,
  skaterOmegaInitRadS: 2.0,
  skaterExtTorqueNm: 0.0,
  skaterMorphDurationS: 2.0,

  clutchI1KgM2: 4.0,
  clutchOmega1RadS: 6.0,
  clutchI2KgM2: 2.0,
  clutchOmega2RadS: 0.0,
  clutchSlipDurationS: 1.2,
  clutchSelectedSystem: 'both_disks',

  rodSupport: 'pinned_end',
  dartMassKg: 0.5,
  dartSpeedMs: 10.0,
  rodMassKg: 3.0,
  rodLengthM: 2.0,
  impactFraction: 0.75,
  collisionElasticity: 0.0,

  turntableInertiaKgM2: 12.0,
  turntableRadiusM: 2.0,
  turntableOmegaInitRadS: 0.0,
  walkerMassKg: 50.0,
  walkerRelSpeedMs: 2.0,
  turntableExtTorqueNm: 0.0,
  turntableDurationS: 2.0,
  turntableBoundary: 'disk_and_walker',

  showLVector: true,
  showSystemBoundary: true,
  showVelocityVectors: true,
  showLabels: true,
};

export interface NonrigidSkaterResult {
  iInitKgM2: number;
  iFinalKgM2: number;
  inertiaRatio: number; // I_f / I_0
  omegaInitRadS: number;
  omegaFinalRadS: number;
  omegaRatio: number; // ω_f / ω_0
  lInitKgM2S: number;
  lFinalKgM2S: number;
  externalImpulseNms: number;
  deltaLKgM2S: number;
  kInitJ: number;
  kFinalJ: number;
  deltaKJ: number;
  internalWorkJ: number;
  externalWorkApproxJ: number;
  isIsolated: boolean;
  motionLabel: string;
}

export interface ClutchDisksResult {
  l1InitKgM2S: number;
  l2InitKgM2S: number;
  lSysInitKgM2S: number;
  omegaFinalRadS: number;
  l1FinalKgM2S: number;
  l2FinalKgM2S: number;
  lSysFinalKgM2S: number;
  impulseOn1Nms: number; // J_{2->1} = ΔL1
  impulseOn2Nms: number; // J_{1->2} = ΔL2 = -J_{2->1}
  thirdLawSumNms: number; // |J_{2->1} + J_{1->2}| === 0
  avgInternalTorqueOn1Nm: number;
  kInitJ: number;
  kFinalJ: number;
  deltaKThermalLossJ: number;
  selectedLInitKgM2S: number;
  selectedLFinalKgM2S: number;
  selectedDeltaLKgM2S: number;
  selectedIsConserved: boolean;
}

export interface DartRodResult {
  support: RodSupportMode;
  impactDistM: number;
  percussionDistM: number; // 2/3 L_rod for pinned uniform rod
  iRodPivotKgM2: number; // 1/3 M L²
  iRodCmKgM2: number; // 1/12 M L²
  lInitAboutPivotKgM2S: number;
  lFinalAboutPivotKgM2S: number;
  lResidualKgM2S: number;
  omegaFinalRadS: number;
  dartPostSpeedMs: number;
  rodCmSpeedMs: number;
  pInitKgMS: number;
  pFinalKgMS: number;
  pivotLinearImpulseNs: number; // Δp_sys (0 at center of percussion or free_table)
  kInitJ: number;
  kFinalJ: number;
  deltaKJ: number;
  isPercussionSweetSpot: boolean;
}

export interface TurntableBoundaryResult {
  iDiskKgM2: number;
  iWalkerKgM2: number; // m_w R²
  iTotalKgM2: number;
  omegaInitRadS: number;
  omegaFinalRadS: number;
  walkerGroundSpeedFinalMs: number;
  lDiskInitKgM2S: number;
  lWalkerInitKgM2S: number;
  lSysInitKgM2S: number;
  lDiskFinalKgM2S: number;
  lWalkerFinalKgM2S: number;
  lSysFinalKgM2S: number;
  externalImpulseNms: number;
  internalImpulseOnDiskNms: number;
  internalImpulseOnWalkerNms: number;
  selectedLInitKgM2S: number;
  selectedLFinalKgM2S: number;
  selectedDeltaLKgM2S: number;
  selectedIsConserved: boolean;
  isEnvironmentIsolated: boolean;
}

export interface AngCons64Result {
  skater: NonrigidSkaterResult;
  clutch: ClutchDisksResult;
  dartRod: DartRodResult;
  turntable: TurntableBoundaryResult;
}

export function cleanZero(v: number, eps = 1e-6): number {
  return Math.abs(v) < eps ? 0 : v;
}

export function formatSigned(val: number, decimals = 2): string {
  const c = cleanZero(val, Math.pow(10, -(decimals + 1)));
  if (c === 0) return (0).toFixed(decimals);
  return `${c > 0 ? '+' : ''}${c.toFixed(decimals)}`;
}

export function computeNonrigidSkaterState(
  params: AngCons64Params,
): NonrigidSkaterResult {
  const iCore = Math.max(0.2, params.skaterCoreInertiaKgM2);
  const m = Math.max(0.1, params.skaterMassEachKg);
  const r0 = Math.max(0.15, params.skaterRadiusInitM);
  const rf = Math.max(0.15, params.skaterRadiusFinalM);
  const w0 = params.skaterOmegaInitRadS;
  const tauExt = params.skaterExtTorqueNm;
  const dt = Math.max(0.2, params.skaterMorphDurationS);

  const iInitKgM2 = iCore + 2 * m * r0 * r0;
  const iFinalKgM2 = iCore + 2 * m * rf * rf;
  const lInitKgM2S = iInitKgM2 * w0;
  const externalImpulseNms = tauExt * dt;
  const lFinalKgM2S = lInitKgM2S + externalImpulseNms;
  const omegaFinalRadS = lFinalKgM2S / iFinalKgM2;

  const kInitJ = 0.5 * iInitKgM2 * w0 * w0;
  const kFinalJ = 0.5 * iFinalKgM2 * omegaFinalRadS * omegaFinalRadS;
  const deltaKJ = kFinalJ - kInitJ;
  // Exact internal work when isolated (tauExt = 0): ΔK = W_internal
  const isIsolated = Math.abs(tauExt) < 1e-6;
  const externalWorkApproxJ = isIsolated ? 0 : tauExt * (0.5 * (w0 + omegaFinalRadS) * dt);
  const internalWorkJ = deltaKJ - externalWorkApproxJ;

  const motionLabel =
    rf < r0 - 0.03
      ? 'Pulling Mass Inward (I ↓ → ω ↑)'
      : rf > r0 + 0.03
        ? 'Extending Mass Outward (I ↑ → ω ↓)'
        : 'Fixed Shape (I Constant)';

  return {
    iInitKgM2,
    iFinalKgM2,
    inertiaRatio: iFinalKgM2 / iInitKgM2,
    omegaInitRadS: w0,
    omegaFinalRadS,
    omegaRatio: Math.abs(w0) > 1e-6 ? omegaFinalRadS / w0 : 0,
    lInitKgM2S,
    lFinalKgM2S,
    externalImpulseNms,
    deltaLKgM2S: lFinalKgM2S - lInitKgM2S,
    kInitJ,
    kFinalJ,
    deltaKJ,
    internalWorkJ,
    externalWorkApproxJ,
    isIsolated,
    motionLabel,
  };
}

export function computeClutchDisksState(params: AngCons64Params): ClutchDisksResult {
  const I1 = Math.max(0.2, params.clutchI1KgM2);
  const I2 = Math.max(0.2, params.clutchI2KgM2);
  const w1 = params.clutchOmega1RadS;
  const w2 = params.clutchOmega2RadS;
  const dt = Math.max(0.2, params.clutchSlipDurationS);

  const l1InitKgM2S = I1 * w1;
  const l2InitKgM2S = I2 * w2;
  const lSysInitKgM2S = l1InitKgM2S + l2InitKgM2S;

  const omegaFinalRadS = lSysInitKgM2S / (I1 + I2);
  const l1FinalKgM2S = I1 * omegaFinalRadS;
  const l2FinalKgM2S = I2 * omegaFinalRadS;
  const lSysFinalKgM2S = l1FinalKgM2S + l2FinalKgM2S;

  const impulseOn1Nms = l1FinalKgM2S - l1InitKgM2S;
  const impulseOn2Nms = l2FinalKgM2S - l2InitKgM2S;
  const thirdLawSumNms = Math.abs(impulseOn1Nms + impulseOn2Nms);
  const avgInternalTorqueOn1Nm = impulseOn1Nms / dt;

  const kInitJ = 0.5 * I1 * w1 * w1 + 0.5 * I2 * w2 * w2;
  const kFinalJ = 0.5 * (I1 + I2) * omegaFinalRadS * omegaFinalRadS;
  const deltaKThermalLossJ = Math.max(0, kInitJ - kFinalJ);

  let selectedLInitKgM2S = lSysInitKgM2S;
  let selectedLFinalKgM2S = lSysFinalKgM2S;
  if (params.clutchSelectedSystem === 'disk1_only') {
    selectedLInitKgM2S = l1InitKgM2S;
    selectedLFinalKgM2S = l1FinalKgM2S;
  } else if (params.clutchSelectedSystem === 'disk2_only') {
    selectedLInitKgM2S = l2InitKgM2S;
    selectedLFinalKgM2S = l2FinalKgM2S;
  }
  const selectedDeltaLKgM2S = selectedLFinalKgM2S - selectedLInitKgM2S;
  const selectedIsConserved = Math.abs(selectedDeltaLKgM2S) < 1e-6;

  return {
    l1InitKgM2S,
    l2InitKgM2S,
    lSysInitKgM2S,
    omegaFinalRadS,
    l1FinalKgM2S,
    l2FinalKgM2S,
    lSysFinalKgM2S,
    impulseOn1Nms,
    impulseOn2Nms,
    thirdLawSumNms,
    avgInternalTorqueOn1Nm,
    kInitJ,
    kFinalJ,
    deltaKThermalLossJ,
    selectedLInitKgM2S,
    selectedLFinalKgM2S,
    selectedDeltaLKgM2S,
    selectedIsConserved,
  };
}

export function computeDartRodState(params: AngCons64Params): DartRodResult {
  const m = Math.max(0.05, params.dartMassKg);
  const v0 = Math.max(0.2, params.dartSpeedMs);
  const M = Math.max(0.2, params.rodMassKg);
  const L = Math.max(0.5, params.rodLengthM);
  const frac = Math.min(1.0, Math.max(0.15, params.impactFraction));
  const e = Math.min(1.0, Math.max(0.0, params.collisionElasticity));

  const d = frac * L; // impact distance from top end O
  const percussionDistM = (2 / 3) * L;
  const iRodPivotKgM2 = (1 / 3) * M * L * L;
  const iRodCmKgM2 = (1 / 12) * M * L * L;
  const kInitJ = 0.5 * m * v0 * v0;
  const pInitKgMS = m * v0;

  if (params.rodSupport === 'pinned_end') {
    // Conservation of angular momentum about pivot O: m v0 d = m v_p d + I_rod_pivot ω_f
    // Coefficient of restitution at contact point d: (ω_f d - v_p) = e * v0
    // Solving: v_p = ω_f d - e v0 => m v0 d = m d (ω_f d - e v0) + I_rod ω_f
    // => ω_f = (1 + e) m v0 d / (I_rod_pivot + m d²)
    const lInit = m * v0 * d;
    const denom = iRodPivotKgM2 + m * d * d;
    const omegaFinalRadS = ((1 + e) * m * v0 * d) / denom;
    const dartPostSpeedMs = omegaFinalRadS * d - e * v0;
    const rodCmSpeedMs = omegaFinalRadS * (L / 2);

    const lFinal = m * dartPostSpeedMs * d + iRodPivotKgM2 * omegaFinalRadS;
    const pFinal = m * dartPostSpeedMs + M * rodCmSpeedMs;
    const pivotLinearImpulseNs = pFinal - pInitKgMS;
    const kFinalJ =
      0.5 * m * dartPostSpeedMs * dartPostSpeedMs +
      0.5 * iRodPivotKgM2 * omegaFinalRadS * omegaFinalRadS;

    return {
      support: 'pinned_end',
      impactDistM: d,
      percussionDistM,
      iRodPivotKgM2,
      iRodCmKgM2,
      lInitAboutPivotKgM2S: lInit,
      lFinalAboutPivotKgM2S: lFinal,
      lResidualKgM2S: Math.abs(lFinal - lInit),
      omegaFinalRadS,
      dartPostSpeedMs,
      rodCmSpeedMs,
      pInitKgMS,
      pFinalKgMS: pFinal,
      pivotLinearImpulseNs,
      kInitJ,
      kFinalJ,
      deltaKJ: kFinalJ - kInitJ,
      isPercussionSweetSpot: Math.abs(d - percussionDistM) / L < 0.03,
    };
  }

  // free_table: No pivot! Both p and L about rod's initial center of mass are conserved.
  // Offset from rod center is s = d - L/2 (positive below center -> CCW spin).
  const s = d - L / 2;
  // Impulse J transferred from dart to rod at distance s from rod CM:
  // v_p' = v0 - J/m,  v_rod' = J/M,  ω' = J s / I_cm
  // Restitution: (v_rod' + ω' s - v_p') = e v0
  // => J * (1/m + 1/M + s² / I_cm) = (1 + e) v0
  const invEffMass = 1 / m + 1 / M + (s * s) / iRodCmKgM2;
  const J = ((1 + e) * v0) / invEffMass;
  const dartPostSpeedMs = v0 - J / m;
  const rodCmSpeedMs = J / M;
  const omegaFinalRadS = (J * s) / iRodCmKgM2;

  // Angular momentum about rod's initial center (stationary reference point in lab frame)
  const lInit = m * v0 * s;
  const lFinal = m * dartPostSpeedMs * s + iRodCmKgM2 * omegaFinalRadS;
  const pFinal = m * dartPostSpeedMs + M * rodCmSpeedMs;
  const kFinalJ =
    0.5 * m * dartPostSpeedMs * dartPostSpeedMs +
    0.5 * M * rodCmSpeedMs * rodCmSpeedMs +
    0.5 * iRodCmKgM2 * omegaFinalRadS * omegaFinalRadS;

  return {
    support: 'free_table',
    impactDistM: d,
    percussionDistM,
    iRodPivotKgM2,
    iRodCmKgM2,
    lInitAboutPivotKgM2S: lInit,
    lFinalAboutPivotKgM2S: lFinal,
    lResidualKgM2S: Math.abs(lFinal - lInit),
    omegaFinalRadS,
    dartPostSpeedMs,
    rodCmSpeedMs,
    pInitKgMS,
    pFinalKgMS: pFinal,
    pivotLinearImpulseNs: pFinal - pInitKgMS, // identically 0!
    kInitJ,
    kFinalJ,
    deltaKJ: kFinalJ - kInitJ,
    isPercussionSweetSpot: false,
  };
}

export function computeTurntableBoundaryState(
  params: AngCons64Params,
): TurntableBoundaryResult {
  const iDisk = Math.max(1.0, params.turntableInertiaKgM2);
  const R = Math.max(0.5, params.turntableRadiusM);
  const w0 = params.turntableOmegaInitRadS;
  const mw = Math.max(5.0, params.walkerMassKg);
  const vRel = params.walkerRelSpeedMs;
  const tauExt = params.turntableExtTorqueNm;
  const dt = Math.max(0.5, params.turntableDurationS);

  const iWalker = mw * R * R;
  const iTotal = iDisk + iWalker;

  // Initially walker stands still on turntable rotating at w0
  const lDiskInit = iDisk * w0;
  const lWalkerInit = iWalker * w0;
  const lSysInit = lDiskInit + lWalkerInit;

  // External angular impulse from ground brake/motor over dt
  const externalImpulseNms = tauExt * dt;
  const lSysFinal = lSysInit + externalImpulseNms;

  // Final state: walker moves at v_rel relative to rim -> v_ground = ω_f R + v_rel
  // L_sys_final = I_disk ω_f + m_w R (ω_f R + v_rel) = (I_disk + I_walker) ω_f + m_w R v_rel
  const omegaFinalRadS = (lSysFinal - mw * R * vRel) / iTotal;
  const walkerGroundSpeedFinalMs = omegaFinalRadS * R + vRel;

  const lDiskFinal = iDisk * omegaFinalRadS;
  const lWalkerFinal = mw * R * walkerGroundSpeedFinalMs;

  const internalImpulseOnWalkerNms = lWalkerFinal - lWalkerInit;
  const internalImpulseOnDiskNms = -internalImpulseOnWalkerNms; // Newton's 3rd Law pair

  let selectedLInit = lSysInit;
  let selectedLFinal = lSysFinal;
  if (params.turntableBoundary === 'disk_only') {
    selectedLInit = lDiskInit;
    selectedLFinal = lDiskFinal;
  } else if (params.turntableBoundary === 'walker_only') {
    selectedLInit = lWalkerInit;
    selectedLFinal = lWalkerFinal;
  }
  const selectedDeltaL = selectedLFinal - selectedLInit;

  return {
    iDiskKgM2: iDisk,
    iWalkerKgM2: iWalker,
    iTotalKgM2: iTotal,
    omegaInitRadS: w0,
    omegaFinalRadS,
    walkerGroundSpeedFinalMs,
    lDiskInitKgM2S: lDiskInit,
    lWalkerInitKgM2S: lWalkerInit,
    lSysInitKgM2S: lSysInit,
    lDiskFinalKgM2S: lDiskFinal,
    lWalkerFinalKgM2S: lWalkerFinal,
    lSysFinalKgM2S: lSysFinal,
    externalImpulseNms,
    internalImpulseOnDiskNms,
    internalImpulseOnWalkerNms,
    selectedLInitKgM2S: selectedLInit,
    selectedLFinalKgM2S: selectedLFinal,
    selectedDeltaLKgM2S: selectedDeltaL,
    selectedIsConserved: Math.abs(selectedDeltaL) < 1e-6,
    isEnvironmentIsolated: Math.abs(tauExt) < 1e-6,
  };
}

export function computeAngCons64State(params: AngCons64Params): AngCons64Result {
  return {
    skater: computeNonrigidSkaterState(params),
    clutch: computeClutchDisksState(params),
    dartRod: computeDartRodState(params),
    turntable: computeTurntableBoundaryState(params),
  };
}

// ---------------------------------------------------------------------------
// AP Physics C: Mechanics CED Topic 6.4 Suggested Skills (1.C, 2.B, 3.B, 3.C)
// ---------------------------------------------------------------------------

export interface Skill2BStep {
  stepNumber: number;
  label: string;
  formula: string;
  substitution: string;
  result: string;
}

export interface Skill2BPathway {
  title: string;
  governingLaw: string;
  steps: Skill2BStep[];
  unitCheck: string;
}

export function buildSkill2BPathway(
  params: AngCons64Params,
  result: AngCons64Result,
): Skill2BPathway {
  if (params.mode === 'nonrigid_skater') {
    const s = result.skater;
    return {
      title: 'Nonrigid Shape Change: Final Spin & Rotational Energy',
      governingLaw: s.isIsolated
        ? '∑ τ_ext = 0  ⇒  I₀ ω₀ = I_f ω_f'
        : '∑ τ_ext ≠ 0  ⇒  I_f ω_f = I₀ ω₀ + τ_ext Δt',
      steps: [
        {
          stepNumber: 1,
          label: 'Initial & final rotational inertia',
          formula: 'I = I_core + 2 m r²',
          substitution: `I₀ = ${s.iInitKgM2.toFixed(2)} kg·m²,  I_f = ${s.iFinalKgM2.toFixed(2)} kg·m²`,
          result: `I_f / I₀ = ${s.inertiaRatio.toFixed(2)}×`,
        },
        {
          stepNumber: 2,
          label: 'Initial & final angular momentum',
          formula: 'L_f = I₀ ω₀ + τ_ext Δt',
          substitution: `${s.lInitKgM2S.toFixed(2)} + (${params.skaterExtTorqueNm.toFixed(1)})(${params.skaterMorphDurationS.toFixed(1)})`,
          result: `${s.lFinalKgM2S.toFixed(2)} kg·m²/s`,
        },
        {
          stepNumber: 3,
          label: 'Solve final angular velocity',
          formula: 'ω_f = L_f / I_f',
          substitution: `${s.lFinalKgM2S.toFixed(2)} / ${s.iFinalKgM2.toFixed(2)}`,
          result: `${s.omegaFinalRadS.toFixed(2)} rad/s`,
        },
        {
          stepNumber: 4,
          label: 'Audit rotational kinetic energy change',
          formula: 'ΔK = ½ I_f ω_f² − ½ I₀ ω₀²',
          substitution: `${s.kFinalJ.toFixed(1)} J − ${s.kInitJ.toFixed(1)} J`,
          result: `${formatSigned(s.deltaKJ, 1)} J`,
        },
      ],
      unitCheck: '(kg·m²)(rad/s) = kg·m²/s = N·m·s;  ½ I ω² = J',
    };
  }

  if (params.mode === 'clutch_disks') {
    const c = result.clutch;
    return {
      title: 'Coaxial Clutch Lock & Equal–Opposite Impulse',
      governingLaw: 'L_sys = I₁ ω₁ + I₂ ω₂ = (I₁ + I₂) ω_f',
      steps: [
        {
          stepNumber: 1,
          label: 'Sum constituent angular momenta (EK 6.4.A.1)',
          formula: 'L_sys = I₁ ω₁ + I₂ ω₂',
          substitution: `(${params.clutchI1KgM2})(${params.clutchOmega1RadS}) + (${params.clutchI2KgM2})(${params.clutchOmega2RadS})`,
          result: `${c.lSysInitKgM2S.toFixed(2)} kg·m²/s`,
        },
        {
          stepNumber: 2,
          label: 'Solve common locked angular speed',
          formula: 'ω_f = L_sys / (I₁ + I₂)',
          substitution: `${c.lSysInitKgM2S.toFixed(2)} / (${params.clutchI1KgM2} + ${params.clutchI2KgM2})`,
          result: `${c.omegaFinalRadS.toFixed(2)} rad/s`,
        },
        {
          stepNumber: 3,
          label: 'Verify equal & opposite impulses (EK 6.4.A.2.i)',
          formula: 'J_{2→1} = I₁(ω_f − ω₁),  J_{1→2} = I₂(ω_f − ω₂)',
          substitution: `${formatSigned(c.impulseOn1Nms, 2)} vs. ${formatSigned(c.impulseOn2Nms, 2)}`,
          result: 'Sum = 0.00 N·m·s',
        },
        {
          stepNumber: 4,
          label: 'Calculate thermal energy dissipated by slip',
          formula: 'ΔK_loss = K_i − K_f',
          substitution: `${c.kInitJ.toFixed(1)} J − ${c.kFinalJ.toFixed(1)} J`,
          result: `${c.deltaKThermalLossJ.toFixed(1)} J`,
        },
      ],
      unitCheck: 'J = ΔL has units N·m·s = kg·m²/s',
    };
  }

  if (params.mode === 'dart_rod_collision') {
    const dr = result.dartRod;
    return {
      title:
        dr.support === 'pinned_end'
          ? 'Dart–Pinned Rod Collision (L Conserved About Pivot O)'
          : 'Dart–Free Rod Collision (Both p and L_cm Conserved)',
      governingLaw:
        dr.support === 'pinned_end'
          ? 'L_O = m v₀ d = (⅓ M L² + m d²) ω_f  (sticking, e = 0)'
          : 'p = m v₀ = const   AND   L_cm = m v₀ (d − L/2) = const',
      steps: [
        {
          stepNumber: 1,
          label: 'Initial angular momentum of dart',
          formula: dr.support === 'pinned_end' ? 'L_i = m v₀ d' : 'L_cm,i = m v₀ (d − L/2)',
          substitution: `(${params.dartMassKg} kg)(${params.dartSpeedMs} m/s)(${(dr.support === 'pinned_end' ? dr.impactDistM : dr.impactDistM - params.rodLengthM / 2).toFixed(2)} m)`,
          result: `${dr.lInitAboutPivotKgM2S.toFixed(2)} kg·m²/s`,
        },
        {
          stepNumber: 2,
          label: 'Rod rotational inertia',
          formula: dr.support === 'pinned_end' ? 'I_rod = ⅓ M L²' : 'I_cm = 1/12 M L²',
          substitution: `M = ${params.rodMassKg} kg, L = ${params.rodLengthM} m`,
          result: `${(dr.support === 'pinned_end' ? dr.iRodPivotKgM2 : dr.iRodCmKgM2).toFixed(2)} kg·m²`,
        },
        {
          stepNumber: 3,
          label: 'Post-collision angular velocity',
          formula: 'Conserve L with restitution e = ' + params.collisionElasticity.toFixed(1),
          substitution: `L_f = ${dr.lFinalAboutPivotKgM2S.toFixed(2)} kg·m²/s`,
          result: `${dr.omegaFinalRadS.toFixed(2)} rad/s`,
        },
        {
          stepNumber: 4,
          label: 'Horizontal linear impulse from pivot',
          formula: 'J_pin = p_f − p_i',
          substitution: `${dr.pFinalKgMS.toFixed(2)} − ${dr.pInitKgMS.toFixed(2)} kg·m/s`,
          result: `${formatSigned(dr.pivotLinearImpulseNs, 2)} N·s`,
        },
      ],
      unitCheck: '(kg)(m/s)(m) = kg·m²/s;  J_pin = 0 at d = ⅔ L',
    };
  }

  const tt = result.turntable;
  return {
    title: 'Turntable + Walker Recoil & System Boundary Audit',
    governingLaw: tt.isEnvironmentIsolated
      ? 'L_disk + L_walker = (I_d + m R²) ω_f + m R v_rel = L₀'
      : 'L_sys,f = L₀ + τ_ext Δt',
    steps: [
      {
        stepNumber: 1,
        label: 'System initial angular momentum',
        formula: 'L₀ = (I_disk + m_w R²) ω₀',
        substitution: `(${tt.iDiskKgM2.toFixed(1)} + ${tt.iWalkerKgM2.toFixed(1)})(${tt.omegaInitRadS.toFixed(1)})`,
        result: `${tt.lSysInitKgM2S.toFixed(1)} kg·m²/s`,
      },
      {
        stepNumber: 2,
        label: 'Apply ground impulse (if any)',
        formula: 'L_sys,f = L₀ + τ_ext Δt',
        substitution: `${tt.lSysInitKgM2S.toFixed(1)} + (${params.turntableExtTorqueNm})(${params.turntableDurationS})`,
        result: `${tt.lSysFinalKgM2S.toFixed(1)} kg·m²/s`,
      },
      {
        stepNumber: 3,
        label: 'Solve final turntable angular velocity',
        formula: 'ω_f = (L_sys,f − m_w R v_rel) / (I_d + m_w R²)',
        substitution: `(${tt.lSysFinalKgM2S.toFixed(1)} − ${(params.walkerMassKg * params.turntableRadiusM * params.walkerRelSpeedMs).toFixed(1)}) / ${tt.iTotalKgM2.toFixed(1)}`,
        result: `${formatSigned(tt.omegaFinalRadS, 3)} rad/s`,
      },
      {
        stepNumber: 4,
        label: 'Selected system ΔL check',
        formula: `Boundary = ${params.turntableBoundary.replace(/_/g, ' ')}`,
        substitution: `${tt.selectedLFinalKgM2S.toFixed(1)} − ${tt.selectedLInitKgM2S.toFixed(1)}`,
        result: `${formatSigned(tt.selectedDeltaLKgM2S, 1)} kg·m²/s`,
      },
    ],
    unitCheck: 'm R v has units (kg)(m)(m/s) = kg·m²/s',
  };
}

export interface Skill2BQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<AngCons64Params>;
}

export const SKILL_2B_QUESTIONS: Skill2BQuestion[] = [
  {
    id: '64-2b-1',
    prompt: 'A rotor (I_core = 1.0 kg·m²) carries two 2.0 kg masses at r₀ = 1.5 m spinning at 2.0 rad/s (τ_ext = 0). If the masses pull inward to r_f = 0.5 m, what is the new angular speed ω_f?',
    choices: ['2.0 rad/s', '6.0 rad/s', '10.0 rad/s', '18.0 rad/s'],
    correctIndex: 2,
    explanation: 'I₀ = 1.0 + 2(2.0)(1.5²) = 10.0 kg·m² ⇒ L = 20.0 kg·m²/s. I_f = 1.0 + 2(2.0)(0.5²) = 2.0 kg·m² ⇒ ω_f = 20.0 / 2.0 = 10.0 rad/s.',
    preset: { mode: 'nonrigid_skater', skaterCoreInertiaKgM2: 1.0, skaterMassEachKg: 2.0, skaterRadiusInitM: 1.5, skaterRadiusFinalM: 0.5, skaterOmegaInitRadS: 2.0, skaterExtTorqueNm: 0 },
  },
  {
    id: '64-2b-2',
    prompt: 'Disk 1 (I₁ = 4.0 kg·m², ω₁ = +6.0 rad/s) locks via friction with stationary Disk 2 (I₂ = 2.0 kg·m², ω₂ = 0). What is the common final angular speed ω_f and angular impulse on Disk 2?',
    choices: ['+4.0 rad/s and +8.0 N·m·s', '+3.0 rad/s and +6.0 N·m·s', '+4.0 rad/s and −8.0 N·m·s', '+6.0 rad/s and 0 N·m·s'],
    correctIndex: 0,
    explanation: 'L_sys = (4)(6) + 0 = 24 kg·m²/s ⇒ ω_f = 24 / (4 + 2) = +4.0 rad/s. Impulse on Disk 2 is J_{1→2} = ΔL₂ = 2.0(4.0 − 0) = +8.0 N·m·s.',
    preset: { mode: 'clutch_disks', clutchI1KgM2: 4.0, clutchOmega1RadS: 6.0, clutchI2KgM2: 2.0, clutchOmega2RadS: 0.0, clutchSelectedSystem: 'disk2_only' },
  },
  {
    id: '64-2b-3',
    prompt: 'A 0.5 kg dart moving at 10 m/s hits and sticks to the free end (d = 2.0 m) of a uniform 3.0 kg, 2.0 m rod pinned at its top end. What is ω_f right after impact?',
    choices: ['1.00 rad/s', '1.67 rad/s', '2.50 rad/s', '5.00 rad/s'],
    correctIndex: 1,
    explanation: 'L_i = m v₀ d = (0.5)(10)(2.0) = 10 kg·m²/s. I_tot = ⅓(3.0)(2.0²) + (0.5)(2.0²) = 4.0 + 2.0 = 6.0 kg·m² ⇒ ω_f = 10 / 6.0 = 1.67 rad/s.',
    preset: { mode: 'dart_rod_collision', rodSupport: 'pinned_end', dartMassKg: 0.5, dartSpeedMs: 10, rodMassKg: 3.0, rodLengthM: 2.0, impactFraction: 1.0, collisionElasticity: 0 },
  },
  {
    id: '64-2b-4',
    prompt: 'A 50 kg student stands at the rim of a stationary frictionless turntable (I_disk = 20 kg·m², R = 2.0 m). They start walking CCW at v_rel = +2.2 m/s relative to the rim. What is the turntable’s recoil ω_f?',
    choices: ['0.00 rad/s', '−1.00 rad/s', '+1.00 rad/s', '−2.20 rad/s'],
    correctIndex: 1,
    explanation: 'I_w = m R² = 50(4) = 200 kg·m², I_tot = 220 kg·m². With L₀ = 0, ω_f = −m R v_rel / I_tot = −(50)(2)(2.2) / 220 = −1.00 rad/s (CW).',
    preset: { mode: 'system_boundary_torque', turntableInertiaKgM2: 20, turntableRadiusM: 2.0, turntableOmegaInitRadS: 0, walkerMassKg: 50, walkerRelSpeedMs: 2.2, turntableExtTorqueNm: 0, turntableBoundary: 'disk_and_walker' },
  },
  {
    id: '64-2b-5',
    prompt: 'Two counter-rotating disks (I₁ = 4.0 kg·m² at +5.0 rad/s; I₂ = 4.0 kg·m² at −5.0 rad/s) drop together and lock. What are the final ω_f and kinetic energy converted to heat?',
    choices: ['0 rad/s and 100 J', '+5.0 rad/s and 0 J', '0 rad/s and 0 J', '+2.5 rad/s and 50 J'],
    correctIndex: 0,
    explanation: 'L_sys = +20 + (−20) = 0 ⇒ ω_f = 0 rad/s! Every joule of initial K_i = ½(4)(25) + ½(4)(25) = 100 J converts to thermal energy.',
    preset: { mode: 'clutch_disks', clutchI1KgM2: 4.0, clutchOmega1RadS: 5.0, clutchI2KgM2: 4.0, clutchOmega2RadS: -5.0, clutchSelectedSystem: 'both_disks' },
  },
];

export interface Skill3BClaim {
  id: string;
  statement: string;
  isTrue: boolean;
  cedRef: string;
  explanation: string;
  preset: Partial<AngCons64Params>;
}

export const SKILL_3B_CLAIMS: Skill3BClaim[] = [
  {
    id: '64-3b-1',
    statement: 'When an isolated spinning skater pulls their arms inward, both their angular momentum L and rotational kinetic energy K_rot remain constant.',
    isTrue: false,
    cedRef: 'EK 6.4.A.2.iii',
    explanation:
      'FALSE! With ∑ τ_ext = 0, L = Iω stays constant, so halving I doubles ω — and K_rot = L²/(2I) DOUBLES because the skater does positive internal radial work pulling mass inward.',
    preset: { mode: 'nonrigid_skater', skaterCoreInertiaKgM2: 1.0, skaterMassEachKg: 2.0, skaterRadiusInitM: 1.5, skaterRadiusFinalM: 0.5, skaterOmegaInitRadS: 2.0, skaterExtTorqueNm: 0 },
  },
  {
    id: '64-3b-2',
    statement: 'When two coaxial disks lock together via kinetic friction, total angular momentum of the two-disk system is conserved even though kinetic friction dissipates mechanical energy.',
    isTrue: true,
    cedRef: 'EK 6.4.A.2.i–ii & 6.4.B.2',
    explanation:
      'TRUE! Kinetic friction between the disks is an INTERNAL interaction producing equal and opposite angular impulses (J_{2→1} = −J_{1→2}), so net external torque is zero and L₁ + L₂ stays constant.',
    preset: { mode: 'clutch_disks', clutchI1KgM2: 4.0, clutchOmega1RadS: 6.0, clutchI2KgM2: 2.0, clutchOmega2RadS: 0.0, clutchSelectedSystem: 'both_disks' },
  },
  {
    id: '64-3b-3',
    statement: 'When a dart strikes and sticks to a pinned uniform rod, BOTH total linear momentum and angular momentum about the pivot are conserved for any impact position d.',
    isTrue: false,
    cedRef: 'EK 6.4.B.2 & 6.4.B.3',
    explanation:
      'FALSE! Angular momentum about the pin O is conserved (pin force acts at r = 0 ⇒ τ_pin = 0), but the pin generally exerts a nonzero external linear impulse J_pin ≠ 0 (except at the center of percussion d = ⅔ L).',
    preset: { mode: 'dart_rod_collision', rodSupport: 'pinned_end', dartMassKg: 0.5, dartSpeedMs: 10, rodMassKg: 3.0, rodLengthM: 2.0, impactFraction: 1.0, collisionElasticity: 0 },
  },
  {
    id: '64-3b-4',
    statement: 'Choosing ONLY the lower disk as the system during a clutch drop changes whether angular momentum is conserved for the selected system.',
    isTrue: true,
    cedRef: 'LO 6.4.B & EK 6.4.B.3',
    explanation:
      'TRUE! For {Disk 1 alone}, friction from Disk 2 crosses the system boundary as a nonzero EXTERNAL torque, transferring angular momentum J_{2→1} out of Disk 1 into Disk 2.',
    preset: { mode: 'clutch_disks', clutchI1KgM2: 4.0, clutchOmega1RadS: 6.0, clutchI2KgM2: 2.0, clutchOmega2RadS: 0.0, clutchSelectedSystem: 'disk1_only' },
  },
  {
    id: '64-3b-5',
    statement: 'If a student walks counterclockwise on a frictionless stationary turntable, the turntable must recoil clockwise so that the combined system maintains zero total angular momentum.',
    isTrue: true,
    cedRef: 'EK 6.4.A.1 & 6.4.A.2.ii',
    explanation:
      'TRUE! Starting from rest (L_sys = 0) with zero external torque from the ground, shoe friction is internal: L_disk + L_walker = 0 ⇒ L_disk = −L_walker (clockwise recoil).',
    preset: { mode: 'system_boundary_torque', turntableInertiaKgM2: 12, turntableRadiusM: 2.0, turntableOmegaInitRadS: 0, walkerMassKg: 50, walkerRelSpeedMs: 2.0, turntableExtTorqueNm: 0, turntableBoundary: 'disk_and_walker' },
  },
  {
    id: '64-3b-6',
    statement: 'If a nonzero external brake torque acts on a turntable-plus-walker system, angular momentum is destroyed rather than transferred.',
    isTrue: false,
    cedRef: 'EK 6.4.B.1 & 6.4.B.3',
    explanation:
      'FALSE! Angular momentum is conserved in ALL interactions (6.4.B.1). A nonzero external brake torque transfers ΔL = ∫ τ_ext dt between the turntable system and Earth/environment.',
    preset: { mode: 'system_boundary_torque', turntableInertiaKgM2: 12, turntableRadiusM: 2.0, turntableOmegaInitRadS: 2.0, walkerMassKg: 50, walkerRelSpeedMs: 0, turntableExtTorqueNm: -10, turntableDurationS: 2.0, turntableBoundary: 'disk_and_walker' },
  },
];

export interface Skill3CEvidenceRow {
  label: string;
  value: string;
  tone: 'emerald' | 'amber' | 'rose' | 'sky';
}

export function buildSkill3CEvidence(
  params: AngCons64Params,
  result: AngCons64Result,
): Skill3CEvidenceRow[] {
  if (params.mode === 'nonrigid_skater') {
    const s = result.skater;
    return [
      { label: 'Selected System', value: 'Rotor Core + Both Sliding Masses', tone: 'sky' },
      { label: 'Net External Torque ∑ τ_ext', value: `${params.skaterExtTorqueNm.toFixed(1)} N·m`, tone: s.isIsolated ? 'emerald' : 'rose' },
      { label: 'System ΔL = L_f − L₀', value: `${formatSigned(s.deltaLKgM2S, 2)} kg·m²/s`, tone: s.isIsolated ? 'emerald' : 'rose' },
      { label: 'Internal Radial Work (ΔK_int)', value: `${formatSigned(s.internalWorkJ, 1)} J`, tone: 'amber' },
    ];
  }
  if (params.mode === 'clutch_disks') {
    const c = result.clutch;
    return [
      { label: 'Selected Boundary', value: params.clutchSelectedSystem.replace(/_/g, ' '), tone: 'sky' },
      { label: 'Newton 3rd Law Check (J₁ + J₂)', value: `${c.thirdLawSumNms.toFixed(3)} N·m·s`, tone: 'emerald' },
      { label: 'Selected System ΔL', value: `${formatSigned(c.selectedDeltaLKgM2S, 2)} kg·m²/s`, tone: c.selectedIsConserved ? 'emerald' : 'rose' },
      { label: 'Friction Thermal Dissipation', value: `−${c.deltaKThermalLossJ.toFixed(1)} J`, tone: 'amber' },
    ];
  }
  if (params.mode === 'dart_rod_collision') {
    const dr = result.dartRod;
    return [
      { label: 'Support & Reference Axis', value: dr.support === 'pinned_end' ? 'Pinned End O (τ_pin = 0)' : 'Free Table COM (F_ext = 0)', tone: 'sky' },
      { label: 'Angular Momentum |L_f − L_i|', value: `${dr.lResidualKgM2S.toFixed(4)} kg·m²/s`, tone: 'emerald' },
      { label: 'External Pivot Impulse J_pin', value: `${formatSigned(dr.pivotLinearImpulseNs, 2)} N·s`, tone: Math.abs(dr.pivotLinearImpulseNs) < 0.05 ? 'emerald' : 'rose' },
      { label: 'Mechanical Energy ΔK', value: `${formatSigned(dr.deltaKJ, 1)} J`, tone: 'amber' },
    ];
  }
  const tt = result.turntable;
  return [
    { label: 'Selected Boundary', value: params.turntableBoundary.replace(/_/g, ' '), tone: 'sky' },
    { label: 'Ground Brake Torque τ_ext', value: `${params.turntableExtTorqueNm.toFixed(1)} N·m`, tone: tt.isEnvironmentIsolated ? 'emerald' : 'rose' },
    { label: 'Selected System ΔL', value: `${formatSigned(tt.selectedDeltaLKgM2S, 2)} kg·m²/s`, tone: tt.selectedIsConserved ? 'emerald' : 'rose' },
    { label: 'Conservation Status', value: tt.selectedIsConserved ? 'Conserved (∑ τ_ext = 0)' : 'Transferred across boundary', tone: tt.selectedIsConserved ? 'emerald' : 'amber' },
  ];
}

export interface Skill3CChallenge {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<AngCons64Params>;
}

export const SKILL_3C_CHALLENGES: Skill3CChallenge[] = [
  {
    id: '64-3c-1',
    prompt: 'In the Nonrigid Skater lab (τ_ext = 0), which piece of graph/data evidence best justifies why pulling masses inward increases K_rot even though L is constant?',
    choices: [
      'The external torque graph has positive area equal to ΔK',
      'L(t) remains flat while I(t) drops, so K_rot = L²/(2I) rises because internal radial forces do positive work',
      'Angular speed ω remains constant while mass increases',
      'K_rot actually decreases to conserve mechanical energy',
    ],
    correctIndex: 1,
    explanation: 'A flat L(t) curve proves ∑ τ_ext = 0; since K_rot = L²/(2I), decreasing I via inward internal work raises K_rot cleanly.',
    preset: { mode: 'nonrigid_skater', skaterRadiusInitM: 1.6, skaterRadiusFinalM: 0.4, skaterExtTorqueNm: 0 },
  },
  {
    id: '64-3c-2',
    prompt: 'During the Coaxial Clutch lock, what experimental evidence confirms EK 6.4.A.2.i (Newton’s 3rd Law for angular impulse)?',
    choices: [
      'Both disks finish with the same kinetic energy',
      'The area under τ_{2→1}(t) on Disk 1 equals the negative of the area under τ_{1→2}(t) on Disk 2, giving ΔL₁ = −ΔL₂',
      'Disk 1 keeps its original angular velocity',
      'Both L₁(t) and L₂(t) slope upward together',
    ],
    correctIndex: 1,
    explanation: 'Mirror-symmetric L₁(t) and L₂(t) transitions with ΔL₁ + ΔL₂ = 0 directly manifest Newton’s third law (J_{2→1} = −J_{1→2}).',
    preset: { mode: 'clutch_disks', clutchI1KgM2: 4.0, clutchOmega1RadS: 6.0, clutchI2KgM2: 2.0, clutchOmega2RadS: -3.0, clutchSelectedSystem: 'both_disks' },
  },
  {
    id: '64-3c-3',
    prompt: 'At what impact location on a pinned uniform rod does the pivot exert ZERO horizontal impulse (making both linear AND angular momentum conserved during the hit)?',
    choices: [
      'At the pivot itself (d = 0)',
      'At the rod’s midpoint (d = ½ L)',
      'At the center of percussion (d = ⅔ L)',
      'At the far tip (d = L)',
    ],
    correctIndex: 2,
    explanation: 'Setting M v_cm = M (L/2) ω_f = m (v₀ − v_p) yields d = I_rod / (M · L/2) = (⅓ M L²)/(½ M L) = ⅔ L — the center of percussion!',
    preset: { mode: 'dart_rod_collision', rodSupport: 'pinned_end', rodLengthM: 2.1, impactFraction: 0.667, collisionElasticity: 0 },
  },
  {
    id: '64-3c-4',
    prompt: 'How does switching the system boundary from {Turntable + Walker} to {Turntable Only} (with τ_ext = 0 from Earth) alter the justification of angular momentum conservation?',
    choices: [
      'The physics of the recoil reverses direction',
      'Shoe friction changes from an internal torque (ΔL_sys = 0) to an external torque on the turntable (ΔL_disk ≠ 0)',
      'Total angular momentum of the universe is no longer conserved',
      'The turntable stops recoiling when you redefine the boundary',
    ],
    correctIndex: 1,
    explanation: 'LO 6.4.B: Physical motion never depends on our choice of boundary, but classifying a torque as internal vs. external determines whether ΔL_selected is zero or nonzero!',
    preset: { mode: 'system_boundary_torque', turntableExtTorqueNm: 0, turntableBoundary: 'disk_only', walkerRelSpeedMs: 2.5 },
  },
];
