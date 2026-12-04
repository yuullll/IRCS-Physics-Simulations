// Pure physics & AP Physics C: Electricity & Magnetism CED Topic 11.1 calculations
// Topic 11.1: Electric Current
// LO 11.1.A, EK 11.1.A.1 (I = dq/dt, I = n q v_d A, emf, thermal speed at I = 0),
// EK 11.1.A.2 (I = ∫J·dA, J = n q v_d, E = ρJ), EK 11.1.A.3 (I_tot = ∫J(r)·dA),
// EK 11.1.A.4 (current is a scalar with direction; conventional vs. electron flow).

export type Current111Mode =
  | 'microscopic_drift'
  | 'charge_rate_dqdt'
  | 'nonuniform_density'
  | 'scalar_junction_step';

export type Current111SkillTab = '1A' | '2A' | '2D' | '3B';

export type ConductorMaterialId = 'copper' | 'aluminum' | 'nichrome' | 'silicon';

export type Waveform111Id =
  | 'steady_dc'
  | 'rc_decay'
  | 'quadratic_ramp'
  | 'ac_pulse';

export type DensityProfileId =
  | 'uniform'
  | 'linear_skin'
  | 'parabolic_core'
  | 'quadratic_edge'
  | 'hollow_shell';

export type Mode4SubView = 'scalar_junction' | 'series_step';

export interface ConductorMaterial {
  id: ConductorMaterialId;
  label: string;
  resistivityOhmM: number; // ρ (Ω·m)
  carrierDensityM3: number; // n (m^-3)
  thermalSpeedMps: number; // v_th (m/s) at ~300 K
  colorHex: string;
}

export const ELEMENTARY_CHARGE_C = 1.602176634e-19;

export const CONDUCTOR_MATERIALS: Record<ConductorMaterialId, ConductorMaterial> = {
  copper: {
    id: 'copper',
    label: 'Copper (Cu)',
    resistivityOhmM: 1.68e-8,
    carrierDensityM3: 8.49e28,
    thermalSpeedMps: 1.15e5,
    colorHex: '#f59e0b',
  },
  aluminum: {
    id: 'aluminum',
    label: 'Aluminum (Al)',
    resistivityOhmM: 2.82e-8,
    carrierDensityM3: 6.02e28,
    thermalSpeedMps: 1.15e5,
    colorHex: '#94a3b8',
  },
  nichrome: {
    id: 'nichrome',
    label: 'Nichrome Alloy',
    resistivityOhmM: 1.10e-6,
    carrierDensityM3: 9.0e28,
    thermalSpeedMps: 1.15e5,
    colorHex: '#cbd5e1',
  },
  silicon: {
    id: 'silicon',
    label: 'Doped Silicon',
    resistivityOhmM: 5.0e-4,
    carrierDensityM3: 1.0e22,
    thermalSpeedMps: 1.17e5,
    colorHex: '#38bdf8',
  },
};

export interface Current111Params {
  mode: Current111Mode;
  isPlaying: boolean;

  // Mode 1: Microscopic Drift & E = ρJ Lab
  materialId: ConductorMaterialId;
  emfV: number; // Signed emf (-12 V to +12 V; 0 V tests EK 11.1.A.1.iii!)
  wireLengthM: number; // L (0.5 to 5.0 m)
  wireRadiusMm: number; // R (0.5 to 3.0 mm)
  carrierSign: 'electrons' | 'positive'; // EK 11.1.A.4.i-ii

  // Mode 2: Charge Flow Rate I = dq/dt
  waveformId: Waveform111Id;
  waveformAmp: number; // Base amplitude parameter (1 to 10)
  waveformTauS: number; // Time constant / period scale (0.5 to 4.0 s)
  probeTimeS: number; // Scrubbed time t (0 to 6.0 s)

  // Mode 3: Nonuniform Current Density I_tot = ∫ J(r)·dA
  densityProfile: DensityProfileId;
  j0MAm2: number; // Peak/reference current density J_0 in MA/m² (10^6 A/m²)
  densityRadiusMm: number; // Outer wire radius R (1.0 to 5.0 mm)
  innerRadiusFrac: number; // Inner hollow radius fraction (0.2 to 0.75) for hollow_shell
  probeRadiusFrac: number; // Highlighted differential ring r/R (0.1 to 1.0)
  planeTiltDeg: number; // Angle φ between J and dA normal (0° to 60°)

  // Mode 4: Scalar Junction & Series Step Wire
  mode4SubView: Mode4SubView;
  junctionI1A: number; // Branch 1 current (1 to 10 A)
  junctionI2A: number; // Branch 2 current (1 to 10 A)
  junctionAngleDeg: number; // Angle θ between incoming wires (20° to 160°)
  stepCurrentA: number; // Steady series current I (1 to 12 A)
  stepRadius1Mm: number; // Left segment radius R1 (1.0 to 3.0 mm)
  stepRadius2Mm: number; // Right segment radius R2 (0.5 to 3.0 mm)

  // Shared visual overlays
  showFieldVectors: boolean;
  showConventionalArrows: boolean;
  showThermalTrails: boolean;
}

export const DEFAULT_CURRENT111_PARAMS: Current111Params = {
  mode: 'microscopic_drift',
  isPlaying: true,

  materialId: 'copper',
  emfV: 1.5,
  wireLengthM: 2.0,
  wireRadiusMm: 1.0,
  carrierSign: 'electrons',

  waveformId: 'rc_decay',
  waveformAmp: 6.0,
  waveformTauS: 1.5,
  probeTimeS: 1.5,

  densityProfile: 'linear_skin',
  j0MAm2: 2.0,
  densityRadiusMm: 2.0,
  innerRadiusFrac: 0.5,
  probeRadiusFrac: 0.65,
  planeTiltDeg: 0,

  mode4SubView: 'scalar_junction',
  junctionI1A: 3.0,
  junctionI2A: 4.0,
  junctionAngleDeg: 90,
  stepCurrentA: 5.0,
  stepRadius1Mm: 2.0,
  stepRadius2Mm: 1.0,

  showFieldVectors: true,
  showConventionalArrows: true,
  showThermalTrails: true,
};

