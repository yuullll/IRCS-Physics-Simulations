// Pure physics & AP Physics C: Mechanics CED Topic 5.5 calculations
// Topic 5.5: Rotational Equilibrium and Newton's First Law in Rotational Form
// Single-plane rotation (xy-plane, rotation axis along +/- z per CED Boundary Statement)

export type RotEq55Mode =
  | 'equilibrium_matrix'
  | 'dynamic_spin'
  | 'static_beam'
  | 'cantilever_cable';

export type RotEq55SkillTab = '1A' | '2A' | '2C' | '3B';

export type EquilibriumQuadrant =
  | 'both'
  | 'rotational_only'
  | 'translational_only'
  | 'neither';

export interface MatrixForceInput {
  id: 'F1' | 'F2';
  label: string;
  color: string;
  /** Position along rigid rod from CM in meters, range [-1.8, +1.8] */
  positionFromCmM: number;
  /** Magnitude in Newtons, range [0, 60] */
  magnitudeN: number;
  /** Direction angle in degrees (0 = +x right, 90 = +y up, -90 = -y down) */
  angleDeg: number;
}

export interface RotEq55Params {
  mode: RotEq55Mode;
  isPlaying: boolean;

  // Mode 1: 2x2 Equilibrium Matrix (Translational vs Rotational, EK 5.5.A.1)
  rodMassKg: number;
  rodLengthM: number;
  matrixInitialVx: number;
  matrixInitialOmega: number;
  matrixForces: [MatrixForceInput, MatrixForceInput];
  showPointMassFbd: boolean;

  // Mode 2: Dynamic Spin / Newton's 1st Law in Rotational Form (EK 5.5.A.1.iii & 5.5.A.2)
  flywheelInertiaKgM2: number;
  flywheelInitialOmega: number;
  ccwForceN: number;
  ccwRadiusM: number;
  cwForceN: number;
  cwRadiusM: number;
  bearingDragNm: number;

  // Mode 3: Static Beam & Dual Supports (EK 5.5.A.1.i-ii)
  beamLengthM: number;
  beamMassKg: number;
  supportAM: number;
  supportBM: number;
  loadMassKg: number;
  loadPosM: number;
  chosenPivotM: number;

  // Mode 4: Wall & Cable Cantilever Strut (EK 5.5.A.1.i-ii)
  strutLengthM: number;
  strutMassKg: number;
  signMassKg: number;
  signPosM: number;
  cableAttachM: number;
  cableAngleDeg: number;
  manualTensionMode: boolean;
  manualTensionN: number;

  // Shared visual guides
  showForceVectors: boolean;
  showLeverArms: boolean;
  showTorqueArcs: boolean;
}

export const GRAVITY_MPS2 = 9.8;
export const EQ_FORCE_TOL_N = 0.25;
export const EQ_TORQUE_TOL_NM = 0.25;

export const DEFAULT_ROTEQ55_PARAMS: RotEq55Params = {
  mode: 'equilibrium_matrix',
  isPlaying: false,

  // Default Mode 1: Rotational Equilibrium ONLY (Στ = 0, ΣF ≠ 0) — iconic EK 5.5.A.1 demo
  rodMassKg: 4.0,
  rodLengthM: 3.6,
  matrixInitialVx: 0.0,
  matrixInitialOmega: 0.0,
  matrixForces: [
    {
      id: 'F1',
      label: 'F₁',
      color: '#38bdf8',
      positionFromCmM: -1.2,
      magnitudeN: 20,
      angleDeg: 90,
    },
    {
      id: 'F2',
      label: 'F₂',
      color: '#34d399',
      positionFromCmM: 1.2,
      magnitudeN: 20,
      angleDeg: 90,
    },
  ],
  showPointMassFbd: true,

  // Default Mode 2: Steady Constant-ω Cruise with balanced opposing torques (Στ = 0, ω₀ ≠ 0)
  flywheelInertiaKgM2: 3.0,
  flywheelInitialOmega: 2.2,
  ccwForceN: 24,
  ccwRadiusM: 1.0,
  cwForceN: 16,
  cwRadiusM: 1.5,
  bearingDragNm: 0.0,

  // Default Mode 3: 4.0 m beam on two load-cell supports
  beamLengthM: 4.0,
  beamMassKg: 6.0,
  supportAM: 0.5,
  supportBM: 3.0,
  loadMassKg: 10.0,
  loadPosM: 2.2,
  chosenPivotM: 0.5,

  // Default Mode 4: Wall-hinged boom with angled cable
  strutLengthM: 4.0,
  strutMassKg: 8.0,
  signMassKg: 12.0,
  signPosM: 3.4,
  cableAttachM: 3.0,
  cableAngleDeg: 35,
  manualTensionMode: false,
  manualTensionN: 260,

  showForceVectors: true,
  showLeverArms: true,
  showTorqueArcs: true,
};

export interface EvaluatedMatrixForce {
  id: 'F1' | 'F2';
  label: string;
  color: string;
  rM: number;
  magnitudeN: number;
  angleDeg: number;
  fxN: number;
  fyN: number;
  torqueZNm: number;
  leverArmM: number;
}

export interface EquilibriumMatrixResult {
  forces: EvaluatedMatrixForce[];
  netFxN: number;
  netFyN: number;
  netForceMagN: number;
  netTorqueZNm: number;
  rodInertiaKgM2: number;
  accelCmXMps2: number;
  accelCmYMps2: number;
  accelCmMagMps2: number;
  alphaRadS2: number;
  isTranslationalEq: boolean;
  isRotationalEq: boolean;
  quadrant: EquilibriumQuadrant;
  quadrantLabel: string;
  motionSummary: string;
}

export interface DynamicSpinResult {
  tauCcwNm: number;
  tauCwNm: number;
  dragTorqueNm: number;
  netTorqueNm: number;
  inertiaKgM2: number;
  alphaRadS2: number;
  initialOmegaRadS: number;
  isRotationalEq: boolean;
  isStaticEq: boolean;
  isDynamicCruiseEq: boolean;
  regimeLabel: string;
  omegaAt3sRadS: number;
  angularMotionCurve: Array<{ t: number; omega: number }>;
}

export interface BeamForceEntry {
  id: string;
  label: string;
  color: string;
  positionM: number;
  fyN: number;
  rFromPivotM: number;
  torqueAboutPivotNm: number;
}

export interface StaticBeamResult {
  beamWeightN: number;
  loadWeightN: number;
  totalDownwardN: number;
  supportAM: number;
  supportBM: number;
  normalAN: number;
  normalBN: number;
  isTipping: boolean;
  tippingDirection: 'none' | 'cw_over_B' | 'ccw_over_A';
  tippingTorqueNm: number;
  maxOverhangLoadPosM: number;
  chosenPivotM: number;
  forces: BeamForceEntry[];
  netFyN: number;
  netTorqueAboutPivotNm: number;
  isRotationalEq: boolean;
  isTranslationalEq: boolean;
}

