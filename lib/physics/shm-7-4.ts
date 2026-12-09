/**
 * AP Physics C: Mechanics — Unit 7, Topic 7.4: Energy of Simple Harmonic Oscillators
 * Pure deterministic physics & pedagogy engine (zero React / Three.js imports).
 *
 * Course Framework V.1 Reference (Page 131):
 * - LO 7.4.A: Describe the mechanical energy of a system exhibiting SHM.
 * - EK 7.4.A.1: E_total = U + K
 * - EK 7.4.A.2: Conservation of energy indicates that E_total of a system exhibiting SHM is constant.
 * - EK 7.4.A.3: K is at a maximum when U is at a minimum.
 * - EK 7.4.A.4: U is at a maximum when K is at a minimum.
 * - EK 7.4.A.4.i: The minimum kinetic energy of a system exhibiting SHM is zero.
 * - EK 7.4.A.4.ii: Changing amplitude changes U_max and therefore E_total (E_total = 1/2 k A^2).
 * - Suggested Skills: 1.C, 2.B, 2.D, 3.C
 */

export type Shm74Mode =
  | 'spring_energy_well'
  | 'amplitude_scaling'
  | 'system_comparison'
  | 'energy_perturbation';

export type EnergySystemKind =
  | 'horizontal_spring'
  | 'vertical_spring'
  | 'simple_pendulum';

export type PerturbationKind =
  | 'drop_turning_point'
  | 'drop_equilibrium'
  | 'damped_friction';

export type SolverTargetId =
  | 'total_and_vmax'
  | 'speed_at_x'
  | 'position_for_fraction'
  | 'amplitude_from_energy';

export interface Shm74Params {
  mode: Shm74Mode;
  isPlaying: boolean;
  simSpeed: number;

  // Core oscillator parameters
  massKg: number;       // 0.5 .. 5.0 kg
  stiffnessK: number;   // 10 .. 120 N/m
  amplitudeM: number;   // 0.2 .. 1.4 m
  phaseDeg: number;     // 0 .. 360 deg (for scrubbing & static inspection)

  // Mode 2: Dual-oscillator scaling factors (Skill 2.D)
  scaleA: number; // 0.5 .. 2.0 (A_2 / A_1)
  scaleK: number; // 0.5 .. 2.0 (k_2 / k_1)
  scaleM: number; // 0.5 .. 2.0 (m_2 / m_1)

  // Mode 3: Universal SHM systems (Horizontal, Vertical with U_min offset, Pendulum)
  systemKind: EnergySystemKind;
  verticalRefOffsetM: number; // -0.6 .. +0.6 m (shifts U_g reference zero, leaves ΔU & K invariant)
  pendulumLengthM: number;    // 0.6 .. 2.8 m
  pendulumAngleDeg: number;   // 5 .. 15 deg (small-angle SHM regime)

  // Mode 4: Mass-Drop & Nonconservative Loss Lab
  perturbationKind: PerturbationKind;
  addedMassKg: number;      // 0.5 .. 4.0 kg dropped mass
  perturbationApplied: boolean; // false = before drop, true = after drop
  dampingCoeffB: number;    // 0.1 .. 1.2 N·s/m for damped comparison

  // Skill 2.B interactive calculator inputs
  solverTarget: SolverTargetId;
  queryPositionFrac: number; // -1 .. +1 (x / A)
  queryUFraction: number;    // 0.1 .. 0.9 (target U / E_total)

  // Visual toggles
  showEnergyWell3D: boolean;
  showEnergyBars3D: boolean;
  showVelocityVector: boolean;
  showForceVector: boolean;
}

export const GRAVITY_G = 9.81;

export const DEFAULT_SHM74_PARAMS: Shm74Params = {
  mode: 'spring_energy_well',
  isPlaying: true,
  simSpeed: 1.0,

  massKg: 2.0,
  stiffnessK: 40,
  amplitudeM: 0.8,
  phaseDeg: 45,

  scaleA: 2.0,
  scaleK: 1.0,
  scaleM: 1.0,

  systemKind: 'vertical_spring',
  verticalRefOffsetM: 0.0,
  pendulumLengthM: 1.5,
  pendulumAngleDeg: 12,

  perturbationKind: 'drop_equilibrium',
  addedMassKg: 2.0,
  perturbationApplied: true,
  dampingCoeffB: 0.45,

  solverTarget: 'speed_at_x',
  queryPositionFrac: 0.5,
  queryUFraction: 0.5,

  showEnergyWell3D: true,
  showEnergyBars3D: true,
  showVelocityVector: true,
  showForceVector: true,
};

export interface EnergyInstant {
  x: number;          // displacement from equilibrium (m) or arc s for pendulum
  v: number;          // velocity (m/s)
  fNet: number;       // restoring force (N)
  uJ: number;         // total potential energy U (J)
  uSpringJ: number;   // spring component (J)
  uGravJ: number;     // gravitational component (J)
  kJ: number;         // kinetic energy K (J)
  eTotalJ: number;    // mechanical energy U + K (J)
  eThermalJ: number;  // dissipated thermal energy (J, zero for conservative SHM)
  uMinJ: number;      // minimum potential energy at equilibrium
  uMaxJ: number;      // maximum potential energy at turning points
  kMaxJ: number;      // maximum kinetic energy at equilibrium
  amplitudeM: number; // active amplitude (m)
}

