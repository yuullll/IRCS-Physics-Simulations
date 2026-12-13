/**
 * AP Physics C: Electricity & Magnetism — Unit 13, Topic 13.2
 * Electromagnetic Induction (CED Pages 102–103)
 *
 * Pure deterministic physics engine (zero React / Three.js dependencies):
 *  - LO 13.2.A: Describe induced electric potential difference from changing magnetic flux
 *  - EK 13.2.A.1: Faraday’s law ℰ = -dΦ_B/dt = -d(B·A)/dt
 *  - EK 13.2.A.1.i: Constant area -> ℰ = -A_⊥ (dB/dt)
 *  - EK 13.2.A.1.ii: Constant field -> ℰ = -B (dA_⊥/dt) (motional rails & rotating AC coil)
 *  - EK 13.2.A.1.iii: Multi-turn solenoid / coil |ℰ_sol| = N |dΦ_B/dt|
 *  - EK 13.2.A.2.i–ii: Lenz’s law & right-hand rule (induced B opposes CHANGE in flux)
 *  - EK 13.2.A.3: Maxwell’s 3rd equation ℰ = ∮ E·dℓ = -dΦ_B/dt (induced nonconservative E field)
 *  - EK 13.2.A.4 & Boundary: c = 1/√(ε₀μ₀) EM wave speed (conceptual synthesis; derivation excluded)
 *  - Suggested AP Skills: 1.B, 2.A, 2.C, 3.A, 3.C
 */

export const MU_0 = 4 * Math.PI * 1e-7; // T·m/A
export const EPSILON_0 = 8.854187817e-12; // F/m
export const SPEED_OF_LIGHT = 1 / Math.sqrt(EPSILON_0 * MU_0); // 2.99792458e8 m/s

export type Induct132Mode =
  | 'changing_b_coil'
  | 'motional_rails'
  | 'induced_efield'
  | 'em_wave_maxwell';

export type BWaveformId = 'ramp_trapezoid' | 'sinusoidal' | 'exponential_decay';
export type MotionalSubModeId = 'sliding_bar' | 'ac_generator';

export interface Induct132Params {
  mode: Induct132Mode;
  isPlaying: boolean;
  simTimeSec: number; // 0 to 8 s continuous time cursor

  // Mode 1: Changing B(t) & Multi-Turn Coil (13.2.A.1.i, iii, 13.2.A.2)
  waveform: BWaveformId;
  peakFieldMT: number; // B_0: 20 to 200 mT (along +z / out of coil plane)
  coilTurnsN: number; // N: 1 to 60 turns
  coilRadiusCm: number; // R: 3 to 12 cm
  coilResistanceOhm: number; // R_Ω: 0.5 to 20 Ω
  waveformPeriodSec: number; // T or τ scale: 2 to 8 s

  // Mode 2: Motional Rails & Rotating Generator (13.2.A.1.ii)
  motionalSubMode: MotionalSubModeId;
  railFieldMT: number; // -200 to +200 mT (+ is out of plane ⊙, - is into plane ⊗)
  railLengthCm: number; // ℓ: 10 to 40 cm
  barVelocityMs: number; // v: -6 to +6 m/s
  railResistanceOhm: number; // 0.5 to 20 Ω
  genTurnsN: number; // 1 to 50 turns
  genOmegaRadS: number; // 1 to 10 rad/s

  // Mode 3: Maxwell’s 3rd Eq — Induced Circular E Field (13.2.A.3)
  solRegionRadiusCm: number; // R_reg: 3 to 9 cm
  dBdtTPerS: number; // -40 to +40 T/s (+ means B along +z is increasing)
  probeRadiusCm: number; // r: 0.5 to 15 cm

  // Mode 4: EM Wave & c = 1/√(ε₀μ₀) (13.2.A.4 & Boundary)
  waveFreqScale: number; // 0.5 to 2.5 visual frequency multiplier
  mediumIndexN: number; // 1.0 (vacuum) to 2.4 (diamond) conceptual dielectric speed v = c/n

  // Visual overlays
  showInducedB: boolean;
  showLenzArrows: boolean;
}

export const DEFAULT_INDUCT132_PARAMS: Induct132Params = {
  mode: 'changing_b_coil',
  isPlaying: true,
  simTimeSec: 0.8,

  waveform: 'ramp_trapezoid',
  peakFieldMT: 120,
  coilTurnsN: 20,
  coilRadiusCm: 7.0,
  coilResistanceOhm: 2.0,
  waveformPeriodSec: 4.0,

  motionalSubMode: 'sliding_bar',
  railFieldMT: -120, // into plane ⊗ (classic textbook diagram!)
  railLengthCm: 25,
  barVelocityMs: 3.0,
  railResistanceOhm: 2.0,
  genTurnsN: 25,
  genOmegaRadS: 3.0,

  solRegionRadiusCm: 6.0,
  dBdtTPerS: 15.0,
  probeRadiusCm: 4.0,

  waveFreqScale: 1.0,
  mediumIndexN: 1.0,

  showInducedB: true,
  showLenzArrows: true,
};