export interface CantileverForceEntry {
  id: string;
  label: string;
  color: string;
  positionM: number;
  fxN: number;
  fyN: number;
  torqueAboutHingeNm: number;
}

export interface CantileverResult {
  strutWeightN: number;
  signWeightN: number;
  leverArmCableM: number;
  equilibriumTensionN: number;
  activeTensionN: number;
  tensionTxN: number;
  tensionTyN: number;
  hingeHxN: number;
  hingeHyN: number;
  hingeMagN: number;
  hingeAngleDeg: number;
  netTorqueHingeNm: number;
  strutInertiaHingeKgM2: number;
  alphaRadS2: number;
  isRotationalEq: boolean;
  isTranslationalEq: boolean;
  forces: CantileverForceEntry[];
}

export interface RotEq55Result {
  matrix: EquilibriumMatrixResult;
  spin: DynamicSpinResult;
  beam: StaticBeamResult;
  cantilever: CantileverResult;
  activeNetTorqueNm: number;
  activeNetForceN: number;
  activeAlphaRadS2: number;
  activeIsRotationalEq: boolean;
  activeIsTranslationalEq: boolean;
  activeStatusLabel: string;
}

export function evaluateEquilibriumMatrix(p: RotEq55Params): EquilibriumMatrixResult {
  const rodInertiaKgM2 = (1 / 12) * p.rodMassKg * p.rodLengthM * p.rodLengthM;

  let netFxN = 0;
  let netFyN = 0;
  let netTorqueZNm = 0;

  const forces: EvaluatedMatrixForce[] = p.matrixForces.map((f) => {
    const rad = (f.angleDeg * Math.PI) / 180;
    const fxN = f.magnitudeN * Math.cos(rad);
    const fyN = f.magnitudeN * Math.sin(rad);
    // Position vector r = (rM, 0, 0), F = (fxN, fyN, 0) => tau_z = r_x * F_y
    const torqueZNm = f.positionFromCmM * fyN;
    const leverArmM = Math.abs(f.positionFromCmM * Math.sin(rad));

    netFxN += fxN;
    netFyN += fyN;
    netTorqueZNm += torqueZNm;

    return {
      id: f.id,
      label: f.label,
      color: f.color,
      rM: f.positionFromCmM,
      magnitudeN: f.magnitudeN,
      angleDeg: f.angleDeg,
      fxN,
      fyN,
      torqueZNm,
      leverArmM,
    };
  });

  const netForceMagN = Math.hypot(netFxN, netFyN);
  const isTranslationalEq = netForceMagN <= EQ_FORCE_TOL_N;
  const isRotationalEq = Math.abs(netTorqueZNm) <= EQ_TORQUE_TOL_NM;

  const accelCmXMps2 = isTranslationalEq ? 0 : netFxN / Math.max(0.1, p.rodMassKg);
  const accelCmYMps2 = isTranslationalEq ? 0 : netFyN / Math.max(0.1, p.rodMassKg);
  const accelCmMagMps2 = Math.hypot(accelCmXMps2, accelCmYMps2);
  const alphaRadS2 = isRotationalEq ? 0 : netTorqueZNm / Math.max(0.05, rodInertiaKgM2);

  let quadrant: EquilibriumQuadrant;
  let quadrantLabel: string;
  let motionSummary: string;

  if (isTranslationalEq && isRotationalEq) {
    quadrant = 'both';
    quadrantLabel = 'Full Equilibrium (ΣF = 0 & Στ = 0)';
    motionSummary = 'Constant v_cm and constant ω (Newton’s 1st Law in both forms).';
  } else if (!isTranslationalEq && isRotationalEq) {
    quadrant = 'rotational_only';
    quadrantLabel = 'Rotational Eq. Only (Στ = 0, ΣF ≠ 0)';
    motionSummary = 'Center of mass accelerates (a_cm ≠ 0), yet angular velocity ω stays constant!';
  } else if (isTranslationalEq && !isRotationalEq) {
    quadrant = 'translational_only';
    quadrantLabel = 'Translational Eq. Only (ΣF = 0, Στ ≠ 0)';
    motionSummary = 'Pure couple! CM stays at constant velocity (a_cm = 0) while ω changes (α ≠ 0).';
  } else {
    quadrant = 'neither';
    quadrantLabel = 'Neither Equilibrium (ΣF ≠ 0 & Στ ≠ 0)';
    motionSummary = 'Unbalanced forces & torques: both v_cm and ω are changing.';
  }

  return {
    forces,
    netFxN,
    netFyN,
    netForceMagN,
    netTorqueZNm,
    rodInertiaKgM2,
    accelCmXMps2,
    accelCmYMps2,
    accelCmMagMps2,
    alphaRadS2,
    isTranslationalEq,
    isRotationalEq,
    quadrant,
    quadrantLabel,
    motionSummary,
  };
}

export function evaluateDynamicSpin(p: RotEq55Params): DynamicSpinResult {
  const tauCcwNm = p.ccwForceN * p.ccwRadiusM;
  const tauCwNm = -p.cwForceN * p.cwRadiusM;
  const rawDriveTorque = tauCcwNm + tauCwNm;

  // Bearing drag opposes motion (or opposes impending drive if ω₀ = 0)
  let dragTorqueNm = 0;
  if (p.bearingDragNm > 1e-6) {
    if (Math.abs(p.flywheelInitialOmega) > 1e-4) {
      dragTorqueNm = -Math.sign(p.flywheelInitialOmega) * p.bearingDragNm;
    } else if (Math.abs(rawDriveTorque) > p.bearingDragNm) {
      dragTorqueNm = -Math.sign(rawDriveTorque) * p.bearingDragNm;
    } else {
      dragTorqueNm = -rawDriveTorque;
    }
  }

  const netTorqueNm = rawDriveTorque + dragTorqueNm;
  const isRotationalEq = Math.abs(netTorqueNm) <= EQ_TORQUE_TOL_NM;
  const alphaRadS2 = isRotationalEq ? 0 : netTorqueNm / Math.max(0.2, p.flywheelInertiaKgM2);
  const isStaticEq = isRotationalEq && Math.abs(p.flywheelInitialOmega) < 0.05;
  const isDynamicCruiseEq = isRotationalEq && Math.abs(p.flywheelInitialOmega) >= 0.05;

  let regimeLabel: string;
  if (isStaticEq) {
    regimeLabel = 'Static Rotational Eq. (ω = 0, Στ = 0)';
  } else if (isDynamicCruiseEq) {
    regimeLabel = 'Dynamic Rotational Eq. (ω = const ≠ 0, Στ = 0)';
  } else if (
    Math.abs(p.flywheelInitialOmega) > 0.05 &&
    Math.sign(alphaRadS2) !== Math.sign(p.flywheelInitialOmega)
  ) {
    regimeLabel = 'Unbalanced Braking (Στ opposes ω ⇒ α ≠ 0)';
  } else {
    regimeLabel = 'Unbalanced Spin-Up (Στ ≠ 0 ⇒ ω changing)';
  }

  const angularMotionCurve: Array<{ t: number; omega: number }> = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * 4.0;
    angularMotionCurve.push({
      t,
      omega: p.flywheelInitialOmega + alphaRadS2 * t,
    });
  }

  return {
    tauCcwNm,
    tauCwNm,
    dragTorqueNm,
    netTorqueNm,
    inertiaKgM2: p.flywheelInertiaKgM2,
    alphaRadS2,
    initialOmegaRadS: p.flywheelInitialOmega,
    isRotationalEq,
    isStaticEq,
    isDynamicCruiseEq,
    regimeLabel,
    omegaAt3sRadS: p.flywheelInitialOmega + alphaRadS2 * 3.0,
    angularMotionCurve,
  };
}