export interface MicroscopicDriftResult {
  material: ConductorMaterial;
  crossSectionAreaM2: number;
  crossSectionAreaMm2: number;
  electricFieldVPerM: number; // Signed E_x = emf / L
  currentDensityAPerM2: number; // Signed J_x = E_x / ρ
  currentDensityMAm2: number; // J in 10^6 A/m²
  currentA: number; // Signed conventional current I = J * A
  resistanceOhm: number; // R = ρ L / A
  driftVelocityMps: number; // Signed carrier drift v_d (opposite J for electrons!)
  driftSpeedMmPerS: number; // |v_d| in mm/s
  thermalSpeedMps: number; // Individual carrier thermal speed (always > 0!)
  isZeroCurrent: boolean;
  conventionalDirLabel: string;
  carrierDirLabel: string;
}

export interface ChargeRateResult {
  waveformLabel: string;
  formulaQ: string;
  formulaI: string;
  probeTimeS: number;
  qAtProbeC: number;
  iAtProbeA: number;
  avgCurrentA: number;
  peakCurrentA: number;
  totalCharge6sC: number;
  curveQ: Array<{ t: number; q: number }>;
  curveI: Array<{ t: number; i: number }>;
}

export interface NonuniformDensityResult {
  profileLabel: string;
  formulaJ: string;
  analyticFactor: number; // I_tot / (J_0 * π R^2 * cos φ)
  analyticFormula: string;
  outerRadiusMm: number;
  innerRadiusMm: number;
  probeRadiusMm: number;
  jAtProbeMAm2: number;
  totalCurrentA: number;
  enclosedCurrentAtProbeA: number;
  uniformRefCurrentA: number;
  cosPhi: number;
  dIAtProbePerMmA: number; // J(r) * 2πr * cosφ in A/mm
  curveJvsR: Array<{ rFrac: number; jNorm: number }>;
  curveIencVsR: Array<{ rFrac: number; iEncA: number }>;
}

export interface ScalarJunctionStepResult {
  // Scalar junction (EK 11.1.A.4)
  i1A: number;
  i2A: number;
  angleDeg: number;
  scalarSumA: number; // Always I1 + I2!
  wrongVectorSumA: number; // sqrt(I1^2 + I2^2 + 2 I1 I2 cos θ)
  differencePct: number;
  curveWrongVectorVsAngle: Array<{ angleDeg: number; vectorSumA: number; scalarSumA: number }>;

  // Series step wire (continuity I1 = I2)
  seriesCurrentA: number;
  area1Mm2: number;
  area2Mm2: number;
  areaRatioA1ToA2: number;
  j1MAm2: number;
  j2MAm2: number;
  jRatioJ2ToJ1: number;
  vd1MmPerS: number;
  vd2MmPerS: number;
  vdRatioVd2ToVd1: number;
  e1VPerM: number;
  e2VPerM: number;
}

export interface Current111Result {
  drift: MicroscopicDriftResult;
  chargeRate: ChargeRateResult;
  density: NonuniformDensityResult;
  junctionStep: ScalarJunctionStepResult;
  activeCurrentA: number;
  activeDensityMAm2: number;
  activeDriftOrSlopeLabel: string;
  activeDriftOrSlopeValue: string;
  activeStateLabel: string;
}

export function cleanZero(v: number, eps = 0.0005): number {
  return Math.abs(v) < eps ? 0 : v;
}

// ============================================================================
// MODE 1: MICROSCOPIC DRIFT & E = ρJ (EK 11.1.A.1.i-iii, 11.1.A.2.i-iii, 11.1.A.4)
// ============================================================================
export function evaluateMicroscopicDrift(p: Current111Params): MicroscopicDriftResult {
  const material = CONDUCTOR_MATERIALS[p.materialId];
  const rM = Math.max(0.0001, p.wireRadiusMm * 1e-3);
  const L = Math.max(0.1, p.wireLengthM);
  const A = Math.PI * rM * rM;
  const areaMm2 = Math.PI * p.wireRadiusMm * p.wireRadiusMm;

  const emf = cleanZero(p.emfV, 0.01);
  const E = emf / L; // V/m
  const J = E / material.resistivityOhmM; // A/m²
  const I = J * A; // A
  const R = (material.resistivityOhmM * L) / A;

  // J = n q v_d => v_d = J / (n q). For electrons q = -e, so v_d is OPPOSITE to J & E!
  const qSigned = p.carrierSign === 'electrons' ? -ELEMENTARY_CHARGE_C : ELEMENTARY_CHARGE_C;
  const vd = J / (material.carrierDensityM3 * qSigned);
  const isZeroCurrent = Math.abs(I) < 1e-6;

  const conventionalDirLabel = isZeroCurrent
    ? 'Zero (I = 0)'
    : I > 0
      ? 'Right (+x)'
      : 'Left (−x)';
  const carrierDirLabel = isZeroCurrent
    ? 'Thermal Only (v_d = 0)'
    : vd > 0
      ? 'Right (+x)'
      : 'Left (−x)';

  return {
    material,
    crossSectionAreaM2: A,
    crossSectionAreaMm2: areaMm2,
    electricFieldVPerM: cleanZero(E, 1e-6),
    currentDensityAPerM2: cleanZero(J, 1e-3),
    currentDensityMAm2: cleanZero(J * 1e-6, 1e-5),
    currentA: cleanZero(I, 1e-5),
    resistanceOhm: R,
    driftVelocityMps: cleanZero(vd, 1e-12),
    driftSpeedMmPerS: Math.abs(vd) * 1e3,
    thermalSpeedMps: material.thermalSpeedMps,
    isZeroCurrent,
    conventionalDirLabel,
    carrierDirLabel,
  };
}

