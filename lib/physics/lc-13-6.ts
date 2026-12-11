// AP Physics C: Electricity & Magnetism — Topic 13.6
// Circuits with Capacitors and Inductors (LC Circuits)
// Pure deterministic physics engine (zero React / Three.js imports)

export type Lc136Mode =
  | 'ideal_lc'
  | 'combo_caps'
  | 'dual_lc_compare'
  | 'exp_design_lab';

export type CapComboTopology = 'parallel' | 'series' | 'mixed';

export type MysteryCoilId = 'coil_alpha' | 'coil_beta' | 'coil_gamma';

export interface Lc136Params {
  mode: Lc136Mode;
  // Primary / Ideal LC parameters
  inductanceMH: number; // mH (10..200)
  capacitanceUF: number; // µF (10..200)
  initialVoltageV: number; // V (2..30)
  initialCurrentA: number; // A (-1..1, default 0 for pure charged capacitor start)
  timeMs: number; // ms
  showShmTwin: boolean;

  // Capacitor combination parameters (LO 13.6.A)
  comboTopology: CapComboTopology;
  c1UF: number; // µF
  c2UF: number; // µF
  c3UF: number; // µF (used in mixed: C1 in series with C2 || C3)

  // Dual LC comparison Circuit B (Skill 2.C)
  inductanceBMH: number; // mH
  capacitanceBUF: number; // µF
  initialVoltageBV: number; // V

  // Experimental design lab (Skill 3.A + 1.B)
  mysteryCoilId: MysteryCoilId;
  expCapUF: number; // µF
}

export interface LcInstantState {
  timeMs: number;
  timeS: number;
  inductanceH: number;
  capacitanceF: number;
  omegaRadS: number; // ω = 1 / sqrt(LC)
  periodMs: number; // T = 2π sqrt(LC) in ms
  frequencyHz: number; // f = 1 / T
  phaseRad: number; // ωt + φ
  cycleFraction: number; // t / T
  q0MC: number; // initial charge at t=0 in mC
  qMaxMC: number; // amplitude Q_max in mC
  iMaxA: number; // amplitude I_max = ω Q_max in A
  vMaxV: number; // amplitude V_max = Q_max / C in V
  chargeMC: number; // q(t) in mC
  currentA: number; // I(t) = -dq/dt in A
  voltageCV: number; // V_C(t) = q(t)/C in V
  voltageLV: number; // V_L(t) = L dI/dt = V_C(t) in V
  dIdtAS: number; // dI/dt = q/(LC) in A/s
  d2qdt2MS: number; // d²q/dt² = -(1/LC) q in C/s²
  energyCMJ: number; // U_C(t) = q²/(2C) in mJ
  energyLMJ: number; // U_L(t) = ½ L I² in mJ
  energyTotalMJ: number; // U_total = U_C + U_L in mJ
  energyFracC: number; // U_C / U_total
  energyFracL: number; // U_L / U_total
  // SHM mechanical analogy (L <-> m, 1/C <-> k, q <-> x, I <-> v)
  shmSpringK: number; // 1/C (N/m equivalent)
  shmMassM: number; // L (kg equivalent)
  shmPositionNorm: number; // q / Q_max in [-1, 1]
  shmVelocityNorm: number; // I / I_max in [-1, 1]
  shmAccelNorm: number; // (d²q/dt²) / (ω² Q_max) = -q/Q_max in [-1, 1]
}

export interface CapBranchReading {
  id: 'C1' | 'C2' | 'C3';
  capacitanceUF: number;
  voltageV: number;
  chargeMC: number;
  energyMJ: number;
  energyShare: number; // fraction of total U_C (or 0 if U_C == 0)
}

export interface ComboCapsSnapshot {
  topology: CapComboTopology;
  cEqUF: number;
  cEqF: number;
  formulaText: string;
  state: LcInstantState;
  branches: CapBranchReading[];
  sumBranchEnergyMJ: number;
}

export interface DualLcComparison {
  circuitA: LcInstantState;
  circuitB: LcInstantState;
  omegaRatioBtoA: number;
  periodRatioBtoA: number;
  iMaxRatioBtoA: number;
  qMaxRatioBtoA: number;
  energyRatioBtoA: number;
}

