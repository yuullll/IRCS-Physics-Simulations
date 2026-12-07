/**
 * Pure deterministic physics engine for AP Physics C: Mechanics
 * Unit 6: Energy and Momentum of Rotating Systems — Topic 6.5: Rolling
 *
 * Course Framework Alignment (AP Physics C: Mechanics CED V.1, Page 117):
 * - LO 6.5.A: Describe the kinetic energy of a system that has translational and
 *   rotational motion.
 *   - EK 6.5.A.1: K_tot = K_trans + K_rot = ½ m v_cm² + ½ I_cm ω²
 * - LO 6.5.B: Describe the motion of a system that is rolling without slipping.
 *   - EK 6.5.B.1: Δx_cm = r Δθ,  v_cm = r ω,  a_cm = r α
 *   - EK 6.5.B.2: For ideal cases, rolling without slipping implies that the
 *     frictional force does NOT dissipate any energy from the rolling system.
 * - LO 6.5.C: Describe the motion of a system that is rolling while slipping.
 *   - EK 6.5.C.1: When slipping, center-of-mass motion and rotational motion
 *     cannot be directly related (v_cm ≠ r ω, a_cm ≠ r α).
 *   - EK 6.5.C.2: During slipping, the point of application of kinetic friction
 *     moves relative to the surface, so kinetic friction dissipates energy.
 * - Boundary Statement: Rolling friction is beyond the scope of AP Physics C: Mechanics.
 * - Suggested Skills: 1.B, 2.A, 2.D, 3.A, 3.B
 *
 * Zero React or Three.js dependencies.
 */

export const GRAVITY_G = 9.8; // m/s²

export type Rolling65Mode =
  | 'pure_rolling_kinematics'
  | 'incline_race_energy'
  | 'bowling_ball_slip'
  | 'unknown_shape_lab';

export type Rolling65SkillTab = '1B' | '2A' | '2D' | '3A' | '3B';

export type RollingShapeId =
  | 'sliding_block'
  | 'solid_sphere'
  | 'solid_cylinder'
  | 'hollow_sphere'
  | 'thin_hoop';

export type MysterySpecimenId = 'specimen_alpha' | 'specimen_beta' | 'specimen_gamma';

export interface RollingShapeSpec {
  id: RollingShapeId;
  label: string;
  shortLabel: string;
  factorC: number; // c = I_cm / (m r²)
  formulaText: string;
  colorHex: number;
  accentCss: string;
}

export const ROLLING_SHAPES: Record<RollingShapeId, RollingShapeSpec> = {
  sliding_block: {
    id: 'sliding_block',
    label: 'Frictionless Block',
    shortLabel: 'Block (c=0)',
    factorC: 0,
    formulaText: 'No Rotation (c = 0)',
    colorHex: 0x94a3b8,
    accentCss: '#cbd5e1',
  },
  solid_sphere: {
    id: 'solid_sphere',
    label: 'Solid Sphere',
    shortLabel: 'Solid Sphere',
    factorC: 2 / 5,
    formulaText: 'I = ⅖ mr²',
    colorHex: 0x10b981,
    accentCss: '#34d399',
  },
  solid_cylinder: {
    id: 'solid_cylinder',
    label: 'Solid Disk / Cylinder',
    shortLabel: 'Solid Disk',
    factorC: 1 / 2,
    formulaText: 'I = ½ mr²',
    colorHex: 0x0ea5e9,
    accentCss: '#38bdf8',
  },
  hollow_sphere: {
    id: 'hollow_sphere',
    label: 'Hollow Spherical Shell',
    shortLabel: 'Hollow Sphere',
    factorC: 2 / 3,
    formulaText: 'I = ⅔ mr²',
    colorHex: 0xa855f7,
    accentCss: '#c084fc',
  },
  thin_hoop: {
    id: 'thin_hoop',
    label: 'Thin Hoop / Ring',
    shortLabel: 'Thin Hoop',
    factorC: 1,
    formulaText: 'I = mr²',
    colorHex: 0xf59e0b,
    accentCss: '#fbbf24',
  },
};

export interface MysterySpecimenSpec {
  id: MysterySpecimenId;
  label: string;
  trueFactorC: number;
  trueMassKg: number;
  trueRadiusM: number;
  identityReveal: string;
}

export const MYSTERY_SPECIMENS: Record<MysterySpecimenId, MysterySpecimenSpec> = {
  specimen_alpha: {
    id: 'specimen_alpha',
    label: 'Specimen α (Sealed Sphere)',
    trueFactorC: 0.4,
    trueMassKg: 2.0,
    trueRadiusM: 0.25,
    identityReveal: 'Uniform Solid Sphere (c = 2/5 = 0.40)',
  },
  specimen_beta: {
    id: 'specimen_beta',
    label: 'Specimen β (Sealed Cylinder)',
    trueFactorC: 0.67,
    trueMassKg: 2.4,
    trueRadiusM: 0.25,
    identityReveal: 'Thin Hollow Spherical Core (c ≈ 2/3 = 0.67)',
  },
  specimen_gamma: {
    id: 'specimen_gamma',
    label: 'Specimen γ (Weighted Shell)',
    trueFactorC: 0.95,
    trueMassKg: 1.8,
    trueRadiusM: 0.25,
    identityReveal: 'Rim-Loaded Thin Hoop Shell (c ≈ 0.95)',
  },
};

export interface RecordedRollingPoint {
  vCmMs: number;
  omegaRadS: number;
  kTotJ: number;
  shapeId: RollingShapeId;
}

export interface Rolling65Params {
  mode: Rolling65Mode;
  isPlaying: boolean;

