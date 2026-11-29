/**
 * AP Physics C: Electricity & Magnetism — Topic 9.3: Conservation of Electric Energy
 * Pure TypeScript physics engine (zero React / Three.js dependencies)
 *
 * Course & Exam Description (CED) Alignment:
 *  - LO 9.3.A: Describe changes in a system due to a difference in electric potential
 *              between two locations.
 *  - EK 9.3.A.1: ΔU_E = q ΔV
 *  - EK 9.3.A.2: ΔK + ΔU_E = 0  =>  K_i + q V_i = K_f + q V_f  =>  ΔK = -q ΔV
 *  - Suggested Skills: 1.A (Diagrams/Tables/Charts), 2.C (Compare quantities),
 *                      2.D (Predict scaling/functional dependence),
 *                      3.A (Experimental procedures), 3.C (Justify claims with evidence)
 *
 * Exact SI-Consistent Scaled Lab Units (zero fudge factors):
 *  - Charge q, Q:       μC  (10^-6 C)
 *  - Potential V, ΔV:   kV  (10^3 V)
 *  - Energy U_E, K, E:  mJ  (10^-3 J)  ->  1 μC × 1 kV = 1 mJ  (EXACT!)
 *  - Mass m:            g   (10^-3 kg)
 *  - Speed v:           m/s            ->  ½ × (1 g) × (1 m/s)² = 0.5 mJ (EXACT!)
 *  - Distance x, r, d:  m
 *  - Electric field E:  kV/m           ->  1 μC × 1 kV/m = 1 mN;  1 mN / 1 g = 1 m/s² (EXACT!)
 *  - Coulomb constant:  k_e = 8.9875517923 kV·m/μC  (EXACT: 8.98755e9 N·m²/C² × 10^-6 C / 10^3 V)
 */

export const K_COULOMB_93 = 8.9875517923; // kV·m / μC

export type Energy93Mode =
  | 'plate_accelerator'
  | 'particle_race'
  | 'point_scattering'
  | 'equipotential_track';

export type RacePreset93 = 'proton_alpha' | 'double_charge' | 'quad_mass' | 'deuteron_he3';

export interface Energy93Params {
  mode: Energy93Mode;

  // Mode 1: Parallel-Plate Accelerator / Braking Chamber
  plateVaKV: number; // Left plate potential V_A (kV)
  plateVbKV: number; // Right plate potential V_B (kV)
  plateSpanM: number; // Plate separation d (m)
  plateQMicroC: number; // Moving charge q (μC)
  plateMassG: number; // Particle mass m (g)
  plateV0MS: number; // Launch speed v_0 at Plate A (m/s, toward +x)
  plateProgress: number; // Normalized travel position along accessible span [0, 1]

  // Mode 2: Dual-Particle Race (Skills 2.C & 2.D)
  racePreset: RacePreset93;
  raceDeltaVKV: number; // V_A - V_B accelerating potential drop (kV, >0 means Plate A higher)
  raceSpanM: number; // Chamber length d (m)
  raceQaMicroC: number; // Particle A charge (μC, >0)
  raceMaG: number; // Particle A mass (g)
  raceQbMicroC: number; // Particle B charge (μC, >0)
  raceMbG: number; // Particle B mass (g)
  raceTimeS: number; // Elapsed time t (s)

  // Mode 3: Coulomb Scattering & Distance of Closest Approach
  scatSourceQMicroC: number; // Fixed source charge Q (μC)
  scatProjQMicroC: number; // Incoming projectile charge q (μC)
  scatMassG: number; // Projectile mass m (g)
  scatR0M: number; // Initial launch distance r_0 (m)
  scatV0MS: number; // Launch speed inward v_0 (m/s)
  scatProgress: number; // Normalized scrub progress [0, 1] (0 = r_0, 1 = r_min / capture)

  // Mode 4: Potential Landscape & Turning Points
  trackVScaleKV: number; // Potential landscape amplitude (kV)
  trackQMicroC: number; // Test charge q (μC) — flipping sign inverts U_E(x)!
  trackMassG: number; // Particle mass m (g)
  trackK0MJ: number; // Initial kinetic energy K_i at starting x_0 (mJ)
  trackXStartM: number; // Launch position x_0 (m)
  trackXCurrentM: number; // Current particle position x (m)

  // Visual overlays
  showEnergyPlinth: boolean;
  showVectors: boolean;
  showEquipotentials: boolean;
  showTrajectoryTrail: boolean;
}

export const DEFAULT_ENERGY93_PARAMS: Energy93Params = {
  mode: 'plate_accelerator',

  plateVaKV: 8.0,
  plateVbKV: 2.0,
  plateSpanM: 4.0,
  plateQMicroC: 2.0,
  plateMassG: 1.5,
  plateV0MS: 2.0,
  plateProgress: 0.45,

  racePreset: 'proton_alpha',
  raceDeltaVKV: 6.0,
  raceSpanM: 4.0,
  raceQaMicroC: 1.0,
  raceMaG: 1.0,
  raceQbMicroC: 2.0,
  raceMbG: 4.0,
  raceTimeS: 0.72,

  scatSourceQMicroC: 4.0,
  scatProjQMicroC: 1.5,
  scatMassG: 1.5,
  scatR0M: 3.6,
  scatV0MS: 6.5,
  scatProgress: 0.58,

  trackVScaleKV: 5.0,
  trackQMicroC: 1.5,
  trackMassG: 1.5,
  trackK0MJ: 4.5,
  trackXStartM: -1.85,
  trackXCurrentM: -0.75,

  showEnergyPlinth: true,
  showVectors: true,
  showEquipotentials: true,
  showTrajectoryTrail: true,
};

export const RACE_PRESET_CONFIGS: Record<
  RacePreset93,
  {
    label: string;
    nameA: string;
    nameB: string;
    qa: number;
    ma: number;
    qb: number;
    mb: number;
    note: string;
  }
> = {
  proton_alpha: {
    label: 'Proton vs. Alpha',
    nameA: 'Proton (+1q, 1m)',
    nameB: 'Alpha (+2q, 4m)',
    qa: 1.0,
    ma: 1.0,
    qb: 2.0,
    mb: 4.0,
    note: 'Alpha gains 2× kinetic energy (ΔK = −qΔV), yet reaches only 1/√2 ≈ 0.707× the proton speed because m_α = 4m_p.',
  },
  double_charge: {
    label: '1q vs. 2q (Same m)',
    nameA: 'Ion A (+1q, 1m)',
    nameB: 'Ion B (+2q, 1m)',
    qa: 1.0,
    ma: 1.0,
    qb: 2.0,
    mb: 1.0,
    note: 'Doubling q at equal mass doubles ΔK and scales final speed by √2 ≈ 1.414×.',
  },
  quad_mass: {
    label: '1m vs. 4m (Same q)',
    nameA: 'Light (+1q, 1m)',
    nameB: 'Heavy (+1q, 4m)',
    qa: 1.0,
    ma: 1.0,
    qb: 1.0,
    mb: 4.0,
    note: 'Identical charge q gives IDENTICAL ΔK = −qΔV, while 4× mass cuts final speed exactly in half (v_B = ½ v_A).',
  },
  deuteron_he3: {
    label: 'Deuteron vs. He-3',
    nameA: 'Deuteron (+1q, 2m)',
    nameB: 'He-3 (+2q, 3m)',
    qa: 1.0,
    ma: 2.0,
    qb: 2.0,
    mb: 3.0,
    note: 'He-3 has larger charge-to-mass ratio (2/3 vs 1/2), winning the race with v_B/v_A = √(4/3) ≈ 1.155×.',
  },
};

