/**
 * Pure deterministic physics engine for AP Physics C: Electricity & Magnetism
 * Unit 11: Electric Circuits — Topic 11.4: Electric Power
 *
 * Course Framework Alignment (AP Physics C: E&M CED V.1, Page 71):
 * - LO 11.4.A: Describe the transfer of energy into, out of, or within an electric
 *   circuit, in terms of power.
 * - EK 11.4.A.1: Rate at which energy is transferred, converted, or dissipated by
 *   a circuit element depends on current I and electric potential difference ΔV:
 *     P = I ΔV
 *     P = I² R = ΔV² / R
 * - EK 11.4.A.2: The brightness of a lightbulb increases with power, so power can
 *   be used to qualitatively predict the brightness of lightbulbs in a circuit.
 * - Boundary Statement: Analyze the transfer of mechanical and electrical energy,
 *   with awareness that electrical energy can also be dissipated as thermal energy.
 * - Suggested Skills: 1.A, 2.B, 2.C, 3.B
 *
 * Zero React or Three.js dependencies.
 */

export type Power114Mode =
  | 'single_element'
  | 'bulb_brightness'
  | 'mech_elec_transfer'
  | 'real_battery';

export type Power114SkillTab = '1A' | '2B' | '2C' | '3B';

export type SingleControlConstraint = 'constant_v' | 'constant_i';

export type BulbTopology = 'series' | 'parallel' | 'three_bulb_combo';

export type TransferDirection = 'motor_hoist' | 'generator_drop';

export interface PowerDataPoint {
  deltaVV: number;
  currentA: number;
  resistanceOhm: number;
  powerW: number;
  constraint: SingleControlConstraint;
}

export interface Power114Params {
  mode: Power114Mode;
  isPlaying: boolean;

  // Mode 1: Single-Element Power & Bulb Lab (P = I ΔV = I²R = ΔV²/R)
  singleConstraint: SingleControlConstraint;
  singleVoltageV: number; // 1 – 24 V (used in constant_v)
  singleCurrentA: number; // 0.5 – 6.0 A (used in constant_i)
  singleResistanceOhm: number; // 2 – 30 Ω
  energyIntervalS: number; // 1 – 60 s for ΔE = P Δt
  recordedPoints: PowerDataPoint[];

  // Mode 2: Series vs. Parallel & Combo Bulb Brightness Comparator (EK 11.4.A.2)
  bulbTopology: BulbTopology;
  bulbEmfV: number; // 4 – 24 V
  bulbR1Ohm: number; // 2 – 24 Ω
  bulbR2Ohm: number; // 2 – 24 Ω
  bulbR3Ohm: number; // 2 – 24 Ω (used in three_bulb_combo)
  branch3Closed: boolean; // switch controlling bulb 3 in three_bulb_combo

  // Mode 3: Electrical <-> Mechanical Energy Transfer (Boundary Statement)
  transferDirection: TransferDirection;
  motorEmfV: number; // 4 – 24 V (motor mode supply)
  armatureROhm: number; // 0.5 – 6.0 Ω (internal coil resistance -> thermal dissipation)
  motorConstantKm: number; // 1.5 – 6.0 N/A (or V·s/m)
  loadMassKg: number; // 0.5 – 6.0 kg
  generatorLoadROhm: number; // 2 – 24 Ω (bulb connected to generator)

  // Mode 4: Real Battery & Maximum Power Transfer (ε, r, R_L)
  batteryEmfV: number; // 6 – 24 V
  internalROhm: number; // 1 – 10 Ω
  loadROhm: number; // 0.5 – 25 Ω

  // Visual overlays
  showCurrentFlow: boolean;
  showPowerTowers: boolean;
  showThermalGlow: boolean;
  showLabels: boolean;
}

export const GRAVITY_G = 9.8; // m/s²

export const DEFAULT_POWER114_PARAMS: Power114Params = {
  mode: 'single_element',
  isPlaying: true,

  singleConstraint: 'constant_v',
  singleVoltageV: 12,
  singleCurrentA: 2.0,
  singleResistanceOhm: 6,
  energyIntervalS: 10,
  recordedPoints: [],

  bulbTopology: 'series',
  bulbEmfV: 12,
  bulbR1Ohm: 4,
  bulbR2Ohm: 12,
  bulbR3Ohm: 12,
  branch3Closed: true,

  transferDirection: 'motor_hoist',
  motorEmfV: 16,
  armatureROhm: 1.5,
  motorConstantKm: 4.0,
  loadMassKg: 1.2,
  generatorLoadROhm: 8,

  batteryEmfV: 12,
  internalROhm: 4,
  loadROhm: 4,

  showCurrentFlow: true,
  showPowerTowers: true,
  showThermalGlow: true,
  showLabels: true,
};

export interface SingleElementResult {
  constraint: SingleControlConstraint;
  deltaVV: number;
  currentA: number;
  resistanceOhm: number;
  powerFromIV: number;
  powerFromI2R: number;
  powerFromV2OverR: number;
  powerW: number;
  energyTransferredJ: number;
  intervalS: number;
  brightnessNorm: number; // 0..1 smooth perceptual brightness
  brightnessLabel: string;
  filamentTempK: number;
  doubleRNewPowerW: number;
  doubleRPowerRatio: number;
  doubleVOrINewPowerW: number;
  doubleVOrIPowerRatio: number;
}

export interface BulbTelemetry {
  id: 'B1' | 'B2' | 'B3';
  label: string;
  active: boolean;
  resistanceOhm: number;
  currentA: number;
  deltaVV: number;
  powerW: number;
  brightnessNorm: number;
  rankLabel: string;
}

export interface BulbComparisonSnapshot {
  topology: BulbTopology;
  rEqOhm: number;
  totalCurrentA: number;
  totalPowerW: number;
  bulbs: BulbTelemetry[];
}

export interface BulbBrightnessResult {
  active: BulbComparisonSnapshot;
  seriesCounterpart: BulbComparisonSnapshot;
  parallelCounterpart: BulbComparisonSnapshot;
  comboClosedCounterpart: BulbComparisonSnapshot;
  comboOpenCounterpart: BulbComparisonSnapshot;
  powerRatioP1ToP2: number;
  brightestSummary: string;
  governingRule: string;
}

export interface MechElecResult {
  direction: TransferDirection;
  isStalled: boolean;
  weightN: number;
  currentA: number;
  stallCurrentA: number;
  maxLiftMassKg: number;
  backOrGenEmfV: number;
  terminalVoltageV: number;
  speedMs: number;
  powerInputW: number;
  powerMechanicalW: number;
  powerElectricalUsefulW: number;
  powerThermalW: number;
  powerBalanceResidualW: number;
  efficiencyPct: number;
  bulbBrightnessNorm: number;
  energyPer10sInJ: number;
  energyPer10sUsefulJ: number;
  energyPer10sThermalJ: number;
}

export interface RealBatteryResult {
  emfV: number;
  internalROhm: number;
  loadROhm: number;
  currentA: number;
  shortCircuitCurrentA: number;
  terminalVoltageV: number;
  internalDropV: number;
  powerSourceW: number;
  powerLoadW: number;
  powerInternalW: number;
  powerBalanceResidualW: number;
  maxPossibleLoadPowerW: number;
  fractionOfMaxPower: number;
  efficiencyPct: number;
  isMatchedLoad: boolean;
  loadRegime: 'under_matched' | 'matched_max_power' | 'over_matched';
  bulbBrightnessNorm: number;
}

export interface Power114Result {
  single: SingleElementResult;
  bulbs: BulbBrightnessResult;
  mechElec: MechElecResult;
  realBattery: RealBatteryResult;
}

/**
 * Smooth monotonic brightness curve mapping electrical power P (W) into [0, 1].
 * Strictly increasing with P (EK 11.4.A.2: brightness increases with power).
 */
