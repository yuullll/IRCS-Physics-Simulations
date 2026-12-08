/**
 * Pure deterministic physics engine for AP Physics C: Mechanics
 * Unit 6: Energy and Momentum of Rotating Systems —
 * Topic 6.6: Motion of Orbiting Satellites
 *
 * Course Framework Alignment (AP Physics C: Mechanics CED V.1, Pages 118–119):
 * - LO 6.6.A: Describe the motions of a system consisting of two objects or
 *   systems interacting only via gravitational forces.
 *   - EK 6.6.A.1: For m ≪ M, motion of the central object is negligible.
 *   - EK 6.6.A.2.i: Circular orbits -> E_total, U_g, L, and K are all constant.
 *   - EK 6.6.A.2.ii: Elliptical orbits -> E_total and L are constant, while
 *     U_g and K each change between periapsis and apoapsis.
 *   - EK 6.6.A.2.iii: U_g = -G m1 m2 / r (defined to be zero as r -> ∞).
 *   - EK 6.6.A.3: Circular orbit virial identities:
 *       K = -½ U,   E_total = ½ U = -G M m / (2 r)
 *   - EK 6.6.A.4: Escape velocity occurs where E_total = 0 (v -> 0 as r -> ∞):
 *       v_esc = sqrt(2 G M / r) = sqrt(2) * v_circ
 * - Suggested Skills: 1.C, 2.A, 3.C
 *
 * Zero React or Three.js dependencies.
 */

export const GRAV_G = 6.6743e-11; // N·m²/kg²

export type Orbits66Mode =
  | 'circular_orbit_energy'
  | 'elliptical_conservation'
  | 'escape_trajectory'
  | 'hohmann_transfer';

export type Orbits66SkillTab = '1C' | '2A' | '3C';

export type CentralBodyId = 'earth' | 'mars' | 'moon' | 'super_earth';

export interface CentralBodySpec {
  id: CentralBodyId;
  name: string;
  massKg: number;
  radiusM: number;
  muM3S2: number; // G * M
  surfaceColorHex: number;
  atmosphereHex: number;
  accentCss: string;
}

export const CENTRAL_BODIES: Record<CentralBodyId, CentralBodySpec> = {
  earth: {
    id: 'earth',
    name: 'Earth',
    massKg: 5.972e24,
    radiusM: 6.371e6,
    muM3S2: GRAV_G * 5.972e24,
    surfaceColorHex: 0x0284c7,
    atmosphereHex: 0x38bdf8,
    accentCss: '#38bdf8',
  },
  mars: {
    id: 'mars',
    name: 'Mars',
    massKg: 6.417e23,
    radiusM: 3.39e6,
    muM3S2: GRAV_G * 6.417e23,
    surfaceColorHex: 0xc2410c,
    atmosphereHex: 0xfb923c,
    accentCss: '#fb923c',
  },
  moon: {
    id: 'moon',
    name: 'Moon',
    massKg: 7.348e22,
    radiusM: 1.737e6,
    muM3S2: GRAV_G * 7.348e22,
    surfaceColorHex: 0x64748b,
    atmosphereHex: 0xcbd5e1,
    accentCss: '#cbd5e1',
  },
  super_earth: {
    id: 'super_earth',
    name: 'Super-Earth (2M⊕)',
    massKg: 1.1944e25,
    radiusM: 7.6e6,
    muM3S2: GRAV_G * 1.1944e25,
    surfaceColorHex: 0x059669,
    atmosphereHex: 0x34d399,
    accentCss: '#34d399',
  },
};

export interface Orbits66Params {
  mode: Orbits66Mode;
  isPlaying: boolean;
  centralBody: CentralBodyId;
  satelliteMassKg: number; // 200 – 5000 kg

  // Mode 1: Circular Orbit Energy & Virial Law
  circRadiusInR0: number; // 1.2 – 5.0 R_body

  // Mode 2: Elliptical Orbit Conservation (Periapsis + Eccentricity)
  ellipPeriapsisInR0: number; // 1.2 – 2.8 R_body
  ellipEccentricity: number; // 0.00 – 0.72

  // Mode 3: Launch Speed & Escape Velocity Conic Lab
  launchRadiusInR0: number; // 1.2 – 3.0 R_body
  launchSpeedRatioToCirc: number; // 0.75 – 1.75 (1.0 = circle, √2 ≈ 1.4142 = escape)