export interface TimeSeriesSample {
  tSec: number;
  bMT: number;
  fluxMilliWb: number;
  emfMilliV: number;
  currentMilliA: number;
}

export interface ChangingBCoilResult {
  tSec: number;
  areaM2: number;
  bNowMT: number;
  dBdtMTPerS: number;
  fluxSingleMilliWb: number;
  emfMilliV: number; // signed ℰ = -N A dB/dt in mV
  currentMilliA: number; // signed I = ℰ / R in mA
  powerMilliW: number;
  fluxTrend: 'increasing' | 'steady' | 'decreasing';
  inducedBDir: '+z (⊙ Out)' | 'Zero' | '−z (⊗ In)';
  inducedCurrentDir: 'CCW (+)' | 'Zero' | 'CW (−)';
  lenzExplanation: string;
  timeSeries: TimeSeriesSample[];
}

export interface MotionalRailsResult {
  subMode: MotionalSubModeId;
  areaNowM2: number;
  dAdtM2PerS: number;
  barPosCm: number;
  genAngleDeg: number;
  fluxSingleMilliWb: number;
  emfMilliV: number;
  emfPeakMilliV: number;
  currentMilliA: number;
  brakingForceMilliN: number; // F_B = I l B opposing v (sliding bar)
  mechPowerMilliW: number;
  elecPowerMilliW: number;
  currentDirLabel: 'CCW (+)' | 'Zero' | 'CW (−)';
  timeSeries: TimeSeriesSample[];
}

export interface InducedEFieldResult {
  isInside: boolean;
  rMeters: number;
  rRegMeters: number;
  dPhiBdtMilliV: number; // dΦ_B/dt inside loop of radius r in mV (since 1 Wb/s = 1 V)
  emfAroundLoopMilliV: number; // -dΦ_B/dt in mV
  eFieldVPerM: number; // signed azimuthal E_φ in V/m (negative = CW when dB/dt > 0 along +z)
  ePeakAtEdgeVPerM: number; // peak |E| at r = R_reg
  circulationCheckMilliV: number; // E_φ * 2πr in mV (matches -dΦ_B/dt exactly!)
  eLoopDir: 'CW (−φ̂)' | 'Zero' | 'CCW (+φ̂)';
  radialProfile: { rCm: number; eMagVPerM: number }[];
}

export interface EmWaveMaxwellResult {
  cVacuumMs: number;
  vMediumMs: number;
  ratioToC: number;
  eToBRatioOhmsOrMs: number; // E_0 / B_0 = v
  wavelengthRelative: number;
}

export interface Induct132State {
  mode: Induct132Mode;
  changingB: ChangingBCoilResult;
  motional: MotionalRailsResult;
  inducedE: InducedEFieldResult;
  emWave: EmWaveMaxwellResult;
  activeEkBadge: string;
  activeInsight: string;
}

export function cleanZero(v: number): number {
  return Math.abs(v) < 1e-11 ? 0 : v;
}

/**
 * Evaluates B(t) in mT and dB/dt in mT/s for a given waveform over a 0..T periodic cycle.
 */
export function evaluateBWaveform(
  waveform: BWaveformId,
  tSec: number,
  peakMT: number,
  periodSec: number
): { bMT: number; dBdtMTPerS: number } {
  const T = Math.max(1.0, periodSec);
  const tMod = ((tSec % T) + T) % T;

  if (waveform === 'ramp_trapezoid') {
    // Classic AP Physics C piecewise trapezoid:
    // [0, 0.35T): linear rise 0 -> B0
    // [0.35T, 0.65T): flat plateau B = B0 (dB/dt = 0 -> ℰ = 0!)
    // [0.65T, 0.90T): steeper linear fall B0 -> 0
    // [0.90T, T): flat zero dwell
    const t1 = 0.35 * T;
    const t2 = 0.65 * T;
    const t3 = 0.90 * T;
    if (tMod < t1) {
      const slope = peakMT / t1;
      return { bMT: cleanZero(slope * tMod), dBdtMTPerS: cleanZero(slope) };
    }
    if (tMod < t2) {
      return { bMT: cleanZero(peakMT), dBdtMTPerS: 0 };
    }
    if (tMod < t3) {
      const slope = -peakMT / (t3 - t2);
      return { bMT: cleanZero(peakMT + slope * (tMod - t2)), dBdtMTPerS: cleanZero(slope) };
    }
    return { bMT: 0, dBdtMTPerS: 0 };
  }

  if (waveform === 'sinusoidal') {
    const omega = (2 * Math.PI) / T;
    return {
      bMT: cleanZero(peakMT * Math.sin(omega * tMod)),
      dBdtMTPerS: cleanZero(peakMT * omega * Math.cos(omega * tMod)),
    };
  }

  // exponential_decay: B(t) = B0 * exp(-t / tau), tau = T / 3.5
  const tau = T / 3.5;
  const decay = Math.exp(-tMod / tau);
  return {
    bMT: cleanZero(peakMT * decay),
    dBdtMTPerS: cleanZero((-peakMT / tau) * decay),
  };
}

