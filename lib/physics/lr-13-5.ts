/**
 * AP Physics C: Electricity & Magnetism — Unit 13, Topic 13.5
 * Circuits with Resistors and Inductors (LR Circuits) (CED Pages 107–108)
 *
 * Pure deterministic physics engine (zero React / Three.js dependencies):
 *  - LO 13.5.A: Physical and electrical properties of circuits with combinations of resistors & a single inductor
 *  - EK 13.5.A.1: Resistor dissipates magnetic energy stored in an inductor as current changes
 *  - EK 13.5.A.2: Kirchhoff’s loop rule ODE: ℰ = I R + L (dI/dt)
 *  - EK 13.5.A.3.i–iv: Time constant τ = L / R_eq, initial tangent intersection at τ, 63% rise & 37% decay
 *  - EK 13.5.A.4.i–iii: Switch-instant open behavior (V_L opposes applied ΔV), exponential asymptotes, steady-state ideal wire
 *  - Suggested AP Skills: 1.C, 2.A, 2.C, 3.C
 */

export type Lr135Mode =
  | 'series_energize'
  | 'series_decay'
  | 'compound_lr'
  | 'dual_lr_compare';

export type CompoundSwitchState = 'closed_energize' | 'opened_decay';

export interface Lr135Params {
  mode: Lr135Mode;
  isPlaying: boolean;
  simTimeTauUnits: number; // dimensionless t / tau_ref from 0 to 5.5 for clean universal scrubbing

  // Mode 1 & 2: Series LR parameters
  emfV: number; // ℰ: 3 to 24 V
  inductanceMH: number; // L: 20 to 500 mH
  resistanceOhm: number; // R: 1 to 20 Ω
  decayI0A: number; // initial current for Mode 2 decay (1 to 10 A)

  // Mode 3: Compound Multi-Resistor LR Circuit (Trunk R1, Parallel R2, Inductor Branch R3 + L)
  compoundSwitch: CompoundSwitchState;
  compEmfV: number; // 6 to 24 V
  compR1Ohm: number; // 1 to 15 Ω
  compR2Ohm: number; // 1 to 20 Ω
  compR3Ohm: number; // 1 to 15 Ω
  compL_mH: number; // 40 to 400 mH

  // Mode 4: Dual LR Comparison (Skill 2.C)
  dualEmfA_V: number;
  dualL_A_mH: number;
  dualR_A_Ohm: number;
  dualEmfB_V: number;
  dualL_B_mH: number;
  dualR_B_Ohm: number;

  // Visual toggles
  showInitialTangent: boolean;
  showEnergyBars: boolean;
}

export const DEFAULT_LR135_PARAMS: Lr135Params = {
  mode: 'series_energize',
  isPlaying: true,
  simTimeTauUnits: 1.0,

  emfV: 12,
  inductanceMH: 200,
  resistanceOhm: 4.0,
  decayI0A: 4.0,

  compoundSwitch: 'closed_energize',
  compEmfV: 12,
  compR1Ohm: 4.0,
  compR2Ohm: 6.0,
  compR3Ohm: 3.0,
  compL_mH: 180,

  dualEmfA_V: 12,
  dualL_A_mH: 200,
  dualR_A_Ohm: 4.0,
  dualEmfB_V: 12,
  dualL_B_mH: 200,
  dualR_B_Ohm: 8.0,

  showInitialTangent: true,
  showEnergyBars: true,
};

export interface SeriesLrSample {
  tMs: number;
  tOverTau: number;
  iA: number;
  vRV: number;
  vLV: number;
  uLMJ: number;
  eThermalMJ: number;
}

export interface SeriesEnergizeResult {
  tauMs: number;
  tMs: number;
  tOverTau: number;
  iMaxA: number;
  iNowA: number;
  pctOfMax: number;
  dIdtInitialAPerS: number; // ℰ / L
  dIdtNowAPerS: number;
  vRNowV: number;
  vLNowV: number;
  kirchhoffSumV: number; // V_R + V_L ≡ ℰ
  uMaxMJ: number;
  uLNowMJ: number;
  inductorStateLabel: string;
  curve: SeriesLrSample[];
}

export interface SeriesDecayResult {
  tauMs: number;
  tMs: number;
  tOverTau: number;
  i0A: number;
  iNowA: number;
  pctOfInitial: number;
  vRNowV: number;
  vLNowV: number; // negative/opposing polarity sustaining current
  dIdtInitialAPerS: number;
  u0MJ: number;
  uLNowMJ: number;
  eThermalNowMJ: number;
  conservationSumMJ: number;
  curve: SeriesLrSample[];
}

