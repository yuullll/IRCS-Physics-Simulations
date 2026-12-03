export type Torque53Mode =
  | 'lever_arm'
  | 'force_diagram'
  | 'cross_product_3d'
  | 'balance_challenge';

export type TorqueDirectionLabel =
  | 'CCW (+k̂ Out)'
  | 'CW (-k̂ In)'
  | 'Zero (τ = 0)';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface RigidBeamForceInput {
  id: 'F1' | 'F2' | 'F3';
  label: string;
  color: string;
  positionM: number; // 0 to BEAM_LENGTH_M (4.0 m)
  magnitudeN: number; // 0 to 100 N
  angleDeg: number; // -180 to 180 deg relative to +x beam axis
}

export interface Torque53Params {
  mode: Torque53Mode;
  // Mode 1: Wrench & Lever Arm
  wrenchRadiusM: number;
  wrenchForceN: number;
  wrenchAngleDeg: number; // angle of F relative to +r axis (-180..180)
  wrenchRotationDeg: number; // live rotational orientation when playing
  // Mode 2: Rigid Force Diagram
  pivotPositionM: number; // 0..4.0 m along rigid beam
  beamForces: [RigidBeamForceInput, RigidBeamForceInput, RigidBeamForceInput];
  showPointMassFbd: boolean;
  // Mode 3: 3D Cross Product & RHR
  vecR: Vec3;
  vecF: Vec3;
  swapCrossOrder: boolean; // false => r x F, true => F x r
  // Mode 4: Pivot & Balance Lab
  beamMassKg: number;
  balancePivotM: number;
  load1MassKg: number;
  load1PosM: number;
  counterForceN: number;
  counterPosM: number;
  counterAngleDeg: number;
  // Shared Visual Guide Toggles
  showForceComponents: boolean; // F_perp & F_parallel (EK 5.3.A.1)
  showLeverArm: boolean; // Line of action & r_perp (EK 5.3.A.2)
  showTorqueNormal: boolean; // 3D normal vector tau & RHR arc (EK 5.3.B.2)
  showAngleArc: boolean;
}

export const WRENCH_LENGTH_M = 2.4;
export const BEAM_LENGTH_M = 4.0;
export const GRAVITY_MS2 = 9.8;

export const DEFAULT_TORQUE_53_PARAMS: Torque53Params = {
  mode: 'lever_arm',
  wrenchRadiusM: 1.8,
  wrenchForceN: 45,
  wrenchAngleDeg: 60,
  wrenchRotationDeg: 0,
  pivotPositionM: 1.0,
  beamForces: [
    {
      id: 'F1',
      label: 'F₁',
      color: '#38bdf8',
      positionM: 0.4,
      magnitudeN: 40,
      angleDeg: -90,
    },
    {
      id: 'F2',
      label: 'F₂',
      color: '#34d399',
      positionM: 2.6,
      magnitudeN: 36,
      angleDeg: 60,
    },
    {
      id: 'F3',
      label: 'F₃',
      color: '#fb7185',
      positionM: 3.6,
      magnitudeN: 50,
      angleDeg: -90,
    },
  ],
  showPointMassFbd: false,
  vecR: { x: 2.0, y: 0.4, z: 0.0 },
  vecF: { x: 1.2, y: 2.2, z: 0.8 },
  swapCrossOrder: false,
  beamMassKg: 4.0,
  balancePivotM: 1.5,
  load1MassKg: 6.0,
  load1PosM: 0.4,
  counterForceN: 40,
  counterPosM: 3.2,
  counterAngleDeg: -90,
  showForceComponents: true,
  showLeverArm: true,
  showTorqueNormal: true,
  showAngleArc: true,
};

export interface LeverArmEvaluation {
  radiusM: number;
  forceN: number;
  angleDeg: number;
  angleRad: number;
  absSinTheta: number;
  fPerpSignedN: number; // F sin(theta)
  fPerpMagN: number;
  fParallelSignedN: number; // F cos(theta)
  leverArmM: number; // r |sin(theta)|
  torqueZNm: number; // r * F * sin(theta) (+CCW / +k_hat, -CW / -k_hat)
  torqueMagNm: number;
  torqueFromFPerpNm: number; // r * fPerpSignedN
  torqueFromLeverArmNm: number; // sign * leverArmM * forceN
  directionLabel: TorqueDirectionLabel;
  directionShort: 'CCW (+k̂)' | 'CW (-k̂)' | 'Zero';
  // 2D geometry in wrench-aligned frame (pivot at origin, wrench along +x)
  appPoint: { x: number; y: number };
  forceVec: { x: number; y: number };
  footOfPerp: { x: number; y: number }; // closest point on line of action to pivot
  isZeroTorque: boolean;
  angularAccelRadS2: number; // demo visual acceleration with I = 6 kg·m²
}

export interface EvaluatedBeamForce {
  id: string;
  label: string;
  color: string;
  positionM: number;
  rSignedM: number; // positionM - pivotPositionM
  rMagM: number;
  magnitudeN: number;
  angleDeg: number; // angle relative to +x beam
  thetaFromRDeg: number; // angle from r vector to F vector in [0, 180]
  fxN: number;
  fyN: number;
  fPerpSignedN: number; // component perpendicular to beam (+y)
  leverArmM: number; // |r| sin(theta)
  torqueZNm: number; // rSigned * fy
  directionLabel: TorqueDirectionLabel;
  directionShort: 'CCW (+k̂)' | 'CW (-k̂)' | 'Zero';
}