  // Mode 1: Pure Rolling Kinematics & Energy Split
  pureShape: RollingShapeId; // excludes sliding_block in UI, supports any
  pureMassKg: number; // 0.5 – 8.0 kg
  pureRadiusM: number; // 0.2 – 1.2 m
  pureVCmMs: number; // 1.0 – 12.0 m/s
  pureDeltaThetaRad: number; // 1 – 4π rad for Δx_cm = r Δθ check
  recordedPurePoints: RecordedRollingPoint[];

  // Mode 2: Incline Rolling Race & Static Friction Threshold
  raceShapeA: RollingShapeId;
  raceShapeB: RollingShapeId;
  rampAngleDeg: number; // 8 – 45 deg
  rampHeightM: number; // 0.5 – 5.0 m
  rampMassKg: number; // 1.0 – 8.0 kg
  rampRadiusM: number; // 0.2 – 0.8 m
  rampMuStatic: number; // 0.05 – 0.80
  rampMuKinetic: number; // 0.05 – 0.60

  // Mode 3: Bowling Ball / Rolling with Slipping -> Pure Rolling
  slipShape: RollingShapeId;
  slipMassKg: number; // 1.0 – 8.0 kg
  slipRadiusM: number; // 0.15 – 0.60 m
  slipV0Ms: number; // 2.0 – 14.0 m/s
  slipOmega0RadS: number; // -20 – +40 rad/s (0 = classic no-spin bowling throw)
  slipMuKinetic: number; // 0.05 – 0.60

  // Mode 4: Unknown Shape Procedure Lab (Skill 3.A)
  mysteryId: MysterySpecimenId;
  mysteryHeightM: number; // 0.5 – 3.0 m
  mysteryAngleDeg: number; // 10 – 30 deg
  revealMysteryIdentity: boolean;

  // Visual overlays
  showVelocityVectors: boolean;
  showCycloidTrail: boolean;
  showEnergyBars: boolean;
  showLabels: boolean;
}

export const DEFAULT_ROLLING65_PARAMS: Rolling65Params = {
  mode: 'pure_rolling_kinematics',
  isPlaying: true,

  pureShape: 'solid_cylinder',
  pureMassKg: 2.0,
  pureRadiusM: 0.5,
  pureVCmMs: 6.0,
  pureDeltaThetaRad: 6.283,
  recordedPurePoints: [],

  raceShapeA: 'solid_sphere',
  raceShapeB: 'thin_hoop',
  rampAngleDeg: 25,
  rampHeightM: 2.5,
  rampMassKg: 2.0,
  rampRadiusM: 0.4,
  rampMuStatic: 0.4,
  rampMuKinetic: 0.25,

  slipShape: 'solid_sphere',
  slipMassKg: 4.0,
  slipRadiusM: 0.25,
  slipV0Ms: 7.0,
  slipOmega0RadS: 0.0,
  slipMuKinetic: 0.2,

  mysteryId: 'specimen_alpha',
  mysteryHeightM: 1.5,
  mysteryAngleDeg: 20,
  revealMysteryIdentity: false,

  showVelocityVectors: true,
  showCycloidTrail: true,
  showEnergyBars: true,
  showLabels: true,
};

export interface PureRollingResult {
  shape: RollingShapeSpec;
  iCmKgM2: number;
  vCmMs: number;
  omegaRadS: number;
  deltaXCmM: number;
  vTopMs: number;
  vContactMs: number; // strictly 0 in pure rolling
  kTransJ: number;
  kRotJ: number;
  kTotJ: number;
  rotFractionPct: number;
  transFractionPct: number;
  frictionWorkDissipatedJ: number; // strictly 0 (EK 6.5.B.2)
}

export interface InclineRacerResult {
  shape: RollingShapeSpec;
  isSlipping: boolean;
  muMinNoSlip: number;
  aCmMs2: number;
  alphaRadS2: number;
  aCmMinusRAlpha: number;
  frictionForceN: number;
  timeToBottomS: number;
  vFinalMs: number;
  omegaFinalRadS: number;
  kTransFinalJ: number;
  kRotFinalJ: number;
  kTotFinalJ: number;
  uInitJ: number;
  energyDissipatedJ: number;
}

export interface InclineRaceResult {
  rampLengthM: number;
  racerA: InclineRacerResult;
  racerB: InclineRacerResult;
  winnerLabel: string;
  timeMarginS: number;
  speedRatioAtoB: number;
}

export interface BowlingSlipResult {
  shape: RollingShapeSpec;
  v0Ms: number;
  rOmega0Ms: number;
  vSlipInitMs: number; // v0 - r ω0
  regime: 'forward_skid' | 'overspin_peelout' | 'instant_pure_rolling';
  frictionDirection: -1 | 0 | 1; // -1 backward, +1 forward, 0 none
  frictionMagN: number;
  aCmSlipMs2: number;
  alphaSlipRadS2: number;
  tRollS: number;
  xSlipM: number;
  vFinalMs: number;
  omegaFinalRadS: number;
  reversesDirection: boolean;
  kInitJ: number;
  kTransFinalJ: number;
  kRotFinalJ: number;
  kFinalJ: number;
  energyDissipatedJ: number; // positive magnitude of |ΔE_mech|
  percentEnergyLost: number;
}

export interface UnknownLabTrial {
  heightM: number;
  vFinalMs: number;
  vSquaredM2S2: number;
}

export interface UnknownShapeLabResult {
  specimen: MysterySpecimenSpec;
  currentVFinalMs: number;
  currentVSquaredM2S2: number;
  trials: UnknownLabTrial[];
  slopeVSqVsH: number; // 2g / (1 + c)
  inferredFactorC: number;
  muMinRequired: number;
}