export interface CompoundLrSample {
  tMs: number;
  i1A: number;
  i2A: number;
  iLA: number;
  vLV: number;
}

export interface CompoundLrResult {
  switchState: CompoundSwitchState;
  rEqCloseOhm: number; // R3 + (R1 || R2)
  rEqOpenOhm: number; // R2 + R3
  activeReqOhm: number;
  tauCloseMs: number;
  tauOpenMs: number;
  activeTauMs: number;
  tMs: number;
  tOverTau: number;
  // Limits
  iLInitialA: number;
  iLFinalA: number;
  i1InitialA: number;
  i1FinalA: number;
  i2InitialA: number;
  i2FinalA: number;
  vLInitialV: number;
  // Instantaneous values at t
  i1NowA: number;
  i2NowA: number;
  iLNowA: number;
  vLNowV: number;
  v2NowV: number;
  uLNowMJ: number;
  openSpikeWarning: boolean; // true if opening switch yields |V_2| > ℰ!
  curve: CompoundLrSample[];
}

export interface DualLrSample {
  tMs: number;
  iA: number;
  iB: number;
  vLA: number;
  vLB: number;
}

export interface DualLrCompareResult {
  tauAMs: number;
  tauBMs: number;
  iMaxA: number;
  iMaxB: number;
  dIdt0A: number;
  dIdt0B: number;
  uMaxAMJ: number;
  uMaxBMJ: number;
  tMs: number;
  iNowA: number;
  iNowB: number;
  vLNowA: number;
  vLNowB: number;
  tauRatioBtoA: number;
  iMaxRatioBtoA: number;
  uMaxRatioBtoA: number;
  curve: DualLrSample[];
}

export interface Lr135State {
  mode: Lr135Mode;
  energize: SeriesEnergizeResult;
  decay: SeriesDecayResult;
  compound: CompoundLrResult;
  dual: DualLrCompareResult;
  activeEkBadge: string;
  activeInsight: string;
}

export function cleanZero(v: number): number {
  return Math.abs(v) < 1e-11 ? 0 : v;
}

export function computeSeriesEnergize(params: Lr135Params): SeriesEnergizeResult {
  const E = params.emfV;
  const L_H = Math.max(0.005, params.inductanceMH * 1e-3);
  const R = Math.max(0.5, params.resistanceOhm);
  const tauSec = L_H / R;
  const tauMs = tauSec * 1e3;

  const tOverTau = Math.max(0, Math.min(5.5, params.simTimeTauUnits));
  const tSec = tOverTau * tauSec;
  const expVal = Math.exp(-tOverTau);

  const iMaxA = E / R;
  const iNowA = cleanZero(iMaxA * (1 - expVal));
  const pctOfMax = cleanZero((1 - expVal) * 100);
  const dIdtInitialAPerS = cleanZero(E / L_H);
  const dIdtNowAPerS = cleanZero(dIdtInitialAPerS * expVal);
  const vRNowV = cleanZero(iNowA * R);
  const vLNowV = cleanZero(E * expVal);
  const kirchhoffSumV = cleanZero(vRNowV + vLNowV);

  const uMaxMJ = cleanZero(0.5 * L_H * iMaxA * iMaxA * 1e3);
  const uLNowMJ = cleanZero(0.5 * L_H * iNowA * iNowA * 1e3);

  const inductorStateLabel =
    tOverTau < 0.08
      ? 't = 0⁺: Inductor acts like OPEN SWITCH (I = 0, V_L = ℰ)'
      : tOverTau > 4.2
      ? 't ≫ τ: Steady State — Inductor acts like IDEAL WIRE (V_L ≈ 0, I = ℰ/R)'
      : `Transient (t = ${tOverTau.toFixed(2)} τ): Current rising (${pctOfMax.toFixed(1)}% of ℰ/R)`;

  const curve: SeriesLrSample[] = [];
  for (let k = 0; k <= 66; k++) {
    const u = (k / 66) * 5.5;
    const e = Math.exp(-u);
    const iVal = iMaxA * (1 - e);
    curve.push({
      tMs: cleanZero(u * tauMs),
      tOverTau: Number(u.toFixed(3)),
      iA: cleanZero(iVal),
      vRV: cleanZero(iVal * R),
      vLV: cleanZero(E * e),
      uLMJ: cleanZero(0.5 * L_H * iVal * iVal * 1e3),
      eThermalMJ: 0,
    });
  }

  return {
    tauMs: cleanZero(tauMs),
    tMs: cleanZero(tSec * 1e3),
    tOverTau,
    iMaxA: cleanZero(iMaxA),
    iNowA,
    pctOfMax,
    dIdtInitialAPerS,
    dIdtNowAPerS,
    vRNowV,
    vLNowV,
    kirchhoffSumV,
    uMaxMJ,
    uLNowMJ,
    inductorStateLabel,
    curve,
  };
}

