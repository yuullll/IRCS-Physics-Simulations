/**
 * Pure deterministic physics engine for AP Physics C: Electricity & Magnetism
 * Unit 11: Electric Circuits — Topic 11.5: Compound Direct Current Circuits
 *
 * Course Framework Alignment (AP Physics C: E&M CED V.1, Pages 72–74):
 * - LO 11.5.A: Describe the equivalent resistance of multiple resistors connected
 *   in a circuit.
 *   - EK 11.5.A.1.i: Series -> single path, same current I in every element.
 *   - EK 11.5.A.1.ii: Parallel -> multiple paths, same ΔV across each path.
 *   - EK 11.5.A.2.i: R_{eq,s} = ∑ R_i
 *   - EK 11.5.A.2.ii: 1 / R_{eq,p} = ∑ (1 / R_i)
 *   - EK 11.5.A.2.iii: Adding parallel paths decreases R_eq.
 * - LO 11.5.B: Describe a circuit with resistive wires and a battery with internal
 *   resistance.
 *   - EK 11.5.B.1.i–iii: Ideal battery & wires negligible only when small compared
 *     to circuit elements; open-circuit terminal potential difference is emf ℰ.
 *   - EK 11.5.B.2–3: Internal resistance r acts in series; ΔV_terminal = ℰ - I r.
 * - LO 11.5.C: Describe the measurement of current and potential difference in a
 *   circuit.
 *   - EK 11.5.C.1–3: Ammeter in series (ideal R_A = 0); Voltmeter in parallel
 *     (ideal R_V = ∞); nonideal meters alter the circuit being measured.
 * - Boundary Statement: Ideal batteries, wires, and meters unless stated otherwise;
 *   no circuits with batteries of different potential differences in parallel.
 * - Suggested Skills: 1.A, 2.A, 2.C, 3.C
 *
 * Zero React or Three.js dependencies.
 */

export type Compound115Mode =
  | 'series_parallel'
  | 'compound_reduction'
  | 'nonideal_battery_wires'
  | 'meters_lab';

export type Compound115SkillTab = '1A' | '2A' | '2C' | '3C';

export type SeriesParallelKind = 'series' | 'parallel';

export type CompoundTopologyId =
  | 'series_then_parallel'
  | 'parallel_of_series'
  | 'nested_ladder';

export type MeterWiringMode =
  | 'correct'
  | 'ammeter_parallel_fault'
  | 'voltmeter_series_fault';

export interface TerminalDataPoint {
  currentA: number;
  terminalVoltageV: number;
  loadROhm: number;
}

export interface Compound115Params {
  mode: Compound115Mode;
  isPlaying: boolean;

  // Mode 1: Series vs Parallel Equivalent Resistance Explorer (LO 11.5.A)
  spEmfV: number; // 4 – 24 V
  spKind: SeriesParallelKind;
  spCount: 2 | 3;
  spR1Ohm: number; // 2 – 24 Ω
  spR2Ohm: number; // 2 – 24 Ω
  spR3Ohm: number; // 2 – 24 Ω

  // Mode 2: Stepwise Compound Network Reduction (LO 11.5.A)
  compEmfV: number; // 4 – 24 V
  compoundTopology: CompoundTopologyId;
  reductionStep: 0 | 1 | 2;
  cR1Ohm: number; // 2 – 24 Ω
  cR2Ohm: number; // 2 – 24 Ω
  cR3Ohm: number; // 2 – 24 Ω
  cR4Ohm: number; // 2 – 24 Ω

  // Mode 3: Nonideal Battery (r) & Resistive Wires (R_wire) (LO 11.5.B)
  batEmfV: number; // 4 – 24 V
  internalROhm: number; // 0 – 8 Ω
  wireROhm: number; // 0 – 4 Ω
  loadROhm: number; // 0 – 30 Ω
  switchClosed: boolean;
  recordedTerminalPoints: TerminalDataPoint[];

  // Mode 4: Ammeter & Voltmeter Measurement Lab (LO 11.5.C)
  meterEmfV: number; // 6 – 24 V
  meterR1Ohm: number; // 2 – 24 Ω
  meterR2Ohm: number; // 2 – 24 Ω
  metersIdeal: boolean;
  ammeterROhm: number; // 0.1 – 10 Ω (0 when metersIdeal)
  voltmeterROhm: number; // 5 – 1000 Ω (Infinity when metersIdeal)
  meterWiring: MeterWiringMode;

  // Visual overlays
  showCurrentFlow: boolean;
  showLabels: boolean;
  showNodePotentials: boolean;
  showEquivalentGhost: boolean;
}

export const DEFAULT_COMPOUND115_PARAMS: Compound115Params = {
  mode: 'series_parallel',
  isPlaying: true,

  spEmfV: 12,
  spKind: 'parallel',
  spCount: 3,
  spR1Ohm: 6,
  spR2Ohm: 12,
  spR3Ohm: 12,

  compEmfV: 18,
  compoundTopology: 'series_then_parallel',
  reductionStep: 0,
  cR1Ohm: 4,
  cR2Ohm: 6,
  cR3Ohm: 12,
  cR4Ohm: 5,

  batEmfV: 12,
  internalROhm: 2.0,
  wireROhm: 0.4,
  loadROhm: 10.0,
  switchClosed: true,
  recordedTerminalPoints: [],

  meterEmfV: 12,
  meterR1Ohm: 6,
  meterR2Ohm: 12,
  metersIdeal: false,
  ammeterROhm: 1.5,
  voltmeterROhm: 24,
  meterWiring: 'correct',

  showCurrentFlow: true,
  showLabels: true,
  showNodePotentials: true,
  showEquivalentGhost: true,
};

export interface ResistorReadout {
  id: 'R1' | 'R2' | 'R3' | 'R4';
  label: string;
  resistanceOhm: number;
  currentA: number;
  deltaVV: number;
  powerW: number;
}

export interface SeriesParallelResult {
  kind: SeriesParallelKind;
  count: 2 | 3;
  emfV: number;
  rEqOhm: number;
  rEqTwoOnlyOhm: number;
  totalCurrentA: number;
  twoOnlyCurrentA: number;
  totalPowerW: number;
  minIndividualROhm: number;
  maxIndividualROhm: number;
  deltaReqPctOnThird: number;
  resistors: ResistorReadout[];
  ruleSummary: string;
}

export interface CompoundReductionResult {
  topology: CompoundTopologyId;
  step: 0 | 1 | 2;
  emfV: number;
  rEqOhm: number;
  totalCurrentA: number;
  totalPowerW: number;
  stage0Label: string;
  stage1Expression: string;
  stage1Label: string;
  stage1ValueOhm: number;
  stage1bValueOhm: number; // second cluster when parallel_of_series
  stage2Expression: string;
  resistors: ResistorReadout[];
  branchNodeVoltages: {
    vTopSource: number;
    vMidUpper: number;
    vMidLower: number;
    vGround: number;
  };
  kirchhoffCheckDiffA: number;
  loopCheckDiffV: number;
}

export interface NonidealBatteryWireResult {
  switchClosed: boolean;
  isDeadShort: boolean;
  emfV: number;
  internalROhm: number;
  wireROhm: number;
  loadROhm: number;
  totalLoopROhm: number;
  currentA: number;
  idealCurrentA: number; // ε / R_load when R_load > 0 (else Infinity)
  terminalVoltageV: number;
  internalDropV: number;
  wireDropV: number;
  loadVoltageV: number;
  wirePowerLossW: number;
  internalPowerLossW: number;
  loadPowerW: number;
  wireNegligible: boolean;
  wireFractionPct: number;
  shortCircuitCurrentMaxA: number;
}

