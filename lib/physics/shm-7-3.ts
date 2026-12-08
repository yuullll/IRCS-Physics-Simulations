/**
 * AP Physics C: Mechanics — Unit 7, Topic 7.3: Representing and Analyzing SHM
 *
 * Pure deterministic physics & pedagogy engine (zero React / Three.js imports).
 *
 * Course and Exam Description (CED V.1, pp. 129–130):
 * - LO 7.3.A: Describe the displacement, velocity, and acceleration of an object exhibiting SHM.
 * - EK 7.3.A.1: x = A cos(2*pi*f*t) or x = A sin(2*pi*f*t)
 * - EK 7.3.A.1.i & ii: Minima, maxima, and zeros of x, v, and a
 * - EK 7.3.A.2: d^2x/dt^2 = -omega^2 * x
 * - EK 7.3.A.3: x = A cos(omega*t + phi); a = -omega^2 * x; v_max = A*omega; a_max = A*omega^2
 * - EK 7.3.A.4 (i-iii): Sinusoidal external force & resonance at natural frequency f_0
 * - EK 7.3.A.5: Changing amplitude does not change period
 * - EK 7.3.A.6: Determining & analyzing SHM properties from graphical representations
 * - Suggested Skills: 1.C, 2.A, 2.C, 3.B
 */

export type Shm73Mode =
  | 'kinematics_landmarks'
  | 'ode_phase_lab'
  | 'amplitude_compare'
  | 'resonance_driver';

export type Shm73WaveformBasis = 'cos' | 'sin' | 'phase';

export type Shm73DerivationId =
  | 'derivatives_vmax_amax'
  | 'second_order_ode'
  | 'cos_sin_phase'
  | 'graph_extraction';

export type Shm73CompareView = 'locations' | 'scenarios';

export type Shm73LandmarkId = 't0' | 'tQ1' | 'tQ2' | 'tQ3' | 'tFull';

export interface Shm73Params {
  mode: Shm73Mode;
  /** Primary amplitude A (m) */
  amplitude: number;
  /** Primary angular frequency omega (rad/s) */
  omega: number;
  /** Phase constant phi (deg) in x(t) = A cos(omega*t + phi) */
  phaseDeg: number;
  /** Mode 3 comparison B amplitude scale factor */
  scaleAmpB: 0.5 | 1 | 1.5 | 2;
  /** Mode 3 comparison B angular frequency scale factor */
  scaleOmegaB: 0.5 | 1 | 2;
  /** Mode 4 natural angular frequency omega_0 (rad/s) */
  naturalOmega: number;
  /** Mode 4 external driving frequency ratio r = f_d / f_0 */
  driveFreqRatio: number;
  /** Mode 4 base driving amplitude F_0 / k (m) */
  driveBaseAmp: number;
  /** Mode 4 damping ratio zeta (0.06 to 0.45) */
  dampingZeta: number;
}

export const DEFAULT_SHM73_PARAMS: Shm73Params = {
  mode: 'kinematics_landmarks',
  amplitude: 0.8,
  omega: Math.PI, // T = 2.00 s, f = 0.50 Hz
  phaseDeg: 0,
  scaleAmpB: 2,
  scaleOmegaB: 1,
  naturalOmega: 3.14,
  driveFreqRatio: 1.0,
  driveBaseAmp: 0.22,
  dampingZeta: 0.12,
};

export interface Shm73DerivedMetrics {
  omegaA: number;
  periodA: number;
  frequencyA: number;
  vMaxA: number;
  aMaxA: number;
  odeSlope: number; // -omega^2
  // Scenario B (Mode 3)
  amplitudeB: number;
  omegaB: number;
  periodB: number;
  frequencyB: number;
  vMaxB: number;
  aMaxB: number;
  periodRatioBtoA: number;
  vMaxRatioBtoA: number;
  aMaxRatioBtoA: number;
  // Driven / Resonance (Mode 4)
  naturalFreqHz: number;
  driveFreqHz: number;
  driveOmega: number;
  resonanceGain: number;
  steadyStateAmp: number;
  peakResonanceGain: number;
  drivePhaseLagRad: number;
  isNearResonance: boolean;
}