export function computeSeriesDecay(params: Lr135Params): SeriesDecayResult {
  const L_H = Math.max(0.005, params.inductanceMH * 1e-3);
  const R = Math.max(0.5, params.resistanceOhm);
  const I0 = Math.max(0.5, params.decayI0A);
  const tauSec = L_H / R;
  const tauMs = tauSec * 1e3;

  const tOverTau = Math.max(0, Math.min(5.5, params.simTimeTauUnits));
  const tSec = tOverTau * tauSec;
  const expVal = Math.exp(-tOverTau);

  const iNowA = cleanZero(I0 * expVal);
  const pctOfInitial = cleanZero(expVal * 100);
  const vRNowV = cleanZero(iNowA * R);
  const vLNowV = cleanZero(-vRNowV);
  const dIdtInitialAPerS = cleanZero(-I0 / tauSec);

  const u0J = 0.5 * L_H * I0 * I0;
  const uLJ = 0.5 * L_H * iNowA * iNowA;
  const eThJ = u0J - uLJ;

  const curve: SeriesLrSample[] = [];
  for (let k = 0; k <= 66; k++) {
    const u = (k / 66) * 5.5;
    const e = Math.exp(-u);
    const iVal = I0 * e;
    const uLVal = 0.5 * L_H * iVal * iVal;
    curve.push({
      tMs: cleanZero(u * tauMs),
      tOverTau: Number(u.toFixed(3)),
      iA: cleanZero(iVal),
      vRV: cleanZero(iVal * R),
      vLV: cleanZero(-iVal * R),
      uLMJ: cleanZero(uLVal * 1e3),
      eThermalMJ: cleanZero((u0J - uLVal) * 1e3),
    });
  }

  return {
    tauMs: cleanZero(tauMs),
    tMs: cleanZero(tSec * 1e3),
    tOverTau,
    i0A: I0,
    iNowA,
    pctOfInitial,
    vRNowV,
    vLNowV,
    dIdtInitialAPerS,
    u0MJ: cleanZero(u0J * 1e3),
    uLNowMJ: cleanZero(uLJ * 1e3),
    eThermalNowMJ: cleanZero(eThJ * 1e3),
    conservationSumMJ: cleanZero((uLJ + eThJ) * 1e3),
    curve,
  };
}