export interface MetersLabResult {
  wiring: MeterWiringMode;
  metersIdeal: boolean;
  effectiveAmmeterROhm: number;
  effectiveVoltmeterROhm: number; // Number.POSITIVE_INFINITY when ideal
  emfV: number;
  r1Ohm: number;
  r2Ohm: number;
  trueCurrentA: number;
  trueV2V: number;
  measuredCurrentA: number;
  measuredV2V: number;
  resistor1CurrentA: number;
  resistor2CurrentA: number;
  voltmeterBypassCurrentA: number;
  currentErrorPct: number;
  voltageErrorPct: number;
  faultSeverity: 'none' | 'loading_perturbation' | 'short_circuit_hazard' | 'open_circuit_block';
}

export interface Compound115Result {
  seriesParallel: SeriesParallelResult;
  compound: CompoundReductionResult;
  batteryWire: NonidealBatteryWireResult;
  meters: MetersLabResult;
}

export function formatOhm(ohms: number): string {
  if (!Number.isFinite(ohms)) return '∞ Ω';
  if (Math.abs(ohms) >= 1000) return `${(ohms / 1000).toFixed(2)} kΩ`;
  if (Math.abs(ohms) >= 100) return `${ohms.toFixed(1)} Ω`;
  return `${ohms.toFixed(2)} Ω`;
}

export function computeSeriesParallelState(
  params: Compound115Params,
): SeriesParallelResult {
  const emfV = Math.max(0.5, params.spEmfV);
  const r1 = Math.max(0.5, params.spR1Ohm);
  const r2 = Math.max(0.5, params.spR2Ohm);
  const r3 = Math.max(0.5, params.spR3Ohm);
  const activeRs = params.spCount === 3 ? [r1, r2, r3] : [r1, r2];

  if (params.spKind === 'series') {
    const rEqTwoOnlyOhm = r1 + r2;
    const rEqOhm = activeRs.reduce((sum, r) => sum + r, 0);
    const totalCurrentA = emfV / rEqOhm;
    const twoOnlyCurrentA = emfV / rEqTwoOnlyOhm;
    const resistors: ResistorReadout[] = activeRs.map((r, idx) => {
      const id = (['R1', 'R2', 'R3'] as const)[idx];
      const dV = totalCurrentA * r;
      return {
        id,
        label: `R${idx + 1}`,
        resistanceOhm: r,
        currentA: totalCurrentA,
        deltaVV: dV,
        powerW: totalCurrentA * dV,
      };
    });
    const deltaReqPctOnThird = ((r1 + r2 + r3 - rEqTwoOnlyOhm) / rEqTwoOnlyOhm) * 100;

    return {
      kind: 'series',
      count: params.spCount,
      emfV,
      rEqOhm,
      rEqTwoOnlyOhm,
      totalCurrentA,
      twoOnlyCurrentA,
      totalPowerW: emfV * totalCurrentA,
      minIndividualROhm: Math.min(...activeRs),
      maxIndividualROhm: Math.max(...activeRs),
      deltaReqPctOnThird,
      resistors,
      ruleSummary:
        'Single path: I₁ = I₂ (= I₃) = ε / R_eq,s. Adding resistors in series INCREASES R_eq,s = ∑R_i.',
    };
  }

  // Parallel
  const rEqTwoOnlyOhm = (r1 * r2) / (r1 + r2);
  const invSum = activeRs.reduce((acc, r) => acc + 1 / r, 0);
  const rEqOhm = 1 / invSum;
  const totalCurrentA = emfV / rEqOhm;
  const twoOnlyCurrentA = emfV / rEqTwoOnlyOhm;
  const resistors: ResistorReadout[] = activeRs.map((r, idx) => {
    const id = (['R1', 'R2', 'R3'] as const)[idx];
    const iBranch = emfV / r;
    return {
      id,
      label: `R${idx + 1}`,
      resistanceOhm: r,
      currentA: iBranch,
      deltaVV: emfV,
      powerW: iBranch * emfV,
    };
  });
  const rEqThree = 1 / (1 / r1 + 1 / r2 + 1 / r3);
  const deltaReqPctOnThird = ((rEqThree - rEqTwoOnlyOhm) / rEqTwoOnlyOhm) * 100;

  return {
    kind: 'parallel',
    count: params.spCount,
    emfV,
    rEqOhm,
    rEqTwoOnlyOhm,
    totalCurrentA,
    twoOnlyCurrentA,
    totalPowerW: emfV * totalCurrentA,
    minIndividualROhm: Math.min(...activeRs),
    maxIndividualROhm: Math.max(...activeRs),
    deltaReqPctOnThird,
    resistors,
    ruleSummary:
      'Multiple paths: ΔV₁ = ΔV₂ (= ΔV₃) = ε. Adding a parallel branch DECREASES R_eq,p below the smallest resistor!',
  };
}