export function computeChangingBCoil(params: Induct132Params): ChangingBCoilResult {
  const rM = params.coilRadiusCm * 0.01;
  const areaM2 = Math.PI * rM * rM;
  const N = Math.max(1, Math.round(params.coilTurnsN));
  const R = Math.max(0.2, params.coilResistanceOhm);
  const T = Math.max(1.0, params.waveformPeriodSec);

  const { bMT, dBdtMTPerS } = evaluateBWaveform(
    params.waveform,
    params.simTimeSec,
    params.peakFieldMT,
    T
  );

  // Φ_single = B * A; in mWb = (mT * 1e-3 T) * areaM2 * 1e3 = bMT * areaM2
  const fluxSingleMilliWb = cleanZero(bMT * areaM2);
  // ℰ = -N * A * dB/dt; in mV = -N * areaM2 * dBdtMTPerS (since 1 mT/s * 1 m² = 1 mV!)
  const emfMilliV = cleanZero(-N * areaM2 * dBdtMTPerS);
  const currentMilliA = cleanZero(emfMilliV / R);
  const powerMilliW = cleanZero((emfMilliV * currentMilliA) / 1000);

  const fluxTrend: 'increasing' | 'steady' | 'decreasing' =
    Math.abs(dBdtMTPerS) < 1e-3 ? 'steady' : dBdtMTPerS > 0 ? 'increasing' : 'decreasing';

  const inducedBDir: '+z (⊙ Out)' | 'Zero' | '−z (⊗ In)' =
    Math.abs(emfMilliV) < 1e-3 ? 'Zero' : emfMilliV > 0 ? '+z (⊙ Out)' : '−z (⊗ In)';

  const inducedCurrentDir: 'CCW (+)' | 'Zero' | 'CW (−)' =
    Math.abs(currentMilliA) < 1e-3 ? 'Zero' : currentMilliA > 0 ? 'CCW (+)' : 'CW (−)';

  const lenzExplanation =
    fluxTrend === 'steady'
      ? 'Flux is constant (dB/dt = 0) → ℰ = 0 and I_ind = 0 even though B may be large!'
      : fluxTrend === 'increasing'
      ? 'Outward +z flux is INCREASING (dΦ/dt > 0) → Lenz’s law induces CW current creating opposing −z (⊗) B_ind.'
      : 'Outward +z flux is DECREASING (dΦ/dt < 0) → Lenz’s law induces CCW current creating supporting +z (⊙) B_ind to oppose the drop!';

  // 80-point quantitative time series across one full period T
  const timeSeries: TimeSeriesSample[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = (i / 80) * T;
    const w = evaluateBWaveform(params.waveform, t, params.peakFieldMT, T);
    const fl = cleanZero(w.bMT * areaM2);
    const em = cleanZero(-N * areaM2 * w.dBdtMTPerS);
    const cur = cleanZero(em / R);
    timeSeries.push({
      tSec: Number(t.toFixed(3)),
      bMT: w.bMT,
      fluxMilliWb: fl,
      emfMilliV: em,
      currentMilliA: cur,
    });
  }

  return {
    tSec: ((params.simTimeSec % T) + T) % T,
    areaM2,
    bNowMT: bMT,
    dBdtMTPerS,
    fluxSingleMilliWb,
    emfMilliV,
    currentMilliA,
    powerMilliW,
    fluxTrend,
    inducedBDir,
    inducedCurrentDir,
    lenzExplanation,
    timeSeries,
  };
}

