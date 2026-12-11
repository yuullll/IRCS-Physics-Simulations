/**
 * AP Physics C: Electricity & Magnetism — Unit 13, Topic 13.4
 * Inductance (CED Pages 105–106)
 *
 * Pure deterministic physics engine (zero React / Three.js dependencies):
 *  - LO 13.4.A: Describe the physical and electrical properties of an inductor
 *  - EK 13.4.A.1.i–iii: Geometry-dependent solenoid inductance L_sol = μ_core N² A / ℓ (straight wire ≈ 0)
 *  - EK 13.4.A.2 & 13.4.A.2.i–ii: Stored magnetic energy U_L = ½ L I² transferred conservatively to a resistor or capacitor
 *  - EK 13.4.A.3: Self-induced emf ℰ_i = -L (dI/dt) opposing changes in current
 *  - Suggested AP Skills: 1.C, 2.A, 2.C, 3.B
 */

export const MU_0 = 4 * Math.PI * 1e-7; // T·m/A

export type Induct134Mode =
  | 'solenoid_builder'
  | 'back_emf_lab'
  | 'energy_resistor'
  | 'energy_capacitor';

export type CoreMaterialId = 'air' | 'aluminum' | 'ferrite' | 'iron';
export type CurrentWaveformId = 'trapezoid' | 'sinusoidal' | 'switch_off';

export const CORE_MATERIALS: Record<
  CoreMaterialId,
  { label: string; muRel: number; colorHex: string; threeColor: number; description: string }
> = {
  air: {
    label: 'Air / Vacuum',
    muRel: 1,
    colorHex: '#38bdf8',
    threeColor: 0x38bdf8,
    description: 'μ_core = μ₀ (baseline non-magnetic core)',
  },
  aluminum: {
    label: 'Aluminum (Para)',
    muRel: 1.00002,
    colorHex: '#cbd5e1',
    threeColor: 0x94a3b8,
    description: 'μ_core ≈ 1.00002 μ₀ (weak paramagnetic, negligible boost)',
  },
  ferrite: {
    label: 'Ferrite Core',
    muRel: 40,
    colorHex: '#a78bfa',
    threeColor: 0x6d28d9,
    description: 'μ_core = 40 μ₀ (boosts L_sol and stored B-field energy 40×)',
  },
  iron: {
    label: 'Soft Iron Core',
    muRel: 200,
    colorHex: '#f59e0b',
    threeColor: 0x78716c,
    description: 'μ_core = 200 μ₀ (strong ferromagnetic enhancement)',
  },
};

export interface Induct134Params {
  mode: Induct134Mode;
  isPlaying: boolean;
  simTimeSec: number;

  // Mode 1: Solenoid Builder (13.4.A.1.i–iii)
  turnsN: number; // 50 to 600 turns
  lengthCm: number; // ℓ: 5 to 30 cm
  radiusCm: number; // r: 1.5 to 6.0 cm (A = π r²)
  coreMaterial: CoreMaterialId;
  builderCurrentA: number; // 0 to 10 A (shows L is independent of I while U_L = ½LI² scales as I²!)
  compareStraightWire: boolean;

  // Mode 2: Self-Induced EMF ℰ_i = -L dI/dt (13.4.A.3)
  waveform: CurrentWaveformId;
  inductanceMH: number; // 10 to 500 mH
  peakCurrentA: number; // 1 to 12 A
  periodSec: number; // 2 to 8 s

  // Mode 3: Energy Dissipation Through Resistor (13.4.A.2.i–ii)
  dischargeL_mH: number; // 20 to 400 mH
  dischargeR_Ohm: number; // 0.5 to 12 Ω
  dischargeI0_A: number; // 1 to 10 A

  // Mode 4: Energy Charging a Capacitor — LC Exchange (13.4.A.2.i–ii)
  lcInductance_mH: number; // 20 to 400 mH
  lcCapacitance_uF: number; // 50 to 1000 μF
  lcI0_A: number; // 1 to 10 A

  // Visual overlays
  showFieldLines: boolean;
  showEnergyTowers: boolean;
}

