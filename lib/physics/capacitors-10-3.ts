/**
 * AP Physics C: Electricity & Magnetism — Topic 10.3: Capacitors
 * Pure SI-consistent physics engine covering:
 *  - Mode 1 (10.3.A.1–3): Parallel-Plate Capacitor Lab (Battery ΔV=const vs Isolated Q=const, Area A, Separation d, Dielectric κ)
 *  - Mode 2 (10.3.A.3.iii): Charged Particle Projectile Deflection in Uniform Plate Field (a_y = qE/m)
 *  - Mode 3 (10.3.A.4–5): Stored Energy U_C = ½QΔV = ½CΔV² = Q²/(2C) & Mechanical Plate Pull Work W_ext
 *  - Mode 4 (Boundary Statement): Parallel-Plate, Coaxial Cylindrical & Concentric Spherical Capacitors
 *
 * Suggested AP Skills integrated: 1.C (Qualitative Graph Sketches), 2.A (Symbolic Derivations),
 * 2.D (Functional-Dependence Factor Predictions), 3.B (Apply Laws to Make a Claim).
 */

export const EPSILON_0_F_PER_M = 8.8541878128e-12; // F/m (C² / N·m²)
export const E_CHARGE_C = 1.602176634e-19; // C
export const M_ELECTRON_KG = 9.1093837015e-31; // kg
export const M_PROTON_KG = 1.67262192369e-27; // kg
export const M_ALPHA_KG = 6.6446573357e-27; // kg

export type Capacitor103Mode =
  | 'parallel_plate'
  | 'particle_deflection'
  | 'energy_work'
  | 'geometries_boundary';

export type CircuitConstraintMode = 'battery_const_v' | 'isolated_const_q';
export type DeflectionParticleId = 'electron' | 'proton' | 'alpha';
export type EnergySubMode = 'charging_integral' | 'plate_pull';
export type BoundaryGeometryId = 'parallel' | 'cylindrical' | 'spherical';

export interface Capacitors103Params {
  mode: Capacitor103Mode;

  // Mode 1: Parallel-Plate Capacitor (10.3.A.1–3)
  constraint: CircuitConstraintMode;
  areaCm2: number; // Plate area A in cm² (200 .. 2500 cm² = 0.02 .. 0.25 m²)
  separationMm: number; // Plate separation d in mm (0.5 .. 5.0 mm)
  dielectricKappa: number; // κ (1.0 vacuum/air .. 6.0)
  sourceVoltageV: number; // Battery ΔV in Volts (2 .. 24 V)
  isolatedChargeNc: number; // Fixed Q in nC when isolated (1 .. 40 nC)
  showFieldArrows: boolean;
  showFringing: boolean;
  showGaussianPillbox: boolean;
  showChargeMarkers: boolean;

  // Mode 2: Charged Particle Deflection (10.3.A.3.iii)
  particleId: DeflectionParticleId;
  deflectVoltageV: number; // Plate ΔV in Volts (50 .. 800 V)
  deflectSeparationCm: number; // d in cm (2 .. 8 cm)
  deflectLengthCm: number; // L in cm (6 .. 16 cm)
  launchSpeedScaled: number; // v_0 in 10^6 m/s (for electron) or 10^5 m/s (for ions)
  particleProgressPct: number; // 0..100% animation progress along chamber

  // Mode 3: Stored Energy & Work (10.3.A.4–5)
  energySubMode: EnergySubMode;
  energyConstraint: CircuitConstraintMode;
  chargeProgressPct: number; // 0..100% charging progress for ∫(q/C)dq
  pullFactor: number; // d / d_0 ratio (1.0 .. 3.0) for mechanical plate pull
  energyBaseCapNf: number; // Base C_0 in nF (1.0 .. 10.0 nF)
  energyBaseVoltageV: number; // Base ΔV_0 in V (10 .. 100 V)

  // Mode 4: Boundary Statement 3 Geometries
  geometryId: BoundaryGeometryId;
  geomInnerRadiusMm: number; // a in mm (4 .. 18 mm)
  geomOuterRadiusMm: number; // b in mm (12 .. 40 mm)
  geomLengthCm: number; // L in cm for cylinder (5 .. 40 cm)
  geomKappa: number; // κ (1.0 .. 6.0)
  geomVoltageV: number; // ΔV in V (10 .. 120 V)
}

export const DEFAULT_CAPACITORS_103_PARAMS: Capacitors103Params = {
  mode: 'parallel_plate',

  constraint: 'battery_const_v',
  areaCm2: 1000, // 0.10 m²
  separationMm: 2.0, // 2.0 mm
  dielectricKappa: 1.0, // Vacuum / Air
  sourceVoltageV: 12.0,
  isolatedChargeNc: 5.31,
  showFieldArrows: true,
  showFringing: true,
  showGaussianPillbox: false,
  showChargeMarkers: true,

  particleId: 'electron',
  deflectVoltageV: 240,
  deflectSeparationCm: 4.0,
  deflectLengthCm: 10.0,
  launchSpeedScaled: 12.0, // 1.2e7 m/s for electron
  particleProgressPct: 100,

  energySubMode: 'charging_integral',
  energyConstraint: 'isolated_const_q',
  chargeProgressPct: 100,
  pullFactor: 2.0,
  energyBaseCapNf: 4.0,
  energyBaseVoltageV: 50,

  geometryId: 'cylindrical',
  geomInnerRadiusMm: 8,
  geomOuterRadiusMm: 24,
  geomLengthCm: 20,
  geomKappa: 1.0,
  geomVoltageV: 50,
};