export interface Rolling65Result {
  pure: PureRollingResult;
  race: InclineRaceResult;
  slip: BowlingSlipResult;
  unknownLab: UnknownShapeLabResult;
}

export function computePureRollingState(params: Rolling65Params): PureRollingResult {
  const shape = ROLLING_SHAPES[params.pureShape] ?? ROLLING_SHAPES.solid_cylinder;
  const m = Math.max(0.2, params.pureMassKg);
  const r = Math.max(0.1, params.pureRadiusM);
  const v = Math.max(0.1, params.pureVCmMs);
  const iCmKgM2 = shape.factorC * m * r * r;
  const omegaRadS = v / r; // EK 6.5.B.1: v_cm = r ω
  const deltaXCmM = r * params.pureDeltaThetaRad; // EK 6.5.B.1: Δx_cm = r Δθ

  const kTransJ = 0.5 * m * v * v;
  const kRotJ = 0.5 * iCmKgM2 * omegaRadS * omegaRadS;
  const kTotJ = kTransJ + kRotJ; // EK 6.5.A.1
  const rotFractionPct = kTotJ > 1e-9 ? (kRotJ / kTotJ) * 100 : 0;

  return {
    shape,
    iCmKgM2,
    vCmMs: v,
    omegaRadS,
    deltaXCmM,
    vTopMs: 2 * v,
    vContactMs: 0,
    kTransJ,
    kRotJ,
    kTotJ,
    rotFractionPct,
    transFractionPct: 100 - rotFractionPct,
    frictionWorkDissipatedJ: 0,
  };
}

function solveSingleInclineRacer(
  shapeId: RollingShapeId,
  thetaRad: number,
  rampLengthM: number,
  heightM: number,
  m: number,
  r: number,
  muS: number,
  muK: number,
): InclineRacerResult {
  const shape = ROLLING_SHAPES[shapeId];
  const c = shape.factorC;
  const sinT = Math.sin(thetaRad);
  const cosT = Math.cos(thetaRad);
  const uInitJ = m * GRAVITY_G * heightM;

  // Special baseline: Frictionless sliding block (c = 0)
  if (shapeId === 'sliding_block') {
    const aCm = GRAVITY_G * sinT;
    const t = Math.sqrt((2 * rampLengthM) / Math.max(1e-6, aCm));
    const vF = aCm * t;
    const kTrans = 0.5 * m * vF * vF;
    return {
      shape,
      isSlipping: false,
      muMinNoSlip: 0,
      aCmMs2: aCm,
      alphaRadS2: 0,
      aCmMinusRAlpha: aCm,
      frictionForceN: 0,
      timeToBottomS: t,
      vFinalMs: vF,
      omegaFinalRadS: 0,
      kTransFinalJ: kTrans,
      kRotFinalJ: 0,
      kTotFinalJ: kTrans,
      uInitJ,
      energyDissipatedJ: 0,
    };
  }

  const muMinNoSlip = (c / (1 + c)) * Math.tan(thetaRad);
  const isSlipping = muS + 1e-9 < muMinNoSlip;

  if (!isSlipping) {
    // EK 6.5.B.1 & 6.5.B.2: Pure rolling without slipping -> zero dissipation!
    const aCm = (GRAVITY_G * sinT) / (1 + c);
    const alpha = aCm / r;
    const fStatic = (c / (1 + c)) * m * GRAVITY_G * sinT;
    const t = Math.sqrt((2 * rampLengthM) / Math.max(1e-6, aCm));
    const vF = aCm * t;
    const omegaF = vF / r;
    const kTrans = 0.5 * m * vF * vF;
    const kRot = 0.5 * (c * m * r * r) * omegaF * omegaF;

    return {
      shape,
      isSlipping: false,
      muMinNoSlip,
      aCmMs2: aCm,
      alphaRadS2: alpha,
      aCmMinusRAlpha: 0,
      frictionForceN: fStatic,
      timeToBottomS: t,
      vFinalMs: vF,
      omegaFinalRadS: omegaF,
      kTransFinalJ: kTrans,
      kRotFinalJ: kRot,
      kTotFinalJ: kTrans + kRot,
      uInitJ,
      energyDissipatedJ: Math.max(0, uInitJ - (kTrans + kRot)),
    };
  }

  // EK 6.5.C.1 & 6.5.C.2: Slipping down ramp! a_cm > r α and kinetic friction dissipates energy.
  const effectiveMuK = Math.min(muK, muS);
  const fKin = effectiveMuK * m * GRAVITY_G * cosT;
  const aCm = Math.max(0.05, GRAVITY_G * (sinT - effectiveMuK * cosT));
  const alpha = (fKin * r) / (c * m * r * r);
  const t = Math.sqrt((2 * rampLengthM) / aCm);
  const vF = aCm * t;
  const omegaF = alpha * t;
  const kTrans = 0.5 * m * vF * vF;
  const kRot = 0.5 * (c * m * r * r) * omegaF * omegaF;
  const kTot = kTrans + kRot;

  return {
    shape,
    isSlipping: true,
    muMinNoSlip,
    aCmMs2: aCm,
    alphaRadS2: alpha,
    aCmMinusRAlpha: aCm - r * alpha,
    frictionForceN: fKin,
    timeToBottomS: t,
    vFinalMs: vF,
    omegaFinalRadS: omegaF,
    kTransFinalJ: kTrans,
    kRotFinalJ: kRot,
    kTotFinalJ: kTot,
    uInitJ,
    energyDissipatedJ: Math.max(0, uInitJ - kTot),
  };
}