export function computeMotionalRails(params: Induct132Params): MotionalRailsResult {
  const bT = params.railFieldMT * 1e-3; // +z out of plane (⊙), -z into plane (⊗)
  const R = Math.max(0.2, params.railResistanceOhm);

  if (params.motionalSubMode === 'sliding_bar') {
    const lM = params.railLengthCm * 0.01;
    const v = params.barVelocityMs;
    // Bar oscillates visually or loops smoothly across 10..42 cm track; instantaneous physics uses constant v
    const spanCm = 32;
    const rawOffset = (((params.simTimeSec * Math.abs(v) * 18) % spanCm) + spanCm) % spanCm;
    const barPosCm = v >= 0 ? 8 + rawOffset : 40 - rawOffset;
    const areaNowM2 = lM * (barPosCm * 0.01);
    const dAdtM2PerS = cleanZero(lM * v);
    const fluxSingleMilliWb = cleanZero(bT * areaNowM2 * 1e3);

    // Φ_B = B_z * A(t) -> ℰ = -dΦ_B/dt = -B_z * l * v (positive ℰ drives CCW current)
    const emfV = cleanZero(-bT * lM * v);
    const emfMilliV = cleanZero(emfV * 1e3);
    const currentA = cleanZero(emfV / R);
    const currentMilliA = cleanZero(currentA * 1e3);

    // Braking force magnitude F_B = |I| * l * |B| = B^2 l^2 |v| / R (always opposes motion!)
    const brakingForceN = cleanZero(Math.abs(currentA) * lM * Math.abs(bT));
    const brakingForceMilliN = cleanZero(brakingForceN * 1e3);
    const mechPowerMilliW = cleanZero(brakingForceN * Math.abs(v) * 1e3);
    const elecPowerMilliW = cleanZero(currentA * currentA * R * 1e3);

    const currentDirLabel: 'CCW (+)' | 'Zero' | 'CW (−)' =
      Math.abs(currentMilliA) < 1e-3 ? 'Zero' : currentMilliA > 0 ? 'CCW (+)' : 'CW (−)';

    // Time series over 4 s for linear area growth
    const timeSeries: TimeSeriesSample[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * 4.0;
      const aT = Math.max(0.01, lM * (0.1 + 0.06 * t * Math.sign(v || 1)));
      timeSeries.push({
        tSec: Number(t.toFixed(2)),
        bMT: params.railFieldMT,
        fluxMilliWb: cleanZero(bT * aT * 1e3),
        emfMilliV,
        currentMilliA,
      });
    }

    return {
      subMode: 'sliding_bar',
      areaNowM2,
      dAdtM2PerS,
      barPosCm,
      genAngleDeg: 0,
      fluxSingleMilliWb,
      emfMilliV,
      emfPeakMilliV: Math.abs(emfMilliV),
      currentMilliA,
      brakingForceMilliN,
      mechPowerMilliW,
      elecPowerMilliW,
      currentDirLabel,
      timeSeries,
    };
  }

  // AC Generator: square coil of side lM spinning at omega in uniform field |B|
  const lM = params.railLengthCm * 0.01;
  const areaM2 = lM * lM;
  const N = Math.max(1, Math.round(params.genTurnsN));
  const omega = Math.max(0.5, params.genOmegaRadS);
  const bAbsT = Math.abs(bT);
  const theta = omega * params.simTimeSec;
  const genAngleDeg = cleanZero(((theta * 180) / Math.PI) % 360);

  // Φ_single(t) = B A cos(ωt), dA_⊥/dt = -A ω sin(ωt) -> ℰ(t) = N B A ω sin(ωt)
  const fluxSingleMilliWb = cleanZero(bAbsT * areaM2 * Math.cos(theta) * 1e3);
  const dAdtM2PerS = cleanZero(-areaM2 * omega * Math.sin(theta));
  const emfPeakV = N * bAbsT * areaM2 * omega;
  const emfV = cleanZero(emfPeakV * Math.sin(theta));
  const emfMilliV = cleanZero(emfV * 1e3);
  const currentA = cleanZero(emfV / R);
  const currentMilliA = cleanZero(currentA * 1e3);
  const elecPowerMilliW = cleanZero(currentA * currentA * R * 1e3);

  const currentDirLabel: 'CCW (+)' | 'Zero' | 'CW (−)' =
    Math.abs(currentMilliA) < 1e-3 ? 'Zero' : currentMilliA > 0 ? 'CCW (+)' : 'CW (−)';

  const T = (2 * Math.PI) / omega;
  const timeSeries: TimeSeriesSample[] = [];
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * T;
    const ph = omega * t;
    const em = cleanZero(emfPeakV * Math.sin(ph) * 1e3);
    timeSeries.push({
      tSec: Number(t.toFixed(3)),
      bMT: Math.abs(params.railFieldMT),
      fluxMilliWb: cleanZero(bAbsT * areaM2 * Math.cos(ph) * 1e3),
      emfMilliV: em,
      currentMilliA: cleanZero(em / R),
    });
  }

  return {
    subMode: 'ac_generator',
    areaNowM2: cleanZero(areaM2 * Math.cos(theta)),
    dAdtM2PerS,
    barPosCm: 0,
    genAngleDeg,
    fluxSingleMilliWb,
    emfMilliV,
    emfPeakMilliV: cleanZero(emfPeakV * 1e3),
    currentMilliA,
    brakingForceMilliN: 0,
    mechPowerMilliW: elecPowerMilliW,
    elecPowerMilliW,
    currentDirLabel,
    timeSeries,
  };
}