export function computeCompoundLr(params: Lr135Params): CompoundLrResult {
  const E = params.compEmfV;
  const R1 = Math.max(0.5, params.compR1Ohm);
  const R2 = Math.max(0.5, params.compR2Ohm);
  const R3 = Math.max(0.5, params.compR3Ohm);
  const L_H = Math.max(0.01, params.compL_mH * 1e-3);

  // Switch closed: Thévenin seen by L is R3 + (R1 || R2)
  const r1ParR2 = (R1 * R2) / (R1 + R2);
  const rEqCloseOhm = R3 + r1ParR2;
  const tauCloseSec = L_H / rEqCloseOhm;
  const tauCloseMs = tauCloseSec * 1e3;

  // Steady-state values when switch has been closed a long time (L = short wire)
  const r2ParR3 = (R2 * R3) / (R2 + R3);
  const i1Steady = E / (R1 + r2ParR3);
  const vNodeSteady = i1Steady * r2ParR3;
  const i2Steady = vNodeSteady / R2;
  const iLSteady = vNodeSteady / R3;

  // Switch opened after steady state: trunk R1 is open (I1 = 0); L discharges through R3 + R2 in series!
  const rEqOpenOhm = R2 + R3;
  const tauOpenSec = L_H / rEqOpenOhm;
  const tauOpenMs = tauOpenSec * 1e3;

  const isClosed = params.compoundSwitch === 'closed_energize';
  const activeReqOhm = isClosed ? rEqCloseOhm : rEqOpenOhm;
  const activeTauMs = isClosed ? tauCloseMs : tauOpenMs;
  const tOverTau = Math.max(0, Math.min(5.5, params.simTimeTauUnits));
  const tMs = tOverTau * activeTauMs;
  const expVal = Math.exp(-tOverTau);

  let iLInitialA = 0;
  let iLFinalA = 0;
  let i1InitialA = 0;
  let i1FinalA = 0;
  let i2InitialA = 0;
  let i2FinalA = 0;
  let vLInitialV = 0;

  let i1NowA = 0;
  let i2NowA = 0;
  let iLNowA = 0;
  let vLNowV = 0;
  let v2NowV = 0;

  if (isClosed) {
    // Closing switch from I_L = 0
    iLInitialA = 0;
    iLFinalA = iLSteady;
    i1InitialA = E / (R1 + R2);
    i1FinalA = i1Steady;
    i2InitialA = E / (R1 + R2);
    i2FinalA = i2Steady;
    vLInitialV = E * (R2 / (R1 + R2));

    iLNowA = cleanZero(iLSteady * (1 - expVal));
    // Exact node voltage V_node(t) by Kirchhoff junction: (E - V_n)/R1 = V_n/R2 + i_L
    const vNodeNow = (E / R1 - iLNowA) / (1 / R1 + 1 / R2);
    i1NowA = cleanZero((E - vNodeNow) / R1);
    i2NowA = cleanZero(vNodeNow / R2);
    v2NowV = cleanZero(vNodeNow);
    vLNowV = cleanZero(vNodeNow - iLNowA * R3);
  } else {
    // Opening switch from steady state (I_L continuous at t = 0+!)
    iLInitialA = iLSteady;
    iLFinalA = 0;
    i1InitialA = 0;
    i1FinalA = 0;
    // Current I_L flows down through L+R3 and UP through R2 (negative of downward reference!)
    i2InitialA = -iLSteady;
    i2FinalA = 0;
    vLInitialV = -iLSteady * (R2 + R3);

    iLNowA = cleanZero(iLSteady * expVal);
    i1NowA = 0;
    i2NowA = cleanZero(-iLNowA);
    v2NowV = cleanZero(i2NowA * R2);
    vLNowV = cleanZero(-iLNowA * (R2 + R3));
  }

  const uLNowMJ = cleanZero(0.5 * L_H * iLNowA * iLNowA * 1e3);
  const openSpikeWarning = !isClosed && Math.abs(iLSteady * R2) > E * 1.001;

  const curve: CompoundLrSample[] = [];
  for (let k = 0; k <= 66; k++) {
    const u = (k / 66) * 5.5;
    const e = Math.exp(-u);
    if (isClosed) {
      const iL = iLSteady * (1 - e);
      const vn = (E / R1 - iL) / (1 / R1 + 1 / R2);
      curve.push({
        tMs: cleanZero(u * activeTauMs),
        i1A: cleanZero((E - vn) / R1),
        i2A: cleanZero(vn / R2),
        iLA: cleanZero(iL),
        vLV: cleanZero(vn - iL * R3),
      });
    } else {
      const iL = iLSteady * e;
      curve.push({
        tMs: cleanZero(u * activeTauMs),
        i1A: 0,
        i2A: cleanZero(-iL),
        iLA: cleanZero(iL),
        vLV: cleanZero(-iL * (R2 + R3)),
      });
    }
  }

  return {
    switchState: params.compoundSwitch,
    rEqCloseOhm: cleanZero(rEqCloseOhm),
    rEqOpenOhm: cleanZero(rEqOpenOhm),
    activeReqOhm: cleanZero(activeReqOhm),
    tauCloseMs: cleanZero(tauCloseMs),
    tauOpenMs: cleanZero(tauOpenMs),
    activeTauMs: cleanZero(activeTauMs),
    tMs: cleanZero(tMs),
    tOverTau,
    iLInitialA: cleanZero(iLInitialA),
    iLFinalA: cleanZero(iLFinalA),
    i1InitialA: cleanZero(i1InitialA),
    i1FinalA: cleanZero(i1FinalA),
    i2InitialA: cleanZero(i2InitialA),
    i2FinalA: cleanZero(i2FinalA),
    vLInitialV: cleanZero(vLInitialV),
    i1NowA,
    i2NowA,
    iLNowA,
    vLNowV,
    v2NowV,
    uLNowMJ,
    openSpikeWarning,
    curve,
  };
}