// ============================================================================
// MODE 2: CHARGE FLOW RATE I = dq/dt (EK 11.1.A.1)
// ============================================================================
function evalWaveformQI(
  id: Waveform111Id,
  amp: number,
  tau: number,
  t: number,
): { q: number; i: number } {
  const safeTau = Math.max(0.3, tau);
  switch (id) {
    case 'steady_dc':
      return { q: amp * t, i: amp };
    case 'rc_decay': {
      // q(t) = Q0 * (1 - exp(-t/tau)), Q0 = amp * safeTau * 1.5 so peak I(0) = 1.5 * amp
      const q0 = amp * safeTau;
      const e = Math.exp(-t / safeTau);
      return { q: q0 * (1 - e), i: amp * e };
    }
    case 'quadratic_ramp': {
      // q(t) = 0.5 * (amp / safeTau) * t^2 => I(t) = (amp / safeTau) * t
      const slope = amp / safeTau;
      return { q: 0.5 * slope * t * t, i: slope * t };
    }
    case 'ac_pulse': {
      // q(t) = (amp / omega) * (1 - cos(omega t)) => I(t) = amp * sin(omega t)
      const omega = Math.PI / safeTau;
      return {
        q: (amp / omega) * (1 - Math.cos(omega * t)),
        i: amp * Math.sin(omega * t),
      };
    }
  }
}

export function evaluateChargeRate(p: Current111Params): ChargeRateResult {
  const amp = Math.max(0.5, p.waveformAmp);
  const tau = Math.max(0.4, p.waveformTauS);
  const tProbe = Math.max(0, Math.min(6, p.probeTimeS));

  const meta: Record<Waveform111Id, { label: string; fq: string; fi: string }> = {
    steady_dc: {
      label: 'Steady DC Current',
      fq: `q(t) = ${amp.toFixed(1)}t`,
      fi: `I(t) = dq/dt = ${amp.toFixed(1)} A`,
    },
    rc_decay: {
      label: 'Exponential Decay (RC)',
      fq: `q(t) = ${(amp * tau).toFixed(1)}(1 − e^(−t/${tau.toFixed(1)}))`,
      fi: `I(t) = ${amp.toFixed(1)} e^(−t/${tau.toFixed(1)}) A`,
    },
    quadratic_ramp: {
      label: 'Linearly Ramping Current',
      fq: `q(t) = ${(0.5 * (amp / tau)).toFixed(2)} t²`,
      fi: `I(t) = ${(amp / tau).toFixed(2)} t A`,
    },
    ac_pulse: {
      label: 'Oscillating AC Current',
      fq: `q(t) = ${(amp / (Math.PI / tau)).toFixed(2)}(1 − cos ωt)`,
      fi: `I(t) = ${amp.toFixed(1)} sin(πt/${tau.toFixed(1)}) A`,
    },
  };

  const atProbe = evalWaveformQI(p.waveformId, amp, tau, tProbe);
  const atEnd = evalWaveformQI(p.waveformId, amp, tau, 6.0);

  const curveQ: Array<{ t: number; q: number }> = [];
  const curveI: Array<{ t: number; i: number }> = [];
  let peakI = 0;
  for (let k = 0; k <= 60; k++) {
    const t = (k / 60) * 6.0;
    const val = evalWaveformQI(p.waveformId, amp, tau, t);
    curveQ.push({ t, q: val.q });
    curveI.push({ t, i: val.i });
    if (Math.abs(val.i) > peakI) peakI = Math.abs(val.i);
  }

  const avgCurrentA = tProbe > 0.01 ? atProbe.q / tProbe : atProbe.i;

  return {
    waveformLabel: meta[p.waveformId].label,
    formulaQ: meta[p.waveformId].fq,
    formulaI: meta[p.waveformId].fi,
    probeTimeS: tProbe,
    qAtProbeC: cleanZero(atProbe.q, 1e-4),
    iAtProbeA: cleanZero(atProbe.i, 1e-4),
    avgCurrentA: cleanZero(avgCurrentA, 1e-4),
    peakCurrentA: peakI,
    totalCharge6sC: cleanZero(atEnd.q, 1e-4),
    curveQ,
    curveI,
  };
}

// ============================================================================
// MODE 3: NONUNIFORM CURRENT DENSITY I_tot = ∫ J(r)·dA (EK 11.1.A.2 & 11.1.A.3)
// ============================================================================
function evalDensityProfileNorm(
  profile: DensityProfileId,
  u: number, // r / R in [0, 1]
  innerFrac: number,
): number {
  switch (profile) {
    case 'uniform':
      return 1;
    case 'linear_skin':
      return u;
    case 'parabolic_core':
      return Math.max(0, 1 - u * u);
    case 'quadratic_edge':
      return u * u;
    case 'hollow_shell':
      return u >= innerFrac ? 1 : 0;
  }
}

