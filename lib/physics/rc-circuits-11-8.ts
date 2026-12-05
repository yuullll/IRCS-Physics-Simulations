/**
 * AP Physics C: Electricity & Magnetism — Topic 11.8: Resistor-Capacitor (RC) Circuits
 * Pure physics engine covering LO 11.8.A (Equivalent Capacitance & Series Charge Conservation),
 * LO 11.8.B (RC Differential Equation, Time Constant tau = R_eq C_eq, Transient & Steady-State Behavior),
 * and Suggested Skills 1.B, 2.A, 2.D, 3.A, and 3.C.
 *
 * Units convention (human-scale benchtop lab):
 * - Potential difference / EMF: Volts (V)
 * - Resistance: kilo-ohms (kOhm)
 * - Capacitance: microfarads (uF)
 * - Time & time constant: seconds (s) since 1 kOhm * 1000 uF = 1 s => tau_s = R_kOhm * C_uF / 1000
 * - Current: milliamperes (mA) since V / kOhm = mA
 * - Charge: millicoulombs (mC) since uF * V / 1000 = mC
 * - Energy: millijoules (mJ) since 0.5 * uF * V^2 / 1000 = mJ
 */

export type Rc118Mode =
  | 'rc_charging'
  | 'rc_discharging'
  | 'cap_networks'
  | 'compound_rc';

export type Rc118SkillTab = '1.B' | '2.A' | '2.D' | '3.A' | '3.C';

export type CapNetworkTopology = 'series' | 'parallel' | 'mixed';

export type ScalingTransformId =
  | 'double_r'
  | 'halve_c'
  | 'double_emf'
  | 'series_to_parallel'
  | 'double_r2';

export interface Rc118Params {
  mode: Rc118Mode;
  emfV: number;          // Source EMF in V (2 .. 24)
  r1KOhm: number;        // Primary / trunk resistance in kOhm (1 .. 20)
  r2KOhm: number;        // Parallel branch resistance in Mode 4 in kOhm (1 .. 20)
  c1UF: number;          // Primary capacitor / C1 in uF (100 .. 1200)
  c2UF: number;          // C2 for Mode 3 in uF (100 .. 1200)
  c3UF: number;          // C3 for Mode 3 in uF (100 .. 1200)
  networkTopology: CapNetworkTopology;
  compoundBatteryConnected: boolean; // Mode 4 switch S1: true = charging from EMF, false = discharging through R2
  timeS: number;         // Elapsed transient time t in seconds (0 .. 6*tau)
  isPlaying: boolean;
  showEField: boolean;
  showChargeFlow: boolean;
  scalingId: ScalingTransformId;
}

export const DEFAULT_RC_118_PARAMS: Rc118Params = {
  mode: 'rc_charging',
  emfV: 12.0,
  r1KOhm: 4.0,
  r2KOhm: 6.0,
  c1UF: 500,
  c2UF: 300,
  c3UF: 600,
  networkTopology: 'series',
  compoundBatteryConnected: true,
  timeS: 2.0, // Starts at t = 1.0 tau for R=4k, C=500uF so 63.2% charging state is immediately visible
  isPlaying: true,
  showEField: true,
  showChargeFlow: true,
  scalingId: 'double_r',
};

export interface RcTimeSample {
  tS: number;
  tOverTau: number;
  vcV: number;
  vrV: number;
  qMC: number;
  iMA: number;
  uMJ: number;
  lnRatio: number; // ln(V_C / V_0) for discharging linearization
}

export interface RcSingleLoopState {
  phase: 'charging' | 'discharging';
  emfV: number;
  rKOhm: number;
  cUF: number;
  tauS: number;
  tS: number;
  tOverTau: number;
  qMaxMC: number;
  i0MA: number;
  uMaxMJ: number;
  qMC: number;
  vcV: number;
  vrV: number;
  iMA: number;
  uCapMJ: number;
  pResMW: number;
  eDissipatedMJ: number;
  percentOfMax: number;
  loopResidualV: number; // |emf - (I*R + q/C)| (charging) or |I*R - q/C| (discharging)
  regimeLabel: string;
  samples: RcTimeSample[];
}

export interface CapElementReadout {
  id: 'C1' | 'C2' | 'C3';
  label: string;
  cUF: number;
  qMC: number;
  vcV: number;
  uMJ: number;
  accentHex: string;
}

export interface CapNetworkState {
  topology: CapNetworkTopology;
  emfV: number;
  rKOhm: number;
  cEqUF: number;
  minIndividualCUF: number;
  tauS: number;
  qTotalMC: number;
  uTotalMJ: number;
  seriesLessThanSmallest: boolean;
  seriesEqualChargeVerified: boolean;
  elements: CapElementReadout[];
  tS: number;
  tOverTau: number;
  chargeFraction: number; // 1 - exp(-t/tau)
  iTrunkMA: number;
}

export interface CompoundRcSample {
  tS: number;
  vcV: number;
  i1MA: number;
  i2MA: number;
  icMA: number;
}

export interface CompoundRcState {
  batteryConnected: boolean;
  emfV: number;
  r1KOhm: number;
  r2KOhm: number;
  cUF: number;
  rThKOhm: number;
  tauChargeS: number;
  tauDischargeS: number;
  activeTauS: number;
  vcSteadyV: number;
  i1ZeroPlusMA: number;
  i2ZeroPlusMA: number;
  icZeroPlusMA: number;
  i1SteadyMA: number;
  i2SteadyMA: number;
  icSteadyMA: number;
  tS: number;
  tOverTau: number;
  vcV: number;
  qMC: number;
  uCapMJ: number;
  i1MA: number;
  i2MA: number;
  icMA: number;
  junctionResidualMA: number;
  regimeLabel: string;
  samples: CompoundRcSample[];
}

export interface RecordedRcTrial {
  id: number;
  tS: number;
  vcV: number;
  lnVc: number;
  iMA: number;
}

export interface RcDerivationStep {
  title: string;
  equation: string;
  note: string;
}

export interface RcScalingPredictionRow {
  quantity: string;
  symbol: string;
  factorLabel: string;
  beforeText: string;
  afterText: string;
}

export interface RcScalingAnalysis {
  id: ScalingTransformId;
  title: string;
  prompt: string;
  summaryLaw: string;
  rows: RcScalingPredictionRow[];
  applyPatch: Partial<Rc118Params>;
}

export interface RcProcedureStep {
  stepNumber: number;
  title: string;
  detail: string;
}

export interface RcClaimCard {
  id: string;
  ekRef: string;
  claimText: string;
  verdict: 'Supported' | 'Refuted';
  evidenceReasoning: string;
  presetLabel: string;
  presetPatch: Partial<Rc118Params>;
}