export function computeInducedEField(params: Induct132Params): InducedEFieldResult {
  const rRegM = Math.max(0.01, params.solRegionRadiusCm * 0.01);
  const rM = Math.max(0.005, params.probeRadiusCm * 0.01);
  const dBdt = params.dBdtTPerS; // T/s along +z
  const isInside = rM <= rRegM;

  const effRadiusM = Math.min(rM, rRegM);
  const dPhiBdtV = cleanZero(Math.PI * effRadiusM * effRadiusM * dBdt);
  const emfAroundLoopV = cleanZero(-dPhiBdtV);
  const eFieldVPerM = cleanZero(emfAroundLoopV / (2 * Math.PI * rM));
  const ePeakAtEdgeVPerM = cleanZero(0.5 * rRegM * Math.abs(dBdt));
  const circulationCheckMilliV = cleanZero(eFieldVPerM * 2 * Math.PI * rM * 1e3);

  const eLoopDir: 'CW (−φ̂)' | 'Zero' | 'CCW (+φ̂)' =
    Math.abs(eFieldVPerM) < 1e-6 ? 'Zero' : eFieldVPerM < 0 ? 'CW (−φ̂)' : 'CCW (+φ̂)';

  const radialProfile: { rCm: number; eMagVPerM: number }[] = [];
  for (let i = 0; i <= 60; i++) {
    const rc = (i / 60) * 15.0;
    const rm = rc * 0.01;
    let eMag = 0;
    if (rm > 1e-6) {
      eMag =
        rm <= rRegM
          ? 0.5 * rm * Math.abs(dBdt)
          : (rRegM * rRegM * Math.abs(dBdt)) / (2 * rm);
    }
    radialProfile.push({ rCm: Number(rc.toFixed(2)), eMagVPerM: cleanZero(eMag) });
  }

  return {
    isInside,
    rMeters: rM,
    rRegMeters: rRegM,
    dPhiBdtMilliV: cleanZero(dPhiBdtV * 1e3),
    emfAroundLoopMilliV: cleanZero(emfAroundLoopV * 1e3),
    eFieldVPerM,
    ePeakAtEdgeVPerM,
    circulationCheckMilliV,
    eLoopDir,
    radialProfile,
  };
}

export function computeEmWaveMaxwell(params: Induct132Params): EmWaveMaxwellResult {
  const n = Math.max(1.0, params.mediumIndexN);
  const vMediumMs = SPEED_OF_LIGHT / n;
  return {
    cVacuumMs: SPEED_OF_LIGHT,
    vMediumMs,
    ratioToC: cleanZero(1 / n),
    eToBRatioOhmsOrMs: vMediumMs,
    wavelengthRelative: cleanZero(1 / (params.waveFreqScale * n)),
  };
}

export function computeInduct132State(params: Induct132Params): Induct132State {
  const changingB = computeChangingBCoil(params);
  const motional = computeMotionalRails(params);
  const inducedE = computeInducedEField(params);
  const emWave = computeEmWaveMaxwell(params);

  let activeEkBadge = '13.2.A.1';
  let activeInsight = '';

  if (params.mode === 'changing_b_coil') {
    activeEkBadge = '13.2.A.1.i,iii · 13.2.A.2';
    activeInsight = `${changingB.lenzExplanation} (N = ${params.coilTurnsN}: ℰ = ${changingB.emfMilliV.toFixed(2)} mV, I = ${changingB.currentMilliA.toFixed(2)} mA)`;
  } else if (params.mode === 'motional_rails') {
    activeEkBadge = '13.2.A.1.ii · 13.2.A.2';
    activeInsight =
      motional.subMode === 'sliding_bar'
        ? `Sliding rod sweeps dA/dt = ℓv = ${motional.dAdtM2PerS.toFixed(3)} m²/s → |ℰ| = Bℓ|v| = ${Math.abs(motional.emfMilliV).toFixed(1)} mV; magnetic braking F_B = ${motional.brakingForceMilliN.toFixed(2)} mN converts P_mech = ${motional.mechPowerMilliW.toFixed(2)} mW identically into Joule heat P_elec = ${motional.elecPowerMilliW.toFixed(2)} mW!`
        : `Spinning AC coil at ω = ${params.genOmegaRadS.toFixed(1)} rad/s reaches peak |ℰ_max| = NBAω = ${motional.emfPeakMilliV.toFixed(1)} mV precisely when Φ_B crosses zero (θ = 90°, 270°)!`;
  } else if (params.mode === 'induced_efield') {
    activeEkBadge = '13.2.A.3 · Maxwell #3';
    activeInsight = inducedE.isInside
      ? `Inside solenoid (r = ${params.probeRadiusCm.toFixed(1)} cm ≤ R = ${params.solRegionRadiusCm.toFixed(1)} cm): non-conservative circular E_ind = (r/2)|dB/dt| = ${Math.abs(inducedE.eFieldVPerM).toFixed(3)} V/m (${inducedE.eLoopDir}).`
      : `Outside solenoid (r > R, where B = 0!): changing enclosed flux STILL induces curly E_ind = R²|dB/dt|/(2r) = ${Math.abs(inducedE.eFieldVPerM).toFixed(3)} V/m with ∮ \\vec{E}·d\\vec{ℓ} = ${inducedE.circulationCheckMilliV.toFixed(2)} mV!`;
  } else {
    activeEkBadge = '13.2.A.4 · Boundary';
    activeInsight = `Coupling Faraday’s Law (changing \\vec{B} → \\vec{E}) with Ampère–Maxwell (changing \\vec{E} → \\vec{B}) produces EM waves at c = 1/√(ε₀μ₀) = 2.998×10⁸ m/s (derivation beyond AP exam boundary).`;
  }

  return {
    mode: params.mode,
    changingB,
    motional,
    inducedE,
    emWave,
    activeEkBadge,
    activeInsight,
  };
}