export function computeCompoundReductionState(
  params: Compound115Params,
): CompoundReductionResult {
  const emfV = Math.max(0.5, params.compEmfV);
  const R1 = Math.max(0.5, params.cR1Ohm);
  const R2 = Math.max(0.5, params.cR2Ohm);
  const R3 = Math.max(0.5, params.cR3Ohm);
  const R4 = Math.max(0.5, params.cR4Ohm);

  if (params.compoundTopology === 'series_then_parallel') {
    // R1 in series with (R2 || R3) in series with R4
    const Rp = (R2 * R3) / (R2 + R3);
    const rEqOhm = R1 + Rp + R4;
    const Itot = emfV / rEqOhm;
    const vB = emfV - Itot * R1;
    const vC = Itot * R4;
    const dVPar = vB - vC; // === Itot * Rp
    const I2 = dVPar / R2;
    const I3 = dVPar / R3;

    const resistors: ResistorReadout[] = [
      { id: 'R1', label: 'R₁ (Top Main)', resistanceOhm: R1, currentA: Itot, deltaVV: Itot * R1, powerW: Itot * Itot * R1 },
      { id: 'R2', label: 'R₂ (Branch A)', resistanceOhm: R2, currentA: I2, deltaVV: dVPar, powerW: I2 * dVPar },
      { id: 'R3', label: 'R₃ (Branch B)', resistanceOhm: R3, currentA: I3, deltaVV: dVPar, powerW: I3 * dVPar },
      { id: 'R4', label: 'R₄ (Return)', resistanceOhm: R4, currentA: Itot, deltaVV: Itot * R4, powerW: Itot * Itot * R4 },
    ];

    return {
      topology: 'series_then_parallel',
      step: params.reductionStep,
      emfV,
      rEqOhm,
      totalCurrentA: Itot,
      totalPowerW: emfV * Itot,
      stage0Label: 'Original 4-Resistor Network: R₁ + (R₂ ∥ R₃) + R₄',
      stage1Expression: 'R_p = (R₂·R₃) / (R₂ + R₃)',
      stage1Label: `Combine Parallel Bank R₂ ∥ R₃ → R_p = ${Rp.toFixed(2)} Ω`,
      stage1ValueOhm: Rp,
      stage1bValueOhm: 0,
      stage2Expression: 'R_eq = R₁ + R_p + R₄',
      resistors,
      branchNodeVoltages: {
        vTopSource: emfV,
        vMidUpper: vB,
        vMidLower: vC,
        vGround: 0,
      },
      kirchhoffCheckDiffA: Math.abs(Itot - (I2 + I3)),
      loopCheckDiffV: Math.abs(emfV - (Itot * R1 + dVPar + Itot * R4)),
    };
  }

  if (params.compoundTopology === 'parallel_of_series') {
    // Branch A (R1 + R2) in parallel with Branch B (R3 + R4)
    const Ra = R1 + R2;
    const Rb = R3 + R4;
    const rEqOhm = (Ra * Rb) / (Ra + Rb);
    const Ia = emfV / Ra;
    const Ib = emfV / Rb;
    const Itot = Ia + Ib;

    const resistors: ResistorReadout[] = [
      { id: 'R1', label: 'R₁ (Branch A Top)', resistanceOhm: R1, currentA: Ia, deltaVV: Ia * R1, powerW: Ia * Ia * R1 },
      { id: 'R2', label: 'R₂ (Branch A Bot)', resistanceOhm: R2, currentA: Ia, deltaVV: Ia * R2, powerW: Ia * Ia * R2 },
      { id: 'R3', label: 'R₃ (Branch B Top)', resistanceOhm: R3, currentA: Ib, deltaVV: Ib * R3, powerW: Ib * Ib * R3 },
      { id: 'R4', label: 'R₄ (Branch B Bot)', resistanceOhm: R4, currentA: Ib, deltaVV: Ib * R4, powerW: Ib * Ib * R4 },
    ];

    return {
      topology: 'parallel_of_series',
      step: params.reductionStep,
      emfV,
      rEqOhm,
      totalCurrentA: Itot,
      totalPowerW: emfV * Itot,
      stage0Label: 'Original Network: (R₁ + R₂) ∥ (R₃ + R₄)',
      stage1Expression: 'R_A = R₁ + R₂,  R_B = R₃ + R₄',
      stage1Label: `Combine Series Branches → R_A = ${Ra.toFixed(1)} Ω, R_B = ${Rb.toFixed(1)} Ω`,
      stage1ValueOhm: Ra,
      stage1bValueOhm: Rb,
      stage2Expression: 'R_eq = (R_A · R_B) / (R_A + R_B)',
      resistors,
      branchNodeVoltages: {
        vTopSource: emfV,
        vMidUpper: Ia * R2,
        vMidLower: Ib * R4,
        vGround: 0,
      },
      kirchhoffCheckDiffA: Math.abs(Itot - (Ia + Ib)),
      loopCheckDiffV: Math.abs(emfV - (Ia * R1 + Ia * R2)),
    };
  }

  // nested_ladder: R1 + (R2 || (R3 + R4))
  const R34 = R3 + R4;
  const Rp = (R2 * R34) / (R2 + R34);
  const rEqOhm = R1 + Rp;
  const Itot = emfV / rEqOhm;
  const vMid = emfV - Itot * R1; // voltage across R2 and across (R3+R4)
  const I2 = vMid / R2;
  const I34 = vMid / R34;

  const resistors: ResistorReadout[] = [
    { id: 'R1', label: 'R₁ (Main Feed)', resistanceOhm: R1, currentA: Itot, deltaVV: Itot * R1, powerW: Itot * Itot * R1 },
    { id: 'R2', label: 'R₂ (Inner Shunt)', resistanceOhm: R2, currentA: I2, deltaVV: vMid, powerW: I2 * vMid },
    { id: 'R3', label: 'R₃ (Outer Top)', resistanceOhm: R3, currentA: I34, deltaVV: I34 * R3, powerW: I34 * I34 * R3 },
    { id: 'R4', label: 'R₄ (Outer Return)', resistanceOhm: R4, currentA: I34, deltaVV: I34 * R4, powerW: I34 * I34 * R4 },
  ];

  return {
    topology: 'nested_ladder',
    step: params.reductionStep,
    emfV,
    rEqOhm,
    totalCurrentA: Itot,
    totalPowerW: emfV * Itot,
    stage0Label: 'Nested Ladder: R₁ + [R₂ ∥ (R₃ + R₄)]',
    stage1Expression: 'R₃₄ = R₃ + R₄ → R_p = (R₂·R₃₄)/(R₂ + R₃₄)',
    stage1Label: `Series R₃₄ = ${R34.toFixed(1)} Ω → Parallel Block R_p = ${Rp.toFixed(2)} Ω`,
    stage1ValueOhm: Rp,
    stage1bValueOhm: R34,
    stage2Expression: 'R_eq = R₁ + R_p',
    resistors,
    branchNodeVoltages: {
      vTopSource: emfV,
      vMidUpper: vMid,
      vMidLower: I34 * R4,
      vGround: 0,
    },
    kirchhoffCheckDiffA: Math.abs(Itot - (I2 + I34)),
    loopCheckDiffV: Math.abs(emfV - (Itot * R1 + I34 * R3 + I34 * R4)),
  };
}

export function computeBatteryWireState(
  params: Compound115Params,
): NonidealBatteryWireResult {
  const emfV = Math.max(0.5, params.batEmfV);
  const internalROhm = Math.max(0, params.internalROhm);
  const wireROhm = Math.max(0, params.wireROhm);
  const loadROhm = Math.max(0, params.loadROhm);
  const rawTotalR = internalROhm + wireROhm + loadROhm;
  const shortCircuitCurrentMaxA =
    internalROhm + wireROhm > 1e-4 ? emfV / (internalROhm + wireROhm) : emfV / 0.05;

  if (!params.switchClosed) {
    // EK 11.5.B.1.iii: Open circuit (I = 0) -> terminal potential difference equals emf ℰ
    return {
      switchClosed: false,
      isDeadShort: false,
      emfV,
      internalROhm,
      wireROhm,
      loadROhm,
      totalLoopROhm: Number.POSITIVE_INFINITY,
      currentA: 0,
      idealCurrentA: loadROhm > 0 ? emfV / loadROhm : Number.POSITIVE_INFINITY,
      terminalVoltageV: emfV,
      internalDropV: 0,
      wireDropV: 0,
      loadVoltageV: 0,
      wirePowerLossW: 0,
      internalPowerLossW: 0,
      loadPowerW: 0,
      wireNegligible: true,
      wireFractionPct: 0,
      shortCircuitCurrentMaxA,
    };
  }

  const isDeadShort = rawTotalR < 0.05;
  const totalLoopROhm = Math.max(0.05, rawTotalR);
  const currentA = emfV / totalLoopROhm;
  const internalDropV = currentA * internalROhm;
  const wireDropV = currentA * wireROhm;
  const loadVoltageV = currentA * loadROhm;
  // EK 11.5.B.3: ΔV_terminal = ℰ - I r
  const terminalVoltageV = Math.max(0, emfV - internalDropV);

  const wireFractionPct = totalLoopROhm > 0 ? (wireROhm / totalLoopROhm) * 100 : 0;
  // EK 11.5.B.1.i–ii: Wire resistance only negligible when other elements dominate
  const wireNegligible = loadROhm > 0.05 && wireFractionPct < 5.0;

  return {
    switchClosed: true,
    isDeadShort,
    emfV,
    internalROhm,
    wireROhm,
    loadROhm,
    totalLoopROhm,
    currentA,
    idealCurrentA: loadROhm > 1e-4 ? emfV / loadROhm : Number.POSITIVE_INFINITY,
    terminalVoltageV,
    internalDropV,
    wireDropV,
    loadVoltageV,
    wirePowerLossW: currentA * currentA * wireROhm,
    internalPowerLossW: currentA * currentA * internalROhm,
    loadPowerW: currentA * currentA * loadROhm,
    wireNegligible,
    wireFractionPct,
    shortCircuitCurrentMaxA,
  };
}

