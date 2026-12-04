// Pure physics & AP Physics C: Mechanics CED Topic 5.6 calculations
// Topic 5.6: Newton's Second Law in Rotational Form
// LO 5.6.A, EK 5.6.A.1, EK 5.6.A.2 (α_sys = Στ / I_sys), EK 5.6.A.3 (independent linear + rotational analyses)

export type RotDyn56Mode =
  | 'torque_inertia_lab'
  | 'massive_pulley_atwood'
  | 'rolling_incline'
  | 'pivoted_falling_rod';

export type RotDyn56SkillTab = '1B' | '2A' | '2D' | '3A' | '3C';

export type RotorShapeId = 'solid_disk' | 'thin_hoop' | 'thin_rod' | 'sliding_collars';
export type PulleyShapeId = 'solid_disk' | 'thin_hoop' | 'spoked_wheel' | 'massless';
export type RollingShapeId = 'solid_sphere' | 'solid_cylinder' | 'hollow_sphere' | 'thin_hoop';

export interface RecordedTrialPoint {
  id: string;
  netTorqueNm: number;
  inertiaKgM2: number;
  invInertia: number;
  alphaRadS2: number;
  label: string;
}

export interface RotDyn56Params {
  mode: RotDyn56Mode;
  isPlaying: boolean;

  // Mode 1: α = Στ / I Lab (EK 5.6.A.1 & 5.6.A.2)
  rotorShape: RotorShapeId;
  rotorMassKg: number;
  rotorRadiusM: number;
  collarOffsetM: number;
  appliedForceN: number;
  appliedRadiusM: number;
  frictionTorqueNm: number;
  initialOmegaRadS: number;

  // Mode 2: Massive Pulley Atwood (EK 5.6.A.3)
  pulleyShape: PulleyShapeId;
  pulleyMassKg: number;
  pulleyRadiusM: number;
  mass1Kg: number; // Left hanging mass
  mass2Kg: number; // Right hanging mass

  // Mode 3: Rolling Incline Race (EK 5.6.A.3)
  rollingShape: RollingShapeId;
  rollingMassKg: number;
  rollingRadiusM: number;
  inclineAngleDeg: number;
  staticMuS: number;

  // Mode 4: Pivoted Falling Rod (EK 5.6.A.3)
  rodMassKg: number;
  rodLengthM: number;
  tipMassKg: number;
  releaseAngleDeg: number; // 0 = horizontal, +60 = raised above horizontal

  // Shared visual guides
  showForceVectors: boolean;
  showTorqueArcs: boolean;
  showFbdDecomposition: boolean;
}

export const GRAVITY_MPS2 = 9.8;

export const DEFAULT_ROTDYN56_PARAMS: RotDyn56Params = {
  mode: 'torque_inertia_lab',
  isPlaying: false,

  // Mode 1 default: Solid disk with clear positive α = +6.0 rad/s²
  rotorShape: 'solid_disk',
  rotorMassKg: 4.0,
  rotorRadiusM: 1.0,
  collarOffsetM: 0.75,
  appliedForceN: 16.0,
  appliedRadiusM: 1.0,
  frictionTorqueNm: 4.0,
  initialOmegaRadS: 0.0,

  // Mode 2 default: Classic massive pulley Atwood showing T₂ > T₁
  pulleyShape: 'solid_disk',
  pulleyMassKg: 4.0,
  pulleyRadiusM: 0.5,
  mass1Kg: 2.0,
  mass2Kg: 5.0,

  // Mode 3 default: Solid cylinder rolling cleanly down 30° ramp
  rollingShape: 'solid_cylinder',
  rollingMassKg: 4.0,
  rollingRadiusM: 0.45,
  inclineAngleDeg: 30,
  staticMuS: 0.45,

  // Mode 4 default: Horizontal uniform rod (famous a_tip = 1.5g > g!)
  rodMassKg: 3.0,
  rodLengthM: 2.4,
  tipMassKg: 0.0,
  releaseAngleDeg: 0,

  showForceVectors: true,
  showTorqueArcs: true,
  showFbdDecomposition: true,
};

export interface TorqueInertiaResult {
  shapeLabel: string;
  inertiaFormula: string;
  inertiaKgM2: number;
  appliedTorqueNm: number;
  effectiveFrictionTorqueNm: number;
  netTorqueNm: number;
  alphaRadS2: number;
  omegaAt3sRadS: number;
  deltaTheta3sRad: number;
  isChangingOmega: boolean;
  directionLabel: string;
  curveOmegaVsT: Array<{ t: number; omega: number }>;
  curveAlphaVsTau: Array<{ tau: number; alpha: number }>;
  curveAlphaVsInvI: Array<{ invI: number; alpha: number }>;
}

export interface AtwoodPulleyResult {
  pulleyShapeFactorC: number;
  pulleyShapeLabel: string;
  pulleyInertiaKgM2: number;
  effectivePulleyMassKg: number; // I / R²
  totalEffectiveMassKg: number; // m1 + m2 + I/R²
  linearAccelMps2: number; // + means m2 descends (CW pulley, -z)
  pulleyAlphaRadS2: number; // signed: CCW positive, CW negative
  tension1N: number; // left string tension
  tension2N: number; // right string tension
  tensionDiffN: number; // T2 - T1
  netPulleyTorqueNm: number; // (T1 - T2)R signed CCW+
  idealAccelMps2: number; // if pulley were massless
  accelReductionPct: number;
  curveVelocityVsT: Array<{ t: number; v: number; omega: number }>;
}

export interface RollingInclineResult {
  shapeFactorC: number; // I_cm / (M R²)
  shapeLabel: string;
  inertiaCmKgM2: number;
  gravityParallelN: number; // Mg sin θ
  normalForceN: number; // Mg cos θ
  requiredFrictionN: number; // c/(1+c) Mg sin θ
  maxStaticFrictionN: number; // μ_s Mg cos θ
  minMuForNoSlip: number; // c/(1+c) tan θ
  isSlipping: boolean;
  actualFrictionN: number;
  linearAccelMps2: number; // down the incline
  alphaRadS2: number; // CW rolling magnitude (a/R if no slip)
  blockFrictionlessAccelMps2: number; // g sin θ
  timeDown4mS: number;
  curveMotionVsT: Array<{ t: number; vCm: number; rOmega: number }>;
}