// ============================================================================
// SKILL 2.A — Symbolic Derivations (AP CED Topic 13.2)
// ============================================================================

export interface DerivationStep132 {
  step: string;
  formula: string;
  note: string;
}

export interface DerivationItem132 {
  id: string;
  title: string;
  ekRef: string;
  targetFormula: string;
  steps: DerivationStep132[];
}

export const DERIVATIONS_132: DerivationItem132[] = [
  {
    id: 'solenoid_changing_b',
    title: 'N-Turn Coil in Changing Field B(t)',
    ekRef: 'EK 13.2.A.1.i, iii',
    targetFormula: 'ℰ = −N A (dB/dt) · I = ℰ / R',
    steps: [
      {
        step: '1. Write flux of one loop',
        formula: 'Φ_B(t) = B(t) A cos θ = B_⊥(t) A',
        note: 'Area A = πR² is constant while magnetic field component B_⊥(t) changes with time.',
      },
      {
        step: '2. Differentiate using Faraday’s law',
        formula: 'ℰ_1 = −dΦ_B / dt = −A (dB_⊥ / dt)',
        note: 'Constant area A pulls outside the time derivative (EK 13.2.A.1.i).',
      },
      {
        step: '3. Multiply by N turns in series',
        formula: 'ℰ_sol = −N dΦ_B / dt = −N A (dB_⊥ / dt)',
        note: 'Each loop adds in series, scaling total induced emf linearly with N (EK 13.2.A.1.iii).',
      },
      {
        step: '4. Induced current & Lenz’s sign',
        formula: 'I_ind = ℰ_sol / R_total (RHR opposes ΔΦ_B)',
        note: 'Current direction creates B_ind opposing the CHANGE in flux (EK 13.2.A.2).',
      },
    ],
  },
  {
    id: 'motional_rail',
    title: 'Motional EMF & Braking Power on Rails',
    ekRef: 'EK 13.2.A.1.ii',
    targetFormula: '|ℰ| = B ℓ v · F_B = B²ℓ²v / R · P_mech = P_elec',
    steps: [
      {
        step: '1. Express changing loop area',
        formula: 'Φ_B(t) = B · A(t) = B ℓ x(t)',
        note: 'Uniform perpendicular field B is constant while rod position x(t) sweeps area.',
      },
      {
        step: '2. Apply Faraday’s law',
        formula: '|ℰ| = |−d(B ℓ x)/dt| = B ℓ (dx/dt) = B ℓ v',
        note: 'Motional emf grows linearly with field B, rail separation ℓ, and speed v (13.2.A.1.ii).',
      },
      {
        step: '3. Find braking force F_B',
        formula: 'I = B ℓ v / R  ⇒  F_B = I ℓ B = B² ℓ² v / R',
        note: 'By Lenz’s law, \\vec{F}_B strictly opposes velocity \\vec{v} (a velocity-proportional magnetic drag!).',
      },
      {
        step: '4. Verify energy conservation',
        formula: 'P_pull = F_B v = B²ℓ²v²/R = (Bℓv)²/R = I²R = P_Joule',
        note: 'Mechanical power supplied to maintain constant speed v converts 100% into thermal resistor heating.',
      },
    ],
  },
  {
    id: 'ac_generator',
    title: 'Rotating N-Turn AC Generator Coil',
    ekRef: 'EK 13.2.A.1.ii, iii',
    targetFormula: 'ℰ(t) = N B A ω sin(ωt)',
    steps: [
      {
        step: '1. Express projected area vs. time',
        formula: 'A_⊥(t) = A cos(ωt)  ⇒  Φ_B(t) = B A cos(ωt)',
        note: 'Spinning at constant angular speed ω changes angle θ(t) = ωt between \\vec{B} and normal \\vec{A}.',
      },
      {
        step: '2. Differentiate with chain rule',
        formula: 'dΦ_B / dt = −B A ω sin(ωt)',
        note: 'Chain rule introduces factor ω — faster spin boosts peak emf linearly.',
      },
      {
        step: '3. Apply Faraday’s law for N turns',
        formula: 'ℰ(t) = −N dΦ_B / dt = +N B A ω sin(ωt)',
        note: 'Peak emf ℰ_max = NBAω occurs when Φ_B(t) = 0 (coil plane parallel to \\vec{B})!',
      },
    ],
  },
  {
    id: 'maxwell_induced_e',
    title: 'Maxwell’s 3rd Eq: Induced Circular \\vec{E}(r)',
    ekRef: 'EK 13.2.A.3',
    targetFormula: 'E_in = (r/2)|dB/dt| · E_out = (R²/2r)|dB/dt|',
    steps: [
      {
        step: '1. Choose circular path of radius r',
        formula: '∮ \\vec{E} · d\\vec{ℓ} = E(r) · 2π r = −dΦ_B / dt',
        note: 'Cylindrical symmetry guarantees non-conservative circular \\vec{E} loops tangent to circles centered on the solenoid.',
      },
      {
        step: '2. Inside region (r ≤ R)',
        formula: 'E(r)(2π r) = π r² |dB/dt|  ⇒  E_in(r) = (r / 2) |dB/dt|',
        note: 'Enclosed flux grows as r², so induced electric field increases linearly from 0 at center to peak at r = R.',
      },
      {
        step: '3. Outside region (r > R)',
        formula: 'E(r)(2π r) = π R² |dB/dt|  ⇒  E_out(r) = (R² / 2r) |dB/dt|',
        note: 'Flux saturates at πR²! Nonzero \\vec{E} exists outside the solenoid where B = 0, decaying as 1/r.',
      },
    ],
  },
];