export interface Shm73InstantState {
  t: number;
  // Primary oscillator A
  xA: number;
  vA: number;
  aA: number;
  negOmegaSqXA: number;
  phaseRadA: number;
  cycleFractionA: number;
  // Secondary oscillator B (Mode 3)
  xB: number;
  vB: number;
  aB: number;
  // Driven oscillator (Mode 4)
  driverX: number;
  drivenX: number;
  drivenV: number;
  drivenA: number;
  drivenEnvelopeAmp: number;
}

/**
 * Computes steady-state magnification factor M(r, zeta) = 1 / sqrt((1 - r^2)^2 + (2*zeta*r)^2)
 * for a sinusoidally driven harmonic oscillator where r = f_d / f_0 = omega_d / omega_0.
 */
export function computeResonanceGain(
  freqRatio: number,
  dampingZeta: number
): number {
  const r = Math.max(0, freqRatio);
  const z = Math.max(0.04, dampingZeta);
  const denom = Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2);
  return 1 / Math.max(denom, 1e-6);
}

/**
 * Computes steady-state phase lag delta in [0, pi] of displacement behind external force.
 */
export function computeResonancePhaseLag(
  freqRatio: number,
  dampingZeta: number
): number {
  const r = Math.max(0, freqRatio);
  const z = Math.max(0.04, dampingZeta);
  return Math.atan2(2 * z * r, 1 - r * r);
}

/**
 * Computes exact derived Topic 7.3 quantities across all 4 modes.
 */
export function computeShm73Metrics(params: Shm73Params): Shm73DerivedMetrics {
  const safeA = Math.max(0.1, params.amplitude);
  const safeOmega = Math.max(0.4, params.omega);
  const periodA = (2 * Math.PI) / safeOmega;
  const frequencyA = 1 / periodA;
  const vMaxA = safeA * safeOmega;
  const aMaxA = safeA * safeOmega * safeOmega;

  const amplitudeB = safeA * params.scaleAmpB;
  const omegaB = safeOmega * params.scaleOmegaB;
  const periodB = (2 * Math.PI) / omegaB;
  const frequencyB = 1 / periodB;
  const vMaxB = amplitudeB * omegaB;
  const aMaxB = amplitudeB * omegaB * omegaB;

  const safeW0 = Math.max(0.5, params.naturalOmega);
  const safeR = Math.max(0.15, params.driveFreqRatio);
  const safeZ = Math.max(0.05, params.dampingZeta);
  const naturalFreqHz = safeW0 / (2 * Math.PI);
  const driveOmega = safeW0 * safeR;
  const driveFreqHz = driveOmega / (2 * Math.PI);

  const resonanceGain = computeResonanceGain(safeR, safeZ);
  const peakResonanceGain = computeResonanceGain(
    safeZ < Math.SQRT1_2 ? Math.sqrt(Math.max(0, 1 - 2 * safeZ * safeZ)) : 0,
    safeZ
  );
  const steadyStateAmp = params.driveBaseAmp * resonanceGain;
  const drivePhaseLagRad = computeResonancePhaseLag(safeR, safeZ);
  const isNearResonance = Math.abs(safeR - 1.0) <= 0.08;

  return {
    omegaA: safeOmega,
    periodA,
    frequencyA,
    vMaxA,
    aMaxA,
    odeSlope: -(safeOmega * safeOmega),
    amplitudeB,
    omegaB,
    periodB,
    frequencyB,
    vMaxB,
    aMaxB,
    periodRatioBtoA: periodB / periodA,
    vMaxRatioBtoA: vMaxB / vMaxA,
    aMaxRatioBtoA: aMaxB / aMaxA,
    naturalFreqHz,
    driveFreqHz,
    driveOmega,
    resonanceGain,
    steadyStateAmp,
    peakResonanceGain,
    drivePhaseLagRad,
    isNearResonance,
  };
}

/**
 * Evaluates exact instantaneous x(t), v(t), a(t) and driven resonance response at time t.
 */