export interface EnergyVsXPoint {
  x: number;
  xNorm: number; // -1 .. +1
  uJ: number;
  kJ: number;
  eTotalJ: number;
}

export interface EnergyVsTPoint {
  tNorm: number; // 0 .. 1 (one full oscillation period T)
  tSec: number;
  x: number;
  uJ: number;
  kJ: number;
  eTotalJ: number;
  eThermalJ: number;
}

export interface ScalingComparison {
  oscA: {
    massKg: number;
    stiffnessK: number;
    amplitudeM: number;
    eTotalJ: number;
    uMaxJ: number;
    kMaxJ: number;
    vMaxMS: number;
    periodSec: number;
    equalSplitXM: number;
  };
  oscB: {
    massKg: number;
    stiffnessK: number;
    amplitudeM: number;
    eTotalJ: number;
    uMaxJ: number;
    kMaxJ: number;
    vMaxMS: number;
    periodSec: number;
    equalSplitXM: number;
  };
  ratioE: number;
  ratioUMax: number;
  ratioKMax: number;
  ratioVMax: number;
  ratioPeriod: number;
  ratioEqualSplitX: number;
}

export interface PerturbationSummary {
  kind: PerturbationKind;
  eBeforeJ: number;
  eAfterJ: number;
  eThermalLossJ: number;
  fractionRetained: number;
  ampBeforeM: number;
  ampAfterM: number;
  massBeforeKg: number;
  massAfterKg: number;
  vMaxBeforeMS: number;
  vMaxAfterMS: number;
  periodBeforeSec: number;
  periodAfterSec: number;
  isConservativeShm: boolean;
  summaryNote: string;
}

export interface AuditStationRow {
  label: string;
  xNorm: number;
  xM: number;
  uJ: number;
  kJ: number;
  eSumJ: number;
  uPct: number;
  kPct: number;
  speedMS: number;
}

export interface SolverStep {
  title: string;
  formula: string;
  substitution: string;
  result: string;
}

export interface SolverPathway {
  target: SolverTargetId;
  headline: string;
  finalValueWithUnits: string;
  steps: SolverStep[];
}

export interface Shm74ComputedState {
  // Core summary of active oscillator
  activeAmplitudeM: number;
  activeEffectiveK: number;
  activeMassKg: number;
  omegaRadS: number;
  periodSec: number;
  energyPeriodSec: number; // T / 2!
  eTotalJ: number;
  uMinJ: number;
  uMaxJ: number;
  kMinJ: number; // always 0 in SHM (EK 7.4.A.4.i)
  kMaxJ: number;
  vMaxMS: number;
  equalSplitXM: number; // A / sqrt(2)
  verticalYEqM: number;

  // Graph datasets (Skill 1.C)
  energyVsX: EnergyVsXPoint[];
  energyVsT: EnergyVsTPoint[];

  // Scaling comparison (Skill 2.D)
  scaling: ScalingComparison;

  // Perturbation summary (Mode 4)
  perturbation: PerturbationSummary;

  // Skill 2.B step-by-step computational pathway
  solverPathway: SolverPathway;

  // Skill 3.C conservation audit table (6 iconic positions)
  auditStations: AuditStationRow[];

  // Static snapshot at params.phaseDeg
  snapshotAtPhase: EnergyInstant;
}

// ---------------------------------------------------------------------------
// Active Oscillator Effective Parameters Helper
// ---------------------------------------------------------------------------

function resolveEffectiveSystem(params: Shm74Params): {
  m: number;
  kEff: number;
  A: number;
  uMinJ: number;
  yEqM: number;
  eBeforePerturbJ: number;
  eThermalStaticJ: number;
} {
  const m0 = params.massKg;
  const k0 = params.stiffnessK;
  const A0 = params.amplitudeM;
  const e0 = 0.5 * k0 * A0 * A0;

  if (params.mode === 'system_comparison') {
    if (params.systemKind === 'vertical_spring') {
      const yEq = (m0 * GRAVITY_G) / k0;
      // Measuring y upward from equilibrium: U_s(y) + U_g(y) = U_min + 1/2 k y^2
      // where U_min = 1/2 k y_eq^2 - m g y_ref
      const uMin = 0.5 * k0 * yEq * yEq - m0 * GRAVITY_G * params.verticalRefOffsetM;
      return {
        m: m0,
        kEff: k0,
        A: A0,
        uMinJ: uMin,
        yEqM: yEq,
        eBeforePerturbJ: uMin + e0,
        eThermalStaticJ: 0,
      };
    }
    if (params.systemKind === 'simple_pendulum') {
      const L = params.pendulumLengthM;
      const theta0 = (params.pendulumAngleDeg * Math.PI) / 180;
      const kEff = (m0 * GRAVITY_G) / L; // F_t ≈ -(mg/L) s
      const sAmp = L * theta0;
      return {
        m: m0,
        kEff,
        A: sAmp,
        uMinJ: 0,
        yEqM: 0,
        eBeforePerturbJ: 0.5 * kEff * sAmp * sAmp,
        eThermalStaticJ: 0,
      };
    }
  }

  if (params.mode === 'energy_perturbation' && params.perturbationApplied) {
    if (params.perturbationKind === 'drop_turning_point') {
      return {
        m: m0 + params.addedMassKg,
        kEff: k0,
        A: A0,
        uMinJ: 0,
        yEqM: 0,
        eBeforePerturbJ: e0,
        eThermalStaticJ: 0,
      };
    }
    if (params.perturbationKind === 'drop_equilibrium') {
      const mAfter = m0 + params.addedMassKg;
      const frac = m0 / mAfter;
      const aAfter = A0 * Math.sqrt(frac);
      const eAfter = e0 * frac;
      return {
        m: mAfter,
        kEff: k0,
        A: aAfter,
        uMinJ: 0,
        yEqM: 0,
        eBeforePerturbJ: e0,
        eThermalStaticJ: e0 - eAfter,
      };
    }
  }

  return {
    m: m0,
    kEff: k0,
    A: A0,
    uMinJ: 0,
    yEqM: (m0 * GRAVITY_G) / k0,
    eBeforePerturbJ: e0,
    eThermalStaticJ: 0,
  };
}