// ============================================================================
// SKILL 3.A — Experimental Design Procedure Templates (AP CED Topic 13.2)
// ============================================================================

export interface ExperimentDesign132 {
  id: string;
  question: string;
  independentVar: string;
  dependentVar: string;
  controlledVars: string[];
  apparatus: string[];
  linearGraphAxes: string;
  slopeMeaning: string;
}

export const EXPERIMENT_DESIGNS_132: ExperimentDesign132[] = [
  {
    id: 'exp-faraday-turns',
    question: 'Verify |ℰ_sol| = N |dΦ_B/dt| and determine an unknown ramp rate |dB/dt|.',
    independentVar: 'Number of coil turns N (varied across matched coils of identical radius R)',
    dependentVar: 'Peak induced emf |ℰ| measured by high-impedance digital voltmeter / oscilloscope',
    controlledVars: ['Coil cross-sectional area A = πR²', 'Coil orientation θ = 0°', 'Linear current ramp dI/dt in driving solenoid'],
    apparatus: ['Function generator (triangle wave)', 'Primary long solenoid', 'Set of pickup coils (N = 10, 20, 30, 40, 50)', 'Digital oscilloscope / voltage probe', 'Ruler / calipers'],
    linearGraphAxes: 'Plot |ℰ| (vertical) vs. N (horizontal)',
    slopeMeaning: 'Slope = |dΦ_B/dt| = A |dB/dt| ⇒ |dB/dt| = Slope / (π R²).',
  },
  {
    id: 'exp-motional-b',
    question: 'Determine an unknown uniform magnetic field B using a sliding rod on conducting rails.',
    independentVar: 'Constant rod sliding speed v (measured with motion detector or photogates)',
    dependentVar: 'Induced emf |ℰ| across the open rail terminals (or I·R across known resistor R)',
    controlledVars: ['Rail separation ℓ', 'Uniform magnetic field region B', 'Perpendicular orientation of rod to \\vec{B}'],
    apparatus: ['Parallel conducting rails with known spacing ℓ', 'Sliding brass/copper rod', 'Motion sensor / photogates', 'Millivoltmeter (high resistance)', 'Meterstick'],
    linearGraphAxes: 'Plot |ℰ| (vertical) vs. v (horizontal)',
    slopeMeaning: 'Since |ℰ| = (B ℓ) v, Slope = B ℓ ⇒ B = Slope / ℓ.',
  },
];

// ============================================================================
// SKILL 3.C — Claim & Justification Conceptual Checks (AP CED Topic 13.2)
// ============================================================================