  // Mode 4: Hohmann Transfer Orbit (Circular r1 -> Ellipse -> Circular r2)
  transferR1InR0: number; // 1.3 – 2.5 R_body
  transferR2InR0: number; // 2.6 – 5.5 R_body

  // Visual overlays
  showVectors: boolean;
  showAreaSweep: boolean;
  showEnergyBars: boolean;
  showLabels: boolean;
}

export const DEFAULT_ORBITS66_PARAMS: Orbits66Params = {
  mode: 'circular_orbit_energy',
  isPlaying: true,
  centralBody: 'earth',
  satelliteMassKg: 1000,

  circRadiusInR0: 2.0,

  ellipPeriapsisInR0: 1.5,
  ellipEccentricity: 0.5,

  launchRadiusInR0: 1.5,
  launchSpeedRatioToCirc: Math.SQRT2,

  transferR1InR0: 1.6,
  transferR2InR0: 4.0,

  showVectors: true,
  showAreaSweep: true,
  showEnergyBars: true,
  showLabels: true,
};

export interface CircularOrbitResult {
  body: CentralBodySpec;
  radiusM: number;
  speedKmS: number;
  escapeSpeedAtRKmS: number;
  periodMin: number;
  angularMomentumKgM2S: number;
  kGJ: number;
  uGJ: number;
  eTotalGJ: number;
  ratioKtoNegU: number; // identically 0.5
  ratioEtoU: number; // identically 0.5
  massRatioMtoM: number; // m / M << 1 (EK 6.6.A.1)
  centralComOffsetM: number;
}

export interface EllipticalOrbitResult {
  body: CentralBodySpec;
  eccentricity: number;
  rPeriM: number;
  rApoM: number;
  semiMajorAM: number;
  semiMinorBM: number;
  vPeriKmS: number;
  vApoKmS: number;
  speedRatioVpToVa: number; // (1+e)/(1-e)
  periodMin: number;
  angularMomentumPeri: number;
  angularMomentumApo: number;
  lConservationDiff: number;
  kPeriGJ: number;
  uPeriGJ: number;
  kApoGJ: number;
  uApoGJ: number;
  eTotalGJ: number;
  eConservationDiffGJ: number;
}

export interface EscapeTrajectoryResult {
  body: CentralBodySpec;
  r0M: number;
  vCircKmS: number;
  vEscKmS: number;
  vLaunchKmS: number;
  speedRatioToCirc: number;
  speedRatioToEsc: number;
  conicType: 'sub_circular_ellipse' | 'circular' | 'bound_ellipse' | 'parabolic_escape' | 'hyperbolic_escape';
  eccentricity: number;
  semiMajorAM: number; // positive for bound, Infinity for parabolic, negative for hyperbolic
  kLaunchGJ: number;
  uLaunchGJ: number;
  eTotalGJ: number;
  vInfinityKmS: number; // 0 for bound/parabolic, sqrt(v0^2 - v_esc^2) for hyperbolic
  isBound: boolean;
  isExactEscape: boolean;
}

export interface HohmannTransferResult {
  body: CentralBodySpec;
  r1M: number;
  r2M: number;
  aTransferM: number;
  eccTransfer: number;
  vCirc1KmS: number;
  vCirc2KmS: number;
  vTransferPeriKmS: number;
  vTransferApoKmS: number;
  deltaV1KmS: number;
  deltaV2KmS: number;
  totalDeltaVKmS: number;
  eCirc1GJ: number;
  eTransferGJ: number;
  eCirc2GJ: number;
  workTotalNeededGJ: number;
  transferTimeMin: number;
}

export interface Orbits66Result {
  circular: CircularOrbitResult;
  elliptical: EllipticalOrbitResult;
  escape: EscapeTrajectoryResult;
  transfer: HohmannTransferResult;
}

/**
 * Solve Kepler's Equation M = E - e sin(E) via Newton-Raphson (6 iterations)
 * for accurate elliptical orbital motion (fast at periapsis, slow at apoapsis).
 */