export function evaluateStaticBeam(p: RotEq55Params): StaticBeamResult {
  const L = Math.max(2.0, p.beamLengthM);
  const xA = Math.min(p.supportAM, p.supportBM - 0.5);
  const xB = Math.max(p.supportBM, xA + 0.5);
  const span = Math.max(0.5, xB - xA);
  const xCm = L / 2;
  const xLoad = Math.max(0, Math.min(L, p.loadPosM));
  const xPivot = Math.max(0, Math.min(L, p.chosenPivotM));

  const beamWeightN = p.beamMassKg * GRAVITY_MPS2;
  const loadWeightN = p.loadMassKg * GRAVITY_MPS2;
  const totalDownwardN = beamWeightN + loadWeightN;

  // Taking moments about A: F_NB * (xB - xA) = W_beam * (xCm - xA) + W_load * (xLoad - xA)
  const rawNormalBN = (beamWeightN * (xCm - xA) + loadWeightN * (xLoad - xA)) / span;
  const rawNormalAN = totalDownwardN - rawNormalBN;

  let normalAN = rawNormalAN;
  let normalBN = rawNormalBN;
  let isTipping = false;
  let tippingDirection: 'none' | 'cw_over_B' | 'ccw_over_A' = 'none';
  let tippingTorqueNm = 0;

  if (rawNormalAN < -1e-4) {
    // Tipping clockwise over right support B (left support A cannot pull down!)
    isTipping = true;
    tippingDirection = 'cw_over_B';
    normalAN = 0;
    normalBN = totalDownwardN;
    // Net torque about support B: beam weight CCW (+) vs load weight CW (-)
    tippingTorqueNm = -beamWeightN * (xCm - xB) - loadWeightN * (xLoad - xB);
  } else if (rawNormalBN < -1e-4) {
    // Tipping counterclockwise over left support A
    isTipping = true;
    tippingDirection = 'ccw_over_A';
    normalBN = 0;
    normalAN = totalDownwardN;
    tippingTorqueNm = -beamWeightN * (xCm - xA) - loadWeightN * (xLoad - xA);
  } else {
    normalAN = Math.max(0, rawNormalAN);
    normalBN = Math.max(0, rawNormalBN);
  }

  // Max overhang xLoad to the right of xB before tipping CW over B
  const maxOverhangLoadPosM =
    loadWeightN > 1e-6
      ? Math.min(L, xB + (beamWeightN * Math.max(0, xB - xCm)) / loadWeightN)
      : L;

  const rawForces: Array<{ id: string; label: string; color: string; positionM: number; fyN: number }> = [
    { id: 'NA', label: 'F_N,A', color: '#34d399', positionM: xA, fyN: normalAN },
    { id: 'NB', label: 'F_N,B', color: '#38bdf8', positionM: xB, fyN: normalBN },
    { id: 'Wbeam', label: 'M_beam g', color: '#fbbf24', positionM: xCm, fyN: -beamWeightN },
    { id: 'Wload', label: 'm_load g', color: '#fb7185', positionM: xLoad, fyN: -loadWeightN },
  ];

  let netFyN = 0;
  let netTorqueAboutPivotNm = 0;

  const forces: BeamForceEntry[] = rawForces.map((rf) => {
    const rFromPivotM = rf.positionM - xPivot;
    const torqueAboutPivotNm = rFromPivotM * rf.fyN;
    netFyN += rf.fyN;
    netTorqueAboutPivotNm += torqueAboutPivotNm;
    return {
      ...rf,
      rFromPivotM,
      torqueAboutPivotNm,
    };
  });

  // If tipping, report net torque about the active fulcrum support so physics & visuals align
  const effectiveTorque = isTipping ? tippingTorqueNm : netTorqueAboutPivotNm;
  const isRotationalEq = !isTipping && Math.abs(netTorqueAboutPivotNm) <= EQ_TORQUE_TOL_NM;
  const isTranslationalEq = !isTipping && Math.abs(netFyN) <= EQ_FORCE_TOL_N;

  return {
    beamWeightN,
    loadWeightN,
    totalDownwardN,
    supportAM: xA,
    supportBM: xB,
    normalAN,
    normalBN,
    isTipping,
    tippingDirection,
    tippingTorqueNm,
    maxOverhangLoadPosM,
    chosenPivotM: xPivot,
    forces,
    netFyN,
    netTorqueAboutPivotNm: effectiveTorque,
    isRotationalEq,
    isTranslationalEq,
  };
}