export function computeDualLrCompare(params: Lr135Params): DualLrCompareResult {
  const LA = Math.max(0.005, params.dualL_A_mH * 1e-3);
  const RA = Math.max(0.5, params.dualR_A_Ohm);
  const EA = params.dualEmfA_V;

  const LB = Math.max(0.005, params.dualL_B_mH * 1e-3);
  const RB = Math.max(0.5, params.dualR_B_Ohm);
  const EB = params.dualEmfB_V;

  const tauASec = LA / RA;
  const tauBSec = LB / RB;
  const tauAMs = tauASec * 1e3;
  const tauBMs = tauBSec * 1e3;

  const iMaxA = EA / RA;
  const iMaxB = EB / RB;
  const dIdt0A = EA / LA;
  const dIdt0B = EB / LB;
  const uMaxAMJ = 0.5 * LA * iMaxA * iMaxA * 1e3;
  const uMaxBMJ = 0.5 * LB * iMaxB * iMaxB * 1e3;

  const tRefMs = Math.max(tauAMs, tauBMs);
  const tSpanMs = 4.5 * tRefMs;
  const tMs = (Math.min(5.5, Math.max(0, params.simTimeTauUnits)) / 5.5) * tSpanMs;

  const iNowA = cleanZero(iMaxA * (1 - Math.exp(-tMs / tauAMs)));
  const iNowB = cleanZero(iMaxB * (1 - Math.exp(-tMs / tauBMs)));
  const vLNowA = cleanZero(EA * Math.exp(-tMs / tauAMs));
  const vLNowB = cleanZero(EB * Math.exp(-tMs / tauBMs));

  const curve: DualLrSample[] = [];
  for (let k = 0; k <= 66; k++) {
    const t = (k / 66) * tSpanMs;
    const eA = Math.exp(-t / tauAMs);
    const eB = Math.exp(-t / tauBMs);
    curve.push({
      tMs: cleanZero(t),
      iA: cleanZero(iMaxA * (1 - eA)),
      iB: cleanZero(iMaxB * (1 - eB)),
      vLA: cleanZero(EA * eA),
      vLB: cleanZero(EB * eB),
    });
  }

  return {
    tauAMs: cleanZero(tauAMs),
    tauBMs: cleanZero(tauBMs),
    iMaxA: cleanZero(iMaxA),
    iMaxB: cleanZero(iMaxB),
    dIdt0A: cleanZero(dIdt0A),
    dIdt0B: cleanZero(dIdt0B),
    uMaxAMJ: cleanZero(uMaxAMJ),
    uMaxBMJ: cleanZero(uMaxBMJ),
    tMs: cleanZero(tMs),
    iNowA,
    iNowB,
    vLNowA,
    vLNowB,
    tauRatioBtoA: cleanZero(tauBMs / tauAMs),
    iMaxRatioBtoA: cleanZero(iMaxB / iMaxA),
    uMaxRatioBtoA: cleanZero(uMaxBMJ / Math.max(1e-6, uMaxAMJ)),
    curve,
  };
}