export interface Rc118Result {
  mode: Rc118Mode;
  charging: RcSingleLoopState;
  discharging: RcSingleLoopState;
  network: CapNetworkState;
  compound: CompoundRcState;
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  thirdLabel: string;
  thirdValue: string;
  statusLabel: string;
  insightText: string;
  activeTauS: number;
  derivationTitle: string;
  derivationSubtitle: string;
  derivationSteps: RcDerivationStep[];
  derivationFinalLabel: string;
  derivationFinalValue: string;
  scalingAnalysis: RcScalingAnalysis;
  procedureQuestion: string;
  procedureApparatus: string;
  procedureSteps: RcProcedureStep[];
  procedureErrorNote: string;
  claims: RcClaimCard[];
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeSingleRcLoop(
  phase: 'charging' | 'discharging',
  emfV: number,
  rKOhm: number,
  cUF: number,
  tS: number,
): RcSingleLoopState {
  const safeR = Math.max(0.5, rKOhm);
  const safeC = Math.max(50, cUF);
  const safeE = Math.max(1, emfV);
  const tauS = (safeR * safeC) / 1000;
  const clampedT = Math.max(0, tS);
  const tOverTau = clampedT / tauS;
  const expFactor = Math.exp(-tOverTau);

  const qMaxMC = (safeC * safeE) / 1000;
  const i0MA = safeE / safeR;
  const uMaxMJ = (0.5 * safeC * safeE * safeE) / 1000;

  let qMC: number;
  let vcV: number;
  let vrV: number;
  let iMA: number;
  let uCapMJ: number;
  let eDissipatedMJ: number;
  let loopResidualV: number;
  let percentOfMax: number;

  if (phase === 'charging') {
    const rise = 1 - expFactor;
    qMC = qMaxMC * rise;
    vcV = safeE * rise;
    vrV = safeE * expFactor;
    iMA = i0MA * expFactor;
    uCapMJ = (0.5 * safeC * vcV * vcV) / 1000;
    // Energy dissipated in R during charging: integral(I^2 R dt) = U_max * (1 - exp(-2t/tau))
    eDissipatedMJ = uMaxMJ * (1 - expFactor * expFactor);
    loopResidualV = Math.abs(safeE - (iMA * safeR + (qMC * 1000) / safeC));
    percentOfMax = rise * 100;
  } else {
    qMC = qMaxMC * expFactor;
    vcV = safeE * expFactor;
    vrV = vcV;
    iMA = i0MA * expFactor;
    uCapMJ = uMaxMJ * expFactor * expFactor;
    eDissipatedMJ = uMaxMJ - uCapMJ;
    loopResidualV = Math.abs(iMA * safeR - (qMC * 1000) / safeC);
    percentOfMax = expFactor * 100;
  }

  const pResMW = iMA * iMA * safeR;

  let regimeLabel: string;
  if (tOverTau < 0.06) {
    regimeLabel = phase === 'charging' ? 't = 0⁺ · Acts Like Wire' : 't = 0⁺ · Peak Discharge';
  } else if (Math.abs(tOverTau - 1.0) <= 0.08) {
    regimeLabel = phase === 'charging' ? 't ≈ 1τ · 63.2% Charged' : 't ≈ 1τ · 36.8% Left';
  } else if (tOverTau >= 4.5) {
    regimeLabel = phase === 'charging' ? 'Steady State · Open Switch' : 'Steady State · Discharged';
  } else {
    regimeLabel = phase === 'charging' ? `Charging · ${tOverTau.toFixed(2)}τ` : `Discharging · ${tOverTau.toFixed(2)}τ`;
  }

  const maxPlotT = 5 * tauS;
  const numPts = 41;
  const samples: RcTimeSample[] = [];
  for (let k = 0; k < numPts; k++) {
    const tk = (k / (numPts - 1)) * maxPlotT;
    const x = tk / tauS;
    const ex = Math.exp(-x);
    if (phase === 'charging') {
      const vc = safeE * (1 - ex);
      samples.push({
        tS: tk,
        tOverTau: x,
        vcV: vc,
        vrV: safeE * ex,
        qMC: qMaxMC * (1 - ex),
        iMA: i0MA * ex,
        uMJ: (0.5 * safeC * vc * vc) / 1000,
        lnRatio: -x,
      });
    } else {
      const vc = safeE * ex;
      samples.push({
        tS: tk,
        tOverTau: x,
        vcV: vc,
        vrV: vc,
        qMC: qMaxMC * ex,
        iMA: i0MA * ex,
        uMJ: uMaxMJ * ex * ex,
        lnRatio: -x,
      });
    }
  }

  return {
    phase,
    emfV: safeE,
    rKOhm: safeR,
    cUF: safeC,
    tauS,
    tS: clampedT,
    tOverTau,
    qMaxMC,
    i0MA,
    uMaxMJ,
    qMC,
    vcV,
    vrV,
    iMA,
    uCapMJ,
    pResMW,
    eDissipatedMJ,
    percentOfMax,
    loopResidualV,
    regimeLabel,
    samples,
  };
}

export function computeCapNetwork(
  topology: CapNetworkTopology,
  emfV: number,
  rKOhm: number,
  c1UF: number,
  c2UF: number,
  c3UF: number,
  tS: number,
): CapNetworkState {
  const safeE = Math.max(1, emfV);
  const safeR = Math.max(0.5, rKOhm);
  const c1 = Math.max(50, c1UF);
  const c2 = Math.max(50, c2UF);
  const c3 = Math.max(50, c3UF);

  let cEqUF: number;
  if (topology === 'series') {
    cEqUF = 1 / (1 / c1 + 1 / c2 + 1 / c3);
  } else if (topology === 'parallel') {
    cEqUF = c1 + c2 + c3;
  } else {
    // Mixed: C1 in series with (C2 || C3)
    const c23 = c2 + c3;
    cEqUF = (c1 * c23) / (c1 + c23);
  }

  const tauS = (safeR * cEqUF) / 1000;
  const clampedT = Math.max(0, tS);
  const tOverTau = clampedT / tauS;
  const chargeFraction = 1 - Math.exp(-tOverTau);
  const iTrunkMA = (safeE / safeR) * Math.exp(-tOverTau);

  const qTotalSteadyMC = (cEqUF * safeE) / 1000;
  const qTotalMC = qTotalSteadyMC * chargeFraction;

  let q1MC: number;
  let q2MC: number;
  let q3MC: number;
  let v1V: number;
  let v2V: number;
  let v3V: number;

  if (topology === 'series') {
    // EK 11.8.A.2: Same magnitude of charge on every series capacitor plate!
    q1MC = qTotalMC;
    q2MC = qTotalMC;
    q3MC = qTotalMC;
    v1V = (q1MC * 1000) / c1;
    v2V = (q2MC * 1000) / c2;
    v3V = (q3MC * 1000) / c3;
  } else if (topology === 'parallel') {
    const vCommon = safeE * chargeFraction;
    v1V = vCommon;
    v2V = vCommon;
    v3V = vCommon;
    q1MC = (c1 * v1V) / 1000;
    q2MC = (c2 * v2V) / 1000;
    q3MC = (c3 * v3V) / 1000;
  } else {
    // Mixed: C1 carries full trunk charge; C2 || C3 share voltage V23 = Q_total / (C2 + C3)
    q1MC = qTotalMC;
    v1V = (q1MC * 1000) / c1;
    const v23 = (qTotalMC * 1000) / (c2 + c3);
    v2V = v23;
    v3V = v23;
    q2MC = (c2 * v23) / 1000;
    q3MC = (c3 * v23) / 1000;
  }

  const elements: CapElementReadout[] = [
    {
      id: 'C1',
      label: 'C₁',
      cUF: c1,
      qMC: q1MC,
      vcV: v1V,
      uMJ: (0.5 * c1 * v1V * v1V) / 1000,
      accentHex: '#fb7185',
    },
    {
      id: 'C2',
      label: 'C₂',
      cUF: c2,
      qMC: q2MC,
      vcV: v2V,
      uMJ: (0.5 * c2 * v2V * v2V) / 1000,
      accentHex: '#a78bfa',
    },
    {
      id: 'C3',
      label: 'C₃',
      cUF: c3,
      qMC: q3MC,
      vcV: v3V,
      uMJ: (0.5 * c3 * v3V * v3V) / 1000,
      accentHex: '#34d399',
    },
  ];

  const uTotalMJ = elements.reduce((acc, el) => acc + el.uMJ, 0);
  const minIndividualCUF = Math.min(c1, c2, c3);
  const seriesLessThanSmallest = topology === 'series' ? cEqUF < minIndividualCUF : false;
  const seriesEqualChargeVerified =
    topology === 'series'
      ? Math.abs(q1MC - q2MC) < 1e-9 && Math.abs(q2MC - q3MC) < 1e-9
      : false;

  return {
    topology,
    emfV: safeE,
    rKOhm: safeR,
    cEqUF,
    minIndividualCUF,
    tauS,
    qTotalMC,
    uTotalMJ,
    seriesLessThanSmallest,
    seriesEqualChargeVerified,
    elements,
    tS: clampedT,
    tOverTau,
    chargeFraction,
    iTrunkMA,
  };
}

export function computeCompoundRc(
  batteryConnected: boolean,
  emfV: number,
  r1KOhm: number,
  r2KOhm: number,
  cUF: number,
  tS: number,
): CompoundRcState {
  const safeE = Math.max(1, emfV);
  const r1 = Math.max(0.5, r1KOhm);
  const r2 = Math.max(0.5, r2KOhm);
  const c = Math.max(50, cUF);

  const rThKOhm = (r1 * r2) / (r1 + r2);
  const tauChargeS = (rThKOhm * c) / 1000;
  const tauDischargeS = (r2 * c) / 1000;
  const activeTauS = batteryConnected ? tauChargeS : tauDischargeS;

  const vcSteadyV = (safeE * r2) / (r1 + r2);
  const i1ZeroPlusMA = safeE / r1;
  const i2ZeroPlusMA = 0;
  const icZeroPlusMA = safeE / r1;

  const i1SteadyMA = safeE / (r1 + r2);
  const i2SteadyMA = i1SteadyMA;
  const icSteadyMA = 0;

  const clampedT = Math.max(0, tS);
  const tOverTau = clampedT / activeTauS;
  const ex = Math.exp(-tOverTau);

  let vcV: number;
  let i1MA: number;
  let i2MA: number;
  let icMA: number;

  if (batteryConnected) {
    vcV = vcSteadyV * (1 - ex);
    i1MA = (safeE - vcV) / r1;
    i2MA = vcV / r2;
    icMA = i1MA - i2MA; // Exact: (emf / r1) * exp(-t / tau_Th)
  } else {
    // Switch S1 opens after reaching steady state V_inf: C discharges solely through R2
    vcV = vcSteadyV * ex;
    i1MA = 0;
    i2MA = vcV / r2;
    icMA = -i2MA; // Capacitor supplies R2 (negative charging current = discharging)
  }

  const qMC = (c * vcV) / 1000;
  const uCapMJ = (0.5 * c * vcV * vcV) / 1000;
  const junctionResidualMA = Math.abs(i1MA - (i2MA + icMA));

  let regimeLabel: string;
  if (!batteryConnected) {
    regimeLabel = tOverTau >= 4.5 ? 'S₁ Open · Discharged' : `S₁ Open · τ = R₂C = ${tauDischargeS.toFixed(2)}s`;
  } else if (tOverTau < 0.06) {
    regimeLabel = 't = 0⁺ · C Shorts R₂';
  } else if (tOverTau >= 4.5) {
    regimeLabel = 't → ∞ · C Acts Open';
  } else {
    regimeLabel = `Transient · ${tOverTau.toFixed(2)}τ_Th`;
  }

  const maxPlotT = 5 * activeTauS;
  const numPts = 41;
  const samples: CompoundRcSample[] = [];
  for (let k = 0; k < numPts; k++) {
    const tk = (k / (numPts - 1)) * maxPlotT;
    const ek = Math.exp(-tk / activeTauS);
    if (batteryConnected) {
      const vc = vcSteadyV * (1 - ek);
      const i1 = (safeE - vc) / r1;
      const i2 = vc / r2;
      samples.push({ tS: tk, vcV: vc, i1MA: i1, i2MA: i2, icMA: i1 - i2 });
    } else {
      const vc = vcSteadyV * ek;
      const i2 = vc / r2;
      samples.push({ tS: tk, vcV: vc, i1MA: 0, i2MA: i2, icMA: -i2 });
    }
  }

  return {
    batteryConnected,
    emfV: safeE,
    r1KOhm: r1,
    r2KOhm: r2,
    cUF: c,
    rThKOhm,
    tauChargeS,
    tauDischargeS,
    activeTauS,
    vcSteadyV,
    i1ZeroPlusMA,
    i2ZeroPlusMA,
    icZeroPlusMA,
    i1SteadyMA,
    i2SteadyMA,
    icSteadyMA,
    tS: clampedT,
    tOverTau,
    vcV,
    qMC,
    uCapMJ,
    i1MA,
    i2MA,
    icMA,
    junctionResidualMA,
    regimeLabel,
    samples,
  };
}

export function generateDefaultDischargeTrials(
  emfV: number,
  rKOhm: number,
  cUF: number,
): RecordedRcTrial[] {
  const tauS = (Math.max(0.5, rKOhm) * Math.max(50, cUF)) / 1000;
  const fractions = [0, 0.5, 1.0, 2.0, 3.0];
  return fractions.map((frac, idx) => {
    const tS = Number((frac * tauS).toFixed(2));
    const vcV = emfV * Math.exp(-tS / tauS);
    const iMA = vcV / Math.max(0.5, rKOhm);
    return {
      id: idx + 1,
      tS,
      vcV,
      lnVc: Math.log(Math.max(1e-4, vcV)),
      iMA,
    };
  });
}

export function computeDischargeLinearFit(trials: RecordedRcTrial[]): {
  slopePerS: number;
  estimatedTauS: number;
  rSquared: number;
} | null {
  if (trials.length < 2) return null;
  const n = trials.length;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;
  for (const tr of trials) {
    sumX += tr.tS;
    sumY += tr.lnVc;
    sumXX += tr.tS * tr.tS;
    sumXY += tr.tS * tr.lnVc;
  }
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-9) return null;
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  for (const tr of trials) {
    const pred = slope * tr.tS + intercept;
    ssRes += (tr.lnVc - pred) * (tr.lnVc - pred);
    ssTot += (tr.lnVc - meanY) * (tr.lnVc - meanY);
  }
  const rSquared = ssTot < 1e-9 ? 1 : Math.max(0, 1 - ssRes / ssTot);
  const estimatedTauS = slope < -1e-6 ? -1 / slope : 0;
  return { slopePerS: slope, estimatedTauS, rSquared };
}