export function clamp103(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function cleanZero(n: number): number {
  return Math.abs(n) < 1e-12 ? 0 : n;
}

// ============================================================================
// MODE 1: PARALLEL-PLATE CAPACITOR LAB (10.3.A.1, 10.3.A.2, 10.3.A.3)
// ============================================================================
export interface ParallelPlateResult {
  areaM2: number;
  separationM: number;
  kappa: number;
  constraint: CircuitConstraintMode;
  capacitanceF: number;
  capacitancePf: number;
  chargeC: number;
  chargeNc: number;
  voltageV: number;
  sigmaMicroCPerM2: number;
  electricFieldVPerM: number;
  electricFieldKvPerM: number;
  energyJ: number;
  energyNj: number;
  energyDensityJPerM3: number;
  plateAttractionForceMN: number;
  // Reference baseline (A0 = 0.10 m², d0 = 2.0 mm, κ0 = 1.0) for 2.D Factor Predictions
  factorC: number;
  factorQ: number;
  factorV: number;
  factorE: number;
  factorU: number;
}

export function evaluateParallelPlate(params: Capacitors103Params): ParallelPlateResult {
  const areaM2 = clamp103(params.areaCm2, 100, 3000) * 1e-4;
  const separationM = clamp103(params.separationMm, 0.4, 6.0) * 1e-3;
  const kappa = clamp103(params.dielectricKappa, 1.0, 8.0);

  // C = κ ε₀ A / d (10.3.A.2.ii)
  const capacitanceF = (kappa * EPSILON_0_F_PER_M * areaM2) / separationM;
  const capacitancePf = capacitanceF * 1e12;

  let voltageV: number;
  let chargeC: number;

  if (params.constraint === 'battery_const_v') {
    voltageV = clamp103(params.sourceVoltageV, 1, 50);
    chargeC = capacitanceF * voltageV;
  } else {
    chargeC = clamp103(params.isolatedChargeNc, 0.5, 60) * 1e-9;
    voltageV = chargeC / capacitanceF;
  }

  const chargeNc = chargeC * 1e9;
  const sigmaCPerM2 = chargeC / areaM2;
  const sigmaMicroCPerM2 = sigmaCPerM2 * 1e6;

  // E = ΔV / d = Q / (κ ε₀ A) (10.3.A.3.i–ii)
  const electricFieldVPerM = voltageV / separationM;
  const electricFieldKvPerM = electricFieldVPerM / 1e3;

  // U_C = ½ Q ΔV (10.3.A.5)
  const energyJ = 0.5 * chargeC * voltageV;
  const energyNj = energyJ * 1e9;
  const volumeM3 = areaM2 * separationM;
  const energyDensityJPerM3 = energyJ / volumeM3;

  // Force between plates: F = ½ Q E (in vacuum/dielectric: F = ½ ε₀ κ A E² / κ = ½ Q E)
  const plateAttractionForceN = 0.5 * chargeC * electricFieldVPerM;
  const plateAttractionForceMN = plateAttractionForceN * 1e3;

  // Baseline reference for Skill 2.D factor-of-change predictions (A0=1000 cm², d0=2 mm, κ0=1)
  const refAreaM2 = 0.1;
  const refSepM = 2e-3;
  const refCapF = (EPSILON_0_F_PER_M * refAreaM2) / refSepM;
  const refV = params.constraint === 'battery_const_v' ? voltageV : chargeC / refCapF;
  const refQ = params.constraint === 'battery_const_v' ? refCapF * voltageV : chargeC;
  const refE = refV / refSepM;
  const refU = 0.5 * refQ * refV;

  return {
    areaM2,
    separationM,
    kappa,
    constraint: params.constraint,
    capacitanceF,
    capacitancePf: cleanZero(capacitancePf),
    chargeC,
    chargeNc: cleanZero(chargeNc),
    voltageV: cleanZero(voltageV),
    sigmaMicroCPerM2: cleanZero(sigmaMicroCPerM2),
    electricFieldVPerM: cleanZero(electricFieldVPerM),
    electricFieldKvPerM: cleanZero(electricFieldKvPerM),
    energyJ,
    energyNj: cleanZero(energyNj),
    energyDensityJPerM3: cleanZero(energyDensityJPerM3),
    plateAttractionForceMN: cleanZero(plateAttractionForceMN),
    factorC: capacitanceF / refCapF,
    factorQ: refQ > 0 ? chargeC / refQ : 1,
    factorV: refV > 0 ? voltageV / refV : 1,
    factorE: refE > 0 ? electricFieldVPerM / refE : 1,
    factorU: refU > 0 ? energyJ / refU : 1,
  };
}

// ============================================================================
// MODE 2: CHARGED PARTICLE DEFLECTION PROJECTILE (10.3.A.3.iii)
// ============================================================================
export interface TrajectoryPoint103 {
  xCm: number;
  yCm: number;
  tNs: number;
}

export interface ParticleDeflectionResult {
  particleId: DeflectionParticleId;
  particleName: string;
  chargeSign: -1 | 1;
  chargeC: number;
  massKg: number;
  qOverM: number;
  voltageV: number;
  separationCm: number;
  lengthCm: number;
  eFieldVPerM: number;
  eFieldKvPerM: number;
  v0MPerS: number;
  accelYMPerS2: number;
  transitTimeNs: number;
  deflectionAtExitCm: number;
  hitPlate: boolean;
  hitXCm: number | null;
  exitAngleDeg: number;
  currentXCm: number;
  currentYCm: number;
  currentVyMPerS: number;
  deltaKEEv: number;
  trajectory: TrajectoryPoint103[];
}

export function evaluateParticleDeflection(
  params: Capacitors103Params,
): ParticleDeflectionResult {
  const particleMeta: Record<
    DeflectionParticleId,
    { name: string; q: number; m: number; sign: -1 | 1; speedUnit: number }
  > = {
    electron: {
      name: 'Electron (e⁻)',
      q: -E_CHARGE_C,
      m: M_ELECTRON_KG,
      sign: -1,
      speedUnit: 1e6, // launchSpeedScaled in 10^6 m/s (e.g., 12 => 1.2e7 m/s)
    },
    proton: {
      name: 'Proton (p⁺)',
      q: E_CHARGE_C,
      m: M_PROTON_KG,
      sign: 1,
      speedUnit: 2.5e4, // Scaled so proton curves visibly in same apparatus
    },
    alpha: {
      name: 'Alpha (He²⁺)',
      q: 2 * E_CHARGE_C,
      m: M_ALPHA_KG,
      sign: 1,
      speedUnit: 2.5e4,
    },
  };

  const meta = particleMeta[params.particleId];
  const voltageV = clamp103(params.deflectVoltageV, 20, 1000);
  const sepCm = clamp103(params.deflectSeparationCm, 1.5, 10);
  const lenCm = clamp103(params.deflectLengthCm, 4, 20);
  const sepM = sepCm * 1e-2;
  const lenM = lenCm * 1e-2;
  const v0MPerS = clamp103(params.launchSpeedScaled, 4, 25) * meta.speedUnit;

  // Top plate is +V/2, bottom plate is -V/2 => E points DOWNWARD (-y)
  const eFieldVPerM = voltageV / sepM;
  const eFieldKvPerM = eFieldVPerM / 1e3;

  // F_y = q * E_y = q * (-E_mag) => electron (q<0) accelerates UP (+y), proton/alpha (q>0) accelerates DOWN (-y)
  const accelYMPerS2 = (meta.q * -eFieldVPerM) / meta.m;

  const fullTimeS = lenM / v0MPerS;
  const halfSepM = sepM / 2;

  // Check if particle hits plate before x = L
  let hitPlate = false;
  let hitXCm: number | null = null;
  let effectiveTimeS = fullTimeS;
  if (Math.abs(accelYMPerS2) > 0) {
    const tHitS = Math.sqrt((2 * halfSepM) / Math.abs(accelYMPerS2));
    if (tHitS < fullTimeS) {
      hitPlate = true;
      effectiveTimeS = tHitS;
      hitXCm = (v0MPerS * tHitS) * 100;
    }
  }

  const endYM = 0.5 * accelYMPerS2 * effectiveTimeS * effectiveTimeS;
  const deflectionAtExitCm = clamp103(endYM * 100, -sepCm / 2, sepCm / 2);
  const exitVy = accelYMPerS2 * effectiveTimeS;
  const exitAngleDeg = (Math.atan2(exitVy, v0MPerS) * 180) / Math.PI;

  const trajectory: TrajectoryPoint103[] = [];
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const tS = f * effectiveTimeS;
    const xCm = v0MPerS * tS * 100;
    const yCm = clamp103(0.5 * accelYMPerS2 * tS * tS * 100, -sepCm / 2, sepCm / 2);
    trajectory.push({ xCm, yCm, tNs: tS * 1e9 });
  }

  const prog = clamp103(params.particleProgressPct, 0, 100) / 100;
  const curTS = prog * effectiveTimeS;
  const currentXCm = v0MPerS * curTS * 100;
  const currentYCm = clamp103(0.5 * accelYMPerS2 * curTS * curTS * 100, -sepCm / 2, sepCm / 2);
  const currentVyMPerS = accelYMPerS2 * curTS;

  // Kinetic energy gained from uniform field: ΔK = |q| E |Δy| in eV
  const deltaKEJoules = Math.abs(meta.q) * eFieldVPerM * (Math.abs(currentYCm) * 1e-2);
  const deltaKEEv = deltaKEJoules / E_CHARGE_C;

  return {
    particleId: params.particleId,
    particleName: meta.name,
    chargeSign: meta.sign,
    chargeC: meta.q,
    massKg: meta.m,
    qOverM: meta.q / meta.m,
    voltageV,
    separationCm: sepCm,
    lengthCm: lenCm,
    eFieldVPerM,
    eFieldKvPerM,
    v0MPerS,
    accelYMPerS2,
    transitTimeNs: effectiveTimeS * 1e9,
    deflectionAtExitCm: cleanZero(deflectionAtExitCm),
    hitPlate,
    hitXCm,
    exitAngleDeg: cleanZero(exitAngleDeg),
    currentXCm: cleanZero(currentXCm),
    currentYCm: cleanZero(currentYCm),
    currentVyMPerS: cleanZero(currentVyMPerS),
    deltaKEEv: cleanZero(deltaKEEv),
    trajectory,
  };
}