export function computeMetersLabState(params: Compound115Params): MetersLabResult {
  const emfV = Math.max(0.5, params.meterEmfV);
  const r1Ohm = Math.max(0.5, params.meterR1Ohm);
  const r2Ohm = Math.max(0.5, params.meterR2Ohm);

  const effectiveAmmeterROhm = params.metersIdeal ? 0 : Math.max(0, params.ammeterROhm);
  const effectiveVoltmeterROhm = params.metersIdeal
    ? Number.POSITIVE_INFINITY
    : Math.max(1, params.voltmeterROhm);

  // Unperturbed ideal reference for the simple series divider R1 + R2
  const trueCurrentA = emfV / (r1Ohm + r2Ohm);
  const trueV2V = trueCurrentA * r2Ohm;

  if (params.meterWiring === 'correct') {
    const r2Eff = Number.isFinite(effectiveVoltmeterROhm)
      ? (r2Ohm * effectiveVoltmeterROhm) / (r2Ohm + effectiveVoltmeterROhm)
      : r2Ohm;
    const totalR = r1Ohm + effectiveAmmeterROhm + r2Eff;
    const measuredCurrentA = emfV / totalR;
    const measuredV2V = measuredCurrentA * r2Eff;
    const resistor2CurrentA = measuredV2V / r2Ohm;
    const voltmeterBypassCurrentA = Number.isFinite(effectiveVoltmeterROhm)
      ? measuredV2V / effectiveVoltmeterROhm
      : 0;
    const currentErrorPct = ((measuredCurrentA - trueCurrentA) / trueCurrentA) * 100;
    const voltageErrorPct = ((measuredV2V - trueV2V) / trueV2V) * 100;
    const faultSeverity =
      Math.abs(currentErrorPct) < 1e-6 && Math.abs(voltageErrorPct) < 1e-6
        ? 'none'
        : 'loading_perturbation';

    return {
      wiring: 'correct',
      metersIdeal: params.metersIdeal,
      effectiveAmmeterROhm,
      effectiveVoltmeterROhm,
      emfV,
      r1Ohm,
      r2Ohm,
      trueCurrentA,
      trueV2V,
      measuredCurrentA,
      measuredV2V,
      resistor1CurrentA: measuredCurrentA,
      resistor2CurrentA,
      voltmeterBypassCurrentA,
      currentErrorPct,
      voltageErrorPct,
      faultSeverity,
    };
  }

  if (params.meterWiring === 'ammeter_parallel_fault') {
    // Low-R ammeter accidentally placed in PARALLEL across R2 -> shorts R2!
    const rASafe = Math.max(0.05, effectiveAmmeterROhm);
    const parallelAV = Number.isFinite(effectiveVoltmeterROhm)
      ? 1 / (1 / r2Ohm + 1 / rASafe + 1 / effectiveVoltmeterROhm)
      : (r2Ohm * rASafe) / (r2Ohm + rASafe);
    const loopCurrentA = emfV / (r1Ohm + parallelAV);
    const measuredV2V = loopCurrentA * parallelAV;
    const measuredCurrentA = measuredV2V / rASafe;
    const resistor2CurrentA = measuredV2V / r2Ohm;
    const voltmeterBypassCurrentA = Number.isFinite(effectiveVoltmeterROhm)
      ? measuredV2V / effectiveVoltmeterROhm
      : 0;

    return {
      wiring: 'ammeter_parallel_fault',
      metersIdeal: params.metersIdeal,
      effectiveAmmeterROhm,
      effectiveVoltmeterROhm,
      emfV,
      r1Ohm,
      r2Ohm,
      trueCurrentA,
      trueV2V,
      measuredCurrentA,
      measuredV2V,
      resistor1CurrentA: loopCurrentA,
      resistor2CurrentA,
      voltmeterBypassCurrentA,
      currentErrorPct: ((measuredCurrentA - trueCurrentA) / trueCurrentA) * 100,
      voltageErrorPct: ((measuredV2V - trueV2V) / trueV2V) * 100,
      faultSeverity: 'short_circuit_hazard',
    };
  }

  // voltmeter_series_fault: High/Infinite-R voltmeter accidentally placed in SERIES!
  if (!Number.isFinite(effectiveVoltmeterROhm)) {
    return {
      wiring: 'voltmeter_series_fault',
      metersIdeal: params.metersIdeal,
      effectiveAmmeterROhm,
      effectiveVoltmeterROhm,
      emfV,
      r1Ohm,
      r2Ohm,
      trueCurrentA,
      trueV2V,
      measuredCurrentA: 0,
      measuredV2V: emfV,
      resistor1CurrentA: 0,
      resistor2CurrentA: 0,
      voltmeterBypassCurrentA: 0,
      currentErrorPct: -100,
      voltageErrorPct: ((emfV - trueV2V) / trueV2V) * 100,
      faultSeverity: 'open_circuit_block',
    };
  }

  const totalR = r1Ohm + r2Ohm + effectiveAmmeterROhm + effectiveVoltmeterROhm;
  const loopCurrentA = emfV / totalR;
  const vAcrossVoltmeter = loopCurrentA * effectiveVoltmeterROhm;

  return {
    wiring: 'voltmeter_series_fault',
    metersIdeal: params.metersIdeal,
    effectiveAmmeterROhm,
    effectiveVoltmeterROhm,
    emfV,
    r1Ohm,
    r2Ohm,
    trueCurrentA,
    trueV2V,
    measuredCurrentA: loopCurrentA,
    measuredV2V: vAcrossVoltmeter,
    resistor1CurrentA: loopCurrentA,
    resistor2CurrentA: loopCurrentA,
    voltmeterBypassCurrentA: loopCurrentA,
    currentErrorPct: ((loopCurrentA - trueCurrentA) / trueCurrentA) * 100,
    voltageErrorPct: ((vAcrossVoltmeter - trueV2V) / trueV2V) * 100,
    faultSeverity: 'open_circuit_block',
  };
}

export function computeCompound115State(
  params: Compound115Params,
): Compound115Result {
  return {
    seriesParallel: computeSeriesParallelState(params),
    compound: computeCompoundReductionState(params),
    batteryWire: computeBatteryWireState(params),
    meters: computeMetersLabState(params),
  };
}

// ---------------------------------------------------------------------------
// AP Physics C: E&M CED Topic 11.5 Suggested Skills (1.A, 2.A, 2.C, 3.C)
// ---------------------------------------------------------------------------

export interface Skill2AStep {
  stepNumber: number;
  title: string;
  symbolic: string;
  meaning: string;
}

export interface Skill2ADerivation {
  title: string;
  finalExpression: string;
  numericalCheck: string;
  steps: Skill2AStep[];
}

