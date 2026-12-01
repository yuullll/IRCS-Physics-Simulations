export type RotKin51Mode =
  | 'rigid_wheel'
  | 'constant_alpha'
  | 'calculus_kinematics'
  | 'earth_sun_model';

export type SignConvention51 = 'ccw_pos' | 'cw_pos';

export type CalculusProfile51 = 'cubic_poly' | 'harmonic_osc' | 'exp_ramp';

export interface RotKin51Params {
  mode: RotKin51Mode;
  signConvention: SignConvention51;
  simTimeS: number; // 0..TOTAL_WINDOW_51_S
  // Modes 1 & 2 kinematic parameters (expressed in active sign convention)
  theta0Rad: number;
  omega0RadS: number;
  alphaRadS2: number;
  // Rigid wheel probe radii (m)
  radiusAM: number;
  radiusBM: number;
  // Mode 3 calculus non-constant alpha profile
  calcProfile: CalculusProfile51;
  calcAmp: number; // scales polynomial/harmonic/ramp magnitude
  calcRate: number; // frequency or decay rate
  // Mode 4 Earth–Sun / Object Model vs Rigid Body (EK 5.1.A.1.iii)
  orbitRadiusRatio: number; // R_orbit / R_body (2.0..25.0)
  orbitOmegaRadS: number; // orbital angular velocity
  spinOmegaRadS: number; // planetary axial spin angular velocity
  // Visual overlays
  showTangentialVectors: boolean;
  showArcSector: boolean;
  showCwCcwGuides: boolean;
}

export interface RotKin51TrialPoint {
  id: string;
  mode: RotKin51Mode;
  label: string;
  timeS: number;
  thetaRad: number;
  omegaRadS: number;
  alphaRadS2: number;
}

export interface WheelPointSample {
  id: 'A' | 'B' | 'C';
  label: string;
  radiusM: number;
  angleRad: number; // physical CCW angle on screen
  xM: number;
  yM: number;
  vxMs: number;
  vyMs: number;
  speedMs: number;
  aTanMs2: number;
  aRadMs2: number;
}

export interface KinematicsInstant51 {
  timeS: number;
  // Signed values in the student's chosen positive convention (CCW+ or CW+)
  thetaSignedRad: number;
  deltaThetaSignedRad: number;
  omegaSignedRadS: number;
  alphaSignedRadS2: number;
  // Physical CCW values for Three.js rendering (Z-axis CCW positive)
  thetaPhysCCWRad: number;
  theta0PhysCCWRad: number;
  omegaPhysCCWRadS: number;
  alphaPhysCCWRadS2: number;
  // Qualitative CW / CCW directions (per Boundary Statement)
  dispDir: 'CCW' | 'CW' | 'NONE';
  velDir: 'CCW' | 'CW' | 'AT REST';
  accDir: 'CCW' | 'CW' | 'ZERO';
  isSpeedingUp: boolean;
  revolutions: number;
  // Special constant-alpha landmarks
  reversalTimeS: number | null;
  thetaAtReversalRad: number | null;
  // Verification of timeless identity ω² = ω₀² + 2αΔθ (for constant alpha)
  omegaSqLhs: number;
  omegaSqRhs: number;
  // Rigid body probe points (EK 5.1.A.1.i)
  points: WheelPointSample[];
  // Linear analogy (EK 5.1.A.4)
  linearX0M: number;
  linearXM: number;
  linearVMs: number;
  linearAMs2: number;
}

export interface OrbitalModelState51 {
  orbitRadiusRatio: number; // R_orbit / R_body
  orbitAngleRad: number;
  spinAngleRad: number;
  comX: number;
  comY: number;
  rimX: number;
  rimY: number;
  vComSpeed: number;
  vSpinRimSpeed: number;
  speedRatioSpinToOrbit: number;
  directionDeviationDeg: number; // max angle between v_rim and v_com
  objectModelValid: boolean;
  verdictLabel: string;
}

export interface RotKin51Evaluation {
  mode: RotKin51Mode;
  kin: KinematicsInstant51;
  orbital: OrbitalModelState51;
  keyInsight: string;
  activeEkCodes: string[];
}

export interface KinematicCurves51 {
  tMin: number;
  tMax: number;
  thetaPts: Array<{ t: number; y: number }>;
  omegaPts: Array<{ t: number; y: number }>;
  alphaPts: Array<{ t: number; y: number }>;
  thetaRange: [number, number];
  omegaRange: [number, number];
  alphaRange: [number, number];
  areaDeltaThetaRad: number;
  areaDeltaOmegaRadS: number;
}

export interface CalculationStep51 {
  step: string;
  equation: string;
  substitution: string;
  result: string;
}