// ============================================================================
// MODE 3: STORED ENERGY & WORK TO SEPARATE CHARGES / PLATES (10.3.A.4–5)
// ============================================================================
export interface EnergyWorkResult {
  subMode: EnergySubMode;
  constraint: CircuitConstraintMode;
  baseCapNf: number;
  baseVoltageV: number;
  baseChargeNc: number;
  baseEnergyMicroJ: number;
  // Sub-mode A: Charging integral ∫_0^q (q'/C) dq'
  chargeFrac: number;
  currentChargeNc: number;
  currentVoltageV: number;
  currentStoredEnergyMicroJ: number;
  batteryTotalWorkMicroJ: number; // Q * ΔV (twice U_C -> ½ dissipated as heat in circuit resistance!)
  // Sub-mode B: Mechanical Plate Pull (d = pullFactor * d_0)
  pullFactor: number;
  pulledCapNf: number;
  pulledChargeNc: number;
  pulledVoltageV: number;
  pulledEnergyMicroJ: number;
  deltaEnergyMicroJ: number;
  externalMechanicalWorkMicroJ: number; // W_ext = ∫ F_ext dx > 0 ALWAYS when pulling plates apart!
  batteryWorkMicroJ: number; // W_batt = ΔQ * V_0 (< 0 when battery absorbs charge as C drops)
  plateForceNormalized: number; // F / F_0 (1.0 when Q=const; 1/pullFactor² when ΔV=const)
}

export function evaluateEnergyWork(params: Capacitors103Params): EnergyWorkResult {
  const c0Nf = clamp103(params.energyBaseCapNf, 0.5, 20);
  const v0V = clamp103(params.energyBaseVoltageV, 5, 150);
  const q0Nc = c0Nf * v0V; // nF * V = nC
  const u0MicroJ = 0.5 * q0Nc * v0V * 1e-3; // nC * V = nJ -> *1e-3 = μJ

  // Sub-mode A: Charging Integral 0 -> q
  const frac = clamp103(params.chargeProgressPct, 0, 100) / 100;
  const qCurNc = frac * q0Nc;
  const vCurV = frac * v0V;
  const uCurMicroJ = 0.5 * qCurNc * vCurV * 1e-3;
  const battWorkChargeMicroJ = qCurNc * v0V * 1e-3;

  // Sub-mode B: Mechanical Plate Pull d = k * d_0 => C = C_0 / k
  const k = clamp103(params.pullFactor, 1.0, 3.0);
  const cPulledNf = c0Nf / k;

  let qPulledNc: number;
  let vPulledV: number;
  let uPulledMicroJ: number;
  let wExtMicroJ: number;
  let wBattMicroJ: number;
  let forceRatio: number;

  if (params.energyConstraint === 'isolated_const_q') {
    // Q constant: V = k V_0, U = k U_0, F = Q²/(2ε₀A) = const => W_ext = ΔU = (k - 1) U_0
    qPulledNc = q0Nc;
    vPulledV = k * v0V;
    uPulledMicroJ = k * u0MicroJ;
    wExtMicroJ = uPulledMicroJ - u0MicroJ;
    wBattMicroJ = 0;
    forceRatio = 1.0;
  } else {
    // Battery connected (ΔV = V_0 constant): Q = Q_0 / k, U = U_0 / k
    // Pulling plates apart does positive mechanical work:
    // F(x) = ½ ε₀ A V_0² / x² => W_ext = ∫_{d0}^{k d0} F dx = U_0 (1 - 1/k) > 0!
    // Battery work W_batt = ΔQ * V_0 = Q_0 (1/k - 1) V_0 = -2 U_0 (1 - 1/k)
    // Check conservation: ΔU = W_ext + W_batt = U_0(1 - 1/k) - 2 U_0(1 - 1/k) = -U_0(1 - 1/k) = U_0/k - U_0! EXACT!
    qPulledNc = q0Nc / k;
    vPulledV = v0V;
    uPulledMicroJ = u0MicroJ / k;
    wExtMicroJ = u0MicroJ * (1 - 1 / k);
    wBattMicroJ = -2 * u0MicroJ * (1 - 1 / k);
    forceRatio = 1 / (k * k);
  }

  return {
    subMode: params.energySubMode,
    constraint: params.energyConstraint,
    baseCapNf: c0Nf,
    baseVoltageV: v0V,
    baseChargeNc: cleanZero(q0Nc),
    baseEnergyMicroJ: cleanZero(u0MicroJ),
    chargeFrac: frac,
    currentChargeNc: cleanZero(qCurNc),
    currentVoltageV: cleanZero(vCurV),
    currentStoredEnergyMicroJ: cleanZero(uCurMicroJ),
    batteryTotalWorkMicroJ: cleanZero(battWorkChargeMicroJ),
    pullFactor: k,
    pulledCapNf: cleanZero(cPulledNf),
    pulledChargeNc: cleanZero(qPulledNc),
    pulledVoltageV: cleanZero(vPulledV),
    pulledEnergyMicroJ: cleanZero(uPulledMicroJ),
    deltaEnergyMicroJ: cleanZero(uPulledMicroJ - u0MicroJ),
    externalMechanicalWorkMicroJ: cleanZero(wExtMicroJ),
    batteryWorkMicroJ: cleanZero(wBattMicroJ),
    plateForceNormalized: cleanZero(forceRatio),
  };
}