export interface PivotedRodResult {
  inertiaHingeKgM2: number; // (1/3)ML² + m_tip L²
  rodWeightN: number;
  tipWeightN: number;
  torqueRodNm: number; // CW negative when pointing right
  torqueTipNm: number;
  netTorqueHingeNm: number; // signed CCW+ (negative = falling CW)
  alphaRadS2: number; // signed CCW+
  alphaMagRadS2: number;
  cmTangentialAccelMps2: number;
  tipTangentialAccelMps2: number;
  tipAccelInGs: number; // a_tip / g (1.50g for horizontal uniform rod!)
  exceedsFreeFallG: boolean;
  hingeReactionX_N: number;
  hingeReactionY_N: number;
  hingeMagN: number;
  curveAlphaVsAngle: Array<{ angleDeg: number; alphaMag: number; tipGs: number }>;
}

export interface RotDyn56Result {
  torqueLab: TorqueInertiaResult;
  atwood: AtwoodPulleyResult;
  rolling: RollingInclineResult;
  rod: PivotedRodResult;
  activeNetTorqueNm: number;
  activeInertiaKgM2: number;
  activeAlphaRadS2: number;
  activeLinearAccelMps2: number | null;
  activeStateLabel: string;
}

export function cleanZero(v: number, eps = 0.005): number {
  return Math.abs(v) < eps ? 0 : v;
}

export function getPulleyShapeFactor(shape: PulleyShapeId): { c: number; label: string } {
  switch (shape) {
    case 'solid_disk':
      return { c: 0.5, label: 'Solid Disk (½MR²)' };
    case 'thin_hoop':
      return { c: 1.0, label: 'Thin Hoop (MR²)' };
    case 'spoked_wheel':
      return { c: 0.75, label: 'Spoked Wheel (¾MR²)' };
    case 'massless':
      return { c: 0.0, label: 'Ideal Massless (I = 0)' };
  }
}

export function getRollingShapeFactor(shape: RollingShapeId): { c: number; label: string } {
  switch (shape) {
    case 'solid_sphere':
      return { c: 0.4, label: 'Solid Sphere (⅖MR²)' };
    case 'solid_cylinder':
      return { c: 0.5, label: 'Solid Cylinder (½MR²)' };
    case 'hollow_sphere':
      return { c: 2 / 3, label: 'Hollow Sphere (⅔MR²)' };
    case 'thin_hoop':
      return { c: 1.0, label: 'Thin Hoop (MR²)' };
  }
}

export function evaluateTorqueInertiaLab(p: RotDyn56Params): TorqueInertiaResult {
  const M = Math.max(0.5, p.rotorMassKg);
  const R = Math.max(0.3, p.rotorRadiusM);
  let inertiaKgM2 = 0.5 * M * R * R;
  let shapeLabel = 'Solid Disk';
  let inertiaFormula = 'I = ½MR²';

  if (p.rotorShape === 'thin_hoop') {
    inertiaKgM2 = M * R * R;
    shapeLabel = 'Thin Hoop';
    inertiaFormula = 'I = MR²';
  } else if (p.rotorShape === 'thin_rod') {
    const L = 2 * R;
    inertiaKgM2 = (1 / 12) * M * L * L;
    shapeLabel = 'Uniform Bar (CM)';
    inertiaFormula = 'I = (1/12)ML²';
  } else if (p.rotorShape === 'sliding_collars') {
    const hubI = 0.25 * (M * 0.4) * R * R;
    const collarMassEach = M * 0.3;
    const rCollar = Math.min(R, Math.max(0.15, p.collarOffsetM));
    inertiaKgM2 = hubI + 2 * collarMassEach * rCollar * rCollar;
    shapeLabel = 'Adjustable Collars';
    inertiaFormula = 'I = I_hub + 2mr²';
  }

  const appliedTorqueNm = p.appliedForceN * p.appliedRadiusM;
  const fMag = Math.max(0, p.frictionTorqueNm);

  let effectiveFrictionTorqueNm = 0;
  if (Math.abs(p.initialOmegaRadS) > 0.05) {
    effectiveFrictionTorqueNm = -Math.sign(p.initialOmegaRadS) * fMag;
  } else if (Math.abs(appliedTorqueNm) <= fMag) {
    effectiveFrictionTorqueNm = -appliedTorqueNm;
  } else {
    effectiveFrictionTorqueNm = -Math.sign(appliedTorqueNm) * fMag;
  }

  const netTorqueNm = cleanZero(appliedTorqueNm + effectiveFrictionTorqueNm, 0.01);
  const alphaRadS2 = cleanZero(netTorqueNm / inertiaKgM2, 0.001);
  const omegaAt3sRadS = p.initialOmegaRadS + alphaRadS2 * 3.0;
  const deltaTheta3sRad = p.initialOmegaRadS * 3.0 + 0.5 * alphaRadS2 * 9.0;
  const isChangingOmega = Math.abs(alphaRadS2) >= 0.02;

  const directionLabel = !isChangingOmega
    ? 'Constant ω (Στ = 0)'
    : alphaRadS2 > 0
    ? 'CCW Spin-Up (+α)'
    : 'CW Spin-Up (−α)';

  const curveOmegaVsT: Array<{ t: number; omega: number }> = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * 4.0;
    curveOmegaVsT.push({ t, omega: p.initialOmegaRadS + alphaRadS2 * t });
  }

  const curveAlphaVsTau: Array<{ tau: number; alpha: number }> = [];
  for (let tau = -30; tau <= 30; tau += 5) {
    curveAlphaVsTau.push({ tau, alpha: tau / inertiaKgM2 });
  }

  const curveAlphaVsInvI: Array<{ invI: number; alpha: number }> = [];
  for (let i = 1; i <= 10; i++) {
    const invI = i * 0.15;
    curveAlphaVsInvI.push({ invI, alpha: netTorqueNm * invI });
  }

  return {
    shapeLabel,
    inertiaFormula,
    inertiaKgM2,
    appliedTorqueNm,
    effectiveFrictionTorqueNm,
    netTorqueNm,
    alphaRadS2,
    omegaAt3sRadS,
    deltaTheta3sRad,
    isChangingOmega,
    directionLabel,
    curveOmegaVsT,
    curveAlphaVsTau,
    curveAlphaVsInvI,
  };
}