export function solveKeplerEccentricAnomaly(meanAnomalyRad: number, e: number): number {
  const M = ((meanAnomalyRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 7; i++) {
    const f = E - e * Math.sin(E) - M;
    const fp = 1 - e * Math.cos(E);
    E -= f / Math.max(1e-6, fp);
  }
  return E;
}

export function computeCircularOrbitState(params: Orbits66Params): CircularOrbitResult {
  const body = CENTRAL_BODIES[params.centralBody] ?? CENTRAL_BODIES.earth;
  const m = Math.max(10, params.satelliteMassKg);
  const r = Math.max(1.1, params.circRadiusInR0) * body.radiusM;
  const mu = body.muM3S2;

  const v = Math.sqrt(mu / r);
  const vEsc = Math.sqrt((2 * mu) / r);
  const periodS = (2 * Math.PI * r) / v;
  const L = m * r * v;

  const uJ = -(mu * m) / r;
  const kJ = 0.5 * m * v * v;
  const eJ = kJ + uJ;

  return {
    body,
    radiusM: r,
    speedKmS: v / 1000,
    escapeSpeedAtRKmS: vEsc / 1000,
    periodMin: periodS / 60,
    angularMomentumKgM2S: L,
    kGJ: kJ / 1e9,
    uGJ: uJ / 1e9,
    eTotalGJ: eJ / 1e9,
    ratioKtoNegU: Math.abs(uJ) > 1e-9 ? kJ / -uJ : 0.5,
    ratioEtoU: Math.abs(uJ) > 1e-9 ? eJ / uJ : 0.5,
    massRatioMtoM: m / body.massKg,
    centralComOffsetM: (m / (body.massKg + m)) * r,
  };
}

export function computeEllipticalOrbitState(params: Orbits66Params): EllipticalOrbitResult {
  const body = CENTRAL_BODIES[params.centralBody] ?? CENTRAL_BODIES.earth;
  const m = Math.max(10, params.satelliteMassKg);
  const e = Math.max(0, Math.min(0.75, params.ellipEccentricity));
  const rP = Math.max(1.1, params.ellipPeriapsisInR0) * body.radiusM;
  const a = rP / (1 - e);
  const rA = a * (1 + e);
  const b = a * Math.sqrt(1 - e * e);
  const mu = body.muM3S2;

  // Vis-viva exact speeds at periapsis and apoapsis
  const vP = Math.sqrt(mu * (2 / rP - 1 / a));
  const vA = Math.sqrt(mu * (2 / rA - 1 / a));
  const periodS = 2 * Math.PI * Math.sqrt((a * a * a) / mu);

  const lP = m * rP * vP;
  const lA = m * rA * vA;

  const kPJ = 0.5 * m * vP * vP;
  const uPJ = -(mu * m) / rP;
  const kAJ = 0.5 * m * vA * vA;
  const uAJ = -(mu * m) / rA;
  const ePeri = (kPJ + uPJ) / 1e9;
  const eApo = (kAJ + uAJ) / 1e9;

  return {
    body,
    eccentricity: e,
    rPeriM: rP,
    rApoM: rA,
    semiMajorAM: a,
    semiMinorBM: b,
    vPeriKmS: vP / 1000,
    vApoKmS: vA / 1000,
    speedRatioVpToVa: vA > 1e-6 ? vP / vA : 1,
    periodMin: periodS / 60,
    angularMomentumPeri: lP,
    angularMomentumApo: lA,
    lConservationDiff: Math.abs(lP - lA),
    kPeriGJ: kPJ / 1e9,
    uPeriGJ: uPJ / 1e9,
    kApoGJ: kAJ / 1e9,
    uApoGJ: uAJ / 1e9,
    eTotalGJ: ePeri,
    eConservationDiffGJ: Math.abs(ePeri - eApo),
  };
}

export function computeEscapeTrajectoryState(params: Orbits66Params): EscapeTrajectoryResult {
  const body = CENTRAL_BODIES[params.centralBody] ?? CENTRAL_BODIES.earth;
  const m = Math.max(10, params.satelliteMassKg);
  const r0 = Math.max(1.1, params.launchRadiusInR0) * body.radiusM;
  const mu = body.muM3S2;

  const vCirc = Math.sqrt(mu / r0);
  const vEsc = Math.sqrt((2 * mu) / r0);
  const ratioC = Math.max(0.5, params.launchSpeedRatioToCirc);
  const vLaunch = ratioC * vCirc;

  const kJ = 0.5 * m * vLaunch * vLaunch;
  const uJ = -(mu * m) / r0;
  const eJ = kJ + uJ;

  // Tangential launch at r0 => eccentricity e = | (v0/v_circ)^2 - 1 |
  const ecc = Math.abs(ratioC * ratioC - 1);
  const isExactEscape = Math.abs(ratioC - Math.SQRT2) < 0.012;
  const isBound = !isExactEscape && eJ < 0;

  let conicType: EscapeTrajectoryResult['conicType'];
  if (Math.abs(ratioC - 1.0) < 0.012) {
    conicType = 'circular';
  } else if (isExactEscape) {
    conicType = 'parabolic_escape';
  } else if (ratioC < 1.0) {
    conicType = 'sub_circular_ellipse';
  } else if (ratioC < Math.SQRT2) {
    conicType = 'bound_ellipse';
  } else {
    conicType = 'hyperbolic_escape';
  }

  const semiMajorAM = isExactEscape
    ? Number.POSITIVE_INFINITY
    : -(mu * m) / (2 * eJ);
  const vInfinityMs =
    !isBound && !isExactEscape
      ? Math.sqrt(Math.max(0, vLaunch * vLaunch - vEsc * vEsc))
      : 0;

  return {
    body,
    r0M: r0,
    vCircKmS: vCirc / 1000,
    vEscKmS: vEsc / 1000,
    vLaunchKmS: vLaunch / 1000,
    speedRatioToCirc: ratioC,
    speedRatioToEsc: vLaunch / vEsc,
    conicType,
    eccentricity: isExactEscape ? 1.0 : ecc,
    semiMajorAM,
    kLaunchGJ: kJ / 1e9,
    uLaunchGJ: uJ / 1e9,
    eTotalGJ: isExactEscape ? 0 : eJ / 1e9,
    vInfinityKmS: vInfinityMs / 1000,
    isBound,
    isExactEscape,
  };
}

export function computeHohmannTransferState(params: Orbits66Params): HohmannTransferResult {
  const body = CENTRAL_BODIES[params.centralBody] ?? CENTRAL_BODIES.earth;
  const m = Math.max(10, params.satelliteMassKg);
  const r1Raw = Math.max(1.2, params.transferR1InR0);
  const r2Raw = Math.max(r1Raw + 0.3, params.transferR2InR0);
  const r1 = r1Raw * body.radiusM;
  const r2 = r2Raw * body.radiusM;
  const mu = body.muM3S2;

  const aT = 0.5 * (r1 + r2);
  const eccT = (r2 - r1) / (r2 + r1);

  const vC1 = Math.sqrt(mu / r1);
  const vC2 = Math.sqrt(mu / r2);
  const vTP = Math.sqrt(mu * (2 / r1 - 1 / aT));
  const vTA = Math.sqrt(mu * (2 / r2 - 1 / aT));

  const dv1 = vTP - vC1;
  const dv2 = vC2 - vTA;

  const e1 = -(mu * m) / (2 * r1) / 1e9;
  const eT = -(mu * m) / (2 * aT) / 1e9;
  const e2 = -(mu * m) / (2 * r2) / 1e9;

  const halfPeriodS = Math.PI * Math.sqrt((aT * aT * aT) / mu);

  return {
    body,
    r1M: r1,
    r2M: r2,
    aTransferM: aT,
    eccTransfer: eccT,
    vCirc1KmS: vC1 / 1000,
    vCirc2KmS: vC2 / 1000,
    vTransferPeriKmS: vTP / 1000,
    vTransferApoKmS: vTA / 1000,
    deltaV1KmS: dv1 / 1000,
    deltaV2KmS: dv2 / 1000,
    totalDeltaVKmS: (dv1 + dv2) / 1000,
    eCirc1GJ: e1,
    eTransferGJ: eT,
    eCirc2GJ: e2,
    workTotalNeededGJ: e2 - e1,
    transferTimeMin: halfPeriodS / 60,
  };
}

export function computeOrbits66State(params: Orbits66Params): Orbits66Result {
  return {
    circular: computeCircularOrbitState(params),
    elliptical: computeEllipticalOrbitState(params),
    escape: computeEscapeTrajectoryState(params),
    transfer: computeHohmannTransferState(params),
  };
}

// ---------------------------------------------------------------------------
// AP Physics C: Mechanics CED Topic 6.6 Suggested Skills (1.C, 2.A, 3.C)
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
  liveCheck: string;
  steps: Skill2AStep[];
}