// ============================================================================
// MODE 4: BOUNDARY STATEMENT — 3 GEOMETRIES (PARALLEL, CYLINDRICAL, SPHERICAL)
// ============================================================================
export interface RadialFieldSample {
  rNorm: number; // 0 (inner surface a) to 1 (outer surface b)
  eNorm: number; // E(r) / E(a)
}

export interface BoundaryGeometryResult {
  geometryId: BoundaryGeometryId;
  geometryName: string;
  formulaSymbolic: string;
  fieldDependence: string;
  innerRadiusMm: number;
  outerRadiusMm: number;
  lengthCm: number;
  kappa: number;
  voltageV: number;
  capacitancePf: number;
  chargeNc: number;
  storedEnergyNj: number;
  eInnerKvPerM: number;
  eOuterKvPerM: number;
  // Side-by-side values for all 3 geometries using the same a, b, L, κ
  parallelCapPf: number;
  cylindricalCapPf: number;
  sphericalCapPf: number;
  fieldProfile: RadialFieldSample[];
}

export function evaluateBoundaryGeometry(
  params: Capacitors103Params,
): BoundaryGeometryResult {
  const aMm = clamp103(params.geomInnerRadiusMm, 3, 20);
  const bMm = Math.max(aMm + 4, clamp103(params.geomOuterRadiusMm, 8, 45));
  const lengthCm = clamp103(params.geomLengthCm, 5, 50);
  const kappa = clamp103(params.geomKappa, 1.0, 6.0);
  const voltageV = clamp103(params.geomVoltageV, 5, 200);

  const aM = aMm * 1e-3;
  const bM = bMm * 1e-3;
  const lM = lengthCm * 1e-2;
  const gapM = bM - aM;

  // Equivalent area for parallel plate comparison: A = 2π * ((a+b)/2) * L, d = b - a
  const meanRadiusM = 0.5 * (aM + bM);
  const eqAreaM2 = 2 * Math.PI * meanRadiusM * lM;

  // 1. Parallel-plate: C = κ ε₀ A / d
  const cParF = (kappa * EPSILON_0_F_PER_M * eqAreaM2) / gapM;
  // 2. Coaxial cylindrical: C = 2π κ ε₀ L / ln(b / a)
  const cCylF = (2 * Math.PI * kappa * EPSILON_0_F_PER_M * lM) / Math.log(bM / aM);
  // 3. Concentric spherical: C = 4π κ ε₀ a b / (b - a)
  const cSphF = (4 * Math.PI * kappa * EPSILON_0_F_PER_M * aM * bM) / (bM - aM);

  let activeCapF: number;
  let geometryName: string;
  let formulaSymbolic: string;
  let fieldDependence: string;
  let eInnerVPerM: number;
  let eOuterVPerM: number;

  if (params.geometryId === 'parallel') {
    activeCapF = cParF;
    geometryName = 'Parallel-Plate Capacitor';
    formulaSymbolic = 'C = κ ε₀ A / d';
    fieldDependence = 'Uniform E(r) = ΔV / d (constant)';
    eInnerVPerM = voltageV / gapM;
    eOuterVPerM = voltageV / gapM;
  } else if (params.geometryId === 'cylindrical') {
    activeCapF = cCylF;
    geometryName = 'Coaxial Cylindrical Capacitor';
    formulaSymbolic = 'C = 2π κ ε₀ L / ln(b / a)';
    fieldDependence = 'Radial E(r) = λ / (2π κ ε₀ r) ∝ 1/r';
    // ΔV = (λ / 2πκε₀) ln(b/a) => E(r) = ΔV / (r ln(b/a))
    const lnRatio = Math.log(bM / aM);
    eInnerVPerM = voltageV / (aM * lnRatio);
    eOuterVPerM = voltageV / (bM * lnRatio);
  } else {
    activeCapF = cSphF;
    geometryName = 'Concentric Spherical Capacitor';
    formulaSymbolic = 'C = 4π κ ε₀ a b / (b − a)';
    fieldDependence = 'Radial E(r) = Q / (4π κ ε₀ r²) ∝ 1/r²';
    // ΔV = (Q / 4πκε₀)(1/a - 1/b) => E(r) = ΔV · (ab / (b-a)) / r²
    const factor = (aM * bM) / (bM - aM);
    eInnerVPerM = (voltageV * factor) / (aM * aM);
    eOuterVPerM = (voltageV * factor) / (bM * bM);
  }

  const chargeC = activeCapF * voltageV;
  const energyJ = 0.5 * activeCapF * voltageV * voltageV;

  const fieldProfile: RadialFieldSample[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const r = aM + u * (bM - aM);
    let eNorm = 1;
    if (params.geometryId === 'cylindrical') {
      eNorm = aM / r;
    } else if (params.geometryId === 'spherical') {
      eNorm = (aM * aM) / (r * r);
    }
    fieldProfile.push({ rNorm: u, eNorm });
  }

  return {
    geometryId: params.geometryId,
    geometryName,
    formulaSymbolic,
    fieldDependence,
    innerRadiusMm: aMm,
    outerRadiusMm: bMm,
    lengthCm,
    kappa,
    voltageV,
    capacitancePf: cleanZero(activeCapF * 1e12),
    chargeNc: cleanZero(chargeC * 1e9),
    storedEnergyNj: cleanZero(energyJ * 1e9),
    eInnerKvPerM: cleanZero(eInnerVPerM / 1e3),
    eOuterKvPerM: cleanZero(eOuterVPerM / 1e3),
    parallelCapPf: cleanZero(cParF * 1e12),
    cylindricalCapPf: cleanZero(cCylF * 1e12),
    sphericalCapPf: cleanZero(cSphF * 1e12),
    fieldProfile,
  };
}

// ============================================================================
// AP SKILL 2.A: SYMBOLIC DERIVATION PATHWAYS
// ============================================================================
export interface DerivationStep103 {
  stepNumber: number;
  title: string;
  equation: string;
  justification: string;
}