export const DEFAULT_INDUCT134_PARAMS: Induct134Params = {
  mode: 'solenoid_builder',
  isPlaying: true,
  simTimeSec: 0.6,

  turnsN: 250,
  lengthCm: 15,
  radiusCm: 3.5,
  coreMaterial: 'ferrite',
  builderCurrentA: 4.0,
  compareStraightWire: true,

  waveform: 'trapezoid',
  inductanceMH: 120,
  peakCurrentA: 6.0,
  periodSec: 4.0,

  dischargeL_mH: 180,
  dischargeR_Ohm: 2.0,
  dischargeI0_A: 6.0,

  lcInductance_mH: 150,
  lcCapacitance_uF: 400,
  lcI0_A: 5.0,

  showFieldLines: true,
  showEnergyTowers: true,
};

export interface SolenoidBuilderResult {
  muCore: number;
  muRel: number;
  areaM2: number;
  volumeM3: number;
  turnDensityPerM: number;
  inductanceMH: number; // L_sol in mH
  inductanceH: number;
  bInsideMT: number; // μ_core n I in mT
  energyStoredMJ: number; // U_L = ½ L I² in mJ
  energyDensityJPerM3: number; // u_B = B² / (2 μ_core)
  energyFromDensityMJ: number; // u_B * Volume in mJ (matches ½ L I² identically!)
  parabolaCurve: { iA: number; uMJ: number }[];
}

export interface BackEmfSample {
  tSec: number;
  iA: number;
  dIdtAPerS: number;
  emfV: number;
  uMJ: number;
}

export interface BackEmfLabResult {
  tSec: number;
  iNowA: number;
  dIdtNowAPerS: number;
  emfNowV: number; // ℰ_i = -L dI/dt
  uNowMJ: number;
  trend: 'rising' | 'steady' | 'falling';
  polarityLabel: string;
  timeSeries: BackEmfSample[];
}

export interface EnergyResistorSample {
  tSec: number;
  iA: number;
  uLMJ: number;
  eThermalMJ: number;
  powerW: number;
}

export interface EnergyResistorResult {
  tSec: number;
  tauSec: number; // L / R
  iNowA: number;
  emfInductorV: number; // +I R maintaining current
  u0MJ: number;
  uLNowMJ: number;
  eThermalNowMJ: number;
  powerNowW: number;
  conservationCheckMJ: number;
  curve: EnergyResistorSample[];
}

export interface EnergyCapacitorSample {
  tSec: number;
  iA: number;
  qMilliC: number;
  vCapV: number;
  uLMJ: number;
  uCMJ: number;
}

export interface EnergyCapacitorResult {
  tSec: number;
  omega0RadS: number; // 1 / √(LC)
  periodSec: number; // 2π √(LC)
  iNowA: number;
  qNowMilliC: number;
  qMaxMilliC: number;
  vCapNowV: number;
  vCapMaxV: number; // I_0 √(L/C)
  uTotalMJ: number;
  uLNowMJ: number;
  uCNowMJ: number;
  phaseLabel: string;
  curve: EnergyCapacitorSample[];
}

export interface Induct134State {
  mode: Induct134Mode;
  solenoid: SolenoidBuilderResult;
  backEmf: BackEmfLabResult;
  resistorTransfer: EnergyResistorResult;
  capacitorTransfer: EnergyCapacitorResult;
  activeEkBadge: string;
  activeInsight: string;
}

export function cleanZero(v: number): number {
  return Math.abs(v) < 1e-11 ? 0 : v;
}

export function computeSolenoidBuilder(params: Induct134Params): SolenoidBuilderResult {
  const mat = CORE_MATERIALS[params.coreMaterial];
  const muCore = mat.muRel * MU_0;
  const N = Math.max(10, Math.round(params.turnsN));
  const lM = Math.max(0.02, params.lengthCm * 0.01);
  const rM = Math.max(0.005, params.radiusCm * 0.01);
  const areaM2 = Math.PI * rM * rM;
  const volumeM3 = areaM2 * lM;
  const turnDensityPerM = N / lM;

  // L_sol = μ_core N² A / ℓ
  const inductanceH = (muCore * N * N * areaM2) / lM;
  const inductanceMH = cleanZero(inductanceH * 1e3);

  const I = Math.max(0, params.builderCurrentA);
  const bInsideT = muCore * turnDensityPerM * I;
  const bInsideMT = cleanZero(bInsideT * 1e3);

  // U_L = ½ L I²
  const energyStoredJ = 0.5 * inductanceH * I * I;
  const energyStoredMJ = cleanZero(energyStoredJ * 1e3);

  // Magnetic energy density u_B = B² / (2 μ_core); u_B * Vol ≡ ½ L I²
  const energyDensityJPerM3 = cleanZero((bInsideT * bInsideT) / (2 * muCore));
  const energyFromDensityMJ = cleanZero(energyDensityJPerM3 * volumeM3 * 1e3);

  const parabolaCurve: { iA: number; uMJ: number }[] = [];
  for (let k = 0; k <= 40; k++) {
    const iVal = (k / 40) * 10;
    parabolaCurve.push({
      iA: Number(iVal.toFixed(2)),
      uMJ: cleanZero(0.5 * inductanceH * iVal * iVal * 1e3),
    });
  }

  return {
    muCore,
    muRel: mat.muRel,
    areaM2,
    volumeM3,
    turnDensityPerM: cleanZero(turnDensityPerM),
    inductanceMH,
    inductanceH,
    bInsideMT,
    energyStoredMJ,
    energyDensityJPerM3,
    energyFromDensityMJ,
    parabolaCurve,
  };
}