export interface LcCurveSample {
  timeMs: number;
  cycleFrac: number;
  chargeMC: number;
  currentA: number;
  voltageV: number;
  energyCMJ: number;
  energyLMJ: number;
  energyTotalMJ: number;
}

export interface MysteryCoilSpec {
  id: MysteryCoilId;
  label: string;
  subtitle: string;
  trueInductanceMH: number;
  turnsHint: string;
}

export const MYSTERY_COILS_136: Record<MysteryCoilId, MysteryCoilSpec> = {
  coil_alpha: {
    id: 'coil_alpha',
    label: 'Mystery Coil α',
    subtitle: 'Compact air-core solenoid (target ~20–50 mH)',
    trueInductanceMH: 35.0,
    turnsHint: 'Compact winding · low L',
  },
  coil_beta: {
    id: 'coil_beta',
    label: 'Mystery Coil β',
    subtitle: 'Laboratory multilayer inductor (target ~50–90 mH)',
    trueInductanceMH: 68.0,
    turnsHint: 'Mid-range multilayer coil',
  },
  coil_gamma: {
    id: 'coil_gamma',
    label: 'Mystery Coil γ',
    subtitle: 'High-turn laminated-core coil (target ~100–160 mH)',
    trueInductanceMH: 125.0,
    turnsHint: 'High-turn dense coil',
  },
};

export interface ExperimentTrial {
  id: string;
  capacitanceUF: number;
  capacitanceF: number;
  truePeriodMs: number;
  measuredPeriodMs: number;
  periodSqMs2: number; // T² in ms²
  periodSqS2: number; // T² in s²
  measuredOmegaRadS: number;
  measuredIMaxA: number;
}

export interface LinearFitResult {
  trialCount: number;
  slopeS2PerF: number; // d(T²)/dC = 4π² L
  slopeMs2PerUF: number; // numerically equals 1e6 * (1e-6) * slopeS2PerF = slopeS2PerF! Wait: ms²/µF = 10^-6 s² / 10^-6 F = s²/F!
  interceptMs2: number;
  rSquared: number;
  estimatedInductanceMH: number;
  trueInductanceMH: number;
  percentError: number;
}

export interface Pathway2BStep {
  stepNumber: number;
  title: string;
  equation: string;
  substitution: string;
  result: string;
}

export interface DerivationStep136 {
  id: string;
  title: string;
  ekRef: string;
  steps: { label: string; math: string; note: string }[];
}

export interface Skill3BQuestion136 {
  id: string;
  prompt: string;
  lawTag: string;
  options: { id: string; text: string }[];
  correctId: string;
  explanation: string;
  ekRef: string;
}

export const DEFAULT_LC136_PARAMS: Lc136Params = {
  mode: 'ideal_lc',
  inductanceMH: 40,
  capacitanceUF: 100,
  initialVoltageV: 12,
  initialCurrentA: 0,
  timeMs: 0,
  showShmTwin: true,
  comboTopology: 'parallel',
  c1UF: 60,
  c2UF: 120,
  c3UF: 60,
  inductanceBMH: 40,
  capacitanceBUF: 200,
  initialVoltageBV: 12,
  mysteryCoilId: 'coil_beta',
  expCapUF: 50,
};

/**
 * Computes equivalent capacitance (in µF) for a combination of capacitors (LO 13.6.A).
 */
export function computeEquivalentCapacitanceUF(
  topology: CapComboTopology,
  c1UF: number,
  c2UF: number,
  c3UF: number
): { cEqUF: number; formulaText: string } {
  const c1 = Math.max(1, c1UF);
  const c2 = Math.max(1, c2UF);
  const c3 = Math.max(1, c3UF);

  if (topology === 'parallel') {
    return {
      cEqUF: c1 + c2,
      formulaText: 'C_eq = C₁ + C₂',
    };
  }
  if (topology === 'series') {
    return {
      cEqUF: (c1 * c2) / (c1 + c2),
      formulaText: '1/C_eq = 1/C₁ + 1/C₂',
    };
  }
  // mixed: C1 in series with (C2 || C3)
  const c23 = c2 + c3;
  return {
    cEqUF: (c1 * c23) / (c1 + c23),
    formulaText: 'C_eq = C₁(C₂ + C₃) / (C₁ + C₂ + C₃)',
  };
}