export interface Skill3CQuestion132 {
  id: string;
  ekRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const SKILL_3C_QUESTIONS_132: Skill3CQuestion132[] = [
  {
    id: 'q-lenz-decrease',
    ekRef: 'EK 13.2.A.2.i–ii',
    prompt:
      'A uniform magnetic field pointing OUT of the page (+z, ⊙) through a stationary circular conducting loop is steadily DECREASING toward zero. What is the direction of the induced current?',
    choices: [
      'Counterclockwise (CCW), because its induced +z (⊙) magnetic field opposes the DECREASE in outward flux.',
      'Clockwise (CW), because Lenz’s law always creates a field opposite to the external \\vec{B} vector.',
      'Zero, because the magnetic field is getting weaker instead of stronger.',
      'Alternating CW and CCW until B reaches zero.',
    ],
    correctIndex: 0,
    explanation:
      'Lenz’s law (13.2.A.2.i) opposes the CHANGE in flux (ΔΦ_B), NOT \\vec{B} itself. Since outward (+z) flux is decreasing, the loop generates an outward (+z) induced field to sustain it — requiring CCW current by the right-hand rule.',
  },
  {
    id: 'q-plateau-zero',
    ekRef: 'EK 13.2.A.1.i · 1.B',
    prompt:
      'In a trapezoid B(t) waveform, B rises linearly from 0 to 120 mT, holds steady at 120 mT for 1.2 s, then drops linearly back to 0 in half the rise time. During which interval is |ℰ| largest, and what is ℰ on the 120 mT plateau?',
    choices: [
      '|ℰ| is largest during the steeper ramp-down (2× the ramp-up magnitude), and ℰ = 0 on the steady 120 mT plateau.',
      '|ℰ| is largest on the 120 mT plateau because magnetic flux Φ_B is maximum there.',
      '|ℰ| is identical during ramp-up and ramp-down because |ΔB| is the same.',
      'ℰ is constant and nonzero throughout all three intervals.',
    ],
    correctIndex: 0,
    explanation:
      'Faraday’s law depends strictly on the TIME RATE OF CHANGE |dΦ_B/dt| = A|dB/dt|. On the flat plateau, dB/dt = 0 so ℰ = 0; dropping the same ΔB in half the time doubles the slope |dB/dt| and doubles |ℰ|.',
  },
  {
    id: 'q-outside-efield',
    ekRef: 'EK 13.2.A.3',
    prompt:
      'A point charge +q sits at rest at radius r = 2R OUTSIDE a long solenoid of radius R where B = 0 everywhere outside. If the solenoid current increases steadily (dB/dt > 0), what happens to the charge?',
    choices: [
      'It accelerates tangentially because changing enclosed flux induces a nonzero circular electric field E = R²|dB/dt|/(2r).',
      'It remains at rest because B = 0 at the charge’s location and v = 0.',
      'It accelerates radially outward away from the solenoid.',
      'It experiences a magnetic Lorentz force F_B = qvB immediately.',
    ],
    correctIndex: 0,
    explanation:
      'By Maxwell’s third equation ∮ \\vec{E}·d\\vec{ℓ} = −dΦ_B/dt (13.2.A.3), a circular path of radius r > R still encloses the changing flux πR²(dB/dt), inducing a nonzero tangential electric field E = R²|dB/dt|/(2r) that exerts force F = qE on the stationary charge!',
  },
  {
    id: 'q-rail-resistance',
    ekRef: 'EK 13.2.A.1.ii · 2.C',
    prompt:
      'A conducting rod slides at constant speed v along rails connected to resistor R in uniform field B. If R is DOUBLED while keeping v constant, how do |ℰ| and the required pulling force F_pull change?',
    choices: [
      '|ℰ| stays unchanged (= Bℓv), while current I and required pulling force F_pull = B²ℓ²v/R are both HALVED.',
      'Both |ℰ| and F_pull double because V = IR.',
      '|ℰ| is halved while F_pull stays constant.',
      'Both |ℰ| and F_pull remain unchanged because v and B did not change.',
    ],
    correctIndex: 0,
    explanation:
      'Induced emf ℰ = Bℓv depends only on B, ℓ, and v (independent of R). Doubling R halves the induced current I = ℰ/R, which halves both the opposing braking force F_B = IℓB and the Joule power dissipation ℰ²/R.',
  },
  {
    id: 'q-maxwell-c',
    ekRef: 'EK 13.2.A.4 · Boundary',
    prompt:
      'How do Faraday’s Law (Maxwell #3) and Ampère–Maxwell’s Law (Maxwell #4) together explain electromagnetic waves traveling through vacuum at c = 1/√(ε₀μ₀)?',
    choices: [
      'A changing \\vec{B} induces a changing \\vec{E} (Faraday), which in turn induces a changing \\vec{B} (Ampère–Maxwell), sustaining a wave at speed c = 1/√(ε₀μ₀).',
      'Static charges emit magnetic waves that require a conducting medium to propagate.',
      'Faraday’s law alone produces light waves without needing Maxwell’s displacement current term.',
      'EM wave speed depends on the amplitude of the oscillating electric field E₀.',
    ],
    correctIndex: 0,
    explanation:
      'Coupling Maxwell #3 (∮ \\vec{E}·d\\vec{ℓ} = −dΦ_B/dt) and Maxwell #4 (∮ \\vec{B}·d\\vec{ℓ} = μ₀ε₀ dΦ_E/dt in vacuum) yields a self-propagating transverse wave at speed c = 1/√(ε₀μ₀) ≈ 3.00×10⁸ m/s (13.2.A.4).',
  },
];