export function evaluateCurrentWaveform(
  waveform: CurrentWaveformId,
  tSec: number,
  peakA: number,
  periodSec: number
): { iA: number; dIdtAPerS: number } {
  const T = Math.max(1.0, periodSec);
  const tMod = ((tSec % T) + T) % T;

  if (waveform === 'trapezoid') {
    const t1 = 0.35 * T;
    const t2 = 0.65 * T;
    const t3 = 0.85 * T; // faster drop -> 1.75× larger opposing kick!
    if (tMod < t1) {
      const slope = peakA / t1;
      return { iA: cleanZero(slope * tMod), dIdtAPerS: cleanZero(slope) };
    }
    if (tMod < t2) {
      return { iA: cleanZero(peakA), dIdtAPerS: 0 };
    }
    if (tMod < t3) {
      const slope = -peakA / (t3 - t2);
      return { iA: cleanZero(peakA + slope * (tMod - t2)), dIdtAPerS: cleanZero(slope) };
    }
    return { iA: 0, dIdtAPerS: 0 };
  }

  if (waveform === 'sinusoidal') {
    const omega = (2 * Math.PI) / T;
    return {
      iA: cleanZero(peakA * Math.sin(omega * tMod)),
      dIdtAPerS: cleanZero(peakA * omega * Math.cos(omega * tMod)),
    };
  }

  // switch_off: steady current until 0.4T, then rapid exponential turn-off with short tau = 0.12T!
  const tOpen = 0.4 * T;
  const tau = 0.12 * T;
  if (tMod < tOpen) {
    return { iA: cleanZero(peakA), dIdtAPerS: 0 };
  }
  const decay = Math.exp(-(tMod - tOpen) / tau);
  return {
    iA: cleanZero(peakA * decay),
    dIdtAPerS: cleanZero((-peakA / tau) * decay),
  };
}

export function computeBackEmfLab(params: Induct134Params): BackEmfLabResult {
  const L_H = params.inductanceMH * 1e-3;
  const T = Math.max(1.0, params.periodSec);
  const tSec = ((params.simTimeSec % T) + T) % T;
  const { iA, dIdtAPerS } = evaluateCurrentWaveform(params.waveform, tSec, params.peakCurrentA, T);
  const emfNowV = cleanZero(-L_H * dIdtAPerS);
  const uNowMJ = cleanZero(0.5 * L_H * iA * iA * 1e3);

  const trend: 'rising' | 'steady' | 'falling' =
    Math.abs(dIdtAPerS) < 1e-3 ? 'steady' : dIdtAPerS > 0 ? 'rising' : 'falling';

  const polarityLabel =
    trend === 'steady'
      ? 'dI/dt = 0 → ℰ_i = 0 V (Acts like ideal wire!)'
      : trend === 'rising'
      ? 'Current RISING → Back-EMF opposes entry (V_in > V_out, ℰ_i < 0)'
      : 'Current FALLING → Forward Kick sustains flow (V_out > V_in, ℰ_i > 0)';

  const timeSeries: BackEmfSample[] = [];
  for (let k = 0; k <= 80; k++) {
    const t = (k / 80) * T;
    const w = evaluateCurrentWaveform(params.waveform, t, params.peakCurrentA, T);
    timeSeries.push({
      tSec: Number(t.toFixed(3)),
      iA: w.iA,
      dIdtAPerS: w.dIdtAPerS,
      emfV: cleanZero(-L_H * w.dIdtAPerS),
      uMJ: cleanZero(0.5 * L_H * w.iA * w.iA * 1e3),
    });
  }

  return {
    tSec,
    iNowA: iA,
    dIdtNowAPerS: dIdtAPerS,
    emfNowV,
    uNowMJ,
    trend,
    polarityLabel,
    timeSeries,
  };
}