export interface DerivationPathway103 {
  id: string;
  mode: Capacitor103Mode;
  ekRef: string;
  title: string;
  targetExpression: string;
  steps: DerivationStep103[];
}

export const DERIVATION_PATHWAYS_103: DerivationPathway103[] = [
  {
    id: 'derive-parallel-plate',
    mode: 'parallel_plate',
    ekRef: '10.3.A.2–3',
    title: 'Parallel-Plate Field & Capacitance via Gauss’s Law',
    targetExpression: 'E = Q / (ε₀ A)  ⇒  C = κ ε₀ A / d',
    steps: [
      {
        stepNumber: 1,
        title: 'Gauss’s Law Pillbox on One Plate (10.3.A.3.i)',
        equation: '∮ E · dA = E A = Q_enc / (κ ε₀) ⇒ E = Q / (κ ε₀ A)',
        justification: 'Superposition of +σ and −σ cancels E outside and doubles it between the plates.',
      },
      {
        stepNumber: 2,
        title: 'Integrate Uniform Field for ΔV',
        equation: 'ΔV = ∫₀ᵈ E dr = E d = Q d / (κ ε₀ A)',
        justification: 'Because E is uniform between large close plates (d ≪ √A), ΔV = E d.',
      },
      {
        stepNumber: 3,
        title: 'Apply Definition C = Q / ΔV (10.3.A.2)',
        equation: 'C = Q / ΔV = κ ε₀ A / d',
        justification: 'Q cancels identically: C depends solely on geometry (A, d) and dielectric κ.',
      },
    ],
  },
  {
    id: 'derive-projectile-deflection',
    mode: 'particle_deflection',
    ekRef: '10.3.A.3.iii',
    title: 'Parabolic Deflection in a Parallel-Plate Capacitor',
    targetExpression: 'y(L) = ½ (q ΔV / (m d)) · (L / v₀)²',
    steps: [
      {
        stepNumber: 1,
        title: 'Constant Transverse Acceleration',
        equation: 'a_y = F_E / m = q E / m = q ΔV / (m d)',
        justification: 'Uniform electric field yields constant acceleration identical in form to gravity g.',
      },
      {
        stepNumber: 2,
        title: 'Horizontal Transit Time',
        equation: 'a_x = 0  ⇒  t = L / v₀',
        justification: 'Zero horizontal field component keeps horizontal velocity v₀ constant.',
      },
      {
        stepNumber: 3,
        title: 'Parabolic Trajectory & Exit Angle',
        equation: 'y(L) = ½ a_y t² = q ΔV L² / (2 m d v₀²) · tan θ = a_y L / v₀²',
        justification: 'Doubling v₀ quarters the deflection; higher |q|/m curves far more sharply.',
      },
    ],
  },
  {
    id: 'derive-stored-energy',
    mode: 'energy_work',
    ekRef: '10.3.A.4–5',
    title: 'Electrostatic Energy via Incremental Charging Work',
    targetExpression: 'U_C = ½ Q ΔV = ½ C (ΔV)² = Q² / (2C)',
    steps: [
      {
        stepNumber: 1,
        title: 'Incremental Work to Move dq Across V(q)',
        equation: 'dW_ext = V(q) dq = (q / C) dq',
        justification: 'At intermediate charge q, potential difference is V(q) = q/C (grows linearly).',
      },
      {
        stepNumber: 2,
        title: 'Integrate from q = 0 to q = Q (10.3.A.4)',
        equation: 'U_C = W_ext = ∫₀^Q (q / C) dq = Q² / (2C)',
        justification: 'Area under the V-vs-q triangle is half the base times height—hence the factor of ½.',
      },
      {
        stepNumber: 3,
        title: 'Substitute Q = C ΔV for Equivalent Forms (10.3.A.5)',
        equation: 'U_C = ½ Q ΔV = ½ C (ΔV)² = Q² / (2C)',
        justification: 'Use ½CΔV² when ΔV is fixed (battery), and Q²/(2C) when Q is fixed (isolated).',
      },
    ],
  },
  {
    id: 'derive-three-geometries',
    mode: 'geometries_boundary',
    ekRef: 'Boundary Statement',
    title: 'Cylindrical & Spherical Capacitance from Gauss’s Law',
    targetExpression: 'C_cyl = 2πκε₀L / ln(b/a) · C_sph = 4πκε₀ ab / (b−a)',
    steps: [
      {
        stepNumber: 1,
        title: 'Gauss’s Law Between Conductors (a < r < b)',
        equation: 'Cyl: E(r) = Q / (2π κ ε₀ L r) · Sph: E(r) = Q / (4π κ ε₀ r²)',
        justification: 'Field drops as 1/r inside a coaxial cable and as 1/r² inside concentric spheres.',
      },
      {
        stepNumber: 2,
        title: 'Line Integral ΔV = ∫_a^b E(r) dr',
        equation: 'Cyl: ΔV = [Q/(2πκε₀L)] ln(b/a) · Sph: ΔV = [Q/(4πκε₀)] (1/a − 1/b)',
        justification: 'Integrating 1/r produces ln(b/a); integrating 1/r² produces (b−a)/(ab).',
      },
      {
        stepNumber: 3,
        title: 'Invert C = Q / ΔV (Pure Geometry + κ)',
        equation: 'C_cyl = 2π κ ε₀ L / ln(b/a) · C_sph = 4π κ ε₀ a b / (b − a)',
        justification: 'As gap d = b − a ≪ a, both expressions reduce seamlessly to κ ε₀ A / d!',
      },
    ],
  },
];

// ============================================================================
// AP SKILL 2.D: FUNCTIONAL DEPENDENCE FACTOR PREDICTIONS
// ============================================================================
export interface FactorPredictionRow {
  id: string;
  quantity: string;
  dependence: string;
  batteryFactor: string;
  isolatedFactor: string;
  explanation: string;
}

// ============================================================================
// AP SKILL 3.B: APPLY LAWS TO MAKE A CLAIM (INTERACTIVE SCENARIOS)
// ============================================================================
export interface LawClaimChallenge103 {
  id: string;
  ekRef: string;
  title: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  presetToLoad: Partial<Capacitors103Params>;
}