export function computeInclineRaceState(params: Rolling65Params): InclineRaceResult {
  const thetaRad = (Math.max(5, Math.min(45, params.rampAngleDeg)) * Math.PI) / 180;
  const h = Math.max(0.4, params.rampHeightM);
  const rampLengthM = h / Math.sin(thetaRad);
  const m = Math.max(0.5, params.rampMassKg);
  const r = Math.max(0.15, params.rampRadiusM);

  const racerA = solveSingleInclineRacer(
    params.raceShapeA,
    thetaRad,
    rampLengthM,
    h,
    m,
    r,
    params.rampMuStatic,
    params.rampMuKinetic,
  );
  const racerB = solveSingleInclineRacer(
    params.raceShapeB,
    thetaRad,
    rampLengthM,
    h,
    m,
    r,
    params.rampMuStatic,
    params.rampMuKinetic,
  );

  const diff = Math.abs(racerA.timeToBottomS - racerB.timeToBottomS);
  let winnerLabel = 'Exact Tie!';
  if (diff > 0.005) {
    winnerLabel =
      racerA.timeToBottomS < racerB.timeToBottomS
        ? `${racerA.shape.shortLabel} Wins!`
        : `${racerB.shape.shortLabel} Wins!`;
  }

  return {
    rampLengthM,
    racerA,
    racerB,
    winnerLabel,
    timeMarginS: diff,
    speedRatioAtoB: racerB.vFinalMs > 1e-6 ? racerA.vFinalMs / racerB.vFinalMs : 1,
  };
}

export function computeBowlingSlipState(params: Rolling65Params): BowlingSlipResult {
  const shape =
    params.slipShape === 'sliding_block'
      ? ROLLING_SHAPES.solid_sphere
      : ROLLING_SHAPES[params.slipShape];
  const c = Math.max(0.1, shape.factorC);
  const m = Math.max(0.5, params.slipMassKg);
  const r = Math.max(0.1, params.slipRadiusM);
  const v0 = params.slipV0Ms;
  const w0 = params.slipOmega0RadS;
  const muK = Math.max(0.02, params.slipMuKinetic);

  const iCm = c * m * r * r;
  const rOmega0Ms = r * w0;
  const vSlipInitMs = v0 - rOmega0Ms;

  const kInitJ = 0.5 * m * v0 * v0 + 0.5 * iCm * w0 * w0;

  if (Math.abs(vSlipInitMs) < 1e-4) {
    return {
      shape,
      v0Ms: v0,
      rOmega0Ms,
      vSlipInitMs: 0,
      regime: 'instant_pure_rolling',
      frictionDirection: 0,
      frictionMagN: 0,
      aCmSlipMs2: 0,
      alphaSlipRadS2: 0,
      tRollS: 0,
      xSlipM: 0,
      vFinalMs: v0,
      omegaFinalRadS: w0,
      reversesDirection: false,
      kInitJ,
      kTransFinalJ: 0.5 * m * v0 * v0,
      kRotFinalJ: 0.5 * iCm * w0 * w0,
      kFinalJ: kInitJ,
      energyDissipatedJ: 0,
      percentEnergyLost: 0,
    };
  }

  // Forward skid (v0 > r ω0) -> kinetic friction backward (-1), slows v and spins up ω
  // Overspin (v0 < r ω0) -> kinetic friction forward (+1), speeds up v and slows down ω
  const frictionDirection: -1 | 1 = vSlipInitMs > 0 ? -1 : 1;
  const frictionMagN = muK * m * GRAVITY_G;
  const aCmSlipMs2 = frictionDirection * muK * GRAVITY_G;
  // Clockwise rolling forward corresponds to positive ω; backward friction (-1) produces positive torque (+r f_k)!
  const alphaSlipRadS2 = (-frictionDirection * frictionMagN * r) / iCm;

  const tRollS = (c * Math.abs(vSlipInitMs)) / ((1 + c) * muK * GRAVITY_G);
  const vFinalMs = (v0 + c * rOmega0Ms) / (1 + c);
  const omegaFinalRadS = vFinalMs / r;
  const xSlipM = v0 * tRollS + 0.5 * aCmSlipMs2 * tRollS * tRollS;

  const kTransFinalJ = 0.5 * m * vFinalMs * vFinalMs;
  const kRotFinalJ = 0.5 * iCm * omegaFinalRadS * omegaFinalRadS;
  const kFinalJ = kTransFinalJ + kRotFinalJ;
  const energyDissipatedJ = Math.max(0, kInitJ - kFinalJ);
  const percentEnergyLost = kInitJ > 1e-9 ? (energyDissipatedJ / kInitJ) * 100 : 0;

  return {
    shape,
    v0Ms: v0,
    rOmega0Ms,
    vSlipInitMs,
    regime: vSlipInitMs > 0 ? 'forward_skid' : 'overspin_peelout',
    frictionDirection,
    frictionMagN,
    aCmSlipMs2,
    alphaSlipRadS2,
    tRollS,
    xSlipM,
    vFinalMs,
    omegaFinalRadS,
    reversesDirection: v0 > 0 && vFinalMs < -0.05,
    kInitJ,
    kTransFinalJ,
    kRotFinalJ,
    kFinalJ,
    energyDissipatedJ,
    percentEnergyLost,
  };
}