/**
 * Exact analytical solution of an ideal LC circuit (EK 13.6.A.1, 13.6.A.2, 13.6.A.3).
 * Sign convention: I(t) = -dq/dt (positive current discharges the positive plate of C).
 * Loop rule: q/C - L dI/dt = 0  ==>  d²q/dt² = -(1/LC) q.
 */
export function evaluateLcState(
  inductanceMH: number,
  capacitanceUF: number,
  initialVoltageV: number,
  timeMs: number,
  initialCurrentA = 0
): LcInstantState {
  const L = Math.max(1e-6, inductanceMH * 1e-3);
  const C = Math.max(1e-9, capacitanceUF * 1e-6);
  const tS = Math.max(0, timeMs * 1e-3);

  const omega = 1 / Math.sqrt(L * C);
  const periodS = (2 * Math.PI) / omega;
  const periodMs = periodS * 1e3;
  const frequencyHz = 1 / periodS;

  // Initial charge q0 = C * V0
  const q0 = C * initialVoltageV; // Coulombs
  const i0 = initialCurrentA; // Amperes

  // q(t) = q0 cos(ωt) - (i0/ω) sin(ωt)
  // I(t) = -dq/dt = ω q0 sin(ωt) + i0 cos(ωt)
  const qMax = Math.sqrt(q0 * q0 + (i0 / omega) * (i0 / omega));
  const iMax = omega * qMax;
  const vMax = qMax / C;
  const phi0 = Math.atan2(i0 / omega, q0);

  const cosWt = Math.cos(omega * tS);
  const sinWt = Math.sin(omega * tS);

  const q = q0 * cosWt - (i0 / omega) * sinWt;
  const current = omega * q0 * sinWt + i0 * cosWt;
  const vC = q / C;
  const vL = vC; // Loop rule: V_L = L dI/dt = q/C
  const dIdt = vL / L; // = q / (L C)
  const d2qdt2 = -(1 / (L * C)) * q; // Exact SHM ODE

  const energyC = (q * q) / (2 * C); // J
  const energyL = 0.5 * L * current * current; // J
  const energyTotal = (qMax * qMax) / (2 * C); // J = ½ L I_max²

  const energyFracC = energyTotal > 1e-15 ? energyC / energyTotal : 0.5;
  const energyFracL = energyTotal > 1e-15 ? energyL / energyTotal : 0.5;

  return {
    timeMs,
    timeS: tS,
    inductanceH: L,
    capacitanceF: C,
    omegaRadS: omega,
    periodMs,
    frequencyHz,
    phaseRad: omega * tS + phi0,
    cycleFraction: periodMs > 0 ? timeMs / periodMs : 0,
    q0MC: q0 * 1e3,
    qMaxMC: qMax * 1e3,
    iMaxA: iMax,
    vMaxV: vMax,
    chargeMC: q * 1e3,
    currentA: current,
    voltageCV: vC,
    voltageLV: vL,
    dIdtAS: dIdt,
    d2qdt2MS: d2qdt2,
    energyCMJ: energyC * 1e3,
    energyLMJ: energyL * 1e3,
    energyTotalMJ: energyTotal * 1e3,
    energyFracC,
    energyFracL,
    shmSpringK: 1 / C,
    shmMassM: L,
    shmPositionNorm: qMax > 1e-15 ? q / qMax : 0,
    shmVelocityNorm: iMax > 1e-15 ? current / iMax : 0,
    shmAccelNorm: qMax > 1e-15 ? -q / qMax : 0,
  };
}

/**
 * Evaluates a combination of capacitors connected to a single inductor (LO 13.6.A).
 */