export function buildSkill2ADerivation(
  params: Compound115Params,
  result: Compound115Result,
): Skill2ADerivation {
  if (params.mode === 'series_parallel') {
    const sp = result.seriesParallel;
    if (sp.kind === 'series') {
      return {
        title: 'Symbolic Equivalent Resistance in Series',
        finalExpression: sp.count === 3 ? 'R_eq,s = R₁ + R₂ + R₃,   I = ℰ / (R₁ + R₂ + R₃)' : 'R_eq,s = R₁ + R₂,   I = ℰ / (R₁ + R₂)',
        numericalCheck: `R_eq,s = ${sp.rEqOhm.toFixed(2)} Ω  →  I = ${sp.totalCurrentA.toFixed(2)} A`,
        steps: [
          {
            stepNumber: 1,
            title: 'Identify shared current (EK 11.5.A.1.i)',
            symbolic: 'I₁ = I₂ = ... = I',
            meaning: 'Every charge must pass sequentially through each series resistor.',
          },
          {
            stepNumber: 2,
            title: 'Sum potential drops around loop',
            symbolic: 'ℰ = ∑ ΔV_i = ∑ I R_i = I ∑ R_i',
            meaning: 'Factor out the shared series current I.',
          },
          {
            stepNumber: 3,
            title: 'Equate to single equivalent resistor',
            symbolic: 'R_eq,s = ℰ / I = ∑ R_i',
            meaning: 'Equivalent series resistance equals the direct sum of individual resistances.',
          },
        ],
      };
    }

    return {
      title: 'Symbolic Equivalent Resistance in Parallel',
      finalExpression:
        sp.count === 3
          ? 'R_eq,p = (1/R₁ + 1/R₂ + 1/R₃)⁻¹ < min(R₁, R₂, R₃)'
          : 'R_eq,p = (R₁ R₂) / (R₁ + R₂) < min(R₁, R₂)',
      numericalCheck: `R_eq,p = ${sp.rEqOhm.toFixed(2)} Ω  (< min ${sp.minIndividualROhm.toFixed(1)} Ω)  →  I_tot = ${sp.totalCurrentA.toFixed(2)} A`,
      steps: [
        {
          stepNumber: 1,
          title: 'Identify shared branch potential (EK 11.5.A.1.ii)',
          symbolic: 'ΔV₁ = ΔV₂ = ... = ℰ',
          meaning: 'All parallel branches connect between the same two equipotential rails.',
        },
        {
          stepNumber: 2,
          title: 'Sum branch currents at junction',
          symbolic: 'I_tot = ∑ I_i = ∑ (ℰ / R_i) = ℰ ∑ (1 / R_i)',
          meaning: 'More paths increase total current drawn from the source.',
        },
        {
          stepNumber: 3,
          title: 'Factor out ℰ to define 1/R_eq,p',
          symbolic: '1 / R_eq,p = I_tot / ℰ = ∑ (1 / R_i)',
          meaning: 'Because each term adds positively to 1/R_eq,p, R_eq,p strictly decreases.',
        },
      ],
    };
  }

  if (params.mode === 'compound_reduction') {
    const c = result.compound;
    if (c.topology === 'series_then_parallel') {
      return {
        title: 'Compound Reduction: R₁ + (R₂ ∥ R₃) + R₄',
        finalExpression: 'R_eq = R₁ + (R₂ R₃)/(R₂ + R₃) + R₄',
        numericalCheck: `R_eq = ${c.rEqOhm.toFixed(2)} Ω  →  I₁ = ${c.totalCurrentA.toFixed(2)} A`,
        steps: [
          {
            stepNumber: 1,
            title: 'Reduce inner parallel bank (R₂ ∥ R₃)',
            symbolic: 'R_p = (1/R₂ + 1/R₃)⁻¹ = (R₂ R₃)/(R₂ + R₃)',
            meaning: 'R₂ and R₃ share the exact same top and bottom branch nodes.',
          },
          {
            stepNumber: 2,
            title: 'Combine R₁, R_p, R₄ in series',
            symbolic: 'R_eq = R₁ + R_p + R₄',
            meaning: 'All main-trunk current I₁ passes sequentially through R₁, the parallel bank, and R₄.',
          },
          {
            stepNumber: 3,
            title: 'Unwind backward for branch currents',
            symbolic: 'ΔV_p = I₁ R_p = ℰ R_p / R_eq  ⇒  I₂ = ΔV_p / R₂',
            meaning: 'Current divides inversely with branch resistance across R₂ and R₃.',
          },
        ],
      };
    }

    if (c.topology === 'parallel_of_series') {
      return {
        title: 'Compound Reduction: (R₁ + R₂) ∥ (R₃ + R₄)',
        finalExpression: 'R_eq = ((R₁ + R₂)(R₃ + R₄)) / (R₁ + R₂ + R₃ + R₄)',
        numericalCheck: `R_eq = ${c.rEqOhm.toFixed(2)} Ω  →  I_tot = ${c.totalCurrentA.toFixed(2)} A`,
        steps: [
          {
            stepNumber: 1,
            title: 'Collapse each series branch separately',
            symbolic: 'R_A = R₁ + R₂,   R_B = R₃ + R₄',
            meaning: 'Same branch current flows through R₁ & R₂, and another through R₃ & R₄.',
          },
          {
            stepNumber: 2,
            title: 'Combine branch equivalents in parallel',
            symbolic: '1/R_eq = 1/R_A + 1/R_B  ⇒  R_eq = (R_A R_B)/(R_A + R_B)',
            meaning: 'Both composite branches span the full source emf ℰ.',
          },
          {
            stepNumber: 3,
            title: 'Compute branch currents directly',
            symbolic: 'I_A = ℰ / (R₁ + R₂),   I_B = ℰ / (R₃ + R₄)',
            meaning: 'Each parallel branch operates independently across ideal battery ℰ.',
          },
        ],
      };
    }

    return {
      title: 'Compound Reduction: R₁ + [R₂ ∥ (R₃ + R₄)]',
      finalExpression: 'R_eq = R₁ + [R₂(R₃ + R₄)] / (R₂ + R₃ + R₄)',
      numericalCheck: `R_eq = ${c.rEqOhm.toFixed(2)} Ω  →  I₁ = ${c.totalCurrentA.toFixed(2)} A`,
      steps: [
        {
          stepNumber: 1,
          title: 'Combine outer series pair R₃ and R₄',
          symbolic: 'R₃₄ = R₃ + R₄',
          meaning: 'No junction exists between R₃ and R₄, so they carry equal current.',
        },
        {
          stepNumber: 2,
          title: 'Combine shunt R₂ in parallel with R₃₄',
          symbolic: 'R_p = (R₂ R₃₄) / (R₂ + R₃₄)',
          meaning: 'R₂ and the (R₃+R₄) branch share identical endpoint nodes.',
        },
        {
          stepNumber: 3,
          title: 'Add main series feed R₁',
          symbolic: 'R_eq = R₁ + R_p,   I₁ = ℰ / R_eq',
          meaning: 'Total battery current flows through R₁ before splitting between R₂ and R₃₄.',
        },
      ],
    };
  }

  if (params.mode === 'nonideal_battery_wires') {
    const bw = result.batteryWire;
    return {
      title: 'Nonideal Battery & Wire Potential Expression',
      finalExpression: 'I = ℰ / (R_load + r + R_wire),   ΔV_term = ℰ − I r = ℰ (R_load + R_wire)/(R_load + r + R_wire)',
      numericalCheck: bw.switchClosed
        ? `I = ${bw.currentA.toFixed(2)} A  →  ΔV_term = ${bw.terminalVoltageV.toFixed(2)} V`
        : `Open switch: I = 0 A  →  ΔV_term = ℰ = ${bw.emfV.toFixed(1)} V`,
      steps: [
        {
          stepNumber: 1,
          title: 'Model internal r in series (EK 11.5.B.2)',
          symbolic: 'R_tot = r + R_wire + R_load',
          meaning: 'All loop elements (battery internal r, leads R_wire, and load) are in series.',
        },
        {
          stepNumber: 2,
          title: 'Solve steady loop current',
          symbolic: 'I = ℰ / (r + R_wire + R_load)',
          meaning: 'Even if R_load = 0, r + R_wire prevents infinite current unless ideal.',
        },
        {
          stepNumber: 3,
          title: 'Subtract internal drop for ΔV_terminal',
          symbolic: 'ΔV_terminal = ℰ − I r = ℰ − ℰ r / (r + R_wire + R_load)',
          meaning: 'As I increases, terminal potential difference drops linearly with slope −r.',
        },
      ],
    };
  }

  // meters_lab
  const ml = result.meters;
  return {
    title: 'Symbolic Nonideal Meter Loading Expressions',
    finalExpression:
      ml.wiring === 'correct'
        ? 'I_meas = ℰ / [R₁ + R_A + (R₂ R_V)/(R₂ + R_V)],   ΔV_meas = I_meas · (R₂ ∥ R_V)'
        : ml.wiring === 'ammeter_parallel_fault'
          ? 'FAULT (A ∥ R₂): I_meas ≈ ℰ / R₁ (if R_A → 0),   ΔV₂ ≈ I_loop R_A → 0'
          : 'FAULT (V in series): I_meas = ℰ / (R₁ + R₂ + R_V) → 0,   ΔV_V → ℰ',
    numericalCheck: `I_meas = ${ml.measuredCurrentA.toFixed(3)} A (true ${ml.trueCurrentA.toFixed(3)} A) · ΔV₂ = ${ml.measuredV2V.toFixed(2)} V (true ${ml.trueV2V.toFixed(2)} V)`,
    steps: [
      {
        stepNumber: 1,
        title: 'Replace nonideal voltmeter across R₂',
        symbolic: 'R₂,eff = (R₂ R_V) / (R₂ + R_V)',
        meaning: 'Only as R_V → ∞ does R₂,eff → R₂ (zero bypass current I_V = 0).',
      },
      {
        stepNumber: 2,
        title: 'Include series ammeter R_A in total loop',
        symbolic: 'R_tot = R₁ + R_A + R₂,eff  ⇒  I_meas = ℰ / R_tot',
        meaning: 'Only as R_A → 0 does series ammeter leave loop current unperturbed.',
      },
      {
        stepNumber: 3,
        title: 'Evaluate measured branch potential',
        symbolic: 'ΔV_meas = I_meas R₂,eff < ΔV_true  (when R_V finite & R_A > 0)',
        meaning: 'Real voltmeters draw parallel current while real ammeters add series drop.',
      },
    ],
  };
}