export interface ScalingRow51 {
  variable: string;
  change: string;
  quantity: string;
  predictedFactor: string;
  currentValue: string;
  scaledValue: string;
}

export interface SketchChallenge51 {
  id: string;
  prompt: string;
  correctShape: 'parabola_up' | 'parabola_turn' | 'line_down' | 'sine_wave';
  options: Array<{ id: 'parabola_up' | 'parabola_turn' | 'line_down' | 'sine_wave'; label: string }>;
  explanation: string;
}

export interface QuizItem51 {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClaimCard51 {
  id: string;
  ekCode: string;
  statement: string;
  isTrue: boolean;
  justification: string;
  preset: Partial<RotKin51Params>;
}

export const TOTAL_WINDOW_51_S = 6.0;

export function clamp51(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export const DEFAULT_ROTKIN_51_PARAMS: RotKin51Params = {
  mode: 'rigid_wheel',
  signConvention: 'ccw_pos',
  simTimeS: 2.2,
  theta0Rad: 0.0,
  omega0RadS: 1.5,
  alphaRadS2: 0.8,
  radiusAM: 1.45,
  radiusBM: 0.8,
  calcProfile: 'cubic_poly',
  calcAmp: 1.0,
  calcRate: 1.2,
  orbitRadiusRatio: 14.0,
  orbitOmegaRadS: 0.75,
  spinOmegaRadS: 3.2,
  showTangentialVectors: true,
  showArcSector: true,
  showCwCcwGuides: true,
};

export const INITIAL_TRIALS_51: RotKin51TrialPoint[] = [
  {
    id: 'init-51-a',
    mode: 'rigid_wheel',
    label: 't=2.0s',
    timeS: 2.0,
    thetaRad: 4.6,
    omegaRadS: 3.1,
    alphaRadS2: 0.8,
  },
  {
    id: 'init-51-b',
    mode: 'constant_alpha',
    label: 't=3.0s',
    timeS: 3.0,
    thetaRad: 7.5,
    omegaRadS: 1.0,
    alphaRadS2: -1.0,
  },
];

export function directionFromCCW(valCCW: number, zeroLabel: 'NONE' | 'AT REST' | 'ZERO'): 'CCW' | 'CW' | 'NONE' | 'AT REST' | 'ZERO' {
  if (Math.abs(valCCW) < 1e-3) return zeroLabel;
  return valCCW > 0 ? 'CCW' : 'CW';
}

/**
 * Evaluates exact rotational kinematics at time t in either constant-alpha
 * or calculus non-constant-alpha profiles, respecting CW/CCW sign convention.
 */
export function evaluateKinematicsAtTime51(
  params: RotKin51Params,
  timeS: number,
): KinematicsInstant51 {
  const t = clamp51(timeS, 0, TOTAL_WINDOW_51_S);
  const signFactor = params.signConvention === 'ccw_pos' ? 1 : -1;

  let thetaSigned: number;
  let theta0Signed: number;
  let omegaSigned: number;
  let alphaSigned: number;
  let omega0Signed: number;

  if (params.mode === 'calculus_kinematics') {
    const A = params.calcAmp;
    const k = params.calcRate;
    theta0Signed = 0;
    if (params.calcProfile === 'cubic_poly') {
      // θ(t) = A * (0.35 t³ - 2.1 t² + 3.2 t) => ω(t) = A*(1.05 t² - 4.2 t + 3.2), α(t) = A*(2.1 t - 4.2)
      thetaSigned = A * (0.35 * t * t * t - 2.1 * t * t + 3.2 * t);
      omegaSigned = A * (1.05 * t * t - 4.2 * t + 3.2);
      alphaSigned = A * (2.1 * t - 4.2);
      omega0Signed = A * 3.2;
    } else if (params.calcProfile === 'harmonic_osc') {
      // θ(t) = 2.2 A sin(k t), ω(t) = 2.2 A k cos(k t), α(t) = -2.2 A k² sin(k t)
      const ampRad = 2.2 * A;
      thetaSigned = ampRad * Math.sin(k * t);
      omegaSigned = ampRad * k * Math.cos(k * t);
      alphaSigned = -ampRad * k * k * Math.sin(k * t);
      omega0Signed = ampRad * k;
    } else {
      // Exponential motor spin-up: ω(t) = ω_max (1 - e^{-k t})
      // θ(t) = ω_max (t - (1 - e^{-k t})/k), α(t) = ω_max k e^{-k t}
      const wMax = 4.0 * A;
      const expTerm = Math.exp(-k * t);
      thetaSigned = wMax * (t - (1 - expTerm) / k);
      omegaSigned = wMax * (1 - expTerm);
      alphaSigned = wMax * k * expTerm;
      omega0Signed = 0;
    }
  } else {
    theta0Signed = params.theta0Rad;
    omega0Signed = params.omega0RadS;
    alphaSigned = params.alphaRadS2;
    omegaSigned = omega0Signed + alphaSigned * t;
    thetaSigned = theta0Signed + omega0Signed * t + 0.5 * alphaSigned * t * t;
  }

  const deltaThetaSigned = thetaSigned - theta0Signed;

  // Convert signed value in user convention -> physical CCW angle for 3D rendering
  const thetaPhysCCW = thetaSigned * signFactor;
  const theta0PhysCCW = theta0Signed * signFactor;
  const deltaThetaPhysCCW = deltaThetaSigned * signFactor;
  const omegaPhysCCW = omegaSigned * signFactor;
  const alphaPhysCCW = alphaSigned * signFactor;

  const dispDir = directionFromCCW(deltaThetaPhysCCW, 'NONE') as 'CCW' | 'CW' | 'NONE';
  const velDir = directionFromCCW(omegaPhysCCW, 'AT REST') as 'CCW' | 'CW' | 'AT REST';
  const accDir = directionFromCCW(alphaPhysCCW, 'ZERO') as 'CCW' | 'CW' | 'ZERO';

  const isSpeedingUp =
    Math.abs(omegaSigned) < 1e-3
      ? Math.abs(alphaSigned) > 1e-3
      : omegaSigned * alphaSigned > 1e-4;

  const revolutions = Math.abs(deltaThetaSigned) / (2 * Math.PI);

  // Constant-alpha turnaround point
  let reversalTimeS: number | null = null;
  let thetaAtReversalRad: number | null = null;
  if (
    params.mode !== 'calculus_kinematics' &&
    Math.abs(alphaSigned) > 1e-4 &&
    omega0Signed * alphaSigned < 0
  ) {
    const tRev = -omega0Signed / alphaSigned;
    if (tRev > 0 && tRev <= TOTAL_WINDOW_51_S) {
      reversalTimeS = tRev;
      thetaAtReversalRad = theta0Signed + omega0Signed * tRev + 0.5 * alphaSigned * tRev * tRev;
    }
  }

  const omegaSqLhs = omegaSigned * omegaSigned;
  const omegaSqRhs = omega0Signed * omega0Signed + 2 * alphaSigned * deltaThetaSigned;

  // Rigid-body points A (rim, angle θ), B (mid-radius, angle θ), C (opposite rim, angle θ + π)
  const makePoint = (
    id: 'A' | 'B' | 'C',
    label: string,
    radiusM: number,
    offsetRad: number,
  ): WheelPointSample => {
    const ang = thetaPhysCCW + offsetRad;
    const xM = radiusM * Math.cos(ang);
    const yM = radiusM * Math.sin(ang);
    // Tangential velocity v = (-r ω sinθ, r ω cosθ) in CCW coordinates
    const vxMs = -radiusM * omegaPhysCCW * Math.sin(ang);
    const vyMs = radiusM * omegaPhysCCW * Math.cos(ang);
    const speedMs = Math.abs(radiusM * omegaPhysCCW);
    const aTanMs2 = radiusM * alphaPhysCCW;
    const aRadMs2 = radiusM * omegaPhysCCW * omegaPhysCCW;
    return { id, label, radiusM, angleRad: ang, xM, yM, vxMs, vyMs, speedMs, aTanMs2, aRadMs2 };
  };

  const points: WheelPointSample[] = [
    makePoint('A', 'Point A (Rim)', params.radiusAM, 0),
    makePoint('B', 'Point B (Mid)', params.radiusBM, 0),
    makePoint('C', 'Point C (Opp)', params.radiusAM, Math.PI),
  ];

  // Linear analogy mapped 1:1 (scaled visually in viewport)
  const linearX0M = theta0Signed;
  const linearXM = thetaSigned;
  const linearVMs = omegaSigned;
  const linearAMs2 = alphaSigned;

  return {
    timeS: t,
    thetaSignedRad: thetaSigned,
    deltaThetaSignedRad: deltaThetaSigned,
    omegaSignedRadS: omegaSigned,
    alphaSignedRadS2: alphaSigned,
    thetaPhysCCWRad: thetaPhysCCW,
    theta0PhysCCWRad: theta0PhysCCW,
    omegaPhysCCWRadS: omegaPhysCCW,
    alphaPhysCCWRadS2: alphaPhysCCW,
    dispDir,
    velDir,
    accDir,
    isSpeedingUp,
    revolutions,
    reversalTimeS,
    thetaAtReversalRad,
    omegaSqLhs,
    omegaSqRhs,
    points,
    linearX0M,
    linearXM,
    linearVMs,
    linearAMs2,
  };
}

/**
 * Evaluates EK 5.1.A.1.iii: Earth–Sun orbital revolution vs axial spin.
 * When R_orbit >> R_body, the rim velocity direction stays closely aligned
 * with the center-of-mass orbital velocity, allowing the object model.
 */
export function evaluateOrbitalModel51(params: RotKin51Params): OrbitalModelState51 {
  const ratio = clamp51(params.orbitRadiusRatio, 2.0, 25.0);
  const t = clamp51(params.simTimeS, 0, TOTAL_WINDOW_51_S);
  const signFactor = params.signConvention === 'ccw_pos' ? 1 : -1;

  const rBody = 1.0;
  const rOrbit = ratio * rBody;
  const orbitAngleRad = params.orbitOmegaRadS * t * signFactor;
  const spinAngleRad = params.spinOmegaRadS * t * signFactor;

  const comX = rOrbit * Math.cos(orbitAngleRad);
  const comY = rOrbit * Math.sin(orbitAngleRad);
  const rimX = comX + rBody * Math.cos(spinAngleRad);
  const rimY = comY + rBody * Math.sin(spinAngleRad);

  const vComSpeed = Math.abs(rOrbit * params.orbitOmegaRadS);
  const vSpinRimSpeed = Math.abs(rBody * params.spinOmegaRadS);
  const speedRatio = vComSpeed > 1e-5 ? vSpinRimSpeed / vComSpeed : 1;

  // Maximum angular deviation of a rim point's velocity from the COM velocity
  const devRad =
    speedRatio >= 1 ? Math.PI / 2 : Math.asin(clamp51(speedRatio, 0, 1));
  const directionDeviationDeg = (devRad * 180) / Math.PI;

  // Threshold: if orbital radius >= 10× body radius AND spin rim speed < 25% of orbital speed
  const objectModelValid = ratio >= 10.0 && speedRatio < 0.35;
  const verdictLabel = objectModelValid
    ? 'Object Model Valid (5.1.A.1.iii)'
    : 'Rigid System Required (5.1.A.1.i)';

  return {
    orbitRadiusRatio: ratio,
    orbitAngleRad,
    spinAngleRad,
    comX,
    comY,
    rimX,
    rimY,
    vComSpeed,
    vSpinRimSpeed,
    speedRatioSpinToOrbit: speedRatio,
    directionDeviationDeg,
    objectModelValid,
    verdictLabel,
  };
}

export function evaluateRotKin51(params: RotKin51Params): RotKin51Evaluation {
  const kin = evaluateKinematicsAtTime51(params, params.simTimeS);
  const orbital = evaluateOrbitalModel51(params);
  const convLabel = params.signConvention === 'ccw_pos' ? 'CCW = +' : 'CW = +';

  let keyInsight = '';
  let activeEkCodes: string[] = [];

  if (params.mode === 'rigid_wheel') {
    activeEkCodes = ['5.1.A.1', '5.1.A.1.i', '5.1.A.1.ii'];
    keyInsight = `Rigid System (${convLabel}): Every point shares Δθ = ${kin.deltaThetaSignedRad.toFixed(2)} rad (${kin.dispDir}) and ω = ${kin.omegaSignedRadS.toFixed(2)} rad/s (${kin.velDir}), yet points A & C move in opposite linear directions (5.1.A.1.i).`;
  } else if (params.mode === 'constant_alpha') {
    activeEkCodes = ['5.1.A.4', '5.1.A.4.i'];
    keyInsight =
      kin.reversalTimeS !== null
        ? `Constant α = ${kin.alphaSignedRadS2.toFixed(2)} rad/s² (${kin.accDir}): Rotation reverses direction at t_rev = ${kin.reversalTimeS.toFixed(2)} s (θ_peak = ${kin.thetaAtReversalRad?.toFixed(2)} rad) — identical to 1D linear braking.`
        : `Constant α = ${kin.alphaSignedRadS2.toFixed(2)} rad/s² (${kin.accDir}): ω = ω₀ + αt = ${kin.omegaSignedRadS.toFixed(2)} rad/s matches linear v = v₀ + at across ${kin.revolutions.toFixed(2)} rev.`;
  } else if (params.mode === 'calculus_kinematics') {
    activeEkCodes = ['5.1.A.2', '5.1.A.3', '5.1.A.4.ii'];
    keyInsight = `Calculus Kinematics: Non-constant α(t) = dω/dt = ${kin.alphaSignedRadS2.toFixed(2)} rad/s² (${kin.accDir}); slope of θ(t) equals ω(t) = ${kin.omegaSignedRadS.toFixed(2)} rad/s, and area under ω(t) gives Δθ = ${kin.deltaThetaSignedRad.toFixed(2)} rad.`;
  } else {
    activeEkCodes = ['5.1.A.1.i', '5.1.A.1.iii'];
    keyInsight = orbital.objectModelValid
      ? `Object Model Valid (R/r = ${orbital.orbitRadiusRatio.toFixed(1)}): Rim speed is only ${(orbital.speedRatioSpinToOrbit * 100).toFixed(0)}% of orbital COM speed (max velocity angle offset ${orbital.directionDeviationDeg.toFixed(1)}°) — axial spin is negligible for orbital revolution (5.1.A.1.iii).`
      : `Rigid System Required (R/r = ${orbital.orbitRadiusRatio.toFixed(1)}): Axial spin creates ${(orbital.speedRatioSpinToOrbit * 100).toFixed(0)}% of COM speed (${orbital.directionDeviationDeg.toFixed(1)}° direction spread), so distinct points cannot be reduced to a single point object.`;
  }

  return {
    mode: params.mode,
    kin,
    orbital,
    keyInsight,
    activeEkCodes,
  };
}

/**
 * Skill 1.C & EK 5.1.A.4.ii — Builds synchronized θ(t), ω(t), α(t) curves + integral areas.
 */
export function buildKinematicCurves51(params: RotKin51Params): KinematicCurves51 {
  const N = 60;
  const thetaPts: Array<{ t: number; y: number }> = [];
  const omegaPts: Array<{ t: number; y: number }> = [];
  const alphaPts: Array<{ t: number; y: number }> = [];

  let minT = 0;
  let maxT = 1;
  let minW = 0;
  let maxW = 1;
  let minA = 0;
  let maxA = 1;

  for (let i = 0; i <= N; i++) {
    const tS = (i / N) * TOTAL_WINDOW_51_S;
    const st = evaluateKinematicsAtTime51(params, tS);
    thetaPts.push({ t: tS, y: st.thetaSignedRad });
    omegaPts.push({ t: tS, y: st.omegaSignedRadS });
    alphaPts.push({ t: tS, y: st.alphaSignedRadS2 });
    minT = Math.min(minT, st.thetaSignedRad);
    maxT = Math.max(maxT, st.thetaSignedRad);
    minW = Math.min(minW, st.omegaSignedRadS);
    maxW = Math.max(maxW, st.omegaSignedRadS);
    minA = Math.min(minA, st.alphaSignedRadS2);
    maxA = Math.max(maxA, st.alphaSignedRadS2);
  }

  const pad = (lo: number, hi: number): [number, number] => {
    const span = Math.max(2.0, hi - lo);
    return [lo - span * 0.14, hi + span * 0.14];
  };

  const now = evaluateKinematicsAtTime51(params, params.simTimeS);
  const start = evaluateKinematicsAtTime51(params, 0);

  return {
    tMin: 0,
    tMax: TOTAL_WINDOW_51_S,
    thetaPts,
    omegaPts,
    alphaPts,
    thetaRange: pad(minT, maxT),
    omegaRange: pad(minW, maxW),
    alphaRange: pad(minA, maxA),
    areaDeltaThetaRad: now.thetaSignedRad - start.thetaSignedRad,
    areaDeltaOmegaRadS: now.omegaSignedRadS - start.omegaSignedRadS,
  };
}

/**
 * Skill 2.B — Step-by-step SI computational pathway for active mode.
 */
export function buildCalculationSteps51(
  params: RotKin51Params,
  ev: RotKin51Evaluation,
): CalculationStep51[] {
  const k = ev.kin;
  const conv = params.signConvention === 'ccw_pos' ? 'CCW = +' : 'CW = +';

  if (params.mode === 'earth_sun_model') {
    const o = ev.orbital;
    return [
      {
        step: '1. Orbital Center-of-Mass Speed',
        equation: 'v_cm = R_orbit · ω_orbit',
        substitution: `(${o.orbitRadiusRatio.toFixed(1)} r) × (${params.orbitOmegaRadS.toFixed(2)} rad/s)`,
        result: `v_cm = ${o.vComSpeed.toFixed(2)} r/s`,
      },
      {
        step: '2. Planetary Rim Spin Speed',
        equation: 'v_spin = r_body · ω_spin',
        substitution: `(1.0 r) × (${params.spinOmegaRadS.toFixed(2)} rad/s)`,
        result: `v_spin = ${o.vSpinRimSpeed.toFixed(2)} r/s`,
      },
      {
        step: '3. Relative Velocity Perturbation Ratio',
        equation: 'v_spin / v_cm = (r / R_orbit)(ω_spin / ω_orbit)',
        substitution: `${o.vSpinRimSpeed.toFixed(2)} / ${o.vComSpeed.toFixed(2)}`,
        result: `${(o.speedRatioSpinToOrbit * 100).toFixed(1)}% (Δφ ≤ ${o.directionDeviationDeg.toFixed(1)}°)`,
      },
      {
        step: '4. Modeling Verdict (EK 5.1.A.1.i & iii)',
        equation: 'Treat as Object when R_orbit ≫ r_body & v_spin ≪ v_cm',
        substitution: `R/r = ${o.orbitRadiusRatio.toFixed(1)}`,
        result: o.verdictLabel,
      },
    ];
  }

  if (params.mode === 'calculus_kinematics') {
    const formulaDesc =
      params.calcProfile === 'cubic_poly'
        ? 'θ(t) = A(0.35t³ − 2.1t² + 3.2t)'
        : params.calcProfile === 'harmonic_osc'
          ? `θ(t) = ${(2.2 * params.calcAmp).toFixed(1)} sin(${params.calcRate.toFixed(1)}t)`
          : `ω(t) = ${(4.0 * params.calcAmp).toFixed(1)}(1 − e^{−${params.calcRate.toFixed(1)}t})`;
    return [
      {
        step: '1. Angular Position Function θ(t)',
        equation: formulaDesc,
        substitution: `Evaluate at t = ${k.timeS.toFixed(2)} s (${conv})`,
        result: `θ = ${k.thetaSignedRad.toFixed(2)} rad (${k.dispDir})`,
      },
      {
        step: '2. Instantaneous Angular Velocity (EK 5.1.A.2)',
        equation: 'ω(t) = dθ/dt (tangent slope of θ–t)',
        substitution: `dθ/dt at t = ${k.timeS.toFixed(2)} s`,
        result: `ω = ${k.omegaSignedRadS.toFixed(2)} rad/s (${k.velDir})`,
      },
      {
        step: '3. Instantaneous Angular Acceleration (EK 5.1.A.3)',
        equation: 'α(t) = dω/dt = d²θ/dt² (slope of ω–t)',
        substitution: `dω/dt at t = ${k.timeS.toFixed(2)} s`,
        result: `α = ${k.alphaSignedRadS2.toFixed(2)} rad/s² (${k.accDir})`,
      },
      {
        step: '4. Integral Displacement Check (EK 5.1.A.4.ii)',
        equation: 'Δθ = ∫₀ᵗ ω(t′) dt′',
        substitution: `Signed area under ω(t) from 0 to ${k.timeS.toFixed(2)} s`,
        result: `Δθ = ${k.deltaThetaSignedRad.toFixed(2)} rad (${k.revolutions.toFixed(2)} rev)`,
      },
    ];
  }

  return [
    {
      step: '1. Angular Velocity (EK 5.1.A.4.i)',
      equation: 'ω = ω₀ + αt',
      substitution: `${params.omega0RadS.toFixed(2)} + (${params.alphaRadS2.toFixed(2)})(${k.timeS.toFixed(2)})`,
      result: `ω = ${k.omegaSignedRadS.toFixed(2)} rad/s (${k.velDir})`,
    },
    {
      step: '2. Angular Displacement (EK 5.1.A.1 & 5.1.A.4.i)',
      equation: 'Δθ = θ − θ₀ = ω₀t + ½αt²',
      substitution: `(${params.omega0RadS.toFixed(2)})(${k.timeS.toFixed(2)}) + ½(${params.alphaRadS2.toFixed(2)})(${k.timeS.toFixed(2)})²`,
      result: `Δθ = ${k.deltaThetaSignedRad.toFixed(2)} rad (${k.revolutions.toFixed(2)} rev, ${k.dispDir})`,
    },
    {
      step: '3. Timeless Velocity–Angle Identity',
      equation: 'ω² = ω₀² + 2α(θ − θ₀)',
      substitution: `(${params.omega0RadS.toFixed(2)})² + 2(${params.alphaRadS2.toFixed(2)})(${k.deltaThetaSignedRad.toFixed(2)})`,
      result: `${k.omegaSqLhs.toFixed(2)} = ${k.omegaSqRhs.toFixed(2)} (rad/s)²`,
    },
    {
      step: '4. Rigid Point Speeds (EK 5.1.A.1.i)',
      equation: 'v_A = r_A|ω| ,  v_B = r_B|ω|',
      substitution: `r_A=${params.radiusAM.toFixed(2)}m, r_B=${params.radiusBM.toFixed(2)}m, |ω|=${Math.abs(k.omegaSignedRadS).toFixed(2)}`,
      result: `v_A = ${k.points[0].speedMs.toFixed(2)} m/s, v_B = ${k.points[1].speedMs.toFixed(2)} m/s`,
    },
  ];
}

/**
 * Skill 2.D — Functional dependence & factor-of-change table.
 */
export function buildScalingRows51(
  params: RotKin51Params,
  ev: RotKin51Evaluation,
): ScalingRow51[] {
  const k = ev.kin;
  const w0 = Math.abs(params.omega0RadS) > 0.1 ? params.omega0RadS : 2.0;
  const aMag = Math.abs(params.alphaRadS2) > 0.1 ? Math.abs(params.alphaRadS2) : 1.0;
  const stopAngle = (w0 * w0) / (2 * aMag);
  const fromRestDisp = 0.5 * aMag * k.timeS * k.timeS;

  return [
    {
      variable: 'Time t (from rest)',
      change: '2× longer',
      quantity: 'Angular disp. Δθ = ½αt²',
      predictedFactor: '4×',
      currentValue: `${fromRestDisp.toFixed(1)} rad`,
      scaledValue: `${(fromRestDisp * 4).toFixed(1)} rad`,
    },
    {
      variable: 'Initial spin ω₀',
      change: '2× faster',
      quantity: 'Stopping angle Δθ_stop = ω₀²/(2|α|)',
      predictedFactor: '4×',
      currentValue: `${stopAngle.toFixed(1)} rad`,
      scaledValue: `${(stopAngle * 4).toFixed(1)} rad`,
    },
    {
      variable: 'Braking |α|',
      change: '2× stronger',
      quantity: 'Stopping angle Δθ_stop ∝ 1/|α|',
      predictedFactor: '0.5×',
      currentValue: `${stopAngle.toFixed(1)} rad`,
      scaledValue: `${(stopAngle * 0.5).toFixed(1)} rad`,
    },
    {
      variable: 'Point radius r',
      change: '2× larger',
      quantity: 'Angular ω vs. linear v = rω',
      predictedFactor: 'ω: 1× · v: 2×',
      currentValue: `${k.points[1].speedMs.toFixed(2)} m/s`,
      scaledValue: `${(k.points[1].speedMs * 2).toFixed(2)} m/s`,
    },
  ];
}

export const SKETCH_CHALLENGES_51: SketchChallenge51[] = [
  {
    id: 'sk-1',
    prompt:
      'A flywheel starts at rest and rotates CCW with constant positive α. Which qualitative shape represents θ(t)?',
    correctShape: 'parabola_up',
    options: [
      { id: 'parabola_up', label: 'Concave-up parabola' },
      { id: 'line_down', label: 'Straight downward line' },
      { id: 'parabola_turn', label: 'Peak & turnaround' },
      { id: 'sine_wave', label: 'Sinusoidal wave' },
    ],
    explanation:
      'Because ω(t) = αt grows linearly from 0, θ(t) = ½αt² curves upward with ever-increasing slope (EK 5.1.A.4.ii).',
  },
  {
    id: 'sk-2',
    prompt:
      'A wheel spins CCW (ω₀ > 0) while a constant CW brake applies negative α < 0 until it reverses. What does θ(t) look like?',
    correctShape: 'parabola_turn',
    options: [
      { id: 'parabola_turn', label: 'Concave-down arch (peak at ω=0)' },
      { id: 'parabola_up', label: 'Concave-up parabola' },
      { id: 'line_down', label: 'Straight line' },
      { id: 'sine_wave', label: 'Oscillating wave' },
    ],
    explanation:
      'θ(t) rises with decreasing slope until ω = dθ/dt = 0 at the peak, then curves downward as the wheel spins CW.',
  },
];

export const CALCULATION_QUIZZES_51: QuizItem51[] = [
  {
    id: 'calc51-1',
    prompt:
      'A turbine accelerates uniformly from ω₀ = 2.0 rad/s to ω = 10.0 rad/s in 4.0 s. What is its angular displacement Δθ?',
    options: ['24.0 rad', '16.0 rad', '32.0 rad', '8.0 rad'],
    correctIndex: 0,
    explanation:
      'α = (10 − 2)/4 = 2.0 rad/s². Δθ = ½(ω₀ + ω)t = ½(2 + 10)(4) = 24.0 rad (or ω₀t + ½αt² = 8 + 16 = 24 rad).',
  },
  {
    id: 'calc51-2',
    prompt:
      'A rotor has θ(t) = 2t³ − 3t² + 4 (rad). What is its angular acceleration α at t = 2.0 s?',
    options: ['18.0 rad/s²', '12.0 rad/s²', '6.0 rad/s²', '24.0 rad/s²'],
    correctIndex: 0,
    explanation:
      'ω(t) = dθ/dt = 6t² − 6t, so α(t) = dω/dt = 12t − 6. At t = 2.0 s, α = 12(2) − 6 = 18.0 rad/s² (EK 5.1.A.2–3).',
  },
  {
    id: 'calc51-3',
    prompt:
      'A grinding wheel spinning at 12 rad/s brakes at α = −3.0 rad/s² to a stop. Through how many radians does it turn?',
    options: ['24.0 rad', '12.0 rad', '48.0 rad', '4.0 rad'],
    correctIndex: 0,
    explanation:
      'Using ω² = ω₀² + 2αΔθ: 0 = 144 + 2(−3)Δθ ⇒ Δθ = 144 / 6 = 24.0 rad (3.82 rev).',
  },
];

export const SCALING_QUIZZES_51: QuizItem51[] = [
  {
    id: 'scale51-1',
    prompt:
      'A disk starts from rest with constant α. If it spins for 3× as much time, its angular displacement Δθ changes by:',
    options: ['9×', '3×', '6×', '√3×'],
    correctIndex: 0,
    explanation: 'From rest, Δθ = ½αt² ∝ t², so tripling t produces 3² = 9× the angular displacement.',
  },
  {
    id: 'scale51-2',
    prompt:
      'A spinning flywheel doubles its initial angular speed ω₀ while braking with the same constant α. The number of revolutions to stop scales by:',
    options: ['4×', '2×', '0.5×', '1×'],
    correctIndex: 0,
    explanation:
      'Δθ_stop = ω₀²/(2|α|) ∝ ω₀², so doubling ω₀ quadruples both radians and revolutions to stop.',
  },
  {
    id: 'scale51-3',
    prompt:
      'Points A (radius 2R) and B (radius R) sit on the same rigid rotating wheel. Compared to Point B, Point A has:',
    options: [
      'Same ω, 2× linear speed',
      '2× ω, 2× linear speed',
      'Same ω, same linear speed',
      '0.5× ω, same linear speed',
    ],
    correctIndex: 0,
    explanation:
      'Every point on a rigid system rotates through the same Δθ in the same time (same ω), while v = rω scales linearly with radius.',
  },
];

export const CLAIM_CARDS_51: ClaimCard51[] = [
  {
    id: 'claim51-1',
    ekCode: '5.1.A.1.i',
    statement:
      'A rotating rigid disk can be modeled as a single point object because all points on it have the exact same angular velocity ω.',
    isTrue: false,
    justification:
      'FALSE (EK 5.1.A.1.i). Even though every point shares the same ω and α, opposite points on the disk move in different linear directions (v_A = −v_C), so a rigid system cannot be modeled as a single point object.',
    preset: {
      mode: 'rigid_wheel',
      signConvention: 'ccw_pos',
      theta0Rad: 0,
      omega0RadS: 2.2,
      alphaRadS2: 0.4,
      simTimeS: 2.0,
    },
  },
  {
    id: 'claim51-2',
    ekCode: '5.1.A.1.ii',
    statement:
      'Switching the sign convention from CCW-positive to CW-positive flips the mathematical sign of ω and α without changing the physical direction of rotation.',
    isTrue: true,
    justification:
      'TRUE (EK 5.1.A.1.ii & Boundary Statement). Positive/negative signs are a chosen convention; physical direction is always specified as clockwise (CW) or counterclockwise (CCW) about the axis.',
    preset: {
      mode: 'rigid_wheel',
      signConvention: 'cw_pos',
      theta0Rad: 0,
      omega0RadS: -2.0,
      alphaRadS2: -0.6,
      simTimeS: 2.0,
    },
  },
  {
    id: 'claim51-3',
    ekCode: '5.1.A.1.iii',
    statement:
      'When analyzing Earth’s revolution around the Earth–Sun center of mass, Earth may be treated as a single object because its axial rotation is negligible at orbital scale.',
    isTrue: true,
    justification:
      'TRUE (EK 5.1.A.1.iii). When R_orbit ≫ r_body, the motion of the system is well described by its center of mass and internal axial spin can be neglected.',
    preset: {
      mode: 'earth_sun_model',
      orbitRadiusRatio: 20.0,
      orbitOmegaRadS: 0.8,
      spinOmegaRadS: 3.0,
      simTimeS: 2.2,
    },
  },
  {
    id: 'claim51-4',
    ekCode: '5.1.A.4.i',
    statement:
      'The constant-angular-acceleration formula θ = θ₀ + ω₀t + ½αt² remains exact even when α(t) varies linearly with time.',
    isTrue: false,
    justification:
      'FALSE (EK 5.1.A.2, 5.1.A.3 & 5.1.A.4.i). The algebraic equations apply ONLY for constant α. When α(t) varies with time, you must integrate ω(t) = ∫α dt and θ(t) = ∫ω dt.',
    preset: {
      mode: 'calculus_kinematics',
      calcProfile: 'cubic_poly',
      calcAmp: 1.0,
      calcRate: 1.2,
      simTimeS: 2.8,
    },
  },
];