export function computeUnknownShapeLabState(
  params: Rolling65Params,
): UnknownShapeLabResult {
  const specimen = MYSTERY_SPECIMENS[params.mysteryId];
  const c = specimen.trueFactorC;
  const h = Math.max(0.4, params.mysteryHeightM);
  const thetaRad = (Math.max(8, Math.min(35, params.mysteryAngleDeg)) * Math.PI) / 180;

  const slopeVSqVsH = (2 * GRAVITY_G) / (1 + c);
  const currentVSquaredM2S2 = slopeVSqVsH * h;
  const currentVFinalMs = Math.sqrt(currentVSquaredM2S2);

  const heights = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
  const trials: UnknownLabTrial[] = heights.map((hm) => {
    const vSq = slopeVSqVsH * hm;
    return { heightM: hm, vFinalMs: Math.sqrt(vSq), vSquaredM2S2: vSq };
  });

  const inferredFactorC = (2 * GRAVITY_G) / slopeVSqVsH - 1;
  const muMinRequired = (c / (1 + c)) * Math.tan(thetaRad);

  return {
    specimen,
    currentVFinalMs,
    currentVSquaredM2S2,
    trials,
    slopeVSqVsH,
    inferredFactorC,
    muMinRequired,
  };
}

export function computeRolling65State(params: Rolling65Params): Rolling65Result {
  return {
    pure: computePureRollingState(params),
    race: computeInclineRaceState(params),
    slip: computeBowlingSlipState(params),
    unknownLab: computeUnknownShapeLabState(params),
  };
}

// ---------------------------------------------------------------------------
// AP Physics C: Mechanics CED Topic 6.5 Suggested Skills (1.B, 2.A, 2.D, 3.A, 3.B)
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
  params: Rolling65Params,
  result: Rolling65Result,
): Skill2ADerivation {
  if (params.mode === 'pure_rolling_kinematics') {
    const p = result.pure;
    return {
      title: 'Total Kinetic Energy of Pure Rolling Body',
      finalExpression: 'K_tot = ½ (1 + c) m v_cm²,   K_rot / K_tot = c / (1 + c)',
      liveCheck: `c = ${p.shape.factorC.toFixed(2)} ⇒ K_tot = ${p.kTotJ.toFixed(1)} J (${p.rotFractionPct.toFixed(1)}% rotational)`,
      steps: [
        { stepNumber: 1, title: 'Sum translational & rotational energy (EK 6.5.A.1)', symbolic: 'K_tot = ½ m v_cm² + ½ I_cm ω²', meaning: 'Add CM kinetic energy and spin energy about the CM.' },
        { stepNumber: 2, title: 'Substitute I_cm = c m r² and ω = v_cm / r (EK 6.5.B.1)', symbolic: 'K_rot = ½ (c m r²)(v_cm / r)² = ½ c m v_cm²', meaning: 'Radius r cancels out identically!' },
        { stepNumber: 3, title: 'Combine terms', symbolic: 'K_tot = ½ (1 + c) m v_cm²', meaning: 'Energy partition depends solely on geometry factor c.' },
      ],
    };
  }

  if (params.mode === 'incline_race_energy') {
    const rA = result.race.racerA;
    return {
      title: 'Rolling Acceleration & Minimum Friction on Incline',
      finalExpression: 'a_cm = g sin θ / (1 + c),   μ_s,min = [c / (1 + c)] tan θ',
      liveCheck: `${rA.shape.shortLabel}: a_cm = ${rA.aCmMs2.toFixed(2)} m/s², μ_min = ${rA.muMinNoSlip.toFixed(3)}`,
      steps: [
        { stepNumber: 1, title: 'Write Newton 2nd Law (Translation & Rotation)', symbolic: 'm g sin θ − f_s = m a_cm,   f_s r = (c m r²) α', meaning: 'Static friction provides the torque that spins up the body.' },
        { stepNumber: 2, title: 'Apply no-slip constraint α = a_cm / r (EK 6.5.B.1)', symbolic: 'f_s = c m a_cm  ⇒  m g sin θ = (1 + c) m a_cm', meaning: 'Both mass m and radius r cancel from a_cm!' },
        { stepNumber: 3, title: 'Require f_s ≤ μ_s m g cos θ', symbolic: '[c / (1 + c)] m g sin θ ≤ μ_s m g cos θ ⇒ μ_s ≥ [c / (1 + c)] tan θ', meaning: 'Hoop (c = 1) needs half tan θ; sphere (c = 2/5) needs only 2/7 tan θ.' },
      ],
    };
  }

  if (params.mode === 'bowling_ball_slip') {
    const sl = result.slip;
    return {
      title: 'Slipping-to-Pure-Rolling Transition (Bowling Ball)',
      finalExpression: 't_roll = c |v₀ − rω₀| / [(1 + c) μ_k g],   v_f = (v₀ + c r ω₀) / (1 + c)',
      liveCheck: `t_roll = ${sl.tRollS.toFixed(2)} s,  v_f = ${sl.vFinalMs.toFixed(2)} m/s,  ΔE = −${sl.energyDissipatedJ.toFixed(1)} J`,
      steps: [
        { stepNumber: 1, title: 'Decoupled slip kinematics (EK 6.5.C.1)', symbolic: 'v(t) = v₀ − μ_k g t,   ω(t) = ω₀ + (μ_k g / c r) t  (for v₀ > rω₀)', meaning: 'While slipping, v(t) ≠ r ω(t); kinetic friction drives both.' },
        { stepNumber: 2, title: 'Impose pure rolling onset v(t_roll) = r ω(t_roll)', symbolic: 'v₀ − μ_k g t_roll = r ω₀ + (μ_k g / c) t_roll', meaning: 'Solve linearly for t_roll.' },
        { stepNumber: 3, title: 'Substitute t_roll back into v(t_roll)', symbolic: 'v_f = (v₀ + c r ω₀) / (1 + c)  (independent of μ_k!)', meaning: 'Final rolling speed and heat lost are strictly independent of μ_k!' },
      ],
    };
  }

  const ul = result.unknownLab;
  return {
    title: 'Linearizing Ramp Exit Data to Determine Mystery c',
    finalExpression: 'v_f² = [2g / (1 + c)] h  ⇒  c = (2g / slope) − 1',
    liveCheck: `Slope = ${ul.slopeVSqVsH.toFixed(2)} m/s² ⇒ c = ${ul.inferredFactorC.toFixed(2)}`,
    steps: [
      { stepNumber: 1, title: 'Conserve mechanical energy for pure rolling (EK 6.5.B.2)', symbolic: 'm g h = ½ m v_f² + ½ (c m r²)(v_f / r)² = ½ (1 + c) m v_f²', meaning: 'Static friction does zero work on the system.' },
      { stepNumber: 2, title: 'Linearize into y = m x form', symbolic: 'v_f² = [2g / (1 + c)] · h', meaning: 'Plotting v_f² vs. h yields a straight line through the origin.' },
      { stepNumber: 3, title: 'Invert slope for dimensionless inertia factor c', symbolic: 'c = (2g / slope) − 1', meaning: 'Identifies internal mass distribution without weighing or opening the object!' },
    ],
  };
}