export function computeBrightnessNorm(powerW: number, referenceW = 24): number {
  if (!Number.isFinite(powerW) || powerW <= 0) return 0;
  // Smooth Michaelis-Menten / concave perceptual response so low powers are visible
  // and high powers remain strictly distinguishable without flat clipping too early.
  const ratio = powerW / Math.max(1e-6, referenceW);
  const perceptual = Math.pow(ratio, 0.72);
  return perceptual / (perceptual + 0.75);
}

export function classifyBrightness(powerW: number): string {
  if (powerW <= 0.05) return 'Off (0 W)';
  if (powerW < 4) return 'Dim Glow';
  if (powerW < 15) return 'Moderate';
  if (powerW < 40) return 'Bright';
  return 'Intense';
}

export function formatPowerW(watts: number): string {
  if (!Number.isFinite(watts)) return '0.00 W';
  const abs = Math.abs(watts);
  if (abs >= 1000) return `${(watts / 1000).toFixed(2)} kW`;
  if (abs >= 100) return `${watts.toFixed(1)} W`;
  if (abs >= 10) return `${watts.toFixed(2)} W`;
  return `${watts.toFixed(2)} W`;
}

export function formatEnergyJ(joules: number): string {
  if (!Number.isFinite(joules)) return '0.0 J';
  const abs = Math.abs(joules);
  if (abs >= 1000) return `${(joules / 1000).toFixed(2)} kJ`;
  if (abs >= 100) return `${joules.toFixed(1)} J`;
  return `${joules.toFixed(1)} J`;
}

export function computeSingleElementState(params: Power114Params): SingleElementResult {
  const R = Math.max(0.5, params.singleResistanceOhm);
  const dt = Math.max(0.5, params.energyIntervalS);

  let deltaVV: number;
  let currentA: number;
  if (params.singleConstraint === 'constant_v') {
    deltaVV = Math.max(0, params.singleVoltageV);
    currentA = deltaVV / R;
  } else {
    currentA = Math.max(0, params.singleCurrentA);
    deltaVV = currentA * R;
  }

  const powerFromIV = currentA * deltaVV;
  const powerFromI2R = currentA * currentA * R;
  const powerFromV2OverR = (deltaVV * deltaVV) / R;
  const powerW = powerFromIV;
  const energyTransferredJ = powerW * dt;

  const brightnessNorm = computeBrightnessNorm(powerW, 24);
  const brightnessLabel = classifyBrightness(powerW);
  // Illustrative steady filament temperature for visual glow color temperature (300 K – 3000 K)
  const filamentTempK = 300 + 2700 * Math.pow(brightnessNorm, 0.85);

  const doubleRNewPowerW =
    params.singleConstraint === 'constant_v'
      ? (deltaVV * deltaVV) / (2 * R)
      : currentA * currentA * (2 * R);
  const doubleRPowerRatio = powerW > 1e-9 ? doubleRNewPowerW / powerW : 0;

  const doubleVOrINewPowerW =
    params.singleConstraint === 'constant_v'
      ? ((2 * deltaVV) * (2 * deltaVV)) / R
      : (2 * currentA) * (2 * currentA) * R;
  const doubleVOrIPowerRatio = powerW > 1e-9 ? doubleVOrINewPowerW / powerW : 0;

  return {
    constraint: params.singleConstraint,
    deltaVV,
    currentA,
    resistanceOhm: R,
    powerFromIV,
    powerFromI2R,
    powerFromV2OverR,
    powerW,
    energyTransferredJ,
    intervalS: dt,
    brightnessNorm,
    brightnessLabel,
    filamentTempK,
    doubleRNewPowerW,
    doubleRPowerRatio,
    doubleVOrINewPowerW,
    doubleVOrIPowerRatio,
  };
}

function assignBrightnessRanks(bulbs: BulbTelemetry[]): BulbTelemetry[] {
  const activeBulbs = bulbs.filter((b) => b.active && b.powerW > 1e-6);
  const maxP = activeBulbs.reduce((m, b) => Math.max(m, b.powerW), 0);
  const minP = activeBulbs.reduce((m, b) => Math.min(m, b.powerW), Infinity);

  return bulbs.map((b) => {
    if (!b.active || b.powerW <= 1e-6) {
      return { ...b, rankLabel: 'Off (Open)' };
    }
    if (activeBulbs.length <= 1) {
      return { ...b, rankLabel: 'Active' };
    }
    if (Math.abs(maxP - minP) <= Math.max(1e-3, 0.015 * maxP)) {
      return { ...b, rankLabel: 'Equal Brightness' };
    }
    if (Math.abs(b.powerW - maxP) <= Math.max(1e-3, 0.015 * maxP)) {
      return { ...b, rankLabel: 'Brightest' };
    }
    if (Math.abs(b.powerW - minP) <= Math.max(1e-3, 0.015 * maxP)) {
      return { ...b, rankLabel: 'Dimmer' };
    }
    return { ...b, rankLabel: 'Intermediate' };
  });
}

export function solveBulbTopology(
  topology: BulbTopology,
  emfV: number,
  r1Ohm: number,
  r2Ohm: number,
  r3Ohm: number,
  branch3Closed: boolean,
): BulbComparisonSnapshot {
  const V = Math.max(0, emfV);
  const R1 = Math.max(0.5, r1Ohm);
  const R2 = Math.max(0.5, r2Ohm);
  const R3 = Math.max(0.5, r3Ohm);

  if (topology === 'series') {
    const rEqOhm = R1 + R2;
    const I = V / rEqOhm;
    const dV1 = I * R1;
    const dV2 = I * R2;
    const P1 = I * dV1;
    const P2 = I * dV2;
    const rawBulbs: BulbTelemetry[] = [
      {
        id: 'B1',
        label: 'Bulb 1',
        active: true,
        resistanceOhm: R1,
        currentA: I,
        deltaVV: dV1,
        powerW: P1,
        brightnessNorm: computeBrightnessNorm(P1, 20),
        rankLabel: '',
      },
      {
        id: 'B2',
        label: 'Bulb 2',
        active: true,
        resistanceOhm: R2,
        currentA: I,
        deltaVV: dV2,
        powerW: P2,
        brightnessNorm: computeBrightnessNorm(P2, 20),
        rankLabel: '',
      },
    ];
    return {
      topology,
      rEqOhm,
      totalCurrentA: I,
      totalPowerW: P1 + P2,
      bulbs: assignBrightnessRanks(rawBulbs),
    };
  }

  if (topology === 'parallel') {
    const rEqOhm = (R1 * R2) / (R1 + R2);
    const I1 = V / R1;
    const I2 = V / R2;
    const Itot = I1 + I2;
    const P1 = (V * V) / R1;
    const P2 = (V * V) / R2;
    const rawBulbs: BulbTelemetry[] = [
      {
        id: 'B1',
        label: 'Bulb 1',
        active: true,
        resistanceOhm: R1,
        currentA: I1,
        deltaVV: V,
        powerW: P1,
        brightnessNorm: computeBrightnessNorm(P1, 24),
        rankLabel: '',
      },
      {
        id: 'B2',
        label: 'Bulb 2',
        active: true,
        resistanceOhm: R2,
        currentA: I2,
        deltaVV: V,
        powerW: P2,
        brightnessNorm: computeBrightnessNorm(P2, 24),
        rankLabel: '',
      },
    ];
    return {
      topology,
      rEqOhm,
      totalCurrentA: Itot,
      totalPowerW: P1 + P2,
      bulbs: assignBrightnessRanks(rawBulbs),
    };
  }

  // three_bulb_combo: Bulb 1 in series with (Bulb 2 || optional Bulb 3)
  const rPar = branch3Closed ? (R2 * R3) / (R2 + R3) : R2;
  const rEqOhm = R1 + rPar;
  const I1 = V / rEqOhm;
  const dV1 = I1 * R1;
  const dVPar = V - dV1;
  const I2 = dVPar / R2;
  const I3 = branch3Closed ? dVPar / R3 : 0;
  const P1 = I1 * dV1;
  const P2 = I2 * dVPar;
  const P3 = I3 * dVPar;

  const rawBulbs: BulbTelemetry[] = [
    {
      id: 'B1',
      label: 'Bulb 1 (Main)',
      active: true,
      resistanceOhm: R1,
      currentA: I1,
      deltaVV: dV1,
      powerW: P1,
      brightnessNorm: computeBrightnessNorm(P1, 20),
      rankLabel: '',
    },
    {
      id: 'B2',
      label: 'Bulb 2 (Branch A)',
      active: true,
      resistanceOhm: R2,
      currentA: I2,
      deltaVV: dVPar,
      powerW: P2,
      brightnessNorm: computeBrightnessNorm(P2, 20),
      rankLabel: '',
    },
    {
      id: 'B3',
      label: 'Bulb 3 (Switch B)',
      active: branch3Closed,
      resistanceOhm: R3,
      currentA: I3,
      deltaVV: branch3Closed ? dVPar : 0,
      powerW: P3,
      brightnessNorm: computeBrightnessNorm(P3, 20),
      rankLabel: '',
    },
  ];

  return {
    topology,
    rEqOhm,
    totalCurrentA: I1,
    totalPowerW: P1 + P2 + P3,
    bulbs: assignBrightnessRanks(rawBulbs),
  };
}