export function evaluateCantilever(p: RotEq55Params): CantileverResult {
  const L = Math.max(2.0, p.strutLengthM);
  const xSign = Math.max(0.4, Math.min(L, p.signPosM));
  const xCable = Math.max(0.8, Math.min(L, p.cableAttachM));
  const thetaRad = (Math.max(15, Math.min(75, p.cableAngleDeg)) * Math.PI) / 180;

  const strutWeightN = p.strutMassKg * GRAVITY_MPS2;
  const signWeightN = p.signMassKg * GRAVITY_MPS2;
  const leverArmCableM = xCable * Math.sin(thetaRad);

  // Equilibrium about wall hinge (x = 0): T_eq * x_c * sin(theta) = W_strut*(L/2) + W_sign*x_sign
  const clockwiseTorqueMag = strutWeightN * (L / 2) + signWeightN * xSign;
  const equilibriumTensionN = clockwiseTorqueMag / Math.max(0.05, leverArmCableM);

  const activeTensionN = p.manualTensionMode ? p.manualTensionN : equilibriumTensionN;
  const tensionTxN = -activeTensionN * Math.cos(thetaRad);
  const tensionTyN = activeTensionN * Math.sin(thetaRad);

  // Hinge supplies reaction forces keeping hinge pin anchored:
  const hingeHxN = -tensionTxN;
  const hingeHyN = strutWeightN + signWeightN - tensionTyN;
  const hingeMagN = Math.hypot(hingeHxN, hingeHyN);
  const hingeAngleDeg = (Math.atan2(hingeHyN, hingeHxN) * 180) / Math.PI;

  const netTorqueHingeNm = activeTensionN * leverArmCableM - clockwiseTorqueMag;
  const strutInertiaHingeKgM2 =
    (1 / 3) * p.strutMassKg * L * L + p.signMassKg * xSign * xSign;

  const isRotationalEq = Math.abs(netTorqueHingeNm) <= EQ_TORQUE_TOL_NM;
  const alphaRadS2 = isRotationalEq ? 0 : netTorqueHingeNm / Math.max(0.5, strutInertiaHingeKgM2);
  const isTranslationalEq = isRotationalEq;

  const forces: CantileverForceEntry[] = [
    {
      id: 'Hinge',
      label: 'Hinge H',
      color: '#a78bfa',
      positionM: 0,
      fxN: hingeHxN,
      fyN: hingeHyN,
      torqueAboutHingeNm: 0,
    },
    {
      id: 'Wstrut',
      label: 'M_strut g',
      color: '#fbbf24',
      positionM: L / 2,
      fxN: 0,
      fyN: -strutWeightN,
      torqueAboutHingeNm: -(L / 2) * strutWeightN,
    },
    {
      id: 'CableT',
      label: 'Cable T',
      color: '#34d399',
      positionM: xCable,
      fxN: tensionTxN,
      fyN: tensionTyN,
      torqueAboutHingeNm: activeTensionN * leverArmCableM,
    },
    {
      id: 'Wsign',
      label: 'm_sign g',
      color: '#fb7185',
      positionM: xSign,
      fxN: 0,
      fyN: -signWeightN,
      torqueAboutHingeNm: -xSign * signWeightN,
    },
  ];

  return {
    strutWeightN,
    signWeightN,
    leverArmCableM,
    equilibriumTensionN,
    activeTensionN,
    tensionTxN,
    tensionTyN,
    hingeHxN,
    hingeHyN,
    hingeMagN,
    hingeAngleDeg,
    netTorqueHingeNm,
    strutInertiaHingeKgM2,
    alphaRadS2,
    isRotationalEq,
    isTranslationalEq,
    forces,
  };
}

export function computeRotEq55State(p: RotEq55Params): RotEq55Result {
  const matrix = evaluateEquilibriumMatrix(p);
  const spin = evaluateDynamicSpin(p);
  const beam = evaluateStaticBeam(p);
  const cantilever = evaluateCantilever(p);

  if (p.mode === 'equilibrium_matrix') {
    return {
      matrix,
      spin,
      beam,
      cantilever,
      activeNetTorqueNm: matrix.netTorqueZNm,
      activeNetForceN: matrix.netForceMagN,
      activeAlphaRadS2: matrix.alphaRadS2,
      activeIsRotationalEq: matrix.isRotationalEq,
      activeIsTranslationalEq: matrix.isTranslationalEq,
      activeStatusLabel: matrix.quadrantLabel,
    };
  }

  if (p.mode === 'dynamic_spin') {
    return {
      matrix,
      spin,
      beam,
      cantilever,
      activeNetTorqueNm: spin.netTorqueNm,
      activeNetForceN: 0,
      activeAlphaRadS2: spin.alphaRadS2,
      activeIsRotationalEq: spin.isRotationalEq,
      activeIsTranslationalEq: true,
      activeStatusLabel: spin.regimeLabel,
    };
  }

  if (p.mode === 'static_beam') {
    return {
      matrix,
      spin,
      beam,
      cantilever,
      activeNetTorqueNm: beam.netTorqueAboutPivotNm,
      activeNetForceN: Math.abs(beam.netFyN),
      activeAlphaRadS2: beam.isTipping ? beam.tippingTorqueNm / Math.max(1, (1 / 3) * p.beamMassKg * p.beamLengthM * p.beamLengthM) : 0,
      activeIsRotationalEq: beam.isRotationalEq,
      activeIsTranslationalEq: beam.isTranslationalEq,
      activeStatusLabel: beam.isTipping
        ? beam.tippingDirection === 'cw_over_B'
          ? 'Tipping CW over Support B (Στ ≠ 0)'
          : 'Tipping CCW over Support A (Στ ≠ 0)'
        : 'Static Equilibrium (ΣF = 0 & Στ = 0)',
    };
  }

  return {
    matrix,
    spin,
    beam,
    cantilever,
    activeNetTorqueNm: cantilever.netTorqueHingeNm,
    activeNetForceN: cantilever.isRotationalEq ? 0 : Math.abs(cantilever.netTorqueHingeNm) / Math.max(1, p.cableAttachM),
    activeAlphaRadS2: cantilever.alphaRadS2,
    activeIsRotationalEq: cantilever.isRotationalEq,
    activeIsTranslationalEq: cantilever.isTranslationalEq,
    activeStatusLabel: cantilever.isRotationalEq
      ? 'Static Equilibrium (Στ_hinge = 0)'
      : cantilever.netTorqueHingeNm > 0
      ? 'Excess Cable Tension (Lifting CCW, α > 0)'
      : 'Insufficient Tension (Sagging CW, α < 0)',
  };
}

// ── AP CED SUGGESTED SKILLS (1.A, 2.A, 2.C, 3.B) ─────────────────────────────

export interface Skill1AAuditRow {
  label: string;
  color: string;
  locationText: string;
  forceText: string;
  torqueText: string;
}

export interface Skill1ARepresentation {
  title: string;
  subtitle: string;
  rows: Skill1AAuditRow[];
  sumForceText: string;
  sumTorqueText: string;
  rotEqBadge: string;
  transEqBadge: string;
  caption: string;
}