export function computeLr135State(params: Lr135Params): Lr135State {
  const energize = computeSeriesEnergize(params);
  const decay = computeSeriesDecay(params);
  const compound = computeCompoundLr(params);
  const dual = computeDualLrCompare(params);

  let activeEkBadge = '13.5.A.2–4';
  let activeInsight = '';

  if (params.mode === 'series_energize') {
    activeEkBadge = '13.5.A.2–3 · Energizing';
    activeInsight = `${energize.inductorStateLabel} — Kirchhoff sum V_R (${energize.vRNowV.toFixed(2)} V) + V_L (${energize.vLNowV.toFixed(2)} V) ≡ ${energize.kirchhoffSumV.toFixed(2)} V; τ = L/R = ${energize.tauMs.toFixed(1)} ms.`;
  } else if (params.mode === 'series_decay') {
    activeEkBadge = '13.5.A.1, 13.5.A.3.iv · Decay';
    activeInsight = `Decaying through R: at t = τ (${decay.tauMs.toFixed(1)} ms), I drops to 36.8% of I₀; U_L (${decay.uLNowMJ.toFixed(1)} mJ) + E_th (${decay.eThermalNowMJ.toFixed(1)} mJ) ≡ ${decay.u0MJ.toFixed(1)} mJ!`;
  } else if (params.mode === 'compound_lr') {
    activeEkBadge = 'LO 13.5.A · Compound LR';
    activeInsight =
      compound.switchState === 'closed_energize'
        ? `Switch Closed: Thévenin R_eq = R₃ + (R₁∥R₂) = ${compound.rEqCloseOhm.toFixed(2)} Ω → τ = ${compound.tauCloseMs.toFixed(1)} ms; at t = 0⁺, V_L = ${compound.vLInitialV.toFixed(2)} V (open), at t ≫ τ, V_L = 0 (wire).`
        : `Switch Opened: L keeps I_L continuous (${compound.iLInitialA.toFixed(2)} A) through R₂ + R₃ = ${compound.rEqOpenOhm.toFixed(2)} Ω (τ = ${compound.tauOpenMs.toFixed(1)} ms); I₂ REVERSES direction!`;
  } else {
    activeEkBadge = 'Skill 2.C · Dual LR Compare';
    activeInsight = `Circuit B vs. A: τ_B/τ_A = ${dual.tauRatioBtoA.toFixed(2)}×, I_max,B/I_max,A = ${dual.iMaxRatioBtoA.toFixed(2)}×, U_max,B/U_max,A = ${dual.uMaxRatioBtoA.toFixed(2)}× (notice higher R makes τ SHORTER!).`;
  }

  return {
    mode: params.mode,
    energize,
    decay,
    compound,
    dual,
    activeEkBadge,
    activeInsight,
  };
}

// ============================================================================
// SKILL 2.A — Symbolic Derivations (AP CED Topic 13.5)
// ============================================================================

export interface DerivationStep135 {
  step: string;
  formula: string;
  note: string;
}

export interface DerivationItem135 {
  id: string;
  title: string;
  ekRef: string;
  targetFormula: string;
  steps: DerivationStep135[];
}