export function computeBulbBrightnessState(params: Power114Params): BulbBrightnessResult {
  const active = solveBulbTopology(
    params.bulbTopology,
    params.bulbEmfV,
    params.bulbR1Ohm,
    params.bulbR2Ohm,
    params.bulbR3Ohm,
    params.branch3Closed,
  );
  const seriesCounterpart = solveBulbTopology(
    'series',
    params.bulbEmfV,
    params.bulbR1Ohm,
    params.bulbR2Ohm,
    params.bulbR3Ohm,
    true,
  );
  const parallelCounterpart = solveBulbTopology(
    'parallel',
    params.bulbEmfV,
    params.bulbR1Ohm,
    params.bulbR2Ohm,
    params.bulbR3Ohm,
    true,
  );
  const comboClosedCounterpart = solveBulbTopology(
    'three_bulb_combo',
    params.bulbEmfV,
    params.bulbR1Ohm,
    params.bulbR2Ohm,
    params.bulbR3Ohm,
    true,
  );
  const comboOpenCounterpart = solveBulbTopology(
    'three_bulb_combo',
    params.bulbEmfV,
    params.bulbR1Ohm,
    params.bulbR2Ohm,
    params.bulbR3Ohm,
    false,
  );

  const b1 = active.bulbs[0];
  const b2 = active.bulbs[1];
  const powerRatioP1ToP2 = b2 && b2.powerW > 1e-9 ? b1.powerW / b2.powerW : 0;

  let brightestSummary: string;
  let governingRule: string;

  if (params.bulbTopology === 'series') {
    governingRule = 'Same current I in both bulbs → use P = I²R ⇒ larger R is BRIGHTER.';
    if (Math.abs(b1.powerW - b2.powerW) < 0.05) {
      brightestSummary = `Equal resistance (R₁ = R₂ = ${params.bulbR1Ohm.toFixed(1)} Ω) → equal brightness (${b1.powerW.toFixed(1)} W each).`;
    } else if (b1.powerW > b2.powerW) {
      brightestSummary = `Bulb 1 is brighter (${b1.powerW.toFixed(1)} W vs. ${b2.powerW.toFixed(1)} W) because R₁ > R₂ in series.`;
    } else {
      brightestSummary = `Bulb 2 is brighter (${b2.powerW.toFixed(1)} W vs. ${b1.powerW.toFixed(1)} W) because R₂ > R₁ in series.`;
    }
  } else if (params.bulbTopology === 'parallel') {
    governingRule = 'Same potential difference ΔV = ε across both bulbs → use P = ΔV²/R ⇒ smaller R is BRIGHTER.';
    if (Math.abs(b1.powerW - b2.powerW) < 0.05) {
      brightestSummary = `Equal resistance (R₁ = R₂ = ${params.bulbR1Ohm.toFixed(1)} Ω) → equal brightness (${b1.powerW.toFixed(1)} W each).`;
    } else if (b1.powerW > b2.powerW) {
      brightestSummary = `Bulb 1 is brighter (${b1.powerW.toFixed(1)} W vs. ${b2.powerW.toFixed(1)} W) because R₁ < R₂ in parallel.`;
    } else {
      brightestSummary = `Bulb 2 is brighter (${b2.powerW.toFixed(1)} W vs. ${b1.powerW.toFixed(1)} W) because R₂ < R₁ in parallel.`;
    }
  } else {
    governingRule = params.branch3Closed
      ? 'Switch closed: B2 ∥ B3 lowers R_eq → main current I₁ rises (B1 brightens) while ΔV_par drops (B2 dims).'
      : 'Switch open: B3 turns off (0 W) → R_eq rises, so I₁ drops (B1 dims) and remaining ΔV_par rises (B2 brightens)!';
    const sorted = [...active.bulbs].sort((a, b) => b.powerW - a.powerW);
    brightestSummary = `${sorted[0].id} (${sorted[0].powerW.toFixed(1)} W) > ${sorted[1].id} (${sorted[1].powerW.toFixed(1)} W) > ${sorted[2].id} (${sorted[2].powerW.toFixed(1)} W).`;
  }

  return {
    active,
    seriesCounterpart,
    parallelCounterpart,
    comboClosedCounterpart,
    comboOpenCounterpart,
    powerRatioP1ToP2,
    brightestSummary,
    governingRule,
  };
}

export function computeMechElecState(params: Power114Params): MechElecResult {
  const eps = Math.max(0.5, params.motorEmfV);
  const rArm = Math.max(0.2, params.armatureROhm);
  const km = Math.max(0.5, params.motorConstantKm);
  const mass = Math.max(0.1, params.loadMassKg);
  const rLoad = Math.max(0.5, params.generatorLoadROhm);
  const weightN = mass * GRAVITY_G;

  if (params.transferDirection === 'motor_hoist') {
    const stallCurrentA = eps / rArm;
    const maxLiftMassKg = (km * stallCurrentA) / GRAVITY_G;
    const requiredI = weightN / km;
    const isStalled = requiredI >= stallCurrentA;

    const currentA = isStalled ? stallCurrentA : requiredI;
    const backEmfV = isStalled ? 0 : Math.max(0, eps - currentA * rArm);
    const speedMs = isStalled ? 0 : backEmfV / km;

    const powerInputW = currentA * eps; // P_elec = I ε
    const powerMechanicalW = weightN * speedMs; // P_mech = mgv === I ε_back
    const powerThermalW = currentA * currentA * rArm; // P_th = I² R_arm
    const powerBalanceResidualW = Math.abs(powerInputW - (powerMechanicalW + powerThermalW));
    const efficiencyPct = powerInputW > 1e-9 ? (powerMechanicalW / powerInputW) * 100 : 0;

    return {
      direction: 'motor_hoist',
      isStalled,
      weightN,
      currentA,
      stallCurrentA,
      maxLiftMassKg,
      backOrGenEmfV: backEmfV,
      terminalVoltageV: eps,
      speedMs,
      powerInputW,
      powerMechanicalW,
      powerElectricalUsefulW: powerMechanicalW,
      powerThermalW,
      powerBalanceResidualW,
      efficiencyPct,
      bulbBrightnessNorm: 0,
      energyPer10sInJ: powerInputW * 10,
      energyPer10sUsefulJ: powerMechanicalW * 10,
      energyPer10sThermalJ: powerThermalW * 10,
    };
  }

  // generator_drop: descending mass drives generator -> powers external lightbulb + internal R_arm
  const rTotal = rLoad + rArm;
  // Terminal descent: F_brake = k_m I = k_m² v / R_tot = m g  ==>  v = m g R_tot / k_m²
  const speedMs = (weightN * rTotal) / (km * km);
  const genEmfV = km * speedMs;
  const currentA = genEmfV / rTotal; // identically equal to weightN / km
  const terminalVoltageV = currentA * rLoad;

  const powerInputW = weightN * speedMs; // P_mech_in = m g v === I ε_gen
  const powerElectricalUsefulW = currentA * terminalVoltageV; // I² R_load to bulb
  const powerThermalW = currentA * currentA * rArm; // I² R_arm inside coil
  const powerBalanceResidualW = Math.abs(
    powerInputW - (powerElectricalUsefulW + powerThermalW),
  );
  const efficiencyPct = powerInputW > 1e-9 ? (powerElectricalUsefulW / powerInputW) * 100 : 0;
  const bulbBrightnessNorm = computeBrightnessNorm(powerElectricalUsefulW, 24);

  return {
    direction: 'generator_drop',
    isStalled: false,
    weightN,
    currentA,
    stallCurrentA: currentA,
    maxLiftMassKg: mass,
    backOrGenEmfV: genEmfV,
    terminalVoltageV,
    speedMs,
    powerInputW,
    powerMechanicalW: powerInputW,
    powerElectricalUsefulW,
    powerThermalW,
    powerBalanceResidualW,
    efficiencyPct,
    bulbBrightnessNorm,
    energyPer10sInJ: powerInputW * 10,
    energyPer10sUsefulJ: powerElectricalUsefulW * 10,
    energyPer10sThermalJ: powerThermalW * 10,
  };
}