export function evaluateMassivePulleyAtwood(p: RotDyn56Params): AtwoodPulleyResult {
  const { c, label } = getPulleyShapeFactor(p.pulleyShape);
  const Mp = p.pulleyShape === 'massless' ? 0 : Math.max(0, p.pulleyMassKg);
  const R = Math.max(0.2, p.pulleyRadiusM);
  const m1 = Math.max(0.5, p.mass1Kg);
  const m2 = Math.max(0.5, p.mass2Kg);

  const pulleyInertiaKgM2 = c * Mp * R * R;
  const effectivePulleyMassKg = pulleyInertiaKgM2 / (R * R); // c * Mp
  const totalEffectiveMassKg = m1 + m2 + effectivePulleyMassKg;

  // Positive a => m2 descends, m1 ascends, pulley accelerates CW (negative z)
  const linearAccelMps2 = cleanZero(((m2 - m1) * GRAVITY_MPS2) / totalEffectiveMassKg, 0.001);
  const pulleyAlphaRadS2 = cleanZero(-linearAccelMps2 / R, 0.001);

  // Independent linear FBD equations (EK 5.6.A.3):
  // Left mass m1 accelerates UP at +a: T1 - m1*g = m1*a => T1 = m1*(g + a)
  // Right mass m2 accelerates DOWN at +a: m2*g - T2 = m2*a => T2 = m2*(g - a)
  const tension1N = m1 * (GRAVITY_MPS2 + linearAccelMps2);
  const tension2N = m2 * (GRAVITY_MPS2 - linearAccelMps2);
  const tensionDiffN = cleanZero(tension2N - tension1N, 0.001);
  // Signed CCW+ torque on pulley: +T1*R (CCW) - T2*R (CW) = (T1 - T2)R = I * alpha_z
  const netPulleyTorqueNm = cleanZero((tension1N - tension2N) * R, 0.001);

  const idealAccelMps2 = cleanZero(((m2 - m1) * GRAVITY_MPS2) / (m1 + m2), 0.001);
  const accelReductionPct =
    Math.abs(idealAccelMps2) > 0.01
      ? ((Math.abs(idealAccelMps2) - Math.abs(linearAccelMps2)) / Math.abs(idealAccelMps2)) * 100
      : 0;

  const curveVelocityVsT: Array<{ t: number; v: number; omega: number }> = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * 3.0;
    curveVelocityVsT.push({
      t,
      v: linearAccelMps2 * t,
      omega: pulleyAlphaRadS2 * t,
    });
  }

  return {
    pulleyShapeFactorC: c,
    pulleyShapeLabel: label,
    pulleyInertiaKgM2,
    effectivePulleyMassKg,
    totalEffectiveMassKg,
    linearAccelMps2,
    pulleyAlphaRadS2,
    tension1N,
    tension2N,
    tensionDiffN,
    netPulleyTorqueNm,
    idealAccelMps2,
    accelReductionPct,
    curveVelocityVsT,
  };
}

export function evaluateRollingIncline(p: RotDyn56Params): RollingInclineResult {
  const { c, label } = getRollingShapeFactor(p.rollingShape);
  const M = Math.max(0.5, p.rollingMassKg);
  const R = Math.max(0.2, p.rollingRadiusM);
  const thetaRad = (p.inclineAngleDeg * Math.PI) / 180;

  const inertiaCmKgM2 = c * M * R * R;
  const gravityParallelN = M * GRAVITY_MPS2 * Math.sin(thetaRad);
  const normalForceN = M * GRAVITY_MPS2 * Math.cos(thetaRad);

  // Rolling without slipping:
  // Linear: Mg sin θ - f_s = M a_cm
  // Rotational about CM: f_s R = I_cm α = (c M R²)(a_cm / R) => f_s = c M a_cm
  // => a_cm = g sin θ / (1 + c), f_s = (c / (1 + c)) Mg sin θ
  const requiredFrictionN = (c / (1 + c)) * gravityParallelN;
  const maxStaticFrictionN = p.staticMuS * normalForceN;
  const minMuForNoSlip = (c / (1 + c)) * Math.tan(thetaRad);

  const isSlipping = requiredFrictionN > maxStaticFrictionN + 1e-6;
  const actualFrictionN = isSlipping ? maxStaticFrictionN : requiredFrictionN;

  const linearAccelMps2 = isSlipping
    ? Math.max(0, (gravityParallelN - actualFrictionN) / M)
    : (GRAVITY_MPS2 * Math.sin(thetaRad)) / (1 + c);

  // Rotational: τ_cm = f * R => α = f R / I_cm
  const alphaRadS2 = (actualFrictionN * R) / inertiaCmKgM2;
  const blockFrictionlessAccelMps2 = GRAVITY_MPS2 * Math.sin(thetaRad);
  const timeDown4mS = linearAccelMps2 > 0.01 ? Math.sqrt((2 * 4.0) / linearAccelMps2) : 99;

  const curveMotionVsT: Array<{ t: number; vCm: number; rOmega: number }> = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * 3.0;
    curveMotionVsT.push({
      t,
      vCm: linearAccelMps2 * t,
      rOmega: alphaRadS2 * R * t,
    });
  }

  return {
    shapeFactorC: c,
    shapeLabel: label,
    inertiaCmKgM2,
    gravityParallelN,
    normalForceN,
    requiredFrictionN,
    maxStaticFrictionN,
    minMuForNoSlip,
    isSlipping,
    actualFrictionN,
    linearAccelMps2,
    alphaRadS2,
    blockFrictionlessAccelMps2,
    timeDown4mS,
    curveMotionVsT,
  };
}