export interface Skill2AQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<Compound115Params>;
}

export const SKILL_2A_QUESTIONS: Skill2AQuestion[] = [
  {
    id: '2a-1',
    prompt: 'Two resistors R₁ and R₂ are in parallel, and a third resistor R₃ is added in parallel across an ideal battery ℰ. What is the new equivalent resistance R_eq?',
    choices: [
      'R₁ + R₂ + R₃',
      '1 / (R₁ + R₂ + R₃)',
      '(1/R₁ + 1/R₂ + 1/R₃)⁻¹',
      '(R₁ R₂)/(R₁ + R₂) + R₃',
    ],
    correctIndex: 2,
    explanation: 'EK 11.5.A.2.ii: 1/R_eq,p = 1/R₁ + 1/R₂ + 1/R₃, so R_eq,p = (1/R₁ + 1/R₂ + 1/R₃)⁻¹, which is strictly smaller than any individual resistor.',
    preset: { mode: 'series_parallel', spKind: 'parallel', spCount: 3, spR1Ohm: 6, spR2Ohm: 12, spR3Ohm: 12 },
  },
  {
    id: '2a-2',
    prompt: 'In the compound network R₁ + (R₂ ∥ R₃) + R₄ connected to ideal battery ℰ, what is the current I₂ through resistor R₂?',
    choices: [
      'ℰ / R₂',
      '[ℰ / (R₁ + R₄ + R₂R₃/(R₂+R₃))] · [R₃ / (R₂ + R₃)]',
      '[ℰ / (R₁ + R₄ + R₂ + R₃)] · [R₂ / (R₂ + R₃)]',
      'ℰ / (R₁ + R₂)',
    ],
    correctIndex: 1,
    explanation: 'Total current is I_tot = ℰ / [R₁ + R₄ + R₂R₃/(R₂+R₃)]. Current divides across parallel R₂ and R₃ as I₂ = I_tot · R₃/(R₂ + R₃).',
    preset: { mode: 'compound_reduction', compoundTopology: 'series_then_parallel', compEmfV: 18, cR1Ohm: 4, cR2Ohm: 6, cR3Ohm: 12, cR4Ohm: 5 },
  },
  {
    id: '2a-3',
    prompt: 'A battery with emf ℰ and internal resistance r drives a load R_L through wires of total resistance R_w. Which expression gives ΔV_terminal across the battery terminals?',
    choices: [
      'ℰ − [ℰ r / (r + R_w + R_L)]',
      'ℰ − ℰ R_L / (r + R_w + R_L)',
      'ℰ r / (r + R_w + R_L)',
      'ℰ (R_w + R_L) / R_L',
    ],
    correctIndex: 0,
    explanation: 'Loop current is I = ℰ / (r + R_w + R_L). Substituting into EK 11.5.B.3 gives ΔV_term = ℰ − I r = ℰ − [ℰ r / (r + R_w + R_L)].',
    preset: { mode: 'nonideal_battery_wires', batEmfV: 12, internalROhm: 2, wireROhm: 0.4, loadROhm: 10, switchClosed: true },
  },
  {
    id: '2a-4',
    prompt: 'In the nested ladder R₁ + [R₂ ∥ (R₃ + R₄)], which symbolic expression equals the equivalent resistance R_eq?',
    choices: [
      'R₁ + R₂ + (R₃ R₄)/(R₃ + R₄)',
      'R₁ + [R₂(R₃ + R₄)] / (R₂ + R₃ + R₄)',
      '(R₁ + R₂)(R₃ + R₄) / (R₁ + R₂ + R₃ + R₄)',
      '[(R₁ + R₃)(R₂ + R₄)] / (R₁ + R₂ + R₃ + R₄)',
    ],
    correctIndex: 1,
    explanation: 'First combine series outer pair R₃₄ = R₃ + R₄, then combine in parallel with R₂: R_p = R₂(R₃+R₄)/(R₂+R₃+R₄), then add R₁ in series.',
    preset: { mode: 'compound_reduction', compoundTopology: 'nested_ladder', reductionStep: 0, compEmfV: 18, cR1Ohm: 4, cR2Ohm: 12, cR3Ohm: 6, cR4Ohm: 6 },
  },
  {
    id: '2a-5',
    prompt: 'A nonideal voltmeter of resistance R_V is connected in parallel across R₂ in series with R₁ across ideal battery ℰ. What potential difference does the voltmeter read?',
    choices: [
      'ℰ R₂ / (R₁ + R₂)',
      'ℰ [R₂R_V / (R₂ + R_V)] / [R₁ + R₂R_V / (R₂ + R_V)]',
      'ℰ (R₂ + R_V) / (R₁ + R₂ + R_V)',
      'ℰ R_V / (R₁ + R_V)',
    ],
    correctIndex: 1,
    explanation: 'Voltmeter and R₂ form parallel equivalent R₂,eff = R₂R_V/(R₂ + R_V). Voltage division with R₁ gives ΔV_meas = ℰ R₂,eff / (R₁ + R₂,eff).',
    preset: { mode: 'meters_lab', meterEmfV: 12, meterR1Ohm: 6, meterR2Ohm: 12, metersIdeal: false, ammeterROhm: 0, voltmeterROhm: 24, meterWiring: 'correct' },
  },
];

export interface Skill2CComparisonRow {
  quantity: string;
  scenarioA: string;
  scenarioB: string;
  takeaway: string;
}

export interface Skill2CChallenge {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<Compound115Params>;
}