export function computeRealBatteryState(params: Power114Params): RealBatteryResult {
  const emfV = Math.max(0.5, params.batteryEmfV);
  const r = Math.max(0.25, params.internalROhm);
  const rL = Math.max(0.25, params.loadROhm);

  const currentA = emfV / (rL + r);
  const shortCircuitCurrentA = emfV / r;
  const terminalVoltageV = currentA * rL; // = emfV - currentA * r
  const internalDropV = currentA * r;

  const powerSourceW = currentA * emfV;
  const powerLoadW = currentA * terminalVoltageV; // = I² R_L = ε² R_L / (R_L + r)²
  const powerInternalW = currentA * currentA * r;
  const powerBalanceResidualW = Math.abs(powerSourceW - (powerLoadW + powerInternalW));

  const maxPossibleLoadPowerW = (emfV * emfV) / (4 * r);
  const fractionOfMaxPower =
    maxPossibleLoadPowerW > 1e-9 ? powerLoadW / maxPossibleLoadPowerW : 0;
  const efficiencyPct = powerSourceW > 1e-9 ? (powerLoadW / powerSourceW) * 100 : 0;

  const relDiff = Math.abs(rL - r) / r;
  const isMatchedLoad = relDiff <= 0.05;
  const loadRegime: RealBatteryResult['loadRegime'] = isMatchedLoad
    ? 'matched_max_power'
    : rL < r
      ? 'under_matched'
      : 'over_matched';

  const bulbBrightnessNorm = computeBrightnessNorm(powerLoadW, Math.max(8, maxPossibleLoadPowerW));

  return {
    emfV,
    internalROhm: r,
    loadROhm: rL,
    currentA,
    shortCircuitCurrentA,
    terminalVoltageV,
    internalDropV,
    powerSourceW,
    powerLoadW,
    powerInternalW,
    powerBalanceResidualW,
    maxPossibleLoadPowerW,
    fractionOfMaxPower,
    efficiencyPct,
    isMatchedLoad,
    loadRegime,
    bulbBrightnessNorm,
  };
}

export function computePower114State(params: Power114Params): Power114Result {
  return {
    single: computeSingleElementState(params),
    bulbs: computeBulbBrightnessState(params),
    mechElec: computeMechElecState(params),
    realBattery: computeRealBatteryState(params),
  };
}

// ---------------------------------------------------------------------------
// AP Physics C: E&M CED Suggested Skills Helpers (1.A, 2.B, 2.C, 3.B)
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
  chosenEquation: string;
  rationale: string;
  steps: Skill2BStep[];
  unitCheck: string;
}