function evalEnclosedFactor(
  profile: DensityProfileId,
  u: number, // upper limit r / R in [0, 1]
  innerFrac: number,
): number {
  // Normalized integral: ∫_0^u f(x) * 2x dx  (so uniform gives u^2, and at u=1 gives analyticFactor)
  const uc = Math.max(0, Math.min(1, u));
  switch (profile) {
    case 'uniform':
      return uc * uc;
    case 'linear_skin':
      return (2 / 3) * uc * uc * uc;
    case 'parabolic_core':
      return uc * uc - 0.5 * uc * uc * uc * uc;
    case 'quadratic_edge':
      return 0.5 * uc * uc * uc * uc;
    case 'hollow_shell': {
      const a = Math.max(0.1, Math.min(0.85, innerFrac));
      return uc <= a ? 0 : uc * uc - a * a;
    }
  }
}

export function evaluateNonuniformDensity(p: Current111Params): NonuniformDensityResult {
  const j0 = Math.max(0.2, p.j0MAm2); // MA/m² = A/mm²! (10^6 A/m² = 1 A/mm²)
  const R = Math.max(0.5, p.densityRadiusMm);
  const innerFrac = Math.max(0.2, Math.min(0.8, p.innerRadiusFrac));
  const probeFrac = Math.max(0.05, Math.min(1.0, p.probeRadiusFrac));
  const cosPhi = Math.cos((p.planeTiltDeg * Math.PI) / 180);

  const uniformRefNoTilt = j0 * Math.PI * R * R; // since 1 MA/m² * 1 mm² = 1 A!
  const uniformRefCurrentA = uniformRefNoTilt * cosPhi;

  const analyticFactor = evalEnclosedFactor(p.densityProfile, 1.0, innerFrac);
  const totalCurrentA = uniformRefCurrentA * analyticFactor;
  const enclosedCurrentAtProbeA =
    uniformRefCurrentA * evalEnclosedFactor(p.densityProfile, probeFrac, innerFrac);

  const jProbeNorm = evalDensityProfileNorm(p.densityProfile, probeFrac, innerFrac);
  const jAtProbeMAm2 = j0 * jProbeNorm;
  const probeRadiusMm = probeFrac * R;
  const dIAtProbePerMmA = jAtProbeMAm2 * 2 * Math.PI * probeRadiusMm * cosPhi;

  const meta: Record<
    DensityProfileId,
    { label: string; formulaJ: string; analyticFormula: string }
  > = {
    uniform: {
      label: 'Uniform Density',
      formulaJ: 'J(r) = J₀',
      analyticFormula: 'I_tot = J₀ π R² cos φ',
    },
    linear_skin: {
      label: 'Linear Radial J ∝ r',
      formulaJ: 'J(r) = J₀ (r / R)',
      analyticFormula: 'I_tot = (2/3) J₀ π R² cos φ',
    },
    parabolic_core: {
      label: 'Parabolic Core Peak',
      formulaJ: 'J(r) = J₀ (1 − r²/R²)',
      analyticFormula: 'I_tot = (1/2) J₀ π R² cos φ',
    },
    quadratic_edge: {
      label: 'Quadratic Edge J ∝ r²',
      formulaJ: 'J(r) = J₀ (r / R)²',
      analyticFormula: 'I_tot = (1/2) J₀ π R² cos φ',
    },
    hollow_shell: {
      label: 'Hollow Coaxial Shell',
      formulaJ: `J(r) = J₀ (${innerFrac.toFixed(2)}R ≤ r ≤ R)`,
      analyticFormula: 'I_tot = J₀ π (R² − R_in²) cos φ',
    },
  };

  const curveJvsR: Array<{ rFrac: number; jNorm: number }> = [];
  const curveIencVsR: Array<{ rFrac: number; iEncA: number }> = [];
  for (let k = 0; k <= 40; k++) {
    const u = k / 40;
    curveJvsR.push({
      rFrac: u,
      jNorm: evalDensityProfileNorm(p.densityProfile, u, innerFrac),
    });
    curveIencVsR.push({
      rFrac: u,
      iEncA: uniformRefCurrentA * evalEnclosedFactor(p.densityProfile, u, innerFrac),
    });
  }

  return {
    profileLabel: meta[p.densityProfile].label,
    formulaJ: meta[p.densityProfile].formulaJ,
    analyticFactor,
    analyticFormula: meta[p.densityProfile].analyticFormula,
    outerRadiusMm: R,
    innerRadiusMm: p.densityProfile === 'hollow_shell' ? innerFrac * R : 0,
    probeRadiusMm,
    jAtProbeMAm2,
    totalCurrentA: cleanZero(totalCurrentA, 1e-4),
    enclosedCurrentAtProbeA: cleanZero(enclosedCurrentAtProbeA, 1e-4),
    uniformRefCurrentA: cleanZero(uniformRefCurrentA, 1e-4),
    cosPhi,
    dIAtProbePerMmA,
    curveJvsR,
    curveIencVsR,
  };
}