/**
 * Evaluate exact instantaneous energy & kinematics at simulation time tSec.
 */
export function evaluateShm74AtTime(params: Shm74Params, tSec: number): EnergyInstant {
  const eff = resolveEffectiveSystem(params);
  const omega0 = Math.sqrt(eff.kEff / eff.m);

  // Special case: Damped friction (nonconservative energy decay contrast in Mode 4)
  if (
    params.mode === 'energy_perturbation' &&
    params.perturbationKind === 'damped_friction' &&
    params.perturbationApplied
  ) {
    const m = params.massKg;
    const k = params.stiffnessK;
    const A = params.amplitudeM;
    const w0 = Math.sqrt(k / m);
    const gamma = Math.min(w0 * 0.45, params.dampingCoeffB / (2 * m));
    const wd = Math.sqrt(Math.max(1e-6, w0 * w0 - gamma * gamma));
    const eInit = 0.5 * k * A * A;

    // Loop cleanly every 5.5 periods so students can watch full decay repeatedly
    const T0 = (2 * Math.PI) / w0;
    const loopT = T0 * 5.0;
    const tau = ((tSec % loopT) + loopT) % loopT;

    const env = Math.exp(-gamma * tau);
    const cosTerm = Math.cos(wd * tau);
    const sinTerm = Math.sin(wd * tau);
    // Initial condition x(0) = A, v(0) = 0 -> x(t) = A e^(-gamma t) [cos(wd t) + (gamma/wd) sin(wd t)]
    const x = A * env * (cosTerm + (gamma / wd) * sinTerm);
    const v = -A * env * ((w0 * w0) / wd) * sinTerm;
    const uJ = 0.5 * k * x * x;
    const kJ = 0.5 * m * v * v;
    const eMech = uJ + kJ;
    const eTherm = Math.max(0, eInit - eMech);
    return {
      x,
      v,
      fNet: -k * x - params.dampingCoeffB * v,
      uJ,
      uSpringJ: uJ,
      uGravJ: 0,
      kJ,
      eTotalJ: eMech,
      eThermalJ: eTherm,
      uMinJ: 0,
      uMaxJ: eInit,
      kMaxJ: eInit,
      amplitudeM: A * env,
    };
  }

  // Exact conservative SHM
  const cosPhi = Math.cos(omega0 * tSec);
  const sinPhi = Math.sin(omega0 * tSec);
  const x = eff.A * cosPhi;
  const v = -eff.A * omega0 * sinPhi;
  const fNet = -eff.kEff * x;
  const kJ = 0.5 * eff.m * v * v;
  const deltaUJ = 0.5 * eff.kEff * x * x;
  const uJ = eff.uMinJ + deltaUJ;
  const kMaxJ = 0.5 * eff.kEff * eff.A * eff.A;
  const eTotalJ = eff.uMinJ + kMaxJ;

  // Component breakdown for vertical spring
  let uSpringJ = uJ;
  let uGravJ = 0;
  if (params.mode === 'system_comparison' && params.systemKind === 'vertical_spring') {
    const stretch = eff.yEqM - x; // x is upward displacement from y_eq
    uSpringJ = 0.5 * eff.kEff * stretch * stretch;
    uGravJ = eff.m * GRAVITY_G * (x - params.verticalRefOffsetM);
  } else if (params.mode === 'system_comparison' && params.systemKind === 'simple_pendulum') {
    uSpringJ = 0;
    uGravJ = uJ;
  }

  return {
    x,
    v,
    fNet,
    uJ,
    uSpringJ,
    uGravJ,
    kJ,
    eTotalJ,
    eThermalJ: eff.eThermalStaticJ,
    uMinJ: eff.uMinJ,
    uMaxJ: eff.uMinJ + kMaxJ,
    kMaxJ,
    amplitudeM: eff.A,
  };
}

/**
 * Evaluate Scaling Pair (Oscillator B) at time tSec for Mode 2 dual-rail viewport.
 */
export function evaluateScaledOscBAtTime(params: Shm74Params, tSec: number): EnergyInstant {
  const mB = params.massKg * params.scaleM;
  const kB = params.stiffnessK * params.scaleK;
  const aB = params.amplitudeM * params.scaleA;
  const wB = Math.sqrt(kB / mB);
  const x = aB * Math.cos(wB * tSec);
  const v = -aB * wB * Math.sin(wB * tSec);
  const uJ = 0.5 * kB * x * x;
  const kJ = 0.5 * mB * v * v;
  const eTot = 0.5 * kB * aB * aB;
  return {
    x,
    v,
    fNet: -kB * x,
    uJ,
    uSpringJ: uJ,
    uGravJ: 0,
    kJ,
    eTotalJ: eTot,
    eThermalJ: 0,
    uMinJ: 0,
    uMaxJ: eTot,
    kMaxJ: eTot,
    amplitudeM: aB,
  };
}