export function evaluateComboCaps(params: Lc136Params): ComboCapsSnapshot {
  const { cEqUF, formulaText } = computeEquivalentCapacitanceUF(
    params.comboTopology,
    params.c1UF,
    params.c2UF,
    params.c3UF
  );

  const state = evaluateLcState(
    params.inductanceMH,
    cEqUF,
    params.initialVoltageV,
    params.timeMs,
    0
  );

  const c1F = Math.max(1, params.c1UF) * 1e-6;
  const c2F = Math.max(1, params.c2UF) * 1e-6;
  const c3F = Math.max(1, params.c3UF) * 1e-6;

  const qEqC = state.chargeMC * 1e-3;
  const vBank = state.voltageCV;
  const branches: CapBranchReading[] = [];

  if (params.comboTopology === 'parallel') {
    const q1 = c1F * vBank;
    const q2 = c2F * vBank;
    const u1 = 0.5 * c1F * vBank * vBank * 1e3;
    const u2 = 0.5 * c2F * vBank * vBank * 1e3;
    const uTotC = u1 + u2;
    branches.push(
      {
        id: 'C1',
        capacitanceUF: params.c1UF,
        voltageV: vBank,
        chargeMC: q1 * 1e3,
        energyMJ: u1,
        energyShare: uTotC > 1e-12 ? u1 / uTotC : params.c1UF / (params.c1UF + params.c2UF),
      },
      {
        id: 'C2',
        capacitanceUF: params.c2UF,
        voltageV: vBank,
        chargeMC: q2 * 1e3,
        energyMJ: u2,
        energyShare: uTotC > 1e-12 ? u2 / uTotC : params.c2UF / (params.c1UF + params.c2UF),
      }
    );
  } else if (params.comboTopology === 'series') {
    const v1 = qEqC / c1F;
    const v2 = qEqC / c2F;
    const u1 = ((qEqC * qEqC) / (2 * c1F)) * 1e3;
    const u2 = ((qEqC * qEqC) / (2 * c2F)) * 1e3;
    const uTotC = u1 + u2;
    branches.push(
      {
        id: 'C1',
        capacitanceUF: params.c1UF,
        voltageV: v1,
        chargeMC: qEqC * 1e3,
        energyMJ: u1,
        energyShare: uTotC > 1e-12 ? u1 / uTotC : (1 / c1F) / (1 / c1F + 1 / c2F),
      },
      {
        id: 'C2',
        capacitanceUF: params.c2UF,
        voltageV: v2,
        chargeMC: qEqC * 1e3,
        energyMJ: u2,
        energyShare: uTotC > 1e-12 ? u2 / uTotC : (1 / c2F) / (1 / c1F + 1 / c2F),
      }
    );
  } else {
    // mixed: C1 in series with (C2 || C3)
    const c23F = c2F + c3F;
    const v1 = qEqC / c1F;
    const v23 = qEqC / c23F;
    const q2 = c2F * v23;
    const q3 = c3F * v23;
    const u1 = ((qEqC * qEqC) / (2 * c1F)) * 1e3;
    const u2 = 0.5 * c2F * v23 * v23 * 1e3;
    const u3 = 0.5 * c3F * v23 * v23 * 1e3;
    const uTotC = u1 + u2 + u3;
    const denom = 1 / c1F + 1 / c23F;
    branches.push(
      {
        id: 'C1',
        capacitanceUF: params.c1UF,
        voltageV: v1,
        chargeMC: qEqC * 1e3,
        energyMJ: u1,
        energyShare: uTotC > 1e-12 ? u1 / uTotC : (1 / c1F) / denom,
      },
      {
        id: 'C2',
        capacitanceUF: params.c2UF,
        voltageV: v23,
        chargeMC: q2 * 1e3,
        energyMJ: u2,
        energyShare: uTotC > 1e-12 ? u2 / uTotC : ((c2F / c23F) * (1 / c23F)) / denom,
      },
      {
        id: 'C3',
        capacitanceUF: params.c3UF,
        voltageV: v23,
        chargeMC: q3 * 1e3,
        energyMJ: u3,
        energyShare: uTotC > 1e-12 ? u3 / uTotC : ((c3F / c23F) * (1 / c23F)) / denom,
      }
    );
  }

  const sumBranchEnergyMJ = branches.reduce((acc, b) => acc + b.energyMJ, 0);

  return {
    topology: params.comboTopology,
    cEqUF,
    cEqF: cEqUF * 1e-6,
    formulaText,
    state,
    branches,
    sumBranchEnergyMJ,
  };
}

/**
 * Evaluates dual LC circuits side by side at the same physical timestamp (Skill 2.C).
 */