export function buildSkill2CMatrix(
  params: Compound115Params,
  result: Compound115Result,
): { headerA: string; headerB: string; rows: Skill2CComparisonRow[] } {
  if (params.mode === 'series_parallel') {
    const sp = result.seriesParallel;
    return {
      headerA: `2 Resistors (R₁, R₂)`,
      headerB: `3 Resistors (+R₃ = ${params.spR3Ohm} Ω)`,
      rows: [
        {
          quantity: 'Equivalent R_eq',
          scenarioA: formatOhm(sp.rEqTwoOnlyOhm),
          scenarioB: formatOhm(
            sp.kind === 'series'
              ? params.spR1Ohm + params.spR2Ohm + params.spR3Ohm
              : 1 / (1 / params.spR1Ohm + 1 / params.spR2Ohm + 1 / params.spR3Ohm),
          ),
          takeaway: sp.kind === 'series' ? 'Increases (+∑R_i)' : 'DECREASES (< min R)',
        },
        {
          quantity: 'Total Current I_tot',
          scenarioA: `${sp.twoOnlyCurrentA.toFixed(2)} A`,
          scenarioB: `${(
            sp.emfV /
            (sp.kind === 'series'
              ? params.spR1Ohm + params.spR2Ohm + params.spR3Ohm
              : 1 / (1 / params.spR1Ohm + 1 / params.spR2Ohm + 1 / params.spR3Ohm))
          ).toFixed(2)} A`,
          takeaway: sp.kind === 'series' ? 'Drops (more opposition)' : 'Rises (extra path)',
        },
        {
          quantity: 'Quantity Held Equal',
          scenarioA: sp.kind === 'series' ? 'Current I' : `Voltage ${sp.emfV.toFixed(1)} V`,
          scenarioB: sp.kind === 'series' ? 'Current I' : `Voltage ${sp.emfV.toFixed(1)} V`,
          takeaway: sp.kind === 'series' ? 'EK 11.5.A.1.i' : 'EK 11.5.A.1.ii',
        },
      ],
    };
  }

  if (params.mode === 'compound_reduction') {
    const c = result.compound;
    const maxR = [...c.resistors].sort((a, b) => b.currentA - a.currentA)[0];
    const minR = [...c.resistors].sort((a, b) => a.currentA - b.currentA)[0];
    return {
      headerA: 'Highest Current Element',
      headerB: 'Lowest Current Element',
      rows: [
        {
          quantity: 'Resistor',
          scenarioA: maxR.label,
          scenarioB: minR.label,
          takeaway: 'Main trunk ≥ branch current',
        },
        {
          quantity: 'Current I',
          scenarioA: `${maxR.currentA.toFixed(2)} A`,
          scenarioB: `${minR.currentA.toFixed(2)} A`,
          takeaway: `Ratio ${(maxR.currentA / Math.max(1e-6, minR.currentA)).toFixed(2)}×`,
        },
        {
          quantity: 'Voltage Drop ΔV',
          scenarioA: `${maxR.deltaVV.toFixed(2)} V`,
          scenarioB: `${minR.deltaVV.toFixed(2)} V`,
          takeaway: `R_eq = ${c.rEqOhm.toFixed(2)} Ω invariant`,
        },
      ],
    };
  }

  if (params.mode === 'nonideal_battery_wires') {
    const bw = result.batteryWire;
    const openState = computeBatteryWireState({ ...params, switchClosed: false });
    return {
      headerA: 'Switch OPEN (I = 0)',
      headerB: `Switch CLOSED (${bw.loadROhm.toFixed(1)} Ω)`,
      rows: [
        {
          quantity: 'Terminal ΔV_term',
          scenarioA: `${openState.terminalVoltageV.toFixed(2)} V (= ℰ)`,
          scenarioB: `${bw.terminalVoltageV.toFixed(2)} V`,
          takeaway: `Drops by Ir = ${bw.internalDropV.toFixed(2)} V`,
        },
        {
          quantity: 'Wire Drop I R_wire',
          scenarioA: '0.00 V',
          scenarioB: `${bw.wireDropV.toFixed(2)} V`,
          takeaway: bw.wireNegligible ? 'Negligible (<5%)' : 'SIGNIFICANT loss!',
        },
        {
          quantity: 'Load Voltage ΔV_load',
          scenarioA: '0.00 V',
          scenarioB: `${bw.loadVoltageV.toFixed(2)} V`,
          takeaway: 'ΔV_term − ΔV_wire',
        },
      ],
    };
  }

  const ml = result.meters;
  return {
    headerA: 'Ideal Meters (R_A=0, R_V=∞)',
    headerB: 'Active Meter Setup',
    rows: [
      {
        quantity: 'Ammeter Reading',
        scenarioA: `${ml.trueCurrentA.toFixed(3)} A`,
        scenarioB: `${ml.measuredCurrentA.toFixed(3)} A`,
        takeaway: `${ml.currentErrorPct >= 0 ? '+' : ''}${ml.currentErrorPct.toFixed(1)}% error`,
      },
      {
        quantity: 'Voltmeter Reading',
        scenarioA: `${ml.trueV2V.toFixed(2)} V`,
        scenarioB: `${ml.measuredV2V.toFixed(2)} V`,
        takeaway: `${ml.voltageErrorPct >= 0 ? '+' : ''}${ml.voltageErrorPct.toFixed(1)}% error`,
      },
      {
        quantity: 'Voltmeter Bypass I_V',
        scenarioA: '0.000 A',
        scenarioB: `${ml.voltmeterBypassCurrentA.toFixed(3)} A`,
        takeaway: ml.voltmeterBypassCurrentA < 1e-4 ? 'No shunt load' : 'Draws current off R₂',
      },
    ],
  };
}