export function evaluatePivotedRod(p: RotDyn56Params): PivotedRodResult {
  const M = Math.max(0.5, p.rodMassKg);
  const L = Math.max(1.0, p.rodLengthM);
  const mTip = Math.max(0, p.tipMassKg);
  const thetaRad = (p.releaseAngleDeg * Math.PI) / 180;

  const inertiaHingeKgM2 = (1 / 3) * M * L * L + mTip * L * L;
  const rodWeightN = M * GRAVITY_MPS2;
  const tipWeightN = mTip * GRAVITY_MPS2;

  // Rod extends along +x at angle θ above horizontal => gravity creates CW (-) torque
  const torqueRodNm = -rodWeightN * (L / 2) * Math.cos(thetaRad);
  const torqueTipNm = -tipWeightN * L * Math.cos(thetaRad);
  const netTorqueHingeNm = cleanZero(torqueRodNm + torqueTipNm, 0.001);

  const alphaRadS2 = cleanZero(netTorqueHingeNm / inertiaHingeKgM2, 0.001);
  const alphaMagRadS2 = Math.abs(alphaRadS2);

  // System center of mass distance from hinge
  const totalMass = M + mTip;
  const rCm = (M * (L / 2) + mTip * L) / totalMass;

  const cmTangentialAccelMps2 = alphaMagRadS2 * rCm;
  const tipTangentialAccelMps2 = alphaMagRadS2 * L;
  const tipAccelInGs = tipTangentialAccelMps2 / GRAVITY_MPS2;
  const exceedsFreeFallG = tipAccelInGs > 1.001;

  // Instantaneous release from rest (ω = 0 => a_radial = 0):
  // CM acceleration vector points perpendicular-downward to rod:
  // a_cm_x = +a_t * sin(θ), a_cm_y = -a_t * cos(θ)
  // Independent linear FBD (EK 5.6.A.3):
  // ΣFx = Hx = (M + mTip) * a_cm_x
  // ΣFy = Hy - (M + mTip)g = (M + mTip) * a_cm_y => Hy = (M + mTip) * (g - a_t * cos θ)
  const hingeReactionX_N = cleanZero(totalMass * cmTangentialAccelMps2 * Math.sin(thetaRad), 0.01);
  const hingeReactionY_N = cleanZero(
    totalMass * (GRAVITY_MPS2 - cmTangentialAccelMps2 * Math.cos(thetaRad)),
    0.01,
  );
  const hingeMagN = Math.hypot(hingeReactionX_N, hingeReactionY_N);

  const curveAlphaVsAngle: Array<{ angleDeg: number; alphaMag: number; tipGs: number }> = [];
  for (let deg = 0; deg <= 75; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const tauMag = (rodWeightN * (L / 2) + tipWeightN * L) * Math.cos(rad);
    const aMag = tauMag / inertiaHingeKgM2;
    curveAlphaVsAngle.push({
      angleDeg: deg,
      alphaMag: aMag,
      tipGs: (aMag * L) / GRAVITY_MPS2,
    });
  }

  return {
    inertiaHingeKgM2,
    rodWeightN,
    tipWeightN,
    torqueRodNm,
    torqueTipNm,
    netTorqueHingeNm,
    alphaRadS2,
    alphaMagRadS2,
    cmTangentialAccelMps2,
    tipTangentialAccelMps2,
    tipAccelInGs,
    exceedsFreeFallG,
    hingeReactionX_N,
    hingeReactionY_N,
    hingeMagN,
    curveAlphaVsAngle,
  };
}

export function computeRotDyn56State(p: RotDyn56Params): RotDyn56Result {
  const torqueLab = evaluateTorqueInertiaLab(p);
  const atwood = evaluateMassivePulleyAtwood(p);
  const rolling = evaluateRollingIncline(p);
  const rod = evaluatePivotedRod(p);

  if (p.mode === 'torque_inertia_lab') {
    return {
      torqueLab,
      atwood,
      rolling,
      rod,
      activeNetTorqueNm: torqueLab.netTorqueNm,
      activeInertiaKgM2: torqueLab.inertiaKgM2,
      activeAlphaRadS2: torqueLab.alphaRadS2,
      activeLinearAccelMps2: null,
      activeStateLabel: torqueLab.directionLabel,
    };
  }
  if (p.mode === 'massive_pulley_atwood') {
    return {
      torqueLab,
      atwood,
      rolling,
      rod,
      activeNetTorqueNm: atwood.netPulleyTorqueNm,
      activeInertiaKgM2: atwood.pulleyInertiaKgM2,
      activeAlphaRadS2: atwood.pulleyAlphaRadS2,
      activeLinearAccelMps2: atwood.linearAccelMps2,
      activeStateLabel:
        Math.abs(atwood.linearAccelMps2) < 0.02
          ? 'Balanced (m₁ = m₂)'
          : atwood.pulleyInertiaKgM2 > 0
          ? 'Coupled (T₂ ≠ T₁)'
          : 'Ideal Pulley (T₁ = T₂)',
    };
  }
  if (p.mode === 'rolling_incline') {
    return {
      torqueLab,
      atwood,
      rolling,
      rod,
      activeNetTorqueNm: -rolling.actualFrictionN * p.rollingRadiusM,
      activeInertiaKgM2: rolling.inertiaCmKgM2,
      activeAlphaRadS2: -rolling.alphaRadS2,
      activeLinearAccelMps2: rolling.linearAccelMps2,
      activeStateLabel: rolling.isSlipping ? 'Rolling + Slipping' : 'Pure Rolling (a = αR)',
    };
  }
  return {
    torqueLab,
    atwood,
    rolling,
    rod,
    activeNetTorqueNm: rod.netTorqueHingeNm,
    activeInertiaKgM2: rod.inertiaHingeKgM2,
    activeAlphaRadS2: rod.alphaRadS2,
    activeLinearAccelMps2: rod.tipTangentialAccelMps2,
    activeStateLabel: rod.exceedsFreeFallG
      ? `Tip a = ${rod.tipAccelInGs.toFixed(2)}g > g!`
      : `Tip a = ${rod.tipAccelInGs.toFixed(2)}g`,
  };
}

// ============================================================================
// AP PHYSICS C: MECHANICS — TOPIC 5.6 SUGGESTED SKILLS BUILDERS
// Exact CED Skills: 1.B, 2.A, 2.D, 3.A, 3.C
// ============================================================================

export interface Skill1BGraphSpec {
  title: string;
  subtitle: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  points: Array<{ x: number; y: number }>;
  secondaryPoints?: Array<{ x: number; y: number }>;
  secondaryLabel?: string;
  currentMarker?: { x: number; y: number; label: string };
  slopeMeaning: string;
}