// ============================================================================
// MODE 4: SCALAR JUNCTION & SERIES STEP WIRE (EK 11.1.A.4 & 11.1.A.1.i)
// ============================================================================
export function evaluateScalarJunctionStep(
  p: Current111Params,
): ScalarJunctionStepResult {
  const i1 = Math.max(0.5, p.junctionI1A);
  const i2 = Math.max(0.5, p.junctionI2A);
  const thetaDeg = Math.max(15, Math.min(165, p.junctionAngleDeg));
  const thetaRad = (thetaDeg * Math.PI) / 180;

  // EK 11.1.A.4: Current is a SCALAR — obeys algebraic sum I1 + I2 regardless of angle!
  const scalarSumA = i1 + i2;
  // Contrast with naive (WRONG) vector addition:
  const wrongVectorSumA = Math.sqrt(
    Math.max(0, i1 * i1 + i2 * i2 + 2 * i1 * i2 * Math.cos(thetaRad)),
  );
  const differencePct = ((scalarSumA - wrongVectorSumA) / scalarSumA) * 100;

  const curveWrongVectorVsAngle: Array<{
    angleDeg: number;
    vectorSumA: number;
    scalarSumA: number;
  }> = [];
  for (let deg = 0; deg <= 180; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    const vSum = Math.sqrt(Math.max(0, i1 * i1 + i2 * i2 + 2 * i1 * i2 * Math.cos(rad)));
    curveWrongVectorVsAngle.push({
      angleDeg: deg,
      vectorSumA: vSum,
      scalarSumA,
    });
  }

  // Series step wire: copper wire stepping from R1 to R2 with same steady current I
  const mat = CONDUCTOR_MATERIALS[p.materialId];
  const Iseries = Math.max(0.5, p.stepCurrentA);
  const r1 = Math.max(0.4, p.stepRadius1Mm);
  const r2 = Math.max(0.4, p.stepRadius2Mm);
  const area1Mm2 = Math.PI * r1 * r1;
  const area2Mm2 = Math.PI * r2 * r2;
  const areaRatioA1ToA2 = area1Mm2 / area2Mm2;

  const j1MAm2 = Iseries / area1Mm2; // A/mm² = MA/m²
  const j2MAm2 = Iseries / area2Mm2;
  const jRatioJ2ToJ1 = j2MAm2 / j1MAm2;

  const vd1MmPerS = ((j1MAm2 * 1e6) / (mat.carrierDensityM3 * ELEMENTARY_CHARGE_C)) * 1e3;
  const vd2MmPerS = ((j2MAm2 * 1e6) / (mat.carrierDensityM3 * ELEMENTARY_CHARGE_C)) * 1e3;
  const vdRatioVd2ToVd1 = vd2MmPerS / Math.max(1e-12, vd1MmPerS);

  const e1VPerM = mat.resistivityOhmM * (j1MAm2 * 1e6);
  const e2VPerM = mat.resistivityOhmM * (j2MAm2 * 1e6);

  return {
    i1A: i1,
    i2A: i2,
    angleDeg: thetaDeg,
    scalarSumA,
    wrongVectorSumA,
    differencePct,
    curveWrongVectorVsAngle,
    seriesCurrentA: Iseries,
    area1Mm2,
    area2Mm2,
    areaRatioA1ToA2,
    j1MAm2,
    j2MAm2,
    jRatioJ2ToJ1,
    vd1MmPerS,
    vd2MmPerS,
    vdRatioVd2ToVd1,
    e1VPerM,
    e2VPerM,
  };
}

export function computeCurrent111State(p: Current111Params): Current111Result {
  const drift = evaluateMicroscopicDrift(p);
  const chargeRate = evaluateChargeRate(p);
  const density = evaluateNonuniformDensity(p);
  const junctionStep = evaluateScalarJunctionStep(p);

  if (p.mode === 'microscopic_drift') {
    return {
      drift,
      chargeRate,
      density,
      junctionStep,
      activeCurrentA: drift.currentA,
      activeDensityMAm2: drift.currentDensityMAm2,
      activeDriftOrSlopeLabel: 'Drift Speed |v_d|',
      activeDriftOrSlopeValue:
        drift.driftSpeedMmPerS >= 0.01
          ? `${drift.driftSpeedMmPerS.toFixed(2)} mm/s`
          : `${(drift.driftSpeedMmPerS * 1000).toFixed(1)} μm/s`,
      activeStateLabel: drift.isZeroCurrent
        ? 'I = 0 (Thermal Motion)'
        : p.carrierSign === 'electrons'
          ? 'e⁻ Drift Opp. to I'
          : '+q Drift Along I',
    };
  }

  if (p.mode === 'charge_rate_dqdt') {
    return {
      drift,
      chargeRate,
      density,
      junctionStep,
      activeCurrentA: chargeRate.iAtProbeA,
      activeDensityMAm2: chargeRate.iAtProbeA / (Math.PI * 1.0),
      activeDriftOrSlopeLabel: 'Charge q(t)',
      activeDriftOrSlopeValue: `${chargeRate.qAtProbeC.toFixed(2)} C`,
      activeStateLabel:
        Math.abs(chargeRate.iAtProbeA) < 0.05
          ? 'Instantaneous Zero'
          : chargeRate.iAtProbeA > 0
            ? 'Positive Slope dq/dt'
            : 'Reversed Flow (I < 0)',
    };
  }

  if (p.mode === 'nonuniform_density') {
    return {
      drift,
      chargeRate,
      density,
      junctionStep,
      activeCurrentA: density.totalCurrentA,
      activeDensityMAm2: density.jAtProbeMAm2,
      activeDriftOrSlopeLabel: 'Ratio I / (J₀A)',
      activeDriftOrSlopeValue: `${(density.analyticFactor * density.cosPhi).toFixed(3)}`,
      activeStateLabel:
        p.planeTiltDeg > 0 ? `Tilted Flux (cos ${p.planeTiltDeg}°)` : density.profileLabel,
    };
  }

  if (p.mode4SubView === 'scalar_junction') {
    return {
      drift,
      chargeRate,
      density,
      junctionStep,
      activeCurrentA: junctionStep.scalarSumA,
      activeDensityMAm2: junctionStep.scalarSumA / (Math.PI * 1.0),
      activeDriftOrSlopeLabel: 'Vector Sum Error',
      activeDriftOrSlopeValue: `${junctionStep.wrongVectorSumA.toFixed(2)} A (Wrong)`,
      activeStateLabel: 'Scalar: I_out = I₁ + I₂',
    };
  }

  return {
    drift,
    chargeRate,
    density,
    junctionStep,
    activeCurrentA: junctionStep.seriesCurrentA,
    activeDensityMAm2: junctionStep.j2MAm2,
    activeDriftOrSlopeLabel: 'Speed Ratio v_d2/v_d1',
    activeDriftOrSlopeValue: `${junctionStep.vdRatioVd2ToVd1.toFixed(2)}×`,
    activeStateLabel: 'Series Continuity (I₁=I₂)',
  };
}

