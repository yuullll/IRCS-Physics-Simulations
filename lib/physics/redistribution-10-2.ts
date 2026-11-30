// ============================================================================
// AP Physics C: Electricity & Magnetism — Topic 10.2
// Redistribution of Charge Between Conductors
// Pure SI-consistent physics engine (LO 10.2.A, EK 10.2.A.1–10.2.A.3)
// Suggested AP Skills: 1.A (Charts/Tables), 2.A (Symbolic Derivation),
//                      2.C (Compare), 3.B (Apply Laws)
// ============================================================================

export const KE_KV_M_PER_UC = 8.9875517923; // k_e in kV·m / μC  (= 8.98755e9 N·m²/C²)
export const EPS0_UC_PER_KV_M = 1 / (4 * Math.PI * KE_KV_M_PER_UC); // μC / (kV·m)

export type Redistribution102Mode =
  | 'contact_equipotential'
  | 'sequential_spheres'
  | 'grounding_induction'
  | 'concentric_grounding';

export type InductionStage = 1 | 2 | 3 | 4;

export type ConcentricSwitchState =
  | 'isolated'
  | 'wire_inner_outer'
  | 'ground_outer'
  | 'ground_inner';

export interface Redistribution102Params {
  mode: Redistribution102Mode;

  // Mode 1: Two-Conductor Contact & Equipotential Redistribution (10.2.A.1)
  r1M: number; // 0.25..0.90 m
  r2M: number; // 0.25..0.90 m
  q1InitMicroC: number; // -12..+12 μC
  q2InitMicroC: number; // -12..+12 μC
  separationM: number; // 1.6..4.0 m (center-to-center distance when separated)
  contactProgressPct: number; // 0 = before contact, 0..100 = charge flowing to equilibrium

  // Mode 2: 3-Sphere Sequential Contact Chain (10.2.A.1 & 2.C)
  seqR1M: number; // 0.30..0.75 m
  seqR2M: number; // 0.30..0.75 m
  seqR3M: number; // 0.30..0.75 m
  seqQ1InitMicroC: number; // -12..+12 μC
  seqQ2InitMicroC: number; // -12..+12 μC
  seqQ3InitMicroC: number; // -12..+12 μC
  seqStep: 0 | 1 | 2 | 3; // 0: Initial, 1: Touch A↔B, 2: Touch B↔C, 3: Touch A↔C

  // Mode 3: Grounding & Charging by Induction (10.2.A.2 & 10.2.A.3)
  indSubMode: 'charging_by_induction' | 'isolated_grounding';
  indConductorRM: number; // 0.35..0.85 m
  indSourceQMicroC: number; // -12..+12 μC (external rod charge in induction, or conductor initial Q in isolated grounding)
  indDistanceM: number; // 1.2..3.0 m (center-to-source distance)
  indStage: InductionStage; // 1: Polarize, 2: Close Ground (V=0), 3: Open Ground, 4: Remove Source
  indWrongOrder: boolean; // If true at stage 4, source was removed BEFORE ground was disconnected -> Q_f = 0

  // Mode 4: Concentric Shell & Grounding Switches (10.2.A.1–3)
  concInnerRM: number; // 0.25..0.55 m
  concOuterRM: number; // 0.75..1.15 m
  concQInnerInitMicroC: number; // -10..+10 μC
  concQOuterInitMicroC: number; // -10..+10 μC
  concSwitchState: ConcentricSwitchState;

  // Visual overlays
  showElectronFlow: boolean;
  showForceArrows: boolean;
  showPotentialBars: boolean;
  showFieldLines: boolean;
}

export const DEFAULT_REDISTRIBUTION_102_PARAMS: Redistribution102Params = {
  mode: 'contact_equipotential',

  r1M: 0.4,
  r2M: 0.8,
  q1InitMicroC: 9.0,
  q2InitMicroC: -3.0,
  separationM: 2.6,
  contactProgressPct: 100,

  seqR1M: 0.5,
  seqR2M: 0.5,
  seqR3M: 0.5,
  seqQ1InitMicroC: 12.0,
  seqQ2InitMicroC: 0.0,
  seqQ3InitMicroC: 0.0,
  seqStep: 2,

  indSubMode: 'charging_by_induction',
  indConductorRM: 0.6,
  indSourceQMicroC: 8.0,
  indDistanceM: 1.8,
  indStage: 2,
  indWrongOrder: false,

  concInnerRM: 0.4,
  concOuterRM: 0.95,
  concQInnerInitMicroC: 6.0,
  concQOuterInitMicroC: -2.0,
  concSwitchState: 'ground_inner',

  showElectronFlow: true,
  showForceArrows: true,
  showPotentialBars: true,
  showFieldLines: true,
};