export function buildSkill1BGraph(
  p: RotDyn56Params,
  res: RotDyn56Result,
  graphVariant: 'primary' | 'linearized',
): Skill1BGraphSpec {
  if (p.mode === 'torque_inertia_lab') {
    const t = res.torqueLab;
    if (graphVariant === 'primary') {
      const yVals = t.curveOmegaVsT.map((pt) => pt.omega);
      return {
        title: 'Angular Velocity ω(t) vs. Time t',
        subtitle: 'Slope dω/dt equals α = Στ / I (EK 5.6.A.1–2).',
        xLabel: 'Time t (s)',
        yLabel: 'ω (rad/s)',
        xMin: 0,
        xMax: 4,
        yMin: Math.min(-4, ...yVals) - 1,
        yMax: Math.max(8, ...yVals) + 1,
        points: t.curveOmegaVsT.map((pt) => ({ x: pt.t, y: pt.omega })),
        currentMarker: { x: 3.0, y: t.omegaAt3sRadS, label: `ω(3s)=${t.omegaAt3sRadS.toFixed(1)}` },
        slopeMeaning: `Slope dω/dt = α = ${t.alphaRadS2.toFixed(2)} rad/s²`,
      };
    }
    const maxA = Math.max(10, ...t.curveAlphaVsTau.map((pt) => Math.abs(pt.alpha)));
    return {
      title: 'Linearized Law: α vs. Net Torque Στ',
      subtitle: 'Direct proportionality α = (1/I) · Στ passes through the origin.',
      xLabel: 'Net Torque Στ (N·m)',
      yLabel: 'α (rad/s²)',
      xMin: -30,
      xMax: 30,
      yMin: -maxA,
      yMax: maxA,
      points: t.curveAlphaVsTau.map((pt) => ({ x: pt.tau, y: pt.alpha })),
      currentMarker: {
        x: Math.max(-30, Math.min(30, t.netTorqueNm)),
        y: t.alphaRadS2,
        label: `(${t.netTorqueNm.toFixed(1)}, ${t.alphaRadS2.toFixed(2)})`,
      },
      slopeMeaning: `Slope = 1 / I_sys = ${(1 / t.inertiaKgM2).toFixed(3)} (kg·m²)⁻¹`,
    };
  }

  if (p.mode === 'massive_pulley_atwood') {
    const a = res.atwood;
    const ys = a.curveVelocityVsT.map((pt) => pt.v);
    const idealPts = a.curveVelocityVsT.map((pt) => ({ x: pt.t, y: a.idealAccelMps2 * pt.t }));
    const allY = [...ys, ...idealPts.map((pt) => pt.y)];
    return {
      title: 'Block Velocity v(t): Massive vs. Ideal Pulley',
      subtitle: 'Pulley inertia I/R² adds to effective inertia, reducing slope a = dv/dt.',
      xLabel: 'Time t (s)',
      yLabel: 'v (m/s)',
      xMin: 0,
      xMax: 3,
      yMin: Math.min(-2, ...allY) - 1,
      yMax: Math.max(6, ...allY) + 1,
      points: a.curveVelocityVsT.map((pt) => ({ x: pt.t, y: pt.v })),
      secondaryPoints: idealPts,
      secondaryLabel: 'Massless Pulley (I = 0)',
      currentMarker: {
        x: 2.0,
        y: a.linearAccelMps2 * 2.0,
        label: `a=${a.linearAccelMps2.toFixed(2)} m/s²`,
      },
      slopeMeaning: `Massive slope = ${a.linearAccelMps2.toFixed(2)} vs. Ideal = ${a.idealAccelMps2.toFixed(2)} m/s²`,
    };
  }

  if (p.mode === 'rolling_incline') {
    const r = res.rolling;
    const allY = r.curveMotionVsT.flatMap((pt) => [pt.vCm, pt.rOmega]);
    return {
      title: 'Translation v_cm(t) vs. Rim Speed Rω(t)',
      subtitle: r.isSlipping
        ? 'Slipping occurs: v_cm grows faster than Rω because f_s max is exceeded.'
        : 'Pure rolling constraint: v_cm(t) and Rω(t) overlap identically (a = αR).',
      xLabel: 'Time t (s)',
      yLabel: 'Speed (m/s)',
      xMin: 0,
      xMax: 3,
      yMin: 0,
      yMax: Math.max(8, ...allY) + 1,
      points: r.curveMotionVsT.map((pt) => ({ x: pt.t, y: pt.vCm })),
      secondaryPoints: r.curveMotionVsT.map((pt) => ({ x: pt.t, y: pt.rOmega })),
      secondaryLabel: 'Rim Speed Rω(t)',
      currentMarker: {
        x: 2.0,
        y: r.linearAccelMps2 * 2.0,
        label: `a_cm=${r.linearAccelMps2.toFixed(2)}`,
      },
      slopeMeaning: `a_cm = ${r.linearAccelMps2.toFixed(2)} m/s², αR = ${(r.alphaRadS2 * p.rollingRadiusM).toFixed(2)} m/s²`,
    };
  }

  const rod = res.rod;
  const maxAlpha = Math.max(8, ...rod.curveAlphaVsAngle.map((pt) => pt.alphaMag));
  return {
    title: 'Instantaneous |α(θ)| vs. Release Angle θ',
    subtitle: 'Gravity lever arm shrinks as cos θ, so α is maximum when horizontal (θ = 0°).',
    xLabel: 'Angle θ (deg)',
    yLabel: '|α| (rad/s²)',
    xMin: 0,
    xMax: 75,
    yMin: 0,
    yMax: maxAlpha * 1.12,
    points: rod.curveAlphaVsAngle.map((pt) => ({ x: pt.angleDeg, y: pt.alphaMag })),
    currentMarker: {
      x: p.releaseAngleDeg,
      y: rod.alphaMagRadS2,
      label: `|α|=${rod.alphaMagRadS2.toFixed(2)}`,
    },
    slopeMeaning: `At θ = ${p.releaseAngleDeg}°, a_tip = ${rod.tipAccelInGs.toFixed(2)}g`,
  };
}

export interface Skill2AStep {
  stepNumber: number;
  title: string;
  symbolic: string;
  explanation: string;
  numericNote: string;
}

export interface Skill2ADerivation {
  title: string;
  objectiveTag: string;
  steps: Skill2AStep[];
  finalSymbolic: string;
  finalNumeric: string;
}

