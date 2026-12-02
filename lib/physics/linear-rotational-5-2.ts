export type LinRot52Mode =
  | 'arc_unroller'
  | 'multi_radius'
  | 'total_accel'
  | 'coupled_pulleys';

export type SignConvention52 = 'ccw_pos' | 'cw_pos';

export type RotationalSense52 = 'CCW' | 'CW' | 'At Rest';

export const TOTAL_WINDOW_52_S = 6.0;
export const MAX_WHEEL_RADIUS_M = 1.6;
export const MIN_WHEEL_RADIUS_M = 0.25;

export interface LinRot52Params {
  mode: LinRot52Mode;
  signConvention: SignConvention52;
  simTimeS: number;

  // Primary rotor / wheel angular motion (entered in active sign convention)
  theta0Rad: number;
  omega0RadS: number;
  alphaRadS2: number;

  // Primary probe / drum radius (arc_unroller & total_accel)
  radiusM: number;

  // Multi-radius rigid body probes (EK 5.2.A.3)
  probe1RadiusM: number;
  probe2RadiusM: number;
  probe3RadiusM: number;

  // Coupled belt-pulley radii (LO 5.2.A linear <-> rotational)
  pulley1RadiusM: number;
  pulley2RadiusM: number;

  // Visual overlays
  showVelocityVectors: boolean;
  showAccelVectors: boolean;
  showArcRibbon: boolean;
  showSpeedProfile: boolean;
}

export const DEFAULT_LINROT_52_PARAMS: LinRot52Params = {
  mode: 'arc_unroller',
  signConvention: 'ccw_pos',
  simTimeS: 2.0,
  theta0Rad: 0,
  omega0RadS: 0.75,
  alphaRadS2: 0.45,
  radiusM: 1.0,
  probe1RadiusM: 0.45,
  probe2RadiusM: 0.9,
  probe3RadiusM: 1.35,
  pulley1RadiusM: 0.9,
  pulley2RadiusM: 0.45,
  showVelocityVectors: true,
  showAccelVectors: true,
  showArcRibbon: true,
  showSpeedProfile: true,
};

export interface PointLinearState52 {
  id: string;
  label: string;
  color: string;
  radiusM: number;
  // Angular quantities (identical across rigid body, EK 5.2.A.3)
  thetaCcwRad: number;
  deltaThetaCcwRad: number;
  thetaSignedRad: number;
  deltaThetaSignedRad: number;
  omegaCcwRadS: number;
  omegaSignedRadS: number;
  alphaCcwRadS2: number;
  alphaSignedRadS2: number;
  omegaSense: RotationalSense52;
  alphaSense: RotationalSense52;
  // Linear quantities along circular path (EK 5.2.A.1 & 5.2.A.2)
  arcLengthSignedM: number; // s = r * deltaTheta (signed)
  arcLengthMagM: number; // |Delta s| = r * |Delta theta|
  linearSpeedSignedMS: number; // v = r * omega (signed along CCW/CW tangent)
  linearSpeedMagMS: number; // |v| = r * |omega|
  tangentialAccelSignedMS2: number; // a_T = r * alpha (signed along tangent)
  tangentialAccelMagMS2: number; // |a_T| = r * |alpha|
  centripetalAccelMS2: number; // a_c = v^2 / r = r * omega^2 (always inward >= 0)
  totalAccelMagMS2: number; // |a| = sqrt(a_T^2 + a_c^2)
  accelAngleFromTangentDeg: number; // atan2(a_c, |a_T|) in [0, 90]
  // Instantaneous 2D Cartesian position & vectors in world XY (CCW geometric frame)
  xM: number;
  yM: number;
  vxMS: number;
  vyMS: number;
  aTxMS2: number;
  aTyMS2: number;
  aCxMS2: number;
  aCyMS2: number;
  aNetXMS2: number;
  aNetYMS2: number;
}

export interface CoupledPulleyState52 {
  pulley1: PointLinearState52;
  pulley2: PointLinearState52;
  radiusRatioR1OverR2: number; // R1 / R2 = omega2 / omega1 = alpha2 / alpha1
  beltDisplacementSignedM: number; // shared Delta s
  beltSpeedSignedMS: number; // shared v = R1*omega1 = R2*omega2
  beltAccelSignedMS2: number; // shared a_T = R1*alpha1 = R2*alpha2
  beltDirectionLabel: string;
}

export interface LinRot52Evaluation {
  timeS: number;
  signMult: 1 | -1;
  positiveDirectionLabel: 'CCW (+)' | 'CW (+)';
  // Primary angular state of main rotor (Pulley 1 in coupled_pulleys)
  theta0CcwRad: number;
  thetaCcwRad: number;
  deltaThetaCcwRad: number;
  deltaThetaSignedRad: number;
  omegaCcwRadS: number;
  omegaSignedRadS: number;
  alphaCcwRadS2: number;
  alphaSignedRadS2: number;
  omegaSense: RotationalSense52;
  alphaSense: RotationalSense52;
  isSpeedingUp: boolean;
  isSlowingDown: boolean;
  // Evaluated points
  primaryPoint: PointLinearState52;
  multiProbes: [PointLinearState52, PointLinearState52, PointLinearState52];
  coupled: CoupledPulleyState52;
}

export interface LinRot52TimeSample {
  t: number;
  deltaTheta: number;
  omega: number;
  alpha: number;
  sM: number;
  vMS: number;
  aTMS2: number;
  aCMS2: number;
  aNetMS2: number;
  v1MS: number;
  v2MS: number;
  v3MS: number;
  omega2RadS: number;
}