export function evaluateDualLcCompare(params: Lc136Params): DualLcComparison {
  const circuitA = evaluateLcState(
    params.inductanceMH,
    params.capacitanceUF,
    params.initialVoltageV,
    params.timeMs,
    0
  );
  const circuitB = evaluateLcState(
    params.inductanceBMH,
    params.capacitanceBUF,
    params.initialVoltageBV,
    params.timeMs,
    0
  );

  return {
    circuitA,
    circuitB,
    omegaRatioBtoA: circuitB.omegaRadS / Math.max(1e-12, circuitA.omegaRadS),
    periodRatioBtoA: circuitB.periodMs / Math.max(1e-12, circuitA.periodMs),
    iMaxRatioBtoA: circuitB.iMaxA / Math.max(1e-12, circuitA.iMaxA),
    qMaxRatioBtoA: circuitB.qMaxMC / Math.max(1e-12, circuitA.qMaxMC),
    energyRatioBtoA: circuitB.energyTotalMJ / Math.max(1e-12, circuitA.energyTotalMJ),
  };
}

/**
 * Generates quantitative waveform samples over a specified number of cycles (Skill 1.B).
 */
export function generateLcWaveform(
  inductanceMH: number,
  capacitanceUF: number,
  initialVoltageV: number,
  initialCurrentA = 0,
  cycles = 2,
  sampleCount = 160
): LcCurveSample[] {
  const ref = evaluateLcState(inductanceMH, capacitanceUF, initialVoltageV, 0, initialCurrentA);
  const tMaxMs = ref.periodMs * cycles;
  const out: LcCurveSample[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    const frac = i / sampleCount;
    const tMs = frac * tMaxMs;
    const st = evaluateLcState(inductanceMH, capacitanceUF, initialVoltageV, tMs, initialCurrentA);
    out.push({
      timeMs: tMs,
      cycleFrac: frac * cycles,
      chargeMC: st.chargeMC,
      currentA: st.currentA,
      voltageV: st.voltageCV,
      energyCMJ: st.energyCMJ,
      energyLMJ: st.energyLMJ,
      energyTotalMJ: st.energyTotalMJ,
    });
  }
  return out;
}

/**
 * Deterministic experimental measurement of an LC trial with subtle realistic probe noise (Skill 3.A & 1.B).
 */
export function simulateLcExperimentTrial(
  coilId: MysteryCoilId,
  capacitanceUF: number,
  initialVoltageV: number
): ExperimentTrial {
  const spec = MYSTERY_COILS_136[coilId];
  const L = spec.trueInductanceMH * 1e-3;
  const C = Math.max(5, capacitanceUF) * 1e-6;
  const truePeriodMs = 2 * Math.PI * Math.sqrt(L * C) * 1e3;

  // Deterministic pseudo-noise bounded within ±0.8% based on coil + C
  const seed = (coilId.charCodeAt(coilId.length - 1) * 31 + Math.round(capacitanceUF * 10)) % 997;
  const jitter = Math.sin(seed * 12.9898) * 0.0075; // ±0.75%
  const measuredPeriodMs = truePeriodMs * (1 + jitter);
  const periodSqMs2 = measuredPeriodMs * measuredPeriodMs;
  const periodSqS2 = periodSqMs2 * 1e-6;
  const measuredOmegaRadS = (2 * Math.PI) / (measuredPeriodMs * 1e-3);
  const trueIMax = initialVoltageV * Math.sqrt(C / L);
  const measuredIMaxA = trueIMax * (1 - jitter * 0.6);

  return {
    id: `${coilId}-${capacitanceUF}`,
    capacitanceUF,
    capacitanceF: C,
    truePeriodMs,
    measuredPeriodMs,
    periodSqMs2,
    periodSqS2,
    measuredOmegaRadS,
    measuredIMaxA,
  };
}

/**
 * Ordinary least-squares regression of T² (s²) vs. C (F) to extract L = slope / (4π²) (Skills 1.B, 2.B, 3.A).
 */