export function buildSkill1ADiagramData(
  p: RotEq55Params,
  res: RotEq55Result,
): Skill1ARepresentation {
  if (p.mode === 'equilibrium_matrix') {
    const m = res.matrix;
    return {
      title: 'Rigid-Body Force Diagram & Torque Table',
      subtitle: 'EK 5.5.A.1.i: Force locations determine Στ independently of ΣF.',
      rows: m.forces.map((f) => ({
        label: f.label,
        color: f.color,
        locationText: `${f.rM >= 0 ? '+' : ''}${f.rM.toFixed(1)} m`,
        forceText: `(${f.fxN.toFixed(0)}, ${f.fyN.toFixed(0)}) N`,
        torqueText: `${f.torqueZNm >= 0 ? '+' : ''}${f.torqueZNm.toFixed(1)} N·m`,
      })),
      sumForceText: `|ΣF| = ${m.netForceMagN.toFixed(1)} N`,
      sumTorqueText: `Στ_cm = ${m.netTorqueZNm >= 0 ? '+' : ''}${m.netTorqueZNm.toFixed(1)} N·m`,
      rotEqBadge: m.isRotationalEq ? 'Rotational Eq (ω = const)' : 'Unbalanced τ (α ≠ 0)',
      transEqBadge: m.isTranslationalEq ? 'Translational Eq (a_cm = 0)' : 'Unbalanced F (a_cm ≠ 0)',
      caption: m.motionSummary,
    };
  }

  if (p.mode === 'dynamic_spin') {
    const s = res.spin;
    const rows: Skill1AAuditRow[] = [
      {
        label: 'F_CCW',
        color: '#34d399',
        locationText: `r₁ = ${p.ccwRadiusM.toFixed(2)} m`,
        forceText: `${p.ccwForceN.toFixed(0)} N (tan)`,
        torqueText: `+${s.tauCcwNm.toFixed(1)} N·m`,
      },
      {
        label: 'F_CW',
        color: '#fb7185',
        locationText: `r₂ = ${p.cwRadiusM.toFixed(2)} m`,
        forceText: `${p.cwForceN.toFixed(0)} N (tan)`,
        torqueText: `${s.tauCwNm.toFixed(1)} N·m`,
      },
    ];
    if (p.bearingDragNm > 0) {
      rows.push({
        label: 'τ_drag',
        color: '#fbbf24',
        locationText: 'Axle',
        forceText: 'Friction',
        torqueText: `${s.dragTorqueNm >= 0 ? '+' : ''}${s.dragTorqueNm.toFixed(1)} N·m`,
      });
    }
    return {
      title: 'Flywheel Torque Balance & ω(t) Schematic',
      subtitle: 'EK 5.5.A.1.iii & 5.5.A.2: ω stays constant iff Στ = 0.',
      rows,
      sumForceText: 'Axle pins CM (a_cm = 0)',
      sumTorqueText: `Στ = ${s.netTorqueNm >= 0 ? '+' : ''}${s.netTorqueNm.toFixed(1)} N·m`,
      rotEqBadge: s.isRotationalEq ? 'Στ = 0 ⇒ ω = const' : `Στ ≠ 0 ⇒ α = ${s.alphaRadS2.toFixed(2)}`,
      transEqBadge: 'Fixed Axle',
      caption: s.isDynamicCruiseEq
        ? `Even at ω₀ = ${p.flywheelInitialOmega.toFixed(1)} rad/s, balanced torques maintain constant angular velocity.`
        : s.isStaticEq
        ? 'At rest with Στ = 0, the flywheel stays at ω = 0.'
        : `Unbalanced Στ produces α = ${s.alphaRadS2.toFixed(2)} rad/s², changing ω from ${p.flywheelInitialOmega.toFixed(1)} to ${s.omegaAt3sRadS.toFixed(1)} rad/s in 3 s.`,
    };
  }

  if (p.mode === 'static_beam') {
    const b = res.beam;
    return {
      title: `Beam Force Diagram (Pivot x = ${b.chosenPivotM.toFixed(1)} m)`,
      subtitle: 'EK 5.5.A.1.i–ii: Every force contributes τ_i = (x_i − x_pivot)·F_y,i.',
      rows: b.forces.map((f) => ({
        label: f.label,
        color: f.color,
        locationText: `r=${f.rFromPivotM >= 0 ? '+' : ''}${f.rFromPivotM.toFixed(1)} m`,
        forceText: `${f.fyN >= 0 ? '+' : ''}${f.fyN.toFixed(0)} N`,
        torqueText: `${f.torqueAboutPivotNm >= 0 ? '+' : ''}${f.torqueAboutPivotNm.toFixed(1)} N·m`,
      })),
      sumForceText: `ΣF_y = ${b.netFyN.toFixed(1)} N`,
      sumTorqueText: `Στ = ${b.netTorqueAboutPivotNm >= 0 ? '+' : ''}${b.netTorqueAboutPivotNm.toFixed(1)} N·m`,
      rotEqBadge: b.isRotationalEq ? 'Στ = 0 ∀ Pivot x' : 'Tipping! (Στ ≠ 0)',
      transEqBadge: b.isTranslationalEq ? 'ΣF_y = 0' : 'Unbalanced',
      caption: b.isTipping
        ? `Load overhang exceeds x_max = ${b.maxOverhangLoadPosM.toFixed(2)} m; far support lifts off (F_N = 0).`
        : 'Move the chosen pivot slider anywhere along the beam — individual torques shift, yet Στ remains exactly 0.0 N·m!',
    };
  }

  const c = res.cantilever;
  return {
    title: 'Cantilever Boom Force Diagram (Pivot at Wall Hinge)',
    subtitle: 'EK 5.5.A.1.i–ii: Choosing the hinge eliminates unknown H_x and H_y from Στ.',
    rows: c.forces.map((f) => ({
      label: f.label,
      color: f.color,
      locationText: `x = ${f.positionM.toFixed(1)} m`,
      forceText: `(${f.fxN.toFixed(0)}, ${f.fyN.toFixed(0)}) N`,
      torqueText: `${f.torqueAboutHingeNm >= 0 ? '+' : ''}${f.torqueAboutHingeNm.toFixed(1)} N·m`,
    })),
    sumForceText: `|H| = ${c.hingeMagN.toFixed(0)} N @ ${c.hingeAngleDeg.toFixed(0)}°`,
    sumTorqueText: `Στ_hinge = ${c.netTorqueHingeNm >= 0 ? '+' : ''}${c.netTorqueHingeNm.toFixed(1)} N·m`,
    rotEqBadge: c.isRotationalEq ? 'Στ_hinge = 0' : `α = ${c.alphaRadS2.toFixed(2)} rad/s²`,
    transEqBadge: c.isTranslationalEq ? 'ΣF_x = ΣF_y = 0' : 'Boom Accelerating',
    caption: `Cable lever arm r_⊥ = x_c sin θ = ${c.leverArmCableM.toFixed(2)} m requires T_eq = ${c.equilibriumTensionN.toFixed(1)} N for equilibrium.`,
  };
}

export interface Skill2AStep {
  stepNumber: number;
  title: string;
  symbolic: string;
  explanation: string;
  numericNote?: string;
}

export interface Skill2ADerivation {
  title: string;
  objectiveTag: string;
  steps: Skill2AStep[];
  finalSymbolic: string;
  finalNumeric: string;
}