export interface LinRot52RadiusSample {
  rM: number;
  omegaRadS: number;
  alphaRadS2: number;
  sM: number;
  vMS: number;
  aTMS2: number;
  aCMS2: number;
}

export interface SymbolicDerivationStep52 {
  step: number;
  title: string;
  formula: string;
  substitution: string;
  explanation: string;
}

export interface ComparisonRow52 {
  quantity: string;
  symbol: string;
  unit: string;
  leftLabel: string;
  leftValue: number;
  rightLabel: string;
  rightValue: number;
  ratioText: string;
  verdict: 'equal' | 'right_larger' | 'left_larger';
  ekTag: string;
}

export interface LinRot52QuizQuestion {
  id: string;
  skill: '1.C' | '2.A' | '2.C';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LinRot52ClaimCard {
  id: string;
  ekCode: string;
  title: string;
  claim: string;
  verdict: 'supported' | 'refuted';
  reasoning: string;
  preset: Partial<LinRot52Params>;
}

export function clamp52(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Strictly CCW / CW rotational direction per AP Physics C: Mechanics Topic 5.2 Boundary Statement.
 * Axial right-hand-rule vectors are intentionally never used.
 */
export function senseFromCcw52(valueCcw: number): RotationalSense52 {
  if (Math.abs(valueCcw) < 1e-4) return 'At Rest';
  return valueCcw > 0 ? 'CCW' : 'CW';
}

export function evaluatePointOnRigidBody52(args: {
  id: string;
  label: string;
  color: string;
  radiusM: number;
  theta0CcwRad: number;
  thetaCcwRad: number;
  omegaCcwRadS: number;
  alphaCcwRadS2: number;
  signMult: 1 | -1;
}): PointLinearState52 {
  const r = clamp52(args.radiusM, 0.05, 3.0);
  const deltaThetaCcw = args.thetaCcwRad - args.theta0CcwRad;
  const thetaSigned = args.thetaCcwRad * args.signMult;
  const deltaThetaSigned = deltaThetaCcw * args.signMult;
  const omegaSigned = args.omegaCcwRadS * args.signMult;
  const alphaSigned = args.alphaCcwRadS2 * args.signMult;

  // EK 5.2.A.1 & 5.2.A.2
  const arcLengthSignedM = r * deltaThetaSigned;
  const arcLengthMagM = r * Math.abs(deltaThetaCcw);
  const linearSpeedSignedMS = r * omegaSigned;
  const linearSpeedMagMS = r * Math.abs(args.omegaCcwRadS);
  const tangentialAccelSignedMS2 = r * alphaSigned;
  const tangentialAccelMagMS2 = r * Math.abs(args.alphaCcwRadS2);
  const centripetalAccelMS2 = r * args.omegaCcwRadS * args.omegaCcwRadS;
  const totalAccelMagMS2 = Math.hypot(tangentialAccelMagMS2, centripetalAccelMS2);

  const accelAngleFromTangentDeg =
    totalAccelMagMS2 < 1e-6
      ? 0
      : (Math.atan2(centripetalAccelMS2, tangentialAccelMagMS2) * 180) / Math.PI;

  // Unit radial and CCW tangent vectors in geometric XY plane
  const cosT = Math.cos(args.thetaCcwRad);
  const sinT = Math.sin(args.thetaCcwRad);
  const tx = -sinT;
  const ty = cosT;

  const xM = r * cosT;
  const yM = r * sinT;

  const vCcw = r * args.omegaCcwRadS;
  const aTCcw = r * args.alphaCcwRadS2;

  const vxMS = vCcw * tx;
  const vyMS = vCcw * ty;
  const aTxMS2 = aTCcw * tx;
  const aTyMS2 = aTCcw * ty;
  const aCxMS2 = -centripetalAccelMS2 * cosT;
  const aCyMS2 = -centripetalAccelMS2 * sinT;
  const aNetXMS2 = aTxMS2 + aCxMS2;
  const aNetYMS2 = aTyMS2 + aCyMS2;

  return {
    id: args.id,
    label: args.label,
    color: args.color,
    radiusM: r,
    thetaCcwRad: args.thetaCcwRad,
    deltaThetaCcwRad: deltaThetaCcw,
    thetaSignedRad: thetaSigned,
    deltaThetaSignedRad: deltaThetaSigned,
    omegaCcwRadS: args.omegaCcwRadS,
    omegaSignedRadS: omegaSigned,
    alphaCcwRadS2: args.alphaCcwRadS2,
    alphaSignedRadS2: alphaSigned,
    omegaSense: senseFromCcw52(args.omegaCcwRadS),
    alphaSense: senseFromCcw52(args.alphaCcwRadS2),
    arcLengthSignedM,
    arcLengthMagM,
    linearSpeedSignedMS,
    linearSpeedMagMS,
    tangentialAccelSignedMS2,
    tangentialAccelMagMS2,
    centripetalAccelMS2,
    totalAccelMagMS2,
    accelAngleFromTangentDeg,
    xM,
    yM,
    vxMS,
    vyMS,
    aTxMS2,
    aTyMS2,
    aCxMS2,
    aCyMS2,
    aNetXMS2,
    aNetYMS2,
  };
}

export function evaluateLinRot52(params: LinRot52Params): LinRot52Evaluation {
  const t = clamp52(params.simTimeS, 0, TOTAL_WINDOW_52_S);
  const signMult: 1 | -1 = params.signConvention === 'ccw_pos' ? 1 : -1;

  // Convert user-entered initial/constant parameters from active sign convention into CCW geometric frame
  const theta0CcwRad = params.theta0Rad * signMult;
  const omega0CcwRadS = params.omega0RadS * signMult;
  const alphaCcwRadS2 = params.alphaRadS2 * signMult;

  const deltaThetaCcwRad = omega0CcwRadS * t + 0.5 * alphaCcwRadS2 * t * t;
  const thetaCcwRad = theta0CcwRad + deltaThetaCcwRad;
  const omegaCcwRadS = omega0CcwRadS + alphaCcwRadS2 * t;

  const deltaThetaSignedRad = deltaThetaCcwRad * signMult;
  const omegaSignedRadS = omegaCcwRadS * signMult;
  const alphaSignedRadS2 = alphaCcwRadS2 * signMult;

  const omegaSense = senseFromCcw52(omegaCcwRadS);
  const alphaSense = senseFromCcw52(alphaCcwRadS2);
  const prod = omegaCcwRadS * alphaCcwRadS2;
  const isSpeedingUp = prod > 1e-4;
  const isSlowingDown = prod < -1e-4;

  const primaryRadius = clamp52(params.radiusM, MIN_WHEEL_RADIUS_M, MAX_WHEEL_RADIUS_M);
  const primaryPoint = evaluatePointOnRigidBody52({
    id: 'P',
    label: 'Rim Point P',
    color: '#34d399',
    radiusM: primaryRadius,
    theta0CcwRad,
    thetaCcwRad,
    omegaCcwRadS,
    alphaCcwRadS2,
    signMult,
  });

  // EK 5.2.A.3: all three probes share identical theta, omega, alpha on the rigid body
  const r1 = clamp52(params.probe1RadiusM, 0.2, 1.5);
  const r2 = clamp52(params.probe2RadiusM, 0.2, 1.5);
  const r3 = clamp52(params.probe3RadiusM, 0.2, 1.5);

  const probe1 = evaluatePointOnRigidBody52({
    id: 'P1',
    label: 'Inner P₁',
    color: '#38bdf8',
    radiusM: r1,
    theta0CcwRad,
    thetaCcwRad,
    omegaCcwRadS,
    alphaCcwRadS2,
    signMult,
  });
  const probe2 = evaluatePointOnRigidBody52({
    id: 'P2',
    label: 'Mid P₂',
    color: '#fbbf24',
    radiusM: r2,
    theta0CcwRad,
    thetaCcwRad,
    omegaCcwRadS,
    alphaCcwRadS2,
    signMult,
  });
  const probe3 = evaluatePointOnRigidBody52({
    id: 'P3',
    label: 'Outer P₃',
    color: '#34d399',
    radiusM: r3,
    theta0CcwRad,
    thetaCcwRad,
    omegaCcwRadS,
    alphaCcwRadS2,
    signMult,
  });

  // Coupled non-slipping belt & pulley drive (LO 5.2.A: linear <-> rotational vice versa)
  // Both pulleys share identical belt arc displacement Delta s = R1*Delta theta1 = R2*Delta theta2,
  // belt speed v = R1*omega1 = R2*omega2, and belt tangential acceleration a_T = R1*alpha1 = R2*alpha2.
  const R1 = clamp52(params.pulley1RadiusM, 0.3, 1.35);
  const R2 = clamp52(params.pulley2RadiusM, 0.3, 1.35);
  const ratio = R1 / R2;

  const pulley1 = evaluatePointOnRigidBody52({
    id: 'Pulley1',
    label: 'Drive Pulley 1',
    color: '#34d399',
    radiusM: R1,
    theta0CcwRad,
    thetaCcwRad,
    omegaCcwRadS,
    alphaCcwRadS2,
    signMult,
  });

  const theta2CcwRad = theta0CcwRad + deltaThetaCcwRad * ratio;
  const omega2CcwRadS = omegaCcwRadS * ratio;
  const alpha2CcwRadS2 = alphaCcwRadS2 * ratio;

  const pulley2 = evaluatePointOnRigidBody52({
    id: 'Pulley2',
    label: 'Driven Pulley 2',
    color: '#38bdf8',
    radiusM: R2,
    theta0CcwRad,
    thetaCcwRad: theta2CcwRad,
    omegaCcwRadS: omega2CcwRadS,
    alphaCcwRadS2: alpha2CcwRadS2,
    signMult,
  });

  const beltSpeedCcw = R1 * omegaCcwRadS;
  const beltDirectionLabel =
    Math.abs(beltSpeedCcw) < 1e-4
      ? 'Belt At Rest'
      : beltSpeedCcw > 0
      ? 'Top Belt ← Left (CCW)'
      : 'Top Belt → Right (CW)';

  return {
    timeS: t,
    signMult,
    positiveDirectionLabel: signMult === 1 ? 'CCW (+)' : 'CW (+)',
    theta0CcwRad,
    thetaCcwRad,
    deltaThetaCcwRad,
    deltaThetaSignedRad,
    omegaCcwRadS,
    omegaSignedRadS,
    alphaCcwRadS2,
    alphaSignedRadS2,
    omegaSense,
    alphaSense,
    isSpeedingUp,
    isSlowingDown,
    primaryPoint,
    multiProbes: [probe1, probe2, probe3],
    coupled: {
      pulley1,
      pulley2,
      radiusRatioR1OverR2: ratio,
      beltDisplacementSignedM: pulley1.arcLengthSignedM,
      beltSpeedSignedMS: pulley1.linearSpeedSignedMS,
      beltAccelSignedMS2: pulley1.tangentialAccelSignedMS2,
      beltDirectionLabel,
    },
  };
}

export function buildTimeSeries52(
  params: LinRot52Params,
  steps = 72,
): LinRot52TimeSample[] {
  const count = Math.max(8, Math.min(200, Math.round(steps)));
  const out: LinRot52TimeSample[] = [];
  for (let i = 0; i <= count; i++) {
    const t = (TOTAL_WINDOW_52_S * i) / count;
    const ev = evaluateLinRot52({ ...params, simTimeS: t });
    const pt = params.mode === 'coupled_pulleys' ? ev.coupled.pulley1 : ev.primaryPoint;
    out.push({
      t,
      deltaTheta: ev.deltaThetaSignedRad,
      omega: ev.omegaSignedRadS,
      alpha: ev.alphaSignedRadS2,
      sM: pt.arcLengthSignedM,
      vMS: pt.linearSpeedSignedMS,
      aTMS2: pt.tangentialAccelSignedMS2,
      aCMS2: pt.centripetalAccelMS2,
      aNetMS2: pt.totalAccelMagMS2,
      v1MS: ev.multiProbes[0].linearSpeedSignedMS,
      v2MS: ev.multiProbes[1].linearSpeedSignedMS,
      v3MS: ev.multiProbes[2].linearSpeedSignedMS,
      omega2RadS: ev.coupled.pulley2.omegaSignedRadS,
    });
  }
  return out;
}

export function buildRadiusProfile52(
  params: LinRot52Params,
  steps = 40,
): LinRot52RadiusSample[] {
  const count = Math.max(8, Math.min(120, Math.round(steps)));
  const ev = evaluateLinRot52(params);
  const out: LinRot52RadiusSample[] = [];
  for (let i = 0; i <= count; i++) {
    const rM = (MAX_WHEEL_RADIUS_M * i) / count;
    out.push({
      rM,
      omegaRadS: ev.omegaSignedRadS,
      alphaRadS2: ev.alphaSignedRadS2,
      sM: rM * ev.deltaThetaSignedRad,
      vMS: rM * ev.omegaSignedRadS,
      aTMS2: rM * ev.alphaSignedRadS2,
      aCMS2: rM * ev.omegaCcwRadS * ev.omegaCcwRadS,
    });
  }
  return out;
}

/**
 * Skill 2.A: Step-by-step symbolic derivations tailored to active mode + live substitutions.
 */
export function buildSymbolicDerivations52(
  params: LinRot52Params,
  ev: LinRot52Evaluation,
): SymbolicDerivationStep52[] {
  const fmt = (n: number, d = 2) => (Math.abs(n) < 0.0005 ? '0.00' : n.toFixed(d));

  if (params.mode === 'coupled_pulleys') {
    const p1 = ev.coupled.pulley1;
    const p2 = ev.coupled.pulley2;
    return [
      {
        step: 1,
        title: 'No-Slip Belt Arc Constraint (EK 5.2.A.1)',
        formula: 'Δs_belt = R₁ Δθ₁ = R₂ Δθ₂',
        substitution: `Δs = (${fmt(p1.radiusM)})(${fmt(p1.deltaThetaSignedRad)}) = (${fmt(p2.radiusM)})(${fmt(p2.deltaThetaSignedRad)}) = ${fmt(p1.arcLengthSignedM)} m`,
        explanation:
          'Because the taut belt does not slip on either pulley, every point on the belt advances the same linear distance Δs.',
      },
      {
        step: 2,
        title: 'Differentiate for Angular Speed Ratio (EK 5.2.A.2)',
        formula: 'v_belt = R₁ω₁ = R₂ω₂  ⇒  ω₂ = (R₁ / R₂) ω₁',
        substitution: `ω₂ = (${fmt(p1.radiusM)} / ${fmt(p2.radiusM)}) · (${fmt(p1.omegaSignedRadS)}) = ${fmt(p2.omegaSignedRadS)} rad/s`,
        explanation:
          'Taking d/dt equates the rim tangential speeds. The smaller pulley must spin faster to match the belt speed.',
      },
      {
        step: 3,
        title: 'Differentiate Again for Angular Acceleration',
        formula: 'a_T = R₁α₁ = R₂α₂  ⇒  α₂ = (R₁ / R₂) α₁',
        substitution: `α₂ = (${fmt(ev.coupled.radiusRatioR1OverR2)}) · (${fmt(p1.alphaSignedRadS2)}) = ${fmt(p2.alphaSignedRadS2)} rad/s²`,
        explanation:
          'Tangential acceleration along the belt is shared, so angular acceleration scales inversely with pulley radius.',
      },
      {
        step: 4,
        title: 'Rim Centripetal Acceleration Comparison',
        formula: 'a_c = v_belt² / R  ⇒  a_c2 / a_c1 = R₁ / R₂',
        substitution: `a_c1 = ${fmt(p1.centripetalAccelMS2)} m/s²,  a_c2 = ${fmt(p2.centripetalAccelMS2)} m/s²`,
        explanation:
          'Even though v_belt is identical on both rims, the smaller pulley bends the belt more sharply and has larger a_c.',
      },
    ];
  }

  if (params.mode === 'total_accel') {
    const p = ev.primaryPoint;
    return [
      {
        step: 1,
        title: 'Tangential Speed & Acceleration (EK 5.2.A.2)',
        formula: 'v = rω,   a_T = dv/dt = r (dω/dt) = rα',
        substitution: `v = (${fmt(p.radiusM)})(${fmt(p.omegaSignedRadS)}) = ${fmt(p.linearSpeedSignedMS)} m/s,  a_T = (${fmt(p.radiusM)})(${fmt(p.alphaSignedRadS2)}) = ${fmt(p.tangentialAccelSignedMS2)} m/s²`,
        explanation:
          'For a rigid body with fixed r, tangential acceleration changes the speed of the point along its circular path.',
      },
      {
        step: 2,
        title: 'Centripetal Acceleration in Rotational Form',
        formula: 'a_c = v² / r = (rω)² / r = rω²',
        substitution: `a_c = (${fmt(p.radiusM)})(${fmt(p.omegaSignedRadS)})² = ${fmt(p.centripetalAccelMS2)} m/s² (inward)`,
        explanation:
          'Centripetal acceleration changes the direction of velocity and always points radially inward toward the fixed axis.',
      },
      {
        step: 3,
        title: 'Orthogonal Resultant Acceleration Magnitude',
        formula: '|a_net| = √(a_T² + a_c²) = r √(α² + ω⁴)',
        substitution: `|a_net| = √(${fmt(p.tangentialAccelMagMS2)}² + ${fmt(p.centripetalAccelMS2)}²) = ${fmt(p.totalAccelMagMS2)} m/s²`,
        explanation:
          'Because tangential and radial unit vectors are perpendicular at every instant, Pythagoras yields the net acceleration.',
      },
      {
        step: 4,
        title: 'Angle Between Net Acceleration and Tangent',
        formula: 'tan φ = a_c / |a_T| = ω² / |α|',
        substitution: `φ = ${fmt(p.accelAngleFromTangentDeg, 1)}° inward from tangent`,
        explanation:
          'Notice r cancels in tan φ = ω²/|α|! Every point on the rigid rotor has the exact same acceleration tilt angle φ.',
      },
    ];
  }

  const p = params.mode === 'multi_radius' ? ev.multiProbes[2] : ev.primaryPoint;
  return [
    {
      step: 1,
      title: 'Radian Definition of Arc Length (EK 5.2.A.1)',
      formula: 'Δs = r Δθ   (θ in radians)',
      substitution: `Δs = (${fmt(p.radiusM)} m)(${fmt(p.deltaThetaSignedRad)} rad) = ${fmt(p.arcLengthSignedM)} m`,
      explanation:
        'Radians are defined as arc length divided by radius, so unrolling the rim onto a line gives Δs = rΔθ directly.',
    },
    {
      step: 2,
      title: 'First Time Derivative: Linear Velocity (EK 5.2.A.2)',
      formula: 'v = ds/dt = r (dθ/dt) = rω',
      substitution: `v = (${fmt(p.radiusM)} m)(${fmt(p.omegaSignedRadS)} rad/s) = ${fmt(p.linearSpeedSignedMS)} m/s`,
      explanation:
        'Since r is constant for a point embedded in a rigid system, r pulls outside d/dt and linear speed scales linearly with r.',
    },
    {
      step: 3,
      title: 'Second Time Derivative: Tangential Acceleration',
      formula: 'a_T = dv/dt = r (dω/dt) = rα',
      substitution: `a_T = (${fmt(p.radiusM)} m)(${fmt(p.alphaSignedRadS2)} rad/s²) = ${fmt(p.tangentialAccelSignedMS2)} m/s²`,
      explanation:
        'Differentiating v = rω gives only the tangential component a_T; the inward radial component is a_c = rω².',
    },
    {
      step: 4,
      title: 'Rigid-System Invariance (EK 5.2.A.3)',
      formula: 'ω_i = ω,   α_i = α   ⇒   v_i / r_i = ω',
      substitution:
        params.mode === 'multi_radius'
          ? `P₁: ${fmt(ev.multiProbes[0].linearSpeedMagMS)}/${fmt(ev.multiProbes[0].radiusM)} = P₃: ${fmt(ev.multiProbes[2].linearSpeedMagMS)}/${fmt(ev.multiProbes[2].radiusM)} = ${fmt(Math.abs(ev.omegaSignedRadS))} rad/s`
          : `v / r = ${fmt(p.linearSpeedMagMS)} / ${fmt(p.radiusM)} = ${fmt(Math.abs(ev.omegaSignedRadS))} rad/s`,
      explanation:
        'All points on a rigid body share the same ω and α (CW/CCW), so linear distance, speed, and acceleration are proportional to r.',
    },
  ];
}

/**
 * Skill 2.C: Compare physical quantities across locations or objects.
 */
export function buildComparisonRows52(
  params: LinRot52Params,
  ev: LinRot52Evaluation,
): ComparisonRow52[] {
  const formatRatio = (a: number, b: number): string => {
    const absA = Math.abs(a);
    const absB = Math.abs(b);
    if (absA < 1e-4 && absB < 1e-4) return 'Both 0';
    if (absA < 1e-4) return '∞';
    const r = absB / absA;
    if (Math.abs(r - 1) < 0.015) return '1.00× (Equal)';
    return `${r.toFixed(2)}×`;
  };

  const verdictFor = (a: number, b: number): 'equal' | 'right_larger' | 'left_larger' => {
    const diff = Math.abs(b) - Math.abs(a);
    if (Math.abs(diff) < 0.01) return 'equal';
    return diff > 0 ? 'right_larger' : 'left_larger';
  };

  if (params.mode === 'coupled_pulleys') {
    const p1 = ev.coupled.pulley1;
    const p2 = ev.coupled.pulley2;
    return [
      {
        quantity: 'Belt Arc Distance',
        symbol: '|Δs|',
        unit: 'm',
        leftLabel: `Pulley 1 (R₁=${p1.radiusM.toFixed(2)}m)`,
        leftValue: p1.arcLengthMagM,
        rightLabel: `Pulley 2 (R₂=${p2.radiusM.toFixed(2)}m)`,
        rightValue: p2.arcLengthMagM,
        ratioText: formatRatio(p1.arcLengthMagM, p2.arcLengthMagM),
        verdict: verdictFor(p1.arcLengthMagM, p2.arcLengthMagM),
        ekTag: '5.2.A.1',
      },
      {
        quantity: 'Rim Linear Speed',
        symbol: '|v|',
        unit: 'm/s',
        leftLabel: 'Pulley 1',
        leftValue: p1.linearSpeedMagMS,
        rightLabel: 'Pulley 2',
        rightValue: p2.linearSpeedMagMS,
        ratioText: formatRatio(p1.linearSpeedMagMS, p2.linearSpeedMagMS),
        verdict: verdictFor(p1.linearSpeedMagMS, p2.linearSpeedMagMS),
        ekTag: '5.2.A.2',
      },
      {
        quantity: 'Angular Speed',
        symbol: '|ω|',
        unit: 'rad/s',
        leftLabel: 'Pulley 1',
        leftValue: Math.abs(p1.omegaSignedRadS),
        rightLabel: 'Pulley 2',
        rightValue: Math.abs(p2.omegaSignedRadS),
        ratioText: formatRatio(p1.omegaSignedRadS, p2.omegaSignedRadS),
        verdict: verdictFor(p1.omegaSignedRadS, p2.omegaSignedRadS),
        ekTag: '5.2.A',
      },
      {
        quantity: 'Angular Accel.',
        symbol: '|α|',
        unit: 'rad/s²',
        leftLabel: 'Pulley 1',
        leftValue: Math.abs(p1.alphaSignedRadS2),
        rightLabel: 'Pulley 2',
        rightValue: Math.abs(p2.alphaSignedRadS2),
        ratioText: formatRatio(p1.alphaSignedRadS2, p2.alphaSignedRadS2),
        verdict: verdictFor(p1.alphaSignedRadS2, p2.alphaSignedRadS2),
        ekTag: '5.2.A',
      },
      {
        quantity: 'Centripetal Accel.',
        symbol: 'a_c',
        unit: 'm/s²',
        leftLabel: 'Pulley 1',
        leftValue: p1.centripetalAccelMS2,
        rightLabel: 'Pulley 2',
        rightValue: p2.centripetalAccelMS2,
        ratioText: formatRatio(p1.centripetalAccelMS2, p2.centripetalAccelMS2),
        verdict: verdictFor(p1.centripetalAccelMS2, p2.centripetalAccelMS2),
        ekTag: '5.2.A.2',
      },
    ];
  }

  // Compare Inner Point vs Outer Point on the same rigid body
  const inner =
    params.mode === 'multi_radius'
      ? ev.multiProbes[0]
      : evaluatePointOnRigidBody52({
          id: 'half',
          label: 'Half-Radius (r/2)',
          color: '#38bdf8',
          radiusM: ev.primaryPoint.radiusM * 0.5,
          theta0CcwRad: ev.theta0CcwRad,
          thetaCcwRad: ev.thetaCcwRad,
          omegaCcwRadS: ev.omegaCcwRadS,
          alphaCcwRadS2: ev.alphaCcwRadS2,
          signMult: ev.signMult,
        });
  const outer = params.mode === 'multi_radius' ? ev.multiProbes[2] : ev.primaryPoint;

  return [
    {
      quantity: 'Angular Speed',
      symbol: '|ω|',
      unit: 'rad/s',
      leftLabel: `${inner.id} (r=${inner.radiusM.toFixed(2)}m)`,
      leftValue: Math.abs(inner.omegaSignedRadS),
      rightLabel: `${outer.id} (r=${outer.radiusM.toFixed(2)}m)`,
      rightValue: Math.abs(outer.omegaSignedRadS),
      ratioText: formatRatio(inner.omegaSignedRadS, outer.omegaSignedRadS),
      verdict: verdictFor(inner.omegaSignedRadS, outer.omegaSignedRadS),
      ekTag: '5.2.A.3',
    },
    {
      quantity: 'Angular Accel.',
      symbol: '|α|',
      unit: 'rad/s²',
      leftLabel: inner.id,
      leftValue: Math.abs(inner.alphaSignedRadS2),
      rightLabel: outer.id,
      rightValue: Math.abs(outer.alphaSignedRadS2),
      ratioText: formatRatio(inner.alphaSignedRadS2, outer.alphaSignedRadS2),
      verdict: verdictFor(inner.alphaSignedRadS2, outer.alphaSignedRadS2),
      ekTag: '5.2.A.3',
    },
    {
      quantity: 'Arc Distance',
      symbol: '|Δs|',
      unit: 'm',
      leftLabel: inner.id,
      leftValue: inner.arcLengthMagM,
      rightLabel: outer.id,
      rightValue: outer.arcLengthMagM,
      ratioText: formatRatio(inner.arcLengthMagM, outer.arcLengthMagM),
      verdict: verdictFor(inner.arcLengthMagM, outer.arcLengthMagM),
      ekTag: '5.2.A.1',
    },
    {
      quantity: 'Linear Speed',
      symbol: '|v|',
      unit: 'm/s',
      leftLabel: inner.id,
      leftValue: inner.linearSpeedMagMS,
      rightLabel: outer.id,
      rightValue: outer.linearSpeedMagMS,
      ratioText: formatRatio(inner.linearSpeedMagMS, outer.linearSpeedMagMS),
      verdict: verdictFor(inner.linearSpeedMagMS, outer.linearSpeedMagMS),
      ekTag: '5.2.A.2',
    },
    {
      quantity: 'Tangential Accel.',
      symbol: '|a_T|',
      unit: 'm/s²',
      leftLabel: inner.id,
      leftValue: inner.tangentialAccelMagMS2,
      rightLabel: outer.id,
      rightValue: outer.tangentialAccelMagMS2,
      ratioText: formatRatio(inner.tangentialAccelMagMS2, outer.tangentialAccelMagMS2),
      verdict: verdictFor(inner.tangentialAccelMagMS2, outer.tangentialAccelMagMS2),
      ekTag: '5.2.A.2',
    },
    {
      quantity: 'Centripetal Accel.',
      symbol: 'a_c',
      unit: 'm/s²',
      leftLabel: inner.id,
      leftValue: inner.centripetalAccelMS2,
      rightLabel: outer.id,
      rightValue: outer.centripetalAccelMS2,
      ratioText: formatRatio(inner.centripetalAccelMS2, outer.centripetalAccelMS2),
      verdict: verdictFor(inner.centripetalAccelMS2, outer.centripetalAccelMS2),
      ekTag: '5.2.A.2',
    },
  ];
}

export const SKETCH_CHALLENGES_52: LinRot52QuizQuestion[] = [
  {
    id: 'q1c-v-vs-r',
    skill: '1.C',
    prompt:
      'At one instant a rigid disk spins at constant ω ≠ 0. What does the graph of linear speed |v| versus distance r from the axis look like?',
    options: [
      'A straight line through the origin with positive slope |ω|',
      'A horizontal line independent of r',
      'A downward-opening hyperbola v ∝ 1/r',
      'A parabola v ∝ r² starting at the origin',
    ],
    correctIndex: 0,
    explanation:
      'Since every point on a rigid body has the same ω (EK 5.2.A.3) and v = rω (EK 5.2.A.2), |v| vs. r is linear through (0,0) with slope |ω|.',
  },
  {
    id: 'q1c-omega-vs-r',
    skill: '1.C',
    prompt:
      'On the same spinning rigid turntable, how does a graph of angular speed |ω| versus radius r appear at a fixed instant?',
    options: [
      'A straight line through the origin',
      'A flat horizontal line (constant across all r)',
      'An inverse curve decreasing with r',
      'Zero everywhere except at the rim',
    ],
    correctIndex: 1,
    explanation:
      'EK 5.2.A.3: all points in a rigid rotating system share the exact same angular velocity ω and angular acceleration α.',
  },
  {
    id: 'q1c-ac-vs-t',
    skill: '1.C',
    prompt:
      'A wheel starts from rest (ω₀ = 0) with constant angular acceleration α > 0. What is the shape of a_c(t) for a point on the rim?',
    options: [
      'A flat horizontal line',
      'A straight line rising with constant slope rα',
      'An upward-opening parabola proportional to t²',
      'A decaying exponential approaching zero',
    ],
    correctIndex: 2,
    explanation:
      'With ω(t) = αt, centripetal acceleration is a_c(t) = rω(t)² = rα²t², which is quadratic (parabolic) in time while a_T = rα stays constant.',
  },
];

export const DERIVATION_QUIZZES_52: LinRot52QuizQuestion[] = [
  {
    id: 'q2a-anet',
    skill: '2.A',
    prompt:
      'A point at radius r on a disk starts from rest with constant α. Which expression gives its total acceleration magnitude |a_net| at time t?',
    options: [
      'rα + rα²t²',
      'rα √(1 + α²t⁴)',
      'rαt²',
      'r √(α + ω²)',
    ],
    correctIndex: 1,
    explanation:
      'Since a_T = rα and a_c = rω² = r(αt)² = rα²t² are perpendicular, |a_net| = √((rα)² + (rα²t²)²) = rα√(1 + α²t⁴).',
  },
  {
    id: 'q2a-pulley-ratio',
    skill: '2.A',
    prompt:
      'Drive pulley 1 (radius R₁, angular speed ω₁) drives pulley 2 (radius R₂) via a non-slipping belt. What is ω₂?',
    options: [
      'ω₂ = (R₂ / R₁) ω₁',
      'ω₂ = (R₁ / R₂) ω₁',
      'ω₂ = (R₁ / R₂)² ω₁',
      'ω₂ = ω₁ regardless of radii',
    ],
    correctIndex: 1,
    explanation:
      'No-slip belt motion gives equal rim speeds v_belt = R₁ω₁ = R₂ω₂, so solving for ω₂ yields ω₂ = (R₁/R₂)ω₁.',
  },
  {
    id: 'q2a-arc-turns',
    skill: '2.A',
    prompt:
      'A measuring wheel of radius r completes N full revolutions without slipping. How much straight-line ribbon Δs unwinds?',
    options: ['Δs = N r', 'Δs = π N r', 'Δs = 2π N r', 'Δs = 2π r / N'],
    correctIndex: 2,
    explanation:
      'Each full revolution is Δθ = 2π rad, so N revolutions give Δθ = 2πN and Δs = rΔθ = 2πNr (EK 5.2.A.1).',
  },
];

export const COMPARISON_QUIZZES_52: LinRot52QuizQuestion[] = [
  {
    id: 'q2c-probes',
    skill: '2.C',
    prompt:
      'Probe P₃ sits at radius 3r and probe P₁ sits at radius r on the same rigid accelerating wheel. How do their angular and linear speeds compare?',
    options: [
      'ω₃ = 3ω₁ and v₃ = 3v₁',
      'ω₃ = ω₁ and v₃ = 3v₁',
      'ω₃ = ω₁/3 and v₃ = v₁',
      'ω₃ = ω₁ and v₃ = 9v₁',
    ],
    correctIndex: 1,
    explanation:
      'Rigid body points share identical ω (EK 5.2.A.3), while v = rω gives v₃/v₁ = (3r)/r = 3.',
  },
  {
    id: 'q2c-pulley-ac',
    skill: '2.C',
    prompt:
      'In a belt drive with R₁ = 2R₂, both rims have the same belt speed v. Compare rim centripetal acceleration a_c2 on the smaller pulley to a_c1.',
    options: ['a_c2 = a_c1', 'a_c2 = 2 a_c1', 'a_c2 = 4 a_c1', 'a_c2 = ½ a_c1'],
    correctIndex: 1,
    explanation:
      'Using a_c = v²/R with shared belt speed v: a_c2 / a_c1 = (v²/R₂) / (v²/R₁) = R₁ / R₂ = 2.',
  },
  {
    id: 'q2c-accel-angle',
    skill: '2.C',
    prompt:
      'On an accelerating rigid disk (ω ≠ 0, α ≠ 0), compare the angle φ between a_net and the tangent for inner probe P₁ vs. outer probe P₃.',
    options: [
      'φ₃ > φ₁ because outer points move faster',
      'φ₃ < φ₁ because a_T is larger at the rim',
      'φ₃ = φ₁ because r cancels in tan φ = a_c/|a_T| = ω²/|α|',
      'φ = 90° for P₁ and 0° for P₃',
    ],
    correctIndex: 2,
    explanation:
      'Both a_T = rα and a_c = rω² scale linearly with r, so their ratio tan φ = (rω²)/(r|α|) = ω²/|α| is identical everywhere on the rigid disk!',
  },
];

export const CLAIM_CARDS_52: LinRot52ClaimCard[] = [
  {
    id: 'claim-52a3-same-omega',
    ekCode: 'EK 5.2.A.3',
    title: 'Outer rim vs. inner hub angular velocity',
    claim:
      '"Because outer probe P₃ travels a much longer arc than inner probe P₁ in the same time, P₃ must have a larger angular velocity ω."',
    verdict: 'refuted',
    reasoning:
      'Refuted. On a rigid body, both probes sweep the exact same angle Δθ in the same time interval, so ω₃ = ω₁ and α₃ = α₁. P₃ moves faster linearly (v = rω) purely because its radius r is larger.',
    preset: {
      mode: 'multi_radius',
      omega0RadS: 1.2,
      alphaRadS2: 0.4,
      probe1RadiusM: 0.45,
      probe2RadiusM: 0.9,
      probe3RadiusM: 1.35,
      simTimeS: 2.0,
    },
  },
  {
    id: 'claim-52a2-zero-alpha',
    ekCode: 'EK 5.2.A.2',
    title: 'Zero angular acceleration implies zero linear acceleration?',
    claim:
      '"If a wheel rotates at constant angular velocity (α = 0, ω ≠ 0), a point on the rim has zero total linear acceleration."',
    verdict: 'refuted',
    reasoning:
      'Refuted. When α = 0, only the tangential component vanishes (a_T = rα = 0). The point still experiences inward centripetal acceleration a_c = rω² = v²/r because its velocity direction continuously turns.',
    preset: {
      mode: 'total_accel',
      omega0RadS: 1.8,
      alphaRadS2: 0,
      radiusM: 1.1,
      simTimeS: 2.0,
    },
  },
  {
    id: 'claim-52a1-unroll',
    ekCode: 'EK 5.2.A.1',
    title: 'Doubling drum radius doubles unwound tape per turn',
    claim:
      '"Rotating a drum of radius 1.2 m through Δθ = 2.0 rad unwinds exactly twice as much linear tape as rotating a 0.6 m drum through the same 2.0 rad."',
    verdict: 'supported',
    reasoning:
      'Supported. By Δs = rΔθ (EK 5.2.A.1), for fixed angular displacement Δθ, linear arc length Δs is directly proportional to r: (1.2)(2.0) = 2.4 m vs. (0.6)(2.0) = 1.2 m.',
    preset: {
      mode: 'arc_unroller',
      radiusM: 1.2,
      omega0RadS: 1.0,
      alphaRadS2: 0,
      simTimeS: 2.0,
    },
  },
  {
    id: 'claim-52a-pulley-belt',
    ekCode: 'LO 5.2.A',
    title: 'Smaller belt-coupled pulley spins faster',
    claim:
      '"When a drive pulley of radius 1.0 m turns a 0.5 m pulley via a non-slipping belt, both rims share the same linear speed v, so the smaller pulley has twice the angular speed ω₂ = 2ω₁."',
    verdict: 'supported',
    reasoning:
      'Supported. The belt enforces equal linear motion v = R₁ω₁ = R₂ω₂ and a_T = R₁α₁ = R₂α₂, yielding ω₂ = (R₁/R₂)ω₁ = 2ω₁ in the same CW/CCW sense.',
    preset: {
      mode: 'coupled_pulleys',
      pulley1RadiusM: 1.0,
      pulley2RadiusM: 0.5,
      omega0RadS: 1.1,
      alphaRadS2: 0.3,
      simTimeS: 2.0,
    },
  },
];