export function buildSkill2ADerivation(
  params: Orbits66Params,
  result: Orbits66Result,
): Skill2ADerivation {
  if (params.mode === 'circular_orbit_energy') {
    const c = result.circular;
    return {
      title: 'Circular Orbit Energy Identities (EK 6.6.A.3)',
      finalExpression: 'K = −½ U = +GMm/(2r),   E_total = ½ U = −GMm/(2r) = −K',
      liveCheck: `K = +${c.kGJ.toFixed(2)} GJ, U = ${c.uGJ.toFixed(2)} GJ, E = ${c.eTotalGJ.toFixed(2)} GJ`,
      steps: [
        { stepNumber: 1, title: 'Apply Newton 2nd Law for circular gravity', symbolic: 'G M m / r² = m v² / r  ⇒  m v² = G M m / r', meaning: 'Gravity supplies the exact centripetal force.' },
        { stepNumber: 2, title: 'Express K in terms of U = −G M m / r', symbolic: 'K = ½ m v² = +G M m / (2 r) = −½ U', meaning: 'Kinetic energy is always positive half the magnitude of U.' },
        { stepNumber: 3, title: 'Add K + U for total mechanical energy', symbolic: 'E_total = K + U = −½ U + U = ½ U = −G M m / (2 r)', meaning: 'Negative total energy confirms a bound circular orbit.' },
      ],
    };
  }

  if (params.mode === 'elliptical_conservation') {
    const el = result.elliptical;
    return {
      title: 'Elliptical Speed Ratio & Total Energy (EK 6.6.A.2.ii)',
      finalExpression: 'v_p / v_a = r_a / r_p = (1 + e)/(1 − e),   E_total = −G M m / (2 a)',
      liveCheck: `v_p/v_a = ${el.speedRatioVpToVa.toFixed(2)}× · L conserved (ΔL = ${el.lConservationDiff.toExponential(1)})`,
      steps: [
        { stepNumber: 1, title: 'Zero gravitational torque ⇒ L conserved', symbolic: 'τ = r × F_g = 0  ⇒  m r_p v_p = m r_a v_a', meaning: 'At periapsis & apoapsis, v ⊥ r so sin 90° = 1.' },
        { stepNumber: 2, title: 'Solve velocity ratio directly from L', symbolic: 'v_p / v_a = r_a / r_p = (1 + e) / (1 − e)', meaning: 'Satellite moves fastest at closest approach r_p.' },
        { stepNumber: 3, title: 'Eliminate v_a in energy conservation K_p + U_p = K_a + U_a', symbolic: 'E_total = −G M m / (r_p + r_a) = −G M m / (2 a)', meaning: 'Total energy depends solely on semi-major axis a!' },
      ],
    };
  }

  if (params.mode === 'escape_trajectory') {
    const es = result.escape;
    return {
      title: 'Deriving Escape Velocity from E_total = 0 (EK 6.6.A.4.ii)',
      finalExpression: 'v_esc = √(2 G M / r) = √2 · v_circ',
      liveCheck: `v_circ = ${es.vCircKmS.toFixed(2)} km/s, v_esc = ${es.vEscKmS.toFixed(2)} km/s (ratio ${(es.vEscKmS / es.vCircKmS).toFixed(4)})`,
      steps: [
        { stepNumber: 1, title: 'Set mechanical energy at infinity to zero (EK 6.6.A.4.i)', symbolic: 'E_∞ = K_∞ + U_∞ = 0 + 0 = 0', meaning: 'At minimum escape speed, v → 0 as r → ∞.' },
        { stepNumber: 2, title: 'Apply conservation of mechanical energy', symbolic: '½ m v_esc² − G M m / r = 0', meaning: 'Satellite mass m cancels cleanly out of the equation!' },
        { stepNumber: 3, title: 'Solve for v_esc and compare to v_circ = √(GM/r)', symbolic: 'v_esc = √(2 G M / r) = √2 · v_circ', meaning: 'Only a 41.4% boost above circular speed escapes gravity.' },
      ],
    };
  }

  const tr = result.transfer;
  return {
    title: 'Orbital Energy Cost Between Two Circular Orbits',
    finalExpression: 'W_ext = ΔE = E₂ − E₁ = (G M m / 2)(1/r₁ − 1/r₂) > 0',
    liveCheck: `ΔE = +${tr.workTotalNeededGJ.toFixed(2)} GJ · v₁ = ${tr.vCirc1KmS.toFixed(2)} → v₂ = ${tr.vCirc2KmS.toFixed(2)} km/s`,
    steps: [
      { stepNumber: 1, title: 'Write circular energies at r₁ and r₂ (EK 6.6.A.3)', symbolic: 'E₁ = −G M m / (2 r₁),   E₂ = −G M m / (2 r₂)', meaning: 'Higher radius r₂ > r₁ gives less negative (larger) E₂.' },
      { stepNumber: 2, title: 'Subtract for minimum external thruster work', symbolic: 'W_ext = E₂ − E₁ = (G M m / 2)(1/r₁ − 1/r₂) > 0', meaning: 'Raising an orbit always requires positive work!' },
      { stepNumber: 3, title: 'Contrast with kinetic energy change', symbolic: 'ΔK = K₂ − K₁ = −ΔE < 0  (final speed v₂ < v₁!)', meaning: 'Half the gained ΔU comes from thrust, half from slowing K!' },
    ],
  };
}