// ---------------------------------------------------------------------------
// Skill 2.B Step-by-Step Computational Pathway Builder
// ---------------------------------------------------------------------------

function buildSolverPathway(
  params: Shm74Params,
  m: number,
  kEff: number,
  A: number,
  uMinJ: number,
): SolverPathway {
  const eActive = 0.5 * kEff * A * A;
  const eTot = uMinJ + eActive;
  const vMax = A * Math.sqrt(kEff / m);

  if (params.solverTarget === 'total_and_vmax') {
    return {
      target: 'total_and_vmax',
      headline: 'Compute E_total & v_max from (k, m, A)',
      finalValueWithUnits: `E = ${eActive.toFixed(2)} J, v_max = ${vMax.toFixed(2)} m/s`,
      steps: [
        {
          title: '1. Find Total Oscillatory Energy (EK 7.4.A.4.ii)',
          formula: 'E_osc = ½ k A²',
          substitution: `½ (${kEff.toFixed(1)} N/m)(${A.toFixed(2)} m)²`,
          result: `${eActive.toFixed(2)} J`,
        },
        {
          title: '2. Apply Conservation at Equilibrium (EK 7.4.A.3)',
          formula: 'K_max = E_osc = ½ m v_max²',
          substitution: `½ (${m.toFixed(1)} kg) v_max² = ${eActive.toFixed(2)} J`,
          result: `v_max² = ${((2 * eActive) / m).toFixed(2)} m²/s²`,
        },
        {
          title: '3. Solve for Maximum Speed',
          formula: 'v_max = √(2 K_max / m) = A √(k / m)',
          substitution: `√(2 · ${eActive.toFixed(2)} / ${m.toFixed(1)})`,
          result: `${vMax.toFixed(2)} m/s`,
        },
      ],
    };
  }

  if (params.solverTarget === 'speed_at_x') {
    const xQuery = params.queryPositionFrac * A;
    const uAtX = 0.5 * kEff * xQuery * xQuery;
    const kAtX = Math.max(0, eActive - uAtX);
    const vAtX = Math.sqrt((2 * kAtX) / m);
    return {
      target: 'speed_at_x',
      headline: `Compute Speed |v| at x = ${xQuery.toFixed(2)} m (${(params.queryPositionFrac * 100).toFixed(0)}% A)`,
      finalValueWithUnits: `|v| = ${vAtX.toFixed(2)} m/s`,
      steps: [
        {
          title: '1. Total Energy from Amplitude',
          formula: 'E_total = ½ k A²',
          substitution: `½ (${kEff.toFixed(1)})(${A.toFixed(2)})²`,
          result: `${eActive.toFixed(2)} J`,
        },
        {
          title: '2. Potential Energy at Position x',
          formula: 'U(x) = ½ k x²',
          substitution: `½ (${kEff.toFixed(1)})(${xQuery.toFixed(2)})²`,
          result: `${uAtX.toFixed(2)} J (${((uAtX / Math.max(1e-6, eActive)) * 100).toFixed(1)}% of E)`,
        },
        {
          title: '3. Subtract to Get Kinetic Energy (EK 7.4.A.1–2)',
          formula: 'K(x) = E_total − U(x)',
          substitution: `${eActive.toFixed(2)} J − ${uAtX.toFixed(2)} J`,
          result: `${kAtX.toFixed(2)} J`,
        },
        {
          title: '4. Convert Kinetic Energy to Speed',
          formula: '|v(x)| = √(2 K / m)',
          substitution: `√(2 · ${kAtX.toFixed(2)} / ${m.toFixed(1)})`,
          result: `${vAtX.toFixed(2)} m/s`,
        },
      ],
    };
  }

  if (params.solverTarget === 'position_for_fraction') {
    const fU = params.queryUFraction;
    const uTarget = fU * eActive;
    const xTarget = A * Math.sqrt(fU);
    return {
      target: 'position_for_fraction',
      headline: `Find |x| where U = ${(fU * 100).toFixed(0)}% of E_total`,
      finalValueWithUnits: `|x| = ±${xTarget.toFixed(3)} m (${(Math.sqrt(fU) * 100).toFixed(1)}% A)`,
      steps: [
        {
          title: '1. Set Target Potential Energy Fraction',
          formula: 'U(x) = f_U · E_total',
          substitution: `${fU.toFixed(2)} · (${eActive.toFixed(2)} J)`,
          result: `${uTarget.toFixed(2)} J`,
        },
        {
          title: '2. Substitute Spring Potential Energy',
          formula: '½ k x² = f_U · (½ k A²)',
          substitution: `x² = ${fU.toFixed(2)} · (${A.toFixed(2)} m)²`,
          result: `x² = ${(fU * A * A).toFixed(4)} m²`,
        },
        {
          title: '3. Take Square Root (Quadratic Dependence!)',
          formula: '|x| = A √(f_U)',
          substitution: `${A.toFixed(2)} m · √(${fU.toFixed(2)})`,
          result: `±${xTarget.toFixed(3)} m`,
        },
      ],
    };
  }

  // amplitude_from_energy
  const aRecovered = Math.sqrt((2 * eActive) / kEff);
  return {
    target: 'amplitude_from_energy',
    headline: 'Compute Amplitude A from Known E_total & k',
    finalValueWithUnits: `A = ${aRecovered.toFixed(3)} m (E_tot = ${eTot.toFixed(2)} J)`,
    steps: [
      {
        title: '1. Relate Turning-Point U_max to E_total (EK 7.4.A.4)',
        formula: 'At x = ±A, K = 0 ⇒ U_max = E_osc = ½ k A²',
        substitution: `${eActive.toFixed(2)} J = ½ (${kEff.toFixed(1)} N/m) A²`,
        result: `A² = ${((2 * eActive) / kEff).toFixed(4)} m²`,
      },
      {
        title: '2. Solve for Amplitude A',
        formula: 'A = √(2 E_osc / k)',
        substitution: `√(2 · ${eActive.toFixed(2)} / ${kEff.toFixed(1)})`,
        result: `${aRecovered.toFixed(3)} m`,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Master Compute Function
// ---------------------------------------------------------------------------

export function computeShm74State(params: Shm74Params): Shm74ComputedState {
  const eff = resolveEffectiveSystem(params);
  const m = eff.m;
  const kEff = eff.kEff;
  const A = eff.A;
  const omega = Math.sqrt(kEff / m);
  const periodSec = (2 * Math.PI) / omega;
  const energyPeriodSec = periodSec / 2;
  const kMaxJ = 0.5 * kEff * A * A;
  const eTotalJ = eff.uMinJ + kMaxJ;
  const uMaxJ = eTotalJ;
  const vMaxMS = A * omega;
  const equalSplitXM = A / Math.SQRT2;

  // 1. Energy vs. Position x curve (49 points from -A to +A)
  const energyVsX: EnergyVsXPoint[] = [];
  const xSteps = 48;
  for (let i = 0; i <= xSteps; i++) {
    const xNorm = -1 + (2 * i) / xSteps;
    const x = xNorm * A;
    const uJ = eff.uMinJ + 0.5 * kEff * x * x;
    const kJ = Math.max(0, eTotalJ - uJ);
    energyVsX.push({ x, xNorm, uJ, kJ, eTotalJ });
  }

  // 2. Energy vs. Time t curve (96 steps over 1 full oscillation period T, or 3 periods if damped)
  const isDamped =
    params.mode === 'energy_perturbation' &&
    params.perturbationKind === 'damped_friction' &&
    params.perturbationApplied;
  const tSpan = isDamped ? periodSec * 3.0 : periodSec;
  const tSteps = 96;
  const energyVsT: EnergyVsTPoint[] = [];
  for (let i = 0; i <= tSteps; i++) {
    const tNorm = i / tSteps;
    const tSec = tNorm * tSpan;
    const inst = evaluateShm74AtTime(params, tSec);
    energyVsT.push({
      tNorm,
      tSec,
      x: inst.x,
      uJ: inst.uJ,
      kJ: inst.kJ,
      eTotalJ: inst.eTotalJ,
      eThermalJ: inst.eThermalJ,
    });
  }

  // 3. Mode 2 & Skill 2.D Scaling Comparison (Oscillator A vs Scaled Oscillator B)
  const mA = params.massKg;
  const kA = params.stiffnessK;
  const aA = params.amplitudeM;
  const eA = 0.5 * kA * aA * aA;
  const vA = aA * Math.sqrt(kA / mA);
  const tA = 2 * Math.PI * Math.sqrt(mA / kA);

  const mB = mA * params.scaleM;
  const kB = kA * params.scaleK;
  const aB = aA * params.scaleA;
  const eB = 0.5 * kB * aB * aB;
  const vB = aB * Math.sqrt(kB / mB);
  const tB = 2 * Math.PI * Math.sqrt(mB / kB);

  const scaling: ScalingComparison = {
    oscA: {
      massKg: mA,
      stiffnessK: kA,
      amplitudeM: aA,
      eTotalJ: eA,
      uMaxJ: eA,
      kMaxJ: eA,
      vMaxMS: vA,
      periodSec: tA,
      equalSplitXM: aA / Math.SQRT2,
    },
    oscB: {
      massKg: mB,
      stiffnessK: kB,
      amplitudeM: aB,
      eTotalJ: eB,
      uMaxJ: eB,
      kMaxJ: eB,
      vMaxMS: vB,
      periodSec: tB,
      equalSplitXM: aB / Math.SQRT2,
    },
    ratioE: eB / Math.max(1e-9, eA),
    ratioUMax: eB / Math.max(1e-9, eA),
    ratioKMax: eB / Math.max(1e-9, eA),
    ratioVMax: vB / Math.max(1e-9, vA),
    ratioPeriod: tB / Math.max(1e-9, tA),
    ratioEqualSplitX: aB / Math.max(1e-9, aA),
  };

  // 4. Mode 4 Perturbation Summary
  const mAfterDrop = params.massKg + params.addedMassKg;
  const eBefore = 0.5 * params.stiffnessK * params.amplitudeM * params.amplitudeM;
  const tBefore = 2 * Math.PI * Math.sqrt(params.massKg / params.stiffnessK);
  const vBefore = params.amplitudeM * Math.sqrt(params.stiffnessK / params.massKg);

  let perturbation: PerturbationSummary;
  if (params.perturbationKind === 'drop_turning_point') {
    const tAfter = 2 * Math.PI * Math.sqrt(mAfterDrop / params.stiffnessK);
    const vAfter = params.amplitudeM * Math.sqrt(params.stiffnessK / mAfterDrop);
    perturbation = {
      kind: 'drop_turning_point',
      eBeforeJ: eBefore,
      eAfterJ: eBefore,
      eThermalLossJ: 0,
      fractionRetained: 1.0,
      ampBeforeM: params.amplitudeM,
      ampAfterM: params.amplitudeM,
      massBeforeKg: params.massKg,
      massAfterKg: mAfterDrop,
      vMaxBeforeMS: vBefore,
      vMaxAfterMS: vAfter,
      periodBeforeSec: tBefore,
      periodAfterSec: tAfter,
      isConservativeShm: true,
      summaryNote:
        'Mass added at x = ±A where K = 0: zero kinetic energy is dissipated, so E_total = ½kA² and amplitude A remain UNCHANGED!',
    };
  } else if (params.perturbationKind === 'drop_equilibrium') {
    const frac = params.massKg / mAfterDrop;
    const eAfter = eBefore * frac;
    const aAfter = params.amplitudeM * Math.sqrt(frac);
    const tAfter = 2 * Math.PI * Math.sqrt(mAfterDrop / params.stiffnessK);
    const vAfter = vBefore * frac;
    perturbation = {
      kind: 'drop_equilibrium',
      eBeforeJ: eBefore,
      eAfterJ: eAfter,
      eThermalLossJ: eBefore - eAfter,
      fractionRetained: frac,
      ampBeforeM: params.amplitudeM,
      ampAfterM: aAfter,
      massBeforeKg: params.massKg,
      massAfterKg: mAfterDrop,
      vMaxBeforeMS: vBefore,
      vMaxAfterMS: vAfter,
      periodBeforeSec: tBefore,
      periodAfterSec: tAfter,
      isConservativeShm: false,
      summaryNote:
        'Mass dropped at x = 0 where K = E_total: inelastic collision conserves momentum p, dissipating ΔE_th = [Δm/(m+Δm)]E₀ and shrinking amplitude to A√(m/(m+Δm))!',
    };
  } else {
    const tAfterOne = evaluateShm74AtTime(
      { ...params, mode: 'energy_perturbation', perturbationKind: 'damped_friction', perturbationApplied: true },
      tBefore,
    );
    perturbation = {
      kind: 'damped_friction',
      eBeforeJ: eBefore,
      eAfterJ: tAfterOne.eTotalJ,
      eThermalLossJ: tAfterOne.eThermalJ,
      fractionRetained: tAfterOne.eTotalJ / Math.max(1e-9, eBefore),
      ampBeforeM: params.amplitudeM,
      ampAfterM: tAfterOne.amplitudeM,
      massBeforeKg: params.massKg,
      massAfterKg: params.massKg,
      vMaxBeforeMS: vBefore,
      vMaxAfterMS: vBefore * (tAfterOne.amplitudeM / Math.max(1e-9, params.amplitudeM)),
      periodBeforeSec: tBefore,
      periodAfterSec: tBefore,
      isConservativeShm: false,
      summaryNote:
        'Nonconservative friction performs negative work each cycle, converting mechanical energy E = U + K into thermal energy so amplitude decays over time.',
    };
  }

  // 5. Skill 2.B Computational Pathway
  const solverPathway = buildSolverPathway(params, m, kEff, A, eff.uMinJ);

  // 6. Skill 3.C Audit Stations (6 key positions proving E_total = U + K = const)
  const stationDefs: Array<{ label: string; xNorm: number }> = [
    { label: '−A (Turn)', xNorm: -1 },
    { label: '−A/√2', xNorm: -1 / Math.SQRT2 },
    { label: '−½A', xNorm: -0.5 },
    { label: '0 (Eq)', xNorm: 0 },
    { label: '+½A', xNorm: 0.5 },
    { label: '+A (Turn)', xNorm: 1 },
  ];

  const auditStations: AuditStationRow[] = stationDefs.map((st) => {
    const xM = st.xNorm * A;
    const deltaU = 0.5 * kEff * xM * xM;
    const uJ = eff.uMinJ + deltaU;
    const kJ = Math.max(0, kMaxJ - deltaU);
    const eSumJ = uJ + kJ;
    const uPct = kMaxJ > 1e-9 ? (deltaU / kMaxJ) * 100 : 0;
    const kPct = kMaxJ > 1e-9 ? (kJ / kMaxJ) * 100 : 0;
    const speedMS = Math.sqrt((2 * kJ) / m);
    return {
      label: st.label,
      xNorm: st.xNorm,
      xM,
      uJ,
      kJ,
      eSumJ,
      uPct,
      kPct,
      speedMS,
    };
  });

  // 7. Static snapshot at params.phaseDeg
  const snapT = (params.phaseDeg / 360) * periodSec;
  const snapshotAtPhase = evaluateShm74AtTime(params, snapT);

  return {
    activeAmplitudeM: A,
    activeEffectiveK: kEff,
    activeMassKg: m,
    omegaRadS: omega,
    periodSec,
    energyPeriodSec,
    eTotalJ,
    uMinJ: eff.uMinJ,
    uMaxJ,
    kMinJ: 0,
    kMaxJ,
    vMaxMS,
    equalSplitXM,
    verticalYEqM: eff.yEqM,
    energyVsX,
    energyVsT,
    scaling,
    perturbation,
    solverPathway,
    auditStations,
    snapshotAtPhase,
  };
}

// ---------------------------------------------------------------------------
// Curated AP Physics C Suggested Skill Banks (2.B, 2.D, 3.C)
// ---------------------------------------------------------------------------

export interface Skill74Question {
  id: string;
  skill: '2.B' | '2.D' | '3.C';
  claim?: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  cedRef: string;
  explanation: string;
  applyPreset?: Partial<Shm74Params>;
}

export const SKILL_2B_QUESTIONS: Skill74Question[] = [
  {
    id: 'q2b-half-amp',
    skill: '2.B',
    prompt:
      'A 2.0 kg block on a 50 N/m horizontal spring oscillates with amplitude A = 0.40 m (E_total = 4.0 J). What is its kinetic energy K when passing through x = +0.20 m (half the amplitude)?',
    choices: ['1.0 J', '2.0 J', '3.0 J', '4.0 J'],
    correctIndex: 2,
    cedRef: 'EK 7.4.A.1 & 7.4.A.4.ii',
    explanation:
      'At x = A/2 = 0.20 m, U = ½(50)(0.20)² = 1.0 J (one-quarter of E_total). By conservation (7.4.A.1–2), K = E_total − U = 4.0 − 1.0 = 3.0 J (three-quarters of E_total!).',
    applyPreset: { mode: 'spring_energy_well', massKg: 2.0, stiffnessK: 50, amplitudeM: 0.4, phaseDeg: 60, isPlaying: false },
  },
  {
    id: 'q2b-equal-split',
    skill: '2.B',
    prompt:
      'A spring-block SHM system has amplitude A = 1.00 m. At what displacement |x| does the system have equal kinetic and potential energy (K = U = ½ E_total)?',
    choices: ['0.25 m', '0.50 m', '0.71 m (A / √2)', '0.87 m'],
    correctIndex: 2,
    cedRef: 'EK 7.4.A.1 & 7.4.A.4.ii',
    explanation:
      'Setting ½kx² = ½(½kA²) gives x² = A²/2 ⇒ |x| = A/√2 ≈ 0.707 m.',
    applyPreset: { mode: 'spring_energy_well', amplitudeM: 1.0, phaseDeg: 45, isPlaying: false },
  },
  {
    id: 'q2b-vmax',
    skill: '2.B',
    prompt:
      'A 0.50 kg mass oscillates on a k = 200 N/m spring with total energy E_total = 9.0 J. What is the maximum speed v_max of the mass?',
    choices: ['3.0 m/s', '6.0 m/s', '9.0 m/s', '18 m/s'],
    correctIndex: 1,
    cedRef: 'EK 7.4.A.3',
    explanation:
      'At equilibrium U = U_min = 0, so K_max = E_total = 9.0 J = ½(0.50 kg)v_max² ⇒ v_max² = 36 ⇒ v_max = 6.0 m/s.',
    applyPreset: { mode: 'spring_energy_well', massKg: 0.5, stiffnessK: 100, amplitudeM: 0.42, phaseDeg: 90, isPlaying: false },
  },
];

export const SKILL_2D_QUESTIONS: Skill74Question[] = [
  {
    id: 'q2d-double-amp',
    skill: '2.D',
    prompt:
      'If the amplitude A of a horizontal spring-block oscillator is tripled (3A) while k and m stay fixed, by what factor does E_total = U_max = K_max change?',
    choices: ['Unchanged (1×)', '3×', '6×', '9×'],
    correctIndex: 3,
    cedRef: 'EK 7.4.A.4.ii',
    explanation:
      'Because E_total = ½kA² depends quadratically on A, tripling A multiplies E_total (and both U_max and K_max) by 3² = 9×.',
    applyPreset: { mode: 'amplitude_scaling', scaleA: 2.0, scaleK: 1.0, scaleM: 1.0 },
  },
  {
    id: 'q2d-double-mass',
    skill: '2.D',
    prompt:
      'A horizontal spring-block system is released from rest at the same amplitude A, but the block mass is doubled (2m). How do E_total and v_max change?',
    choices: [
      'E_total doubles and v_max stays the same.',
      'E_total stays the same (1×), while v_max decreases by factor 1/√2.',
      'Both E_total and v_max decrease by half.',
      'E_total quadruples and v_max doubles.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.4.A.3 & 7.4.A.4.ii',
    explanation:
      'E_total = ½kA² is independent of mass m! With K_max = ½(2m)v_max² unchanged, v_max scales as 1/√m = 1/√2.',
    applyPreset: { mode: 'amplitude_scaling', scaleA: 1.0, scaleK: 1.0, scaleM: 2.0 },
  },
  {
    id: 'q2d-double-k-half-a',
    skill: '2.D',
    prompt:
      'Oscillator B has twice the spring constant (2k) and half the amplitude (½A) of Oscillator A. What is the ratio E_B / E_A?',
    choices: ['2', '1', '½', '¼'],
    correctIndex: 2,
    cedRef: 'EK 7.4.A.4.ii',
    explanation:
      'E_B / E_A = (k_B/k_A)(A_B/A_A)² = (2)(½)² = 2 × ¼ = ½.',
    applyPreset: { mode: 'amplitude_scaling', scaleA: 0.5, scaleK: 2.0, scaleM: 1.0 },
  },
  {
    id: 'q2d-energy-freq',
    skill: '2.D',
    prompt:
      'If an SHM oscillator has position oscillation frequency f = 2.0 Hz (period T = 0.50 s), how many times per second does kinetic energy K(t) reach its maximum?',
    choices: ['1.0 Hz (every 2T)', '2.0 Hz (every T)', '4.0 Hz (every T/2)', '8.0 Hz (every T/4)'],
    correctIndex: 2,
    cedRef: 'EK 7.4.A.1 & 7.4.A.3',
    explanation:
      'The block passes through equilibrium twice per full cycle (going left and going right), so K(t) = E sin²(ωt) peaks at 2f = 4.0 Hz (energy period T/2).',
    applyPreset: { mode: 'spring_energy_well' },
  },
];

export const SKILL_3C_QUESTIONS: Skill74Question[] = [
  {
    id: 'q3c-drop-turn',
    skill: '3.C',
    claim: 'Dropping a clay lump vertically onto a horizontal SHM block at a turning point (x = +A) does NOT change its total mechanical energy or amplitude.',
    prompt: 'Which physical principle and evidence best justify this claim?',
    choices: [
      'Momentum is zero at x = +A because v = 0, so K = 0 before and after the drop (EK 7.4.A.4.i) and all energy is stored in the spring as U_max = ½kA².',
      'Friction between the clay and block increases spring stiffness k.',
      'Kinetic energy is maximum at x = +A so the collision is perfectly elastic.',
      'Total energy is always conserved in every inelastic collision regardless of position.',
    ],
    correctIndex: 0,
    cedRef: 'EK 7.4.A.4 & 7.4.A.4.i–ii',
    explanation:
      'At a turning point, K_min = 0 (7.4.A.4.i) and U = U_max = ½kA². Adding mass when v = 0 dissipates zero kinetic energy, leaving E_total and A unchanged!',
    applyPreset: { mode: 'energy_perturbation', perturbationKind: 'drop_turning_point', perturbationApplied: true },
  },
  {
    id: 'q3c-drop-eq',
    skill: '3.C',
    claim: 'Dropping an identical mass m onto the oscillating block as it passes through equilibrium (x = 0) reduces the oscillation amplitude by factor 1/√2.',
    prompt: 'Which evidence and conservation principles justify this claim?',
    choices: [
      'At x = 0, U = U_max so half the spring energy disappears.',
      'At x = 0, K = E_total is maximum; conserving horizontal momentum cuts speed in half (v/2), cutting K = E_total in half (½E₀), which requires A′ = A/√2 via E = ½kA².',
      'Adding mass always shrinks amplitude by 50% regardless of where it lands.',
      'The spring constant k drops by half when mass doubles.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.4.A.3 & 7.4.A.4.ii',
    explanation:
      'At equilibrium, all energy is kinetic (7.4.A.3). Doubling mass at constant momentum halves K_max (E′ = ½E₀); since E ∝ A² (7.4.A.4.ii), A′ = A/√2!',
    applyPreset: { mode: 'energy_perturbation', perturbationKind: 'drop_equilibrium', addedMassKg: 2.0, massKg: 2.0, perturbationApplied: true },
  },
  {
    id: 'q3c-vertical-umin',
    skill: '3.C',
    claim: 'In a vertical spring-block SHM system, kinetic energy still peaks at equilibrium even though the total potential energy U = U_s + U_g is NOT zero there.',
    prompt: 'Which principle justifies this claim?',
    choices: [
      'Gravity does not have potential energy in SHM.',
      'EK 7.4.A.3 requires K to peak where U is at a MINIMUM (not necessarily zero); since E_total = U + K is constant, minimizing U maximizes K = E_total − U.',
      'K_max occurs at the lowest point where the spring is stretched most.',
      'U_s and U_g are always equal and opposite at every point.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.4.A.1, 7.4.A.2 & 7.4.A.3',
    explanation:
      'Choosing a different zero reference shifts U_min up or down by a constant, but U(y) = U_min + ½kΔy² always reaches its minimum at equilibrium y_eq, maximizing K = E_total − U.',
    applyPreset: { mode: 'system_comparison', systemKind: 'vertical_spring', verticalRefOffsetM: -0.4 },
  },
  {
    id: 'q3c-conservation-graph',
    skill: '3.C',
    claim: 'An experimental oscillator exhibits conservative SHM with no friction.',
    prompt: 'Which graphical feature provides direct evidence for this claim?',
    choices: [
      'U(x) and K(x) both peak at x = 0.',
      'At every displacement x, the vertical sum U(x) + K(x) lies on a constant horizontal line E_total, with K = 0 at ±A and U(x) parabolic.',
      'K(t) decreases steadily to zero after three oscillations.',
      'E_total(t) oscillates sinusoidally at frequency 2f.',
    ],
    correctIndex: 1,
    cedRef: 'EK 7.4.A.1–4',
    explanation:
      'Constant horizontal E_total = U + K across all x with parabolic U(x) and K_min = 0 at ±A directly evidences conservation of mechanical energy in SHM.',
    applyPreset: { mode: 'spring_energy_well' },
  },
];