export function buildSkill2BPathway(
  params: Power114Params,
  result: Power114Result,
): Skill2BPathway {
  if (params.mode === 'single_element') {
    const s = result.single;
    if (s.constraint === 'constant_v') {
      return {
        title: 'Voltage-Driven Element Power & Energy',
        chosenEquation: 'P = ΔV² / R  (or I = ΔV/R, then P = I ΔV)',
        rationale:
          'ΔV and R are directly controlled by the supply and bulb, so P = ΔV²/R computes power in one step while P = I ΔV verifies consistency.',
        steps: [
          {
            stepNumber: 1,
            label: 'Find loop current via Ohm’s Law',
            formula: 'I = ΔV / R',
            substitution: `${s.deltaVV.toFixed(1)} V / ${s.resistanceOhm.toFixed(1)} Ω`,
            result: `${s.currentA.toFixed(2)} A`,
          },
          {
            stepNumber: 2,
            label: 'Compute power directly from ΔV and R',
            formula: 'P = ΔV² / R',
            substitution: `(${s.deltaVV.toFixed(1)} V)² / ${s.resistanceOhm.toFixed(1)} Ω`,
            result: formatPowerW(s.powerFromV2OverR),
          },
          {
            stepNumber: 3,
            label: 'Cross-check with fundamental power law',
            formula: 'P = I ΔV = I² R',
            substitution: `(${s.currentA.toFixed(2)} A)(${s.deltaVV.toFixed(1)} V)`,
            result: formatPowerW(s.powerFromIV),
          },
          {
            stepNumber: 4,
            label: `Integrate energy transferred over Δt = ${s.intervalS.toFixed(0)} s`,
            formula: 'ΔE = P · Δt',
            substitution: `${s.powerW.toFixed(2)} W × ${s.intervalS.toFixed(0)} s`,
            result: formatEnergyJ(s.energyTransferredJ),
          },
        ],
        unitCheck: 'V²/Ω = V·(V/Ω) = V·A = (J/C)(C/s) = J/s = W',
      };
    }

    return {
      title: 'Current-Driven Element Power & Energy',
      chosenEquation: 'P = I² R  (with ΔV = I R)',
      rationale:
        'Current I is held fixed by the current source, so P = I²R directly reveals that power scales linearly with R.',
      steps: [
        {
          stepNumber: 1,
          label: 'Find potential drop across element',
          formula: 'ΔV = I R',
          substitution: `(${s.currentA.toFixed(2)} A)(${s.resistanceOhm.toFixed(1)} Ω)`,
          result: `${s.deltaVV.toFixed(2)} V`,
        },
        {
          stepNumber: 2,
          label: 'Compute power from fixed current I and R',
          formula: 'P = I² R',
          substitution: `(${s.currentA.toFixed(2)} A)² × ${s.resistanceOhm.toFixed(1)} Ω`,
          result: formatPowerW(s.powerFromI2R),
        },
        {
          stepNumber: 3,
          label: 'Cross-check with P = I ΔV',
          formula: 'P = I ΔV',
          substitution: `(${s.currentA.toFixed(2)} A)(${s.deltaVV.toFixed(2)} V)`,
          result: formatPowerW(s.powerFromIV),
        },
        {
          stepNumber: 4,
          label: `Energy transferred over Δt = ${s.intervalS.toFixed(0)} s`,
          formula: 'ΔE = P · Δt',
          substitution: `${s.powerW.toFixed(2)} W × ${s.intervalS.toFixed(0)} s`,
          result: formatEnergyJ(s.energyTransferredJ),
        },
      ],
      unitCheck: 'A²·Ω = A·(A·Ω) = A·V = J/s = W',
    };
  }

  if (params.mode === 'bulb_brightness') {
    const a = result.bulbs.active;
    const b1 = a.bulbs[0];
    const b2 = a.bulbs[1];
    if (params.bulbTopology === 'series') {
      return {
        title: 'Series Circuit Bulb Power Calculation',
        chosenEquation: 'P_k = I² R_k  (shared series current I)',
        rationale:
          'All series bulbs share the same current I = ε/(R₁ + R₂), making P = I²R the most direct pathway to compare brightness.',
        steps: [
          {
            stepNumber: 1,
            label: 'Equivalent series resistance',
            formula: 'R_eq = R₁ + R₂',
            substitution: `${b1.resistanceOhm.toFixed(1)} Ω + ${b2.resistanceOhm.toFixed(1)} Ω`,
            result: `${a.rEqOhm.toFixed(2)} Ω`,
          },
          {
            stepNumber: 2,
            label: 'Shared series current',
            formula: 'I = ε / R_eq',
            substitution: `${params.bulbEmfV.toFixed(1)} V / ${a.rEqOhm.toFixed(2)} Ω`,
            result: `${a.totalCurrentA.toFixed(2)} A`,
          },
          {
            stepNumber: 3,
            label: 'Bulb 1 power (P₁ = I² R₁)',
            formula: 'P₁ = I² R₁',
            substitution: `(${b1.currentA.toFixed(2)} A)² × ${b1.resistanceOhm.toFixed(1)} Ω`,
            result: formatPowerW(b1.powerW),
          },
          {
            stepNumber: 4,
            label: 'Bulb 2 power (P₂ = I² R₂)',
            formula: 'P₂ = I² R₂',
            substitution: `(${b2.currentA.toFixed(2)} A)² × ${b2.resistanceOhm.toFixed(1)} Ω`,
            result: formatPowerW(b2.powerW),
          },
        ],
        unitCheck: 'P₁ + P₂ = I ε (total power supplied by ideal battery)',
      };
    }

    if (params.bulbTopology === 'parallel') {
      return {
        title: 'Parallel Circuit Bulb Power Calculation',
        chosenEquation: 'P_k = ΔV² / R_k  (shared voltage ΔV = ε)',
        rationale:
          'Parallel bulbs connected across an ideal battery share identical ΔV = ε, so P = ΔV²/R gives each bulb’s power immediately.',
        steps: [
          {
            stepNumber: 1,
            label: 'Potential difference across each branch',
            formula: 'ΔV₁ = ΔV₂ = ε',
            substitution: `Ideal source connected directly across B1 and B2`,
            result: `${params.bulbEmfV.toFixed(1)} V`,
          },
          {
            stepNumber: 2,
            label: 'Bulb 1 power (P₁ = ε² / R₁)',
            formula: 'P₁ = ε² / R₁',
            substitution: `(${params.bulbEmfV.toFixed(1)} V)² / ${b1.resistanceOhm.toFixed(1)} Ω`,
            result: formatPowerW(b1.powerW),
          },
          {
            stepNumber: 3,
            label: 'Bulb 2 power (P₂ = ε² / R₂)',
            formula: 'P₂ = ε² / R₂',
            substitution: `(${params.bulbEmfV.toFixed(1)} V)² / ${b2.resistanceOhm.toFixed(1)} Ω`,
            result: formatPowerW(b2.powerW),
          },
          {
            stepNumber: 4,
            label: 'Total battery power output',
            formula: 'P_tot = P₁ + P₂ = I_tot ε',
            substitution: `${b1.powerW.toFixed(2)} W + ${b2.powerW.toFixed(2)} W`,
            result: formatPowerW(a.totalPowerW),
          },
        ],
        unitCheck: 'V² / Ω = W; notice P₁/P₂ = R₂/R₁ (opposite of series!)',
      };
    }

    const b3 = a.bulbs[2];
    return {
      title: 'Series–Parallel Combo Bulb Pathway',
      chosenEquation: 'P₁ = I₁² R₁  and  P₂,₃ = ΔV_par² / R₂,₃',
      rationale:
        'Find equivalent resistance first to get main current I₁, then use ΔV_par = ε − I₁R₁ for the parallel branches.',
      steps: [
        {
          stepNumber: 1,
          label: params.branch3Closed ? 'Equivalent resistance with B3 closed' : 'Equivalent resistance with B3 open',
          formula: params.branch3Closed ? 'R_eq = R₁ + (R₂∥R₃)' : 'R_eq = R₁ + R₂',
          substitution: params.branch3Closed
            ? `${b1.resistanceOhm.toFixed(1)} + (${b2.resistanceOhm.toFixed(1)}×${b3.resistanceOhm.toFixed(1)})/(${b2.resistanceOhm.toFixed(1)}+${b3.resistanceOhm.toFixed(1)})`
            : `${b1.resistanceOhm.toFixed(1)} + ${b2.resistanceOhm.toFixed(1)}`,
          result: `${a.rEqOhm.toFixed(2)} Ω`,
        },
        {
          stepNumber: 2,
          label: 'Main current & Bulb 1 power',
          formula: 'I₁ = ε / R_eq  →  P₁ = I₁² R₁',
          substitution: `(${b1.currentA.toFixed(2)} A)² × ${b1.resistanceOhm.toFixed(1)} Ω`,
          result: formatPowerW(b1.powerW),
        },
        {
          stepNumber: 3,
          label: 'Parallel branch voltage',
          formula: 'ΔV_par = ε − I₁ R₁',
          substitution: `${params.bulbEmfV.toFixed(1)} V − ${b1.deltaVV.toFixed(2)} V`,
          result: `${b2.deltaVV.toFixed(2)} V`,
        },
        {
          stepNumber: 4,
          label: 'Parallel branch powers',
          formula: 'P₂ = ΔV_par²/R₂,  P₃ = ΔV_par²/R₃',
          substitution: `B2: ${b2.powerW.toFixed(2)} W · B3: ${b3.powerW.toFixed(2)} W`,
          result: `P_tot = ${formatPowerW(a.totalPowerW)}`,
        },
      ],
      unitCheck: 'P₁ + P₂ + P₃ = I₁ ε verified for energy conservation',
    };
  }

  if (params.mode === 'mech_elec_transfer') {
    const m = result.mechElec;
    if (m.direction === 'motor_hoist') {
      return {
        title: 'DC Motor Electrical → Mechanical Power Audit',
        chosenEquation: 'P_in = I ε = P_mech (mgv) + P_thermal (I² R_arm)',
        rationale:
          'Electrical power supplied by the battery converts into mechanical lifting power mgv = I ε_back plus thermal dissipation I²R_arm in the windings.',
        steps: [
          {
            stepNumber: 1,
            label: 'Steady-lift armature current (capped at stall)',
            formula: 'I = min(mg / k_m, ε / R_arm)',
            substitution: `mg = ${m.weightN.toFixed(2)} N, k_m = ${params.motorConstantKm.toFixed(1)} N/A`,
            result: `${m.currentA.toFixed(2)} A${m.isStalled ? ' (STALLED)' : ''}`,
          },
          {
            stepNumber: 2,
            label: 'Electrical power supplied by source',
            formula: 'P_elec = I ε',
            substitution: `(${m.currentA.toFixed(2)} A)(${params.motorEmfV.toFixed(1)} V)`,
            result: formatPowerW(m.powerInputW),
          },
          {
            stepNumber: 3,
            label: 'Mechanical output power (rate of ΔU_g)',
            formula: 'P_mech = m g v = I ε_back',
            substitution: `(${m.weightN.toFixed(2)} N)(${m.speedMs.toFixed(2)} m/s)`,
            result: formatPowerW(m.powerMechanicalW),
          },
          {
            stepNumber: 4,
            label: 'Thermal dissipation in armature resistance',
            formula: 'P_thermal = I² R_arm',
            substitution: `(${m.currentA.toFixed(2)} A)² × ${params.armatureROhm.toFixed(1)} Ω`,
            result: formatPowerW(m.powerThermalW),
          },
        ],
        unitCheck: 'N·m/s = J/s = W = V·A; η = P_mech / P_elec',
      };
    }

    return {
      title: 'Generator Mechanical → Electrical Power Audit',
      chosenEquation: 'P_mech = m g v = P_bulb (I² R_L) + P_thermal (I² R_arm)',
      rationale:
        'Gravitational mechanical power mgv spins the generator, converting mechanical energy into electrical power in the bulb plus coil thermal loss.',
      steps: [
        {
          stepNumber: 1,
          label: 'Steady descent speed & current',
          formula: 'I = mg / k_m,  v = mg(R_L + R_arm)/k_m²',
          substitution: `mg = ${m.weightN.toFixed(2)} N, R_tot = ${(params.generatorLoadROhm + params.armatureROhm).toFixed(1)} Ω`,
          result: `I = ${m.currentA.toFixed(2)} A, v = ${m.speedMs.toFixed(2)} m/s`,
        },
        {
          stepNumber: 2,
          label: 'Mechanical power input from gravity',
          formula: 'P_mech = m g v',
          substitution: `(${m.weightN.toFixed(2)} N)(${m.speedMs.toFixed(2)} m/s)`,
          result: formatPowerW(m.powerInputW),
        },
        {
          stepNumber: 3,
          label: 'Electrical power delivered to bulb',
          formula: 'P_bulb = I ΔV_term = I² R_L',
          substitution: `(${m.currentA.toFixed(2)} A)² × ${params.generatorLoadROhm.toFixed(1)} Ω`,
          result: formatPowerW(m.powerElectricalUsefulW),
        },
        {
          stepNumber: 4,
          label: 'Thermal dissipation inside generator coil',
          formula: 'P_thermal = I² R_arm',
          substitution: `(${m.currentA.toFixed(2)} A)² × ${params.armatureROhm.toFixed(1)} Ω`,
          result: formatPowerW(m.powerThermalW),
        },
      ],
      unitCheck: 'N·m/s = W; P_bulb + P_thermal = P_mech identically',
    };
  }

  // real_battery
  const rb = result.realBattery;
  return {
    title: 'Real Battery Internal & External Power Split',
    chosenEquation: 'P_source = I ε = I² R_L + I² r',
    rationale:
      'Solve loop current I = ε/(R_L + r) first, then evaluate power delivered to the external bulb P_L = I²R_L vs. internal battery dissipation P_r = I²r.',
    steps: [
      {
        stepNumber: 1,
        label: 'Loop current through series r + R_L',
        formula: 'I = ε / (R_L + r)',
        substitution: `${rb.emfV.toFixed(1)} V / (${rb.loadROhm.toFixed(1)} + ${rb.internalROhm.toFixed(1)}) Ω`,
        result: `${rb.currentA.toFixed(2)} A`,
      },
      {
        stepNumber: 2,
        label: 'Terminal potential difference across bulb',
        formula: 'ΔV_term = ε − I r = I R_L',
        substitution: `${rb.emfV.toFixed(1)} V − (${rb.currentA.toFixed(2)} A)(${rb.internalROhm.toFixed(1)} Ω)`,
        result: `${rb.terminalVoltageV.toFixed(2)} V`,
      },
      {
        stepNumber: 3,
        label: 'Power delivered to external load bulb',
        formula: 'P_L = I ΔV_term = I² R_L',
        substitution: `(${rb.currentA.toFixed(2)} A)(${rb.terminalVoltageV.toFixed(2)} V)`,
        result: formatPowerW(rb.powerLoadW),
      },
      {
        stepNumber: 4,
        label: 'Internal thermal loss vs. max power peak',
        formula: 'P_r = I² r,  P_max = ε²/(4r)',
        substitution: `P_r = ${rb.powerInternalW.toFixed(2)} W · P_max = ${rb.maxPossibleLoadPowerW.toFixed(2)} W`,
        result: `η = ${rb.efficiencyPct.toFixed(1)}%`,
      },
    ],
    unitCheck: 'P_L + P_r = I ε; peak P_L occurs at R_L = r (η = 50%)',
  };
}