export interface Skill2AQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<Orbits66Params>;
}

export const SKILL_2A_QUESTIONS: Skill2AQuestion[] = [
  {
    id: '66-2a-1',
    prompt: 'A satellite orbits a planet of mass M in a circular orbit of radius r with gravitational potential energy U. What are its kinetic energy K and total mechanical energy E_total?',
    choices: [
      'K = −U and E_total = 0',
      'K = −½ U and E_total = ½ U',
      'K = +½ U and E_total = (3/2) U',
      'K = −2 U and E_total = −U',
    ],
    correctIndex: 1,
    explanation: 'EK 6.6.A.3: K = +GMm/(2r) = −½ U and E_total = K + U = ½ U = −GMm/(2r).',
    preset: { mode: 'circular_orbit_energy', circRadiusInR0: 2.0 },
  },
  {
    id: '66-2a-2',
    prompt: 'A satellite in a circular orbit of radius r moves at speed v_circ. What minimum additional speed Δv must it gain instantaneously to escape the planet completely?',
    choices: ['v_circ', '(√2 − 1) v_circ', '½ v_circ', '2 v_circ'],
    correctIndex: 1,
    explanation: 'Escape speed is v_esc = √(2GM/r) = √2 · v_circ, so the required boost is Δv = v_esc − v_circ = (√2 − 1) v_circ ≈ 0.414 v_circ.',
    preset: { mode: 'escape_trajectory', launchRadiusInR0: 1.5, launchSpeedRatioToCirc: Math.SQRT2 },
  },
  {
    id: '66-2a-3',
    prompt: 'An elliptical orbit has periapsis distance r_p and apoapsis distance r_a = 3 r_p. What is the ratio of kinetic energy at periapsis to kinetic energy at apoapsis (K_p / K_a)?',
    choices: ['3', '6', '9', '1/3'],
    correctIndex: 2,
    explanation: 'By angular momentum conservation, v_p / v_a = r_a / r_p = 3. Since K ∝ v², K_p / K_a = 3² = 9!',
    preset: { mode: 'elliptical_conservation', ellipPeriapsisInR0: 1.5, ellipEccentricity: 0.5 },
  },
  {
    id: '66-2a-4',
    prompt: 'How much minimum work must thrusters do to move a satellite of mass m from a circular orbit of radius R to a circular orbit of radius 3R around planet M?',
    choices: ['+G M m / (3 R)', '+G M m / (6 R)', '−G M m / (3 R)', '+2 G M m / (3 R)'],
    correctIndex: 0,
    explanation: 'W = E_f − E_i = [−GMm/(6R)] − [−GMm/(2R)] = +GMm/(3R).',
    preset: { mode: 'hohmann_transfer', transferR1InR0: 1.5, transferR2InR0: 4.5 },
  },
  {
    id: '66-2a-5',
    prompt: 'A satellite is launched at speed v₀ = 2 v_circ from distance r₀. What is its asymptotic speed v_∞ very far away (r → ∞)?',
    choices: ['0', 'v_circ', '√2 · v_circ', '√3 · v_circ'],
    correctIndex: 2,
    explanation: '½ v_∞² = ½ v₀² − GM/r₀ = ½(4 v_c²) − v_c² = v_c² ⇒ v_∞ = √2 · v_circ!',
    preset: { mode: 'escape_trajectory', launchRadiusInR0: 1.5, launchSpeedRatioToCirc: 1.7 },
  },
];