export interface SkillQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  preset: Partial<Rolling65Params>;
}

export const SKILL_2A_QUESTIONS: SkillQuestion[] = [
  {
    id: '65-2a-1',
    prompt: 'A solid sphere (I = ⅖ m r²) rolls without slipping at speed v_cm. What fraction of its total kinetic energy is rotational?',
    choices: ['2/5 (40%)', '2/7 (28.6%)', '1/2 (50%)', '5/7 (71.4%)'],
    correctIndex: 1,
    explanation: 'K_rot / K_tot = c / (1 + c) = (2/5) / (7/5) = 2/7 ≈ 28.6%.',
    preset: { mode: 'pure_rolling_kinematics', pureShape: 'solid_sphere', pureVCmMs: 6.0 },
  },
  {
    id: '65-2a-2',
    prompt: 'Which symbolic expression gives the minimum static friction coefficient μ_s,min needed for a thin hoop (c = 1) to roll without slipping down an incline of angle θ?',
    choices: ['tan θ', '½ tan θ', '⅖ tan θ', '2 tan θ'],
    correctIndex: 1,
    explanation: 'μ_s,min = [c / (1 + c)] tan θ. For a thin hoop (c = 1), μ_s,min = (1/2) tan θ.',
    preset: { mode: 'incline_race_energy', raceShapeA: 'solid_sphere', raceShapeB: 'thin_hoop', rampAngleDeg: 30, rampMuStatic: 0.35 },
  },
  {
    id: '65-2a-3',
    prompt: 'A solid sphere (c = 2/5) is slid along a bowling alley with initial speed v₀ and zero initial spin (ω₀ = 0). What is its pure rolling speed v_f once slipping ends?',
    choices: ['(1/2) v₀', '(2/5) v₀', '(5/7) v₀', '(2/7) v₀'],
    correctIndex: 2,
    explanation: 'v_f = v₀ / (1 + c) = v₀ / (1 + 2/5) = (5/7) v₀ — independent of m, r, and μ_k!',
    preset: { mode: 'bowling_ball_slip', slipShape: 'solid_sphere', slipV0Ms: 7.0, slipOmega0RadS: 0, slipMuKinetic: 0.2 },
  },
  {
    id: '65-2a-4',
    prompt: 'A solid cylinder (c = 1/2) starts from rest and rolls without slipping down vertical height h. What is its bottom center-of-mass speed v_f?',
    choices: ['√(2gh)', '√(4gh / 3)', '√(gh)', '√(10gh / 7)'],
    correctIndex: 1,
    explanation: 'm g h = ½ (1 + 1/2) m v_f² = ¾ m v_f² ⇒ v_f = √(4gh / 3).',
    preset: { mode: 'incline_race_energy', raceShapeA: 'solid_cylinder', raceShapeB: 'thin_hoop', rampHeightM: 3.0, rampMuStatic: 0.5 },
  },
];

export interface Skill2DPredictionRow {
  perturbation: string;
  targetQuantity: string;
  factor: string;
  reason: string;
}