export function evaluateShm73AtTime(
  params: Shm73Params,
  t: number
): Shm73InstantState {
  const safeT = Math.max(0, t);
  const m = computeShm73Metrics(params);
  const phiRad = (params.phaseDeg * Math.PI) / 180;

  const phaseRadA = m.omegaA * safeT + phiRad;
  const cosA = Math.cos(phaseRadA);
  const sinA = Math.sin(phaseRadA);

  const xA = params.amplitude * cosA;
  const vA = -params.amplitude * m.omegaA * sinA;
  const aA = -params.amplitude * m.omegaA * m.omegaA * cosA;
  const negOmegaSqXA = -(m.omegaA * m.omegaA) * xA;

  const cyclesA = safeT / Math.max(m.periodA, 1e-6);
  const cycleFractionA = cyclesA - Math.floor(cyclesA);

  const phaseRadB = m.omegaB * safeT + phiRad;
  const xB = m.amplitudeB * Math.cos(phaseRadB);
  const vB = -m.amplitudeB * m.omegaB * Math.sin(phaseRadB);
  const aB = -m.amplitudeB * m.omegaB * m.omegaB * Math.cos(phaseRadB);

  // Mode 4: Smooth transient buildup toward exact steady-state amplitude
  // Growth envelope (1 - exp(-zeta * omega_0 * t)) starting from rest, clearly illustrating resonance buildup
  const tauRate = Math.max(0.2, params.dampingZeta * params.naturalOmega);
  const buildUp = 1 - Math.exp(-tauRate * safeT);
  const drivenEnvelopeAmp = m.steadyStateAmp * buildUp;
  const driveAngle = m.driveOmega * safeT;
  const driverX = params.driveBaseAmp * Math.cos(driveAngle);
  const responseAngle = driveAngle - m.drivePhaseLagRad;
  const drivenX = drivenEnvelopeAmp * Math.cos(responseAngle);
  const drivenV = -drivenEnvelopeAmp * m.driveOmega * Math.sin(responseAngle);
  const drivenA =
    -drivenEnvelopeAmp * m.driveOmega * m.driveOmega * Math.cos(responseAngle);

  return {
    t: safeT,
    xA,
    vA,
    aA,
    negOmegaSqXA,
    phaseRadA,
    cycleFractionA,
    xB,
    vB,
    aB,
    driverX,
    drivenX,
    drivenV,
    drivenA,
    drivenEnvelopeAmp,
  };
}

/**
 * Returns exact time t (s) for a standard cycle landmark (0, T/4, T/2, 3T/4, T)
 * starting from the current phase angle.
 */
export function getLandmarkTime(
  params: Shm73Params,
  landmark: Shm73LandmarkId
): number {
  const m = computeShm73Metrics(params);
  switch (landmark) {
    case 't0':
      return 0;
    case 'tQ1':
      return m.periodA * 0.25;
    case 'tQ2':
      return m.periodA * 0.5;
    case 'tQ3':
      return m.periodA * 0.75;
    case 'tFull':
      return m.periodA;
  }
}

/**
 * Returns exact |v| and |a| at any specified displacement x in [-A, A]
 * using v = +/- omega * sqrt(A^2 - x^2) and a = -omega^2 * x.
 */
export function evaluateShm73AtPosition(
  amplitude: number,
  omega: number,
  xPos: number
): {
  x: number;
  xFrac: number;
  speed: number;
  speedFracOfMax: number;
  acc: number;
  accAbsFracOfMax: number;
} {
  const safeA = Math.max(0.05, amplitude);
  const safeW = Math.max(0.2, omega);
  const clampedX = Math.max(-safeA, Math.min(safeA, xPos));
  const vMax = safeA * safeW;
  const aMax = safeA * safeW * safeW;
  const speed = safeW * Math.sqrt(Math.max(0, safeA * safeA - clampedX * clampedX));
  const acc = -(safeW * safeW) * clampedX;
  return {
    x: clampedX,
    xFrac: clampedX / safeA,
    speed,
    speedFracOfMax: speed / vMax,
    acc,
    accAbsFracOfMax: Math.abs(acc) / aMax,
  };
}

// ---------------------------------------------------------------------------
// Skill 1.C — Resonance Curve & Cycle Landmark Table Data
// ---------------------------------------------------------------------------

export interface ResonanceCurvePoint {
  ratio: number;
  gain: number;
  amp: number;
}