// ============================================================================
// AP PHYSICS C: E&M — TOPIC 11.1 SUGGESTED SKILLS BUILDERS (1.A, 2.A, 2.D, 3.B)
// ============================================================================

export interface Skill2AStep {
  stepNum: number;
  title: string;
  equation: string;
  explanation: string;
  liveValue: string;
}

export interface Skill2ADerivation {
  title: string;
  ekTag: string;
  steps: Skill2AStep[];
  finalEquation: string;
  finalValue: string;
}

export function buildSkill2ADerivation(
  p: Current111Params,
  res: Current111Result,
): Skill2ADerivation {
  if (p.mode === 'microscopic_drift') {
    const d = res.drift;
    return {
      title: 'Derive Drift Velocity v_d from EMF & Resistivity',
      ekTag: 'EK 11.1.A.1.i–ii & 11.1.A.2.i–iii',
      steps: [
        {
          stepNum: 1,
          title: 'Uniform Electric Field from EMF',
          equation: 'E = ΔV / L = ℰ / L',
          explanation: 'The battery potential difference sets up an axial field along wire length L.',
          liveValue: `E = ${d.electricFieldVPerM.toFixed(2)} V/m`,
        },
        {
          stepNum: 2,
          title: 'Microscopic Ohm’s Law (E = ρJ)',
          equation: 'J = E / ρ = ℰ / (ρ L)',
          explanation: 'Current density vector J points in the same direction as E.',
          liveValue: `J = ${d.currentDensityMAm2.toFixed(2)} MA/m²`,
        },
        {
          stepNum: 3,
          title: 'Relate Current Density to Carrier Drift',
          equation: 'J = n q v_d  ⇒  v_d = ℰ / (ρ n q L)',
          explanation: 'Independent of wire radius R for a uniform wire connected to fixed ℰ!',
          liveValue: `|v_d| = ${d.driftSpeedMmPerS.toFixed(3)} mm/s`,
        },
      ],
      finalEquation: 'I = n q v_d A = (ℰ A) / (ρ L)',
      finalValue: `I = ${d.currentA.toFixed(2)} A | R = ${(d.resistanceOhm * 1e3).toFixed(2)} mΩ`,
    };
  }

  if (p.mode === 'charge_rate_dqdt') {
    const c = res.chargeRate;
    return {
      title: 'Calculus Link Between Charge q(t) and Current I(t)',
      ekTag: 'EK 11.1.A.1',
      steps: [
        {
          stepNum: 1,
          title: 'Define Instantaneous Current as Derivative',
          equation: 'I(t) = dq / dt',
          explanation: 'Current is the instantaneous rate of charge crossing area A.',
          liveValue: c.formulaQ,
        },
        {
          stepNum: 2,
          title: 'Evaluate Derivative at Probe Time t',
          equation: c.formulaI,
          explanation: 'The slope of the q(t) curve at t equals I(t) directly.',
          liveValue: `I(${c.probeTimeS.toFixed(1)} s) = ${c.iAtProbeA.toFixed(2)} A`,
        },
        {
          stepNum: 3,
          title: 'Inverse Integration for Net Charge',
          equation: 'Δq = ∫₀ᵗ I(t′) dt′',
          explanation: 'The signed area under the I(t) graph recovers cumulative charge q(t).',
          liveValue: `q(${c.probeTimeS.toFixed(1)} s) = ${c.qAtProbeC.toFixed(2)} C`,
        },
      ],
      finalEquation: 'I(t) = dq/dt  ⇔  Δq = ∫ I(t) dt',
      finalValue: `I = ${c.iAtProbeA.toFixed(2)} A | q = ${c.qAtProbeC.toFixed(2)} C`,
    };
  }

  if (p.mode === 'nonuniform_density') {
    const den = res.density;
    return {
      title: 'Integrate Radial Current Density J(r) Over Cross-Section',
      ekTag: 'EK 11.1.A.2 & 11.1.A.3',
      steps: [
        {
          stepNum: 1,
          title: 'Choose Concentric Annular Area Element',
          equation: 'dA = 2π r dr  (with J · dA = J(r) cos φ dA)',
          explanation: 'Radial symmetry makes J(r) constant along each thin ring of radius r.',
          liveValue: `At r = ${den.probeRadiusMm.toFixed(2)} mm: J = ${den.jAtProbeMAm2.toFixed(2)} MA/m²`,
        },
        {
          stepNum: 2,
          title: 'Set Up the Surface Integral',
          equation: `I_tot = ∫ J(r) · dA = ∫ ${den.formulaJ.replace('J(r) = ', '')} · (2π r cos φ dr)`,
          explanation: 'Sum elemental ring currents dI from inner bound to outer radius R.',
          liveValue: `cos φ = ${den.cosPhi.toFixed(3)}`,
        },
        {
          stepNum: 3,
          title: 'Evaluate Exact Closed-Form Result',
          equation: den.analyticFormula,
          explanation: `Profile factor = ${den.analyticFactor.toFixed(3)} relative to uniform J₀πR².`,
          liveValue: `I_tot = ${den.totalCurrentA.toFixed(2)} A`,
        },
      ],
      finalEquation: den.analyticFormula,
      finalValue: `I_tot = ${den.totalCurrentA.toFixed(2)} A (Uniform ref: ${den.uniformRefCurrentA.toFixed(2)} A)`,
    };
  }

  const js = res.junctionStep;
  if (p.mode4SubView === 'scalar_junction') {
    return {
      title: 'Scalar Charge Conservation at an Angled Wire Junction',
      ekTag: 'EK 11.1.A.4',
      steps: [
        {
          stepNum: 1,
          title: 'Current Is a Scalar Quantity with Path Direction',
          equation: 'I_out = dq_out / dt = dq₁ / dt + dq₂ / dt',
          explanation: 'Charge is a scalar, so its flow rate adds algebraically — never by vector components.',
          liveValue: `I₁ = ${js.i1A.toFixed(1)} A, I₂ = ${js.i2A.toFixed(1)} A`,
        },
        {
          stepNum: 2,
          title: 'Independent of Geometric Wire Angle θ',
          equation: 'I_out = I₁ + I₂  (for all θ)',
          explanation: `Even at θ = ${js.angleDeg.toFixed(0)}°, bending a wire changes direction of J, NOT scalar current I.`,
          liveValue: `Scalar I_out = ${js.scalarSumA.toFixed(2)} A`,
        },
        {
          stepNum: 3,
          title: 'Contrast with Incorrect Vector Addition',
          equation: '|I₁ + I₂|_vec = √(I₁² + I₂² + 2 I₁ I₂ cos θ) ≠ I_out',
          explanation: 'Treating I as a spatial vector undercounts charge conservation whenever θ > 0°.',
          liveValue: `Wrong vector sum = ${js.wrongVectorSumA.toFixed(2)} A (−${js.differencePct.toFixed(0)}%)`,
        },
      ],
      finalEquation: 'I_out = I₁ + I₂  (No vector components!)',
      finalValue: `I_out = ${js.scalarSumA.toFixed(2)} A at θ = ${js.angleDeg.toFixed(0)}°`,
    };
  }

  return {
    title: 'Drift Speed & Field Scaling in a Series Tapered Wire',
    ekTag: 'EK 11.1.A.1.i & 11.1.A.2.i–iii',
    steps: [
      {
        stepNum: 1,
        title: 'Steady-State Series Continuity',
        equation: 'I₁ = I₂ = I  ⇒  n q v_d1 A₁ = n q v_d2 A₂',
        explanation: 'Charge cannot accumulate at the step junction, so identical current crosses both sections.',
        liveValue: `I = ${js.seriesCurrentA.toFixed(1)} A in both sections`,
      },
      {
        stepNum: 2,
        title: 'Inverse-Square Radius Scaling for J and v_d',
        equation: 'J₂ / J₁ = v_d2 / v_d1 = A₁ / A₂ = (R₁ / R₂)²',
        explanation: 'In the narrower wire, carriers must drift faster to sustain the same flow rate I.',
        liveValue: `v_d2 / v_d1 = ${js.vdRatioVd2ToVd1.toFixed(2)}×`,
      },
      {
        stepNum: 3,
        title: 'Internal Electric Field Scales Identically',
        equation: 'E = ρ J  ⇒  E₂ / E₁ = (R₁ / R₂)²',
        explanation: 'Same material resistivity ρ means stronger E is needed in the narrow section.',
        liveValue: `E₁ = ${(js.e1VPerM * 1e3).toFixed(1)} mV/m → E₂ = ${(js.e2VPerM * 1e3).toFixed(1)} mV/m`,
      },
    ],
    finalEquation: 'v_d2 / v_d1 = J₂ / J₁ = E₂ / E₁ = (R₁ / R₂)²',
    finalValue: `v_d1 = ${js.vd1MmPerS.toFixed(3)} → v_d2 = ${js.vd2MmPerS.toFixed(3)} mm/s`,
  };
}