export function buildSkill2ADerivation(
  p: RotEq55Params,
  res: RotEq55Result,
): Skill2ADerivation {
  if (p.mode === 'equilibrium_matrix') {
    const m = res.matrix;
    const f1 = m.forces[0];
    const f2 = m.forces[1];
    return {
      title: 'Separating Translational vs. Rotational Conditions',
      objectiveTag: 'EK 5.5.A.1',
      steps: [
        {
          stepNumber: 1,
          title: 'Write Translational Net Force',
          symbolic: 'ΣF_x = F₁cosθ₁ + F₂cosθ₂,  ΣF_y = F₁sinθ₁ + F₂sinθ₂',
          explanation: 'Translational equilibrium depends solely on vector sum of forces, independent of where forces act.',
          numericNote: `ΣF = (${m.netFxN.toFixed(1)}, ${m.netFyN.toFixed(1)}) N ⇒ |ΣF| = ${m.netForceMagN.toFixed(1)} N`,
        },
        {
          stepNumber: 2,
          title: 'Write Net Torque About Center of Mass',
          symbolic: 'Στ_cm = r₁ F₁ sinθ₁ + r₂ F₂ sinθ₂',
          explanation: 'Rotational equilibrium weights each perpendicular force by its signed lever position from CM.',
          numericNote: `Στ_cm = (${f1.torqueZNm.toFixed(1)}) + (${f2.torqueZNm.toFixed(1)}) = ${m.netTorqueZNm.toFixed(1)} N·m`,
        },
        {
          stepNumber: 3,
          title: 'Evaluate Kinematic Consequences',
          symbolic: 'a_cm = ΣF / M,   α = Στ_cm / I_cm  (I_cm = ML²/12)',
          explanation: 'Either condition can vanish independently: Στ = 0 gives constant ω even if a_cm ≠ 0!',
          numericNote: `a_cm = ${m.accelCmMagMps2.toFixed(2)} m/s², α = ${m.alphaRadS2.toFixed(2)} rad/s²`,
        },
      ],
      finalSymbolic: 'Στ_i = 0 ⇔ ω = const   (independent of ΣF_i = 0)',
      finalNumeric: m.quadrantLabel,
    };
  }

  if (p.mode === 'dynamic_spin') {
    const s = res.spin;
    return {
      title: 'Condition for Constant Angular Velocity ω',
      objectiveTag: 'EK 5.5.A.1.iii',
      steps: [
        {
          stepNumber: 1,
          title: 'Sum Opposing Rim Torques',
          symbolic: 'Στ = r₁ F_CCW − r₂ F_CW + τ_drag',
          explanation: 'Assign CCW positive and CW negative in the single plane of rotation.',
          numericNote: `Στ = (${s.tauCcwNm.toFixed(1)}) + (${s.tauCwNm.toFixed(1)}) + (${s.dragTorqueNm.toFixed(1)}) = ${s.netTorqueNm.toFixed(1)} N·m`,
        },
        {
          stepNumber: 2,
          title: 'Apply Rotational First Law Condition',
          symbolic: 'Στ = 0  ⇒  r₁ F_CCW = r₂ F_CW  (with zero drag)',
          explanation: 'A larger radius requires proportionally less force to balance the opposing torque.',
          numericNote: `Required F_CCW to balance F_CW = ${(p.cwForceN * p.cwRadiusM / Math.max(0.1, p.ccwRadiusM)).toFixed(1)} N`,
        },
        {
          stepNumber: 3,
          title: 'Connect to Angular Velocity Evolution',
          symbolic: 'α = dω/dt = Στ / I  ⇒  ω(t) = ω₀ + (Στ / I)t',
          explanation: 'Only when Στ = 0 is dω/dt = 0, preserving ω(t) = ω₀ identically.',
          numericNote: `ω(t) = ${p.flywheelInitialOmega.toFixed(1)} + (${s.alphaRadS2.toFixed(2)})t rad/s`,
        },
      ],
      finalSymbolic: 'ω(t) = ω₀ = const  ⇔  Στ_i = 0',
      finalNumeric: `Στ = ${s.netTorqueNm.toFixed(1)} N·m ⇒ α = ${s.alphaRadS2.toFixed(2)} rad/s²`,
    };
  }

  if (p.mode === 'static_beam') {
    const b = res.beam;
    return {
      title: 'Symbolic Support Forces & Overhang Tipping Limit',
      objectiveTag: 'LO 5.5.A',
      steps: [
        {
          stepNumber: 1,
          title: 'Eliminate F_N,A by Choosing Pivot at Support A',
          symbolic: 'Στ_A = F_N,B(x_B − x_A) − Mg(L/2 − x_A) − mg(x_m − x_A) = 0',
          explanation: 'Because F_N,A acts at r = 0 from support A, its torque vanishes immediately.',
          numericNote: `Span x_B − x_A = ${(b.supportBM - b.supportAM).toFixed(2)} m`,
        },
        {
          stepNumber: 2,
          title: 'Solve Symbolically for Right Support F_N,B',
          symbolic: 'F_N,B = g [ M(L/2 − x_A) + m(x_m − x_A) ] / (x_B − x_A)',
          explanation: 'Then translational equilibrium ΣF_y = 0 yields F_N,A = (M + m)g − F_N,B.',
          numericNote: `F_N,B = ${b.normalBN.toFixed(1)} N,  F_N,A = ${b.normalAN.toFixed(1)} N`,
        },
        {
          stepNumber: 3,
          title: 'Derive Tipping Threshold (F_N,A → 0)',
          symbolic: 'x_max = x_B + (M / m)(x_B − L/2)',
          explanation: 'Beyond x_max, clockwise load torque exceeds the beam’s restoring weight torque about B.',
          numericNote: `x_max = ${b.maxOverhangLoadPosM.toFixed(2)} m (current x_load = ${p.loadPosM.toFixed(2)} m)`,
        },
      ],
      finalSymbolic: 'F_N,A + F_N,B = (M + m)g   &   Στ_pivot = 0',
      finalNumeric: b.isTipping
        ? `TIPPING: Στ = ${b.tippingTorqueNm.toFixed(1)} N·m`
        : `F_N,A = ${b.normalAN.toFixed(1)} N, F_N,B = ${b.normalBN.toFixed(1)} N`,
    };
  }

  const c = res.cantilever;
  return {
    title: 'Deriving Cable Tension T & Wall Hinge Reaction H',
    objectiveTag: 'LO 5.5.A',
    steps: [
      {
        stepNumber: 1,
        title: 'Choose Wall Hinge (x = 0) as Rotation Pivot',
        symbolic: 'Στ_hinge = T(x_c sinθ) − Mg(L/2) − mg(x_s) = 0',
        explanation: 'Both unknown hinge components H_x and H_y have zero lever arm about the hinge pin.',
        numericNote: `r_⊥ = x_c sinθ = ${c.leverArmCableM.toFixed(2)} m`,
      },
      {
        stepNumber: 2,
        title: 'Solve Symbolically for Equilibrium Tension T',
        symbolic: 'T = g (M·L/2 + m·x_s) / (x_c sinθ)',
        explanation: 'Notice T ∝ 1/sinθ: shallower cable angles dramatically increase cable tension!',
        numericNote: `T_eq = ${c.equilibriumTensionN.toFixed(1)} N (active T = ${c.activeTensionN.toFixed(1)} N)`,
      },
      {
        stepNumber: 3,
        title: 'Find Hinge Reaction Components from ΣF = 0',
        symbolic: 'H_x = T cosθ,   H_y = (M + m)g − T sinθ',
        explanation: 'The wall pushes outward (H_x) to counter the cable’s inward pull and supports the remaining vertical load.',
        numericNote: `H_x = ${c.hingeHxN.toFixed(1)} N, H_y = ${c.hingeHyN.toFixed(1)} N`,
      },
    ],
    finalSymbolic: 'T = g(M·L/2 + m·x_s) / (x_c sinθ)',
    finalNumeric: `T_eq = ${c.equilibriumTensionN.toFixed(1)} N  |  |H| = ${c.hingeMagN.toFixed(1)} N`,
  };
}