export function buildSkill2DPredictions(params: Rolling65Params): Skill2DPredictionRow[] {
  if (params.mode === 'pure_rolling_kinematics') {
    return [
      { perturbation: 'Double speed (2 v_cm)', targetQuantity: 'K_tot & K_rot', factor: '4×', reason: 'Both K_trans and K_rot scale ∝ v_cm²' },
      { perturbation: 'Double radius (2 r) at fixed v_cm', targetQuantity: 'ω = v_cm / r', factor: '½×', reason: 'Larger wheel spins half as fast for same v_cm' },
      { perturbation: 'Double radius (2 r) at fixed v_cm', targetQuantity: 'K_tot', factor: '1× (Unchanged!)', reason: 'r cancels out of ½(1+c)m v_cm²' },
    ];
  }
  if (params.mode === 'incline_race_energy') {
    return [
      { perturbation: 'Double mass (2 m) or radius (2 r)', targetQuantity: 'a_cm & finish time', factor: '1× (Unchanged!)', reason: 'm and r cancel in a_cm = g sin θ / (1+c)' },
      { perturbation: 'Quadruple ramp height (4 h)', targetQuantity: 'Bottom speed v_f', factor: '2×', reason: 'v_f = √(2gh/(1+c)) ∝ √h' },
      { perturbation: 'Switch Sphere (2/5) → Hoop (1)', targetQuantity: 'a_cm down ramp', factor: '0.70× (Slower)', reason: '(1 + 2/5)/(1 + 1) = 1.4/2 = 0.70' },
    ];
  }
  if (params.mode === 'bowling_ball_slip') {
    return [
      { perturbation: 'Double lane friction (2 μ_k)', targetQuantity: 'Slip time t_roll & x_slip', factor: '½× (Half)', reason: 't_roll ∝ 1/μ_k' },
      { perturbation: 'Double lane friction (2 μ_k)', targetQuantity: 'Final speed v_f & Heat Lost', factor: '1× (Unchanged!)', reason: 'Higher f_k acts over half the slip distance!' },
      { perturbation: 'Double launch speed (2 v₀, ω₀=0)', targetQuantity: 'Energy Dissipated |ΔE|', factor: '4×', reason: '|ΔE| = [c/(2(1+c))] m v₀² ∝ v₀²' },
    ];
  }
  return [
    { perturbation: 'Double release height (2 h)', targetQuantity: 'v_f² (linearized y)', factor: '2×', reason: 'Direct proportionality v_f² = [2g/(1+c)] h' },
    { perturbation: 'Replace solid sphere → hoop', targetQuantity: 'Slope of v_f² vs. h', factor: '0.70×', reason: 'Larger c lowers slope 2g/(1+c)' },
    { perturbation: 'Double specimen mass (2 m)', targetQuantity: 'Slope of v_f² vs. h', factor: '1× (Unchanged)', reason: 'Mass cancels identically from energy conservation' },
  ];
}

export const SKILL_2D_QUESTIONS: SkillQuestion[] = [
  {
    id: '65-2d-1',
    prompt: 'Two solid spheres—one small (m, r) and one giant (8m, 2r)—roll without slipping from rest down the same incline. How do their finish speeds compare?',
    choices: ['Giant sphere is 2× faster', 'Small sphere is 2× faster', 'Exact tie (1×): independent of m and r!', 'Giant sphere is 4× faster'],
    correctIndex: 2,
    explanation: 'Both share c = 2/5, so a_cm = (5/7) g sin θ and v_f = √(10gh/7) are strictly independent of mass m and radius r!',
    preset: { mode: 'incline_race_energy', raceShapeA: 'solid_sphere', raceShapeB: 'solid_sphere', rampMuStatic: 0.5 },
  },
  {
    id: '65-2d-2',
    prompt: 'A bowling ball (ω₀ = 0) slides on a rough floor with kinetic friction μ_k until pure rolling begins. If μ_k is DOUBLED, how do slip duration t_roll and total heat dissipated |ΔE| change?',
    choices: ['t_roll halves; |ΔE| doubles', 't_roll halves; |ΔE| stays EXACTLY the same!', 'Both t_roll and |ΔE| stay the same', 'Both t_roll and |ΔE| halve'],
    correctIndex: 1,
    explanation: 't_roll = c v₀ / [(1+c) μ_k g] halves, but v_f = v₀/(1+c) is independent of μ_k, so K_f and |ΔE| = K₀ − K_f remain unchanged!',
    preset: { mode: 'bowling_ball_slip', slipShape: 'solid_sphere', slipV0Ms: 7.0, slipOmega0RadS: 0, slipMuKinetic: 0.4 },
  },
  {
    id: '65-2d-3',
    prompt: 'If a rolling wheel’s radius r is doubled while keeping its center-of-mass speed v_cm constant (pure rolling), how does its total kinetic energy K_tot change?',
    choices: ['Increases by 4×', 'Increases by 2×', 'Decreases by ½×', 'Stays unchanged (1×)'],
    correctIndex: 3,
    explanation: 'I ∝ r² while ω = v_cm/r ∝ 1/r, so K_rot = ½ I ω² ∝ r²(1/r²) = 1×! K_tot = ½(1+c)m v_cm² does not depend on r.',
    preset: { mode: 'pure_rolling_kinematics', pureShape: 'solid_cylinder', pureRadiusM: 1.0, pureVCmMs: 6.0 },
  },
];

export const SKILL_3A_PROCEDURE_STEPS = [
  { step: '1. Prevent Slipping', detail: 'Choose a moderate ramp angle θ ≤ 20° on a high-grip track so μ_s > tan θ / 2 guarantees pure rolling even for a thin hoop (c = 1).' },
  { step: '2. Measure Controlled h & Exit v_f', detail: 'Release the sealed mystery object from rest at 6 known vertical heights h (0.5–3.0 m) using a meterstick, and time its transit past bottom photogates to find v_f.' },
  { step: '3. Linearize Data (1.B + 3.A)', detail: 'Plot v_f² on the vertical axis versus release height h on the horizontal axis; fit a straight line through the origin to extract slope m = 2g / (1 + c).' },
  { step: '4. Compute Geometry Factor c', detail: 'Evaluate c = (2g / m) − 1 and match against theoretical factors (0.40 solid sphere, 0.50 solid disk, 0.67 hollow sphere, 1.00 hoop).' },
];