export interface Skill2DChallenge {
  id: string;
  prompt: string;
  formulaHint: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  explanation: string;
  preset: Partial<Current111Params>;
}

export function buildSkill2DChallenges(): Skill2DChallenge[] {
  return [
    {
      id: 'scale-radius-series',
      prompt:
        'A steady current I flows from a wire of radius R₁ into a series wire of the same metal with half the radius (R₂ = ½R₁). By what factor does electron drift speed v_d change?',
      formulaHint: 'I = n q v_d (πR²) = const',
      options: [
        { id: '0.25x', label: '0.25× (Quartered)' },
        { id: '2x', label: '2× (Doubled)' },
        { id: '4x', label: '4× (Quadrupled)' },
        { id: '1x', label: '1× (Unchanged)' },
      ],
      correctOptionId: '4x',
      explanation:
        'Halving radius cuts cross-sectional area A = πR² by 4×. Because steady current I = n q v_d A is conserved in series, v_d must quadruple (4×)!',
      preset: {
        mode: 'scalar_junction_step',
        mode4SubView: 'series_step',
        stepRadius1Mm: 2.0,
        stepRadius2Mm: 1.0,
        stepCurrentA: 5.0,
      },
    },
    {
      id: 'scale-radius-fixed-emf',
      prompt:
        'A uniform copper wire connected to a FIXED battery ℰ has its radius doubled (R → 2R) while keeping length L fixed. How does drift speed v_d change?',
      formulaHint: 'E = ℰ/L, J = E/ρ = n q v_d',
      options: [
        { id: '1x', label: '1× (Unchanged!)' },
        { id: '2x', label: '2× (Doubled)' },
        { id: '4x', label: '4× (Quadrupled)' },
        { id: '0.25x', label: '0.25× (Quartered)' },
      ],
      correctOptionId: '1x',
      explanation:
        'With fixed ℰ and L, E = ℰ/L is unchanged, so J = E/ρ and v_d = J/(nq) stay 1× unchanged! Meanwhile total current I = J(πR²) quadruples because A increases 4×.',
      preset: {
        mode: 'microscopic_drift',
        materialId: 'copper',
        emfV: 1.5,
        wireLengthM: 2.0,
        wireRadiusMm: 2.0,
      },
    },
    {
      id: 'scale-density-linear',
      prompt:
        'Two wires have the same radius R and peak density J₀. Wire A has uniform J(r) = J₀, while Wire B has linear J(r) = J₀(r/R). What is the ratio I_B / I_A?',
      formulaHint: '∫₀ᴿ J₀(r/R)·2πr dr vs. J₀πR²',
      options: [
        { id: '0.5', label: '1/2 (0.50)' },
        { id: '0.67', label: '2/3 (0.67)' },
        { id: '0.33', label: '1/3 (0.33)' },
        { id: '1.0', label: '1 (Equal)' },
      ],
      correctOptionId: '0.67',
      explanation:
        'Integrating 2π J₀/R ∫₀ᴿ r² dr gives (2/3)J₀πR², so I_B / I_A = 2/3 — more than 1/2 because outer rings have larger circumference 2πr!',
      preset: {
        mode: 'nonuniform_density',
        densityProfile: 'linear_skin',
        j0MAm2: 2.0,
        densityRadiusMm: 2.0,
        planeTiltDeg: 0,
      },
    },
    {
      id: 'scale-junction-angle',
      prompt:
        'Two wires carrying 3 A and 4 A join into a single wire. If the angle θ between the incoming wires changes from 60° to 120°, how does the outgoing current I_out change?',
      formulaHint: 'EK 11.1.A.4 (Scalar current)',
      options: [
        { id: 'unchanged', label: 'Stays 7.0 A (Unchanged)' },
        { id: 'drops5', label: 'Drops to 5.0 A' },
        { id: 'drops36', label: 'Drops to 3.6 A' },
        { id: 'increases', label: 'Increases above 7.0 A' },
      ],
      correctOptionId: 'unchanged',
      explanation:
        'Current is a scalar quantity (EK 11.1.A.4) and does not obey vector addition: I_out = 3 A + 4 A = 7.0 A for every geometric junction angle θ.',
      preset: {
        mode: 'scalar_junction_step',
        mode4SubView: 'scalar_junction',
        junctionI1A: 3.0,
        junctionI2A: 4.0,
        junctionAngleDeg: 120,
      },
    },
  ];
}