export function clamp102(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function cleanZero(v: number): number {
  return Math.abs(v) < 1e-10 ? 0 : v;
}

// ============================================================================
// MODE 1: TWO-CONDUCTOR CONTACT & EQUIPOTENTIAL REDISTRIBUTION (10.2.A.1)
// ============================================================================
export interface ContactTimeSample {
  tauFrac: number; // 0..1 normalized progress
  q1MicroC: number;
  q2MicroC: number;
  v1KV: number;
  v2KV: number;
}

export interface ContactEquipotentialResult {
  r1M: number;
  r2M: number;
  qTotMicroC: number;
  q1InitMicroC: number;
  q2InitMicroC: number;
  q1FinalMicroC: number;
  q2FinalMicroC: number;
  q1CurrentMicroC: number;
  q2CurrentMicroC: number;
  v1InitKV: number;
  v2InitKV: number;
  vFinalKV: number;
  v1CurrentKV: number;
  v2CurrentKV: number;
  deltaQToSphere2MicroC: number; // positive charge transferred from 1 -> 2
  electronFlowDirection: '1_to_2' | '2_to_1' | 'none';
  sigma1FinalMicroCPerM2: number;
  sigma2FinalMicroCPerM2: number;
  e1FinalKVPerM: number;
  e2FinalKVPerM: number;
  ratioQ2ToQ1: number;
  ratioE1ToE2: number;
  forceInitN: number; // positive = repulsive, negative = attractive
  forceFinalN: number;
  forceCurrentN: number;
  interactionInit: 'attractive' | 'repulsive' | 'neutral';
  interactionFinal: 'attractive' | 'repulsive' | 'neutral';
  uInitMJ: number; // millijoules (1 μC * 1 kV = 1 mJ)
  uFinalMJ: number;
  energyDissipatedMJ: number; // U_i - U_f >= 0
  progressFrac: number;
  timeSeries: ContactTimeSample[];
}

export function evaluateContactEquipotential(
  params: Redistribution102Params,
): ContactEquipotentialResult {
  const r1 = clamp102(params.r1M, 0.2, 1.0);
  const r2 = clamp102(params.r2M, 0.2, 1.0);
  const q1i = params.q1InitMicroC;
  const q2i = params.q2InitMicroC;
  const qTot = q1i + q2i;
  const sep = Math.max(r1 + r2 + 0.3, params.separationM);
  const progress = clamp102(params.contactProgressPct / 100, 0, 1);

  // Equipotential equilibrium: V1f = V2f => k q1f / R1 = k q2f / R2, q1f + q2f = qTot
  const q1f = cleanZero((r1 / (r1 + r2)) * qTot);
  const q2f = cleanZero((r2 / (r1 + r2)) * qTot);

  const v1i = cleanZero((KE_KV_M_PER_UC * q1i) / r1);
  const v2i = cleanZero((KE_KV_M_PER_UC * q2i) / r2);
  const vf = cleanZero((KE_KV_M_PER_UC * qTot) / (r1 + r2));

  // Smooth exponential RC-like relaxation curve mapped over progress [0, 1]
  // Exact endpoints: at progress=0 -> 0, at progress=1 -> 1
  const expScale = 1 - Math.exp(-5);
  const relax = progress <= 0 ? 0 : progress >= 1 ? 1 : (1 - Math.exp(-5 * progress)) / expScale;

  const q1c = cleanZero(q1i + (q1f - q1i) * relax);
  const q2c = cleanZero(q2i + (q2f - q2i) * relax);
  const v1c = cleanZero((KE_KV_M_PER_UC * q1c) / r1);
  const v2c = cleanZero((KE_KV_M_PER_UC * q2c) / r2);

  // Positive charge flow from 1 -> 2 is (q1i - q1f); electrons move OPPOSITE positive current!
  const deltaQ1to2 = cleanZero(q1i - q1f);
  let electronFlowDirection: '1_to_2' | '2_to_1' | 'none' = 'none';
  if (deltaQ1to2 > 0.02) {
    // Positive charge moves 1 -> 2, so electrons move 2 -> 1 (from lower V to higher V!)
    electronFlowDirection = '2_to_1';
  } else if (deltaQ1to2 < -0.02) {
    // Positive charge moves 2 -> 1, so electrons move 1 -> 2
    electronFlowDirection = '1_to_2';
  }

  const sigma1f = cleanZero(q1f / (4 * Math.PI * r1 * r1));
  const sigma2f = cleanZero(q2f / (4 * Math.PI * r2 * r2));
  const e1f = cleanZero((KE_KV_M_PER_UC * Math.abs(q1f)) / (r1 * r1));
  const e2f = cleanZero((KE_KV_M_PER_UC * Math.abs(q2f)) / (r2 * r2));

  // Coulomb force F = k_e * q1 * q2 / d² in Newtons
  // Note: 1 μC * 1 μC * 8.98755e9 N·m²/C² = 8.98755e-3 N·m²
  const forceFactorN = KE_KV_M_PER_UC * 1e-3;
  const forceInitN = cleanZero((forceFactorN * q1i * q2i) / (sep * sep));
  const forceFinalN = cleanZero((forceFactorN * q1f * q2f) / (sep * sep));
  const forceCurrentN = cleanZero((forceFactorN * q1c * q2c) / (sep * sep));

  const classifyForce = (f: number): 'attractive' | 'repulsive' | 'neutral' => {
    if (f > 1e-6) return 'repulsive';
    if (f < -1e-6) return 'attractive';
    return 'neutral';
  };

  // Electrostatic self-energy: U = 1/2 * Q * V. Since Q is in μC (1e-6 C) and V is in kV (1e3 V),
  // Q*V = 1e-3 J = 1 mJ!
  const uInitMJ = cleanZero(0.5 * (q1i * v1i + q2i * v2i));
  const uFinalMJ = cleanZero(0.5 * (q1f * vf + q2f * vf));
  const energyDissipatedMJ = cleanZero(Math.max(0, uInitMJ - uFinalMJ));

  // Generate 36-point time-evolution series for Skill 1.A charts
  const timeSeries: ContactTimeSample[] = [];
  const nPts = 36;
  for (let i = 0; i <= nPts; i++) {
    const f = i / nPts;
    const r = f >= 1 ? 1 : (1 - Math.exp(-5 * f)) / expScale;
    const q1t = q1i + (q1f - q1i) * r;
    const q2t = q2i + (q2f - q2i) * r;
    timeSeries.push({
      tauFrac: f,
      q1MicroC: cleanZero(q1t),
      q2MicroC: cleanZero(q2t),
      v1KV: cleanZero((KE_KV_M_PER_UC * q1t) / r1),
      v2KV: cleanZero((KE_KV_M_PER_UC * q2t) / r2),
    });
  }

  return {
    r1M: r1,
    r2M: r2,
    qTotMicroC: cleanZero(qTot),
    q1InitMicroC: q1i,
    q2InitMicroC: q2i,
    q1FinalMicroC: q1f,
    q2FinalMicroC: q2f,
    q1CurrentMicroC: q1c,
    q2CurrentMicroC: q2c,
    v1InitKV: v1i,
    v2InitKV: v2i,
    vFinalKV: vf,
    v1CurrentKV: v1c,
    v2CurrentKV: v2c,
    deltaQToSphere2MicroC: deltaQ1to2,
    electronFlowDirection,
    sigma1FinalMicroCPerM2: sigma1f,
    sigma2FinalMicroCPerM2: sigma2f,
    e1FinalKVPerM: e1f,
    e2FinalKVPerM: e2f,
    ratioQ2ToQ1: r2 / r1,
    ratioE1ToE2: r2 / r1,
    forceInitN,
    forceFinalN,
    forceCurrentN,
    interactionInit: classifyForce(forceInitN),
    interactionFinal: classifyForce(forceFinalN),
    uInitMJ,
    uFinalMJ,
    energyDissipatedMJ,
    progressFrac: progress,
    timeSeries,
  };
}

// ============================================================================
// MODE 2: 3-SPHERE SEQUENTIAL CONTACT CHAIN (10.2.A.1 & 2.C)
// ============================================================================
export interface SequentialSnapshot {
  stepIndex: 0 | 1 | 2 | 3;
  label: string;
  contactPair: 'none' | 'AB' | 'BC' | 'AC';
  qA: number;
  qB: number;
  qC: number;
  vA: number;
  vB: number;
  vC: number;
  qTot: number;
}

export interface SequentialSpheresResult {
  rA: number;
  rB: number;
  rC: number;
  activeStep: 0 | 1 | 2 | 3;
  history: SequentialSnapshot[];
  current: SequentialSnapshot;
  totalChargeConservedMicroC: number;
}

export function evaluateSequentialSpheres(
  params: Redistribution102Params,
): SequentialSpheresResult {
  const rA = clamp102(params.seqR1M, 0.25, 0.85);
  const rB = clamp102(params.seqR2M, 0.25, 0.85);
  const rC = clamp102(params.seqR3M, 0.25, 0.85);

  const mkSnap = (
    stepIndex: 0 | 1 | 2 | 3,
    label: string,
    contactPair: 'none' | 'AB' | 'BC' | 'AC',
    qA: number,
    qB: number,
    qC: number,
  ): SequentialSnapshot => ({
    stepIndex,
    label,
    contactPair,
    qA: cleanZero(qA),
    qB: cleanZero(qB),
    qC: cleanZero(qC),
    vA: cleanZero((KE_KV_M_PER_UC * qA) / rA),
    vB: cleanZero((KE_KV_M_PER_UC * qB) / rB),
    vC: cleanZero((KE_KV_M_PER_UC * qC) / rC),
    qTot: cleanZero(qA + qB + qC),
  });

  // Step 0: Initial isolated charges
  const qA0 = params.seqQ1InitMicroC;
  const qB0 = params.seqQ2InitMicroC;
  const qC0 = params.seqQ3InitMicroC;
  const s0 = mkSnap(0, 'Initial State', 'none', qA0, qB0, qC0);

  // Step 1: Touch A ↔ B (V_A = V_B)
  const qAB1 = qA0 + qB0;
  const qA1 = (rA / (rA + rB)) * qAB1;
  const qB1 = (rB / (rA + rB)) * qAB1;
  const qC1 = qC0;
  const s1 = mkSnap(1, 'Touch A ↔ B', 'AB', qA1, qB1, qC1);

  // Step 2: Separate A, then Touch B ↔ C (V_B = V_C)
  const qBC2 = qB1 + qC1;
  const qA2 = qA1;
  const qB2 = (rB / (rB + rC)) * qBC2;
  const qC2 = (rC / (rB + rC)) * qBC2;
  const s2 = mkSnap(2, 'Touch B ↔ C', 'BC', qA2, qB2, qC2);

  // Step 3: Separate B, then Touch A ↔ C (V_A = V_C)
  const qAC3 = qA2 + qC2;
  const qA3 = (rA / (rA + rC)) * qAC3;
  const qB3 = qB2;
  const qC3 = (rC / (rA + rC)) * qAC3;
  const s3 = mkSnap(3, 'Touch A ↔ C', 'AC', qA3, qB3, qC3);

  const history = [s0, s1, s2, s3];
  const activeStep = params.seqStep;

  return {
    rA,
    rB,
    rC,
    activeStep,
    history,
    current: history[activeStep],
    totalChargeConservedMicroC: cleanZero(qA0 + qB0 + qC0),
  };
}

// ============================================================================
// MODE 3: GROUNDING & CHARGING BY INDUCTION (10.2.A.2 & 10.2.A.3)
// ============================================================================
export interface GroundingInductionResult {
  subMode: 'charging_by_induction' | 'isolated_grounding';
  stage: InductionStage;
  wrongOrder: boolean;
  conductorRM: number;
  sourceQMicroC: number;
  distanceM: number;
  sourcePresent: boolean;
  groundSwitchClosed: boolean;
  conductorNetQMicroC: number;
  nearFaceChargeSign: '+' | '-' | '0';
  farFaceChargeSign: '+' | '-' | '0';
  vExternalAtCondKV: number;
  vSelfAtCondKV: number;
  vConductorTotalKV: number;
  vGroundKV: number; // ALWAYS 0 (10.2.A.2)
  chargeFromGroundMicroC: number; // + means positive charge from ground (electrons went to ground); - means electrons came from ground
  electronFlowGround: 'from_ground' | 'to_ground' | 'none';
  stageTitle: string;
  stageExplanation: string;
}

export function evaluateGroundingInduction(
  params: Redistribution102Params,
): GroundingInductionResult {
  const R = clamp102(params.indConductorRM, 0.3, 0.9);
  const Qext = params.indSourceQMicroC;
  const d = Math.max(R + 0.55, params.indDistanceM);
  const stage = params.indStage;

  // Sub-mode B: Direct Isolated Grounding (10.2.A.2)
  if (params.indSubMode === 'isolated_grounding') {
    const qInit = Qext;
    const grounded = stage >= 2;
    const qCond = grounded ? 0 : qInit;
    const vCond = cleanZero((KE_KV_M_PER_UC * qCond) / R);
    const chargeFromGround = grounded ? cleanZero(-qInit) : 0;
    let electronFlowGround: 'from_ground' | 'to_ground' | 'none' = 'none';
    if (grounded && qInit > 0.05) electronFlowGround = 'from_ground';
    else if (grounded && qInit < -0.05) electronFlowGround = 'to_ground';

    return {
      subMode: 'isolated_grounding',
      stage,
      wrongOrder: false,
      conductorRM: R,
      sourceQMicroC: qInit,
      distanceM: d,
      sourcePresent: false,
      groundSwitchClosed: stage === 2,
      conductorNetQMicroC: cleanZero(qCond),
      nearFaceChargeSign: qCond > 0.05 ? '+' : qCond < -0.05 ? '-' : '0',
      farFaceChargeSign: qCond > 0.05 ? '+' : qCond < -0.05 ? '-' : '0',
      vExternalAtCondKV: 0,
      vSelfAtCondKV: vCond,
      vConductorTotalKV: vCond,
      vGroundKV: 0,
      chargeFromGroundMicroC: chargeFromGround,
      electronFlowGround,
      stageTitle: grounded ? 'Grounded: V = V_Earth = 0 kV' : 'Isolated Charged Conductor',
      stageExplanation: grounded
        ? `Earth ground (V = 0 kV) supplies ${chargeFromGround >= 0 ? '+' : ''}${chargeFromGround.toFixed(2)} μC (${
            electronFlowGround === 'from_ground'
              ? 'electrons rise from Earth'
              : electronFlowGround === 'to_ground'
                ? 'excess electrons drain to Earth'
                : 'already neutral'
          }) until the conductor reaches V = 0.`
        : `Before closing the ground switch, the isolated conductor holds Q = ${qInit >= 0 ? '+' : ''}${qInit.toFixed(1)} μC at potential V = ${vCond >= 0 ? '+' : ''}${vCond.toFixed(1)} kV.`,
    };
  }

  // Sub-mode A: 4-Stage Charging by Induction (10.2.A.3)
  // Exact potential balance at conductor center: V_total = k*Q_cond/R + k*Q_ext/d
  // When grounded (Stage 2): V_total = 0 => Q_ind = -(R / d) * Q_ext
  const qInduced = cleanZero(-(R / d) * Qext);
  const vExtPresent = cleanZero((KE_KV_M_PER_UC * Qext) / d);

  if (stage === 1) {
    // Stage 1: External source near neutral isolated conductor -> polarized, Q = 0, V = V_ext ≠ 0
    return {
      subMode: 'charging_by_induction',
      stage: 1,
      wrongOrder: false,
      conductorRM: R,
      sourceQMicroC: Qext,
      distanceM: d,
      sourcePresent: true,
      groundSwitchClosed: false,
      conductorNetQMicroC: 0,
      nearFaceChargeSign: Qext > 0.05 ? '-' : Qext < -0.05 ? '+' : '0',
      farFaceChargeSign: Qext > 0.05 ? '+' : Qext < -0.05 ? '-' : '0',
      vExternalAtCondKV: vExtPresent,
      vSelfAtCondKV: 0,
      vConductorTotalKV: vExtPresent,
      vGroundKV: 0,
      chargeFromGroundMicroC: 0,
      electronFlowGround: 'none',
      stageTitle: 'Stage 1: Polarize Neutral Conductor',
      stageExplanation: `External charge Q_ext = ${Qext >= 0 ? '+' : ''}${Qext.toFixed(1)} μC polarizes the neutral conductor (Q = 0) and raises its uniform potential to V = ${vExtPresent >= 0 ? '+' : ''}${vExtPresent.toFixed(1)} kV.`,
    };
  }

  if (stage === 2) {
    // Stage 2: Ground switch closed while source present -> V = 0, Q_cond = -(R/d) Q_ext!
    const electronFlow: 'from_ground' | 'to_ground' | 'none' =
      Qext > 0.05 ? 'from_ground' : Qext < -0.05 ? 'to_ground' : 'none';
    return {
      subMode: 'charging_by_induction',
      stage: 2,
      wrongOrder: false,
      conductorRM: R,
      sourceQMicroC: Qext,
      distanceM: d,
      sourcePresent: true,
      groundSwitchClosed: true,
      conductorNetQMicroC: qInduced,
      nearFaceChargeSign: Qext > 0.05 ? '-' : Qext < -0.05 ? '+' : '0',
      farFaceChargeSign: '0',
      vExternalAtCondKV: vExtPresent,
      vSelfAtCondKV: cleanZero(-vExtPresent),
      vConductorTotalKV: 0,
      vGroundKV: 0,
      chargeFromGroundMicroC: qInduced,
      electronFlowGround: electronFlow,
      stageTitle: 'Stage 2: Ground Conductor (V = 0, Q ≠ 0!)',
      stageExplanation: `Ground switch forces V = V_self + V_ext = 0: ${
        electronFlow === 'from_ground'
          ? 'e⁻ rise from Earth'
          : electronFlow === 'to_ground'
            ? 'e⁻ drain to Earth'
            : 'no charge flows'
      }, inducing Q_ind = −(R/d)Q_ext = ${qInduced >= 0 ? '+' : ''}${qInduced.toFixed(2)} μC while V_Earth = 0.`,
    };
  }

  if (stage === 3) {
    // Stage 3: Disconnect ground while external field is STILL present -> trapped Q_ind!
    return {
      subMode: 'charging_by_induction',
      stage: 3,
      wrongOrder: false,
      conductorRM: R,
      sourceQMicroC: Qext,
      distanceM: d,
      sourcePresent: true,
      groundSwitchClosed: false,
      conductorNetQMicroC: qInduced,
      nearFaceChargeSign: Qext > 0.05 ? '-' : Qext < -0.05 ? '+' : '0',
      farFaceChargeSign: '0',
      vExternalAtCondKV: vExtPresent,
      vSelfAtCondKV: cleanZero(-vExtPresent),
      vConductorTotalKV: 0,
      vGroundKV: 0,
      chargeFromGroundMicroC: qInduced,
      electronFlowGround: 'none',
      stageTitle: 'Stage 3: Open Ground Switch (Charge Trapped)',
      stageExplanation: `Opening the ground switch first isolates the conductor while the external field still holds Q_ind = ${qInduced >= 0 ? '+' : ''}${qInduced.toFixed(2)} μC bound on the near side.`,
    };
  }

  // Stage 4: Remove external field
  if (params.indWrongOrder) {
    // Wrong order: external field removed BEFORE ground was opened -> Q drains back to 0!
    return {
      subMode: 'charging_by_induction',
      stage: 4,
      wrongOrder: true,
      conductorRM: R,
      sourceQMicroC: Qext,
      distanceM: d,
      sourcePresent: false,
      groundSwitchClosed: true,
      conductorNetQMicroC: 0,
      nearFaceChargeSign: '0',
      farFaceChargeSign: '0',
      vExternalAtCondKV: 0,
      vSelfAtCondKV: 0,
      vConductorTotalKV: 0,
      vGroundKV: 0,
      chargeFromGroundMicroC: 0,
      electronFlowGround: Qext > 0.05 ? 'to_ground' : Qext < -0.05 ? 'from_ground' : 'none',
      stageTitle: 'Wrong Order: Source Removed While Grounded!',
      stageExplanation: `Because the ground switch stayed closed when Q_ext was removed, the induced charge flowed straight back to Earth — leaving the conductor neutral (Q = 0, V = 0).`,
    };
  }

  const vFinal = cleanZero((KE_KV_M_PER_UC * qInduced) / R);
  const signChar = qInduced > 0.05 ? '+' : qInduced < -0.05 ? '-' : '0';
  return {
    subMode: 'charging_by_induction',
    stage: 4,
    wrongOrder: false,
    conductorRM: R,
    sourceQMicroC: Qext,
    distanceM: d,
    sourcePresent: false,
    groundSwitchClosed: false,
    conductorNetQMicroC: qInduced,
    nearFaceChargeSign: signChar,
    farFaceChargeSign: signChar,
    vExternalAtCondKV: 0,
    vSelfAtCondKV: vFinal,
    vConductorTotalKV: vFinal,
    vGroundKV: 0,
    chargeFromGroundMicroC: qInduced,
    electronFlowGround: 'none',
    stageTitle: 'Stage 4: Permanently Charged by Induction!',
    stageExplanation: `Removing Q_ext after opening ground leaves Q_ind = ${qInduced >= 0 ? '+' : ''}${qInduced.toFixed(2)} μC (opposite sign to Q_ext) uniformly spread at V = ${vFinal >= 0 ? '+' : ''}${vFinal.toFixed(1)} kV.`,
  };
}

// ============================================================================
// MODE 4: CONCENTRIC CONDUCTING SHELL & GROUNDING SWITCHES (10.2.A.1–3)
// ============================================================================
export interface ConcentricGroundingResult {
  innerRM: number;
  outerRM: number;
  switchState: ConcentricSwitchState;
  qInnerInitMicroC: number;
  qOuterInitMicroC: number;
  qInnerFinalMicroC: number;
  qShellInnerWallMicroC: number;
  qShellOuterWallMicroC: number;
  qOuterNetFinalMicroC: number;
  chargeFromGroundMicroC: number;
  vInnerKV: number;
  vOuterKV: number;
  eGapJustOutsideInnerKVPerM: number;
  eOutsideShellKVPerM: number;
  summaryText: string;
}

export function evaluateConcentricGrounding(
  params: Redistribution102Params,
): ConcentricGroundingResult {
  const a = clamp102(params.concInnerRM, 0.22, 0.58);
  const b = Math.max(a + 0.32, clamp102(params.concOuterRM, 0.72, 1.18));
  const qa0 = params.concQInnerInitMicroC;
  const qb0 = params.concQOuterInitMicroC;
  const st = params.concSwitchState;

  let qInnerF = qa0;
  let qOuterNetF = qb0;
  let chargeFromGround = 0;

  if (st === 'wire_inner_outer') {
    // Connecting inner sphere to outer shell forces V_a = V_b => E_gap = 0 => ALL charge moves to outer shell!
    qInnerF = 0;
    qOuterNetF = qa0 + qb0;
    chargeFromGround = 0;
  } else if (st === 'ground_outer') {
    // Grounding outer shell forces V_b = k(qInner + qOuterNet)/b = 0 => qOuterNet = -qInner
    qInnerF = qa0;
    qOuterNetF = -qa0;
    chargeFromGround = qOuterNetF - qb0;
  } else if (st === 'ground_inner') {
    // Grounding inner sphere (thin insulated wire through small hole) forces:
    // V_a = k*qInnerF/a + k*qb0/b = 0 => qInnerF = -(a/b)*qb0!
    qInnerF = -(a / b) * qb0;
    qOuterNetF = qb0;
    chargeFromGround = qInnerF - qa0;
  }

  qInnerF = cleanZero(qInnerF);
  qOuterNetF = cleanZero(qOuterNetF);
  chargeFromGround = cleanZero(chargeFromGround);

  // Gauss's law inside shell wall (E_metal = 0) => q_shell_inner = -qInnerF
  const qShellInner = cleanZero(-qInnerF);
  const qShellOuter = cleanZero(qOuterNetF - qShellInner); // = qOuterNetF + qInnerF

  const vOuter = cleanZero((KE_KV_M_PER_UC * (qInnerF + qOuterNetF)) / b);
  const vInner = cleanZero(KE_KV_M_PER_UC * (qInnerF / a + qOuterNetF / b));

  const eGap = cleanZero((KE_KV_M_PER_UC * Math.abs(qInnerF)) / (a * a));
  const eOut = cleanZero((KE_KV_M_PER_UC * Math.abs(qShellOuter)) / (b * b));

  let summaryText = '';
  if (st === 'isolated') {
    summaryText = `Isolated concentric conductors: inner holds ${qInnerF >= 0 ? '+' : ''}${qInnerF.toFixed(1)} μC (V_a = ${vInner >= 0 ? '+' : ''}${vInner.toFixed(1)} kV) and outer shell holds ${qOuterNetF >= 0 ? '+' : ''}${qOuterNetF.toFixed(1)} μC (V_b = ${vOuter >= 0 ? '+' : ''}${vOuter.toFixed(1)} kV).`;
  } else if (st === 'wire_inner_outer') {
    summaryText = `Internal wire closed (10.2.A.1): equipotential equilibrium V_a = V_b = ${vOuter >= 0 ? '+' : ''}${vOuter.toFixed(1)} kV pushes 100% of charge onto the outer surface (q_a = 0, q_outer = ${qShellOuter >= 0 ? '+' : ''}${qShellOuter.toFixed(1)} μC).`;
  } else if (st === 'ground_outer') {
    summaryText = `Outer shell grounded (V_b = 0): outer wall drains to q_out = 0 while inner wall retains q_in = ${qShellInner >= 0 ? '+' : ''}${qShellInner.toFixed(1)} μC (grounded shell is NOT neutral!).`;
  } else {
    summaryText = `Inner sphere grounded (V_a = 0): k·q_a/a + k·Q_b/b = 0 induces q_a = −(a/b)Q_b = ${qInnerF >= 0 ? '+' : ''}${qInnerF.toFixed(2)} μC while outer shell stays at V_b = ${vOuter >= 0 ? '+' : ''}${vOuter.toFixed(1)} kV.`;
  }

  return {
    innerRM: a,
    outerRM: b,
    switchState: st,
    qInnerInitMicroC: qa0,
    qOuterInitMicroC: qb0,
    qInnerFinalMicroC: qInnerF,
    qShellInnerWallMicroC: qShellInner,
    qShellOuterWallMicroC: qShellOuter,
    qOuterNetFinalMicroC: qOuterNetF,
    chargeFromGroundMicroC: chargeFromGround,
    vInnerKV: vInner,
    vOuterKV: vOuter,
    eGapJustOutsideInnerKVPerM: eGap,
    eOutsideShellKVPerM: eOut,
    summaryText,
  };
}

// ============================================================================
// AP SKILL 2.A (SYMBOLIC DERIVATION PATHWAYS) & SKILL 2.C (COMPARISONS)
// ============================================================================
export interface DerivationStep102 {
  stepNumber: number;
  lawName: string;
  equation: string;
  note: string;
}

export interface DerivationPathway102 {
  id: string;
  mode: Redistribution102Mode;
  ekCode: string;
  title: string;
  goalExpression: string;
  steps: DerivationStep102[];
}

export const DERIVATION_PATHWAYS_102: DerivationPathway102[] = [
  {
    id: 'derive-two-spheres',
    mode: 'contact_equipotential',
    ekCode: '10.2.A.1',
    title: 'Final Charge & Potential of Two Contacted Spheres',
    goalExpression: 'Q₁f = [R₁ / (R₁ + R₂)] Q_tot   &   V_f = k_e Q_tot / (R₁ + R₂)',
    steps: [
      {
        stepNumber: 1,
        lawName: 'Conservation of Charge',
        equation: 'Q₁f + Q₂f = Q₁i + Q₂i = Q_tot',
        note: 'No charge leaves the two-conductor isolated system during electrical contact.',
      },
      {
        stepNumber: 2,
        lawName: 'Equipotential Equilibrium (10.2.A.1)',
        equation: 'V₁f = V₂f  ⇒  k_e Q₁f / R₁ = k_e Q₂f / R₂',
        note: 'Charge flows until both conductor surfaces sit at the exact same electric potential.',
      },
      {
        stepNumber: 3,
        lawName: 'Substitute Ratio into Total Charge',
        equation: 'Q₂f = (R₂ / R₁) Q₁f  ⇒  Q₁f (1 + R₂ / R₁) = Q_tot',
        note: 'Express Q₂f in terms of Q₁f and factor out Q₁f.',
      },
      {
        stepNumber: 4,
        lawName: 'Symbolic Final Result & Surface Field Ratio',
        equation: 'Q₁f = [R₁/(R₁+R₂)] Q_tot,   E₁f / E₂f = σ₁f / σ₂f = R₂ / R₁',
        note: 'Larger sphere holds more total charge (∝ R), while smaller sphere has higher σ and E (∝ 1/R).',
      },
    ],
  },
  {
    id: 'derive-sequential',
    mode: 'sequential_spheres',
    ekCode: '10.2.A.1',
    title: 'Sequential Touching of Identical vs. Unequal Spheres',
    goalExpression: 'For identical spheres (A→B, then B→C): Q_A = Q/2, Q_B = Q_C = Q/4',
    steps: [
      {
        stepNumber: 1,
        lawName: 'First Contact (A ↔ B)',
        equation: 'Q_A1 = [R_A / (R_A + R_B)] (Q_A0 + Q_B0)',
        note: 'Spheres A and B reach common potential V_A1 = V_B1 before separation.',
      },
      {
        stepNumber: 2,
        lawName: 'Second Contact (B ↔ C)',
        equation: 'Q_B2 = [R_B / (R_B + R_C)] (Q_B1 + Q_C0)',
        note: 'Sphere B shares its new charge with C; Sphere A remains isolated at Q_A1.',
      },
      {
        stepNumber: 3,
        lawName: 'Third Contact (A ↔ C)',
        equation: 'Q_A3 = [R_A / (R_A + R_C)] (Q_A2 + Q_C2)',
        note: 'Touching A and C equalizes V_A3 = V_C3; order of contact changes final distribution!',
      },
    ],
  },
  {
    id: 'derive-induction',
    mode: 'grounding_induction',
    ekCode: '10.2.A.2–3',
    title: 'Induced Charge on a Grounded Conductor in an External Field',
    goalExpression: 'Q_ind = −(R / d) Q_ext',
    steps: [
      {
        stepNumber: 1,
        lawName: 'Superposition of Electric Potential',
        equation: 'V_cond = V_self + V_ext = k_e Q_ind / R + k_e Q_ext / d',
        note: 'Conductor potential equals its self-potential plus the external source potential at its center.',
      },
      {
        stepNumber: 2,
        lawName: 'Ground Reference Condition (10.2.A.2)',
        equation: 'V_cond = V_Earth = 0',
        note: 'Earth ground is an infinite reservoir pinned at V = 0 regardless of charge transferred.',
      },
      {
        stepNumber: 3,
        lawName: 'Solve for Induced Charge (10.2.A.3)',
        equation: 'k_e Q_ind / R = −k_e Q_ext / d  ⇒  Q_ind = −(R / d) Q_ext',
        note: 'Induced charge has opposite sign to Q_ext; open ground BEFORE removing Q_ext to trap it!',
      },
    ],
  },
  {
    id: 'derive-concentric',
    mode: 'concentric_grounding',
    ekCode: '10.2.A.2–3',
    title: 'Grounded Inner Sphere Inside a Charged Conducting Shell',
    goalExpression: 'q_a = −(a / b) Q_b',
    steps: [
      {
        stepNumber: 1,
        lawName: 'Potential of Inner Sphere (Superposition)',
        equation: 'V_a = k_e q_a / a + k_e Q_b / b',
        note: 'Outer shell Q_b adds constant potential k_e Q_b / b everywhere inside r ≤ b.',
      },
      {
        stepNumber: 2,
        lawName: 'Apply Ground Boundary Condition (10.2.A.2)',
        equation: 'V_a = 0  ⇒  k_e q_a / a + k_e Q_b / b = 0',
        note: 'Grounding sets potential V_a = 0, NOT charge q_a = 0!',
      },
      {
        stepNumber: 3,
        lawName: 'Solve for Induced Inner Charge & Outer Wall Charge',
        equation: 'q_a = −(a / b) Q_b,   q_outer_wall = Q_b + q_a = (1 − a/b) Q_b',
        note: 'Inner wall of shell acquires −q_a = +(a/b)Q_b so E = 0 inside the conducting shell.',
      },
    ],
  },
];

export interface ComparisonRow102 {
  id: string;
  quantity: string;
  labelA: string;
  valueA: string;
  labelB: string;
  valueB: string;
  ratioOrRelation: string;
  physicsLaw: string;
}

// ============================================================================
// AP SKILL 3.B: APPLY PHYSICAL LAWS TO MAKE A CLAIM
// ============================================================================
export interface LawChallenge102 {
  id: string;
  ekCode: string;
  title: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  preset: Partial<Redistribution102Params>;
}

export const LAW_CHALLENGES_102: LawChallenge102[] = [
  {
    id: 'ch-102-contact-force',
    ekCode: '10.2.A.1',
    title: 'Contact Force Flip: Attraction → Repulsion',
    prompt:
      'Two conducting spheres of radii R₁ = 0.4 m (Q₁ = +9 μC) and R₂ = 0.8 m (Q₂ = −3 μC) attract each other. They are briefly connected by a wire and then separated. What happens to the charge distribution and force?',
    options: [
      { id: 'a', text: 'Both end up +3 μC and repel equally.' },
      { id: 'b', text: 'R₁ gets +2 μC, R₂ gets +4 μC (V₁ = V₂), and they now repel.' },
      { id: 'c', text: 'R₁ gets +4 μC, R₂ gets +2 μC because the smaller sphere attracts more charge.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Q_tot = +6 μC splits in proportion to radius so V₁ = V₂: Q₁f = (0.4/1.2)(+6) = +2 μC and Q₂f = (0.8/1.2)(+6) = +4 μC. Because both final charges are positive, the interaction flips from attraction to repulsion!',
    preset: {
      mode: 'contact_equipotential',
      r1M: 0.4,
      r2M: 0.8,
      q1InitMicroC: 9,
      q2InitMicroC: -3,
      contactProgressPct: 100,
    },
  },
  {
    id: 'ch-102-ground-nonzero',
    ekCode: '10.2.A.2–3',
    title: 'Does Grounded Always Mean Zero Charge?',
    prompt:
      'A neutral metal sphere of radius R = 0.6 m sits d = 1.8 m from a fixed +8 μC charge. You close a grounding switch to Earth. What are the sphere’s potential V and net charge Q while grounded?',
    options: [
      { id: 'a', text: 'V = 0 and Q = 0 (ground always neutralizes any conductor).' },
      { id: 'b', text: 'V = 0 and Q = −2.67 μC (electrons flow UP from Earth so V_self + V_ext = 0).' },
      { id: 'c', text: 'V > 0 and Q = +2.67 μC (positive charge rises from Earth).' },
    ],
    correctOptionId: 'b',
    explanation:
      'Ground pins electric potential to V = 0 (10.2.A.2), NOT net charge to zero! Since V_ext = +kQ_ext/d > 0, electrons flow from Earth until Q_ind = −(R/d)Q_ext = −(0.6/1.8)(8) = −2.67 μC makes V_total = 0.',
    preset: {
      mode: 'grounding_induction',
      indSubMode: 'charging_by_induction',
      indConductorRM: 0.6,
      indSourceQMicroC: 8,
      indDistanceM: 1.8,
      indStage: 2,
      indWrongOrder: false,
    },
  },
  {
    id: 'ch-102-wrong-order',
    ekCode: '10.2.A.3',
    title: 'Sequence Trap in Charging by Induction',
    prompt:
      'During charging by induction with a +8 μC rod nearby, a student removes the +8 μC rod to infinity BEFORE disconnecting the grounding wire. What is the final net charge on the metal sphere?',
    options: [
      { id: 'a', text: 'Q = 0 μC — induced electrons drain back to Earth as soon as the rod leaves.' },
      { id: 'b', text: 'Q = −2.67 μC — the induced charge stays permanently locked on the sphere.' },
      { id: 'c', text: 'Q = +2.67 μC — removing the rod reverses the sign of the trapped charge.' },
    ],
    correctOptionId: 'a',
    explanation:
      'While connected to ground, V_sphere must remain 0. Once the external field vanishes (V_ext → 0), V_self = kQ/R must also return to 0, so the induced electrons flow back into Earth leaving Q = 0!',
    preset: {
      mode: 'grounding_induction',
      indSubMode: 'charging_by_induction',
      indConductorRM: 0.6,
      indSourceQMicroC: 8,
      indDistanceM: 1.8,
      indStage: 4,
      indWrongOrder: true,
    },
  },
  {
    id: 'ch-102-concentric-wire',
    ekCode: '10.2.A.1',
    title: 'Connecting Inner Sphere to Outer Concentric Shell',
    prompt:
      'An inner conducting sphere (+6 μC, radius a) sits inside a concentric hollow conducting shell (−2 μC, radius b). A switch connects them with an internal wire. Where does the net +4 μC reside at equilibrium?',
    options: [
      { id: 'a', text: 'Split proportionally by radius: q_a = [a/(a+b)](+4 μC) and q_b = [b/(a+b)](+4 μC).' },
      { id: 'b', text: '100% on the outer surface of the outer shell (q_a = 0, q_outer = +4 μC).' },
      { id: 'c', text: 'Half (+2 μC) on the inner sphere and half (+2 μC) on the outer shell.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Once wired together, both form one single connected conductor at V_a = V_b. With no potential difference across the gap, E_gap = 0, so Gauss’s law forces q_a = 0 — ALL +4 μC migrates to the outermost surface!',
    preset: {
      mode: 'concentric_grounding',
      concInnerRM: 0.4,
      concOuterRM: 0.95,
      concQInnerInitMicroC: 6,
      concQOuterInitMicroC: -2,
      concSwitchState: 'wire_inner_outer',
    },
  },
];

// ============================================================================
// UNIFIED EVALUATION SNAPSHOT
// ============================================================================
export interface Redistribution102Evaluation {
  mode: Redistribution102Mode;
  contact: ContactEquipotentialResult;
  sequential: SequentialSpheresResult;
  induction: GroundingInductionResult;
  concentric: ConcentricGroundingResult;
  kpiPrimaryLabel: string;
  kpiPrimaryValue: string;
  kpiSecondaryLabel: string;
  kpiSecondaryValue: string;
  kpiTertiaryLabel: string;
  kpiTertiaryValue: string;
  comparisonHeading: string;
  comparisonRows: ComparisonRow102[];
  activeDerivation: DerivationPathway102;
  liveNumericCheck: string;
  insightSummary: string;
}

export function evaluateRedistribution102(
  params: Redistribution102Params,
): Redistribution102Evaluation {
  const contact = evaluateContactEquipotential(params);
  const sequential = evaluateSequentialSpheres(params);
  const induction = evaluateGroundingInduction(params);
  const concentric = evaluateConcentricGrounding(params);

  let kpiPrimaryLabel = 'Final V_eq';
  let kpiPrimaryValue = `${contact.vFinalKV >= 0 ? '+' : ''}${contact.vFinalKV.toFixed(1)} kV`;
  let kpiSecondaryLabel = 'ΔQ Flow (1→2)';
  let kpiSecondaryValue = `${contact.deltaQToSphere2MicroC >= 0 ? '+' : ''}${contact.deltaQToSphere2MicroC.toFixed(2)} μC`;
  let kpiTertiaryLabel = 'Force State';
  let kpiTertiaryValue = `${contact.interactionFinal.toUpperCase()}`;

  let comparisonHeading = 'Before Contact vs. After Equipotential Contact';
  let comparisonRows: ComparisonRow102[] = [];
  let liveNumericCheck = '';
  let insightSummary = '';

  if (params.mode === 'contact_equipotential') {
    kpiPrimaryLabel = 'V₁ / V₂ Now';
    kpiPrimaryValue =
      contact.progressFrac >= 0.99
        ? `${contact.vFinalKV >= 0 ? '+' : ''}${contact.vFinalKV.toFixed(1)} kV`
        : `${contact.v1CurrentKV.toFixed(0)} / ${contact.v2CurrentKV.toFixed(0)} kV`;
    kpiSecondaryLabel = 'ΔQ (1 → 2)';
    kpiSecondaryValue = `${contact.deltaQToSphere2MicroC >= 0 ? '+' : ''}${contact.deltaQToSphere2MicroC.toFixed(2)} μC`;
    kpiTertiaryLabel = 'ΔU Lost';
    kpiTertiaryValue = `${contact.energyDissipatedMJ.toFixed(1)} mJ`;

    comparisonHeading = 'Before Contact vs. Equipotential Equilibrium (10.2.A.1)';
    comparisonRows = [
      {
        id: 'cmp-potentials',
        quantity: 'Surface Potentials',
        labelA: 'Before Contact',
        valueA: `V₁=${contact.v1InitKV.toFixed(1)} kV, V₂=${contact.v2InitKV.toFixed(1)} kV`,
        labelB: 'Equilibrium (100%)',
        valueB: `V₁ = V₂ = ${contact.vFinalKV >= 0 ? '+' : ''}${contact.vFinalKV.toFixed(1)} kV`,
        ratioOrRelation: 'V₁f = V₂f',
        physicsLaw: '10.2.A.1: Charge redistributes until surfaces reach equal electric potential',
      },
      {
        id: 'cmp-charges',
        quantity: 'Final Charge Split',
        labelA: `Sphere 1 (R₁=${contact.r1M.toFixed(2)}m)`,
        valueA: `${contact.q1FinalMicroC >= 0 ? '+' : ''}${contact.q1FinalMicroC.toFixed(2)} μC`,
        labelB: `Sphere 2 (R₂=${contact.r2M.toFixed(2)}m)`,
        valueB: `${contact.q2FinalMicroC >= 0 ? '+' : ''}${contact.q2FinalMicroC.toFixed(2)} μC`,
        ratioOrRelation: `Q₂/Q₁ = ${contact.ratioQ2ToQ1.toFixed(2)}×`,
        physicsLaw: 'Q_tot conserved; larger radius holds proportionally more charge (Q ∝ R)',
      },
      {
        id: 'cmp-force',
        quantity: 'Coulomb Interaction',
        labelA: 'Before Contact',
        valueA: `${Math.abs(contact.forceInitN * 1000).toFixed(1)} mN (${contact.interactionInit})`,
        labelB: 'After Contact',
        valueB: `${Math.abs(contact.forceFinalN * 1000).toFixed(1)} mN (${contact.interactionFinal})`,
        ratioOrRelation:
          contact.interactionInit !== contact.interactionFinal ? 'Sign Flipped!' : 'Same Sign',
        physicsLaw: 'LO 10.2.A: Shared final sign produces repulsion whenever Q_tot ≠ 0',
      },
      {
        id: 'cmp-energy',
        quantity: 'Electrostatic Energy U',
        labelA: 'Initial U_i',
        valueA: `${contact.uInitMJ.toFixed(1)} mJ`,
        labelB: 'Final U_f',
        valueB: `${contact.uFinalMJ.toFixed(1)} mJ`,
        ratioOrRelation: `ΔU = −${contact.energyDissipatedMJ.toFixed(1)} mJ`,
        physicsLaw: 'Energy dissipates as heat/spark whenever V₁i ≠ V₂i during transfer',
      },
    ];

    liveNumericCheck = `Q₁f = (${contact.r1M.toFixed(2)} / ${(contact.r1M + contact.r2M).toFixed(2)}) × (${contact.qTotMicroC >= 0 ? '+' : ''}${contact.qTotMicroC.toFixed(1)} μC) = ${contact.q1FinalMicroC >= 0 ? '+' : ''}${contact.q1FinalMicroC.toFixed(2)} μC, V_f = ${contact.vFinalKV >= 0 ? '+' : ''}${contact.vFinalKV.toFixed(1)} kV`;
    insightSummary =
      contact.progressFrac >= 0.99
        ? `Equipotential reached at V_f = ${contact.vFinalKV >= 0 ? '+' : ''}${contact.vFinalKV.toFixed(1)} kV: Q₁ = ${contact.q1FinalMicroC >= 0 ? '+' : ''}${contact.q1FinalMicroC.toFixed(2)} μC, Q₂ = ${contact.q2FinalMicroC >= 0 ? '+' : ''}${contact.q2FinalMicroC.toFixed(2)} μC, and the force is now ${contact.interactionFinal}.`
        : `Charge in transit (${(contact.progressFrac * 100).toFixed(0)}%): electrons flow ${
            contact.electronFlowDirection === '2_to_1'
              ? 'from Sphere 2 → Sphere 1 (low V to high V)'
              : contact.electronFlowDirection === '1_to_2'
                ? 'from Sphere 1 → Sphere 2 (low V to high V)'
                : 'at zero net rate (already equipotential)'
          } until V₁ = V₂.`;
  } else if (params.mode === 'sequential_spheres') {
    const cur = sequential.current;
    kpiPrimaryLabel = 'Active Step';
    kpiPrimaryValue = cur.label;
    kpiSecondaryLabel = 'Q_A/B/C (μC)';
    kpiSecondaryValue = `${cur.qA.toFixed(1)} / ${cur.qB.toFixed(1)} / ${cur.qC.toFixed(1)}`;
    kpiTertiaryLabel = 'Q_tot (Const)';
    kpiTertiaryValue = `${sequential.totalChargeConservedMicroC >= 0 ? '+' : ''}${sequential.totalChargeConservedMicroC.toFixed(1)} μC`;

    comparisonHeading = 'Sequential Contact History Across Spheres A, B, C';
    comparisonRows = [
      {
        id: 'seq-s0-s1',
        quantity: 'Step 0 → Step 1 (A↔B)',
        labelA: 'Initial (A, B, C)',
        valueA: `${sequential.history[0].qA.toFixed(1)}, ${sequential.history[0].qB.toFixed(1)}, ${sequential.history[0].qC.toFixed(1)} μC`,
        labelB: 'After A↔B',
        valueB: `${sequential.history[1].qA.toFixed(1)}, ${sequential.history[1].qB.toFixed(1)}, ${sequential.history[1].qC.toFixed(1)} μC`,
        ratioOrRelation: `V_A = V_B = ${sequential.history[1].vA.toFixed(0)} kV`,
        physicsLaw: '10.2.A.1: Sphere C is untouched while A and B equalize potential',
      },
      {
        id: 'seq-s1-s2',
        quantity: 'Step 1 → Step 2 (B↔C)',
        labelA: 'After B↔C',
        valueA: `${sequential.history[2].qA.toFixed(1)}, ${sequential.history[2].qB.toFixed(1)}, ${sequential.history[2].qC.toFixed(1)} μC`,
        labelB: 'Potentials (B, C)',
        valueB: `V_B = V_C = ${sequential.history[2].vB.toFixed(0)} kV`,
        ratioOrRelation: `Q_A stays ${sequential.history[2].qA.toFixed(1)} μC`,
        physicsLaw: 'B redistributes its post-Step-1 charge with C while A stays isolated',
      },
      {
        id: 'seq-s2-s3',
        quantity: 'Step 2 → Step 3 (A↔C)',
        labelA: 'After A↔C',
        valueA: `${sequential.history[3].qA.toFixed(1)}, ${sequential.history[3].qB.toFixed(1)}, ${sequential.history[3].qC.toFixed(1)} μC`,
        labelB: 'Final Potentials',
        valueB: `V_A=V_C=${sequential.history[3].vA.toFixed(0)} kV`,
        ratioOrRelation: `ΣQ = ${sequential.totalChargeConservedMicroC.toFixed(1)} μC`,
        physicsLaw: 'Final charges depend on the exact contact sequence, while ΣQ is strictly invariant',
      },
    ];

    liveNumericCheck = `Step ${cur.stepIndex} (${cur.label}): Q_A=${cur.qA.toFixed(2)}, Q_B=${cur.qB.toFixed(2)}, Q_C=${cur.qC.toFixed(2)} μC · Sum = ${cur.qTot.toFixed(2)} μC`;
    insightSummary = `${cur.label}: Q_A = ${cur.qA.toFixed(2)} μC, Q_B = ${cur.qB.toFixed(2)} μC, Q_C = ${cur.qC.toFixed(2)} μC (total charge strictly conserved at ${cur.qTot >= 0 ? '+' : ''}${cur.qTot.toFixed(1)} μC).`;
  } else if (params.mode === 'grounding_induction') {
    kpiPrimaryLabel = 'V_cond';
    kpiPrimaryValue = `${induction.vConductorTotalKV >= 0 ? '+' : ''}${induction.vConductorTotalKV.toFixed(1)} kV`;
    kpiSecondaryLabel = 'Net Q_cond';
    kpiSecondaryValue = `${induction.conductorNetQMicroC >= 0 ? '+' : ''}${induction.conductorNetQMicroC.toFixed(2)} μC`;
    kpiTertiaryLabel = 'V_Earth';
    kpiTertiaryValue = '0.0 kV';

    comparisonHeading = 'Ground Reference (V = 0) vs. Conductor Charge & Potential';
    comparisonRows = [
      {
        id: 'ind-v-balance',
        quantity: 'Potential Superposition',
        labelA: 'External V_ext',
        valueA: `${induction.vExternalAtCondKV >= 0 ? '+' : ''}${induction.vExternalAtCondKV.toFixed(1)} kV`,
        labelB: 'Self Potential V_self',
        valueB: `${induction.vSelfAtCondKV >= 0 ? '+' : ''}${induction.vSelfAtCondKV.toFixed(1)} kV`,
        ratioOrRelation: `V_tot = ${induction.vConductorTotalKV.toFixed(1)} kV`,
        physicsLaw: '10.2.A.2: Ground forces V_self + V_ext = 0 while Earth stays pinned at V = 0',
      },
      {
        id: 'ind-q-induced',
        quantity: 'Induced Charge Q_ind',
        labelA: 'Inducing Source Q_ext',
        valueA: `${induction.sourceQMicroC >= 0 ? '+' : ''}${induction.sourceQMicroC.toFixed(1)} μC`,
        labelB: 'Conductor Net Q',
        valueB: `${induction.conductorNetQMicroC >= 0 ? '+' : ''}${induction.conductorNetQMicroC.toFixed(2)} μC`,
        ratioOrRelation: `−R/d = −${(induction.conductorRM / induction.distanceM).toFixed(2)}`,
        physicsLaw: '10.2.A.3: Grounding in an external field induces opposite-sign charge',
      },
      {
        id: 'ind-order',
        quantity: 'Switch Sequence Comparison',
        labelA: 'Open Ground First (Valid)',
        valueA: `Traps ${(-(induction.conductorRM / induction.distanceM) * induction.sourceQMicroC).toFixed(2)} μC`,
        labelB: 'Remove Rod First (Trap)',
        valueB: 'Drains back to 0.00 μC',
        ratioOrRelation: induction.wrongOrder ? 'Drained!' : 'Order Matters',
        physicsLaw: 'Must disconnect ground BEFORE removing the external field to lock induced charge',
      },
    ];

    liveNumericCheck = `Q_ind = −(${induction.conductorRM.toFixed(2)} / ${induction.distanceM.toFixed(2)}) × (${induction.sourceQMicroC >= 0 ? '+' : ''}${induction.sourceQMicroC.toFixed(1)} μC) = ${(-(induction.conductorRM / induction.distanceM) * induction.sourceQMicroC).toFixed(2)} μC`;
    insightSummary = induction.stageExplanation;
  } else {
    // Mode 4: Concentric Shell Grounding
    kpiPrimaryLabel = 'V_a / V_b';
    kpiPrimaryValue = `${concentric.vInnerKV.toFixed(0)} / ${concentric.vOuterKV.toFixed(0)} kV`;
    kpiSecondaryLabel = 'q_a (Inner)';
    kpiSecondaryValue = `${concentric.qInnerFinalMicroC >= 0 ? '+' : ''}${concentric.qInnerFinalMicroC.toFixed(2)} μC`;
    kpiTertiaryLabel = 'q_outer Wall';
    kpiTertiaryValue = `${concentric.qShellOuterWallMicroC >= 0 ? '+' : ''}${concentric.qShellOuterWallMicroC.toFixed(2)} μC`;

    comparisonHeading = 'Concentric Inner Sphere (a) vs. Conducting Shell (b)';
    comparisonRows = [
      {
        id: 'conc-pot',
        quantity: 'Conductor Potentials',
        labelA: `Inner Sphere (a=${concentric.innerRM.toFixed(2)}m)`,
        valueA: `${concentric.vInnerKV >= 0 ? '+' : ''}${concentric.vInnerKV.toFixed(1)} kV`,
        labelB: `Outer Shell (b=${concentric.outerRM.toFixed(2)}m)`,
        valueB: `${concentric.vOuterKV >= 0 ? '+' : ''}${concentric.vOuterKV.toFixed(1)} kV`,
        ratioOrRelation:
          concentric.switchState === 'wire_inner_outer'
            ? 'V_a = V_b'
            : concentric.switchState === 'ground_inner'
              ? 'V_a = 0'
              : concentric.switchState === 'ground_outer'
                ? 'V_b = 0'
                : 'Isolated',
        physicsLaw: '10.2.A.1–2: Switch topology sets either V_a = V_b, V_b = 0, or V_a = 0',
      },
      {
        id: 'conc-walls',
        quantity: 'Shell Surface Charges',
        labelA: 'Inner Wall (r = b⁻)',
        valueA: `${concentric.qShellInnerWallMicroC >= 0 ? '+' : ''}${concentric.qShellInnerWallMicroC.toFixed(2)} μC`,
        labelB: 'Outer Wall (r = b⁺)',
        valueB: `${concentric.qShellOuterWallMicroC >= 0 ? '+' : ''}${concentric.qShellOuterWallMicroC.toFixed(2)} μC`,
        ratioOrRelation: `q_in = −q_a`,
        physicsLaw: 'Gauss’s Law in metal wall keeps E_metal = 0 so q_inner_wall = −q_a always',
      },
      {
        id: 'conc-ground',
        quantity: 'Earth Ground Transfer',
        labelA: 'ΔQ from Ground',
        valueA: `${concentric.chargeFromGroundMicroC >= 0 ? '+' : ''}${concentric.chargeFromGroundMicroC.toFixed(2)} μC`,
        labelB: 'Outer Field E(b⁺)',
        valueB: `${concentric.eOutsideShellKVPerM.toFixed(1)} kV/m`,
        ratioOrRelation: concentric.switchState === 'ground_outer' ? 'Shielded Out' : 'External Field',
        physicsLaw: 'Grounding outer shell zeroes E outside; grounding inner sphere induces q_a = −(a/b)Q_b',
      },
    ];

    liveNumericCheck =
      concentric.switchState === 'ground_inner'
        ? `q_a = −(${concentric.innerRM.toFixed(2)} / ${concentric.outerRM.toFixed(2)}) × (${concentric.qOuterInitMicroC >= 0 ? '+' : ''}${concentric.qOuterInitMicroC.toFixed(1)} μC) = ${concentric.qInnerFinalMicroC >= 0 ? '+' : ''}${concentric.qInnerFinalMicroC.toFixed(2)} μC`
        : `V_a = ${concentric.vInnerKV >= 0 ? '+' : ''}${concentric.vInnerKV.toFixed(1)} kV, V_b = ${concentric.vOuterKV >= 0 ? '+' : ''}${concentric.vOuterKV.toFixed(1)} kV, q_outer = ${concentric.qShellOuterWallMicroC >= 0 ? '+' : ''}${concentric.qShellOuterWallMicroC.toFixed(2)} μC`;
    insightSummary = concentric.summaryText;
  }

  const activeDerivation =
    DERIVATION_PATHWAYS_102.find(d => d.mode === params.mode) ?? DERIVATION_PATHWAYS_102[0];

  return {
    mode: params.mode,
    contact,
    sequential,
    induction,
    concentric,
    kpiPrimaryLabel,
    kpiPrimaryValue,
    kpiSecondaryLabel,
    kpiSecondaryValue,
    kpiTertiaryLabel,
    kpiTertiaryValue,
    comparisonHeading,
    comparisonRows,
    activeDerivation,
    liveNumericCheck,
    insightSummary,
  };
}