export interface ForceDiagramEvaluation {
  pivotPositionM: number;
  forces: EvaluatedBeamForce[];
  netFxN: number;
  netFyN: number;
  netForceMagN: number;
  netTorqueZNm: number;
  netTorqueMagNm: number;
  directionLabel: TorqueDirectionLabel;
  directionShort: 'CCW (+k̂)' | 'CW (-k̂)' | 'Zero';
  isPureCouple: boolean; // netForce ~ 0 and netTorque != 0
  isRotationalEquilibrium: boolean;
}

export interface CrossProduct3DEvaluation {
  vecA: Vec3; // first operand (r or F when swapped)
  vecB: Vec3; // second operand (F or r when swapped)
  labelA: 'r' | 'F';
  labelB: 'F' | 'r';
  swapped: boolean;
  magA: number;
  magB: number;
  dotAB: number;
  thetaDeg: number;
  thetaRad: number;
  cross: Vec3;
  crossMag: number;
  parallelogramArea: number;
  unitNormal: Vec3;
  dotCrossA: number; // should be ~0 (EK 5.3.B.2.ii)
  dotCrossB: number; // should be ~0 (EK 5.3.B.2.ii)
  rhrSummary: string;
  isCollinear: boolean;
}

export interface BalanceChallengeEvaluation {
  pivotM: number;
  beamWeightN: number;
  load1WeightN: number;
  counterForceN: number;
  counterAngleDeg: number;
  forces: EvaluatedBeamForce[];
  netTorqueZNm: number;
  netTorqueMagNm: number;
  isBalanced: boolean;
  tiltAngleDeg: number; // clamped visual tilt (-16..+16 deg)
  directionLabel: TorqueDirectionLabel;
  directionShort: 'CCW (+k̂)' | 'CW (-k̂)' | 'Zero';
  requiredCounterForceN: number | null; // null if sin(theta)=0 or r=0
  requiredCounterDirectionHint: string;
}