export interface Skill2CScenarioRow {
  label: string;
  tag: string;
  metricValue: number;
  metricDisplay: string;
  secondaryDisplay: string;
  accent: string;
  isCurrent?: boolean;
  presetParams?: Partial<RotEq55Params>;
}

export interface Skill2CComparison {
  title: string;
  prompt: string;
  rows: Skill2CScenarioRow[];
  takeaway: string;
}

export function buildSkill2CComparison(
  p: RotEq55Params,
  res: RotEq55Result,
): Skill2CComparison {
  if (p.mode === 'equilibrium_matrix') {
    const q = res.matrix.quadrant;
    return {
      title: 'Compare All 4 Equilibrium States (EK 5.5.A.1)',
      prompt: 'Rotational and translational equilibrium are logically independent. Click any scenario to load it.',
      rows: [
        {
          label: '1. Both Equilibrium',
          tag: 'ΣF=0, Στ=0',
          metricValue: 0.2,
          metricDisplay: 'a_cm = 0, α = 0',
          secondaryDisplay: 'v & ω const',
          accent: '#34d399',
          isCurrent: q === 'both',
          presetParams: {
            mode: 'equilibrium_matrix',
            isPlaying: false,
            matrixInitialOmega: 0,
            matrixForces: [
              { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: 90 },
              { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: -90 },
            ],
          },
        },
        {
          label: '2. Rotational Eq. Only',
          tag: 'ΣF≠0, Στ=0',
          metricValue: 10.0,
          metricDisplay: 'a_cm = 10.0 m/s², α = 0',
          secondaryDisplay: 'Translates, ω const',
          accent: '#38bdf8',
          isCurrent: q === 'rotational_only',
          presetParams: {
            mode: 'equilibrium_matrix',
            isPlaying: false,
            matrixInitialOmega: 0,
            matrixForces: [
              { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: 90 },
              { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.2, magnitudeN: 20, angleDeg: 90 },
            ],
          },
        },
        {
          label: '3. Translational Eq. Only',
          tag: 'ΣF=0, Στ≠0',
          metricValue: 11.1,
          metricDisplay: 'a_cm = 0, α = 11.1 rad/s²',
          secondaryDisplay: 'Pure couple spins',
          accent: '#fbbf24',
          isCurrent: q === 'translational_only',
          presetParams: {
            mode: 'equilibrium_matrix',
            isPlaying: false,
            matrixInitialOmega: 0,
            matrixForces: [
              { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: -90 },
              { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.2, magnitudeN: 20, angleDeg: 90 },
            ],
          },
        },
        {
          label: '4. Neither Equilibrium',
          tag: 'ΣF≠0, Στ≠0',
          metricValue: 13.0,
          metricDisplay: 'a_cm ≠ 0 & α ≠ 0',
          secondaryDisplay: 'Both v & ω change',
          accent: '#fb7185',
          isCurrent: q === 'neither',
          presetParams: {
            mode: 'equilibrium_matrix',
            isPlaying: false,
            matrixInitialOmega: 0,
            matrixForces: [
              { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 0, angleDeg: 90 },
              { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.4, magnitudeN: 28, angleDeg: 90 },
            ],
          },
        },
      ],
      takeaway:
        'A rigid system can accelerate translationally with constant ω (symmetric forces), or spin up with stationary CM (pure couple).',
    };
  }

  if (p.mode === 'dynamic_spin') {
    const s = res.spin;
    return {
      title: 'Compare Flywheel Torque Regimes',
      prompt: 'Contrast how angular velocity ω evolves over 3.0 s under zero vs. nonzero net torque.',
      rows: [
        {
          label: 'Static Rest (Στ = 0)',
          tag: 'ω₀ = 0',
          metricValue: 0.2,
          metricDisplay: 'ω(3s) = 0.0 rad/s',
          secondaryDisplay: 'α = 0',
          accent: '#94a3b8',
          isCurrent: s.isStaticEq,
          presetParams: {
            mode: 'dynamic_spin',
            flywheelInitialOmega: 0,
            ccwForceN: 0,
            cwForceN: 0,
            bearingDragNm: 0,
          },
        },
        {
          label: 'Steady Cruise (Στ = 0)',
          tag: 'ω₀ = +2.2',
          metricValue: 2.2,
          metricDisplay: 'ω(3s) = +2.2 rad/s',
          secondaryDisplay: 'α = 0 (1st Law)',
          accent: '#34d399',
          isCurrent: s.isDynamicCruiseEq,
          presetParams: {
            mode: 'dynamic_spin',
            flywheelInitialOmega: 2.2,
            ccwForceN: 24,
            ccwRadiusM: 1.0,
            cwForceN: 16,
            cwRadiusM: 1.5,
            bearingDragNm: 0,
          },
        },
        {
          label: 'Active Setup',
          tag: `Στ=${s.netTorqueNm.toFixed(1)}`,
          metricValue: Math.max(0.2, Math.abs(s.omegaAt3sRadS)),
          metricDisplay: `ω(3s) = ${s.omegaAt3sRadS.toFixed(1)} rad/s`,
          secondaryDisplay: `α = ${s.alphaRadS2.toFixed(2)} rad/s²`,
          accent: '#fbbf24',
          isCurrent: !s.isRotationalEq,
        },
        {
          label: 'Unbalanced Spin-Up',
          tag: 'Στ = +12',
          metricValue: 14.2,
          metricDisplay: 'ω(3s) = +14.2 rad/s',
          secondaryDisplay: 'α = +4.0 rad/s²',
          accent: '#38bdf8',
          presetParams: {
            mode: 'dynamic_spin',
            flywheelInitialOmega: 2.2,
            ccwForceN: 36,
            ccwRadiusM: 1.0,
            cwForceN: 16,
            cwRadiusM: 1.5,
            bearingDragNm: 0,
          },
        },
      ],
      takeaway:
        'EK 5.5.A.1.iii: Nonzero constant ω requires ZERO net torque — unequal forces at unequal radii balance whenever r₁F₁ = r₂F₂.',
    };
  }

  if (p.mode === 'static_beam') {
    const b = res.beam;
    const pivotPoints = [
      { label: 'Pivot at Support A', x: b.supportAM, color: '#34d399' },
      { label: 'Pivot at Beam CM', x: p.beamLengthM / 2, color: '#fbbf24' },
      { label: 'Pivot at Support B', x: b.supportBM, color: '#38bdf8' },
    ];
    return {
      title: 'Pivot-Location Comparison Along Beam',
      prompt: 'Compare torques computed at 3 different pivot choices — all give identical Στ = 0 when balanced.',
      rows: pivotPoints.map((pp) => {
        const evalAt = evaluateStaticBeam({ ...p, chosenPivotM: pp.x });
        const maxTerm = Math.max(...evalAt.forces.map((f) => Math.abs(f.torqueAboutPivotNm)), 1);
        return {
          label: pp.label,
          tag: `x = ${pp.x.toFixed(1)} m`,
          metricValue: maxTerm,
          metricDisplay: `Max |τ_i| = ${maxTerm.toFixed(0)} N·m`,
          secondaryDisplay: `Στ = ${(Math.abs(evalAt.netTorqueAboutPivotNm) < 0.05 ? 0 : evalAt.netTorqueAboutPivotNm).toFixed(1)} N·m`,
          accent: pp.color,
          isCurrent: Math.abs(p.chosenPivotM - pp.x) < 0.15,
          presetParams: { chosenPivotM: pp.x },
        };
      }),
      takeaway:
        'Choosing a pivot directly on an unknown support force zeros out its torque term, letting you solve for the other support in one equation.',
    };
  }

  // Cantilever angle comparison (25°, 45°, 65°)
  const angles = [25, 45, 65];
  return {
    title: 'Cable Angle θ Comparison (T ∝ 1/sin θ)',
    prompt: 'Compare required equilibrium tension T as the cable angle θ steepens while holding loads constant.',
    rows: angles.map((deg) => {
      const cAt = evaluateCantilever({ ...p, cableAngleDeg: deg, manualTensionMode: false });
      return {
        label: `Cable Angle θ = ${deg}°`,
        tag: `r_⊥ = ${cAt.leverArmCableM.toFixed(2)} m`,
        metricValue: cAt.equilibriumTensionN,
        metricDisplay: `T_eq = ${cAt.equilibriumTensionN.toFixed(0)} N`,
        secondaryDisplay: `H_x = ${cAt.hingeHxN.toFixed(0)} N`,
        accent: deg === 25 ? '#fb7185' : deg === 45 ? '#fbbf24' : '#34d399',
        isCurrent: Math.abs(p.cableAngleDeg - deg) <= 4,
        presetParams: { cableAngleDeg: deg, manualTensionMode: false },
      };
    }),
    takeaway:
      'Steepening θ increases the cable’s perpendicular lever arm r_⊥ = x_c sin θ, reducing BOTH cable tension T and wall compression H_x.',
  };
}