export function fitLinearT2vsC(
  trials: ExperimentTrial[],
  coilId: MysteryCoilId
): LinearFitResult | null {
  if (trials.length < 2) return null;
  const n = trials.length;
  let sumX = 0;
  let sumY = 0;
  for (const tr of trials) {
    sumX += tr.capacitanceUF;
    sumY += tr.periodSqMs2;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const tr of trials) {
    const dx = tr.capacitanceUF - meanX;
    const dy = tr.periodSqMs2 - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  if (sxx < 1e-12) return null;
  // Note: ms² / µF = (10^-6 s²) / (10^-6 F) = s² / F = H!
  const slopeMs2PerUF = sxy / sxx;
  const interceptMs2 = meanY - slopeMs2PerUF * meanX;
  const rSquared = syy > 1e-12 ? Math.min(1, (sxy * sxy) / (sxx * syy)) : 1;

  const estimatedInductanceH = slopeMs2PerUF / (4 * Math.PI * Math.PI);
  const estimatedInductanceMH = estimatedInductanceH * 1e3;
  const trueInductanceMH = MYSTERY_COILS_136[coilId].trueInductanceMH;
  const percentError = ((estimatedInductanceMH - trueInductanceMH) / trueInductanceMH) * 100;

  return {
    trialCount: n,
    slopeS2PerF: slopeMs2PerUF,
    slopeMs2PerUF,
    interceptMs2,
    rSquared,
    estimatedInductanceMH,
    trueInductanceMH,
    percentError,
  };
}

/**
 * Generates step-by-step computational pathway with units for Skill 2.B.
 */
export function computePathway2B(
  inductanceMH: number,
  capacitanceUF: number,
  initialVoltageV: number,
  targetChargeFraction: number
): Pathway2BStep[] {
  const alpha = Math.max(0, Math.min(1, targetChargeFraction));
  const st0 = evaluateLcState(inductanceMH, capacitanceUF, initialVoltageV, 0, 0);
  const uCAlpha = alpha * alpha * st0.energyTotalMJ;
  const uLAlpha = (1 - alpha * alpha) * st0.energyTotalMJ;
  const iAlpha = st0.iMaxA * Math.sqrt(Math.max(0, 1 - alpha * alpha));
  const tAlphaMs = (Math.acos(alpha) / st0.omegaRadS) * 1e3;

  return [
    {
      stepNumber: 1,
      title: 'Angular Frequency & Oscillation Period (EK 13.6.A.3)',
      equation: 'ω = 1 / √(L C_eq),   T = 2π / ω',
      substitution: `ω = 1 / √(${inductanceMH.toFixed(1)}×10⁻³ H · ${capacitanceUF.toFixed(1)}×10⁻⁶ F)`,
      result: `ω = ${st0.omegaRadS.toFixed(1)} rad/s,   T = ${st0.periodMs.toFixed(2)} ms  (f = ${st0.frequencyHz.toFixed(1)} Hz)`,
    },
    {
      stepNumber: 2,
      title: 'Initial Charge & Conserved Total Energy (EK 13.6.A.1)',
      equation: 'Q₀ = C_eq V₀,   U_total = ½ C_eq V₀² = Q₀² / (2 C_eq)',
      substitution: `Q₀ = (${capacitanceUF.toFixed(1)} µF)(${initialVoltageV.toFixed(1)} V),   U₀ = ½(${capacitanceUF.toFixed(1)}×10⁻⁶ F)(${initialVoltageV.toFixed(1)} V)²`,
      result: `Q₀ = ${st0.qMaxMC.toFixed(3)} mC,   U_total = ${st0.energyTotalMJ.toFixed(3)} mJ`,
    },
    {
      stepNumber: 3,
      title: 'Maximum Inductor Current via Energy Conservation',
      equation: '½ L I_max² = ½ C_eq V₀²  ⇒  I_max = V₀ √(C_eq / L) = ω Q₀',
      substitution: `I_max = (${initialVoltageV.toFixed(1)} V) · √(${capacitanceUF.toFixed(1)} µF / ${inductanceMH.toFixed(1)} mH)`,
      result: `I_max = ${st0.iMaxA.toFixed(3)} A  (${(st0.iMaxA * 1e3).toFixed(1)} mA)`,
    },
    {
      stepNumber: 4,
      title: `Instantaneous Energy & Current at q = ${(alpha * 100).toFixed(0)}% Q₀`,
      equation: 'U_C = α² U₀,   U_L = (1 − α²) U₀,   I = I_max √(1 − α²)',
      substitution: `α = ${alpha.toFixed(2)} ⇒ U_C = ${(alpha * alpha * 100).toFixed(1)}% U₀,  t = arccos(${alpha.toFixed(2)}) / ω`,
      result: `I = ${iAlpha.toFixed(3)} A,  U_C = ${uCAlpha.toFixed(3)} mJ,  U_L = ${uLAlpha.toFixed(3)} mJ  at t = ${tAlphaMs.toFixed(2)} ms`,
    },
  ];
}

export const DERIVATIONS_136: DerivationStep136[] = [
  {
    id: 'shm_ode',
    title: '1. Differential Equation & Angular Frequency',
    ekRef: 'EK 13.6.A.2 & 13.6.A.3',
    steps: [
      {
        label: 'Kirchhoff Loop Rule',
        math: 'V_C − V_L = 0  ⇒  q/C − L (dI/dt) = 0',
        note: 'With zero resistance, the capacitor potential difference equals the inductor self-emf magnitude at every instant.',
      },
      {
        label: 'Relate Current & Charge',
        math: 'I = −dq/dt  ⇒  dI/dt = −d²q/dt²',
        note: 'Positive current flows out of the initially positive capacitor plate, reducing q.',
      },
      {
        label: 'SHM Differential Equation',
        math: 'd²q/dt² = −(1 / LC) q',
        note: 'Identical in form to a block-spring oscillator d²x/dt² = −(k/m)x with L ↔ m and 1/C ↔ k.',
      },
      {
        label: 'Angular Frequency & Solution',
        math: 'ω = 1 / √(LC),   q(t) = Q₀ cos(ωt),   I(t) = ω Q₀ sin(ωt)',
        note: 'Charge and current oscillate harmonically 90° (π/2 rad) out of phase with period T = 2π√(LC).',
      },
    ],
  },
  {
    id: 'energy_imax',
    title: '2. Maximum Current via Conservation of Energy',
    ekRef: 'EK 13.6.A.1',
    steps: [
      {
        label: 'Total Electromagnetic Energy',
        math: 'U_total = U_C(t) + U_L(t) = q²/(2C) + ½ L I²',
        note: 'No resistor is present, so dU_total/dt = (q/C)(dq/dt) + L I (dI/dt) = 0.',
      },
      {
        label: 'Equate Peak States (t = 0 and t = T/4)',
        math: '½ C V₀² = Q₀²/(2C) = ½ L I_max²',
        note: 'All energy starts in the electric field of C (I = 0) and shifts completely into the magnetic field of L when q = 0.',
      },
      {
        label: 'Solve for I_max',
        math: 'I_max = Q₀ / √(LC) = V₀ √(C/L) = ω Q₀',
        note: 'Notice that energy oscillates as cos²(ωt) and sin²(ωt) at twice the charge frequency (2ω, period T/2).',
      },
    ],
  },
  {
    id: 'cap_combo',
    title: '3. Combinations of Capacitors with One Inductor',
    ekRef: 'LO 13.6.A',
    steps: [
      {
        label: 'Reduce the Capacitor Bank',
        math: 'Parallel: C_eq = C₁ + C₂  |  Series: 1/C_eq = 1/C₁ + 1/C₂',
        note: 'Replace any resistor-free capacitor network with its equivalent capacitance C_eq before forming the LC loop.',
      },
      {
        label: 'Frequency & Peak Current',
        math: 'ω = 1 / √(L C_eq),   I_max = V₀ √(C_eq / L)',
        note: 'Parallel capacitors increase C_eq (slower ω, larger I_max for fixed V₀); series capacitors decrease C_eq (faster ω, smaller I_max).',
      },
      {
        label: 'Verify Branch Energy Sum',
        math: 'Σ U_Ci(t) + U_L(t) = ½ C_eq V₀² = const',
        note: 'In series, the smaller capacitor carries the larger voltage and larger share of electric energy because q is identical.',
      },
    ],
  },
];

export const SKILL_3B_QUESTIONS_136: Skill3BQuestion136[] = [
  {
    id: 'q1_energy_imax',
    prompt:
      'An ideal LC circuit starts with capacitor charge Q₀ and zero current. If the capacitance is doubled to 2C while keeping the SAME initial charge Q₀ and the SAME inductor L, how does the maximum current I_max change?',
    lawTag: 'EK 13.6.A.1 · Conservation of Energy',
    options: [
      { id: 'a', text: 'I_max increases by √2' },
      { id: 'b', text: 'I_max decreases by a factor of 1/√2' },
      { id: 'c', text: 'I_max is halved (1/2)' },
      { id: 'd', text: 'I_max stays unchanged' },
    ],
    correctId: 'b',
    explanation:
      'By conservation of energy, Q₀²/(2C) = ½ L I_max², giving I_max = Q₀/√(LC). Keeping Q₀ and L fixed while doubling C halves the initial stored energy and multiplies I_max by 1/√2.',
    ekRef: 'EK 13.6.A.1',
  },
  {
    id: 'q2_quarter_cycle',
    prompt:
      'At the exact instant t = T/4 after closing the switch on a charged ideal LC circuit, which claim correctly describes the current I and rate of change dI/dt?',
    lawTag: 'EK 13.6.A.2 · SHM Phase Relations',
    options: [
      { id: 'a', text: 'I = 0 and |dI/dt| is maximum' },
      { id: 'b', text: '|I| = I_max and |dI/dt| is maximum' },
      { id: 'c', text: '|I| = I_max and dI/dt = 0' },
      { id: 'd', text: 'U_C = U_L and I = I_max / √2' },
    ],
    correctId: 'c',
    explanation:
      'At t = T/4, the capacitor is momentarily uncharged (q = 0), so all energy is in the inductor (|I| = I_max). Because V_L = L(dI/dt) = q/C = 0, the slope dI/dt is instantaneously zero.',
    ekRef: 'EK 13.6.A.2',
  },
  {
    id: 'q3_energy_equal',
    prompt:
      'During oscillation of an ideal LC circuit, at what fraction of the maximum charge Q₀ is the energy split equally between the capacitor and inductor (U_C = U_L)?',
    lawTag: 'EK 13.6.A.1 · Energy Partition',
    options: [
      { id: 'a', text: 'q = Q₀ / 2 (50% of Q₀)' },
      { id: 'b', text: 'q = Q₀ / √2 (≈ 70.7% of Q₀)' },
      { id: 'c', text: 'q = Q₀ / 4 (25% of Q₀)' },
      { id: 'd', text: 'q = √3 Q₀ / 2 (≈ 86.6% of Q₀)' },
    ],
    correctId: 'b',
    explanation:
      'Since U_C = q²/(2C) and U_total = Q₀²/(2C), setting U_C = ½ U_total gives (q/Q₀)² = ½, so |q| = Q₀/√2 ≈ 0.707 Q₀ (which first occurs at t = T/8, phase π/4).',
    ekRef: 'EK 13.6.A.1',
  },
  {
    id: 'q4_cap_combo',
    prompt:
      'A charged capacitor C is oscillating with inductor L at angular frequency ω₀. A second identical capacitor C is wired in SERIES with the first, and the combination oscillates with the same L. What is the new angular frequency?',
    lawTag: 'LO 13.6.A & EK 13.6.A.3 · Capacitor Networks',
    options: [
      { id: 'a', text: 'ω₀ / 2' },
      { id: 'b', text: 'ω₀ / √2' },
      { id: 'c', text: '√2 ω₀' },
      { id: 'd', text: '2 ω₀' },
    ],
    correctId: 'c',
    explanation:
      'Two identical capacitors C in series have equivalent capacitance C_eq = C/2. From ω = 1/√(L C_eq), halving C_eq increases ω by a factor of √2 (the circuit oscillates faster).',
    ekRef: 'EK 13.6.A.3',
  },
  {
    id: 'q5_exp_linearize',
    prompt:
      'A student measures oscillation period T for several known capacitances C connected to an unknown inductor L_x. Which linear plot directly yields L_x from its slope without extra nonlinear fits?',
    lawTag: 'Skill 3.A & 1.B · Experimental Linearization',
    options: [
      { id: 'a', text: 'Plot T vs. C; slope equals 2π L_x' },
      { id: 'b', text: 'Plot T² vs. C; slope equals 4π² L_x' },
      { id: 'c', text: 'Plot T² vs. 1/C; slope equals 4π² L_x' },
      { id: 'd', text: 'Plot f vs. C; slope equals 1/(2π L_x)' },
    ],
    correctId: 'b',
    explanation:
      'Squaring T = 2π√(L_x C) gives T² = (4π² L_x) C. Plotting T² on the vertical axis against C on the horizontal axis yields a straight line through the origin with slope m = 4π² L_x, so L_x = m / (4π²).',
    ekRef: 'EK 13.6.A.3',
  },
];