export const LAW_CHALLENGES_103: LawClaimChallenge103[] = [
  {
    id: 'claim-isolated-double-d',
    ekRef: '10.3.A.2 & 10.3.A.5',
    title: 'Pulling Plates Apart While Isolated (Q = const)',
    prompt:
      'A charged parallel-plate capacitor is disconnected from its battery. You double plate separation d → 2d. How do C, ΔV, E, and U_C change?',
    options: [
      { id: 'a', text: 'C halves, ΔV doubles, E stays constant, and U_C doubles.' },
      { id: 'b', text: 'C halves, ΔV stays constant, E halves, and U_C halves.' },
      { id: 'c', text: 'C doubles, ΔV halves, E stays constant, and U_C halves.' },
    ],
    correctOptionId: 'a',
    explanation:
      'Isolated means Q is constant. Doubling d halves C = ε₀A/d, so ΔV = Q/C doubles, E = Q/(ε₀A) is unchanged, and U_C = Q²/(2C) doubles because your external force does positive work pulling attracting plates apart.',
    presetToLoad: {
      mode: 'parallel_plate',
      constraint: 'isolated_const_q',
      areaCm2: 1000,
      separationMm: 4.0,
      dielectricKappa: 1.0,
      isolatedChargeNc: 5.31,
    },
  },
  {
    id: 'claim-battery-double-d',
    ekRef: '10.3.A.2 & 10.3.A.5',
    title: 'Pulling Plates Apart With Battery Connected (ΔV = const)',
    prompt:
      'The same parallel-plate capacitor stays connected to a 12 V battery while separation doubles d → 2d. What happens to C, Q, E, and U_C?',
    options: [
      { id: 'a', text: 'C halves, Q stays constant, E doubles, and U_C doubles.' },
      { id: 'b', text: 'C halves, Q halves, E halves, and U_C halves.' },
      { id: 'c', text: 'C stays constant because the battery holds ΔV fixed.' },
    ],
    correctOptionId: 'b',
    explanation:
      'C = ε₀A/d halves purely from geometry (10.3.A.2.i). With ΔV fixed by the battery, Q = CΔV halves, E = ΔV/d halves, and U_C = ½C(ΔV)² halves as charge flows back into the battery.',
    presetToLoad: {
      mode: 'parallel_plate',
      constraint: 'battery_const_v',
      areaCm2: 1000,
      separationMm: 4.0,
      dielectricKappa: 1.0,
      sourceVoltageV: 12.0,
    },
  },
  {
    id: 'claim-projectile-v0',
    ekRef: '10.3.A.3.iii',
    title: 'Doubling Electron Launch Speed Between Plates',
    prompt:
      'An electron enters parallel plates horizontally at speed v₀ and deflects vertically by Δy. If you double its launch speed to 2v₀, what is the new vertical deflection?',
    options: [
      { id: 'a', text: 'Δy / 2 (half the deflection).' },
      { id: 'b', text: 'Δy / 4 (one-quarter the deflection).' },
      { id: 'c', text: 'Δy stays the same because the field E did not change.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Constant acceleration a_y = qE/m acts for transit time t = L/v₀. Since Δy = ½a_y t² = ½a_y(L/v₀)² ∝ 1/v₀², doubling v₀ halves transit time and cuts deflection to ¼Δy.',
    presetToLoad: {
      mode: 'particle_deflection',
      particleId: 'electron',
      deflectVoltageV: 240,
      deflectSeparationCm: 4.0,
      deflectLengthCm: 10.0,
      launchSpeedScaled: 24.0,
      particleProgressPct: 100,
    },
  },
  {
    id: 'claim-coaxial-field',
    ekRef: 'Boundary Statement',
    title: 'Where Is E Strongest in a Coaxial Cylindrical Capacitor?',
    prompt:
      'A coaxial cylindrical capacitor has inner radius a = 8 mm and outer radius b = 24 mm. How does the radial electric field E(a) at the inner conductor compare to E(b) at the outer shell?',
    options: [
      { id: 'a', text: 'E(a) = E(b) because the field inside any capacitor is uniform.' },
      { id: 'b', text: 'E(a) = 3 E(b) because E(r) ∝ 1/r in cylindrical geometry.' },
      { id: 'c', text: 'E(a) = 9 E(b) because E(r) ∝ 1/r².' },
    ],
    correctOptionId: 'b',
    explanation:
      'By cylindrical Gauss’s law, E(r) = λ / (2πκε₀r) ∝ 1/r. With b/a = 24/8 = 3, the field at the inner surface is exactly 3× stronger than at the outer shell (whereas spherical scales as (b/a)² = 9×).',
    presetToLoad: {
      mode: 'geometries_boundary',
      geometryId: 'cylindrical',
      geomInnerRadiusMm: 8,
      geomOuterRadiusMm: 24,
      geomLengthCm: 20,
      geomKappa: 1.0,
      geomVoltageV: 50,
    },
  },
];

// ============================================================================
// UNIFIED EVALUATION SNAPSHOT
// ============================================================================
export interface Capacitors103Evaluation {
  mode: Capacitor103Mode;
  parallel: ParallelPlateResult;
  deflection: ParticleDeflectionResult;
  energy: EnergyWorkResult;
  geometry: BoundaryGeometryResult;
  kpiPrimaryLabel: string;
  kpiPrimaryValue: string;
  kpiSecondaryLabel: string;
  kpiSecondaryValue: string;
  kpiTertiaryLabel: string;
  kpiTertiaryValue: string;
  factorHeading: string;
  factorRows: FactorPredictionRow[];
  activeDerivation: DerivationPathway103;
  liveNumericCheck: string;
  insightSummary: string;
}

export function evaluateCapacitors103(
  params: Capacitors103Params,
): Capacitors103Evaluation {
  const parallel = evaluateParallelPlate(params);
  const deflection = evaluateParticleDeflection(params);
  const energy = evaluateEnergyWork(params);
  const geometry = evaluateBoundaryGeometry(params);

  let kpiPrimaryLabel = '';
  let kpiPrimaryValue = '';
  let kpiSecondaryLabel = '';
  let kpiSecondaryValue = '';
  let kpiTertiaryLabel = '';
  let kpiTertiaryValue = '';
  let factorHeading = '';
  let factorRows: FactorPredictionRow[] = [];
  let liveNumericCheck = '';
  let insightSummary = '';

  const fmtX = (f: number) => `${f.toFixed(2)}×`;

  if (params.mode === 'parallel_plate') {
    kpiPrimaryLabel = 'Capacitance C';
    kpiPrimaryValue = `${parallel.capacitancePf.toFixed(0)} pF`;
    kpiSecondaryLabel = parallel.constraint === 'battery_const_v' ? 'Charge Q' : 'Voltage ΔV';
    kpiSecondaryValue =
      parallel.constraint === 'battery_const_v'
        ? `${parallel.chargeNc.toFixed(2)} nC`
        : `${parallel.voltageV.toFixed(1)} V`;
    kpiTertiaryLabel = 'Energy U_C';
    kpiTertiaryValue = `${parallel.energyNj.toFixed(1)} nJ`;

    factorHeading = 'Scaling vs. Baseline (A₀=1000 cm², d₀=2 mm, κ₀=1)';
    factorRows = [
      {
        id: 'fac-c',
        quantity: 'Capacitance C',
        dependence: 'C = κ ε₀ A / d',
        batteryFactor: fmtX(parallel.factorC),
        isolatedFactor: fmtX(parallel.factorC),
        explanation: '10.3.A.2.i: C depends ONLY on geometry & dielectric—identical whether wired or isolated.',
      },
      {
        id: 'fac-q-v',
        quantity: 'Charge Q & Voltage ΔV',
        dependence: 'Q = C ΔV',
        batteryFactor: `Q: ${fmtX(parallel.factorC)} · ΔV: 1.00×`,
        isolatedFactor: `Q: 1.00× · ΔV: ${fmtX(1 / parallel.factorC)}`,
        explanation: 'Battery pins ΔV constant (Q tracks C); isolation pins Q constant (ΔV ∝ 1/C).',
      },
      {
        id: 'fac-e',
        quantity: 'Electric Field E',
        dependence: 'E = ΔV/d = Q/(κε₀A)',
        batteryFactor: fmtX(2.0 / params.separationMm),
        isolatedFactor: fmtX((1000 / params.areaCm2) / params.dielectricKappa),
        explanation: 'At fixed Q in vacuum, E = σ/ε₀ is completely independent of plate separation d!',
      },
      {
        id: 'fac-u',
        quantity: 'Stored Energy U_C',
        dependence: '½CΔV² vs Q²/(2C)',
        batteryFactor: fmtX(parallel.factorC),
        isolatedFactor: fmtX(1 / parallel.factorC),
        explanation: 'Increasing C raises U_C with a battery (∝ C), but LOWERS U_C when isolated (∝ 1/C)!',
      },
    ];

    liveNumericCheck = `C = (${parallel.kappa.toFixed(1)})(8.854 pF/m)(${parallel.areaM2.toFixed(2)} m²)/(${params.separationMm.toFixed(1)} mm) = ${parallel.capacitancePf.toFixed(1)} pF · E = ${parallel.electricFieldKvPerM.toFixed(1)} kV/m`;
    insightSummary =
      parallel.constraint === 'battery_const_v'
        ? `Battery pinned at ΔV = ${parallel.voltageV.toFixed(1)} V: C = ${parallel.capacitancePf.toFixed(0)} pF, Q = ${parallel.chargeNc.toFixed(2)} nC, E = ${parallel.electricFieldKvPerM.toFixed(1)} kV/m, U_C = ${parallel.energyNj.toFixed(1)} nJ.`
        : `Isolated at fixed Q = ${parallel.chargeNc.toFixed(2)} nC: C = ${parallel.capacitancePf.toFixed(0)} pF, ΔV = ${parallel.voltageV.toFixed(1)} V, E = ${parallel.electricFieldKvPerM.toFixed(1)} kV/m, U_C = ${parallel.energyNj.toFixed(1)} nJ.`;
  } else if (params.mode === 'particle_deflection') {
    kpiPrimaryLabel = 'Field E = ΔV/d';
    kpiPrimaryValue = `${deflection.eFieldKvPerM.toFixed(1)} kV/m`;
    kpiSecondaryLabel = deflection.hitPlate ? 'Plate Impact' : 'Exit Δy';
    kpiSecondaryValue = deflection.hitPlate
      ? `x = ${deflection.hitXCm?.toFixed(1)} cm`
      : `${deflection.deflectionAtExitCm >= 0 ? '+' : ''}${deflection.deflectionAtExitCm.toFixed(2)} cm`;
    kpiTertiaryLabel = 'Exit Angle θ';
    kpiTertiaryValue = `${deflection.exitAngleDeg >= 0 ? '+' : ''}${deflection.exitAngleDeg.toFixed(1)}°`;

    factorHeading = 'Projectile Deflection Scaling Laws (10.3.A.3.iii)';
    factorRows = [
      {
        id: 'def-v0',
        quantity: 'Launch Speed v₀',
        dependence: 'Δy ∝ 1 / v₀²',
        batteryFactor: '2v₀ → ¼ Δy',
        isolatedFactor: '½v₀ → 4 Δy',
        explanation: 'Doubling horizontal speed halves transit time t = L/v₀ and quarters parabolic Δy = ½a_y t².',
      },
      {
        id: 'def-volts',
        quantity: 'Plate Voltage ΔV',
        dependence: 'a_y ∝ ΔV / d',
        batteryFactor: '2ΔV → 2 Δy',
        isolatedFactor: '2d → ½ Δy',
        explanation: 'Uniform field E = ΔV/d sets constant vertical acceleration a_y = qE/m directly.',
      },
      {
        id: 'def-qm',
        quantity: 'Charge-to-Mass q/m',
        dependence: 'Δy ∝ q / m',
        batteryFactor: 'e⁻ bends UP (+y)',
        isolatedFactor: 'p⁺, He²⁺ bend DOWN',
        explanation: 'Opposite sign flips parabola direction; alpha has ½ the q/m of a proton (half Δy at equal v₀).',
      },
    ];

    liveNumericCheck = `E = ${deflection.voltageV.toFixed(0)}V / ${deflection.separationCm.toFixed(1)}cm = ${deflection.eFieldKvPerM.toFixed(1)} kV/m · t = ${deflection.transitTimeNs.toFixed(1)} ns · Δy = ${deflection.deflectionAtExitCm >= 0 ? '+' : ''}${deflection.deflectionAtExitCm.toFixed(2)} cm`;
    insightSummary = deflection.hitPlate
      ? `${deflection.particleName} strikes the ${deflection.chargeSign < 0 ? 'upper (+)' : 'lower (−)'} plate at x = ${deflection.hitXCm?.toFixed(1)} cm under constant a_y = qE/m.`
      : `${deflection.particleName} follows a parabola in E = ${deflection.eFieldKvPerM.toFixed(1)} kV/m, deflecting ${deflection.deflectionAtExitCm >= 0 ? '+' : ''}${deflection.deflectionAtExitCm.toFixed(2)} cm at θ = ${deflection.exitAngleDeg.toFixed(1)}°.`;
  } else if (params.mode === 'energy_work') {
    const isCharging = energy.subMode === 'charging_integral';
    kpiPrimaryLabel = isCharging ? 'Stored U_C' : 'Pulled U_C';
    kpiPrimaryValue = isCharging
      ? `${energy.currentStoredEnergyMicroJ.toFixed(2)} μJ`
      : `${energy.pulledEnergyMicroJ.toFixed(2)} μJ`;
    kpiSecondaryLabel = isCharging ? 'Charge q' : 'Mech Work W_ext';
    kpiSecondaryValue = isCharging
      ? `${energy.currentChargeNc.toFixed(0)} nC`
      : `+${energy.externalMechanicalWorkMicroJ.toFixed(2)} μJ`;
    kpiTertiaryLabel = isCharging ? 'V(q) = q/C' : 'ΔU_C';
    kpiTertiaryValue = isCharging
      ? `${energy.currentVoltageV.toFixed(1)} V`
      : `${energy.deltaEnergyMicroJ >= 0 ? '+' : ''}${energy.deltaEnergyMicroJ.toFixed(2)} μJ`;

    factorHeading = 'Work–Energy Balance: Isolated vs. Battery Connected';
    factorRows = [
      {
        id: 'en-charge',
        quantity: 'Charging Area ∫V dq',
        dependence: 'U_C = ½ Q ΔV',
        batteryFactor: `U_C = ${energy.currentStoredEnergyMicroJ.toFixed(2)} μJ`,
        isolatedFactor: `W_batt = ${energy.batteryTotalWorkMicroJ.toFixed(2)} μJ`,
        explanation: '10.3.A.4–5: Linear V(q) = q/C means stored U_C is a triangle (½QΔV), half of QΔV.',
      },
      {
        id: 'en-pull-q',
        quantity: `Pull d → ${energy.pullFactor.toFixed(1)}d (Q Fixed)`,
        dependence: 'U = Q²/(2C) ∝ d',
        batteryFactor: `W_ext = +${(energy.baseEnergyMicroJ * (energy.pullFactor - 1)).toFixed(2)} μJ`,
        isolatedFactor: `ΔU_C = +${(energy.baseEnergyMicroJ * (energy.pullFactor - 1)).toFixed(2)} μJ`,
        explanation: 'At fixed Q, plate attraction F = Q²/(2ε₀A) is constant; 100% of W_ext goes into ΔU_C.',
      },
      {
        id: 'en-pull-v',
        quantity: `Pull d → ${energy.pullFactor.toFixed(1)}d (ΔV Fixed)`,
        dependence: 'U = ½CΔV² ∝ 1/d',
        batteryFactor: `W_ext = +${(energy.baseEnergyMicroJ * (1 - 1 / energy.pullFactor)).toFixed(2)} μJ`,
        isolatedFactor: `ΔU_C = −${(energy.baseEnergyMicroJ * (1 - 1 / energy.pullFactor)).toFixed(2)} μJ`,
        explanation: 'Mechanical pull is still positive, but charge returns to the battery so ΔU_C = W_ext + W_batt < 0.',
      },
    ];

    liveNumericCheck = isCharging
      ? `U_C = ½(${energy.currentChargeNc.toFixed(0)} nC)(${energy.currentVoltageV.toFixed(1)} V) = ${energy.currentStoredEnergyMicroJ.toFixed(2)} μJ`
      : `Pull ${energy.pullFactor.toFixed(1)}× (${energy.constraint === 'isolated_const_q' ? 'Q fixed' : 'ΔV fixed'}): W_ext = +${energy.externalMechanicalWorkMicroJ.toFixed(2)} μJ, ΔU_C = ${energy.deltaEnergyMicroJ >= 0 ? '+' : ''}${energy.deltaEnergyMicroJ.toFixed(2)} μJ`;
    insightSummary = isCharging
      ? `Charging (${(energy.chargeFrac * 100).toFixed(0)}%): area under V(q) = q/C stores U_C = ½qV = ${energy.currentStoredEnergyMicroJ.toFixed(2)} μJ.`
      : energy.constraint === 'isolated_const_q'
        ? `Isolated plate pull (${energy.pullFactor.toFixed(1)}× d): constant F_plate does W_ext = +${energy.externalMechanicalWorkMicroJ.toFixed(2)} μJ = ΔU_C.`
        : `Battery-connected pull (${energy.pullFactor.toFixed(1)}× d): W_ext = +${energy.externalMechanicalWorkMicroJ.toFixed(2)} μJ, while U_C drops by ${Math.abs(energy.deltaEnergyMicroJ).toFixed(2)} μJ as charge returns to battery.`;
  } else {
    // Mode 4: Boundary Statement 3 Geometries
    kpiPrimaryLabel = 'Capacitance C';
    kpiPrimaryValue = `${geometry.capacitancePf.toFixed(1)} pF`;
    kpiSecondaryLabel = 'E(a) Inner';
    kpiSecondaryValue = `${geometry.eInnerKvPerM.toFixed(1)} kV/m`;
    kpiTertiaryLabel = 'E(a) / E(b)';
    kpiTertiaryValue = `${(geometry.eInnerKvPerM / Math.max(1e-6, geometry.eOuterKvPerM)).toFixed(2)}×`;

    factorHeading = 'AP Boundary Statement: All 3 Capacitor Geometries';
    factorRows = [
      {
        id: 'geom-par',
        quantity: 'Parallel-Plate',
        dependence: 'C = κ ε₀ A / d',
        batteryFactor: `${geometry.parallelCapPf.toFixed(1)} pF`,
        isolatedFactor: 'E(r) = const',
        explanation: 'Uniform field between plates; baseline planar limit when gap b − a ≪ a.',
      },
      {
        id: 'geom-cyl',
        quantity: 'Coaxial Cylindrical',
        dependence: 'C = 2πκε₀L / ln(b/a)',
        batteryFactor: `${geometry.cylindricalCapPf.toFixed(1)} pF`,
        isolatedFactor: `E(a)/E(b) = ${(geometry.outerRadiusMm / geometry.innerRadiusMm).toFixed(2)}×`,
        explanation: 'Logarithmic dependence on b/a; E(r) ∝ 1/r concentrates field on the inner wire.',
      },
      {
        id: 'geom-sph',
        quantity: 'Concentric Spherical',
        dependence: 'C = 4πκε₀ ab / (b−a)',
        batteryFactor: `${geometry.sphericalCapPf.toFixed(1)} pF`,
        isolatedFactor: `E(a)/E(b) = ${Math.pow(geometry.outerRadiusMm / geometry.innerRadiusMm, 2).toFixed(2)}×`,
        explanation: 'Inverse-square field E(r) ∝ 1/r²; as b → ∞, approaches isolated sphere C = 4πκε₀a.',
      },
    ];

    liveNumericCheck = `${geometry.formulaSymbolic} = ${geometry.capacitancePf.toFixed(1)} pF · Q = ${geometry.chargeNc.toFixed(2)} nC · U_C = ${geometry.storedEnergyNj.toFixed(1)} nJ`;
    insightSummary = `${geometry.geometryName} (a=${geometry.innerRadiusMm} mm, b=${geometry.outerRadiusMm} mm, κ=${geometry.kappa.toFixed(1)}): C = ${geometry.capacitancePf.toFixed(1)} pF, ${geometry.fieldDependence}.`;
  }

  const activeDerivation =
    DERIVATION_PATHWAYS_103.find(d => d.mode === params.mode) ?? DERIVATION_PATHWAYS_103[0];

  return {
    mode: params.mode,
    parallel,
    deflection,
    energy,
    geometry,
    kpiPrimaryLabel,
    kpiPrimaryValue,
    kpiSecondaryLabel,
    kpiSecondaryValue,
    kpiTertiaryLabel,
    kpiTertiaryValue,
    factorHeading,
    factorRows,
    activeDerivation,
    liveNumericCheck,
    insightSummary,
  };
}