export interface Skill3BClaimCard {
  id: string;
  ekCode: string;
  claim: string;
  verdict: 'supported' | 'refuted';
  reasoning: string;
  presetLabel: string;
  presetParams: Partial<RotEq55Params>;
}

export function buildSkill3BClaims(): Skill3BClaimCard[] {
  return [
    {
      id: 'claim-rot-without-trans',
      ekCode: 'EK 5.5.A.1',
      claim:
        'A rigid rod pushed by two identical upward forces placed symmetrically at ±1.2 m from its center of mass is in rotational equilibrium even though its center of mass accelerates upward.',
      verdict: 'supported',
      reasoning:
        'Supported! Στ_cm = (-1.2)(20) + (+1.2)(20) = 0 N·m, so α = 0 and ω stays constant, while ΣF_y = +40 N accelerates the CM upward.',
      presetLabel: 'Test Symmetric Push',
      presetParams: {
        mode: 'equilibrium_matrix',
        isPlaying: true,
        matrixInitialOmega: 0,
        matrixForces: [
          { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: 90 },
          { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.2, magnitudeN: 20, angleDeg: 90 },
        ],
      },
    },
    {
      id: 'claim-couple-misconception',
      ekCode: 'EK 5.5.A.1',
      claim:
        'Whenever the vector sum of all external forces on an extended rigid body is zero (ΣF = 0), the body must also be in rotational equilibrium.',
      verdict: 'refuted',
      reasoning:
        'Refuted! Equal and opposite forces applied at different points form a pure couple: ΣF = 0 (translational equilibrium), yet Στ ≠ 0 causes angular acceleration α ≠ 0.',
      presetLabel: 'Test Pure Couple',
      presetParams: {
        mode: 'equilibrium_matrix',
        isPlaying: true,
        matrixInitialOmega: 0,
        matrixForces: [
          { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: -90 },
          { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.2, magnitudeN: 20, angleDeg: 90 },
        ],
      },
    },
    {
      id: 'claim-const-omega-needs-torque',
      ekCode: 'EK 5.5.A.1.iii',
      claim:
        'A frictionless flywheel spinning at a steady ω = 2.2 rad/s requires a constant nonzero net torque in the direction of rotation to keep spinning.',
      verdict: 'refuted',
      reasoning:
        'Refuted! By Newton’s first law in rotational form, constant angular velocity occurs ONLY when Στ = 0. Any nonzero net torque produces α ≠ 0 and changes ω (EK 5.5.A.2).',
      presetLabel: 'Test Steady Cruise',
      presetParams: {
        mode: 'dynamic_spin',
        isPlaying: true,
        flywheelInitialOmega: 2.2,
        ccwForceN: 24,
        ccwRadiusM: 1.0,
        cwForceN: 16,
        cwRadiusM: 1.5,
        bearingDragNm: 0,
      },
    },
    {
      id: 'claim-unbalanced-changes-omega',
      ekCode: 'EK 5.5.A.2',
      claim:
        'If two opposing rim forces are equal in magnitude (F₁ = F₂) but act at different radii (r₁ ≠ r₂), the wheel’s angular velocity must be changing.',
      verdict: 'supported',
      reasoning:
        'Supported! Since τ = rF, equal forces at unequal radii give Στ = (r₁ − r₂)F ≠ 0. By the rotational corollary to Newton’s second law (EK 5.5.A.2), unbalanced torque forces ω to change.',
      presetLabel: 'Test Unequal Radii',
      presetParams: {
        mode: 'dynamic_spin',
        isPlaying: true,
        flywheelInitialOmega: 1.2,
        ccwForceN: 20,
        ccwRadiusM: 1.4,
        cwForceN: 20,
        cwRadiusM: 0.7,
        bearingDragNm: 0,
      },
    },
  ];
}