export const DERIVATIONS_135: DerivationItem135[] = [
  {
    id: 'energize_ode',
    title: 'Series LR Energizing ODE Solution',
    ekRef: 'EK 13.5.A.2, 13.5.A.3.iii',
    targetFormula: 'I(t) = (ℰ / R)(1 − e^(−t / τ)),  τ = L / R',
    steps: [
      {
        step: '1. Apply Kirchhoff’s loop rule',
        formula: 'ℰ − I R − L (dI / dt) = 0  ⇒  ℰ = I R + L (dI / dt)',
        note: 'Battery rise equals resistor drop IR plus inductor back-emf L(dI/dt) (EK 13.5.A.2).',
      },
      {
        step: '2. Separate variables I and t',
        formula: 'dI / (I − ℰ/R) = −(R / L) dt',
        note: 'Group all I-dependent terms on the left and constants R/L = 1/τ on the right.',
      },
      {
        step: '3. Integrate from I(0) = 0 to I(t)',
        formula: 'ln[(ℰ/R − I) / (ℰ/R)] = −(R / L) t = −t / τ',
        note: 'Zero initial current enforces the lower limit I = 0 at t = 0⁺ (inductor blocks instantaneous jump).',
      },
      {
        step: '4. Solve for I(t) and V_L(t)',
        formula: 'I(t) = (ℰ/R)(1 − e^(−t/τ)) · V_L(t) = ℰ e^(−t/τ)',
        note: 'At t = τ, I(τ) = (1 − e⁻¹)(ℰ/R) ≈ 63.2% of steady-state current; as t → ∞, V_L → 0.',
      },
    ],
  },
  {
    id: 'tangent_tau',
    title: 'Initial Tangent Proof of τ = L / R',
    ekRef: 'EK 13.5.A.3.ii',
    targetFormula: '(dI/dt)|_{t=0} · τ = I_max',
    steps: [
      {
        step: '1. Evaluate loop rule at t = 0⁺ (I = 0)',
        formula: 'ℰ = 0 · R + L (dI/dt)|_0  ⇒  (dI/dt)|_0 = ℰ / L',
        note: 'Initial current slope depends ONLY on ℰ and L — completely independent of R!',
      },
      {
        step: '2. Project linear tangent line',
        formula: 'I_tangent(t) = (ℰ / L) t',
        note: 'Ask when I_tangent would reach the steady-state asymptote I_max = ℰ / R.',
      },
      {
        step: '3. Solve for intersection time',
        formula: '(ℰ / L) t_hit = ℰ / R  ⇒  t_hit = L / R ≡ τ',
        note: 'Proves EK 13.5.A.3.ii: τ is the time to reach steady state at the initial rate of change!',
      },
    ],
  },
  {
    id: 'decay_ode',
    title: 'LR Current Decay & 37% Time Constant',
    ekRef: 'EK 13.5.A.1, 13.5.A.3.iv',
    targetFormula: 'I(t) = I₀ e^(−t/τ) · E_th(∞) = ½ L I₀²',
    steps: [
      {
        step: '1. Loop rule with battery bypassed',
        formula: '−I R − L (dI / dt) = 0  ⇒  dI / I = −(R / L) dt',
        note: 'Inductor emf −L(dI/dt) = +IR sustains decaying current through R.',
      },
      {
        step: '2. Integrate from I(0) = I₀',
        formula: 'I(t) = I₀ e^(−t / τ),  τ = L / R',
        note: 'At t = τ, I(τ) = e⁻¹ I₀ ≈ 36.8% (~37%) of initial current I₀ (EK 13.5.A.3.iv).',
      },
      {
        step: '3. Integrate resistor power P = I²R',
        formula: 'E_th(∞) = ∫₀^∞ (I₀² R) e^(−2t/τ) dt = (I₀² R)(τ/2) = ½ L I₀²',
        note: 'Proves EK 13.5.A.1: total thermal dissipation equals the exact initial magnetic energy.',
      },
    ],
  },
  {
    id: 'compound_req',
    title: 'Compound Multi-Resistor LR Limits & R_eq',
    ekRef: 'LO 13.5.A, EK 13.5.A.4',
    targetFormula: 'τ_close = L / (R₃ + R₁∥R₂) · τ_open = L / (R₂ + R₃)',
    steps: [
      {
        step: '1. Switch closes at t = 0⁺ (L = open)',
        formula: 'I_L(0⁺) = 0  ⇒  I₁ = I₂ = ℰ / (R₁ + R₂),  V_L(0⁺) = ℰ R₂/(R₁+R₂)',
        note: 'Branch containing L carries zero initial current; V_L matches parallel branch voltage (13.5.A.4.i).',
      },
      {
        step: '2. Closing Thévenin resistance R_eq,close',
        formula: 'Zero battery ℰ → R₁ ∥ R₂ in series with R₃ ⇒ R_eq = R₃ + R₁R₂/(R₁+R₂)',
        note: 'Plug R_eq into τ_close = L / R_eq (EK 13.5.A.3.i).',
      },
      {
        step: '3. Steady state t ≫ τ (L = short wire)',
        formula: 'V_L(∞) = 0  ⇒  R_tot = R₁ + (R₂ ∥ R₃),  I_L(∞) = I_tot · R₂/(R₂+R₃)',
        note: 'Inductor has zero resistance once dI/dt = 0 (EK 13.5.A.4.iii).',
      },
      {
        step: '4. Switch re-opens (isolated inner loop)',
        formula: 'I_L(0⁺) = I_L(∞) flows through R₂ + R₃  ⇒  τ_open = L / (R₂ + R₃)',
        note: 'Current in R₂ reverses direction and decays with the new time constant τ_open!',
      },
    ],
  },
];

// ============================================================================
// SKILL 3.C — Claim & Justification Conceptual Checks (AP CED Topic 13.5)
// ============================================================================