export interface Skill3BClaim {
  id: string;
  ekTag: string;
  statement: string;
  isSupported: boolean;
  lawJustification: string;
  presetLabel: string;
  preset: Partial<Current111Params>;
}

export function buildSkill3BClaims(): Skill3BClaim[] {
  return [
    {
      id: 'claim-zero-current-speed',
      ekTag: 'EK 11.1.A.1.iii',
      statement:
        '“When the battery emf is turned to 0 V so that current I = 0 A in a copper wire, every free electron inside the wire comes to a complete stop (speed = 0 m/s).”',
      isSupported: false,
      lawJustification:
        'Refuted by EK 11.1.A.1.iii: When I = 0, only the NET drift velocity v_d is zero. Individual free electrons still move rapidly (~10⁵ m/s) in random thermal directions with zero net displacement.',
      presetLabel: 'Load Zero EMF (0 V)',
      preset: {
        mode: 'microscopic_drift',
        emfV: 0,
        isPlaying: true,
      },
    },
    {
      id: 'claim-electron-opposite-current',
      ekTag: 'EK 11.1.A.4.i–ii',
      statement:
        '“In a standard copper circuit wire where conventional current I points to the right (+x), the actual conduction electrons have an average drift velocity pointing to the left (−x).”',
      isSupported: true,
      lawJustification:
        'Supported by EK 11.1.A.4.i–ii & 11.1.A.2.i: Conventional current points along E (direction positive charge would move), whereas negatively charged electrons experience F = −eE and drift opposite to I and J.',
      presetLabel: 'Load Electron Drift',
      preset: {
        mode: 'microscopic_drift',
        emfV: 2.0,
        carrierSign: 'electrons',
        isPlaying: true,
      },
    },
    {
      id: 'claim-vector-junction',
      ekTag: 'EK 11.1.A.4',
      statement:
        '“Because a 3 A wire and a 4 A wire meet at a 90° right angle, the outgoing wire carries √(3² + 4²) = 5 A by vector addition.”',
      isSupported: false,
      lawJustification:
        'Refuted by EK 11.1.A.4: Current is a scalar quantity with path-relative direction and no spatial vector components. Charge conservation strictly gives I_out = 3 A + 4 A = 7 A.',
      presetLabel: 'Test 90° Junction',
      preset: {
        mode: 'scalar_junction_step',
        mode4SubView: 'scalar_junction',
        junctionI1A: 3.0,
        junctionI2A: 4.0,
        junctionAngleDeg: 90,
      },
    },
    {
      id: 'claim-current-density-vector',
      ekTag: 'EK 11.1.A.2.ii–iii',
      statement:
        '“Unlike scalar current I, current density J is a vector quantity that points in the same direction as the internal electric field E = ρJ inside a conducting wire.”',
      isSupported: true,
      lawJustification:
        'Supported by EK 11.1.A.2.ii–iii: J = n q v_d is a true vector field pointing parallel to E (since ρ > 0 in E = ρJ), and scalar current is recovered via the flux integral I = ∫ J · dA.',
      presetLabel: 'Inspect J(r)·dA',
      preset: {
        mode: 'nonuniform_density',
        densityProfile: 'parabolic_core',
        planeTiltDeg: 30,
      },
    },
  ];
}