export function buildSkill2ADerivation(p: RotDyn56Params, res: RotDyn56Result): Skill2ADerivation {
  if (p.mode === 'torque_inertia_lab') {
    const t = res.torqueLab;
    return {
      title: 'Newton’s 2nd Law in Rotational Form',
      objectiveTag: 'EK 5.6.A.2',
      steps: [
        {
          stepNumber: 1,
          title: 'Sum External Torques About Axis',
          symbolic: 'Στ = r_app F_app + τ_friction',
          explanation: 'Assign CCW torques positive and CW opposing torques negative.',
          numericNote: `Στ = (${t.appliedTorqueNm.toFixed(1)}) + (${t.effectiveFrictionTorqueNm.toFixed(1)}) = ${t.netTorqueNm.toFixed(1)} N·m`,
        },
        {
          stepNumber: 2,
          title: 'Determine System Rotational Inertia',
          symbolic: `${t.inertiaFormula}`,
          explanation: `Evaluate I_sys for the ${t.shapeLabel} mass distribution about the rotation axis.`,
          numericNote: `I_sys = ${t.inertiaKgM2.toFixed(2)} kg·m²`,
        },
        {
          stepNumber: 3,
          title: 'Divide Net Torque by Rotational Inertia',
          symbolic: 'α_sys = Στ / I_sys = (r_app F_app + τ_f) / I_sys',
          explanation: 'Angular acceleration is directly proportional to Στ and inversely proportional to I_sys.',
          numericNote: `α_sys = ${t.netTorqueNm.toFixed(1)} / ${t.inertiaKgM2.toFixed(2)} = ${t.alphaRadS2.toFixed(2)} rad/s²`,
        },
      ],
      finalSymbolic: 'α_sys = Στ / I_sys',
      finalNumeric: `α = ${t.alphaRadS2.toFixed(2)} rad/s²  ⇒  ω(3s) = ${t.omegaAt3sRadS.toFixed(1)} rad/s`,
    };
  }

  if (p.mode === 'massive_pulley_atwood') {
    const a = res.atwood;
    return {
      title: 'Coupled Linear + Rotational Atwood System',
      objectiveTag: 'EK 5.6.A.3',
      steps: [
        {
          stepNumber: 1,
          title: 'Independent Linear Equations (Blocks)',
          symbolic: 'm₁: T₁ − m₁g = m₁a  |  m₂: m₂g − T₂ = m₂a',
          explanation: 'Analyze translational Newton’s 2nd law separately for each hanging block.',
          numericNote: `T₁ = ${a.tension1N.toFixed(1)} N,  T₂ = ${a.tension2N.toFixed(1)} N  (ΔT = ${a.tensionDiffN.toFixed(1)} N)`,
        },
        {
          stepNumber: 2,
          title: 'Independent Rotational Equation (Pulley)',
          symbolic: 'Στ_p = (T₂ − T₁)R = I_p α  with  α = a / R',
          explanation: 'Nonzero pulley inertia requires T₂ ≠ T₁ to produce net torque on the pulley.',
          numericNote: `I_p / R² = ${a.effectivePulleyMassKg.toFixed(2)} kg  (${a.pulleyShapeLabel})`,
        },
        {
          stepNumber: 3,
          title: 'Eliminate T₁ and T₂ to Solve for a',
          symbolic: 'a = (m₂ − m₁)g / (m₁ + m₂ + I_p / R²)',
          explanation: 'Adding the three equations eliminates internal tensions cleanly.',
          numericNote: `a = ${a.linearAccelMps2.toFixed(2)} m/s²  (−${a.accelReductionPct.toFixed(1)}% vs. ideal pulley)`,
        },
      ],
      finalSymbolic: 'a = (m₂ − m₁)g / (m₁ + m₂ + cM_p)',
      finalNumeric: `a = ${a.linearAccelMps2.toFixed(2)} m/s²  |  α = ${a.pulleyAlphaRadS2.toFixed(2)} rad/s²`,
    };
  }

  if (p.mode === 'rolling_incline') {
    const r = res.rolling;
    return {
      title: 'Rolling Rigid Body on an Incline',
      objectiveTag: 'EK 5.6.A.3',
      steps: [
        {
          stepNumber: 1,
          title: 'Linear Analysis Along Incline',
          symbolic: 'ΣF_∥ = Mg sin θ − f_s = M a_cm',
          explanation: 'Static friction acts uphill, opposing translational acceleration.',
          numericNote: `Mg sin θ = ${r.gravityParallelN.toFixed(1)} N,  f = ${r.actualFrictionN.toFixed(1)} N`,
        },
        {
          stepNumber: 2,
          title: 'Rotational Analysis About CM',
          symbolic: 'Στ_cm = f_s R = I_cm α = (cMR²)(a_cm / R)',
          explanation: 'Gravity and normal force pass through the CM (zero torque); only friction creates torque.',
          numericNote: `f_s = c M a_cm  with  c = ${r.shapeFactorC.toFixed(2)} (${r.shapeLabel})`,
        },
        {
          stepNumber: 3,
          title: 'Combine Linear & Rotational Laws',
          symbolic: 'a_cm = g sin θ / (1 + c)   [independent of M, R!]',
          explanation: 'Both mass M and radius R cancel out completely for pure rolling.',
          numericNote: r.isSlipping
            ? `Slipping! a_cm = ${r.linearAccelMps2.toFixed(2)} m/s² (μ_s < ${r.minMuForNoSlip.toFixed(2)})`
            : `No-slip a_cm = ${r.linearAccelMps2.toFixed(2)} m/s² (vs. g sin θ = ${r.blockFrictionlessAccelMps2.toFixed(2)})`,
        },
      ],
      finalSymbolic: 'a_cm = g sin θ / (1 + I_cm / MR²)',
      finalNumeric: `a_cm = ${r.linearAccelMps2.toFixed(2)} m/s²  |  α = ${r.alphaRadS2.toFixed(2)} rad/s²`,
    };
  }

  const rod = res.rod;
  return {
    title: 'Hinged Falling Rod & Hinge Reaction',
    objectiveTag: 'EK 5.6.A.3',
    steps: [
      {
        stepNumber: 1,
        title: 'Rotational Analysis About Hinge',
        symbolic: 'Στ_H = (Mg·L/2 + m_tip g·L) cos θ = I_H α',
        explanation: 'Hinge force H passes through the pivot (zero torque), isolating α directly.',
        numericNote: `|Στ_H| = ${Math.abs(rod.netTorqueHingeNm).toFixed(1)} N·m,  I_H = ${rod.inertiaHingeKgM2.toFixed(2)} kg·m²`,
      },
      {
        stepNumber: 2,
        title: 'Solve for Angular & Tip Acceleration',
        symbolic: 'α = (½M + m_tip)g cos θ / [(⅓M + m_tip)L]',
        explanation: 'For a uniform rod (m_tip = 0, θ = 0°): α = 3g/(2L) ⇒ a_tip = Lα = 1.5g > g!',
        numericNote: `|α| = ${rod.alphaMagRadS2.toFixed(2)} rad/s²  ⇒  a_tip = ${rod.tipAccelInGs.toFixed(2)}g`,
      },
      {
        stepNumber: 3,
        title: 'Independent Linear Analysis for Hinge Force',
        symbolic: 'H_y = (M + m_tip)(g − a_cm,t cos θ),  H_x = (M + m_tip)a_cm,t sin θ',
        explanation: 'Use Newton’s 2nd law on the CM to find the pivot force that torque alone could not reveal.',
        numericNote: `H = (${rod.hingeReactionX_N.toFixed(1)}, ${rod.hingeReactionY_N.toFixed(1)}) N`,
      },
    ],
    finalSymbolic: 'α = 3g cos θ / (2L)   [uniform rod]',
    finalNumeric: `|α| = ${rod.alphaMagRadS2.toFixed(2)} rad/s²  |  H_y = ${rod.hingeReactionY_N.toFixed(1)} N`,
  };
}