export interface PlateAcceleratorResult93 {
  xM: number;
  maxReachableXM: number;
  vAKV: number;
  vBKV: number;
  vCurrentKV: number;
  deltaVFullKV: number; // V_B - V_A
  deltaVCurrentKV: number; // V(x) - V_A
  exKVPerM: number; // - (V_B - V_A) / d
  forceMN: number; // q * E_x
  accelMS2: number; // F / m
  kInitialMJ: number;
  uInitialMJ: number;
  eTotalMJ: number;
  kCurrentMJ: number;
  uCurrentMJ: number;
  deltaKCurrentMJ: number;
  deltaUCurrentMJ: number;
  speedCurrentMS: number;
  velSignedMS: number;
  kFinalAtBMJ: number | null; // null if blocked before Plate B
  vFinalAtBMS: number | null;
  hasTurningPoint: boolean;
  turningPointXM: number | null;
  turningPointVKV: number | null;
  regime: 'accelerating' | 'decelerating_reaches' | 'turning_point' | 'zero_field';
  flightDurationS: number; // Time to cross plate (or reach turning point)
}

export interface RaceParticleState93 {
  name: string;
  qMicroC: number;
  massG: number;
  xM: number;
  finished: boolean;
  finishTimeS: number;
  vCurrentKV: number;
  kCurrentMJ: number;
  uCurrentMJ: number;
  eTotalMJ: number;
  deltaKFinalMJ: number;
  speedCurrentMS: number;
  vFinalMS: number;
  accelMS2: number;
}

export interface ParticleRaceResult93 {
  vAKV: number;
  vBKV: number;
  deltaVKV: number; // V_B - V_A (negative when accelerating +q)
  exKVPerM: number;
  particleA: RaceParticleState93;
  particleB: RaceParticleState93;
  ratioDeltaKBOverA: number;
  ratioVFinalBOverA: number;
  ratioTimeBOverA: number;
  winner: 'A' | 'B' | 'tie';
  maxRaceDurationS: number;
}

export interface PointScatteringResult93 {
  rM: number;
  r0M: number;
  rMinM: number; // Closest approach (repulsive) or inner capture radius (attractive)
  isRepulsive: boolean;
  isNeutral: boolean;
  v0KV: number;
  vCurrentKV: number;
  vAtRMinKV: number;
  u0MJ: number;
  k0MJ: number;
  eTotalMJ: number;
  uCurrentMJ: number;
  kCurrentMJ: number;
  deltaUCurrentMJ: number;
  deltaKCurrentMJ: number;
  speedCurrentMS: number;
  forceRadialMN: number; // + outward, - inward
  escapeSpeedMS: number | null; // Defined for attractive pairs
  boundState: boolean; // E_tot < 0 for attractive pairs
}

export interface TrackSample93 {
  xM: number;
  vKV: number;
  uMJ: number;
  kMJ: number;
  forbidden: boolean;
}

export interface EquipotentialTrackResult93 {
  xM: number;
  xStartM: number;
  vStartKV: number;
  vCurrentKV: number;
  uStartMJ: number;
  uCurrentMJ: number;
  kStartMJ: number;
  kCurrentMJ: number;
  eTotalMJ: number;
  deltaUCurrentMJ: number;
  deltaKCurrentMJ: number;
  speedCurrentMS: number;
  exKVPerM: number;
  forceXMN: number;
  isCurrentForbidden: boolean;
  turningPointsXM: number[];
  samples: TrackSample93[];
  uMinMJ: number;
  uMaxMJ: number;
}

export interface StateTableRow93 {
  label: string;
  positionLabel: string;
  vKV: number;
  uMJ: number;
  kMJ: number;
  eTotalMJ: number;
  speedMS: number;
}

export interface EnergyCurvePoint93 {
  s: number; // x or r
  vKV: number;
  uMJ: number;
  kMJ: number;
  eTotalMJ: number;
  forbidden?: boolean;
}

export interface ComparisonMetric93 {
  metric: string;
  symbol: string;
  scenarioALabel: string;
  scenarioBLabel: string;
  valueA: string;
  valueB: string;
  ratioText: string;
  physicsLaw: string;
}

export interface ScalingPredictionResult93 {
  multQ: number;
  multDV: number;
  multM: number;
  factorDeltaU: number;
  factorDeltaK: number;
  factorSpeed: number;
  factorAccel: number;
  factorTime: number;
  baseDeltaKMJ: number;
  newDeltaKMJ: number;
  baseSpeedMS: number;
  newSpeedMS: number;
  summary: string;
}

export interface Energy93Evaluation {
  mode: Energy93Mode;
  plate: PlateAcceleratorResult93;
  race: ParticleRaceResult93;
  scattering: PointScatteringResult93;
  track: EquipotentialTrackResult93;

  // Unified headline energy metrics for plinth & HUD
  activeKMJ: number;
  activeUMJ: number;
  activeETotalMJ: number;
  activeDeltaKMJ: number;
  activeDeltaUMJ: number;
  activeDeltaVKV: number;
  activeSpeedMS: number;
  conservationErrorMJ: number;

  // Skill 1.A (Table & Curves)
  stateTable: StateTableRow93[];
  curveXLabel: string;
  curveCurrentX: number;
  energyCurve: EnergyCurvePoint93[];

  // Skill 2.C (Quantitative Comparison)
  comparisonHeading: string;
  comparisons: ComparisonMetric93[];

  headlineInsight: string;
}