function buildScalingAnalysis(
  params: Rc118Params,
  charging: RcSingleLoopState,
  network: CapNetworkState,
  compound: CompoundRcState,
): RcScalingAnalysis {
  if (params.scalingId === 'double_r') {
    const nextR = Math.min(20, params.r1KOhm * 2);
    const k = nextR / params.r1KOhm;
    return {
      id: 'double_r',
      title: 'Double Resistance (R → 2R)',
      prompt: 'Hold ε and C fixed while scaling series resistance R by factor 2.',
      summaryLaw: 'τ = RC ∝ R, I₀ = ε/R ∝ 1/R, while Q_max = Cε and U_max = ½Cε² are independent of R.',
      rows: [
        {
          quantity: 'Time Constant',
          symbol: 'τ = RC',
          factorLabel: `×${k.toFixed(1)}`,
          beforeText: `${charging.tauS.toFixed(2)} s`,
          afterText: `${(charging.tauS * k).toFixed(2)} s`,
        },
        {
          quantity: 'Initial Current',
          symbol: 'I₀ = ε/R',
          factorLabel: `×${(1 / k).toFixed(2)}`,
          beforeText: `${charging.i0MA.toFixed(2)} mA`,
          afterText: `${(charging.i0MA / k).toFixed(2)} mA`,
        },
        {
          quantity: 'Final Charge',
          symbol: 'Q_max = Cε',
          factorLabel: '×1.0',
          beforeText: `${charging.qMaxMC.toFixed(2)} mC`,
          afterText: `${charging.qMaxMC.toFixed(2)} mC`,
        },
        {
          quantity: 'Max Stored Energy',
          symbol: 'U_max = ½Cε²',
          factorLabel: '×1.0',
          beforeText: `${charging.uMaxMJ.toFixed(1)} mJ`,
          afterText: `${charging.uMaxMJ.toFixed(1)} mJ`,
        },
      ],
      applyPatch: { mode: 'rc_charging', r1KOhm: nextR, timeS: charging.tauS * k },
    };
  }

  if (params.scalingId === 'halve_c') {
    const nextC = Math.max(100, Math.round((params.c1UF / 2) / 50) * 50);
    const k = nextC / params.c1UF;
    return {
      id: 'halve_c',
      title: 'Halve Capacitance (C → C/2)',
      prompt: 'Hold ε and R fixed while reducing capacitance C by half.',
      summaryLaw: 'τ = RC, Q_max = Cε, and U_max = ½Cε² all scale linearly with C; I₀ = ε/R is unchanged.',
      rows: [
        {
          quantity: 'Time Constant',
          symbol: 'τ = RC',
          factorLabel: `×${k.toFixed(2)}`,
          beforeText: `${charging.tauS.toFixed(2)} s`,
          afterText: `${(charging.tauS * k).toFixed(2)} s`,
        },
        {
          quantity: 'Initial Current',
          symbol: 'I₀ = ε/R',
          factorLabel: '×1.0',
          beforeText: `${charging.i0MA.toFixed(2)} mA`,
          afterText: `${charging.i0MA.toFixed(2)} mA`,
        },
        {
          quantity: 'Final Charge',
          symbol: 'Q_max = Cε',
          factorLabel: `×${k.toFixed(2)}`,
          beforeText: `${charging.qMaxMC.toFixed(2)} mC`,
          afterText: `${(charging.qMaxMC * k).toFixed(2)} mC`,
        },
        {
          quantity: 'Max Stored Energy',
          symbol: 'U_max = ½Cε²',
          factorLabel: `×${k.toFixed(2)}`,
          beforeText: `${charging.uMaxMJ.toFixed(1)} mJ`,
          afterText: `${(charging.uMaxMJ * k).toFixed(1)} mJ`,
        },
      ],
      applyPatch: { mode: 'rc_charging', c1UF: nextC, timeS: charging.tauS * k },
    };
  }

  if (params.scalingId === 'double_emf') {
    const nextE = Math.min(24, params.emfV * 2);
    const k = nextE / params.emfV;
    return {
      id: 'double_emf',
      title: 'Double Source EMF (ε → 2ε)',
      prompt: 'Hold R and C fixed while scaling source EMF ε by factor 2.',
      summaryLaw: 'τ = RC is independent of ε! Meanwhile I₀ and Q_max double, and stored energy U_max ∝ ε² quadruples.',
      rows: [
        {
          quantity: 'Time Constant',
          symbol: 'τ = RC',
          factorLabel: '×1.0',
          beforeText: `${charging.tauS.toFixed(2)} s`,
          afterText: `${charging.tauS.toFixed(2)} s`,
        },
        {
          quantity: 'Initial Current',
          symbol: 'I₀ = ε/R',
          factorLabel: `×${k.toFixed(1)}`,
          beforeText: `${charging.i0MA.toFixed(2)} mA`,
          afterText: `${(charging.i0MA * k).toFixed(2)} mA`,
        },
        {
          quantity: 'Final Charge',
          symbol: 'Q_max = Cε',
          factorLabel: `×${k.toFixed(1)}`,
          beforeText: `${charging.qMaxMC.toFixed(2)} mC`,
          afterText: `${(charging.qMaxMC * k).toFixed(2)} mC`,
        },
        {
          quantity: 'Max Stored Energy',
          symbol: 'U_max = ½Cε²',
          factorLabel: `×${(k * k).toFixed(1)}`,
          beforeText: `${charging.uMaxMJ.toFixed(1)} mJ`,
          afterText: `${(charging.uMaxMJ * k * k).toFixed(1)} mJ`,
        },
      ],
      applyPatch: { mode: 'rc_charging', emfV: nextE },
    };
  }

  if (params.scalingId === 'series_to_parallel') {
    const cSeries = 1 / (1 / params.c1UF + 1 / params.c2UF + 1 / params.c3UF);
    const cParallel = params.c1UF + params.c2UF + params.c3UF;
    const ratio = cParallel / cSeries;
    const tauS = (params.r1KOhm * cSeries) / 1000;
    const tauP = (params.r1KOhm * cParallel) / 1000;
    return {
      id: 'series_to_parallel',
      title: 'Rewire Capacitors: Series → Parallel',
      prompt: 'Reconfigure the same three capacitors C₁, C₂, C₃ from series to parallel across ε.',
      summaryLaw: 'C_eq jumps from less than min(C_i) to the full sum ΣC_i, scaling τ, Q_tot, and U_tot by the exact ratio C_eq,p / C_eq,s.',
      rows: [
        {
          quantity: 'Equivalent C',
          symbol: 'C_eq',
          factorLabel: `×${ratio.toFixed(1)}`,
          beforeText: `${cSeries.toFixed(0)} μF`,
          afterText: `${cParallel.toFixed(0)} μF`,
        },
        {
          quantity: 'Time Constant',
          symbol: 'τ = R·C_eq',
          factorLabel: `×${ratio.toFixed(1)}`,
          beforeText: `${tauS.toFixed(2)} s`,
          afterText: `${tauP.toFixed(2)} s`,
        },
        {
          quantity: 'Steady Total Charge',
          symbol: 'Q_tot',
          factorLabel: `×${ratio.toFixed(1)}`,
          beforeText: `${((cSeries * network.emfV) / 1000).toFixed(2)} mC`,
          afterText: `${((cParallel * network.emfV) / 1000).toFixed(2)} mC`,
        },
      ],
      applyPatch: { mode: 'cap_networks', networkTopology: 'parallel', timeS: tauP * 5 },
    };
  }

  // double_r2 in compound RC
  const nextR2 = Math.min(20, params.r2KOhm * 2);
  const nextRTh = (params.r1KOhm * nextR2) / (params.r1KOhm + nextR2);
  const nextTau = (nextRTh * params.c1UF) / 1000;
  const nextVInf = (params.emfV * nextR2) / (params.r1KOhm + nextR2);
  return {
    id: 'double_r2',
    title: 'Double Parallel Resistor R₂ (Mode 4)',
    prompt: 'In the multi-branch RC circuit, double R₂ in parallel with C while holding ε, R₁, and C fixed.',
    summaryLaw: 'At t = 0⁺, C still shorts R₂ so I₁(0⁺) = ε/R₁ is unchanged; at t → ∞, larger R₂ raises ΔV_C(∞) = ε·R₂/(R₁+R₂) and increases τ_Th.',
    rows: [
      {
        quantity: 't = 0⁺ Trunk Current',
        symbol: 'I₁(0⁺) = ε/R₁',
        factorLabel: '×1.0',
        beforeText: `${compound.i1ZeroPlusMA.toFixed(2)} mA`,
        afterText: `${compound.i1ZeroPlusMA.toFixed(2)} mA`,
      },
      {
        quantity: 'Steady Capacitor V',
        symbol: 'ΔV_C(∞)',
        factorLabel: `×${(nextVInf / compound.vcSteadyV).toFixed(2)}`,
        beforeText: `${compound.vcSteadyV.toFixed(2)} V`,
        afterText: `${nextVInf.toFixed(2)} V`,
      },
      {
        quantity: 'Thévenin Time Const.',
        symbol: 'τ_Th = (R₁∥R₂)C',
        factorLabel: `×${(nextTau / compound.tauChargeS).toFixed(2)}`,
        beforeText: `${compound.tauChargeS.toFixed(2)} s`,
        afterText: `${nextTau.toFixed(2)} s`,
      },
    ],
    applyPatch: { mode: 'compound_rc', r2KOhm: nextR2, compoundBatteryConnected: true, timeS: nextTau * 5 },
  };
}