export const SKILL_2C_CHALLENGES: Skill2CChallenge[] = [
  {
    id: '2c-1',
    prompt: 'Two 12 Ω resistors are connected in parallel to a 12 V battery. You then connect a third 12 Ω resistor in parallel. How do R_eq and total battery current I_tot change?',
    choices: [
      'R_eq increases from 6 Ω to 18 Ω; I_tot decreases',
      'R_eq decreases from 6 Ω to 4 Ω; I_tot increases from 2 A to 3 A',
      'R_eq stays at 6 Ω; I_tot stays at 2 A',
      'R_eq drops to 4 Ω; I_tot drops to 1 A',
    ],
    correctIndex: 1,
    explanation: 'EK 11.5.A.2.iii: Adding a parallel path decreases R_eq (from 12/2 = 6 Ω to 12/3 = 4 Ω) and increases total battery current I_tot = 12/4 = 3 A.',
    preset: { mode: 'series_parallel', spKind: 'parallel', spCount: 3, spEmfV: 12, spR1Ohm: 12, spR2Ohm: 12, spR3Ohm: 12 },
  },
  {
    id: '2c-2',
    prompt: 'Compare R₁ = 4 Ω in series with (R₂ = 6 Ω ∥ R₃ = 12 Ω) + R₄ = 5 Ω. Which resistor carries the LARGEST current and how do I₂ and I₃ compare?',
    choices: [
      'R₂ carries the largest current; I₂ = I₃',
      'R₁ and R₄ tie for largest current; I₂ = 2 I₃',
      'R₃ carries the largest current because its resistance is largest',
      'All four resistors carry equal current',
    ],
    correctIndex: 1,
    explanation: 'Main-trunk resistors R₁ and R₄ carry full I_tot, while R₂ and R₃ split it inversely with R: I₂/I₃ = R₃/R₂ = 12/6 = 2.',
    preset: { mode: 'compound_reduction', compoundTopology: 'series_then_parallel', compEmfV: 18, cR1Ohm: 4, cR2Ohm: 6, cR3Ohm: 12, cR4Ohm: 5 },
  },
  {
    id: '2c-3',
    prompt: 'When you CLOSE the switch connecting a real battery (ℰ = 12 V, r = 2 Ω) to a 10 Ω load (ideal wires), how does terminal potential difference ΔV_term change compared to when the switch is OPEN?',
    choices: [
      'Stays constant at 12.0 V because ℰ is a battery property',
      'Increases above 12.0 V due to chemical activation',
      'Drops from 12.0 V to 10.0 V because ΔV_term = ℰ − I r',
      'Drops immediately to 0 V',
    ],
    correctIndex: 2,
    explanation: 'Open switch: I = 0 ⇒ ΔV_term = ℰ = 12 V. Closed switch: I = 12/(2+10) = 1.0 A ⇒ ΔV_term = 12 − (1)(2) = 10.0 V.',
    preset: { mode: 'nonideal_battery_wires', batEmfV: 12, internalROhm: 2, wireROhm: 0, loadROhm: 10, switchClosed: true },
  },
  {
    id: '2c-4',
    prompt: 'In the Meter Lab (R₁ = 6 Ω, R₂ = 12 Ω, ℰ = 12 V), compare measuring ΔV₂ with an ideal voltmeter (R_V = ∞) versus a cheap low-resistance voltmeter (R_V = 12 Ω).',
    choices: [
      'Low R_V increases ΔV₂ reading above 8.0 V',
      'Low R_V pulls down R₂,eff from 12 Ω to 6 Ω, dropping ΔV₂ from 8.0 V to 6.0 V!',
      'Low R_V leaves ΔV₂ unchanged at 8.0 V because it is in parallel',
      'Low R_V blocks all current in R₁',
    ],
    correctIndex: 1,
    explanation: 'With R_V = 12 Ω in parallel with R₂ = 12 Ω, R₂,eff = 6 Ω. The divider now splits 12 V equally across R₁ = 6 Ω and R₂,eff = 6 Ω, causing a −25% measurement error!',
    preset: { mode: 'meters_lab', meterEmfV: 12, meterR1Ohm: 6, meterR2Ohm: 12, metersIdeal: false, ammeterROhm: 0, voltmeterROhm: 12, meterWiring: 'correct' },
  },
  {
    id: '2c-5',
    prompt: 'You connect an ideal ammeter (R_A ≈ 0) in PARALLEL across R₂ instead of in series. Compare the circuit behavior to proper series wiring.',
    choices: [
      'Ammeter reads the same current and ΔV₂ stays normal',
      'Ammeter shorts out R₂: ΔV₂ collapses toward 0 V and ammeter current surges to ℰ/R₁!',
      'All circuit current stops completely',
      'Only the voltmeter reading increases',
    ],
    correctIndex: 1,
    explanation: 'A near-zero resistance ammeter in parallel provides a zero-drop bypass around R₂, collapsing ΔV₂ ≈ 0 and drawing a dangerous surge current ℰ/R₁ through the meter.',
    preset: { mode: 'meters_lab', meterEmfV: 12, meterR1Ohm: 6, meterR2Ohm: 12, metersIdeal: true, meterWiring: 'ammeter_parallel_fault' },
  },
];

export interface Skill3CClaim {
  id: string;
  claim: string;
  verdict: 'Supported' | 'Refuted';
  cedRef: string;
  evidenceExplanation: string;
  preset: Partial<Compound115Params>;
}

export const SKILL_3C_CLAIMS: Skill3CClaim[] = [
  {
    id: '3c-1',
    claim: 'Adding another resistor in parallel to an existing circuit always decreases the total current drawn from an ideal battery.',
    verdict: 'Refuted',
    cedRef: 'EK 11.5.A.2.ii–iii',
    evidenceExplanation:
      'REFUTED. Adding a parallel branch creates another path for charge, decreasing R_eq,p (1/R_eq = ∑ 1/R_i) and INCREASING total battery current I_tot = ℰ / R_eq,p.',
    preset: { mode: 'series_parallel', spKind: 'parallel', spCount: 3, spEmfV: 12, spR1Ohm: 6, spR2Ohm: 12, spR3Ohm: 12 },
  },
  {
    id: '3c-2',
    claim: 'In any parallel resistor network, the equivalent resistance is always strictly less than the smallest individual branch resistance.',
    verdict: 'Supported',
    cedRef: 'EK 11.5.A.2.ii–iii',
    evidenceExplanation:
      'SUPPORTED. Because all R_i > 0, 1/R_eq,p = 1/R_min + ∑_(i≠min)(1/R_i) > 1/R_min, which algebraically forces R_eq,p < R_min.',
    preset: { mode: 'series_parallel', spKind: 'parallel', spCount: 3, spEmfV: 12, spR1Ohm: 4, spR2Ohm: 12, spR3Ohm: 24 },
  },
  {
    id: '3c-3',
    claim: 'The resistance of copper connecting wires may always be neglected regardless of what load is connected to a circuit.',
    verdict: 'Refuted',
    cedRef: 'EK 11.5.B.1.i–ii',
    evidenceExplanation:
      'REFUTED. Wire resistance may only be neglected when other circuit elements have much larger resistance (R_wire ≪ R_load). In a dead short (R_load = 0), wire & internal resistance determine current and energy loss.',
    preset: { mode: 'nonideal_battery_wires', batEmfV: 12, internalROhm: 0.2, wireROhm: 1.8, loadROhm: 0, switchClosed: true },
  },
  {
    id: '3c-4',
    claim: 'The terminal potential difference of a nonideal battery equals its emf ℰ only when no current flows through the battery.',
    verdict: 'Supported',
    cedRef: 'EK 11.5.B.1.iii & 11.5.B.3',
    evidenceExplanation:
      'SUPPORTED. By ΔV_terminal = ℰ − I r (assuming r > 0 and single-battery discharge), ΔV_terminal = ℰ if and only if I = 0 (open switch or ideal voltmeter alone).',
    preset: { mode: 'nonideal_battery_wires', batEmfV: 12, internalROhm: 2.0, wireROhm: 0.4, loadROhm: 10, switchClosed: false },
  },
  {
    id: '3c-5',
    claim: 'Connecting an ideal voltmeter in series with a circuit element gives the most accurate measurement of the element’s current and potential difference.',
    verdict: 'Refuted',
    cedRef: 'EK 11.5.C.2.i–ii & 11.5.C.3',
    evidenceExplanation:
      'REFUTED. Voltmeters must be wired in PARALLEL and have ideal infinite resistance (R_V = ∞). Placing an ideal voltmeter in series breaks the loop (I = 0) and makes the meter read the full battery emf ℰ instead of ΔV₂.',
    preset: { mode: 'meters_lab', meterEmfV: 12, meterR1Ohm: 6, meterR2Ohm: 12, metersIdeal: true, meterWiring: 'voltmeter_series_fault' },
  },
  {
    id: '3c-6',
    claim: 'A nonideal ammeter (R_A > 0) wired correctly in series slightly reduces the true current it is attempting to measure.',
    verdict: 'Supported',
    cedRef: 'EK 11.5.C.1.ii & 11.5.C.3',
    evidenceExplanation:
      'SUPPORTED. Because a nonideal ammeter adds series resistance R_A > 0, total loop resistance becomes R₁ + R₂ + R_A > R₁ + R₂, lowering I_meas below true current ℰ/(R₁+R₂).',
    preset: { mode: 'meters_lab', meterEmfV: 12, meterR1Ohm: 6, meterR2Ohm: 12, metersIdeal: false, ammeterROhm: 3.0, voltmeterROhm: 1000, meterWiring: 'correct' },
  },
];