export function clamp93(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

/**
 * Smooth potential landscape V(x) in kV over x in [-2.4, 2.4] m
 */
export function evaluateTrackPotentialKV(xM: number, vScaleKV: number): number {
  const peakLeft = 0.95 * Math.exp(-((xM + 1.35) * (xM + 1.35)) / 0.52);
  const wellCenter = -0.78 * Math.exp(-((xM + 0.05) * (xM + 0.05)) / 0.42);
  const barrierRight = 1.22 * Math.exp(-((xM - 1.25) * (xM - 1.25)) / 0.38);
  return vScaleKV * (peakLeft + wellCenter + barrierRight);
}

/**
 * Analytic derivative dV/dx (kV/m) for E_x = -dV/dx on the potential landscape
 */
export function evaluateTrackDerivativeKVPerM(xM: number, vScaleKV: number): number {
  const dPeakLeft =
    0.95 * (-2 * (xM + 1.35) / 0.52) * Math.exp(-((xM + 1.35) * (xM + 1.35)) / 0.52);
  const dWellCenter =
    -0.78 * (-2 * (xM + 0.05) / 0.42) * Math.exp(-((xM + 0.05) * (xM + 0.05)) / 0.42);
  const dBarrierRight =
    1.22 * (-2 * (xM - 1.25) / 0.38) * Math.exp(-((xM - 1.25) * (xM - 1.25)) / 0.38);
  return vScaleKV * (dPeakLeft + dWellCenter + dBarrierRight);
}

export function evaluatePlateAccelerator93(params: Energy93Params): PlateAcceleratorResult93 {
  const vAKV = clamp93(params.plateVaKV, -12, 12);
  const vBKV = clamp93(params.plateVbKV, -12, 12);
  const d = clamp93(params.plateSpanM, 1.5, 5.0);
  const q = clamp93(params.plateQMicroC, -5, 5);
  const m = clamp93(params.plateMassG, 0.4, 8.0);
  const v0 = clamp93(params.plateV0MS, 0, 10);
  const progress = clamp93(params.plateProgress, 0, 1);

  const deltaVFullKV = vBKV - vAKV;
  const exKVPerM = -deltaVFullKV / d;
  const forceMN = q * exKVPerM;
  const accelMS2 = forceMN / m;

  const kInitialMJ = 0.5 * m * v0 * v0;
  const uInitialMJ = q * vAKV;
  const eTotalMJ = kInitialMJ + uInitialMJ;

  const deltaUFullMJ = q * deltaVFullKV;
  const kAtBTheoretical = kInitialMJ - deltaUFullMJ;

  let regime: PlateAcceleratorResult93['regime'] = 'zero_field';
  let hasTurningPoint = false;
  let turningPointXM: number | null = null;
  let turningPointVKV: number | null = null;
  let maxReachableXM = d;

  if (Math.abs(deltaUFullMJ) < 1e-6) {
    regime = 'zero_field';
  } else if (deltaUFullMJ < 0) {
    regime = 'accelerating';
  } else if (kAtBTheoretical >= 0) {
    regime = 'decelerating_reaches';
  } else {
    regime = 'turning_point';
    hasTurningPoint = true;
    // Turning occurs where K(x) = 0 => q * (V(x) - V_A) = K_i => x_turn / d = K_i / (q * ΔV_full)
    const frac = clamp93(kInitialMJ / deltaUFullMJ, 0.02, 0.995);
    turningPointXM = frac * d;
    turningPointVKV = vAKV + (vBKV - vAKV) * frac;
    maxReachableXM = turningPointXM;
  }

  const xM = progress * maxReachableXM;
  const vCurrentKV = vAKV + (deltaVFullKV * xM) / d;
  const deltaVCurrentKV = vCurrentKV - vAKV;
  const uCurrentMJ = q * vCurrentKV;
  const deltaUCurrentMJ = uCurrentMJ - uInitialMJ;
  const kCurrentMJ = Math.max(0, eTotalMJ - uCurrentMJ);
  const deltaKCurrentMJ = kCurrentMJ - kInitialMJ;
  const speedCurrentMS = Math.sqrt(Math.max(0, (2 * kCurrentMJ) / m));
  const velSignedMS = speedCurrentMS;

  const kFinalAtBMJ = hasTurningPoint ? null : Math.max(0, kAtBTheoretical);
  const vFinalAtBMS =
    kFinalAtBMJ === null ? null : Math.sqrt(Math.max(0, (2 * kFinalAtBMJ) / m));

  // Compute exact travel duration across maxReachableXM for smooth animation
  let flightDurationS = 1.0;
  if (hasTurningPoint && Math.abs(accelMS2) > 1e-5) {
    flightDurationS = Math.max(0.25, v0 / Math.abs(accelMS2));
  } else if (Math.abs(accelMS2) > 1e-5) {
    const vf = vFinalAtBMS ?? v0;
    flightDurationS = Math.max(0.2, Math.abs(vf - v0) / Math.abs(accelMS2));
  } else if (v0 > 1e-4) {
    flightDurationS = d / v0;
  }

  return {
    xM,
    maxReachableXM,
    vAKV,
    vBKV,
    vCurrentKV,
    deltaVFullKV,
    deltaVCurrentKV,
    exKVPerM,
    forceMN,
    accelMS2,
    kInitialMJ,
    uInitialMJ,
    eTotalMJ,
    kCurrentMJ,
    uCurrentMJ,
    deltaKCurrentMJ,
    deltaUCurrentMJ,
    speedCurrentMS,
    velSignedMS,
    kFinalAtBMJ,
    vFinalAtBMS,
    hasTurningPoint,
    turningPointXM,
    turningPointVKV,
    regime,
    flightDurationS,
  };
}

export function evaluateParticleRace93(params: Energy93Params): ParticleRaceResult93 {
  const dropKV = clamp93(params.raceDeltaVKV, 1.0, 12.0);
  const d = clamp93(params.raceSpanM, 2.0, 5.0);
  const vAKV = dropKV;
  const vBKV = 0;
  const deltaVKV = vBKV - vAKV; // -dropKV
  const exKVPerM = dropKV / d;

  const qa = clamp93(params.raceQaMicroC, 0.5, 5.0);
  const ma = clamp93(params.raceMaG, 0.5, 8.0);
  const qb = clamp93(params.raceQbMicroC, 0.5, 5.0);
  const mb = clamp93(params.raceMbG, 0.5, 8.0);
  const t = Math.max(0, params.raceTimeS);

  const presetMeta = RACE_PRESET_CONFIGS[params.racePreset];

  const evalOne = (name: string, q: number, m: number): RaceParticleState93 => {
    const accel = (q * exKVPerM) / m;
    const finishTimeS = Math.sqrt((2 * d) / Math.max(1e-6, accel));
    const finished = t >= finishTimeS;
    const tClamped = Math.min(t, finishTimeS);
    const xM = finished ? d : 0.5 * accel * tClamped * tClamped;
    const vCurrentKV = vAKV + (deltaVKV * xM) / d;
    const uInitial = q * vAKV;
    const uCurrentMJ = q * vCurrentKV;
    const eTotalMJ = uInitial; // Released from rest (K_i = 0)
    const kCurrentMJ = Math.max(0, eTotalMJ - uCurrentMJ);
    const speedCurrentMS = Math.sqrt((2 * kCurrentMJ) / m);
    const deltaKFinalMJ = -q * deltaVKV;
    const vFinalMS = Math.sqrt((2 * deltaKFinalMJ) / m);

    return {
      name,
      qMicroC: q,
      massG: m,
      xM,
      finished,
      finishTimeS,
      vCurrentKV,
      kCurrentMJ,
      uCurrentMJ,
      eTotalMJ,
      deltaKFinalMJ,
      speedCurrentMS,
      vFinalMS,
      accelMS2: accel,
    };
  };

  const particleA = evalOne(presetMeta.nameA, qa, ma);
  const particleB = evalOne(presetMeta.nameB, qb, mb);

  const ratioDeltaKBOverA = particleB.deltaKFinalMJ / Math.max(1e-9, particleA.deltaKFinalMJ);
  const ratioVFinalBOverA = particleB.vFinalMS / Math.max(1e-9, particleA.vFinalMS);
  const ratioTimeBOverA = particleB.finishTimeS / Math.max(1e-9, particleA.finishTimeS);
  const diff = particleA.finishTimeS - particleB.finishTimeS;
  const winner: 'A' | 'B' | 'tie' = Math.abs(diff) < 1e-4 ? 'tie' : diff < 0 ? 'A' : 'B';

  return {
    vAKV,
    vBKV,
    deltaVKV,
    exKVPerM,
    particleA,
    particleB,
    ratioDeltaKBOverA,
    ratioVFinalBOverA,
    ratioTimeBOverA,
    winner,
    maxRaceDurationS: Math.max(particleA.finishTimeS, particleB.finishTimeS),
  };
}

export function evaluatePointScattering93(params: Energy93Params): PointScatteringResult93 {
  const Q = clamp93(params.scatSourceQMicroC, -6, 6);
  const q = clamp93(params.scatProjQMicroC, -4, 4);
  const m = clamp93(params.scatMassG, 0.5, 6.0);
  const r0M = clamp93(params.scatR0M, 2.0, 4.4);
  const v0 = clamp93(params.scatV0MS, 1.0, 12.0);
  const progress = clamp93(params.scatProgress, 0, 1);

  const v0KV = (K_COULOMB_93 * Q) / r0M;
  const u0MJ = q * v0KV;
  const k0MJ = 0.5 * m * v0 * v0;
  const eTotalMJ = k0MJ + u0MJ;

  const product = Q * q;
  const isNeutral = Math.abs(product) < 1e-6;
  const isRepulsive = product > 0;

  let rMinM = 0.55; // Safe visual core radius for attractive / neutral
  if (isRepulsive) {
    // At closest approach: K = 0 => U(r_min) = kQq / r_min = E_tot => r_min = kQq / E_tot
    const exactRMin = (K_COULOMB_93 * product) / Math.max(1e-6, eTotalMJ);
    rMinM = clamp93(exactRMin, 0.48, r0M - 0.05);
  }

  const rM = r0M - progress * (r0M - rMinM);
  const vCurrentKV = (K_COULOMB_93 * Q) / rM;
  const vAtRMinKV = (K_COULOMB_93 * Q) / rMinM;
  const uCurrentMJ = q * vCurrentKV;
  const kCurrentMJ = Math.max(0, eTotalMJ - uCurrentMJ);
  const deltaUCurrentMJ = uCurrentMJ - u0MJ;
  const deltaKCurrentMJ = kCurrentMJ - k0MJ;
  const speedCurrentMS = Math.sqrt(Math.max(0, (2 * kCurrentMJ) / m));
  const forceRadialMN = (K_COULOMB_93 * product) / (rM * rM);

  const escapeSpeedMS =
    !isRepulsive && !isNeutral ? Math.sqrt((2 * Math.abs(u0MJ)) / m) : null;
  const boundState = !isRepulsive && !isNeutral && eTotalMJ < 0;

  return {
    rM,
    r0M,
    rMinM,
    isRepulsive,
    isNeutral,
    v0KV,
    vCurrentKV,
    vAtRMinKV,
    u0MJ,
    k0MJ,
    eTotalMJ,
    uCurrentMJ,
    kCurrentMJ,
    deltaUCurrentMJ,
    deltaKCurrentMJ,
    speedCurrentMS,
    forceRadialMN,
    escapeSpeedMS,
    boundState,
  };
}

export function evaluateEquipotentialTrack93(params: Energy93Params): EquipotentialTrackResult93 {
  const vScale = clamp93(params.trackVScaleKV, 1.0, 10.0);
  const q = clamp93(params.trackQMicroC, -3.5, 3.5);
  const m = clamp93(params.trackMassG, 0.5, 6.0);
  const kStartMJ = clamp93(params.trackK0MJ, 0.5, 16.0);
  const xStartM = clamp93(params.trackXStartM, -2.25, 2.25);
  const xM = clamp93(params.trackXCurrentM, -2.35, 2.35);

  const vStartKV = evaluateTrackPotentialKV(xStartM, vScale);
  const uStartMJ = q * vStartKV;
  const eTotalMJ = kStartMJ + uStartMJ;

  const vCurrentKV = evaluateTrackPotentialKV(xM, vScale);
  const uCurrentMJ = q * vCurrentKV;
  const rawK = eTotalMJ - uCurrentMJ;
  const isCurrentForbidden = rawK < -1e-6;
  const kCurrentMJ = Math.max(0, rawK);
  const deltaUCurrentMJ = uCurrentMJ - uStartMJ;
  const deltaKCurrentMJ = kCurrentMJ - kStartMJ;
  const speedCurrentMS = Math.sqrt(Math.max(0, (2 * kCurrentMJ) / m));
  const exKVPerM = -evaluateTrackDerivativeKVPerM(xM, vScale);
  const forceXMN = q * exKVPerM;

  // Sample 96 points across [-2.35, 2.35] and detect exact turning points U(x) = E_tot
  const N = 96;
  const xMin = -2.35;
  const xMax = 2.35;
  const samples: TrackSample93[] = [];
  const turningPointsXM: number[] = [];
  let uMinMJ = Infinity;
  let uMaxMJ = -Infinity;

  for (let i = 0; i <= N; i++) {
    const sx = xMin + (i / N) * (xMax - xMin);
    const sv = evaluateTrackPotentialKV(sx, vScale);
    const su = q * sv;
    const sk = eTotalMJ - su;
    if (su < uMinMJ) uMinMJ = su;
    if (su > uMaxMJ) uMaxMJ = su;
    samples.push({
      xM: sx,
      vKV: sv,
      uMJ: su,
      kMJ: Math.max(0, sk),
      forbidden: sk < 0,
    });
    if (i > 0) {
      const prev = samples[i - 1];
      const dPrev = eTotalMJ - prev.uMJ;
      const dCurr = sk;
      if ((dPrev > 0 && dCurr < 0) || (dPrev < 0 && dCurr > 0)) {
        const frac = dPrev / (dPrev - dCurr);
        turningPointsXM.push(prev.xM + frac * (sx - prev.xM));
      }
    }
  }

  return {
    xM,
    xStartM,
    vStartKV,
    vCurrentKV,
    uStartMJ,
    uCurrentMJ,
    kStartMJ,
    kCurrentMJ,
    eTotalMJ,
    deltaUCurrentMJ,
    deltaKCurrentMJ,
    speedCurrentMS,
    exKVPerM,
    forceXMN,
    isCurrentForbidden,
    turningPointsXM,
    samples,
    uMinMJ,
    uMaxMJ,
  };
}

/**
 * Skill 2.D: Functional-dependence scaling predictor for acceleration from rest across ΔV
 *   ΔU_E = q ΔV   (linear in q and ΔV)
 *   ΔK   = -q ΔV  (linear in q and ΔV, independent of m)
 *   v_f  = sqrt(2 |q ΔV| / m)
 *   a    = |q ΔV| / (m d)
 *   t    = d * sqrt(2 m / |q ΔV|)
 */
export function evaluateScalingPrediction93(
  baseQMicroC: number,
  baseDeltaVKV: number,
  baseMassG: number,
  multQ: number,
  multDV: number,
  multM: number,
): ScalingPredictionResult93 {
  const q0 = Math.max(0.1, Math.abs(baseQMicroC));
  const dv0 = Math.max(0.5, Math.abs(baseDeltaVKV));
  const m0 = Math.max(0.2, Math.abs(baseMassG));

  const baseDeltaKMJ = q0 * dv0;
  const baseSpeedMS = Math.sqrt((2 * baseDeltaKMJ) / m0);

  const factorDeltaU = multQ * multDV;
  const factorDeltaK = multQ * multDV;
  const factorSpeed = Math.sqrt((multQ * multDV) / multM);
  const factorAccel = (multQ * multDV) / multM;
  const factorTime = Math.sqrt(multM / (multQ * multDV));

  const newDeltaKMJ = baseDeltaKMJ * factorDeltaK;
  const newSpeedMS = baseSpeedMS * factorSpeed;

  const summary = `Scaling q×${multQ}, ΔV×${multDV}, m×${multM} multiplies ΔK by ${factorDeltaK.toFixed(2)}× (mass-independent!) and scales final speed v_f by √(${multQ}·${multDV}/${multM}) = ${factorSpeed.toFixed(3)}×.`;

  return {
    multQ,
    multDV,
    multM,
    factorDeltaU,
    factorDeltaK,
    factorSpeed,
    factorAccel,
    factorTime,
    baseDeltaKMJ,
    newDeltaKMJ,
    baseSpeedMS,
    newSpeedMS,
    summary,
  };
}

/**
 * Skill 3.A: Experimental Procedure Lab Scenarios (CED Topic 9.3)
 */
export interface LabProcedureStep93 {
  id: string;
  label: string;
  role: 'essential' | 'distractor';
  rationale: string;
}

export interface LabProcedureScenario93 {
  id: 'verify_dk_qdv' | 'measure_q_over_m';
  title: string;
  researchQuestion: string;
  independentVar: string;
  dependentVar: string;
  linearPlotX: string;
  linearPlotY: string;
  expectedSlope: string;
  steps: LabProcedureStep93[];
  preset: Partial<Energy93Params>;
}

export const SKILL_3A_PROCEDURES_93: LabProcedureScenario93[] = [
  {
    id: 'measure_q_over_m',
    title: 'Determine Charge-to-Mass Ratio (q / m)',
    researchQuestion:
      'Design a laboratory procedure using a parallel-plate accelerator to experimentally determine the charge-to-mass ratio q/m of an unknown charged particle beam.',
    independentVar: 'Accelerating potential difference ΔV (varied via HV supply)',
    dependentVar: 'Final exit speed v_f (measured via dual photogates outside aperture)',
    linearPlotX: '|ΔV| (kV)',
    linearPlotY: 'v_f² (m²/s²)',
    expectedSlope: 'Slope = 2|q| / m  ⇒  |q|/m = Slope / 2',
    steps: [
      {
        id: 'hv_voltmeter',
        label: 'Connect a variable DC power supply + voltmeter across plates A and B to set & record ΔV.',
        role: 'essential',
        rationale: 'Required to control and measure the independent variable ΔV accurately.',
      },
      {
        id: 'photogate_pair',
        label: 'Place two spaced photogates past the exit aperture (field-free region) to measure v_f = Δx / Δt.',
        role: 'essential',
        rationale: 'Inside the plates the particle accelerates; outside, speed is constant so Δx/Δt yields v_f.',
      },
      {
        id: 'repeat_trials',
        label: 'Release particles from rest (v₀ ≈ 0) across at least 5 distinct ΔV values and average multiple trials.',
        role: 'essential',
        rationale: 'Reduces random timing uncertainty and gives a clean linear fit of v_f² vs |ΔV|.',
      },
      {
        id: 'plot_v2_dv',
        label: 'Plot v_f² versus |ΔV| and extract |q|/m = (best-fit slope) / 2 from ½mv_f² = |qΔV|.',
        role: 'essential',
        rationale: 'Linearizes the square-root relationship v_f = √(2|qΔV|/m) for high-precision analysis.',
      },
      {
        id: 'scale_plate_mass',
        label: 'Measure the mass of the metal parallel plates with a digital triple-beam balance.',
        role: 'distractor',
        rationale: 'Distractor: The mass of the stationary metal plates does not affect ΔK = −qΔV.',
      },
    ],
    preset: {
      mode: 'plate_accelerator',
      plateVaKV: 8.0,
      plateVbKV: 0.0,
      plateQMicroC: 2.0,
      plateMassG: 1.5,
      plateV0MS: 0.0,
      plateProgress: 0.85,
    },
  },
  {
    id: 'verify_dk_qdv',
    title: 'Verify Conservation ΔK = −q ΔV (Braking & Turning Point)',
    researchQuestion:
      'Design an experiment to verify that a decelerating potential barrier converts initial kinetic energy K_i completely into ΔU_E = qΔV at the turning point.',
    independentVar: 'Initial launch kinetic energy K_i = ½ m v₀² (via launch speed v₀)',
    dependentVar: 'Stopping potential difference ΔV_turn = V(x_turn) − V_A',
    linearPlotX: 'K_i (mJ)',
    linearPlotY: 'ΔV_turn (kV)',
    expectedSlope: 'Slope = 1 / q  ⇒  confirms ΔU_E = q ΔV_turn = K_i',
    steps: [
      {
        id: 'measure_v0',
        label: 'Measure launch speed v₀ just before Plate A with an entry photogate to compute K_i = ½mv₀².',
        role: 'essential',
        rationale: 'Establishes the known initial kinetic energy entering the retarding field.',
      },
      {
        id: 'track_xturn',
        label: 'Record turning distance x_turn with a high-speed camera/ruler and compute V(x_turn) = V_A + (x_turn/d)ΔV.',
        role: 'essential',
        rationale: 'Because E is uniform between plates, linear interpolation gives the exact potential at v = 0.',
      },
      {
        id: 'vary_v0',
        label: 'Vary launch speed v₀ across 5 settings while keeping plate voltages fixed, ensuring x_turn < d.',
        role: 'essential',
        rationale: 'Keeps the turning point inside the chamber so K_turn = 0 is directly observed.',
      },
      {
        id: 'plot_dv_k',
        label: 'Plot ΔV_turn vs K_i and confirm a straight line through the origin with slope 1/q.',
        role: 'essential',
        rationale: 'Directly verifies q ΔV_turn = K_i (ΔK + ΔU_E = 0).',
      },
      {
        id: 'heat_room',
        label: 'Change the ambient room temperature between each trial to vary air buoyancy.',
        role: 'distractor',
        rationale: 'Distractor: Varying ambient temperature introduces uncontrolled air-drag errors instead of isolating electric energy.',
      },
    ],
    preset: {
      mode: 'plate_accelerator',
      plateVaKV: 0.0,
      plateVbKV: 9.0,
      plateQMicroC: 2.0,
      plateMassG: 1.5,
      plateV0MS: 4.0,
      plateProgress: 0.92,
    },
  },
];

/**
 * Skill 3.C: AP Claim-Justification Cards (with one-click 3D verification presets)
 */
export interface ClaimCard93 {
  id: string;
  code: string;
  statement: string;
  verdict: 'TRUE' | 'FALSE';
  evidence: string;
  preset: Partial<Energy93Params>;
}

export const SKILL_3C_CLAIMS_93: ClaimCard93[] = [
  {
    id: 'c1_negative_charge_uphill',
    code: '3.C · Sign of qΔV',
    statement:
      '“A negatively charged particle released from rest spontaneously accelerates toward regions of HIGHER electric potential V.”',
    verdict: 'TRUE',
    evidence:
      'Since ΔK = −qΔV and q < 0, gaining kinetic energy (ΔK > 0) requires ΔV > 0 (higher V). Its potential energy U_E = qV still DECREASES (ΔU_E < 0)!',
    preset: {
      mode: 'plate_accelerator',
      plateVaKV: 1.0,
      plateVbKV: 9.0,
      plateQMicroC: -2.0,
      plateMassG: 1.5,
      plateV0MS: 0.5,
      plateProgress: 0.62,
    },
  },
  {
    id: 'c2_alpha_faster_than_proton',
    code: '3.C · 2.C Comparison',
    statement:
      '“Because an alpha particle (+2e, 4m_p) gains twice as much kinetic energy as a proton (+1e, 1m_p) across the same ΔV, the alpha particle exits with a higher final speed.”',
    verdict: 'FALSE',
    evidence:
      'While ΔK_α = 2 ΔK_p is TRUE (ΔK = −qΔV), speed scales as v_f = √(2ΔK/m). Since m_α = 4m_p, v_α/v_p = √(2/4) = 0.707 — the proton is actually 1.41× FASTER!',
    preset: {
      mode: 'particle_race',
      racePreset: 'proton_alpha',
      raceDeltaVKV: 6.0,
      raceQaMicroC: 1.0,
      raceMaG: 1.0,
      raceQbMicroC: 2.0,
      raceMbG: 4.0,
      raceTimeS: 1.15,
    },
  },
  {
    id: 'c3_turning_point_zero_k',
    code: '3.C · Turning Point',
    statement:
      '“When a positive charge slows to a momentary stop inside a retarding electric field, its electric potential energy equals the total mechanical energy E_tot and its acceleration is zero.”',
    verdict: 'FALSE',
    evidence:
      'At the turning point, K = 0 so U_E = E_tot is TRUE, but the electric force F_E = qE is STILL nonzero — acceleration pushes the charge back toward lower V!',
    preset: {
      mode: 'plate_accelerator',
      plateVaKV: 0.0,
      plateVbKV: 10.0,
      plateQMicroC: 2.0,
      plateMassG: 1.5,
      plateV0MS: 4.0,
      plateProgress: 0.98,
    },
  },
  {
    id: 'c4_rmin_halves_when_k_doubles',
    code: '3.C · Coulomb r_min',
    statement:
      '“A positive projectile fired from very far away toward a fixed +Q charge will cut its distance of closest approach r_min in half if its initial speed v₀ is doubled.”',
    verdict: 'FALSE',
    evidence:
      'Doubling v₀ quadruples K₀ = ½mv₀² (4×). Because r_min ≈ kQq / K₀, quadrupling K₀ shrinks r_min to ONE-FOURTH (¼), not one-half!',
    preset: {
      mode: 'point_scattering',
      scatSourceQMicroC: 4.0,
      scatProjQMicroC: 1.5,
      scatMassG: 1.5,
      scatR0M: 4.0,
      scatV0MS: 8.5,
      scatProgress: 0.94,
    },
  },
  {
    id: 'c5_potential_hill_inverts_for_neg',
    code: '3.C · Landscape Inversion',
    statement:
      '“A spatial region where V(x) forms a positive potential hill acts as a potential energy WELL that speeds up a negatively charged particle.”',
    verdict: 'TRUE',
    evidence:
      'Because U_E(x) = qV(x), multiplying a positive V(x) hill by q < 0 creates a negative U_E(x) valley. By conservation K(x) = E_tot − U_E(x), kinetic energy PEAKS at the hill!',
    preset: {
      mode: 'equipotential_track',
      trackVScaleKV: 5.5,
      trackQMicroC: -1.8,
      trackMassG: 1.5,
      trackK0MJ: 4.0,
      trackXStartM: -1.85,
      trackXCurrentM: 1.22,
    },
  },
];

export function evaluateEnergy93(params: Energy93Params): Energy93Evaluation {
  const plate = evaluatePlateAccelerator93(params);
  const race = evaluateParticleRace93(params);
  const scattering = evaluatePointScattering93(params);
  const track = evaluateEquipotentialTrack93(params);

  let activeKMJ = 0;
  let activeUMJ = 0;
  let activeETotalMJ = 0;
  let activeDeltaKMJ = 0;
  let activeDeltaUMJ = 0;
  let activeDeltaVKV = 0;
  let activeSpeedMS = 0;
  let stateTable: StateTableRow93[] = [];
  let curveXLabel = 'x (m)';
  let curveCurrentX = 0;
  let energyCurve: EnergyCurvePoint93[] = [];
  let comparisonHeading = '';
  let comparisons: ComparisonMetric93[] = [];
  let headlineInsight = '';

  if (params.mode === 'plate_accelerator') {
    activeKMJ = plate.kCurrentMJ;
    activeUMJ = plate.uCurrentMJ;
    activeETotalMJ = plate.eTotalMJ;
    activeDeltaKMJ = plate.deltaKCurrentMJ;
    activeDeltaUMJ = plate.deltaUCurrentMJ;
    activeDeltaVKV = plate.deltaVCurrentKV;
    activeSpeedMS = plate.speedCurrentMS;

    const endLabel = plate.hasTurningPoint ? 'Turning Pt' : 'Plate B';
    const endPos = plate.hasTurningPoint
      ? `x=${(plate.turningPointXM ?? 0).toFixed(2)} m`
      : `x=${params.plateSpanM.toFixed(1)} m`;
    const endV = plate.hasTurningPoint ? (plate.turningPointVKV ?? plate.vBKV) : plate.vBKV;
    const endU = params.plateQMicroC * endV;
    const endK = plate.hasTurningPoint ? 0 : (plate.kFinalAtBMJ ?? 0);
    const endSpeed = plate.hasTurningPoint ? 0 : (plate.vFinalAtBMS ?? 0);

    stateTable = [
      {
        label: 'Plate A (i)',
        positionLabel: 'x = 0.00 m',
        vKV: plate.vAKV,
        uMJ: plate.uInitialMJ,
        kMJ: plate.kInitialMJ,
        eTotalMJ: plate.eTotalMJ,
        speedMS: params.plateV0MS,
      },
      {
        label: 'Current',
        positionLabel: `x = ${plate.xM.toFixed(2)} m`,
        vKV: plate.vCurrentKV,
        uMJ: plate.uCurrentMJ,
        kMJ: plate.kCurrentMJ,
        eTotalMJ: plate.eTotalMJ,
        speedMS: plate.speedCurrentMS,
      },
      {
        label: endLabel,
        positionLabel: endPos,
        vKV: endV,
        uMJ: endU,
        kMJ: endK,
        eTotalMJ: plate.eTotalMJ,
        speedMS: endSpeed,
      },
    ];

    curveXLabel = 'x (m)';
    curveCurrentX = plate.xM;
    const N = 40;
    for (let i = 0; i <= N; i++) {
      const sx = (i / N) * params.plateSpanM;
      const sv = plate.vAKV + ((plate.vBKV - plate.vAKV) * sx) / params.plateSpanM;
      const su = params.plateQMicroC * sv;
      const rawK = plate.eTotalMJ - su;
      energyCurve.push({
        s: sx,
        vKV: sv,
        uMJ: su,
        kMJ: Math.max(0, rawK),
        eTotalMJ: plate.eTotalMJ,
        forbidden: rawK < -1e-6,
      });
    }

    comparisonHeading = 'Point A (Launch) vs. Current Position';
    comparisons = [
      {
        metric: 'Electric Potential',
        symbol: 'V',
        scenarioALabel: 'Plate A',
        scenarioBLabel: `x=${plate.xM.toFixed(2)}m`,
        valueA: `${plate.vAKV.toFixed(2)} kV`,
        valueB: `${plate.vCurrentKV.toFixed(2)} kV`,
        ratioText: `ΔV = ${plate.deltaVCurrentKV >= 0 ? '+' : ''}${plate.deltaVCurrentKV.toFixed(2)} kV`,
        physicsLaw: 'Linear V(x) in uniform E',
      },
      {
        metric: 'Potential Energy',
        symbol: 'U_E',
        scenarioALabel: 'Plate A',
        scenarioBLabel: 'Current',
        valueA: `${plate.uInitialMJ.toFixed(2)} mJ`,
        valueB: `${plate.uCurrentMJ.toFixed(2)} mJ`,
        ratioText: `ΔU = ${plate.deltaUCurrentMJ >= 0 ? '+' : ''}${plate.deltaUCurrentMJ.toFixed(2)} mJ`,
        physicsLaw: '9.3.A.1: ΔU_E = qΔV',
      },
      {
        metric: 'Kinetic Energy',
        symbol: 'K',
        scenarioALabel: 'Plate A',
        scenarioBLabel: 'Current',
        valueA: `${plate.kInitialMJ.toFixed(2)} mJ`,
        valueB: `${plate.kCurrentMJ.toFixed(2)} mJ`,
        ratioText: `ΔK = ${plate.deltaKCurrentMJ >= 0 ? '+' : ''}${plate.deltaKCurrentMJ.toFixed(2)} mJ`,
        physicsLaw: '9.3.A.2: ΔK = −qΔV',
      },
      {
        metric: 'Total Energy',
        symbol: 'E_tot',
        scenarioALabel: 'Plate A',
        scenarioBLabel: 'Current',
        valueA: `${plate.eTotalMJ.toFixed(2)} mJ`,
        valueB: `${(plate.kCurrentMJ + plate.uCurrentMJ).toFixed(2)} mJ`,
        ratioText: 'ΔE = 0.00 mJ',
        physicsLaw: 'Conserved (K + U_E = const)',
      },
    ];

    if (plate.hasTurningPoint) {
      headlineInsight = `Turning point at x = ${(plate.turningPointXM ?? 0).toFixed(2)} m (V = ${(plate.turningPointVKV ?? 0).toFixed(2)} kV): all K_i = ${plate.kInitialMJ.toFixed(2)} mJ converts to ΔU_E = qΔV before reversing!`;
    } else if (plate.regime === 'accelerating') {
      headlineInsight = `Accelerating chamber: ΔU_E = qΔV = ${plate.deltaUCurrentMJ.toFixed(2)} mJ converts directly into ΔK = +${plate.deltaKCurrentMJ.toFixed(2)} mJ (E_tot = ${plate.eTotalMJ.toFixed(2)} mJ constant).`;
    } else {
      headlineInsight = `Retarding field: ΔU_E = +${plate.deltaUCurrentMJ.toFixed(2)} mJ removes ΔK = ${plate.deltaKCurrentMJ.toFixed(2)} mJ, slowing the charge to v = ${plate.speedCurrentMS.toFixed(2)} m/s while E_tot stays constant.`;
    }
  } else if (params.mode === 'particle_race') {
    activeKMJ = race.particleA.kCurrentMJ;
    activeUMJ = race.particleA.uCurrentMJ;
    activeETotalMJ = race.particleA.eTotalMJ;
    activeDeltaKMJ = race.particleA.kCurrentMJ;
    activeDeltaUMJ = -race.particleA.kCurrentMJ;
    activeDeltaVKV = race.particleA.vCurrentKV - race.vAKV;
    activeSpeedMS = race.particleA.speedCurrentMS;

    stateTable = [
      {
        label: 'Lane A (Now)',
        positionLabel: `x = ${race.particleA.xM.toFixed(2)} m`,
        vKV: race.particleA.vCurrentKV,
        uMJ: race.particleA.uCurrentMJ,
        kMJ: race.particleA.kCurrentMJ,
        eTotalMJ: race.particleA.eTotalMJ,
        speedMS: race.particleA.speedCurrentMS,
      },
      {
        label: 'Lane B (Now)',
        positionLabel: `x = ${race.particleB.xM.toFixed(2)} m`,
        vKV: race.particleB.vCurrentKV,
        uMJ: race.particleB.uCurrentMJ,
        kMJ: race.particleB.kCurrentMJ,
        eTotalMJ: race.particleB.eTotalMJ,
        speedMS: race.particleB.speedCurrentMS,
      },
      {
        label: 'Exit B (Final)',
        positionLabel: `x = ${params.raceSpanM.toFixed(1)} m`,
        vKV: race.vBKV,
        uMJ: 0,
        kMJ: race.particleB.deltaKFinalMJ,
        eTotalMJ: race.particleB.eTotalMJ,
        speedMS: race.particleB.vFinalMS,
      },
    ];

    curveXLabel = 'x (m)';
    curveCurrentX = race.particleA.xM;
    const N = 36;
    for (let i = 0; i <= N; i++) {
      const sx = (i / N) * params.raceSpanM;
      const sv = race.vAKV + (race.deltaVKV * sx) / params.raceSpanM;
      const suA = race.particleA.qMicroC * sv;
      const skA = race.particleA.eTotalMJ - suA;
      energyCurve.push({
        s: sx,
        vKV: sv,
        uMJ: suA,
        kMJ: Math.max(0, skA),
        eTotalMJ: race.particleA.eTotalMJ,
      });
    }

    comparisonHeading = `${race.particleA.name} vs. ${race.particleB.name} (Same ΔV = ${race.deltaVKV.toFixed(1)} kV)`;
    comparisons = [
      {
        metric: 'Final Kinetic Gain',
        symbol: 'ΔK_f',
        scenarioALabel: 'Lane A',
        scenarioBLabel: 'Lane B',
        valueA: `${race.particleA.deltaKFinalMJ.toFixed(2)} mJ`,
        valueB: `${race.particleB.deltaKFinalMJ.toFixed(2)} mJ`,
        ratioText: `B/A = ${race.ratioDeltaKBOverA.toFixed(2)}×`,
        physicsLaw: 'ΔK = −qΔV (depends ONLY on q!)',
      },
      {
        metric: 'Final Exit Speed',
        symbol: 'v_f',
        scenarioALabel: 'Lane A',
        scenarioBLabel: 'Lane B',
        valueA: `${race.particleA.vFinalMS.toFixed(2)} m/s`,
        valueB: `${race.particleB.vFinalMS.toFixed(2)} m/s`,
        ratioText: `B/A = ${race.ratioVFinalBOverA.toFixed(3)}×`,
        physicsLaw: 'v_f = √(2|qΔV|/m)',
      },
      {
        metric: 'Acceleration',
        symbol: 'a_x',
        scenarioALabel: 'Lane A',
        scenarioBLabel: 'Lane B',
        valueA: `${race.particleA.accelMS2.toFixed(2)} m/s²`,
        valueB: `${race.particleB.accelMS2.toFixed(2)} m/s²`,
        ratioText: `B/A = ${(race.particleB.accelMS2 / race.particleA.accelMS2).toFixed(2)}×`,
        physicsLaw: 'a = (q/m)·E',
      },
      {
        metric: 'Transit Time',
        symbol: 't_f',
        scenarioALabel: 'Lane A',
        scenarioBLabel: 'Lane B',
        valueA: `${race.particleA.finishTimeS.toFixed(2)} s`,
        valueB: `${race.particleB.finishTimeS.toFixed(2)} s`,
        ratioText: `B/A = ${race.ratioTimeBOverA.toFixed(2)}×`,
        physicsLaw: 't ∝ √(m/q)',
      },
    ];

    headlineInsight = RACE_PRESET_CONFIGS[params.racePreset].note;
  } else if (params.mode === 'point_scattering') {
    activeKMJ = scattering.kCurrentMJ;
    activeUMJ = scattering.uCurrentMJ;
    activeETotalMJ = scattering.eTotalMJ;
    activeDeltaKMJ = scattering.deltaKCurrentMJ;
    activeDeltaUMJ = scattering.deltaUCurrentMJ;
    activeDeltaVKV = scattering.vCurrentKV - scattering.v0KV;
    activeSpeedMS = scattering.speedCurrentMS;

    const uAtRMin = params.scatProjQMicroC * scattering.vAtRMinKV;
    const kAtRMin = Math.max(0, scattering.eTotalMJ - uAtRMin);
    const vAtRMinSpeed = Math.sqrt((2 * kAtRMin) / params.scatMassG);

    stateTable = [
      {
        label: 'Launch r₀',
        positionLabel: `r = ${scattering.r0M.toFixed(2)} m`,
        vKV: scattering.v0KV,
        uMJ: scattering.u0MJ,
        kMJ: scattering.k0MJ,
        eTotalMJ: scattering.eTotalMJ,
        speedMS: params.scatV0MS,
      },
      {
        label: 'Current r',
        positionLabel: `r = ${scattering.rM.toFixed(2)} m`,
        vKV: scattering.vCurrentKV,
        uMJ: scattering.uCurrentMJ,
        kMJ: scattering.kCurrentMJ,
        eTotalMJ: scattering.eTotalMJ,
        speedMS: scattering.speedCurrentMS,
      },
      {
        label: scattering.isRepulsive ? 'Closest r_min' : 'Inner r_in',
        positionLabel: `r = ${scattering.rMinM.toFixed(2)} m`,
        vKV: scattering.vAtRMinKV,
        uMJ: uAtRMin,
        kMJ: kAtRMin,
        eTotalMJ: scattering.eTotalMJ,
        speedMS: vAtRMinSpeed,
      },
    ];

    curveXLabel = 'r (m)';
    curveCurrentX = scattering.rM;
    const N = 40;
    const rPlotMin = Math.max(0.42, scattering.rMinM * 0.88);
    const rPlotMax = scattering.r0M;
    for (let i = 0; i <= N; i++) {
      const sr = rPlotMin + (i / N) * (rPlotMax - rPlotMin);
      const sv = (K_COULOMB_93 * params.scatSourceQMicroC) / sr;
      const su = params.scatProjQMicroC * sv;
      const rawK = scattering.eTotalMJ - su;
      energyCurve.push({
        s: sr,
        vKV: sv,
        uMJ: su,
        kMJ: Math.max(0, rawK),
        eTotalMJ: scattering.eTotalMJ,
        forbidden: rawK < -1e-6,
      });
    }

    comparisonHeading = `Launch (r₀ = ${scattering.r0M.toFixed(2)} m) vs. ${
      scattering.isRepulsive ? 'Closest Approach' : 'Current Distance'
    }`;
    comparisons = [
      {
        metric: 'Potential V(r)',
        symbol: 'V',
        scenarioALabel: 'r₀',
        scenarioBLabel: `r=${scattering.rM.toFixed(2)}m`,
        valueA: `${scattering.v0KV.toFixed(1)} kV`,
        valueB: `${scattering.vCurrentKV.toFixed(1)} kV`,
        ratioText: `ΔV = ${(scattering.vCurrentKV - scattering.v0KV >= 0 ? '+' : '')}${(scattering.vCurrentKV - scattering.v0KV).toFixed(1)} kV`,
        physicsLaw: 'V(r) = kQ / r',
      },
      {
        metric: 'Potential Energy',
        symbol: 'U_E',
        scenarioALabel: 'r₀',
        scenarioBLabel: 'Current',
        valueA: `${scattering.u0MJ.toFixed(1)} mJ`,
        valueB: `${scattering.uCurrentMJ.toFixed(1)} mJ`,
        ratioText: `ΔU = ${scattering.deltaUCurrentMJ >= 0 ? '+' : ''}${scattering.deltaUCurrentMJ.toFixed(1)} mJ`,
        physicsLaw: 'U_E(r) = kQq / r',
      },
      {
        metric: 'Kinetic Energy',
        symbol: 'K',
        scenarioALabel: 'r₀',
        scenarioBLabel: 'Current',
        valueA: `${scattering.k0MJ.toFixed(1)} mJ`,
        valueB: `${scattering.kCurrentMJ.toFixed(1)} mJ`,
        ratioText: `ΔK = ${scattering.deltaKCurrentMJ >= 0 ? '+' : ''}${scattering.deltaKCurrentMJ.toFixed(1)} mJ`,
        physicsLaw: 'K_f = E_tot − U_E(r)',
      },
      {
        metric: scattering.isRepulsive ? 'Turning Radius' : 'Escape Speed',
        symbol: scattering.isRepulsive ? 'r_min' : 'v_esc',
        scenarioALabel: 'Initial',
        scenarioBLabel: 'Threshold',
        valueA: scattering.isRepulsive
          ? `r₀ = ${scattering.r0M.toFixed(2)} m`
          : `v₀ = ${params.scatV0MS.toFixed(2)} m/s`,
        valueB: scattering.isRepulsive
          ? `r_min = ${scattering.rMinM.toFixed(2)} m`
          : `v_esc = ${(scattering.escapeSpeedMS ?? 0).toFixed(2)} m/s`,
        ratioText: scattering.isRepulsive
          ? 'K(r_min) = 0'
          : scattering.boundState
          ? 'Bound (E < 0)'
          : 'Unbound (E ≥ 0)',
        physicsLaw: scattering.isRepulsive ? 'r_min = kQq / E_tot' : 'E_tot = 0 at escape',
      },
    ];

    if (scattering.isRepulsive) {
      headlineInsight = `Repulsive Coulomb barrier: particle stops at exact closest approach r_min = ${scattering.rMinM.toFixed(2)} m where U_E = E_tot = ${scattering.eTotalMJ.toFixed(1)} mJ and K = 0.`;
    } else if (scattering.isNeutral) {
      headlineInsight = `Zero electrostatic interaction (Qq = 0): V or q is zero, so ΔU_E = 0 and kinetic energy stays constant at K = ${scattering.k0MJ.toFixed(1)} mJ.`;
    } else {
      headlineInsight = `Attractive potential well (Qq < 0): U_E drops to ${scattering.uCurrentMJ.toFixed(1)} mJ while K surges to ${scattering.kCurrentMJ.toFixed(1)} mJ (${scattering.boundState ? 'Bound E_tot < 0' : 'Escape E_tot ≥ 0'}, v_esc = ${(scattering.escapeSpeedMS ?? 0).toFixed(2)} m/s).`;
    }
  } else {
    // equipotential_track
    activeKMJ = track.kCurrentMJ;
    activeUMJ = track.uCurrentMJ;
    activeETotalMJ = track.eTotalMJ;
    activeDeltaKMJ = track.deltaKCurrentMJ;
    activeDeltaUMJ = track.deltaUCurrentMJ;
    activeDeltaVKV = track.vCurrentKV - track.vStartKV;
    activeSpeedMS = track.speedCurrentMS;

    const vCenter = evaluateTrackPotentialKV(-0.05, params.trackVScaleKV);
    const uCenter = params.trackQMicroC * vCenter;
    const kCenter = Math.max(0, track.eTotalMJ - uCenter);
    const speedCenter = Math.sqrt((2 * kCenter) / params.trackMassG);

    stateTable = [
      {
        label: 'Start x₀',
        positionLabel: `x = ${track.xStartM.toFixed(2)} m`,
        vKV: track.vStartKV,
        uMJ: track.uStartMJ,
        kMJ: track.kStartMJ,
        eTotalMJ: track.eTotalMJ,
        speedMS: Math.sqrt((2 * track.kStartMJ) / params.trackMassG),
      },
      {
        label: 'Current x',
        positionLabel: `x = ${track.xM.toFixed(2)} m`,
        vKV: track.vCurrentKV,
        uMJ: track.uCurrentMJ,
        kMJ: track.kCurrentMJ,
        eTotalMJ: track.eTotalMJ,
        speedMS: track.speedCurrentMS,
      },
      {
        label: 'Valley x=0',
        positionLabel: 'x = −0.05 m',
        vKV: vCenter,
        uMJ: uCenter,
        kMJ: kCenter,
        eTotalMJ: track.eTotalMJ,
        speedMS: speedCenter,
      },
    ];

    curveXLabel = 'x (m)';
    curveCurrentX = track.xM;
    energyCurve = track.samples.map(pt => ({
      s: pt.xM,
      vKV: pt.vKV,
      uMJ: pt.uMJ,
      kMJ: pt.kMJ,
      eTotalMJ: track.eTotalMJ,
      forbidden: pt.forbidden,
    }));

    comparisonHeading = `Potential Landscape U_E(x) = qV(x) · ${
      params.trackQMicroC >= 0 ? 'Positive +q' : 'Negative −q (Inverted!)'
    }`;
    comparisons = [
      {
        metric: 'Potential V(x)',
        symbol: 'V',
        scenarioALabel: 'Start x₀',
        scenarioBLabel: 'Current x',
        valueA: `${track.vStartKV.toFixed(2)} kV`,
        valueB: `${track.vCurrentKV.toFixed(2)} kV`,
        ratioText: `ΔV = ${(track.vCurrentKV - track.vStartKV >= 0 ? '+' : '')}${(track.vCurrentKV - track.vStartKV).toFixed(2)} kV`,
        physicsLaw: 'Same V(x) for +q and −q',
      },
      {
        metric: 'Potential Energy',
        symbol: 'U_E',
        scenarioALabel: 'Start x₀',
        scenarioBLabel: 'Current x',
        valueA: `${track.uStartMJ.toFixed(2)} mJ`,
        valueB: `${track.uCurrentMJ.toFixed(2)} mJ`,
        ratioText: `ΔU = ${track.deltaUCurrentMJ >= 0 ? '+' : ''}${track.deltaUCurrentMJ.toFixed(2)} mJ`,
        physicsLaw: 'Flipping q inverts U_E(x)!',
      },
      {
        metric: 'Kinetic Energy',
        symbol: 'K',
        scenarioALabel: 'Start x₀',
        scenarioBLabel: 'Current x',
        valueA: `${track.kStartMJ.toFixed(2)} mJ`,
        valueB: `${track.kCurrentMJ.toFixed(2)} mJ`,
        ratioText: track.isCurrentForbidden ? 'FORBIDDEN (K < 0)' : `v = ${track.speedCurrentMS.toFixed(2)} m/s`,
        physicsLaw: 'K(x) = E_tot − qV(x) ≥ 0',
      },
      {
        metric: 'Turning Points',
        symbol: 'x_turn',
        scenarioALabel: 'Count',
        scenarioBLabel: 'Locations',
        valueA: `${track.turningPointsXM.length} found`,
        valueB:
          track.turningPointsXM.length > 0
            ? track.turningPointsXM.map(t => `${t.toFixed(2)}m`).join(', ')
            : 'None (clears all hills)',
        ratioText: 'U_E(x_turn) = E_tot',
        physicsLaw: 'Classically forbidden if U_E > E_tot',
      },
    ];

    headlineInsight =
      params.trackQMicroC < 0
        ? `Negative charge q = ${params.trackQMicroC.toFixed(1)} μC inverts U_E(x) = qV(x): potential hills become energy wells where kinetic energy K(x) surges!`
        : track.turningPointsXM.length > 0
        ? `Energy barrier active: E_tot = ${track.eTotalMJ.toFixed(2)} mJ hits ${track.turningPointsXM.length} turning point(s) where U_E(x) = E_tot and K = 0.`
        : `Particle clears every barrier on the landscape with K(x) = E_tot − qV(x) > 0 everywhere!`;
  }

  const conservationErrorMJ =
    params.mode === 'equipotential_track' && track.isCurrentForbidden
      ? 0
      : Math.abs(activeKMJ + activeUMJ - activeETotalMJ);

  return {
    mode: params.mode,
    plate,
    race,
    scattering,
    track,
    activeKMJ,
    activeUMJ,
    activeETotalMJ,
    activeDeltaKMJ,
    activeDeltaUMJ,
    activeDeltaVKV,
    activeSpeedMS,
    conservationErrorMJ,
    stateTable,
    curveXLabel,
    curveCurrentX,
    energyCurve,
    comparisonHeading,
    comparisons,
    headlineInsight,
  };
}