export interface Skill2BQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<Power114Params>;
}

export const SKILL_2B_QUESTIONS: Skill2BQuestion[] = [
  {
    id: '2b-1',
    prompt: 'A 6.0 Ω lightbulb is connected across a 12 V ideal battery. What is its power output and energy transferred in 10 s?',
    choices: ['12 W and 120 J', '24 W and 240 J', '72 W and 720 J', '2.0 W and 20 J'],
    correctIndex: 1,
    explanation: 'P = ΔV²/R = (12 V)² / 6.0 Ω = 24 W. Over Δt = 10 s, ΔE = P Δt = 24 W × 10 s = 240 J.',
    preset: { mode: 'single_element', singleConstraint: 'constant_v', singleVoltageV: 12, singleResistanceOhm: 6, energyIntervalS: 10 },
  },
  {
    id: '2b-2',
    prompt: 'A 4.0 Ω bulb and a 12 Ω bulb are wired in SERIES across a 16 V ideal battery. How much power does the 12 Ω bulb dissipate?',
    choices: ['4.0 W', '12 W', '16 W', '21.3 W'],
    correctIndex: 1,
    explanation: 'R_eq = 4 + 12 = 16 Ω ⇒ I = 16 V / 16 Ω = 1.0 A. Using P₂ = I²R₂ = (1.0 A)²(12 Ω) = 12 W.',
    preset: { mode: 'bulb_brightness', bulbTopology: 'series', bulbEmfV: 16, bulbR1Ohm: 4, bulbR2Ohm: 12 },
  },
  {
    id: '2b-3',
    prompt: 'Now wire the same 4.0 Ω and 12 Ω bulbs in PARALLEL across a 12 V ideal battery. What is the power of the 4.0 Ω bulb?',
    choices: ['12 W', '24 W', '36 W', '48 W'],
    correctIndex: 2,
    explanation: 'In parallel across an ideal 12 V battery, ΔV₁ = 12 V directly, so P₁ = ΔV₁²/R₁ = 144 / 4.0 = 36 W.',
    preset: { mode: 'bulb_brightness', bulbTopology: 'parallel', bulbEmfV: 12, bulbR1Ohm: 4, bulbR2Ohm: 12 },
  },
  {
    id: '2b-4',
    prompt: 'A DC motor connected to a 16 V source draws 2.94 A through an armature resistance of 1.5 Ω while lifting a mass at constant speed. What mechanical power does it deliver?',
    choices: ['47.0 W', '34.1 W', '13.0 W', '24.0 W'],
    correctIndex: 1,
    explanation: 'P_in = I ε = (2.94 A)(16 V) = 47.04 W. Thermal loss P_th = I²R_arm = (2.94)²(1.5) = 12.97 W. Thus P_mech = P_in − P_th ≈ 34.1 W.',
    preset: { mode: 'mech_elec_transfer', transferDirection: 'motor_hoist', motorEmfV: 16, armatureROhm: 1.5, motorConstantKm: 4.0, loadMassKg: 1.2 },
  },
  {
    id: '2b-5',
    prompt: 'A 12 V real battery with internal resistance r = 4.0 Ω powers a matched load bulb R_L = 4.0 Ω. What is the maximum power delivered to the bulb?',
    choices: ['36 W', '18 W', '9.0 W', '4.5 W'],
    correctIndex: 2,
    explanation: 'At R_L = r = 4.0 Ω, I = 12 / (4 + 4) = 1.5 A, so P_L = I²R_L = (1.5)²(4.0) = 9.0 W = ε²/(4r).',
    preset: { mode: 'real_battery', batteryEmfV: 12, internalROhm: 4, loadROhm: 4 },
  },
];

export interface Skill2CComparisonRow {
  metric: string;
  scenarioA: string;
  scenarioB: string;
  verdict: string;
}

export interface Skill2CChallenge {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<Power114Params>;
}