export interface Skill2DScenario {
  id: string;
  question: string;
  relation: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  explanation: string;
  presetParams: Partial<RotDyn56Params>;
}

export function buildSkill2DScenarios(): Skill2DScenario[] {
  return [
    {
      id: '2d-double-tau-double-I',
      question: 'On the α = Στ / I rotor (zero friction), if applied force F is doubled AND rotor mass M is doubled at the same radius R, how does α change?',
      relation: 'α = (rF) / (cMR²)',
      options: [
        { id: '0.5x', label: '0.5× (Halved)' },
        { id: '1x', label: '1× (Unchanged)' },
        { id: '2x', label: '2× (Doubled)' },
        { id: '4x', label: '4× (Quadrupled)' },
      ],
      correctOptionId: '1x',
      explanation: 'Doubling F doubles Στ while doubling M doubles I_sys; the factor of 2 cancels in α = Στ / I_sys.',
      presetParams: {
        mode: 'torque_inertia_lab',
        rotorShape: 'solid_disk',
        rotorMassKg: 8.0,
        rotorRadiusM: 1.0,
        appliedForceN: 32.0,
        appliedRadiusM: 1.0,
        frictionTorqueNm: 0,
      },
    },
    {
      id: '2d-double-radius-fixed-F',
      question: 'For a solid disk (I = ½MR²) with fixed mass M and tangential rim force F (zero friction), doubling the disk radius R changes α by what factor?',
      relation: 'α = RF / (½MR²) = 2F / (MR)',
      options: [
        { id: '0.25x', label: '0.25× (Quartered)' },
        { id: '0.5x', label: '0.5× (Halved)' },
        { id: '1x', label: '1× (Unchanged)' },
        { id: '2x', label: '2× (Doubled)' },
      ],
      correctOptionId: '0.5x',
      explanation: 'Torque grows linearly (∝ R), while rotational inertia grows quadratically (∝ R²), so α ∝ 1/R drops by half!',
      presetParams: {
        mode: 'torque_inertia_lab',
        rotorShape: 'solid_disk',
        rotorMassKg: 4.0,
        rotorRadiusM: 1.6,
        appliedForceN: 16.0,
        appliedRadiusM: 1.6,
        frictionTorqueNm: 0,
      },
    },
    {
      id: '2d-atwood-radius',
      question: 'In the Massive Pulley Atwood machine, doubling the solid-disk pulley radius R (keeping M_p, m₁, m₂ fixed) changes the blocks’ linear acceleration a by what factor?',
      relation: 'a = (m₂ − m₁)g / (m₁ + m₂ + ½M_p)',
      options: [
        { id: '0.5x', label: '0.5× (Halved)' },
        { id: '1x', label: '1× (Unchanged!)' },
        { id: '2x', label: '2× (Doubled)' },
        { id: '0.25x', label: '0.25×' },
      ],
      correctOptionId: '1x',
      explanation: 'Because I_p / R² = (½M_p R²)/R² = ½M_p, radius R cancels from linear acceleration a (though α = a/R is halved).',
      presetParams: {
        mode: 'massive_pulley_atwood',
        pulleyShape: 'solid_disk',
        pulleyMassKg: 4.0,
        pulleyRadiusM: 0.9,
        mass1Kg: 2.0,
        mass2Kg: 5.0,
      },
    },
    {
      id: '2d-rolling-hoop-vs-sphere',
      question: 'On a 30° incline without slipping, what is the ratio of linear acceleration of a Solid Sphere (c = 2/5) to a Thin Hoop (c = 1)?',
      relation: 'a_sphere / a_hoop = (1 + 1) / (1 + 2/5)',
      options: [
        { id: '1x', label: '1.00× (Equal)' },
        { id: '1.43x', label: '10/7 ≈ 1.43×' },
        { id: '2x', label: '2.00×' },
        { id: '0.7x', label: '0.70×' },
      ],
      correctOptionId: '1.43x',
      explanation: 'a_sphere = (5/7)g sin θ while a_hoop = (1/2)g sin θ, giving (5/7)/(1/2) = 10/7 ≈ 1.43× regardless of mass or radius.',
      presetParams: {
        mode: 'rolling_incline',
        rollingShape: 'solid_sphere',
        inclineAngleDeg: 30,
        staticMuS: 0.6,
      },
    },
  ];
}

export interface Skill3AProcedureSpec {
  id: string;
  question: string;
  independentVar: string;
  dependentVar: string;
  controlledVars: string;
  linearizationPlot: string;
  slopeExtracts: string;
  steps: string[];
  setupPreset: Partial<RotDyn56Params>;
}