export interface Skill3CEvidenceRow {
  label: string;
  value: string;
  tone: 'emerald' | 'amber' | 'rose' | 'sky';
}

export function buildSkill3CEvidence(
  params: Orbits66Params,
  result: Orbits66Result,
): Skill3CEvidenceRow[] {
  if (params.mode === 'circular_orbit_energy') {
    const c = result.circular;
    return [
      { label: 'Mass Ratio m / M (6.6.A.1)', value: c.massRatioMtoM.toExponential(1), tone: 'emerald' },
      { label: 'K / (−U) Virial Check', value: `${c.ratioKtoNegU.toFixed(3)} (Exact ½)`, tone: 'sky' },
      { label: 'Total Energy E_total', value: `${c.eTotalGJ.toFixed(2)} GJ (Bound < 0)`, tone: 'amber' },
      { label: 'Conserved Quantities', value: 'E_tot, U, K, L all constant', tone: 'emerald' },
    ];
  }
  if (params.mode === 'elliptical_conservation') {
    const el = result.elliptical;
    return [
      { label: 'Speed Ratio v_p / v_a', value: `${el.speedRatioVpToVa.toFixed(2)}× (= r_a / r_p)`, tone: 'sky' },
      { label: 'Angular Momentum |L_p − L_a|', value: `${el.lConservationDiff.toExponential(1)} (Const)`, tone: 'emerald' },
      { label: 'Energy |E_p − E_a|', value: `${el.eConservationDiffGJ.toExponential(1)} GJ (Const)`, tone: 'emerald' },
      { label: 'K_p vs K_a Swing', value: `${el.kPeriGJ.toFixed(1)} vs ${el.kApoGJ.toFixed(1)} GJ`, tone: 'amber' },
    ];
  }
  if (params.mode === 'escape_trajectory') {
    const es = result.escape;
    return [
      { label: 'Conic Trajectory Regime', value: es.conicType.replace(/_/g, ' '), tone: es.isExactEscape ? 'amber' : es.isBound ? 'emerald' : 'sky' },
      { label: 'Launch Speed v₀ / v_esc', value: `${es.speedRatioToEsc.toFixed(3)}`, tone: 'sky' },
      { label: 'Total Mechanical Energy E', value: `${es.eTotalGJ.toFixed(2)} GJ`, tone: es.eTotalGJ < 0 ? 'emerald' : es.eTotalGJ === 0 ? 'amber' : 'rose' },
      { label: 'Speed at Infinity v_∞', value: es.isBound ? 'Trapped (Bound)' : `${es.vInfinityKmS.toFixed(2)} km/s`, tone: 'amber' },
    ];
  }
  const tr = result.transfer;
  return [
    { label: 'Orbit 1 → Orbit 2 Speed', value: `${tr.vCirc1KmS.toFixed(2)} → ${tr.vCirc2KmS.toFixed(2)} km/s (Slower!)`, tone: 'sky' },
    { label: 'Forward Burns Δv₁ + Δv₂', value: `+${tr.deltaV1KmS.toFixed(2)} + ${tr.deltaV2KmS.toFixed(2)} km/s`, tone: 'amber' },
    { label: 'Total Energy Change ΔE', value: `+${tr.workTotalNeededGJ.toFixed(2)} GJ (Higher!)`, tone: 'emerald' },
    { label: 'Half-Ellipse Coast Time', value: `${tr.transferTimeMin.toFixed(1)} min`, tone: 'emerald' },
  ];
}