export function buildSkill2CMatrix(
  params: Power114Params,
  result: Power114Result,
): { headerA: string; headerB: string; rows: Skill2CComparisonRow[] } {
  if (params.mode === 'single_element') {
    const s = result.single;
    return {
      headerA: `Current (R = ${s.resistanceOhm.toFixed(1)} Ω)`,
      headerB: `Doubled R (${(2 * s.resistanceOhm).toFixed(1)} Ω)`,
      rows: [
        {
          metric: 'Control Held Fixed',
          scenarioA: s.constraint === 'constant_v' ? `ΔV = ${s.deltaVV.toFixed(1)} V` : `I = ${s.currentA.toFixed(2)} A`,
          scenarioB: s.constraint === 'constant_v' ? `ΔV = ${s.deltaVV.toFixed(1)} V` : `I = ${s.currentA.toFixed(2)} A`,
          verdict: s.constraint === 'constant_v' ? 'Use P = ΔV²/R' : 'Use P = I²R',
        },
        {
          metric: 'Power P',
          scenarioA: formatPowerW(s.powerW),
          scenarioB: formatPowerW(s.doubleRNewPowerW),
          verdict: s.constraint === 'constant_v' ? '0.50× (Dimmer)' : '2.00× (Brighter)',
        },
        {
          metric: 'If ΔV or I Doubles',
          scenarioA: formatPowerW(s.powerW),
          scenarioB: formatPowerW(s.doubleVOrINewPowerW),
          verdict: '4.00× (Quadratic!)',
        },
      ],
    };
  }

  if (params.mode === 'bulb_brightness') {
    if (params.bulbTopology === 'three_bulb_combo') {
      const closed = result.bulbs.comboClosedCounterpart;
      const open = result.bulbs.comboOpenCounterpart;
      return {
        headerA: 'Switch Closed (B3 On)',
        headerB: 'Switch Open (B3 Off)',
        rows: [
          {
            metric: 'Bulb 1 (Main Series)',
            scenarioA: formatPowerW(closed.bulbs[0].powerW),
            scenarioB: formatPowerW(open.bulbs[0].powerW),
            verdict: 'Dims when S opens (I₁ ↓)',
          },
          {
            metric: 'Bulb 2 (Parallel A)',
            scenarioA: formatPowerW(closed.bulbs[1].powerW),
            scenarioB: formatPowerW(open.bulbs[1].powerW),
            verdict: 'Brightens when S opens (ΔV₂ ↑)',
          },
          {
            metric: 'Total Battery Power',
            scenarioA: formatPowerW(closed.totalPowerW),
            scenarioB: formatPowerW(open.totalPowerW),
            verdict: 'Drops (R_eq rises)',
          },
        ],
      };
    }

    const ser = result.bulbs.seriesCounterpart;
    const par = result.bulbs.parallelCounterpart;
    return {
      headerA: 'Series (Same I)',
      headerB: 'Parallel (Same ΔV)',
      rows: [
        {
          metric: `Bulb 1 (${params.bulbR1Ohm.toFixed(1)} Ω)`,
          scenarioA: formatPowerW(ser.bulbs[0].powerW),
          scenarioB: formatPowerW(par.bulbs[0].powerW),
          verdict: `${(par.bulbs[0].powerW / Math.max(1e-6, ser.bulbs[0].powerW)).toFixed(1)}× in parallel`,
        },
        {
          metric: `Bulb 2 (${params.bulbR2Ohm.toFixed(1)} Ω)`,
          scenarioA: formatPowerW(ser.bulbs[1].powerW),
          scenarioB: formatPowerW(par.bulbs[1].powerW),
          verdict: `${(par.bulbs[1].powerW / Math.max(1e-6, ser.bulbs[1].powerW)).toFixed(1)}× in parallel`,
        },
        {
          metric: 'Brighter Bulb',
          scenarioA:
            params.bulbR1Ohm === params.bulbR2Ohm
              ? 'Tie'
              : params.bulbR1Ohm > params.bulbR2Ohm
                ? 'Bulb 1 (Larger R)'
                : 'Bulb 2 (Larger R)',
          scenarioB:
            params.bulbR1Ohm === params.bulbR2Ohm
              ? 'Tie'
              : params.bulbR1Ohm < params.bulbR2Ohm
                ? 'Bulb 1 (Smaller R)'
                : 'Bulb 2 (Smaller R)',
          verdict: params.bulbR1Ohm === params.bulbR2Ohm ? 'Equal R → Equal P' : 'Winner Flips!',
        },
        {
          metric: 'Total Power P_tot',
          scenarioA: formatPowerW(ser.totalPowerW),
          scenarioB: formatPowerW(par.totalPowerW),
          verdict: 'Parallel drains faster',
        },
      ],
    };
  }

  if (params.mode === 'mech_elec_transfer') {
    const m = result.mechElec;
    const heavier = computeMechElecState({
      ...params,
      loadMassKg: Math.min(6, params.loadMassKg * 1.5),
    });
    return {
      headerA: `Current (m = ${params.loadMassKg.toFixed(1)} kg)`,
      headerB: `Heavier (+50% m)`,
      rows: [
        {
          metric: 'Current I',
          scenarioA: `${m.currentA.toFixed(2)} A`,
          scenarioB: `${heavier.currentA.toFixed(2)} A`,
          verdict: heavier.isStalled ? 'Hits Stall Limit' : 'Current ↑',
        },
        {
          metric: 'Useful Power',
          scenarioA: formatPowerW(m.powerElectricalUsefulW),
          scenarioB: formatPowerW(heavier.powerElectricalUsefulW),
          verdict: heavier.powerElectricalUsefulW >= m.powerElectricalUsefulW ? 'Useful P ↑' : 'Useful P ↓',
        },
        {
          metric: 'Thermal Loss I²R_arm',
          scenarioA: formatPowerW(m.powerThermalW),
          scenarioB: formatPowerW(heavier.powerThermalW),
          verdict: 'Grows quadratically ∝ I²',
        },
        {
          metric: 'Efficiency η',
          scenarioA: `${m.efficiencyPct.toFixed(1)}%`,
          scenarioB: `${heavier.efficiencyPct.toFixed(1)}%`,
          verdict: m.direction === 'motor_hoist' ? 'Drops as back-EMF ↓' : 'Fixed R_L/(R_L+R_arm)',
        },
      ],
    };
  }

  const rb = result.realBattery;
  const matched = computeRealBatteryState({ ...params, loadROhm: params.internalROhm });
  return {
    headerA: `Current (R_L = ${rb.loadROhm.toFixed(1)} Ω)`,
    headerB: `Matched (R_L = r = ${rb.internalROhm.toFixed(1)} Ω)`,
    rows: [
      {
        metric: 'Load Bulb Power P_L',
        scenarioA: formatPowerW(rb.powerLoadW),
        scenarioB: formatPowerW(matched.powerLoadW),
        verdict: `${(rb.fractionOfMaxPower * 100).toFixed(0)}% of peak`,
      },
      {
        metric: 'Internal Heat P_r',
        scenarioA: formatPowerW(rb.powerInternalW),
        scenarioB: formatPowerW(matched.powerInternalW),
        verdict: rb.loadROhm < rb.internalROhm ? 'Battery overheats!' : 'Cooler battery',
      },
      {
        metric: 'Transfer Efficiency η',
        scenarioA: `${rb.efficiencyPct.toFixed(1)}%`,
        scenarioB: '50.0%',
        verdict: rb.loadROhm > rb.internalROhm ? 'Higher η, dimmer bulb' : 'Lower η & dimmer',
      },
    ],
  };
}