export const SKILL_3A_QUESTIONS: SkillQuestion[] = [
  {
    id: '65-3a-1',
    prompt: 'To determine an opaque cylinder’s inertia factor c = I/(mr²) from a linear graph using a ramp and photogate, which axes yield a straight line whose slope directly determines c?',
    choices: ['v_f vs. h', 'v_f² vs. h (slope = 2g / (1 + c))', 'h vs. m', 't vs. θ'],
    correctIndex: 1,
    explanation: 'From m g h = ½(1+c)m v_f², squaring speed gives linear equation v_f² = [2g/(1+c)] h with zero intercept.',
    preset: { mode: 'unknown_shape_lab', mysteryId: 'specimen_beta', mysteryHeightM: 2.0 },
  },
  {
    id: '65-3a-2',
    prompt: 'During the unknown-shape ramp lab, a student tilts the ramp to 55° on a polished low-friction board so the object visibly slips. How does slipping distort the inferred value of c?',
    choices: [
      'Slipping makes energy dissipate via f_k, lowering v_f² and artificially INFLATING the apparent c!',
      'Slipping has no effect because total energy is always conserved',
      'Slipping increases v_f² above √(2gh)',
      'Slipping cancels out mass',
    ],
    correctIndex: 0,
    explanation: 'EK 6.5.C.2: Kinetic friction dissipates energy during slipping, reducing exit v_f² below 2gh/(1+c), which makes the slope smaller and falsely inflates c = 2g/slope − 1.',
    preset: { mode: 'incline_race_energy', raceShapeA: 'solid_sphere', raceShapeB: 'thin_hoop', rampAngleDeg: 42, rampMuStatic: 0.15 },
  },
];

export interface Skill3BClaim {
  id: string;
  statement: string;
  isTrue: boolean;
  cedRef: string;
  explanation: string;
  preset: Partial<Rolling65Params>;
}

export const SKILL_3B_CLAIMS: Skill3BClaim[] = [
  {
    id: '65-3b-1',
    statement: 'When a wheel rolls down an incline without slipping, the static friction force acting uphill dissipates mechanical energy into heat.',
    isTrue: false,
    cedRef: 'EK 6.5.B.2',
    explanation:
      'FALSE! In ideal rolling without slipping, the contact point has instantaneous velocity v_contact = v_cm − rω = 0, so static friction does ZERO net work (it converts translational K into rotational K with zero dissipation!).',
    preset: { mode: 'incline_race_energy', raceShapeA: 'solid_sphere', raceShapeB: 'thin_hoop', rampAngleDeg: 25, rampMuStatic: 0.5 },
  },
  {
    id: '65-3b-2',
    statement: 'At any instant during pure rolling across flat ground, the top of the wheel moves at 2 v_cm while the bottom contact point is instantaneously at rest (v = 0).',
    isTrue: true,
    cedRef: 'EK 6.5.B.1',
    explanation:
      'TRUE! Superposing CM translation (+v_cm) with rim rotation (±rω = ±v_cm) gives v_top = v_cm + rω = 2 v_cm and v_bottom = v_cm − rω = 0.',
    preset: { mode: 'pure_rolling_kinematics', pureShape: 'solid_cylinder', pureVCmMs: 6.0 },
  },
  {
    id: '65-3b-3',
    statement: 'While a bowling ball is slipping along the lane before pure rolling begins, the equation a_cm = r α still holds because friction supplies the torque.',
    isTrue: false,
    cedRef: 'EK 6.5.C.1',
    explanation:
      'FALSE! During slipping, CM motion and rotation are decoupled: a_cm = −μ_k g (decelerating) while α = +μ_k g / (c r) (spinning up), so a_cm ≠ r α!',
    preset: { mode: 'bowling_ball_slip', slipShape: 'solid_sphere', slipV0Ms: 7.0, slipOmega0RadS: 0, slipMuKinetic: 0.2 },
  },
  {
    id: '65-3b-4',
    statement: 'If a bowling ball is thrown forward with strong enough backspin (r ω₀ < −v₀ / c), kinetic friction can slow it to a stop and cause it to roll BACKWARD!',
    isTrue: true,
    cedRef: 'EK 6.5.C.1 & 6.5.C.2',
    explanation:
      'TRUE! Final pure-rolling velocity is v_f = (v₀ + c r ω₀)/(1 + c). When c r ω₀ < −v₀, v_f < 0 — the ball reverses direction once forward translation drops to zero while backspin persists!',
    preset: { mode: 'bowling_ball_slip', slipShape: 'solid_sphere', slipV0Ms: 4.0, slipOmega0RadS: -45, slipMuKinetic: 0.25 },
  },
  {
    id: '65-3b-5',
    statement: 'In a pure-rolling race down a ramp, a solid sphere always beats a thin hoop regardless of their masses or radii.',
    isTrue: true,
    cedRef: 'EK 6.5.A.1 & 6.5.B.1',
    explanation:
      'TRUE! Solid sphere puts only 2/7 of its kinetic energy into rotation (a = 5/7 g sin θ), whereas thin hoop puts 1/2 into rotation (a = 1/2 g sin θ) — independent of m and r.',
    preset: { mode: 'incline_race_energy', raceShapeA: 'solid_sphere', raceShapeB: 'thin_hoop', rampAngleDeg: 25, rampMuStatic: 0.5 },
  },
  {
    id: '65-3b-6',
    statement: 'When a wheel is overspinning (r ω₀ > v₀, peeling out), kinetic friction points FORWARD to accelerate the center of mass while slowing the spin.',
    isTrue: true,
    cedRef: 'EK 6.5.C.1 & 6.5.C.2',
    explanation:
      'TRUE! The contact point slips backward relative to the ground (v_contact = v₀ − rω₀ < 0), so kinetic friction pushes FORWARD (+x), speeding up v_cm and reducing ω until v_cm = rω.',
    preset: { mode: 'bowling_ball_slip', slipShape: 'solid_cylinder', slipV0Ms: 3.0, slipOmega0RadS: 36, slipMuKinetic: 0.25 },
  },
];