export interface Torque53Evaluation {
  mode: Torque53Mode;
  leverArm: LeverArmEvaluation;
  forceDiagram: ForceDiagramEvaluation;
  cross3D: CrossProduct3DEvaluation;
  balance: BalanceChallengeEvaluation;
  // Unified active headline metrics for telemetry tiles
  activeTorqueMagNm: number;
  activeTorqueSignedNm: number;
  activeLeverArmM: number;
  activeFPerpMagN: number;
  activeDirectionShort: string;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function vec3Mag(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function vec3Dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function vec3Cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function classifyTorqueDirection(tauZ: number): {
  label: TorqueDirectionLabel;
  short: 'CCW (+k̂)' | 'CW (-k̂)' | 'Zero';
} {
  if (Math.abs(tauZ) < 1e-4) {
    return { label: 'Zero (τ = 0)', short: 'Zero' };
  }
  if (tauZ > 0) {
    return { label: 'CCW (+k̂ Out)', short: 'CCW (+k̂)' };
  }
  return { label: 'CW (-k̂ In)', short: 'CW (-k̂)' };
}

export function evaluateLeverArm(params: Torque53Params): LeverArmEvaluation {
  const r = Math.max(0.05, params.wrenchRadiusM);
  const F = Math.max(0, params.wrenchForceN);
  const angleRad = degToRad(params.wrenchAngleDeg);
  const sinT = Math.sin(angleRad);
  const cosT = Math.cos(angleRad);
  const absSinTheta = Math.abs(sinT);

  const fPerpSignedN = F * sinT;
  const fPerpMagN = Math.abs(fPerpSignedN);
  const fParallelSignedN = F * cosT;
  const leverArmM = r * absSinTheta;
  const torqueZNm = r * F * sinT;
  const torqueMagNm = Math.abs(torqueZNm);
  const torqueFromFPerpNm = r * fPerpSignedN;
  const sign = Math.abs(sinT) < 1e-9 ? 0 : sinT > 0 ? 1 : -1;
  const torqueFromLeverArmNm = sign * leverArmM * F;

  const dir = classifyTorqueDirection(torqueZNm);

  // Wrench along +x from (0,0) to (r,0) in local wrench frame
  const appPoint = { x: r, y: 0 };
  const forceVec = { x: F * cosT, y: F * sinT };

  // Closest point on line of action of F passing through (r, 0) to pivot (0, 0):
  // p_perp = r_vec - (r_vec . u_F) u_F = (r,0) - (r cosT)(cosT, sinT) = (r sin^2 T, -r sinT cosT)
  const footOfPerp = {
    x: r * sinT * sinT,
    y: -r * sinT * cosT,
  };

  // Demo rotational inertia of steel wrench: I = 6.0 kg·m²
  const angularAccelRadS2 = torqueZNm / 6.0;

  return {
    radiusM: r,
    forceN: F,
    angleDeg: params.wrenchAngleDeg,
    angleRad,
    absSinTheta,
    fPerpSignedN,
    fPerpMagN,
    fParallelSignedN,
    leverArmM,
    torqueZNm,
    torqueMagNm,
    torqueFromFPerpNm,
    torqueFromLeverArmNm,
    directionLabel: dir.label,
    directionShort: dir.short,
    appPoint,
    forceVec,
    footOfPerp,
    isZeroTorque: torqueMagNm < 0.05,
    angularAccelRadS2,
  };
}

function evaluateSingleBeamForce(
  f: {
    id: string;
    label: string;
    color: string;
    positionM: number;
    magnitudeN: number;
    angleDeg: number;
  },
  pivotPositionM: number,
): EvaluatedBeamForce {
  const rSignedM = f.positionM - pivotPositionM;
  const rMagM = Math.abs(rSignedM);
  const rad = degToRad(f.angleDeg);
  const fxN = f.magnitudeN * Math.cos(rad);
  const fyN = f.magnitudeN * Math.sin(rad);
  // 2D cross product (rSigned, 0) x (fx, fy) = rSigned * fy
  const torqueZNm = rSignedM * fyN;

  // Angle between r vector (rSigned, 0) and F vector (fx, fy)
  let thetaFromRDeg = 0;
  if (rMagM > 1e-6 && f.magnitudeN > 1e-6) {
    const cosTheta = Math.max(-1, Math.min(1, (rSignedM * fxN) / (rMagM * f.magnitudeN)));
    thetaFromRDeg = radToDeg(Math.acos(cosTheta));
  }
  const leverArmM = rMagM * Math.sin(degToRad(thetaFromRDeg));
  const dir = classifyTorqueDirection(torqueZNm);

  return {
    id: f.id,
    label: f.label,
    color: f.color,
    positionM: f.positionM,
    rSignedM,
    rMagM,
    magnitudeN: f.magnitudeN,
    angleDeg: f.angleDeg,
    thetaFromRDeg,
    fxN,
    fyN,
    fPerpSignedN: fyN,
    leverArmM,
    torqueZNm,
    directionLabel: dir.label,
    directionShort: dir.short,
  };
}

export function evaluateForceDiagram(params: Torque53Params): ForceDiagramEvaluation {
  const forces = params.beamForces.map((f) =>
    evaluateSingleBeamForce(f, params.pivotPositionM),
  );
  const netFxN = forces.reduce((acc, f) => acc + f.fxN, 0);
  const netFyN = forces.reduce((acc, f) => acc + f.fyN, 0);
  const netForceMagN = Math.hypot(netFxN, netFyN);
  const netTorqueZNm = forces.reduce((acc, f) => acc + f.torqueZNm, 0);
  const netTorqueMagNm = Math.abs(netTorqueZNm);
  const dir = classifyTorqueDirection(netTorqueZNm);

  return {
    pivotPositionM: params.pivotPositionM,
    forces,
    netFxN,
    netFyN,
    netForceMagN,
    netTorqueZNm,
    netTorqueMagNm,
    directionLabel: dir.label,
    directionShort: dir.short,
    isPureCouple: netForceMagN < 0.25 && netTorqueMagNm > 0.5,
    isRotationalEquilibrium: netTorqueMagNm < 0.25,
  };
}

export function evaluateCrossProduct3D(params: Torque53Params): CrossProduct3DEvaluation {
  const vecA = params.swapCrossOrder ? params.vecF : params.vecR;
  const vecB = params.swapCrossOrder ? params.vecR : params.vecF;
  const labelA: 'r' | 'F' = params.swapCrossOrder ? 'F' : 'r';
  const labelB: 'F' | 'r' = params.swapCrossOrder ? 'r' : 'F';

  const magA = vec3Mag(vecA);
  const magB = vec3Mag(vecB);
  const dotAB = vec3Dot(vecA, vecB);
  const cross = vec3Cross(vecA, vecB);
  const crossMag = vec3Mag(cross);

  let thetaRad = 0;
  if (magA > 1e-6 && magB > 1e-6) {
    const cosT = Math.max(-1, Math.min(1, dotAB / (magA * magB)));
    thetaRad = Math.acos(cosT);
  }
  const thetaDeg = radToDeg(thetaRad);
  const unitNormal: Vec3 =
    crossMag > 1e-6
      ? { x: cross.x / crossMag, y: cross.y / crossMag, z: cross.z / crossMag }
      : { x: 0, y: 0, z: 0 };

  const dotCrossA = vec3Dot(cross, vecA);
  const dotCrossB = vec3Dot(cross, vecB);
  const isCollinear = crossMag < 0.05;

  // Determine dominant axis description for right-hand rule readout
  let rhrSummary = 'Vectors are collinear (θ = 0° or 180°) ⇒ |τ| = 0';
  if (!isCollinear) {
    const ax = Math.abs(unitNormal.x);
    const ay = Math.abs(unitNormal.y);
    const az = Math.abs(unitNormal.z);
    if (az >= ax && az >= ay) {
      rhrSummary =
        unitNormal.z > 0
          ? `Curl right fingers ${labelA} → ${labelB}: thumb points +ẑ (+k̂, out of xy-plane)`
          : `Curl right fingers ${labelA} → ${labelB}: thumb points -ẑ (-k̂, into xy-plane)`;
    } else if (ay >= ax && ay >= az) {
      rhrSummary =
        unitNormal.y > 0
          ? `Curl right fingers ${labelA} → ${labelB}: thumb points +ŷ (+ĵ, upward normal)`
          : `Curl right fingers ${labelA} → ${labelB}: thumb points -ŷ (-ĵ, downward normal)`;
    } else {
      rhrSummary =
        unitNormal.x > 0
          ? `Curl right fingers ${labelA} → ${labelB}: thumb points +x̂ (+î, right normal)`
          : `Curl right fingers ${labelA} → ${labelB}: thumb points -x̂ (-î, left normal)`;
    }
  }

  return {
    vecA,
    vecB,
    labelA,
    labelB,
    swapped: params.swapCrossOrder,
    magA,
    magB,
    dotAB,
    thetaDeg,
    thetaRad,
    cross,
    crossMag,
    parallelogramArea: crossMag,
    unitNormal,
    dotCrossA,
    dotCrossB,
    rhrSummary,
    isCollinear,
  };
}

export function evaluateBalanceChallenge(params: Torque53Params): BalanceChallengeEvaluation {
  const beamWeightN = params.beamMassKg * GRAVITY_MS2;
  const load1WeightN = params.load1MassKg * GRAVITY_MS2;

  const rawForces = [
    {
      id: 'W_beam',
      label: 'M_beam·g',
      color: '#fbbf24',
      positionM: BEAM_LENGTH_M / 2,
      magnitudeN: beamWeightN,
      angleDeg: -90,
    },
    {
      id: 'W_load1',
      label: 'm₁g',
      color: '#38bdf8',
      positionM: params.load1PosM,
      magnitudeN: load1WeightN,
      angleDeg: -90,
    },
    {
      id: 'F_counter',
      label: 'F_app',
      color: '#34d399',
      positionM: params.counterPosM,
      magnitudeN: params.counterForceN,
      angleDeg: params.counterAngleDeg,
    },
  ];

  const forces = rawForces.map((f) => evaluateSingleBeamForce(f, params.balancePivotM));
  const netTorqueZNm = forces.reduce((acc, f) => acc + f.torqueZNm, 0);
  const netTorqueMagNm = Math.abs(netTorqueZNm);
  const isBalanced = netTorqueMagNm < 0.8;
  const dir = classifyTorqueDirection(netTorqueZNm);

  // Visual tilt angle proportional to net torque, capped at ±14 deg
  const tiltAngleDeg = isBalanced
    ? 0
    : Math.max(-14, Math.min(14, (netTorqueZNm / 80) * 14));

  // Solve for required F_counter to achieve sum(tau) = 0 at current counterPosM & counterAngleDeg
  const otherTorqueNm = forces[0].torqueZNm + forces[1].torqueZNm;
  const rCounter = params.counterPosM - params.balancePivotM;
  const sinCounter = Math.sin(degToRad(params.counterAngleDeg));
  const denom = rCounter * sinCounter;

  let requiredCounterForceN: number | null = null;
  let requiredCounterDirectionHint = '';

  if (Math.abs(denom) < 1e-4) {
    requiredCounterForceN = null;
    requiredCounterDirectionHint =
      Math.abs(rCounter) < 1e-4
        ? 'Move F_app away from the fulcrum (r = 0 gives zero torque).'
        : 'Angle θ = 0° or 180° is radial (F_⊥ = 0); tilt F_app away from the beam.';
  } else {
    const rawRequired = -otherTorqueNm / denom;
    if (rawRequired < 0) {
      requiredCounterForceN = null;
      requiredCounterDirectionHint =
        'Flip F_app angle (up vs down) or move to the opposite side of the fulcrum to oppose net gravity torque.';
    } else {
      requiredCounterForceN = rawRequired;
      requiredCounterDirectionHint = `Set F_app = ${rawRequired.toFixed(1)} N at x = ${params.counterPosM.toFixed(2)} m, θ = ${params.counterAngleDeg}° for Στ = 0.`;
    }
  }

  return {
    pivotM: params.balancePivotM,
    beamWeightN,
    load1WeightN,
    counterForceN: params.counterForceN,
    counterAngleDeg: params.counterAngleDeg,
    forces,
    netTorqueZNm,
    netTorqueMagNm,
    isBalanced,
    tiltAngleDeg,
    directionLabel: dir.label,
    directionShort: dir.short,
    requiredCounterForceN,
    requiredCounterDirectionHint,
  };
}

export function evaluateTorque53(params: Torque53Params): Torque53Evaluation {
  const leverArm = evaluateLeverArm(params);
  const forceDiagram = evaluateForceDiagram(params);
  const cross3D = evaluateCrossProduct3D(params);
  const balance = evaluateBalanceChallenge(params);

  let activeTorqueMagNm = leverArm.torqueMagNm;
  let activeTorqueSignedNm = leverArm.torqueZNm;
  let activeLeverArmM = leverArm.leverArmM;
  let activeFPerpMagN = leverArm.fPerpMagN;
  let activeDirectionShort: string = leverArm.directionShort;

  if (params.mode === 'force_diagram') {
    activeTorqueMagNm = forceDiagram.netTorqueMagNm;
    activeTorqueSignedNm = forceDiagram.netTorqueZNm;
    activeLeverArmM = forceDiagram.forces[1]?.leverArmM ?? 0;
    activeFPerpMagN = Math.abs(forceDiagram.netFyN);
    activeDirectionShort = forceDiagram.directionShort;
  } else if (params.mode === 'cross_product_3d') {
    activeTorqueMagNm = cross3D.crossMag;
    activeTorqueSignedNm = cross3D.cross.z;
    activeLeverArmM = cross3D.magA * Math.sin(cross3D.thetaRad);
    activeFPerpMagN = cross3D.magB * Math.sin(cross3D.thetaRad);
    activeDirectionShort = cross3D.isCollinear
      ? 'Zero'
      : `(${cross3D.unitNormal.x.toFixed(1)}, ${cross3D.unitNormal.y.toFixed(1)}, ${cross3D.unitNormal.z.toFixed(1)})`;
  } else if (params.mode === 'balance_challenge') {
    activeTorqueMagNm = balance.netTorqueMagNm;
    activeTorqueSignedNm = balance.netTorqueZNm;
    activeLeverArmM = balance.forces[2]?.leverArmM ?? 0;
    activeFPerpMagN = Math.abs(balance.forces[2]?.fPerpSignedN ?? 0);
    activeDirectionShort = balance.isBalanced ? 'Balanced' : balance.directionShort;
  }

  return {
    mode: params.mode,
    leverArm,
    forceDiagram,
    cross3D,
    balance,
    activeTorqueMagNm,
    activeTorqueSignedNm,
    activeLeverArmM,
    activeFPerpMagN,
    activeDirectionShort,
  };
}

// ============================================================================
// AP Physics C: Mechanics Topic 5.3 Suggested Skills Builders (1.A, 2.B, 2.C, 3.C)
// ============================================================================

export interface Skill1ARow {
  forceLabel: string;
  color: string;
  rText: string;
  thetaText: string;
  leverArmText: string;
  fPerpText: string;
  torqueText: string;
  senseText: string;
}

export function buildSkill1ADiagramTable(ev: Torque53Evaluation): Skill1ARow[] {
  if (ev.mode === 'lever_arm') {
    const la = ev.leverArm;
    return [
      {
        forceLabel: 'F (applied)',
        color: '#34d399',
        rText: `${la.radiusM.toFixed(2)} m`,
        thetaText: `${la.angleDeg.toFixed(0)}°`,
        leverArmText: `${la.leverArmM.toFixed(2)} m`,
        fPerpText: `${la.fPerpSignedN.toFixed(1)} N`,
        torqueText: `${la.torqueZNm >= 0 ? '+' : ''}${la.torqueZNm.toFixed(1)} N·m`,
        senseText: la.directionShort,
      },
      {
        forceLabel: 'F_∥ (radial)',
        color: '#94a3b8',
        rText: `${la.radiusM.toFixed(2)} m`,
        thetaText: '0° / 180°',
        leverArmText: '0.00 m',
        fPerpText: '0.0 N',
        torqueText: '0.0 N·m',
        senseText: 'Zero',
      },
    ];
  }

  if (ev.mode === 'force_diagram') {
    return ev.forceDiagram.forces.map((f) => ({
      forceLabel: f.label,
      color: f.color,
      rText: `${f.rSignedM >= 0 ? '+' : ''}${f.rSignedM.toFixed(2)} m`,
      thetaText: `${f.thetaFromRDeg.toFixed(0)}°`,
      leverArmText: `${f.leverArmM.toFixed(2)} m`,
      fPerpText: `${f.fPerpSignedN >= 0 ? '+' : ''}${f.fPerpSignedN.toFixed(1)} N`,
      torqueText: `${f.torqueZNm >= 0 ? '+' : ''}${f.torqueZNm.toFixed(1)} N·m`,
      senseText: f.directionShort,
    }));
  }

  if (ev.mode === 'cross_product_3d') {
    const c = ev.cross3D;
    return [
      {
        forceLabel: c.labelA,
        color: '#38bdf8',
        rText: `(${c.vecA.x.toFixed(1)}, ${c.vecA.y.toFixed(1)}, ${c.vecA.z.toFixed(1)})`,
        thetaText: '—',
        leverArmText: `|${c.labelA}|=${c.magA.toFixed(2)}`,
        fPerpText: '—',
        torqueText: 'Operand 1',
        senseText: 'In Plane',
      },
      {
        forceLabel: c.labelB,
        color: '#34d399',
        rText: `(${c.vecB.x.toFixed(1)}, ${c.vecB.y.toFixed(1)}, ${c.vecB.z.toFixed(1)})`,
        thetaText: `${c.thetaDeg.toFixed(1)}°`,
        leverArmText: `r_⊥=${(c.magA * Math.sin(c.thetaRad)).toFixed(2)}`,
        fPerpText: `F_⊥=${(c.magB * Math.sin(c.thetaRad)).toFixed(2)}`,
        torqueText: 'Operand 2',
        senseText: 'In Plane',
      },
      {
        forceLabel: `${c.labelA} × ${c.labelB}`,
        color: '#f59e0b',
        rText: `(${c.cross.x.toFixed(1)}, ${c.cross.y.toFixed(1)}, ${c.cross.z.toFixed(1)})`,
        thetaText: '90° to both',
        leverArmText: `Area=${c.parallelogramArea.toFixed(1)}`,
        fPerpText: 'τ·r = 0',
        torqueText: `${c.crossMag.toFixed(2)} N·m`,
        senseText: 'Normal',
      },
    ];
  }

  return ev.balance.forces.map((f) => ({
    forceLabel: f.label,
    color: f.color,
    rText: `${f.rSignedM >= 0 ? '+' : ''}${f.rSignedM.toFixed(2)} m`,
    thetaText: `${f.thetaFromRDeg.toFixed(0)}°`,
    leverArmText: `${f.leverArmM.toFixed(2)} m`,
    fPerpText: `${f.fPerpSignedN >= 0 ? '+' : ''}${f.fPerpSignedN.toFixed(1)} N`,
    torqueText: `${f.torqueZNm >= 0 ? '+' : ''}${f.torqueZNm.toFixed(1)} N·m`,
    senseText: f.directionShort,
  }));
}

export interface Skill2BStep {
  stepTitle: string;
  formula: string;
  substitution: string;
  result: string;
}

export function buildSkill2BPathway(ev: Torque53Evaluation): Skill2BStep[] {
  if (ev.mode === 'lever_arm') {
    const la = ev.leverArm;
    return [
      {
        stepTitle: 'Method 1 (EK 5.3.A.1): Perpendicular Force',
        formula: 'F_⊥ = F · sin(θ)',
        substitution: `${la.forceN.toFixed(1)} N · sin(${la.angleDeg.toFixed(0)}°)`,
        result: `${la.fPerpSignedN.toFixed(2)} N`,
      },
      {
        stepTitle: 'Method 2 (EK 5.3.A.2): Lever Arm Distance',
        formula: 'r_⊥ = r · |sin(θ)|',
        substitution: `${la.radiusM.toFixed(2)} m · |sin(${la.angleDeg.toFixed(0)}°)|`,
        result: `${la.leverArmM.toFixed(3)} m`,
      },
      {
        stepTitle: 'Compute Torque Magnitude & Sense (EK 5.3.B.2)',
        formula: 'τ = r · F_⊥ = ± r_⊥ · F',
        substitution: `(${la.radiusM.toFixed(2)} m)(${la.fPerpSignedN.toFixed(2)} N)`,
        result: `${la.torqueZNm >= 0 ? '+' : ''}${la.torqueZNm.toFixed(2)} N·m (${la.directionShort})`,
      },
    ];
  }

  if (ev.mode === 'force_diagram') {
    const fd = ev.forceDiagram;
    const sumTerms = fd.forces
      .map((f) => `${f.torqueZNm >= 0 ? '+' : ''}${f.torqueZNm.toFixed(1)}`)
      .join(' ');
    return [
      {
        stepTitle: 'Step 1: Displacement from Chosen Pivot',
        formula: 'r_i = x_i − x_pivot',
        substitution: `x_pivot = ${fd.pivotPositionM.toFixed(2)} m along 4.0 m bar`,
        result: fd.forces.map((f) => `${f.label}: ${f.rSignedM.toFixed(2)} m`).join(' | '),
      },
      {
        stepTitle: 'Step 2: Individual Torques τ_i = r_i · F_{i,y}',
        formula: 'τ_i = (x_i − x_pivot) · F_i sin(φ_i)',
        substitution: fd.forces
          .map((f) => `${f.label}: ${f.torqueZNm.toFixed(1)} N·m`)
          .join(', '),
        result: `ΣF = ${fd.netForceMagN.toFixed(1)} N`,
      },
      {
        stepTitle: 'Step 3: Net Torque About Pivot',
        formula: 'τ_net = τ₁ + τ₂ + τ₃',
        substitution: `${sumTerms} N·m`,
        result: `${fd.netTorqueZNm >= 0 ? '+' : ''}${fd.netTorqueZNm.toFixed(2)} N·m (${fd.directionShort})`,
      },
    ];
  }

  if (ev.mode === 'cross_product_3d') {
    const c = ev.cross3D;
    return [
      {
        stepTitle: `Step 1: Determinant Components (${c.labelA} × ${c.labelB})`,
        formula: 'τ_x = A_y B_z − A_z B_y,  τ_y = A_z B_x − A_x B_z,  τ_z = A_x B_y − A_y B_x',
        substitution: `(${c.vecA.y.toFixed(1)}·${c.vecB.z.toFixed(1)}−${c.vecA.z.toFixed(1)}·${c.vecB.y.toFixed(1)}, …)`,
        result: `(${c.cross.x.toFixed(2)}, ${c.cross.y.toFixed(2)}, ${c.cross.z.toFixed(2)}) N·m`,
      },
      {
        stepTitle: 'Step 2: Magnitude Check |A × B| = A·B·sin(θ)',
        formula: '|τ| = |A| · |B| · sin(θ)',
        substitution: `(${c.magA.toFixed(2)})(${c.magB.toFixed(2)}) sin(${c.thetaDeg.toFixed(1)}°)`,
        result: `${c.crossMag.toFixed(2)} N·m`,
      },
      {
        stepTitle: 'Step 3: Orthogonality Proof (EK 5.3.B.2.ii)',
        formula: 'τ · A = 0  and  τ · B = 0',
        substitution: `τ·${c.labelA} = ${c.dotCrossA.toFixed(3)},  τ·${c.labelB} = ${c.dotCrossB.toFixed(3)}`,
        result: 'Normal to (r, F) plane',
      },
    ];
  }

  const b = ev.balance;
  return [
    {
      stepTitle: 'Step 1: Gravity Torques About Fulcrum',
      formula: 'τ_grav = r_beam(-Mg) + r_1(-m₁g)',
      substitution: `(${b.forces[0].torqueZNm.toFixed(1)}) + (${b.forces[1].torqueZNm.toFixed(1)}) N·m`,
      result: `${(b.forces[0].torqueZNm + b.forces[1].torqueZNm).toFixed(2)} N·m`,
    },
    {
      stepTitle: 'Step 2: Applied Counter-Force Torque',
      formula: 'τ_app = (x_app − x_pivot) · F_app sin(φ)',
      substitution: `(${b.forces[2].rSignedM.toFixed(2)} m)(${b.forces[2].fPerpSignedN.toFixed(1)} N)`,
      result: `${b.forces[2].torqueZNm >= 0 ? '+' : ''}${b.forces[2].torqueZNm.toFixed(2)} N·m`,
    },
    {
      stepTitle: 'Step 3: Solve Στ = 0 for Required F_app',
      formula: 'F_req = −τ_grav / [(x_app − x_pivot)·sin(φ)]',
      substitution: b.requiredCounterDirectionHint,
      result:
        b.requiredCounterForceN !== null
          ? `${b.requiredCounterForceN.toFixed(2)} N`
          : 'Adjust position/angle',
    },
  ];
}

export interface Skill2CComparisonItem {
  scenario: string;
  parameterChange: string;
  torqueNm: number;
  ratioText: string;
  insight: string;
}

export function buildSkill2CComparisons(ev: Torque53Evaluation): Skill2CComparisonItem[] {
  if (ev.mode === 'lever_arm') {
    const la = ev.leverArm;
    const baseMax = la.radiusM * la.forceN; // at 90 deg
    const at30 = baseMax * Math.sin(degToRad(30));
    const halfR = 0.5 * la.radiusM * la.forceN * la.absSinTheta;
    const radial = 0;

    return [
      {
        scenario: 'Current Wrench Setup',
        parameterChange: `r=${la.radiusM.toFixed(2)} m, θ=${la.angleDeg.toFixed(0)}°`,
        torqueNm: la.torqueMagNm,
        ratioText: baseMax > 1e-4 ? `${((la.torqueMagNm / baseMax) * 100).toFixed(0)}% of max` : '—',
        insight: `r_⊥ = ${la.leverArmM.toFixed(2)} m`,
      },
      {
        scenario: 'Optimal Perpendicular Pull',
        parameterChange: `Same r & F, θ = 90°`,
        torqueNm: baseMax,
        ratioText: '100% (Max)',
        insight: 'Entire force is F_⊥; lever arm = full r.',
      },
      {
        scenario: 'Shallow Angle (θ = 30°)',
        parameterChange: `Same r & F, θ = 30°`,
        torqueNm: at30,
        ratioText: '50% of max',
        insight: 'sin(30°) = 0.5 halves both F_⊥ and r_⊥.',
      },
      {
        scenario: 'Halfway Grip (r / 2)',
        parameterChange: `r = ${(la.radiusM / 2).toFixed(2)} m, same θ`,
        torqueNm: halfR,
        ratioText: '0.50× current',
        insight: 'Torque scales linearly with distance r.',
      },
      {
        scenario: 'Radial Pull (θ = 0° or 180°)',
        parameterChange: 'Line of action hits pivot',
        torqueNm: radial,
        ratioText: '0%',
        insight: 'r_⊥ = 0 and F_⊥ = 0 ⇒ zero torque.',
      },
    ];
  }

  if (ev.mode === 'force_diagram') {
    const fd = ev.forceDiagram;
    const maxMag = Math.max(0.01, ...fd.forces.map((f) => Math.abs(f.torqueZNm)));
    return fd.forces.map((f) => ({
      scenario: `Force ${f.label} at x = ${f.positionM.toFixed(2)} m`,
      parameterChange: `|r|=${f.rMagM.toFixed(2)} m, F=${f.magnitudeN.toFixed(0)} N`,
      torqueNm: Math.abs(f.torqueZNm),
      ratioText: `${((Math.abs(f.torqueZNm) / maxMag) * 100).toFixed(0)}% of peak`,
      insight: `${f.directionShort} • lever arm r_⊥ = ${f.leverArmM.toFixed(2)} m`,
    }));
  }

  if (ev.mode === 'cross_product_3d') {
    const c = ev.cross3D;
    const maxProd = c.magA * c.magB;
    return [
      {
        scenario: 'r × F (Standard Torque)',
        parameterChange: `θ = ${c.thetaDeg.toFixed(1)}°`,
        torqueNm: c.crossMag,
        ratioText: maxProd > 1e-4 ? `${((c.crossMag / maxProd) * 100).toFixed(0)}% of |r||F|` : '0%',
        insight: c.swapped ? 'Currently showing F × r (reversed!)' : 'Standard physical torque vector.',
      },
      {
        scenario: 'F × r (Swapped Order)',
        parameterChange: 'Anticommutative flip',
        torqueNm: c.crossMag,
        ratioText: 'Same |τ|, −direction',
        insight: 'Same magnitude, exact opposite normal vector (−n̂).',
      },
      {
        scenario: 'Orthogonal Pair (θ = 90°)',
        parameterChange: `Same |r|, |F| at 90°`,
        torqueNm: maxProd,
        ratioText: '100% max area',
        insight: 'Parallelogram becomes a rectangle of max area.',
      },
    ];
  }

  const b = ev.balance;
  return b.forces.map((f) => ({
    scenario: f.label,
    parameterChange: `x = ${f.positionM.toFixed(2)} m (r = ${f.rSignedM.toFixed(2)} m)`,
    torqueNm: Math.abs(f.torqueZNm),
    ratioText: f.directionShort,
    insight: `${f.torqueZNm >= 0 ? '+' : ''}${f.torqueZNm.toFixed(1)} N·m about x=${b.pivotM.toFixed(2)} m`,
  }));
}

export interface Skill3CClaimCard {
  id: string;
  ekRef: string;
  claim: string;
  correctVerdict: 'supported' | 'refuted';
  evidence: string;
  preset: Partial<Torque53Params>;
}

export const SKILL_3C_CLAIMS: Skill3CClaimCard[] = [
  {
    id: 'claim-radial-zero',
    ekRef: 'EK 5.3.A.1',
    claim: 'A 90 N force pulling straight outward along the wrench handle (θ = 0°) produces a large torque because F is large.',
    correctVerdict: 'refuted',
    evidence:
      'Refuted by EK 5.3.A.1 & 5.3.A.2: Only F_⊥ = F sin(θ) produces torque. At θ = 0°, F_⊥ = 0 N and the line of action passes through the pivot (r_⊥ = 0 m), so τ = 0 N·m regardless of F.',
    preset: {
      mode: 'lever_arm',
      wrenchRadiusM: 2.0,
      wrenchForceN: 90,
      wrenchAngleDeg: 0,
      wrenchRotationDeg: 0,
    },
  },
  {
    id: 'claim-couple-fbd',
    ekRef: 'EK 5.3.B.1.ii',
    claim: 'Two equal and opposite forces (ΣF = 0) applied at opposite ends of a rigid beam can still produce a large net torque.',
    correctVerdict: 'supported',
    evidence:
      'Supported by EK 5.3.B.1.ii: A point-mass FBD shows ΣF = 0, but an extended rigid Force Diagram tracks application locations. Equal opposite forces separated by distance d form a couple with τ_net = F·d ≠ 0.',
    preset: {
      mode: 'force_diagram',
      pivotPositionM: 2.0,
      showPointMassFbd: true,
      beamForces: [
        { id: 'F1', label: 'F₁', color: '#38bdf8', positionM: 0.5, magnitudeN: 45, angleDeg: 90 },
        { id: 'F2', label: 'F₂', color: '#34d399', positionM: 3.5, magnitudeN: 45, angleDeg: -90 },
        { id: 'F3', label: 'F₃', color: '#fb7185', positionM: 2.0, magnitudeN: 0, angleDeg: -90 },
      ],
    },
  },
  {
    id: 'claim-normal-plane',
    ekRef: 'EK 5.3.B.2.ii–iii',
    claim: 'The torque vector τ = r × F lies inside the same plane as r and F, pointing halfway between them.',
    correctVerdict: 'refuted',
    evidence:
      'Refuted by EK 5.3.B.2.ii–iii: The cross product τ = r × F is strictly perpendicular to BOTH r and F (τ·r = 0 and τ·F = 0), normal to their plane along the right-hand rule thumb direction.',
    preset: {
      mode: 'cross_product_3d',
      vecR: { x: 2.0, y: 0.0, z: 0.0 },
      vecF: { x: 0.8, y: 2.0, z: 0.0 },
      swapCrossOrder: false,
    },
  },
  {
    id: 'claim-pivot-dependence',
    ekRef: 'EK 5.3.B.2',
    claim: 'Changing the chosen pivot point on a rigid beam changes the individual torque values exerted by the same forces.',
    correctVerdict: 'supported',
    evidence:
      'Supported by EK 5.3.B.2: Torque τ = r × F is defined about a chosen pivot point. Moving x_pivot alters each displacement r_i = x_i − x_pivot and lever arm r_⊥, changing individual torques.',
    preset: {
      mode: 'force_diagram',
      pivotPositionM: 0.0,
      showPointMassFbd: false,
      beamForces: [
        { id: 'F1', label: 'F₁', color: '#38bdf8', positionM: 1.0, magnitudeN: 40, angleDeg: -90 },
        { id: 'F2', label: 'F₂', color: '#34d399', positionM: 2.5, magnitudeN: 40, angleDeg: 90 },
        { id: 'F3', label: 'F₃', color: '#fb7185', positionM: 3.6, magnitudeN: 25, angleDeg: -90 },
      ],
    },
  },
];

export interface QuickCheckQuestion {
  id: string;
  skill: '1.A' | '2.B' | '2.C';
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const TOPIC_53_QUICK_CHECKS: QuickCheckQuestion[] = [
  {
    id: 'qc-1a-fbd',
    skill: '1.A',
    prompt:
      'What essential information does a rigid-body Force Diagram include that a point-particle Free-Body Diagram omits (EK 5.3.B.1.ii)?',
    choices: [
      'The mass of the object written inside the dot',
      'The exact point of application of each force relative to the pivot axis',
      'Only forces that point vertically downward',
      'The velocity vector of the center of mass',
    ],
    correctIndex: 1,
    explanation:
      'EK 5.3.B.1.ii: Force diagrams depict both relative magnitude/direction AND the exact location where each force acts on the extended rigid system.',
  },
  {
    id: 'qc-2b-calc',
    skill: '2.B',
    prompt:
      'A 50 N force pulls on a wrench at r = 0.40 m from a bolt at θ = 30° from the handle. What is the torque magnitude?',
    choices: ['20.0 N·m', '17.3 N·m', '10.0 N·m', '0.0 N·m'],
    correctIndex: 2,
    explanation:
      'τ = r·F·sin(θ) = (0.40 m)(50 N) sin(30°) = 20 × 0.5 = 10.0 N·m (lever arm r_⊥ = 0.20 m, F_⊥ = 25 N).',
  },
  {
    id: 'qc-2c-compare',
    skill: '2.C',
    prompt:
      'Force A (20 N) acts perpendicular at r = 2.0 m. Force B (40 N) acts at θ = 30° at r = 2.0 m. Compare their torque magnitudes.',
    choices: [
      'τ_A > τ_B because 90° always beats 30°',
      'τ_B > τ_A because Force B is twice as large',
      'τ_A = τ_B = 40 N·m because both have F_⊥ = 20 N at r = 2.0 m',
      'τ_B = 0 because it is not perpendicular',
    ],
    correctIndex: 2,
    explanation:
      'τ_A = (2.0 m)(20 N)sin(90°) = 40 N·m and τ_B = (2.0 m)(40 N)sin(30°) = (2.0 m)(20 N) = 40 N·m.',
  },
];