export function computeEnergyResistor(params: Induct134Params): EnergyResistorResult {
  const L_H = Math.max(0.005, params.dischargeL_mH * 1e-3);
  const R = Math.max(0.2, params.dischargeR_Ohm);
  const I0 = Math.max(0.5, params.dischargeI0_A);

  const tauSec = L_H / R;
  const tSpan = Math.max(0.15, 4.5 * tauSec);
  // Map simulation clock cleanly onto [0, tSpan]
  const tSec = ((params.simTimeSec * (tSpan / 5.0)) % tSpan + tSpan) % tSpan;

  const expI = Math.exp(-tSec / tauSec);
  const iNowA = cleanZero(I0 * expI);
  const emfInductorV = cleanZero(iNowA * R);
  const u0J = 0.5 * L_H * I0 * I0;
  const uLNowJ = 0.5 * L_H * iNowA * iNowA;
  const eThermalJ = u0J - uLNowJ;
  const powerNowW = cleanZero(iNowA * iNowA * R);

  const curve: EnergyResistorSample[] = [];
  for (let k = 0; k <= 60; k++) {
    const t = (k / 60) * tSpan;
    const iVal = I0 * Math.exp(-t / tauSec);
    const uVal = 0.5 * L_H * iVal * iVal;
    curve.push({
      tSec: Number(t.toFixed(4)),
      iA: cleanZero(iVal),
      uLMJ: cleanZero(uVal * 1e3),
      eThermalMJ: cleanZero((u0J - uVal) * 1e3),
      powerW: cleanZero(iVal * iVal * R),
    });
  }

  return {
    tSec,
    tauSec: cleanZero(tauSec),
    iNowA,
    emfInductorV,
    u0MJ: cleanZero(u0J * 1e3),
    uLNowMJ: cleanZero(uLNowJ * 1e3),
    eThermalNowMJ: cleanZero(eThermalJ * 1e3),
    powerNowW,
    conservationCheckMJ: cleanZero((uLNowJ + eThermalJ) * 1e3),
    curve,
  };
}