export function computeRc118(params: Rc118Params): Rc118Result {
  const charging = computeSingleRcLoop('charging', params.emfV, params.r1KOhm, params.c1UF, params.timeS);
  const discharging = computeSingleRcLoop('discharging', params.emfV, params.r1KOhm, params.c1UF, params.timeS);
  const network = computeCapNetwork(
    params.networkTopology,
    params.emfV,
    params.r1KOhm,
    params.c1UF,
    params.c2UF,
    params.c3UF,
    params.timeS,
  );
  const compound = computeCompoundRc(
    params.compoundBatteryConnected,
    params.emfV,
    params.r1KOhm,
    params.r2KOhm,
    params.c1UF,
    params.timeS,
  );

  let primaryLabel = '';
  let primaryValue = '';
  let secondaryLabel = '';
  let secondaryValue = '';
  let thirdLabel = '';
  let thirdValue = '';
  let statusLabel = '';
  let insightText = '';
  let activeTauS = charging.tauS;
  let derivationTitle = '';
  let derivationSubtitle = '';
  let derivationSteps: RcDerivationStep[] = [];
  let derivationFinalLabel = '';
  let derivationFinalValue = '';

  if (params.mode === 'rc_charging') {
    activeTauS = charging.tauS;
    primaryLabel = 'Time Constant τ';
    primaryValue = `${charging.tauS.toFixed(2)} s`;
    secondaryLabel = 'Capacitor ΔV_C';
    secondaryValue = `${charging.vcV.toFixed(2)} V`;
    thirdLabel = 'Branch Current I(t)';
    thirdValue = `${charging.iMA.toFixed(2)} mA`;
    statusLabel = charging.regimeLabel;
    insightText = `EK 11.8.B.1–2: At t = ${charging.tS.toFixed(2)} s (${charging.tOverTau.toFixed(2)}τ), charge reaches ${charging.percentOfMax.toFixed(1)}% of Q_max (${charging.qMC.toFixed(2)} / ${charging.qMaxMC.toFixed(2)} mC) while current decays to ${charging.iMA.toFixed(2)} mA.`;

    derivationTitle = 'Derive Charging q(t) & I(t) from Kirchhoff’s Loop Rule';
    derivationSubtitle = `ε = ${charging.emfV.toFixed(1)} V · R = ${charging.rKOhm.toFixed(1)} kΩ · C = ${charging.cUF.toFixed(0)} μF`;
    derivationSteps = [
      {
        title: '1. Apply Kirchhoff’s Loop Rule (EK 11.8.B.1)',
        equation: 'ε − I(t)·R − q(t)/C = 0  ⇒  ε = R(dq/dt) + q/C',
        note: 'Substitute I = dq/dt to form a first-order separable differential equation.',
      },
      {
        title: '2. Separate Variables & Integrate from q(0) = 0',
        equation: '∫₀^q dq′/(Cε − q′) = ∫₀^t dt′/(RC)  ⇒  ln(1 − q/Cε) = −t/τ',
        note: `Defines the RC time constant τ = RC = ${charging.tauS.toFixed(2)} s (EK 11.8.B.2.i).`,
      },
      {
        title: '3. Solve for q(t), I(t) = dq/dt, and U_C(t)',
        equation: `q(t) = Cε(1 − e^(−t/τ)) = ${charging.qMC.toFixed(2)} mC · I(t) = (ε/R)e^(−t/τ) = ${charging.iMA.toFixed(2)} mA`,
        note: `At t = 1τ, q(τ) = (1 − e⁻¹)Q_max ≈ 63.2% of Q_max; stored energy U_C = ½CΔV_C² = ${charging.uCapMJ.toFixed(2)} mJ.`,
      },
    ];
    derivationFinalLabel = 'Loop Rule Check |ε − IR − q/C|';
    derivationFinalValue = `${charging.loopResidualV.toFixed(3)} V (Exact)`;
  } else if (params.mode === 'rc_discharging') {
    activeTauS = discharging.tauS;
    primaryLabel = 'Time Constant τ';
    primaryValue = `${discharging.tauS.toFixed(2)} s`;
    secondaryLabel = 'Capacitor ΔV_C';
    secondaryValue = `${discharging.vcV.toFixed(2)} V`;
    thirdLabel = 'Stored Energy U_C';
    thirdValue = `${discharging.uCapMJ.toFixed(1)} mJ`;
    statusLabel = discharging.regimeLabel;
    insightText = `EK 11.8.B.2–3: After ${discharging.tS.toFixed(2)} s (${discharging.tOverTau.toFixed(2)}τ), charge falls to ${discharging.percentOfMax.toFixed(1)}% of Q₀ while energy decays twice as fast (U_C ∝ e^(−2t/τ) = ${discharging.uCapMJ.toFixed(1)} mJ).`;

    derivationTitle = 'Derive Discharging Decay & Linearized ln(V_C) Slope';
    derivationSubtitle = `V₀ = ${discharging.emfV.toFixed(1)} V · R = ${discharging.rKOhm.toFixed(1)} kΩ · C = ${discharging.cUF.toFixed(0)} μF`;
    derivationSteps = [
      {
        title: '1. Kirchhoff’s Loop Rule with Battery Removed (ε = 0)',
        equation: 'q/C + R(dq/dt) = 0  ⇒  dq/q = −dt/(RC)',
        note: 'Here dq/dt < 0 because plate charge decreases as current flows through R.',
      },
      {
        title: '2. Integrate from q(0) = Q₀ = C·V₀',
        equation: `q(t) = Q₀·e^(−t/τ) = ${discharging.qMC.toFixed(2)} mC · ΔV_C(t) = V₀·e^(−t/τ) = ${discharging.vcV.toFixed(2)} V`,
        note: `At t = 1τ, q(τ) = e⁻¹Q₀ ≈ 36.8% of initial charge (EK 11.8.B.2.iii).`,
      },
      {
        title: '3. Linearize & Track Energy Decay U_C(t)',
        equation: `ln(ΔV_C) = ln(V₀) − (1/τ)t (slope = −${(1 / discharging.tauS).toFixed(3)} s⁻¹) · U_C = U₀e^(−2t/τ)`,
        note: `Notice energy decays with half the time constant (τ/2): at t = 1τ, only e⁻² ≈ 13.5% of U₀ remains.`,
      },
    ];
    derivationFinalLabel = 'Energy Conserved (U_C + E_R)';
    derivationFinalValue = `${(discharging.uCapMJ + discharging.eDissipatedMJ).toFixed(1)} / ${discharging.uMaxMJ.toFixed(1)} mJ`;
  } else if (params.mode === 'cap_networks') {
    activeTauS = network.tauS;
    primaryLabel = 'Equivalent C_eq';
    primaryValue = `${network.cEqUF.toFixed(1)} μF`;
    secondaryLabel = 'Network τ = R·C_eq';
    secondaryValue = `${network.tauS.toFixed(2)} s`;
    thirdLabel = 'Total Charge Q_tot';
    thirdValue = `${network.qTotalMC.toFixed(2)} mC`;
    statusLabel =
      network.topology === 'series'
        ? `C_eq < min (${network.minIndividualCUF} μF)`
        : network.topology === 'parallel'
          ? 'Parallel · C_eq = ΣC_i'
          : 'Mixed · C₁ + (C₂∥C₃)';
    insightText =
      network.topology === 'series'
        ? `EK 11.8.A.1–2: In series, C_eq = ${network.cEqUF.toFixed(1)} μF is strictly smaller than min(C_i) = ${network.minIndividualCUF} μF, and charge conservation forces Q₁ = Q₂ = Q₃ = ${network.elements[0].qMC.toFixed(2)} mC.`
        : network.topology === 'parallel'
          ? `EK 11.8.A.1.iii: In parallel, every capacitor shares ΔV = ${network.elements[0].vcV.toFixed(2)} V while capacities add directly: C_eq = ${network.cEqUF.toFixed(0)} μF.`
          : `EK 11.8.A.1: Reduce parallel pair C₂₃ = ${(params.c2UF + params.c3UF).toFixed(0)} μF first, then combine in series with C₁ to get C_eq = ${network.cEqUF.toFixed(1)} μF and Q₁ = Q₂ + Q₃.`;

    derivationTitle =
      network.topology === 'series'
        ? 'Derive Series Equivalent Capacitance & Charge Equality'
        : network.topology === 'parallel'
          ? 'Derive Parallel Equivalent Capacitance'
          : 'Derive Mixed Series-Parallel Equivalent Capacitance';
    derivationSubtitle = `C₁ = ${params.c1UF} μF · C₂ = ${params.c2UF} μF · C₃ = ${params.c3UF} μF`;
    derivationSteps =
      network.topology === 'series'
        ? [
            {
              title: '1. Conservation of Charge on Isolated Inner Plates (11.8.A.2)',
              equation: `Q₁ = Q₂ = Q₃ = Q_eq = ${network.qTotalMC.toFixed(2)} mC`,
              note: 'Connected inner plates form isolated neutral islands, so induced charges match identically.',
            },
            {
              title: '2. Sum Voltages via Kirchhoff’s Loop Rule',
              equation: 'ΔV_tot = Q/C₁ + Q/C₂ + Q/C₃ = Q · (1/C₁ + 1/C₂ + 1/C₃)',
              note: 'Smallest capacitor carries the largest voltage drop (ΔV_i = Q/C_i).',
            },
            {
              title: '3. Identify 1/C_eq,s = Σ(1/C_i) (11.8.A.1.i–ii)',
              equation: `1/C_eq = 1/${params.c1UF} + 1/${params.c2UF} + 1/${params.c3UF}  ⇒  C_eq = ${network.cEqUF.toFixed(1)} μF`,
              note: `Always strictly less than the smallest capacitor (${network.minIndividualCUF} μF).`,
            },
          ]
        : network.topology === 'parallel'
          ? [
              {
                title: '1. Shared Potential Difference Across Parallel Branches',
                equation: `ΔV₁ = ΔV₂ = ΔV₃ = ΔV_C = ${network.elements[0].vcV.toFixed(2)} V`,
                note: 'All upper plates connect directly to Node A and all lower plates to Node B.',
              },
              {
                title: '2. Sum Stored Branch Charges via Junction Conservation',
                equation: `Q_tot = Q₁ + Q₂ + Q₃ = (C₁ + C₂ + C₃)·ΔV = ${network.qTotalMC.toFixed(2)} mC`,
                note: 'Largest capacitor stores the largest charge (Q_i = C_i·ΔV).',
              },
              {
                title: '3. Identify C_eq,p = ΣC_i (11.8.A.1.iii)',
                equation: `C_eq = ${params.c1UF} + ${params.c2UF} + ${params.c3UF} = ${network.cEqUF.toFixed(0)} μF`,
                note: `Increases time constant to τ = R·C_eq = ${network.tauS.toFixed(2)} s.`,
              },
            ]
          : [
              {
                title: '1. Collapse Parallel Pair (C₂ ∥ C₃)',
                equation: `C₂₃ = C₂ + C₃ = ${params.c2UF} + ${params.c3UF} = ${(params.c2UF + params.c3UF).toFixed(0)} μF`,
                note: 'C₂ and C₃ share the same node voltage ΔV₂₃.',
              },
              {
                title: '2. Combine C₁ in Series with C₂₃',
                equation: `1/C_eq = 1/${params.c1UF} + 1/${(params.c2UF + params.c3UF).toFixed(0)}  ⇒  C_eq = ${network.cEqUF.toFixed(1)} μF`,
                note: 'Series charge conservation enforces Q₁ = Q₂ + Q₃.',
              },
              {
                title: '3. Compute Effective Time Constant τ = R·C_eq',
                equation: `τ = (${params.r1KOhm.toFixed(1)} kΩ)(${network.cEqUF.toFixed(1)} μF) = ${network.tauS.toFixed(2)} s`,
                note: 'The single-equivalent model governs the entire transient charging rate.',
              },
            ];
    derivationFinalLabel = 'Equivalent Capacitance C_eq';
    derivationFinalValue = `${network.cEqUF.toFixed(1)} μF · τ = ${network.tauS.toFixed(2)} s`;
  } else {
    activeTauS = compound.activeTauS;
    primaryLabel = compound.batteryConnected ? 'Thévenin τ_Th' : 'Discharge τ = R₂C';
    primaryValue = `${compound.activeTauS.toFixed(2)} s`;
    secondaryLabel = 'Capacitor ΔV_C';
    secondaryValue = `${compound.vcV.toFixed(2)} V`;
    thirdLabel = 'I₂ / I_C (mA)';
    thirdValue = `${compound.i2MA.toFixed(2)} / ${compound.icMA >= 0 ? '' : '−'}${Math.abs(compound.icMA).toFixed(2)}`;
    statusLabel = compound.regimeLabel;
    insightText = compound.batteryConnected
      ? `EK 11.8.B.3: At t = 0⁺ uncharged C shorts R₂ (I₁ = ${compound.i1ZeroPlusMA.toFixed(2)} mA, I₂ = 0); at t → ∞ charged C acts open (I_C = 0, ΔV_C = ${compound.vcSteadyV.toFixed(2)} V < ε).`
      : `EK 11.8.B.3.v–vii: With S₁ open, the battery disconnects and C discharges solely through R₂ with a slower time constant τ = R₂C = ${compound.tauDischargeS.toFixed(2)} s (vs. τ_Th = ${compound.tauChargeS.toFixed(2)} s).`;

    derivationTitle = compound.batteryConnected
      ? 'Derive Multi-Branch RC Limits (t = 0⁺, t → ∞) & τ_Th'
      : 'Derive Post-Disconnect Discharge Through Parallel Branch R₂';
    derivationSubtitle = `ε = ${compound.emfV.toFixed(1)} V · R₁ = ${compound.r1KOhm.toFixed(1)} kΩ · R₂ = ${compound.r2KOhm.toFixed(1)} kΩ · C = ${compound.cUF} μF`;
    derivationSteps = compound.batteryConnected
      ? [
          {
            title: '1. Immediate Switch Closure (t = 0⁺, EK 11.8.B.3.i)',
            equation: `ΔV_C(0⁺) = 0  ⇒  I₂(0⁺) = 0,  I₁(0⁺) = I_C(0⁺) = ε/R₁ = ${compound.i1ZeroPlusMA.toFixed(2)} mA`,
            note: 'An uncharged capacitor acts like an ideal wire, shorting parallel resistor R₂.',
          },
          {
            title: '2. Long-Time Steady State (t → ∞, EK 11.8.B.3.iv & vii)',
            equation: `I_C(∞) = 0  ⇒  I₁ = I₂ = ε/(R₁+R₂) = ${compound.i1SteadyMA.toFixed(2)} mA · ΔV_C(∞) = ε·R₂/(R₁+R₂) = ${compound.vcSteadyV.toFixed(2)} V`,
            note: 'A fully charged capacitor acts like an open switch, clamping ΔV_C to the R₁–R₂ voltage divider.',
          },
          {
            title: '3. Thévenin Equivalent Resistance & Transient ODE',
            equation: `R_Th = R₁∥R₂ = ${compound.rThKOhm.toFixed(2)} kΩ  ⇒  τ_Th = R_Th·C = ${compound.tauChargeS.toFixed(2)} s`,
            note: 'Voltage rises as ΔV_C(t) = ΔV_C(∞)(1 − e^(−t/τ_Th)) while I_C(t) = (ε/R₁)e^(−t/τ_Th).',
          },
        ]
      : [
          {
            title: '1. Open Battery Switch S₁ After Reaching Steady State',
            equation: `I₁(t) = 0 · Initial ΔV_C(0) = ΔV_C(∞) = ${compound.vcSteadyV.toFixed(2)} V`,
            note: 'With S₁ open, R₁ is isolated so charge can only leave C through R₂.',
          },
          {
            title: '2. Apply Loop Rule to Right-Hand R₂–C Loop',
            equation: `q/C + R₂(dq/dt) = 0  ⇒  τ_dis = R₂·C = ${compound.tauDischargeS.toFixed(2)} s`,
            note: 'Notice τ_dis = R₂C is strictly longer than charging τ_Th = (R₁∥R₂)C.',
          },
          {
            title: '3. Exponential Decay to Zero Steady State',
            equation: `ΔV_C(t) = ${compound.vcSteadyV.toFixed(2)}·e^(−t/${compound.tauDischargeS.toFixed(2)}) = ${compound.vcV.toFixed(2)} V`,
            note: 'Current through R₂ decays smoothly from V_∞/R₂ toward 0 mA.',
          },
        ];
    derivationFinalLabel = 'Junction Rule I₁ − (I₂ + I_C)';
    derivationFinalValue = `${compound.junctionResidualMA.toFixed(3)} mA (Exact)`;
  }

  const scalingAnalysis = buildScalingAnalysis(params, charging, network, compound);

  const procedureQuestion =
    'How can you experimentally determine the unknown capacitance C of a capacitor using a known resistor R, DC power supply, voltmeter, switch, and stopwatch?';
  const procedureApparatus =
    'DC supply (ε), precision resistor R, unknown capacitor C, SPDT charge/discharge switch, high-resistance digital voltmeter across C, and stopwatch/timer.';
  const procedureSteps: RcProcedureStep[] = [
    {
      stepNumber: 1,
      title: 'Fully Charge C to Known Initial Potential V₀',
      detail:
        'Connect the capacitor to the power supply until the voltmeter stabilizes at V₀ = ε (t ≫ τ) and branch current drops to zero.',
    },
    {
      stepNumber: 2,
      title: 'Flip Switch to Discharge Through Known R',
      detail:
        'At t = 0 s, switch the battery out so C discharges solely through known resistor R. Keep the high-resistance voltmeter in parallel across C.',
    },
    {
      stepNumber: 3,
      title: 'Record ≥ 5 Simultaneous (t, ΔV_C) Pairs',
      detail:
        'Log capacitor potential ΔV_C at regular intervals across 0 ≤ t ≤ 3τ (including t = 0 and near 37% of V₀).',
    },
    {
      stepNumber: 4,
      title: 'Plot ln(ΔV_C) vs. t & Extract C from Slope',
      detail:
        'Since ΔV_C(t) = V₀e^(−t/RC), plotting ln(ΔV_C) vs. t yields a straight line with slope m = −1/(RC), so C = −1/(m·R).',
    },
  ];
  const procedureErrorNote =
    'Error Check: Using a low-resistance voltmeter in parallel with C adds a leak path R_v in parallel with R, lowering R_eff = R∥R_v and causing the measured τ to underestimate RC.';

  const claims: RcClaimCard[] = [
    {
      id: 'claim-series-charge',
      ekRef: 'EK 11.8.A.1–2',
      claimText:
        'When three unequal capacitors (200 μF, 300 μF, 600 μF) are connected in series, the 600 μF capacitor stores three times as much charge as the 200 μF capacitor.',
      verdict: 'Refuted',
      evidenceReasoning:
        'By conservation of charge on the isolated inner plates (EK 11.8.A.2), every series capacitor holds the exact same charge Q₁ = Q₂ = Q₃ = Q_eq. Instead, the smallest capacitor (200 μF) gets three times the voltage (ΔV = Q/C).',
      presetLabel: 'Test Series C_eq',
      presetPatch: {
        mode: 'cap_networks',
        networkTopology: 'series',
        emfV: 12,
        c1UF: 200,
        c2UF: 300,
        c3UF: 600,
        timeS: 2.5,
      },
    },
    {
      id: 'claim-tau-emf',
      ekRef: 'EK 11.8.B.2.i–ii',
      claimText:
        'Doubling the battery EMF ε cuts the time required for a charging capacitor to reach 63.2% of its final charge in half.',
      verdict: 'Refuted',
      evidenceReasoning:
        'Because τ = RC depends only on resistance and capacitance (independent of ε), doubling ε doubles both Q_max and initial current I₀ = ε/R, leaving the 63.2% charging time τ completely unchanged.',
      presetLabel: 'Test 1τ Charging',
      presetPatch: {
        mode: 'rc_charging',
        emfV: 24,
        r1KOhm: 4.0,
        c1UF: 500,
        timeS: 2.0,
      },
    },
    {
      id: 'claim-energy-decay',
      ekRef: 'EK 11.8.B.2.iii & 3.vi',
      claimText:
        'After one time constant (t = 1τ) of discharging, a capacitor retains approximately 36.8% of its initial charge, but only about 13.5% of its initial stored electric potential energy.',
      verdict: 'Supported',
      evidenceReasoning:
        'Since q(τ) = Q₀e⁻¹ ≈ 0.368 Q₀ and stored energy scales quadratically as U_C = q²/(2C) = U₀e^(−2t/τ), at t = 1τ the remaining energy is e⁻² ≈ 13.5% (while 86.5% has dissipated in R).',
      presetLabel: 'Test 1τ Discharge',
      presetPatch: {
        mode: 'rc_discharging',
        emfV: 12,
        r1KOhm: 4.0,
        c1UF: 500,
        timeS: 2.0,
      },
    },
    {
      id: 'claim-compound-limits',
      ekRef: 'EK 11.8.B.3.i, iv & vii',
      claimText:
        'In a compound circuit where resistor R₂ is in parallel with an initially uncharged capacitor C (both in series with R₁ and ε), current through R₂ starts at zero at t = 0⁺ and rises toward ε/(R₁+R₂) at steady state.',
      verdict: 'Supported',
      evidenceReasoning:
        'Immediately at t = 0⁺, uncharged C acts like a zero-voltage wire shorting R₂ (ΔV_C = 0 ⇒ I₂ = 0). As t → ∞, fully charged C acts like an open switch (I_C = 0), so steady current ε/(R₁+R₂) flows through R₁ and R₂.',
      presetLabel: 'Test Compound t=0⁺',
      presetPatch: {
        mode: 'compound_rc',
        compoundBatteryConnected: true,
        emfV: 12,
        r1KOhm: 4.0,
        r2KOhm: 6.0,
        c1UF: 500,
        timeS: 0.0,
      },
    },
  ];

  return {
    mode: params.mode,
    charging,
    discharging,
    network,
    compound,
    primaryLabel,
    primaryValue,
    secondaryLabel,
    secondaryValue,
    thirdLabel,
    thirdValue,
    statusLabel,
    insightText,
    activeTauS,
    derivationTitle,
    derivationSubtitle,
    derivationSteps,
    derivationFinalLabel,
    derivationFinalValue,
    scalingAnalysis,
    procedureQuestion,
    procedureApparatus,
    procedureSteps,
    procedureErrorNote,
    claims,
  };
}