export function buildSkill3AProcedures(): Skill3AProcedureSpec[] {
  return [
    {
      id: '3a-measure-inertia',
      question: 'How can a student experimentally determine the unknown rotational inertia I and bearing friction τ_f of a mounted rotor?',
      independentVar: 'Applied torque τ_app = r_app F_app (vary hanging weight or tangential force)',
      dependentVar: 'Angular acceleration α (from slope of rotary encoder ω vs. t graph)',
      controlledVars: 'Rotor mass distribution, attachment radius r_app, same bearing axle',
      linearizationPlot: 'Plot α (vertical) vs. τ_app (horizontal) — or τ_app vs. α',
      slopeExtracts: 'On α vs. τ_app: Slope = 1 / I_sys, and x-intercept = bearing friction τ_f.',
      steps: [
        'Keep rotor shape and mass fixed so I_sys stays constant across trials.',
        'Apply at least 5 distinct forces F_app (e.g., 8 N to 28 N) at fixed r_app and record α via the Record Trial button.',
        'Fit a straight line to α vs. Στ: verify linearity (EK 5.6.A.2) and compute I_sys = 1 / slope.',
      ],
      setupPreset: {
        mode: 'torque_inertia_lab',
        rotorShape: 'solid_disk',
        rotorMassKg: 4.0,
        rotorRadiusM: 1.0,
        appliedForceN: 16.0,
        appliedRadiusM: 1.0,
        frictionTorqueNm: 4.0,
      },
    },
    {
      id: '3a-pulley-inertia',
      question: 'How can an Atwood apparatus measure the rotational inertia I_p of a massive pulley without detaching it?',
      independentVar: 'Mass difference Δm = m₂ − m₁ (holding total mass m₁ + m₂ constant!)',
      dependentVar: 'Linear acceleration a of blocks (from photogate/motion sensor v vs. t slope)',
      controlledVars: 'Total block mass (m₁ + m₂) constant, pulley radius R fixed',
      linearizationPlot: 'Plot driving force (m₂ − m₁)g (vertical) vs. acceleration a (horizontal)',
      slopeExtracts: 'Slope = m₁ + m₂ + I_p/R²  ⇒  I_p = R²(Slope − m₁ − m₂).',
      steps: [
        'Transfer slotted masses from m₁ to m₂ between trials so m₁ + m₂ stays strictly constant.',
        'Measure block acceleration a for each mass difference Δm and measure pulley radius R with calipers.',
        'Graph (m₂ − m₁)g vs. a; subtract (m₁ + m₂) from the slope and multiply by R² to isolate I_p.',
      ],
      setupPreset: {
        mode: 'massive_pulley_atwood',
        pulleyShape: 'solid_disk',
        pulleyMassKg: 4.0,
        pulleyRadiusM: 0.5,
        mass1Kg: 2.0,
        mass2Kg: 5.0,
      },
    },
  ];
}

export interface Skill3CClaimItem {
  id: string;
  ekRef: string;
  claim: string;
  verdict: 'supported' | 'refuted';
  evidenceReasoning: string;
  presetLabel: string;
  presetParams: Partial<RotDyn56Params>;
}

export function buildSkill3CClaims(): Skill3CClaimItem[] {
  return [
    {
      id: '3c-atwood-tensions',
      ekRef: 'EK 5.6.A.3',
      claim: '“When a massive pulley accelerates clockwise (m₂ > m₁), the string tension on the heavier side must exceed the tension on the lighter side (T₂ > T₁).”',
      verdict: 'supported',
      evidenceReasoning: 'Supported! By Στ = (T₂ − T₁)R = I_p α, a pulley with I_p > 0 cannot undergo angular acceleration α > 0 unless a net torque exists, requiring T₂ > T₁.',
      presetLabel: 'Test Massive Pulley',
      presetParams: {
        mode: 'massive_pulley_atwood',
        pulleyShape: 'solid_disk',
        pulleyMassKg: 4.0,
        mass1Kg: 2.0,
        mass2Kg: 5.0,
      },
    },
    {
      id: '3c-rolling-mass',
      ekRef: 'EK 5.6.A.2–3',
      claim: '“A heavier solid sphere (8 kg) always rolls down a ramp with greater linear acceleration than a lighter solid sphere (2 kg) of the same radius.”',
      verdict: 'refuted',
      evidenceReasoning: 'Refuted! Both gravitational pull (∝ M) and inertial/rotational resistance (M + I/R² ∝ M) scale linearly with M, so a = g sin θ / (1 + c) is identical for all solid spheres.',
      presetLabel: 'Test Solid Sphere',
      presetParams: {
        mode: 'rolling_incline',
        rollingShape: 'solid_sphere',
        rollingMassKg: 8.0,
        inclineAngleDeg: 30,
        staticMuS: 0.5,
      },
    },
    {
      id: '3c-falling-rod-tip',
      ekRef: 'EK 5.6.A.3',
      claim: '“When a uniform horizontal hinged rod is released from rest, its free tip initially accelerates downward faster than a freely falling stone (a_tip > g).”',
      verdict: 'supported',
      evidenceReasoning: 'Supported! Torque about the hinge gives α = (Mg·L/2)/(⅓ML²) = 3g/(2L), so the tip accelerates at a_tip = Lα = 1.5g > g because internal shear stresses pull the tip downward.',
      presetLabel: 'Test Horizontal Rod',
      presetParams: {
        mode: 'pivoted_falling_rod',
        rodMassKg: 3.0,
        rodLengthM: 2.4,
        tipMassKg: 0.0,
        releaseAngleDeg: 0,
      },
    },
    {
      id: '3c-opposite-alpha',
      ekRef: 'EK 5.6.A.1–2',
      claim: '“If a spinning wheel has positive CCW angular velocity ω > 0 while experiencing a net CW torque Στ < 0, the angular acceleration α must point CW and slow the wheel down.”',
      verdict: 'supported',
      evidenceReasoning: 'Supported! By EK 5.6.A.2, α = Στ / I_sys is strictly in the same direction as the net torque Στ, independent of the current direction of ω.',
      presetLabel: 'Test Braking Torque',
      presetParams: {
        mode: 'torque_inertia_lab',
        rotorShape: 'solid_disk',
        rotorMassKg: 4.0,
        rotorRadiusM: 1.0,
        appliedForceN: 2.0,
        appliedRadiusM: 1.0,
        frictionTorqueNm: 10.0,
        initialOmegaRadS: 4.0,
      },
    },
  ];
}