export interface Skill3CClaim {
  id: string;
  claim: string;
  verdict: 'Supported' | 'Refuted';
  cedRef: string;
  evidenceExplanation: string;
  preset: Partial<Orbits66Params>;
}

export const SKILL_3C_CLAIMS: Skill3CClaim[] = [
  {
    id: '66-3c-1',
    claim: 'In an elliptical orbit around Earth, both the satellite’s kinetic energy and gravitational potential energy stay constant because no external forces act on the system.',
    verdict: 'Refuted',
    cedRef: 'EK 6.6.A.2.ii',
    evidenceExplanation:
      'REFUTED. Only E_total and L stay constant! Gravity does positive work pulling the satellite inward toward periapsis (raising K, lowering U) and negative work as it climbs toward apoapsis.',
    preset: { mode: 'elliptical_conservation', ellipPeriapsisInR0: 1.5, ellipEccentricity: 0.6 },
  },
  {
    id: '66-3c-2',
    claim: 'Doubling the mass of a satellite in orbit does NOT change the escape velocity required from a given orbital radius r.',
    verdict: 'Supported',
    cedRef: 'EK 6.6.A.4.ii',
    evidenceExplanation:
      'SUPPORTED. Setting ½ m v_esc² − G M m / r = 0 cancels satellite mass m identically, giving v_esc = √(2GM/r) — dependent only on central mass M and radius r.',
    preset: { mode: 'escape_trajectory', satelliteMassKg: 4000, launchRadiusInR0: 1.5, launchSpeedRatioToCirc: Math.SQRT2 },
  },
  {
    id: '66-3c-3',
    claim: 'Raising a satellite from a lower circular orbit to a higher circular orbit DECREASES its total mechanical energy because its orbital speed decreases.',
    verdict: 'Refuted',
    cedRef: 'EK 6.6.A.3',
    evidenceExplanation:
      'REFUTED. E_total = −GMm/(2r) becomes LESS NEGATIVE (strictly INCREASES!) as r grows! Even though K drops by ΔK < 0, potential energy U rises by twice as much (+2|ΔK|), requiring net positive thruster work.',
    preset: { mode: 'hohmann_transfer', transferR1InR0: 1.5, transferR2InR0: 4.5 },
  },
  {
    id: '66-3c-4',
    claim: 'Because gravity always points strictly toward the central planet, its torque about the planet is zero, guaranteeing constant angular momentum L in both circular and elliptical orbits.',
    verdict: 'Supported',
    cedRef: 'EK 6.6.A.2.i–ii',
    evidenceExplanation:
      'SUPPORTED. Central force F_g is antiparallel to r (sin 180° = 0), so τ = r × F_g = 0 at every point along the orbit ⇒ dL/dt = 0 ⇒ L = constant!',
    preset: { mode: 'elliptical_conservation', ellipPeriapsisInR0: 1.4, ellipEccentricity: 0.55 },
  },
  {
    id: '66-3c-5',
    claim: 'A satellite launched at exact escape velocity v_esc has E_total = 0 and therefore slows continuously, reaching zero speed only as distance approaches infinity.',
    verdict: 'Supported',
    cedRef: 'EK 6.6.A.4.i',
    evidenceExplanation:
      'SUPPORTED. With E_total = K + U = 0 and U = −GMm/r → 0⁻ as r → ∞, kinetic energy K(r) = +GMm/r stays strictly positive at every finite distance and approaches zero asymptotically at infinity.',
    preset: { mode: 'escape_trajectory', launchRadiusInR0: 1.5, launchSpeedRatioToCirc: Math.SQRT2 },
  },
  {
    id: '66-3c-6',
    claim: 'For an Earth satellite of mass 1000 kg, Earth’s recoil motion significantly alters the satellite’s circular speed compared to a fixed central Earth model.',
    verdict: 'Refuted',
    cedRef: 'EK 6.6.A.1',
    evidenceExplanation:
      'REFUTED. Since m/M_Earth ≈ 1.7 × 10⁻²², the Earth–satellite center of mass sits within 10⁻¹⁵ m of Earth’s center — Earth’s recoil motion is completely negligible!',
    preset: { mode: 'circular_orbit_energy', centralBody: 'earth', satelliteMassKg: 1000, circRadiusInR0: 2.0 },
  },
];