export function buildResonanceCurve(
  params: Shm73Params,
  samples = 64
): ResonanceCurvePoint[] {
  const pts: ResonanceCurvePoint[] = [];
  const rMin = 0.1;
  const rMax = 2.2;
  for (let i = 0; i <= samples; i += 1) {
    const ratio = rMin + (i / samples) * (rMax - rMin);
    const gain = computeResonanceGain(ratio, params.dampingZeta);
    pts.push({
      ratio,
      gain,
      amp: params.driveBaseAmp * gain,
    });
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Skill 2.A — Symbolic Derivations (CED 7.3.A.1 – 7.3.A.6)
// ---------------------------------------------------------------------------

export interface Shm73DerivationStep {
  stepNumber: number;
  label: string;
  equation: string;
  justification: string;
}

export interface Shm73Derivation {
  id: Shm73DerivationId;
  shortTitle: string;
  goalTitle: string;
  cedRef: string;
  targetEquation: string;
  steps: Shm73DerivationStep[];
  liveSubstitution: (params: Shm73Params, metrics: Shm73DerivedMetrics) => string;
}

export const SHM73_DERIVATIONS: Shm73Derivation[] = [
  {
    id: 'derivatives_vmax_amax',
    shortTitle: 'v(t), a(t) & Extrema',
    goalTitle: 'Derive v(t), a(t), v_max = Aω, and a_max = Aω² from x(t)',
    cedRef: 'EK 7.3.A.3, 7.3.A.3.i–ii',
    targetEquation: 'v_max = Aω  ·  a_max = Aω²  ·  a = −ω²x',
    steps: [
      {
        stepNumber: 1,
        label: 'General SHM Displacement',
        equation: 'x(t) = A cos(ωt + φ)',
        justification:
          'Displacement measured from equilibrium oscillates between −A and +A with angular frequency ω = 2πf.',
      },
      {
        stepNumber: 2,
        label: 'Differentiate Once for Velocity',
        equation: 'v(t) = dx/dt = −Aω sin(ωt + φ)',
        justification:
          'Chain rule brings out a factor of ω. Because |sin(·)| ≤ 1, maximum speed is v_max = Aω (at x = 0).',
      },
      {
        stepNumber: 3,
        label: 'Differentiate Twice for Acceleration',
        equation: 'a(t) = dv/dt = −Aω² cos(ωt + φ)',
        justification:
          'A second factor of ω appears; because |cos(·)| ≤ 1, maximum acceleration magnitude is a_max = Aω² (at x = ±A).',
      },
      {
        stepNumber: 4,
        label: 'Relate Acceleration to Position',
        equation: 'a(t) = −ω² [A cos(ωt + φ)] = −ω²x',
        justification:
          'Acceleration is strictly linear in x with negative slope −ω², guaranteeing restoring behavior toward x = 0.',
      },
    ],
    liveSubstitution: (p, m) =>
      `A = ${p.amplitude.toFixed(2)} m, ω = ${m.omegaA.toFixed(2)} rad/s ⇒ v_max = ${m.vMaxA.toFixed(2)} m/s, a_max = ${m.aMaxA.toFixed(2)} m/s²`,
  },
  {
    id: 'second_order_ode',
    shortTitle: 'SHM Diff. Eq.',
    goalTitle: 'Connect Newton’s 2nd Law to d²x/dt² = −ω²x',
    cedRef: 'EK 7.3.A.2',
    targetEquation: 'd²x/dt² = −ω²x',
    steps: [
      {
        stepNumber: 1,
        label: "Newton's 2nd Law with Linear Restoring Force",
        equation: 'ΣF_x = −kx = m(d²x/dt²)',
        justification:
          'Any system with net restoring force proportional to −x obeys this second-order differential equation.',
      },
      {
        stepNumber: 2,
        label: 'Isolate Second Derivative & Define ω²',
        equation: 'd²x/dt² = −(k/m)x = −ω²x   (ω = √(k/m))',
        justification:
          'The constant multiplying −x is always ω², directly determining the period T = 2π/ω.',
      },
      {
        stepNumber: 3,
        label: 'Recognize the Harmonic Solution (Boundary Statement)',
        equation: 'x(t) = A cos(ωt + φ)',
        justification:
          'AP Physics C expects you to identify SHM from d²x/dt² = −ω²x and know its sinusoidal solution without formally proving uniqueness.',
      },
    ],
    liveSubstitution: (_p, m) =>
      `Current ODE: d²x/dt² = ${m.odeSlope.toFixed(2)} · x  ⇒  ω = √${Math.abs(m.odeSlope).toFixed(2)} = ${m.omegaA.toFixed(2)} rad/s, T = ${m.periodA.toFixed(2)} s`,
  },
  {
    id: 'cos_sin_phase',
    shortTitle: 'cos vs. sin & φ',
    goalTitle: 'Convert Between A cos(2πft), A sin(2πft), and Phase φ',
    cedRef: 'EK 7.3.A.1 & 7.3.A.3',
    targetEquation: 'x = A cos(2πft)  or  x = A sin(2πft)',
    steps: [
      {
        stepNumber: 1,
        label: 'Start Released from Rest at +A (φ = 0)',
        equation: 'x(0) = +A, v(0) = 0  ⇒  x(t) = A cos(2πft)',
        justification:
          'Cosine begins at its positive maximum (+1) with zero initial slope.',
      },
      {
        stepNumber: 2,
        label: 'Start Passing Equilibrium Moving +x (φ = −π/2)',
        equation: 'x(0) = 0, v(0) = +v_max  ⇒  x(t) = A cos(ωt − π/2) = A sin(2πft)',
        justification:
          'Sine is simply cosine shifted right by a quarter period (φ = −90°).',
      },
      {
        stepNumber: 3,
        label: 'Arbitrary Initial Conditions (x₀, v₀)',
        equation: 'tan(φ) = −v₀ / (ωx₀),   A = √(x₀² + (v₀/ω)²)',
        justification:
          'The phase constant φ encodes where in the cycle the stopwatch begins without altering T or ω.',
      },
    ],
    liveSubstitution: (p, m) =>
      `x(t) = ${p.amplitude.toFixed(2)} cos(${m.omegaA.toFixed(2)}t + ${((p.phaseDeg * Math.PI) / 180).toFixed(2)} rad)  [f = ${m.frequencyA.toFixed(2)} Hz]`,
  },
  {
    id: 'graph_extraction',
    shortTitle: 'Read SHM Graphs',
    goalTitle: 'Extract A, T, ω, v_max, and a_max from Graphs',
    cedRef: 'EK 7.3.A.6',
    targetEquation: 'T (peak-to-peak) → ω = 2π/T → v_max, a_max',
    steps: [
      {
        stepNumber: 1,
        label: 'Read Amplitude A from Vertical Peak',
        equation: 'A = (x_max − x_min) / 2',
        justification:
          'Half the peak-to-trough height gives amplitude A even if the equilibrium axis is shifted.',
      },
      {
        stepNumber: 2,
        label: 'Read Period T from Adjacent Crests (or 2× Half-Cycle)',
        equation: 'T = t_peak2 − t_peak1  ⇒  f = 1/T,  ω = 2π/T',
        justification:
          'Adjacent zeros are separated by T/2; crest-to-trough is also T/2.',
      },
      {
        stepNumber: 3,
        label: 'Compute Kinematics or Read a vs. x Slope',
        equation: 'Slope of (a vs. x) = −ω²  ⇒  v_max = Aω,  a_max = Aω²',
        justification:
          'Every kinematic extremum follows directly from A and ω read off the graph.',
      },
    ],
    liveSubstitution: (p, m) =>
      `From live graph: A = ${p.amplitude.toFixed(2)} m, T = ${m.periodA.toFixed(2)} s ⇒ ω = ${m.omegaA.toFixed(2)} rad/s, slope(a vs x) = ${m.odeSlope.toFixed(2)} s⁻²`,
  },
];

// ---------------------------------------------------------------------------
// Skill 3.B — Claim & Reasoning Bank with One-Click 3D Scenarios
// ---------------------------------------------------------------------------

export interface Shm73Question {
  id: string;
  skillCode: '1.C' | '2.A' | '2.C' | '3.B';
  cedRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  presetLabel: string;
  presetPatch: Partial<Shm73Params>;
}

export const SHM73_QUESTIONS: Shm73Question[] = [
  {
    id: 'q73-extrema-zeros',
    skillCode: '3.B',
    cedRef: 'EK 7.3.A.1.i–ii',
    prompt:
      'An oscillator passes through its equilibrium position x = 0 moving in the +x direction. Which statement correctly describes its velocity and acceleration at that exact instant?',
    choices: [
      'Velocity is zero and acceleration is at its positive maximum.',
      'Velocity is at its positive maximum (+Aω) and acceleration is zero.',
      'Both velocity and acceleration are at their maximum magnitudes.',
      'Velocity is +Aω and acceleration is −Aω².',
    ],
    correctIndex: 1,
    explanation:
      'Because a = −ω²x (EK 7.3.A.3.i), acceleration is strictly zero whenever x = 0. Simultaneously, sin(ωt + φ) reaches ±1 so speed hits its maximum v_max = Aω.',
    presetLabel: 'Snap Oscillator to Equilibrium (x = 0)',
    presetPatch: {
      mode: 'kinematics_landmarks',
      amplitude: 0.8,
      omega: Math.PI,
      phaseDeg: -90,
    },
  },
  {
    id: 'q73-ode-slope',
    skillCode: '2.A',
    cedRef: 'EK 7.3.A.2 & 7.3.A.3.i',
    prompt:
      'A graph of acceleration a versus position x for an oscillator is a straight line through the origin with slope −16 s⁻². What is the period T of the oscillator?',
    choices: ['T = π / 8 s', 'T = π / 2 s (≈ 1.57 s)', 'T = 2π s', 'T = 8π s'],
    correctIndex: 1,
    explanation:
      'Since a = −ω²x, the slope equals −ω² = −16 s⁻², giving ω = 4 rad/s. Therefore T = 2π / ω = 2π / 4 = π/2 ≈ 1.57 s.',
    presetLabel: 'Load ω = 4 rad/s in ODE Slope Lab',
    presetPatch: {
      mode: 'ode_phase_lab',
      amplitude: 0.75,
      omega: 4.0,
      phaseDeg: 0,
    },
  },
  {
    id: 'q73-double-amp-vs-omega',
    skillCode: '2.C',
    cedRef: 'EK 7.3.A.3.ii & 7.3.A.5',
    prompt:
      'Oscillator B has the same spring and mass as Oscillator A (same ω), but twice the amplitude (A_B = 2 A_A). How do T_B, v_max,B, and a_max,B compare to Oscillator A?',
    choices: [
      'T_B = 2 T_A, v_max,B = v_max,A, a_max,B = a_max,A',
      'T_B = T_A, v_max,B = 2 v_max,A, a_max,B = 2 a_max,A',
      'T_B = T_A, v_max,B = 2 v_max,A, a_max,B = 4 a_max,A',
      'T_B = T_A / 2, v_max,B = 4 v_max,A, a_max,B = 4 a_max,A',
    ],
    correctIndex: 1,
    explanation:
      'By EK 7.3.A.5, changing A does NOT change period T (so T_B = T_A and ω_B = ω_A). Because v_max = Aω and a_max = Aω² are both linear in A, doubling A doubles both v_max and a_max!',
    presetLabel: 'Load 2× Amplitude Comparison in 3D',
    presetPatch: {
      mode: 'amplitude_compare',
      amplitude: 0.55,
      omega: Math.PI,
      scaleAmpB: 2,
      scaleOmegaB: 1,
    },
  },
  {
    id: 'q73-double-omega-scaling',
    skillCode: '2.C',
    cedRef: 'EK 7.3.A.3.ii',
    prompt:
      'Now Oscillator B has the SAME amplitude as A (A_B = A_A), but TWICE the angular frequency (ω_B = 2 ω_A). By what factor does maximum acceleration a_max increase?',
    choices: [
      '1× (unchanged because amplitude is unchanged)',
      '2× (same factor as v_max)',
      '4× because a_max = Aω² scales with the square of ω',
      '8× because frequency cubed governs restoring impulse',
    ],
    correctIndex: 2,
    explanation:
      'While v_max = Aω doubles when ω doubles, a_max = Aω² depends on ω², so doubling ω quadruples the maximum acceleration (4×)!',
    presetLabel: 'Load 2× Frequency Comparison in 3D',
    presetPatch: {
      mode: 'amplitude_compare',
      amplitude: 0.7,
      omega: 2.2,
      scaleAmpB: 1,
      scaleOmegaB: 2,
    },
  },
  {
    id: 'q73-resonance-condition',
    skillCode: '3.B',
    cedRef: 'EK 7.3.A.4.i–iii',
    prompt:
      'A sinusoidal external force of constant peak magnitude F₀ drives a mass–spring oscillator whose natural frequency is f₀ = 0.50 Hz. At which driving frequency f_d will the steady-state oscillation amplitude grow largest?',
    choices: [
      'f_d = 0.25 Hz (half the natural frequency)',
      'f_d = 0.50 Hz (matching the natural frequency f₀ — resonance)',
      'f_d = 1.00 Hz (twice the natural frequency)',
      'Amplitude is independent of driving frequency f_d.',
    ],
    correctIndex: 1,
    explanation:
      'By EK 7.3.A.4.i–iii, resonance occurs when the external sinusoidal force is exerted at the system’s natural frequency f_d = f₀, transferring energy in phase every cycle and maximizing oscillation amplitude.',
    presetLabel: 'Tune Driven Oscillator to Resonance',
    presetPatch: {
      mode: 'resonance_driver',
      naturalOmega: Math.PI,
      driveFreqRatio: 1.0,
      driveBaseAmp: 0.22,
      dampingZeta: 0.1,
    },
  },
];

// ---------------------------------------------------------------------------
// CED Reference Metadata (Exact wording aligned with CED V.1 pp. 129–130)
// ---------------------------------------------------------------------------

export const TOPIC_7_3_CED = {
  unitLabel: 'Unit 7: Oscillations',
  topicCode: '7.3',
  topicTitle: 'Representing and Analyzing SHM',
  pageRef: 'AP Physics C: Mechanics CED V.1 • Pages 129–130',
  learningObjective: {
    code: '7.3.A',
    text: 'Describe the displacement, velocity, and acceleration of an object exhibiting SHM.',
  },
  essentialKnowledge: [
    {
      code: '7.3.A.1',
      formula: 'x = A cos(2πft)  or  x = A sin(2πft)',
      text: 'Displacement from equilibrium is represented sinusoidally; recognizing extrema and zeros of x, v, and a qualitatively describes the motion (7.3.A.1.i–ii).',
    },
    {
      code: '7.3.A.2',
      formula: 'd²x/dt² = −ω²x',
      text: 'The position x(t) is a solution of the second-order differential equation derived from Newton’s second law.',
    },
    {
      code: '7.3.A.3',
      formula: 'x = A cos(ωt + φ) · a = −ω²x · v_max = Aω · a_max = Aω²',
      text: 'Velocity, acceleration, and their maxima can be determined or derived directly from x = A cos(ωt + φ) (7.3.A.3.i–ii).',
    },
    {
      code: '7.3.A.4',
      formula: 'Resonance at f_drive = f_0',
      text: 'Under a sinusoidal external force, resonance occurs when driven at the system’s natural frequency f_0, increasing oscillation amplitude (7.3.A.4.i–iii).',
    },
    {
      code: '7.3.A.5–6',
      formula: 'T independent of A  ·  Graphical analysis',
      text: 'Changing amplitude A does not change the period T of SHM, and SHM properties can be determined and analyzed from graphical representations.',
    },
  ],
  boundaryStatement:
    'AP Physics C: Mechanics only expects students to know the solution to the second-order differential equation that describes SHM, as well as be able to identify SHM. Students are not expected to mathematically prove that the solution is correct.',
  suggestedSkills: [
    {
      code: '1.C',
      title: 'Qualitative Sketches',
      text: 'Create qualitative sketches of graphs that represent features of a model or the behavior of the physical system.',
    },
    {
      code: '2.A',
      title: 'Symbolic Derivation',
      text: 'Derive a symbolic expression from known quantities by selecting and following a logical mathematical pathway.',
    },
    {
      code: '2.C',
      title: 'Compare Quantities',
      text: 'Compare physical quantities between two or more scenarios or at different times and/or locations within a single scenario.',
    },
    {
      code: '3.B',
      title: 'Apply Law / Claim',
      text: 'Apply an appropriate law, definition, theoretical relationship, or model to make a claim.',
    },
  ],
} as const;