export interface Skill3CQuestion135 {
  id: string;
  ekRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const SKILL_3C_QUESTIONS_135: Skill3CQuestion135[] = [
  {
    id: 'q-double-r-tau',
    ekRef: 'EK 13.5.A.3.i · 2.C',
    prompt:
      'In a series LR circuit energized by battery ℰ, resistance R is DOUBLED while L and ℰ stay constant. How do the time constant τ and the initial rate of current rise (dI/dt)|_{t=0} change?',
    choices: [
      'τ is HALVED (reaches steady state twice as fast, τ = L/R), while initial slope (dI/dt)|_0 = ℰ/L is UNCHANGED!',
      'τ DOUBLES just like an RC circuit, and initial slope halves.',
      'Both τ and initial slope are halved.',
      'τ stays constant while initial slope doubles.',
    ],
    correctIndex: 0,
    explanation:
      'Because τ = L/R, doubling R HALVES τ (opposite of RC!). At t = 0⁺, I = 0 so IR = 0 regardless of R, meaning (dI/dt)|_0 = ℰ/L is independent of R — the curve starts at the exact same slope and hits its halved ceiling ℰ/(2R) in half the time!',
  },
  {
    id: 'q-initial-vs-steady',
    ekRef: 'EK 13.5.A.4.i, iii',
    prompt:
      'An initially unenergized inductor L is connected in series with resistor R and battery ℰ when a switch closes at t = 0. What are (I, V_L) at t = 0⁺ and at steady state t ≫ τ?',
    choices: [
      'At t = 0⁺: I = 0, V_L = ℰ (acts like open switch). At t ≫ τ: I = ℰ/R, V_L = 0 (acts like ideal wire).',
      'At t = 0⁺: I = ℰ/R, V_L = 0. At t ≫ τ: I = 0, V_L = ℰ.',
      'At t = 0⁺: I = 0, V_L = 0. At t ≫ τ: I = ℰ/R, V_L = ℰ.',
      'V_L stays equal to ℰ at all times while current rises linearly.',
    ],
    correctIndex: 0,
    explanation:
      'At t = 0⁺, back-emf equals and opposes the applied voltage (V_L = ℰ, I = 0; 13.5.A.4.i). After t ≫ τ, dI/dt → 0 so V_L → 0 and the inductor behaves as a zero-resistance conducting wire (13.5.A.4.iii).',
  },
  {
    id: 'q-compound-reopen',
    ekRef: 'LO 13.5.A, EK 13.5.A.4',
    prompt:
      'In a compound circuit (battery + R₁ feeding parallel R₂ and branch R₃ + L), steady state is reached with current I_L flowing downward through L. The main switch next to the battery is suddenly OPENED. What happens to the current through R₂ immediately after opening?',
    choices: [
      'It immediately equals I_L flowing UPWARD (reversed direction!), and decays exponentially with τ = L/(R₂ + R₃).',
      'It drops instantaneously to zero because the battery is disconnected.',
      'It stays downward at its steady-state value I₂ and decays with τ = L/R₂.',
      'It jumps to infinity because the inductor is now open-circuited.',
    ],
    correctIndex: 0,
    explanation:
      'Current in an inductor cannot change instantaneously. When the trunk opens, I_L must circulate through the closed inner loop of R₃ and R₂ in series — reversing current direction in R₂ and decaying with R_eq = R₂ + R₃.',
  },
  {
    id: 'q-63-37-percent',
    ekRef: 'EK 13.5.A.3.iii–iv',
    prompt:
      'An LR circuit has L = 300 mH and R = 6 Ω (τ = 50 ms). Starting from I = 0 with a 12 V battery (I_max = 2.0 A), roughly what is the inductor current at t = 50 ms, and what fraction of I_max remains if it later decays for 50 ms?',
    choices: [
      'Rising at t = τ: ~1.26 A (~63% of 2.0 A). Decaying at t = τ: ~0.74 A (~37% of 2.0 A).',
      'Rising at t = τ: 1.00 A (50%). Decaying at t = τ: 1.00 A (50%).',
      'Rising at t = τ: 2.00 A (100%). Decaying at t = τ: 0.00 A (0%).',
      'Rising at t = τ: ~0.74 A (37%). Decaying at t = τ: ~1.26 A (63%).',
    ],
    correctIndex: 0,
    explanation:
      'By EK 13.5.A.3.iii–iv, at t = τ an energizing inductor reaches (1 − e⁻¹) ≈ 63.2% of I_max (~1.26 A), whereas a decaying inductor retains e⁻¹ ≈ 36.8% (~0.74 A).',
  },
  {
    id: 'q-energy-at-tau',
    ekRef: 'EK 13.5.A.1, 13.5.A.4.ii',
    prompt:
      'During LR decay through resistor R from initial current I₀, at t = τ the current has fallen to e⁻¹ I₀ (≈ 37%). What fraction of the INITIAL stored magnetic energy U₀ = ½LI₀² remains in the inductor at t = τ?',
    choices: [
      'e⁻² ≈ 13.5% (because U_L = ½LI² scales quadratically with I, so energy decays twice as fast as current!).',
      'e⁻¹ ≈ 36.8% (the exact same fraction as current).',
      '1 − e⁻¹ ≈ 63.2%.',
      '50% because half the energy has become heat.',
    ],
    correctIndex: 0,
    explanation:
      'Since U_L(t) = ½ L [I₀ e^(−t/τ)]² = U₀ e^(−2t/τ), at t = τ the remaining magnetic energy is e⁻² U₀ ≈ 13.5%, meaning ~86.5% has already been dissipated as heat in R!',
  },
];