export const SKILL_2C_CHALLENGES: Skill2CChallenge[] = [
  {
    id: '2c-1',
    prompt: 'Two bulbs with R₁ = 4 Ω and R₂ = 12 Ω are wired in SERIES. Which bulb is brighter and by what factor?',
    choices: ['Bulb 1 is 3× brighter', 'Bulb 2 is 3× brighter', 'Both have equal brightness', 'Bulb 1 is 9× brighter'],
    correctIndex: 1,
    explanation: 'Series bulbs carry the same current I, so P = I²R ∝ R. Thus P₂/P₁ = R₂/R₁ = 12/4 = 3.',
    preset: { mode: 'bulb_brightness', bulbTopology: 'series', bulbEmfV: 12, bulbR1Ohm: 4, bulbR2Ohm: 12 },
  },
  {
    id: '2c-2',
    prompt: 'The same two bulbs (R₁ = 4 Ω, R₂ = 12 Ω) are rewired in PARALLEL across the same 12 V ideal battery. Now how do they compare?',
    choices: ['Bulb 1 is 3× brighter than Bulb 2', 'Bulb 2 is 3× brighter than Bulb 1', 'Both have the same brightness as in series', 'Bulb 2 is 9× brighter'],
    correctIndex: 0,
    explanation: 'Parallel bulbs share ΔV = 12 V, so P = ΔV²/R ∝ 1/R. Thus P₁/P₂ = R₂/R₁ = 12/4 = 3 — the brightness winner flips!',
    preset: { mode: 'bulb_brightness', bulbTopology: 'parallel', bulbEmfV: 12, bulbR1Ohm: 4, bulbR2Ohm: 12 },
  },
  {
    id: '2c-3',
    prompt: 'In the 3-bulb combo circuit (B1 in series with B2 ∥ B3), you OPEN the switch in Branch 3. What happens to B1 and B2?',
    choices: [
      'B1 gets brighter; B2 gets dimmer',
      'B1 gets dimmer; B2 gets brighter',
      'Both B1 and B2 get dimmer',
      'B1 stays the same; B2 gets brighter',
    ],
    correctIndex: 1,
    explanation: 'Opening B3 increases R_eq, lowering main current I₁ so B1 (P₁ = I₁²R₁) dims. Smaller drop I₁R₁ leaves larger ΔV₂ = ε − I₁R₁ across B2, so B2 brightens!',
    preset: { mode: 'bulb_brightness', bulbTopology: 'three_bulb_combo', bulbEmfV: 12, bulbR1Ohm: 6, bulbR2Ohm: 12, bulbR3Ohm: 12, branch3Closed: false },
  },
  {
    id: '2c-4',
    prompt: 'If a DC hoist motor is overloaded until it STALLS (v = 0), how do its mechanical power and thermal power compare to a light lifting load?',
    choices: [
      'Mechanical power maximizes; thermal power drops to zero',
      'Mechanical power drops to zero; thermal dissipation surges to ε²/R_arm',
      'Both mechanical and thermal power drop to zero',
      'Current drops to zero because the shaft stops spinning',
    ],
    correctIndex: 1,
    explanation: 'At stall (v = 0), back-EMF ε_back = 0, so I spikes to ε/R_arm. P_mech = mgv = 0 while 100% of I ε dissipates thermally as I²R_arm!',
    preset: { mode: 'mech_elec_transfer', transferDirection: 'motor_hoist', motorEmfV: 12, armatureROhm: 2.0, motorConstantKm: 3.0, loadMassKg: 4.0 },
  },
  {
    id: '2c-5',
    prompt: 'For a real battery (ε = 12 V, r = 4 Ω), compare load bulb brightness at R_L = 1 Ω vs. R_L = 4 Ω vs. R_L = 16 Ω.',
    choices: [
      'R_L = 1 Ω is brightest because current is largest',
      'R_L = 16 Ω is brightest because terminal voltage is highest',
      'R_L = 4 Ω is brightest (9.0 W), while 1 Ω and 16 Ω tie at 5.76 W',
      'All three produce equal bulb brightness',
    ],
    correctIndex: 2,
    explanation: 'P_L = ε²R_L/(R_L+r)² peaks at R_L = r = 4 Ω (9.0 W). At both R_L = r/4 (1 Ω) and R_L = 4r (16 Ω), P_L = 144×1/25 = 144×16/400 = 5.76 W!',
    preset: { mode: 'real_battery', batteryEmfV: 12, internalROhm: 4, loadROhm: 4 },
  },
];

export interface Skill3BClaim {
  id: string;
  statement: string;
  isTrue: boolean;
  cedRef: string;
  lawExplanation: string;
  preset: Partial<Power114Params>;
}

export const SKILL_3B_CLAIMS: Skill3BClaim[] = [
  {
    id: '3b-1',
    statement: 'In a series circuit with two unequal bulbs, the smaller-resistance bulb is brighter because P = ΔV²/R has R in the denominator.',
    isTrue: false,
    cedRef: 'EK 11.4.A.1 & 11.4.A.2',
    lawExplanation:
      'FALSE. In series, ΔV is NOT the same across the two bulbs—current I is identical! Using P = I²R shows P ∝ R, so the LARGER-resistance bulb has the greater potential drop and glows brighter.',
    preset: { mode: 'bulb_brightness', bulbTopology: 'series', bulbEmfV: 12, bulbR1Ohm: 4, bulbR2Ohm: 12 },
  },
  {
    id: '3b-2',
    statement: 'When two bulbs are wired in parallel across an ideal battery, the smaller-resistance bulb dissipates more power and glows brighter.',
    isTrue: true,
    cedRef: 'EK 11.4.A.1 & 11.4.A.2',
    lawExplanation:
      'TRUE. Across an ideal battery, both parallel branches share the same ΔV = ε. Applying P = ΔV²/R shows P ∝ 1/R, so the smaller-resistance bulb draws more current and is brighter.',
    preset: { mode: 'bulb_brightness', bulbTopology: 'parallel', bulbEmfV: 12, bulbR1Ohm: 4, bulbR2Ohm: 12 },
  },
  {
    id: '3b-3',
    statement: 'Doubling the electric potential difference across an ohmic lightbulb quadruples its power output and makes it significantly brighter.',
    isTrue: true,
    cedRef: 'EK 11.4.A.1 & 11.4.A.2',
    lawExplanation:
      'TRUE. For constant resistance R, Ohm’s law doubles I when ΔV doubles, so P = I ΔV = ΔV²/R scales by 2² = 4×, increasing filament brightness.',
    preset: { mode: 'single_element', singleConstraint: 'constant_v', singleVoltageV: 12, singleResistanceOhm: 6 },
  },
  {
    id: '3b-4',
    statement: 'When a real DC motor lifts a load at steady speed, all electrical power P = I ε from the battery is converted into mechanical power mgv.',
    isTrue: false,
    cedRef: 'LO 11.4.A & Boundary Statement',
    lawExplanation:
      'FALSE. Energy conservation requires I ε = m g v + I² R_arm. While mechanical power equals mgv = I ε_back, winding resistance inevitably dissipates I² R_arm as thermal energy.',
    preset: { mode: 'mech_elec_transfer', transferDirection: 'motor_hoist', motorEmfV: 16, armatureROhm: 1.5, motorConstantKm: 4.0, loadMassKg: 1.5 },
  },
  {
    id: '3b-5',
    statement: 'In a generator driven by a falling mass at steady terminal speed, gravitational power mgv equals the sum of electrical bulb power and internal thermal dissipation.',
    isTrue: true,
    cedRef: 'LO 11.4.A & Boundary Statement',
    lawExplanation:
      'TRUE. At constant descent speed (ΔK = 0), gravitational energy leaves at rate P_mech = m g v and transfers completely into circuit power I ε_gen = I² R_load + I² R_arm.',
    preset: { mode: 'mech_elec_transfer', transferDirection: 'generator_drop', armatureROhm: 1.5, motorConstantKm: 4.0, loadMassKg: 2.0, generatorLoadROhm: 8 },
  },
  {
    id: '3b-6',
    statement: 'Reducing external load resistance R_L all the way toward zero always maximizes the brightness of a bulb powered by a real battery (internal resistance r > 0).',
    isTrue: false,
    cedRef: 'LO 11.4.A & EK 11.4.A.1',
    lawExplanation:
      'FALSE. As R_L → 0, almost all voltage drops across internal resistance r, so ΔV_term → 0 and P_L = I²R_L → 0! Bulb power peaks at R_L = r (P_max = ε²/(4r)).',
    preset: { mode: 'real_battery', batteryEmfV: 12, internalROhm: 4, loadROhm: 4 },
  },
];