export function computeEnergyCapacitor(params: Induct134Params): EnergyCapacitorResult {
  const L_H = Math.max(0.005, params.lcInductance_mH * 1e-3);
  const C_F = Math.max(1e-6, params.lcCapacitance_uF * 1e-6);
  const I0 = Math.max(0.5, params.lcI0_A);

  const omega0RadS = 1 / Math.sqrt(L_H * C_F);
  const periodSec = (2 * Math.PI) / omega0RadS;
  // Visually display 1 full LC oscillation over 6 seconds of screen time while reporting true physical period!
  const phaseRad = ((params.simTimeSec * ((2 * Math.PI) / 6.0)) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const tSec = (phaseRad / (2 * Math.PI)) * periodSec;

  const qMaxC = I0 * Math.sqrt(L_H * C_F);
  const vCapMaxV = I0 * Math.sqrt(L_H / C_F);
  const iNowA = cleanZero(I0 * Math.cos(phaseRad));
  const qNowC = cleanZero(qMaxC * Math.sin(phaseRad));
  const vCapNowV = cleanZero(qNowC / C_F);

  const uTotalJ = 0.5 * L_H * I0 * I0;
  const uLNowJ = 0.5 * L_H * iNowA * iNowA;
  const uCNowJ = (qNowC * qNowC) / (2 * C_F);

  const deg = (phaseRad * 180) / Math.PI;
  const phaseLabel =
    deg < 90
      ? 'Quarter 1: Inductor B-field energy → Charging Capacitor (+Q)'
      : deg < 180
      ? 'Quarter 2: Capacitor E-field energy → Reversing Inductor Current (−I)'
      : deg < 270
      ? 'Quarter 3: Inductor B-field energy → Charging Capacitor (−Q)'
      : 'Quarter 4: Capacitor E-field energy → Restoring Inductor Current (+I)';

  const curve: EnergyCapacitorSample[] = [];
  for (let k = 0; k <= 72; k++) {
    const ph = (k / 72) * 2 * Math.PI;
    const t = (k / 72) * periodSec;
    const iVal = I0 * Math.cos(ph);
    const qVal = qMaxC * Math.sin(ph);
    curve.push({
      tSec: Number(t.toFixed(5)),
      iA: cleanZero(iVal),
      qMilliC: cleanZero(qVal * 1e3),
      vCapV: cleanZero(qVal / C_F),
      uLMJ: cleanZero(0.5 * L_H * iVal * iVal * 1e3),
      uCMJ: cleanZero(((qVal * qVal) / (2 * C_F)) * 1e3),
    });
  }

  return {
    tSec,
    omega0RadS: cleanZero(omega0RadS),
    periodSec: cleanZero(periodSec),
    iNowA,
    qNowMilliC: cleanZero(qNowC * 1e3),
    qMaxMilliC: cleanZero(qMaxC * 1e3),
    vCapNowV,
    vCapMaxV: cleanZero(vCapMaxV),
    uTotalMJ: cleanZero(uTotalJ * 1e3),
    uLNowMJ: cleanZero(uLNowJ * 1e3),
    uCNowMJ: cleanZero(uCNowJ * 1e3),
    phaseLabel,
    curve,
  };
}

export function computeInduct134State(params: Induct134Params): Induct134State {
  const solenoid = computeSolenoidBuilder(params);
  const backEmf = computeBackEmfLab(params);
  const resistorTransfer = computeEnergyResistor(params);
  const capacitorTransfer = computeEnergyCapacitor(params);

  let activeEkBadge = '13.4.A.1.iii';
  let activeInsight = '';

  if (params.mode === 'solenoid_builder') {
    activeEkBadge = '13.4.A.1.i–iii · 13.4.A.2';
    activeInsight = `L_sol = μ_core N²A / ℓ = ${solenoid.inductanceMH.toFixed(2)} mH depends strictly on geometry & core (independent of I = ${params.builderCurrentA.toFixed(1)} A), while U_L = ½LI² = ${solenoid.energyStoredMJ.toFixed(2)} mJ ≡ u_B·Vol.`;
  } else if (params.mode === 'back_emf_lab') {
    activeEkBadge = '13.4.A.3 · ℰ_i = −L dI/dt';
    activeInsight = `${backEmf.polarityLabel} — At dI/dt = ${backEmf.dIdtNowAPerS.toFixed(2)} A/s, ℰ_i = ${backEmf.emfNowV.toFixed(2)} V.`;
  } else if (params.mode === 'energy_resistor') {
    activeEkBadge = '13.4.A.2.i–ii · RL Heat';
    activeInsight = `Inductor magnetic energy U_L(t) = ${resistorTransfer.uLNowMJ.toFixed(2)} mJ drains into resistor Joule heat E_th(t) = ${resistorTransfer.eThermalNowMJ.toFixed(2)} mJ with strict conservation U_L + E_th ≡ ${resistorTransfer.u0MJ.toFixed(2)} mJ!`;
  } else {
    activeEkBadge = '13.4.A.2.i–ii · LC Transfer';
    activeInsight = `${capacitorTransfer.phaseLabel} — Peak capacitor voltage V_max = I₀√(L/C) = ${capacitorTransfer.vCapMaxV.toFixed(1)} V; U_L + U_C ≡ ${capacitorTransfer.uTotalMJ.toFixed(2)} mJ!`;
  }

  return {
    mode: params.mode,
    solenoid,
    backEmf,
    resistorTransfer,
    capacitorTransfer,
    activeEkBadge,
    activeInsight,
  };
}

// ============================================================================
// SKILL 2.A — Symbolic Derivations (AP CED Topic 13.4)
// ============================================================================

export interface DerivationStep134 {
  step: string;
  formula: string;
  note: string;
}

export interface DerivationItem134 {
  id: string;
  title: string;
  ekRef: string;
  targetFormula: string;
  steps: DerivationStep134[];
}

export const DERIVATIONS_134: DerivationItem134[] = [
  {
    id: 'solenoid_L',
    title: 'Solenoid Inductance L_sol',
    ekRef: 'EK 13.4.A.1.iii',
    targetFormula: 'L_sol = μ_core N² A / ℓ',
    steps: [
      {
        step: '1. Solenoid field from Ampère’s law',
        formula: 'B = μ_core n I = μ_core (N / ℓ) I',
        note: 'Core material replaces μ₀ with μ_core = μ_r μ₀ inside the long solenoid.',
      },
      {
        step: '2. Magnetic flux per turn',
        formula: 'Φ_B = B A = μ_core (N / ℓ) A I',
        note: 'Field is uniform and perpendicular to cross-sectional area A = πr².',
      },
      {
        step: '3. Total flux linkage for N turns',
        formula: 'N Φ_B = (μ_core N² A / ℓ) I',
        note: 'All N windings link the same flux Φ_B, producing the quadratic N² dependence.',
      },
      {
        step: '4. Apply definition L = N Φ_B / I',
        formula: 'L_sol = μ_core N² A / ℓ',
        note: 'Current I cancels identically — inductance depends ONLY on geometry and core permeability!',
      },
    ],
  },
  {
    id: 'self_emf',
    title: 'Self-Induced EMF ℰ_i = −L dI/dt',
    ekRef: 'EK 13.4.A.3',
    targetFormula: 'ℰ_i = −L (dI / dt)',
    steps: [
      {
        step: '1. Start from Faraday’s law on N turns',
        formula: 'ℰ_i = −N (dΦ_B / dt) = −d(N Φ_B) / dt',
        note: 'Changing current changes the inductor’s own internal magnetic flux.',
      },
      {
        step: '2. Substitute flux linkage N Φ_B = L I',
        formula: 'ℰ_i = −d(L I) / dt',
        note: 'For a rigid inductor with fixed core, inductance L is constant in time.',
      },
      {
        step: '3. Pull constant L outside derivative',
        formula: 'ℰ_i = −L (dI / dt)',
        note: 'The minus sign encodes Lenz’s law: ℰ_i opposes rises in I and tries to sustain drops in I.',
      },
    ],
  },
  {
    id: 'stored_energy',
    title: 'Stored Magnetic Energy U_L = ½ L I²',
    ekRef: 'EK 13.4.A.2',
    targetFormula: 'U_L = ½ L I²  (≡ u_B · Vol)',
    steps: [
      {
        step: '1. Instantaneous power supplied against back-emf',
        formula: 'P = |ℰ_i| I = (L dI/dt) I = dU_L / dt',
        note: 'External source does work against the opposing self-induced emf to build the magnetic field.',
      },
      {
        step: '2. Separate variables & integrate from 0 to I',
        formula: 'U_L = ∫₀ᴵ L I′ dI′ = ½ L I²',
        note: 'Energy scales quadratically with current I, exactly analogous to kinetic energy ½mv²!',
      },
      {
        step: '3. Connect to field energy density u_B',
        formula: '½ (μ_core N² A / ℓ) (B ℓ / (μ_core N))² = [B² / (2 μ_core)] (A ℓ)',
        note: 'Confirms the energy physically resides inside the magnetic field volume Aℓ.',
      },
    ],
  },
  {
    id: 'lc_conservation',
    title: 'Inductor-to-Capacitor Energy Conservation',
    ekRef: 'EK 13.4.A.2.i–ii',
    targetFormula: '½ L I₀² = ½ C V_max² ⇒ V_max = I₀ √(L / C)',
    steps: [
      {
        step: '1. Initial energy (all magnetic)',
        formula: 'E_initial = U_L,max + 0 = ½ L I₀²',
        note: 'At t = 0, current is maximum I₀ and capacitor is uncharged (q = 0).',
      },
      {
        step: '2. Quarter-cycle later (all electric)',
        formula: 'E_final = 0 + U_C,max = ½ C V_max² = Q_max² / (2C)',
        note: 'Current drops to 0 precisely when capacitor reaches maximum charge Q_max.',
      },
      {
        step: '3. Apply conservation of energy',
        formula: '½ L I₀² = ½ C V_max²  ⇒  V_max = I₀ √(L / C)',
        note: 'In an ideal resistanceless LC loop, energy oscillates indefinitely with U_L + U_C ≡ constant.',
      },
    ],
  },
];

// ============================================================================
// SKILL 3.B — Claim-Making Conceptual Checks (AP CED Topic 13.4)
// ============================================================================

export interface Skill3BQuestion134 {
  id: string;
  ekRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const SKILL_3B_QUESTIONS_134: Skill3BQuestion134[] = [
  {
    id: 'q-stretch-solenoid',
    ekRef: 'EK 13.4.A.1.iii · 2.C',
    prompt:
      'A solenoid has total turns N, length ℓ, and radius r. If the SAME wire is rewound into a solenoid with DOUBLE the turns (2N) in the SAME length ℓ and SAME radius r, how does L_sol change?',
    choices: [
      'L_sol QUADRUPLES (4L) because L_sol = μ_core N² A / ℓ scales quadratically with N.',
      'L_sol DOUBLES (2L) because twice as many loops enclose flux.',
      'L_sol stays unchanged because the core volume Aℓ did not change.',
      'L_sol is HALVED because adjacent turns interfere.',
    ],
    correctIndex: 0,
    explanation:
      'Doubling N doubles B inside the solenoid (B ∝ N/ℓ) AND doubles the number of loops linking that flux (N Φ_B), yielding L_sol ∝ N² ⇒ 4L.',
  },
  {
    id: 'q-current-independence',
    ekRef: 'EK 13.4.A.1.i, 13.4.A.2',
    prompt:
      'The steady current flowing through an air-core solenoid is DOUBLED from I to 2I. What happens to its inductance L and its stored magnetic energy U_L?',
    choices: [
      'L stays UNCHANGED, while stored magnetic energy U_L = ½LI² QUADRUPLES (4 U_L).',
      'Both L and U_L double.',
      'L halves while U_L doubles.',
      'Both L and U_L quadruple.',
    ],
    correctIndex: 0,
    explanation:
      'Inductance L = μ_core N² A / ℓ is a purely physical/geometric property independent of current (13.4.A.1.i). Since U_L = ½ L I² (13.4.A.2), doubling I quadruples stored magnetic energy.',
  },
  {
    id: 'q-steady-emf',
    ekRef: 'EK 13.4.A.3',
    prompt:
      'A large steady DC current of 10 A flows continuously through an ideal 200 mH inductor (dI/dt = 0). What is the self-induced emf ℰ_i across the inductor?',
    choices: [
      '0 V, because ℰ_i = −L (dI/dt) is proportional to the RATE OF CHANGE of current, not I itself.',
      '2.0 V opposing the current, because L × I = 0.2 × 10.',
      '10 J of energy per coulomb continuously resisting flow.',
      'Infinite voltage because magnetic flux is maximum.',
    ],
    correctIndex: 0,
    explanation:
      'An inductor opposes CHANGES in current (13.4.A.1 & 13.4.A.3). When dI/dt = 0, ℰ_i = −L(0) = 0 V — an ideal inductor carrying steady DC acts like a zero-resistance wire while still storing U_L = ½LI² = 10 J!',
  },
  {
    id: 'q-switch-spark',
    ekRef: 'EK 13.4.A.2.i, 13.4.A.3',
    prompt:
      'Why does abruptly opening a switch connected in series with a heavily energized inductor produce a huge voltage spike across the switch contacts?',
    choices: [
      'Because |dI/dt| is enormous when current drops rapidly toward zero, inducing a huge forward emf ℰ_i = −L dI/dt to keep current flowing.',
      'Because the inductance L suddenly jumps to infinity when the switch opens.',
      'Because straight connecting wires store more energy than the solenoid.',
      'Because opening a switch reverses the core permeability μ_core.',
    ],
    correctIndex: 0,
    explanation:
      'By ℰ_i = −L(dI/dt), trying to force I to zero in a tiny Δt creates a massive negative dI/dt, producing a huge positive emf in the direction of the original current that drives a spark until U_L = ½LI² dissipates.',
  },
  {
    id: 'q-rl-heat-total',
    ekRef: 'EK 13.4.A.2.i–ii',
    prompt:
      'An inductor L carrying initial current I₀ is disconnected from its battery and discharges completely through resistor R. If R is DOUBLED to 2R, how does the TOTAL thermal energy dissipated in the resistor change?',
    choices: [
      'It stays IDENTICAL (= ½ L I₀²), though it dissipates in HALF the time constant (τ = L/(2R)).',
      'It DOUBLES because Joule power P = I²R is proportional to R.',
      'It is HALVED because decay happens twice as fast.',
      'It QUADRUPLES because voltage across R doubles.',
    ],
    correctIndex: 0,
    explanation:
      'By conservation of energy (13.4.A.2.ii), 100% of the initially stored magnetic energy U_L,0 = ½ L I₀² must convert into heat regardless of R. Doubling R simply cuts τ = L/R in half so the same total energy dissipates faster.',
  },
];
