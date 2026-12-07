// Pure physics & AP Physics C: Mechanics CED Topic 6.2 calculations
// Topic 6.2: Torque and Work (Unit 6: Energy and Momentum of Rotating Systems, CED p. 112)
// LO 6.2.A: Describe the work done on a rigid system by a given torque or collection of torques.
// EK 6.2.A.1: A torque can transfer energy into or out of an object or rigid system if the torque is exerted over an angular displacement.
// EK 6.2.A.2: W = ∫_{θ₁}^{θ₂} τ dθ (and W = τ Δθ for constant torque).
// EK 6.2.A.3: Work done on a rigid system by a given torque can be found from the area under the curve of a τ(θ) vs. θ graph.
// Suggested Skills: 1.A, 2.A, 2.C, 3.B

export type TorqueWork62Mode =
  | 'energy_transfer'
  | 'variable_integral'
  | 'collection_torques'
  | 'area_graph_lab';

export type TorqueWork62SkillTab = '1A' | '2A' | '2C' | '3B';

export type VariableTorqueProfileId =
  | 'constant'
  | 'linear'
  | 'torsional_spring'
  | 'sinusoidal';

export type AreaScheduleId =
  | 'constant_rect'
  | 'ramp_up_tri'
  | 'ramp_down_tri'
  | 'biphasic_cancel'
  | 'half_angle_double'
  | 'custom_two_step';

export interface TorqueWork62Params {
  mode: TorqueWork62Mode;
  isPlaying: boolean;

  // Mode 1: Energy Transfer Lab (EK 6.2.A.1 & 6.2.A.2)
  constTorqueNm: number; // -20 to +20 N·m
  constDeltaThetaRad: number; // -12 to +12 rad (includes 0 for locked rotor)
  constInertiaKgM2: number; // 1.0 to 8.0 kg·m²
  constOmegaInitRadS: number; // -8 to +8 rad/s

  // Mode 2: Variable τ(θ) Integral Lab (EK 6.2.A.2 & 6.2.A.3)
  varProfile: VariableTorqueProfileId;
  varTheta1Rad: number; // 0 to 6 rad
  varTheta2Rad: number; // 0 to 9 rad
  varTau0Nm: number; // constant or intercept torque (-16 to +16 N·m)
  varSlopeK: number; // linear slope k in N·m/rad (-6 to +6)
  varSpringKappa: number; // torsional spring constant κ in N·m/rad (1 to 10)
  varSinAmpNm: number; // sinusoidal peak torque τ_max (2 to 20 N·m)
  varInertiaKgM2: number;
  varOmegaInitRadS: number;
  riemannN: number; // 4 to 40 subintervals
  showRiemannBars: boolean;

  // Mode 3: Collection of Torques Lab (LO 6.2.A)
  tau1DriveNm: number; // Outer rim drive (-20 to +20)
  tau2BrakeNm: number; // Caliper brake (-20 to +20)
  tau3InnerNm: number; // Inner drum load (-20 to +20)
  collDeltaThetaRad: number; // -10 to +10 rad
  collInertiaKgM2: number;
  collOmegaInitRadS: number;

  // Mode 4: Signed Area Graph Comparison Lab (EK 6.2.A.3 & Skill 2.C)
  areaScheduleA: AreaScheduleId;
  areaScheduleB: AreaScheduleId;
  areaPeakTauNm: number; // 2 to 16 N·m
  areaThetaEndRad: number; // 2 to 10 rad
  areaCustomSeg1Nm: number; // custom step 1 for B
  areaCustomSeg2Nm: number; // custom step 2 for B
  areaInertiaKgM2: number;
  areaOmegaInitRadS: number;

  // Visual guides
  showTorqueVectors: boolean;
  showAngleSector: boolean;
  showEnergyColumns: boolean;
}

export const DEFAULT_TORQUEWORK62_PARAMS: TorqueWork62Params = {
  mode: 'energy_transfer',
  isPlaying: true,

  // Mode 1 default: Positive driving torque speeding up flywheel (+W, energy INTO system)
  constTorqueNm: 10.0,
  constDeltaThetaRad: 6.0,
  constInertiaKgM2: 3.0,
  constOmegaInitRadS: 2.0,

  // Mode 2 default: Linear torque ramp showing trapezoidal area under τ(θ)
  varProfile: 'linear',
  varTheta1Rad: 0.0,
  varTheta2Rad: 6.0,
  varTau0Nm: 2.0,
  varSlopeK: 2.0,
  varSpringKappa: 4.0,
  varSinAmpNm: 12.0,
  varInertiaKgM2: 3.0,
  varOmegaInitRadS: 2.0,
  riemannN: 12,
  showRiemannBars: true,

  // Mode 3 default: Drive +14 N·m, Brake -6 N·m, Inner Load -2 N·m => Net +6 N·m
  tau1DriveNm: 14.0,
  tau2BrakeNm: -6.0,
  tau3InnerNm: -2.0,
  collDeltaThetaRad: 5.0,
  collInertiaKgM2: 3.0,
  collOmegaInitRadS: 2.0,

  // Mode 4 default: Constant Rectangle vs Linear Ramp Triangle (2× area comparison)
  areaScheduleA: 'constant_rect',
  areaScheduleB: 'ramp_up_tri',
  areaPeakTauNm: 10.0,
  areaThetaEndRad: 6.0,
  areaCustomSeg1Nm: 10.0,
  areaCustomSeg2Nm: -10.0,
  areaInertiaKgM2: 3.0,
  areaOmegaInitRadS: 3.0,

  showTorqueVectors: true,
  showAngleSector: true,
  showEnergyColumns: true,
};

export interface CurvePoint {
  theta: number;
  tau: number;
}

export interface RiemannBar {
  thetaLeft: number;
  thetaRight: number;
  thetaMid: number;
  tauMid: number;
  dTheta: number;
  barWorkJ: number;
}

export interface EnergyTransferResult {
  torqueNm: number;
  deltaThetaRad: number;
  deltaThetaRev: number;
  inertiaKgM2: number;
  omegaInitRadS: number;
  kInitJ: number;
  workJ: number;
  kRawFinalJ: number;
  kFinalJ: number;
  omegaFinalMagRadS: number;
  omegaFinalSignedRadS: number;
  deltaKJ: number;
  isLockedZeroDisplacement: boolean;
  stoppedBeforeEnd: boolean;
  stopDeltaThetaRad: number | null;
  energyFlow: 'into' | 'out' | 'zero';
  energyFlowLabel: string;
  alphaRadS2: number;
  curve: CurvePoint[];
}

export interface VariableIntegralResult {
  profile: VariableTorqueProfileId;
  profileLabel: string;
  formulaText: string;
  antiderivativeText: string;
  theta1Rad: number;
  theta2Rad: number;
  deltaThetaRad: number;
  tauAtTheta1Nm: number;
  tauAtTheta2Nm: number;
  tauMeanNm: number;
  exactWorkJ: number;
  positiveAreaJ: number;
  negativeAreaJ: number;
  riemannMidWorkJ: number;
  riemannLeftWorkJ: number;
  riemannErrorJ: number;
  riemannErrorPct: number;
  kInitJ: number;
  kFinalJ: number;
  omegaFinalMagRadS: number;
  energyFlow: 'into' | 'out' | 'zero';
  curve: CurvePoint[];
  riemannBars: RiemannBar[];
}

export interface TorqueComponentRow {
  id: 'tau1' | 'tau2' | 'tau3';
  label: string;
  radiusM: number;
  torqueNm: number;
  forceTangentialN: number;
  workJ: number;
  effectLabel: string;
}

export interface CollectionTorquesResult {
  components: TorqueComponentRow[];
  deltaThetaRad: number;
  netTorqueNm: number;
  sumIndividualWorksJ: number;
  netTorqueTimesAngleJ: number;
  equivalenceErrorJ: number;
  kInitJ: number;
  kFinalJ: number;
  deltaKJ: number;
  omegaInitRadS: number;
  omegaFinalMagRadS: number;
  isSteadyCruiseZeroNet: boolean;
  energyFlow: 'into' | 'out' | 'zero';
  curveNet: CurvePoint[];
  curveTau1: CurvePoint[];
  curveTau2: CurvePoint[];
}

export interface AreaTrialMetrics {
  scheduleId: AreaScheduleId;
  scheduleLabel: string;
  geometryNote: string;
  workExactJ: number;
  positiveAreaJ: number;
  negativeAreaJ: number;
  kInitJ: number;
  kFinalJ: number;
  omegaFinalMagRadS: number;
  curve: CurvePoint[];
}

export interface AreaGraphLabResult {
  trialA: AreaTrialMetrics;
  trialB: AreaTrialMetrics;
  thetaEndRad: number;
  ratioAtoB: number | null;
  differenceAminusBJ: number;
  comparisonVerdict: string;
}

export interface TorqueWork62Result {
  energyTransfer: EnergyTransferResult;
  variableIntegral: VariableIntegralResult;
  collection: CollectionTorquesResult;
  areaLab: AreaGraphLabResult;
  activeTorqueNm: number;
  activeDeltaThetaRad: number;
  activeWorkJ: number;
  activeDeltaKJ: number;
  activeKFinalJ: number;
  activeFlowLabel: string;
}

export function cleanZero(v: number, eps = 0.005): number {
  return Math.abs(v) < eps ? 0 : v;
}

export function evaluateVariableTorqueAt(
  p: TorqueWork62Params,
  theta: number,
): number {
  switch (p.varProfile) {
    case 'constant':
      return p.varTau0Nm;
    case 'linear':
      return p.varTau0Nm + p.varSlopeK * theta;
    case 'torsional_spring':
      return -p.varSpringKappa * theta;
    case 'sinusoidal':
      return p.varSinAmpNm * Math.sin(theta);
  }
}

export function evaluateVariableAntiderivative(
  p: TorqueWork62Params,
  theta: number,
): number {
  switch (p.varProfile) {
    case 'constant':
      return p.varTau0Nm * theta;
    case 'linear':
      return p.varTau0Nm * theta + 0.5 * p.varSlopeK * theta * theta;
    case 'torsional_spring':
      return -0.5 * p.varSpringKappa * theta * theta;
    case 'sinusoidal':
      return -p.varSinAmpNm * Math.cos(theta);
  }
}

export function evaluateEnergyTransfer(p: TorqueWork62Params): EnergyTransferResult {
  const tau = cleanZero(p.constTorqueNm, 0.01);
  const dTheta = cleanZero(p.constDeltaThetaRad, 0.01);
  const I = Math.max(0.5, p.constInertiaKgM2);
  const wi = cleanZero(p.constOmegaInitRadS, 0.01);

  const kInitJ = 0.5 * I * wi * wi;
  const workJ = cleanZero(tau * dTheta, 0.001);
  const kRawFinalJ = kInitJ + workJ;
  const stoppedBeforeEnd = kRawFinalJ < -0.005;
  const kFinalJ = Math.max(0, kRawFinalJ);
  const deltaKJ = cleanZero(kFinalJ - kInitJ, 0.001);

  const omegaFinalMagRadS = Math.sqrt((2 * kFinalJ) / I);
  // Determine consistent direction of final angular velocity
  let finalSign = 1;
  if (Math.abs(dTheta) > 0.01) {
    finalSign = dTheta > 0 ? 1 : -1;
  } else if (Math.abs(wi) > 0.01) {
    finalSign = wi > 0 ? 1 : -1;
  } else if (Math.abs(tau) > 0.01) {
    finalSign = tau > 0 ? 1 : -1;
  }
  const omegaFinalSignedRadS = cleanZero(finalSign * omegaFinalMagRadS, 0.005);

  const stopDeltaThetaRad =
    stoppedBeforeEnd && Math.abs(tau) > 1e-6 ? -kInitJ / tau : null;

  const isLockedZeroDisplacement = Math.abs(dTheta) < 0.01;
  const energyFlow: 'into' | 'out' | 'zero' =
    workJ > 0.01 ? 'into' : workJ < -0.01 ? 'out' : 'zero';

  let energyFlowLabel = 'Zero Work (No Energy Transfer)';
  if (isLockedZeroDisplacement && Math.abs(tau) > 0.05) {
    energyFlowLabel = 'Locked Rotor (Δθ = 0 ⇒ W = 0 J)';
  } else if (energyFlow === 'into') {
    energyFlowLabel = 'Energy INTO System (+W, K_rot ↑)';
  } else if (energyFlow === 'out') {
    energyFlowLabel = stoppedBeforeEnd
      ? 'Energy OUT (−W, Rotor Stalls!)'
      : 'Energy OUT of System (−W, K_rot ↓)';
  }

  const curve: CurvePoint[] = [];
  const span = Math.abs(dTheta) > 0.05 ? dTheta : 4.0;
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * span;
    curve.push({ theta: th, tau });
  }

  return {
    torqueNm: tau,
    deltaThetaRad: dTheta,
    deltaThetaRev: dTheta / (2 * Math.PI),
    inertiaKgM2: I,
    omegaInitRadS: wi,
    kInitJ,
    workJ,
    kRawFinalJ,
    kFinalJ,
    omegaFinalMagRadS,
    omegaFinalSignedRadS,
    deltaKJ,
    isLockedZeroDisplacement,
    stoppedBeforeEnd,
    stopDeltaThetaRad,
    energyFlow,
    energyFlowLabel,
    alphaRadS2: tau / I,
    curve,
  };
}

export function evaluateVariableIntegral(p: TorqueWork62Params): VariableIntegralResult {
  const th1 = p.varTheta1Rad;
  const th2 = p.varTheta2Rad;
  const dTheta = cleanZero(th2 - th1, 0.005);
  const N = Math.max(4, Math.min(48, Math.round(p.riemannN)));
  const I = Math.max(0.5, p.varInertiaKgM2);
  const wi = cleanZero(p.varOmegaInitRadS, 0.01);

  const exactWorkJ = cleanZero(
    evaluateVariableAntiderivative(p, th2) - evaluateVariableAntiderivative(p, th1),
    0.0005,
  );

  // Fine numerical integration strictly for separating signed positive and negative area components
  const fineSteps = 240;
  const fineH = (th2 - th1) / fineSteps;
  let positiveAreaJ = 0;
  let negativeAreaJ = 0;
  for (let i = 0; i < fineSteps; i++) {
    const mid = th1 + (i + 0.5) * fineH;
    const dW = evaluateVariableTorqueAt(p, mid) * fineH;
    if (dW >= 0) positiveAreaJ += dW;
    else negativeAreaJ += dW;
  }
  positiveAreaJ = cleanZero(positiveAreaJ, 0.001);
  negativeAreaJ = cleanZero(negativeAreaJ, 0.001);

  // Riemann rectangles
  const h = (th2 - th1) / N;
  const riemannBars: RiemannBar[] = [];
  let riemannMidWorkJ = 0;
  let riemannLeftWorkJ = 0;
  for (let i = 0; i < N; i++) {
    const tL = th1 + i * h;
    const tR = tL + h;
    const tM = 0.5 * (tL + tR);
    const tauM = evaluateVariableTorqueAt(p, tM);
    const tauL = evaluateVariableTorqueAt(p, tL);
    const wMid = tauM * h;
    riemannMidWorkJ += wMid;
    riemannLeftWorkJ += tauL * h;
    riemannBars.push({
      thetaLeft: tL,
      thetaRight: tR,
      thetaMid: tM,
      tauMid: tauM,
      dTheta: h,
      barWorkJ: wMid,
    });
  }
  riemannMidWorkJ = cleanZero(riemannMidWorkJ, 0.0005);
  riemannLeftWorkJ = cleanZero(riemannLeftWorkJ, 0.0005);

  const riemannErrorJ = cleanZero(Math.abs(riemannMidWorkJ - exactWorkJ), 1e-6);
  const riemannErrorPct =
    Math.abs(exactWorkJ) > 0.05 ? (riemannErrorJ / Math.abs(exactWorkJ)) * 100 : 0;

  // High-resolution curve over [min(0, th1, th2), max(6, th1, th2)]
  const xStart = Math.min(0, th1, th2);
  const xEnd = Math.max(6, th1, th2);
  const curve: CurvePoint[] = [];
  const curveSteps = 72;
  for (let i = 0; i <= curveSteps; i++) {
    const th = xStart + (i / curveSteps) * (xEnd - xStart);
    curve.push({ theta: th, tau: evaluateVariableTorqueAt(p, th) });
  }

  const kInitJ = 0.5 * I * wi * wi;
  const kFinalJ = Math.max(0, kInitJ + exactWorkJ);
  const omegaFinalMagRadS = Math.sqrt((2 * kFinalJ) / I);
  const tauAtTheta1Nm = evaluateVariableTorqueAt(p, th1);
  const tauAtTheta2Nm = evaluateVariableTorqueAt(p, th2);
  const tauMeanNm = Math.abs(dTheta) > 0.01 ? exactWorkJ / dTheta : tauAtTheta1Nm;

  let profileLabel = 'Constant Torque';
  let formulaText = `τ(θ) = ${p.varTau0Nm.toFixed(1)} N·m`;
  let antiderivativeText = `F(θ) = ${p.varTau0Nm.toFixed(1)}·θ`;

  if (p.varProfile === 'linear') {
    profileLabel = 'Linear Torque Ramp';
    const signStr = p.varSlopeK >= 0 ? '+' : '−';
    formulaText = `τ(θ) = ${p.varTau0Nm.toFixed(1)} ${signStr} ${Math.abs(p.varSlopeK).toFixed(1)}θ`;
    antiderivativeText = `F(θ) = ${p.varTau0Nm.toFixed(1)}θ ${signStr} ${(Math.abs(p.varSlopeK) / 2).toFixed(2)}θ²`;
  } else if (p.varProfile === 'torsional_spring') {
    profileLabel = 'Torsional Spring (Restoring)';
    formulaText = `τ(θ) = −${p.varSpringKappa.toFixed(1)}θ`;
    antiderivativeText = `F(θ) = −${(p.varSpringKappa / 2).toFixed(2)}θ²`;
  } else if (p.varProfile === 'sinusoidal') {
    profileLabel = 'Sinusoidal Crank Torque';
    formulaText = `τ(θ) = ${p.varSinAmpNm.toFixed(1)} sin(θ)`;
    antiderivativeText = `F(θ) = −${p.varSinAmpNm.toFixed(1)} cos(θ)`;
  }

  const energyFlow: 'into' | 'out' | 'zero' =
    exactWorkJ > 0.01 ? 'into' : exactWorkJ < -0.01 ? 'out' : 'zero';

  return {
    profile: p.varProfile,
    profileLabel,
    formulaText,
    antiderivativeText,
    theta1Rad: th1,
    theta2Rad: th2,
    deltaThetaRad: dTheta,
    tauAtTheta1Nm,
    tauAtTheta2Nm,
    tauMeanNm,
    exactWorkJ,
    positiveAreaJ,
    negativeAreaJ,
    riemannMidWorkJ,
    riemannLeftWorkJ,
    riemannErrorJ,
    riemannErrorPct,
    kInitJ,
    kFinalJ,
    omegaFinalMagRadS,
    energyFlow,
    curve,
    riemannBars,
  };
}

export function evaluateCollectionTorques(p: TorqueWork62Params): CollectionTorquesResult {
  const dTheta = cleanZero(p.collDeltaThetaRad, 0.01);
  const I = Math.max(0.5, p.collInertiaKgM2);
  const wi = cleanZero(p.collOmegaInitRadS, 0.01);

  const defs: Array<{ id: 'tau1' | 'tau2' | 'tau3'; label: string; r: number; tau: number }> = [
    { id: 'tau1', label: 'Outer Drive Cable (τ₁)', r: 1.0, tau: cleanZero(p.tau1DriveNm, 0.01) },
    { id: 'tau2', label: 'Brake Caliper (τ₂)', r: 0.72, tau: cleanZero(p.tau2BrakeNm, 0.01) },
    { id: 'tau3', label: 'Inner Drum Load (τ₃)', r: 0.45, tau: cleanZero(p.tau3InnerNm, 0.01) },
  ];

  const components: TorqueComponentRow[] = defs.map((d) => {
    const w = cleanZero(d.tau * dTheta, 0.001);
    const effectLabel = w > 0.01 ? 'Energy IN (+)' : w < -0.01 ? 'Energy OUT (−)' : 'Zero Work';
    return {
      id: d.id,
      label: d.label,
      radiusM: d.r,
      torqueNm: d.tau,
      forceTangentialN: d.tau / d.r,
      workJ: w,
      effectLabel,
    };
  });

  const netTorqueNm = cleanZero(
    components.reduce((acc, c) => acc + c.torqueNm, 0),
    0.005,
  );
  const sumIndividualWorksJ = cleanZero(
    components.reduce((acc, c) => acc + c.workJ, 0),
    0.001,
  );
  const netTorqueTimesAngleJ = cleanZero(netTorqueNm * dTheta, 0.001);
  const equivalenceErrorJ = cleanZero(Math.abs(sumIndividualWorksJ - netTorqueTimesAngleJ), 1e-9);

  const kInitJ = 0.5 * I * wi * wi;
  const kFinalJ = Math.max(0, kInitJ + sumIndividualWorksJ);
  const deltaKJ = cleanZero(kFinalJ - kInitJ, 0.001);
  const omegaFinalMagRadS = Math.sqrt((2 * kFinalJ) / I);

  const isSteadyCruiseZeroNet =
    Math.abs(netTorqueNm) < 0.02 &&
    Math.abs(dTheta) > 0.05 &&
    components.some((c) => Math.abs(c.workJ) > 0.5);

  const energyFlow: 'into' | 'out' | 'zero' =
    sumIndividualWorksJ > 0.01 ? 'into' : sumIndividualWorksJ < -0.01 ? 'out' : 'zero';

  const span = Math.abs(dTheta) > 0.05 ? dTheta : 4.0;
  const curveNet: CurvePoint[] = [];
  const curveTau1: CurvePoint[] = [];
  const curveTau2: CurvePoint[] = [];
  for (let i = 0; i <= 24; i++) {
    const th = (i / 24) * span;
    curveNet.push({ theta: th, tau: netTorqueNm });
    curveTau1.push({ theta: th, tau: components[0].torqueNm });
    curveTau2.push({ theta: th, tau: components[1].torqueNm });
  }

  return {
    components,
    deltaThetaRad: dTheta,
    netTorqueNm,
    sumIndividualWorksJ,
    netTorqueTimesAngleJ,
    equivalenceErrorJ,
    kInitJ,
    kFinalJ,
    deltaKJ,
    omegaInitRadS: wi,
    omegaFinalMagRadS,
    isSteadyCruiseZeroNet,
    energyFlow,
    curveNet,
    curveTau1,
    curveTau2,
  };
}

export function evaluateAreaScheduleTorque(
  schedule: AreaScheduleId,
  theta: number,
  thetaEnd: number,
  peakTau: number,
  custom1: number,
  custom2: number,
): number {
  const T = Math.max(0.5, thetaEnd);
  const frac = Math.max(0, Math.min(1, theta / T));
  switch (schedule) {
    case 'constant_rect':
      return peakTau;
    case 'ramp_up_tri':
      return peakTau * frac;
    case 'ramp_down_tri':
      return peakTau * (1 - frac);
    case 'biphasic_cancel':
      return frac < 0.5 ? peakTau : -peakTau;
    case 'half_angle_double':
      return frac < 0.5 ? 2 * peakTau : 0;
    case 'custom_two_step':
      return frac < 0.5 ? custom1 : custom2;
  }
}

function buildAreaTrialMetrics(
  schedule: AreaScheduleId,
  peakTau: number,
  thetaEnd: number,
  custom1: number,
  custom2: number,
  inertiaKgM2: number,
  omegaInitRadS: number,
): AreaTrialMetrics {
  const T = Math.max(0.5, thetaEnd);
  let scheduleLabel = 'Constant Rectangle';
  let geometryNote = 'Area = τ_max · θ_end';
  let workExactJ = peakTau * T;
  let positiveAreaJ = Math.max(0, workExactJ);
  let negativeAreaJ = Math.min(0, workExactJ);

  if (schedule === 'ramp_up_tri') {
    scheduleLabel = 'Linear Ramp Up (Triangle)';
    geometryNote = 'Area = ½ · τ_max · θ_end';
    workExactJ = 0.5 * peakTau * T;
    positiveAreaJ = Math.max(0, workExactJ);
    negativeAreaJ = Math.min(0, workExactJ);
  } else if (schedule === 'ramp_down_tri') {
    scheduleLabel = 'Linear Ramp Down (Triangle)';
    geometryNote = 'Area = ½ · τ_max · θ_end';
    workExactJ = 0.5 * peakTau * T;
    positiveAreaJ = Math.max(0, workExactJ);
    negativeAreaJ = Math.min(0, workExactJ);
  } else if (schedule === 'biphasic_cancel') {
    scheduleLabel = 'Biphasic (+τ then −τ)';
    geometryNote = 'Area = +A − A = 0 J';
    workExactJ = 0;
    positiveAreaJ = 0.5 * Math.abs(peakTau) * T;
    negativeAreaJ = -0.5 * Math.abs(peakTau) * T;
  } else if (schedule === 'half_angle_double') {
    scheduleLabel = 'Double Torque, Half Angle';
    geometryNote = 'Area = (2τ_max)(½θ_end) = τ_max·θ_end';
    workExactJ = peakTau * T;
    positiveAreaJ = Math.max(0, workExactJ);
    negativeAreaJ = Math.min(0, workExactJ);
  } else if (schedule === 'custom_two_step') {
    scheduleLabel = 'Custom 2-Step Piecewise';
    geometryNote = 'Area = ½θ_end·(τ_seg1 + τ_seg2)';
    const w1 = custom1 * (T * 0.5);
    const w2 = custom2 * (T * 0.5);
    workExactJ = cleanZero(w1 + w2, 0.001);
    positiveAreaJ = (w1 > 0 ? w1 : 0) + (w2 > 0 ? w2 : 0);
    negativeAreaJ = (w1 < 0 ? w1 : 0) + (w2 < 0 ? w2 : 0);
  }

  const curve: CurvePoint[] = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * T;
    // Sample slightly inside half-boundary for crisp step rendering
    const sampleTh = i === steps / 2 ? th - 0.0001 : th;
    const tau = evaluateAreaScheduleTorque(schedule, sampleTh, T, peakTau, custom1, custom2);
    curve.push({ theta: th, tau });
    if (
      i === steps / 2 &&
      (schedule === 'biphasic_cancel' ||
        schedule === 'half_angle_double' ||
        schedule === 'custom_two_step')
    ) {
      const tauAfter = evaluateAreaScheduleTorque(schedule, th + 0.0001, T, peakTau, custom1, custom2);
      curve.push({ theta: th, tau: tauAfter });
    }
  }

  const I = Math.max(0.5, inertiaKgM2);
  const kInitJ = 0.5 * I * omegaInitRadS * omegaInitRadS;
  const kFinalJ = Math.max(0, kInitJ + workExactJ);
  const omegaFinalMagRadS = Math.sqrt((2 * kFinalJ) / I);

  return {
    scheduleId: schedule,
    scheduleLabel,
    geometryNote,
    workExactJ: cleanZero(workExactJ, 0.001),
    positiveAreaJ: cleanZero(positiveAreaJ, 0.001),
    negativeAreaJ: cleanZero(negativeAreaJ, 0.001),
    kInitJ,
    kFinalJ,
    omegaFinalMagRadS,
    curve,
  };
}

export function evaluateAreaGraphLab(p: TorqueWork62Params): AreaGraphLabResult {
  const trialA = buildAreaTrialMetrics(
    p.areaScheduleA,
    p.areaPeakTauNm,
    p.areaThetaEndRad,
    p.areaCustomSeg1Nm,
    p.areaCustomSeg2Nm,
    p.areaInertiaKgM2,
    p.areaOmegaInitRadS,
  );
  const trialB = buildAreaTrialMetrics(
    p.areaScheduleB,
    p.areaPeakTauNm,
    p.areaThetaEndRad,
    p.areaCustomSeg1Nm,
    p.areaCustomSeg2Nm,
    p.areaInertiaKgM2,
    p.areaOmegaInitRadS,
  );

  const differenceAminusBJ = cleanZero(trialA.workExactJ - trialB.workExactJ, 0.01);
  const ratioAtoB = Math.abs(trialB.workExactJ) > 0.05 ? trialA.workExactJ / trialB.workExactJ : null;

  let comparisonVerdict = 'W_A = W_B (Equal Signed Areas)';
  if (Math.abs(differenceAminusBJ) > 0.05) {
    if (differenceAminusBJ > 0) {
      comparisonVerdict =
        ratioAtoB !== null && ratioAtoB > 0
          ? `W_A > W_B (${ratioAtoB.toFixed(2)}× Area)`
          : `W_A > W_B (+${differenceAminusBJ.toFixed(1)} J)`;
    } else {
      const ratioBtoA =
        Math.abs(trialA.workExactJ) > 0.05 ? trialB.workExactJ / trialA.workExactJ : null;
      comparisonVerdict =
        ratioBtoA !== null && ratioBtoA > 0
          ? `W_B > W_A (${ratioBtoA.toFixed(2)}× Area)`
          : `W_B > W_A (+${Math.abs(differenceAminusBJ).toFixed(1)} J)`;
    }
  }

  return {
    trialA,
    trialB,
    thetaEndRad: p.areaThetaEndRad,
    ratioAtoB,
    differenceAminusBJ,
    comparisonVerdict,
  };
}

export function computeTorqueWork62State(p: TorqueWork62Params): TorqueWork62Result {
  const energyTransfer = evaluateEnergyTransfer(p);
  const variableIntegral = evaluateVariableIntegral(p);
  const collection = evaluateCollectionTorques(p);
  const areaLab = evaluateAreaGraphLab(p);

  if (p.mode === 'energy_transfer') {
    return {
      energyTransfer,
      variableIntegral,
      collection,
      areaLab,
      activeTorqueNm: energyTransfer.torqueNm,
      activeDeltaThetaRad: energyTransfer.deltaThetaRad,
      activeWorkJ: energyTransfer.workJ,
      activeDeltaKJ: energyTransfer.deltaKJ,
      activeKFinalJ: energyTransfer.kFinalJ,
      activeFlowLabel: energyTransfer.energyFlowLabel,
    };
  }
  if (p.mode === 'variable_integral') {
    return {
      energyTransfer,
      variableIntegral,
      collection,
      areaLab,
      activeTorqueNm: variableIntegral.tauMeanNm,
      activeDeltaThetaRad: variableIntegral.deltaThetaRad,
      activeWorkJ: variableIntegral.exactWorkJ,
      activeDeltaKJ: cleanZero(variableIntegral.kFinalJ - variableIntegral.kInitJ, 0.001),
      activeKFinalJ: variableIntegral.kFinalJ,
      activeFlowLabel:
        variableIntegral.exactWorkJ > 0.01
          ? 'Net Area > 0 (Energy IN)'
          : variableIntegral.exactWorkJ < -0.01
          ? 'Net Area < 0 (Energy OUT)'
          : 'Net Area = 0 (Balanced)',
    };
  }
  if (p.mode === 'collection_torques') {
    return {
      energyTransfer,
      variableIntegral,
      collection,
      areaLab,
      activeTorqueNm: collection.netTorqueNm,
      activeDeltaThetaRad: collection.deltaThetaRad,
      activeWorkJ: collection.sumIndividualWorksJ,
      activeDeltaKJ: collection.deltaKJ,
      activeKFinalJ: collection.kFinalJ,
      activeFlowLabel: collection.isSteadyCruiseZeroNet
        ? 'Στ = 0 ⇒ W_net = 0 (Steady ω)'
        : collection.sumIndividualWorksJ > 0.01
        ? 'Net Energy INTO System'
        : collection.sumIndividualWorksJ < -0.01
        ? 'Net Energy OUT of System'
        : 'Zero Net Work',
    };
  }
  return {
    energyTransfer,
    variableIntegral,
    collection,
    areaLab,
    activeTorqueNm: p.areaPeakTauNm,
    activeDeltaThetaRad: areaLab.thetaEndRad,
    activeWorkJ: areaLab.trialA.workExactJ,
    activeDeltaKJ: areaLab.trialA.workExactJ,
    activeKFinalJ: areaLab.trialA.kFinalJ,
    activeFlowLabel: areaLab.comparisonVerdict,
  };
}

// ============================================================================
// AP PHYSICS C: MECHANICS — TOPIC 6.2 SUGGESTED SKILLS BUILDERS
// Exact CED p. 112 Skills: 1.A, 2.A, 2.C, 3.B
// ============================================================================

export interface Skill1ARepresentationSpec {
  title: string;
  subtitle: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  shadeStartTheta: number;
  shadeEndTheta: number;
  primaryCurve: CurvePoint[];
  primaryLabel: string;
  secondaryCurve?: CurvePoint[];
  secondaryLabel?: string;
  riemannBars?: RiemannBar[];
  positiveAreaJ: number;
  negativeAreaJ: number;
  netWorkJ: number;
  tableRows: Array<{ label: string; value: string; tone: 'emerald' | 'sky' | 'amber' | 'rose' }>;
  energyBars: {
    kInitJ: number;
    workJ: number;
    kFinalJ: number;
  };
}

export function buildSkill1ARepresentation(
  p: TorqueWork62Params,
  res: TorqueWork62Result,
): Skill1ARepresentationSpec {
  if (p.mode === 'energy_transfer') {
    const e = res.energyTransfer;
    const xMax = Math.max(4, Math.abs(e.deltaThetaRad));
    const xMin = e.deltaThetaRad < 0 ? e.deltaThetaRad : 0;
    const xHi = e.deltaThetaRad > 0 ? e.deltaThetaRad : Math.max(4, Math.abs(e.deltaThetaRad));
    const yBound = Math.max(12, Math.abs(e.torqueNm) * 1.25);
    const posA = e.workJ > 0 ? e.workJ : 0;
    const negA = e.workJ < 0 ? e.workJ : 0;

    return {
      title: 'Torque vs. Angular Position — Signed Area Diagram',
      subtitle: 'Constant torque creates a rectangular area W = τ·Δθ (EK 6.2.A.2 & 6.2.A.3).',
      xLabel: 'Angular Position θ (rad)',
      yLabel: 'Torque τ (N·m)',
      xMin: Math.min(0, xMin),
      xMax: Math.max(0, e.deltaThetaRad > 0 ? xHi : Math.max(2, xMax * 0.25)),
      yMin: -yBound,
      yMax: yBound,
      shadeStartTheta: 0,
      shadeEndTheta: e.deltaThetaRad,
      primaryCurve: e.curve,
      primaryLabel: `τ = ${e.torqueNm.toFixed(1)} N·m`,
      positiveAreaJ: posA,
      negativeAreaJ: negA,
      netWorkJ: e.workJ,
      tableRows: [
        { label: 'Applied Torque τ', value: `${e.torqueNm >= 0 ? '+' : ''}${e.torqueNm.toFixed(1)} N·m`, tone: 'amber' },
        { label: 'Displacement Δθ', value: `${e.deltaThetaRad >= 0 ? '+' : ''}${e.deltaThetaRad.toFixed(2)} rad`, tone: 'sky' },
        { label: 'Rotational Work W', value: `${e.workJ >= 0 ? '+' : ''}${e.workJ.toFixed(1)} J`, tone: e.workJ >= 0 ? 'emerald' : 'rose' },
        { label: 'Final Speed |ω_f|', value: `${e.omegaFinalMagRadS.toFixed(2)} rad/s`, tone: 'emerald' },
      ],
      energyBars: {
        kInitJ: e.kInitJ,
        workJ: e.workJ,
        kFinalJ: e.kFinalJ,
      },
    };
  }

  if (p.mode === 'variable_integral') {
    const v = res.variableIntegral;
    const allTaus = v.curve.map((pt) => pt.tau);
    const maxAbsTau = Math.max(10, ...allTaus.map((t) => Math.abs(t))) * 1.15;
    const xMin = v.curve[0]?.theta ?? 0;
    const xMax = v.curve[v.curve.length - 1]?.theta ?? 6;

    return {
      title: `Area Under ${v.formulaText}`,
      subtitle: `Exact integral W = ${v.exactWorkJ.toFixed(2)} J vs. N=${p.riemannN} midpoint Riemann sum ${v.riemannMidWorkJ.toFixed(2)} J.`,
      xLabel: 'Angular Position θ (rad)',
      yLabel: 'Torque τ(θ) (N·m)',
      xMin,
      xMax,
      yMin: -maxAbsTau,
      yMax: maxAbsTau,
      shadeStartTheta: v.theta1Rad,
      shadeEndTheta: v.theta2Rad,
      primaryCurve: v.curve,
      primaryLabel: v.formulaText,
      riemannBars: p.showRiemannBars ? v.riemannBars : undefined,
      positiveAreaJ: v.positiveAreaJ,
      negativeAreaJ: v.negativeAreaJ,
      netWorkJ: v.exactWorkJ,
      tableRows: [
        { label: 'Integration Limits', value: `[${v.theta1Rad.toFixed(1)}, ${v.theta2Rad.toFixed(1)}] rad`, tone: 'sky' },
        { label: 'Exact ∫ τ dθ', value: `${v.exactWorkJ >= 0 ? '+' : ''}${v.exactWorkJ.toFixed(2)} J`, tone: v.exactWorkJ >= 0 ? 'emerald' : 'rose' },
        { label: `Riemann Sum (N=${p.riemannN})`, value: `${v.riemannMidWorkJ >= 0 ? '+' : ''}${v.riemannMidWorkJ.toFixed(2)} J`, tone: 'amber' },
        { label: 'Positive / Negative Area', value: `+${v.positiveAreaJ.toFixed(1)} / ${v.negativeAreaJ.toFixed(1)} J`, tone: 'sky' },
      ],
      energyBars: {
        kInitJ: v.kInitJ,
        workJ: v.exactWorkJ,
        kFinalJ: v.kFinalJ,
      },
    };
  }

  if (p.mode === 'collection_torques') {
    const c = res.collection;
    const maxAbsTau = Math.max(
      12,
      Math.abs(c.netTorqueNm),
      ...c.components.map((k) => Math.abs(k.torqueNm)),
    ) * 1.15;
    const xMin = Math.min(0, c.deltaThetaRad);
    const xMax = Math.max(0, c.deltaThetaRad > 0 ? c.deltaThetaRad : Math.max(2, Math.abs(c.deltaThetaRad) * 0.25));

    return {
      title: 'Collection of Torques: τ_net vs. Component Torques',
      subtitle: 'Total work equals the algebraic sum of individual torque works: W_net = W₁ + W₂ + W₃ = (Στ)Δθ.',
      xLabel: 'Angular Position θ (rad)',
      yLabel: 'Torque τ (N·m)',
      xMin,
      xMax: Math.max(xMin + 1, xMax),
      yMin: -maxAbsTau,
      yMax: maxAbsTau,
      shadeStartTheta: 0,
      shadeEndTheta: c.deltaThetaRad,
      primaryCurve: c.curveNet,
      primaryLabel: `τ_net = ${c.netTorqueNm.toFixed(1)} N·m`,
      secondaryCurve: c.curveTau1,
      secondaryLabel: `τ₁ = ${c.components[0].torqueNm.toFixed(1)} N·m`,
      positiveAreaJ: c.sumIndividualWorksJ > 0 ? c.sumIndividualWorksJ : 0,
      negativeAreaJ: c.sumIndividualWorksJ < 0 ? c.sumIndividualWorksJ : 0,
      netWorkJ: c.sumIndividualWorksJ,
      tableRows: [
        { label: 'Outer Drive W₁', value: `${c.components[0].workJ >= 0 ? '+' : ''}${c.components[0].workJ.toFixed(1)} J`, tone: c.components[0].workJ >= 0 ? 'emerald' : 'rose' },
        { label: 'Brake Caliper W₂', value: `${c.components[1].workJ >= 0 ? '+' : ''}${c.components[1].workJ.toFixed(1)} J`, tone: c.components[1].workJ >= 0 ? 'emerald' : 'rose' },
        { label: 'Inner Drum W₃', value: `${c.components[2].workJ >= 0 ? '+' : ''}${c.components[2].workJ.toFixed(1)} J`, tone: c.components[2].workJ >= 0 ? 'emerald' : 'rose' },
        { label: 'Net Work ΣW = (Στ)Δθ', value: `${c.sumIndividualWorksJ >= 0 ? '+' : ''}${c.sumIndividualWorksJ.toFixed(1)} J`, tone: 'amber' },
      ],
      energyBars: {
        kInitJ: c.kInitJ,
        workJ: c.sumIndividualWorksJ,
        kFinalJ: c.kFinalJ,
      },
    };
  }

  const a = res.areaLab;
  const maxAbsTau =
    Math.max(
      12,
      ...a.trialA.curve.map((pt) => Math.abs(pt.tau)),
      ...a.trialB.curve.map((pt) => Math.abs(pt.tau)),
    ) * 1.15;

  return {
    title: 'Dual-Trial Signed Area Overlay: Trial A vs. Trial B',
    subtitle: 'Compare the signed areas under τ_A(θ) and τ_B(θ) over identical [0, θ_end] intervals (EK 6.2.A.3).',
    xLabel: 'Angular Position θ (rad)',
    yLabel: 'Torque τ(θ) (N·m)',
    xMin: 0,
    xMax: a.thetaEndRad,
    yMin: -maxAbsTau,
    yMax: maxAbsTau,
    shadeStartTheta: 0,
    shadeEndTheta: a.thetaEndRad,
    primaryCurve: a.trialA.curve,
    primaryLabel: `Trial A (${a.trialA.workExactJ.toFixed(1)} J)`,
    secondaryCurve: a.trialB.curve,
    secondaryLabel: `Trial B (${a.trialB.workExactJ.toFixed(1)} J)`,
    positiveAreaJ: a.trialA.positiveAreaJ,
    negativeAreaJ: a.trialA.negativeAreaJ,
    netWorkJ: a.trialA.workExactJ,
    tableRows: [
      { label: 'Trial A Signed Area W_A', value: `${a.trialA.workExactJ >= 0 ? '+' : ''}${a.trialA.workExactJ.toFixed(1)} J`, tone: 'sky' },
      { label: 'Trial B Signed Area W_B', value: `${a.trialB.workExactJ >= 0 ? '+' : ''}${a.trialB.workExactJ.toFixed(1)} J`, tone: 'amber' },
      { label: 'Final Speed |ω_A| vs |ω_B|', value: `${a.trialA.omegaFinalMagRadS.toFixed(2)} vs ${a.trialB.omegaFinalMagRadS.toFixed(2)} rad/s`, tone: 'emerald' },
      { label: 'Area Verdict', value: a.comparisonVerdict, tone: 'emerald' },
    ],
    energyBars: {
      kInitJ: a.trialA.kInitJ,
      workJ: a.trialA.workExactJ,
      kFinalJ: a.trialA.kFinalJ,
    },
  };
}

export interface Skill2AStep {
  stepNumber: number;
  title: string;
  symbolicMath: string;
  explanation: string;
  liveNumeric: string;
}

export interface Skill2ACheckpoint {
  prompt: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  feedbackCorrect: string;
  feedbackWrong: string;
}

export interface Skill2ADerivation {
  title: string;
  objectiveTag: string;
  steps: Skill2AStep[];
  finalExpression: string;
  checkpoint: Skill2ACheckpoint;
}

export function buildSkill2ADerivation(
  p: TorqueWork62Params,
  res: TorqueWork62Result,
): Skill2ADerivation {
  if (p.mode === 'energy_transfer') {
    const e = res.energyTransfer;
    return {
      title: 'Deriving Rotational Work & Final Angular Speed',
      objectiveTag: 'EK 6.2.A.1 & 6.2.A.2',
      steps: [
        {
          stepNumber: 1,
          title: 'Start from Rotational Work Integral',
          symbolicMath: 'W = ∫[θ₁ → θ₂] τ dθ',
          explanation:
            'Because torque τ is constant over the angular displacement Δθ = θ₂ − θ₁, pull τ outside the integral.',
          liveNumeric: `W = (${e.torqueNm.toFixed(1)} N·m) · (${e.deltaThetaRad.toFixed(2)} rad) = ${e.workJ >= 0 ? '+' : ''}${e.workJ.toFixed(2)} J`,
        },
        {
          stepNumber: 2,
          title: 'Connect Net Work to ΔK_rot',
          symbolicMath: 'W_net = ΔK_rot = ½Iω_f² − ½Iω_i²',
          explanation:
            'Work done by the net torque transfers energy directly into (+W) or out of (−W) rotational kinetic energy.',
          liveNumeric: `K_f = K_i + W = ${e.kInitJ.toFixed(1)} + (${e.workJ >= 0 ? '+' : ''}${e.workJ.toFixed(1)}) = ${e.kFinalJ.toFixed(1)} J`,
        },
        {
          stepNumber: 3,
          title: 'Solve Symbolically for Final Angular Speed',
          symbolicMath: 'ω_f = √(ω_i² + 2τΔθ / I)',
          explanation:
            'Isolating ω_f recovers the rotational kinematic-energy identity ω_f² = ω_i² + 2αΔθ since α = τ/I.',
          liveNumeric: `|ω_f| = √(${(e.omegaInitRadS * e.omegaInitRadS).toFixed(1)} + 2(${e.workJ.toFixed(1)})/${e.inertiaKgM2.toFixed(1)}) = ${e.omegaFinalMagRadS.toFixed(2)} rad/s`,
        },
      ],
      finalExpression: 'W = τΔθ  ⇒  ω_f = √(ω_i² + 2τΔθ / I)',
      checkpoint: {
        prompt:
          'A constant braking torque −τ₀ acts while a flywheel of inertia I spins through +Δθ from initial speed ω₀ to rest (ω_f = 0). Which symbolic expression gives the stopping angle Δθ?',
        options: [
          { id: 'a', label: 'Δθ = Iω₀² / (2τ₀)' },
          { id: 'b', label: 'Δθ = Iω₀ / τ₀' },
          { id: 'c', label: 'Δθ = 2Iω₀² / τ₀' },
          { id: 'd', label: 'Δθ = τ₀ / (½Iω₀²)' },
        ],
        correctId: 'a',
        feedbackCorrect:
          'Exact! Setting W = −τ₀Δθ = 0 − ½Iω₀² gives Δθ = Iω₀² / (2τ₀) — quadrupling if ω₀ doubles.',
        feedbackWrong:
          'Use W_net = ΔK_rot: −τ₀Δθ = 0 − ½Iω₀², then divide both sides by −τ₀ to isolate Δθ.',
      },
    };
  }

  if (p.mode === 'variable_integral') {
    const v = res.variableIntegral;
    const antiderivLaw =
      p.varProfile === 'constant'
        ? 'W = ∫ τ₀ dθ = τ₀(θ₂ − θ₁)'
        : p.varProfile === 'linear'
        ? 'W = ∫ (τ₀ + kθ) dθ = τ₀(θ₂ − θ₁) + ½k(θ₂² − θ₁²)'
        : p.varProfile === 'torsional_spring'
        ? 'W = ∫ (−κθ) dθ = −½κ(θ₂² − θ₁²)'
        : 'W = ∫ τ_max sin(θ) dθ = τ_max(cos θ₁ − cos θ₂)';

    return {
      title: `Calculus Derivation: ${v.profileLabel}`,
      objectiveTag: 'EK 6.2.A.2',
      steps: [
        {
          stepNumber: 1,
          title: 'Set Up the Definite Torque Integral',
          symbolicMath: `W = ∫[${v.theta1Rad.toFixed(1)} → ${v.theta2Rad.toFixed(1)}] (${v.formulaText.replace('τ(θ) = ', '')}) dθ`,
          explanation:
            'Because torque depends on angular position θ, constant-torque multiplication W = τΔθ is invalid; integrate element by element dW = τ(θ) dθ.',
          liveNumeric: `τ(θ₁) = ${v.tauAtTheta1Nm.toFixed(2)} N·m  →  τ(θ₂) = ${v.tauAtTheta2Nm.toFixed(2)} N·m`,
        },
        {
          stepNumber: 2,
          title: 'Evaluate Exact Antiderivative F(θ₂) − F(θ₁)',
          symbolicMath: antiderivLaw,
          explanation:
            'Apply the Fundamental Theorem of Calculus to obtain the exact signed area between θ₁ and θ₂.',
          liveNumeric: `W_exact = ${v.exactWorkJ >= 0 ? '+' : ''}${v.exactWorkJ.toFixed(2)} J  (F = ${v.antiderivativeText})`,
        },
        {
          stepNumber: 3,
          title: 'Verify Against Riemann Sum Convergence',
          symbolicMath: 'lim (N → ∞) Σ τ(θᵢ*) Δθ = ∫ τ(θ) dθ',
          explanation:
            'Increasing N shrinks each slice Δθ = (θ₂ − θ₁)/N, converging on the analytical integral.',
          liveNumeric: `N = ${p.riemannN}: Σ = ${v.riemannMidWorkJ.toFixed(2)} J (error ${v.riemannErrorPct.toFixed(2)}%)`,
        },
      ],
      finalExpression: antiderivLaw,
      checkpoint: {
        prompt:
          'A torsional spring exerts restoring torque τ(θ) = −κθ as a rotor is twisted from θ₁ = 0 to θ₂ = θ_max. What is the work done BY the spring?',
        options: [
          { id: 'a', label: 'W = −κ θ_max²' },
          { id: 'b', label: 'W = −½κ θ_max²' },
          { id: 'c', label: 'W = +½κ θ_max²' },
          { id: 'd', label: 'W = −κ θ_max' },
        ],
        correctId: 'b',
        feedbackCorrect:
          'Correct! Integrating ∫₀^{θ_max} (−κθ) dθ = [−½κθ²]₀^{θ_max} = −½κθ_max², removing energy from the rotor to store in the spring.',
        feedbackWrong:
          'Remember the power rule for integration: ∫ θ dθ = ½θ², and keep the minus sign from τ(θ) = −κθ.',
      },
    };
  }

  if (p.mode === 'collection_torques') {
    const c = res.collection;
    return {
      title: 'Symbolic Superposition for a Collection of Torques',
      objectiveTag: 'LO 6.2.A',
      steps: [
        {
          stepNumber: 1,
          title: 'Integrate Each External Torque Individually',
          symbolicMath: 'W_k = ∫[θ₁ → θ₂] τ_k dθ = τ_k Δθ',
          explanation:
            'Each torque transfers energy independently into or out of the rigid body depending on its sign relative to Δθ.',
          liveNumeric: `W₁ = ${c.components[0].workJ.toFixed(1)} J,  W₂ = ${c.components[1].workJ.toFixed(1)} J,  W₃ = ${c.components[2].workJ.toFixed(1)} J`,
        },
        {
          stepNumber: 2,
          title: 'Use Linearity of Integration',
          symbolicMath: 'W_net = Σ W_k = ∫ (Σ τ_k) dθ = τ_net Δθ',
          explanation:
            'Summing individual works yields the exact same result as integrating the net torque τ_net = τ₁ + τ₂ + τ₃.',
          liveNumeric: `ΣW_k = ${c.sumIndividualWorksJ.toFixed(2)} J  ≡  (${c.netTorqueNm.toFixed(1)} N·m)(${c.deltaThetaRad.toFixed(1)} rad) = ${c.netTorqueTimesAngleJ.toFixed(2)} J`,
        },
        {
          stepNumber: 3,
          title: 'Apply Rotational Work-Energy Theorem',
          symbolicMath: 'ΔK_rot = W_net  ⇒  ½I(ω_f² − ω_i²) = (Σ τ_k) Δθ',
          explanation:
            'Only net work changes rotational kinetic energy; balanced torques (Στ = 0) keep ω constant even while individual torques transfer large energy.',
          liveNumeric: `ΔK_rot = ${c.deltaKJ >= 0 ? '+' : ''}${c.deltaKJ.toFixed(1)} J  ⇒  |ω_f| = ${c.omegaFinalMagRadS.toFixed(2)} rad/s`,
        },
      ],
      finalExpression: 'W_net = Σ ∫ τ_k dθ = ∫ (Σ τ_k) dθ = ΔK_rot',
      checkpoint: {
        prompt:
          'A motor applies +τ_m and friction applies −τ_f while a shaft turns through +Δθ at constant angular velocity ω. What is W_motor + W_friction?',
        options: [
          { id: 'a', label: '0 (since τ_m = τ_f ⇒ Στ = 0)' },
          { id: 'b', label: '2 τ_m Δθ' },
          { id: 'c', label: '+τ_m Δθ' },
          { id: 'd', label: '−τ_f Δθ' },
        ],
        correctId: 'a',
        feedbackCorrect:
          'Correct! Constant ω means ΔK_rot = 0, so W_net = W_motor + W_friction = (+τ_m − τ_f)Δθ = 0 even though W_motor > 0 and W_friction < 0.',
        feedbackWrong:
          'Check ΔK_rot when ω is constant: if K_rot does not change, W_net = W_motor + W_friction must be zero!',
      },
    };
  }

  const a = res.areaLab;
  return {
    title: 'Deriving Work Directly from Geometric Area Under τ(θ)',
    objectiveTag: 'EK 6.2.A.3',
    steps: [
      {
        stepNumber: 1,
        title: 'Partition Graph into Elementary Signed Regions',
        symbolicMath: 'W = Σ A_above − Σ |A_below|',
        explanation:
          'When rotating forward (dθ > 0), area above the θ-axis contributes positive work and area below contributes negative work.',
        liveNumeric: `Trial A: +${a.trialA.positiveAreaJ.toFixed(1)} / ${a.trialA.negativeAreaJ.toFixed(1)} J  |  Trial B: +${a.trialB.positiveAreaJ.toFixed(1)} / ${a.trialB.negativeAreaJ.toFixed(1)} J`,
      },
      {
        stepNumber: 2,
        title: 'Evaluate Exact Area Formula for Each Schedule',
        symbolicMath: `A: ${a.trialA.geometryNote}   |   B: ${a.trialB.geometryNote}`,
        explanation:
          'Different torque-angle shapes can enclose the exact same net area (hence identical ΔK_rot) or cancel to zero.',
        liveNumeric: `W_A = ${a.trialA.workExactJ.toFixed(1)} J   vs.   W_B = ${a.trialB.workExactJ.toFixed(1)} J`,
      },
    ],
    finalExpression: 'W = Signed Area under τ(θ) vs. θ = ΔK_rot',
    checkpoint: {
      prompt:
        'A torque drops linearly from +τ₀ at θ = 0 to −τ₀ at θ = θ_end. What is the net work done over [0, θ_end]?',
      options: [
        { id: 'a', label: 'W = τ₀ θ_end' },
        { id: 'b', label: 'W = ½ τ₀ θ_end' },
        { id: 'c', label: 'W = 0 (positive & negative triangles cancel)' },
        { id: 'd', label: 'W = −½ τ₀ θ_end' },
      ],
      correctId: 'c',
      feedbackCorrect:
        'Correct! The positive triangle on [0, ½θ_end] has area +¼τ₀θ_end and the symmetric negative triangle on [½θ_end, θ_end] has area −¼τ₀θ_end, summing to 0.',
      feedbackWrong:
        'Sketch τ(θ) crossing zero at the midpoint ½θ_end: compare the area above the axis with the area below the axis.',
    },
  };
}

export interface Skill2CScenario {
  id: string;
  ekRef: string;
  question: string;
  relation: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  explanation: string;
  presetParams: Partial<TorqueWork62Params>;
}

export function buildSkill2CScenarios(): Skill2CScenario[] {
  return [
    {
      id: '2c-rect-vs-tri',
      ekRef: 'EK 6.2.A.3',
      question:
        'Trial A exerts a constant torque τ_max over [0, θ_end]. Trial B ramps linearly from 0 to the same peak τ_max over [0, θ_end]. How does W_A compare to W_B?',
      relation: 'W_rect = τ_max θ_end   vs.   W_tri = ½ τ_max θ_end',
      options: [
        { id: 'eq', label: 'W_A = W_B' },
        { id: '2x', label: 'W_A = 2 W_B' },
        { id: '0.5x', label: 'W_A = ½ W_B' },
        { id: '4x', label: 'W_A = 4 W_B' },
      ],
      correctOptionId: '2x',
      explanation:
        'The rectangle encloses area τ_max·θ_end while the triangle encloses ½τ_max·θ_end, so Trial A transfers exactly 2× as much energy.',
      presetParams: {
        mode: 'area_graph_lab',
        areaScheduleA: 'constant_rect',
        areaScheduleB: 'ramp_up_tri',
        areaPeakTauNm: 10.0,
        areaThetaEndRad: 6.0,
      },
    },
    {
      id: '2c-double-tau-half-theta',
      ekRef: 'EK 6.2.A.2',
      question:
        'Trial A applies τ_max through full angle θ_end. Trial B applies 2τ_max through only half the angle (½θ_end), then zero torque. Compare W_A and W_B.',
      relation: 'W_A = τ_max θ_end   vs.   W_B = (2τ_max)(½θ_end)',
      options: [
        { id: 'eq', label: 'W_A = W_B (Equal Work)' },
        { id: '2x', label: 'W_B = 2 W_A' },
        { id: 'half', label: 'W_B = ½ W_A' },
        { id: '4x', label: 'W_B = 4 W_A' },
      ],
      correctOptionId: 'eq',
      explanation:
        'Work depends on the product (area) τΔθ: doubling torque while halving angular displacement leaves the area under τ(θ) unchanged, so W_A = W_B.',
      presetParams: {
        mode: 'area_graph_lab',
        areaScheduleA: 'constant_rect',
        areaScheduleB: 'half_angle_double',
        areaPeakTauNm: 10.0,
        areaThetaEndRad: 6.0,
      },
    },
    {
      id: '2c-cw-drive-vs-ccw-brake',
      ekRef: 'EK 6.2.A.1',
      question:
        'Case 1 applies negative torque τ = −10 N·m while the wheel rotates CCW (Δθ = +6 rad). Case 2 applies τ = −10 N·m while the wheel rotates CW (Δθ = −6 rad). Compare the signs of W₁ and W₂.',
      relation: 'W = τ Δθ',
      options: [
        { id: 'bothNeg', label: 'Both W₁ < 0 and W₂ < 0' },
        { id: 'opp', label: 'W₁ = −60 J (OUT), W₂ = +60 J (IN)' },
        { id: 'bothPos', label: 'Both W₁ > 0 and W₂ > 0' },
        { id: 'zero', label: 'W₁ = 0 and W₂ = 0' },
      ],
      correctOptionId: 'opp',
      explanation:
        'In Case 1, τ and Δθ oppose each other (W₁ = −60 J, energy leaves). In Case 2, both are CW (−), so (−10)(−6) = +60 J (energy enters)!',
      presetParams: {
        mode: 'energy_transfer',
        constTorqueNm: -10.0,
        constDeltaThetaRad: -6.0,
        constInertiaKgM2: 3.0,
        constOmegaInitRadS: -2.0,
      },
    },
    {
      id: '2c-sinusoid-pi-vs-2pi',
      ekRef: 'EK 6.2.A.3',
      question:
        'A crank torque obeys τ(θ) = τ_max sin(θ). Compare the net work from θ = 0 to π rad against the net work from θ = 0 to 2π rad.',
      relation: 'W = τ_max(cos θ₁ − cos θ₂)',
      options: [
        { id: 'double', label: 'W(0→2π) = 2 W(0→π)' },
        { id: 'zero', label: 'W(0→π) = 2τ_max, while W(0→2π) = 0' },
        { id: 'same', label: 'W(0→2π) = W(0→π)' },
        { id: 'neg', label: 'W(0→2π) = −2τ_max' },
      ],
      correctOptionId: 'zero',
      explanation:
        'From 0 to π, sin(θ) ≥ 0 gives W = +2τ_max. From π to 2π, sin(θ) ≤ 0 gives W = −2τ_max, so the full revolution has zero net signed area!',
      presetParams: {
        mode: 'variable_integral',
        varProfile: 'sinusoidal',
        varTheta1Rad: 0.0,
        varTheta2Rad: 6.28,
        varSinAmpNm: 12.0,
        riemannN: 24,
      },
    },
  ];
}

export interface Skill3BStep {
  stepNumber: number;
  title: string;
  lawApplied: string;
  claimStatement: string;
  liveNumeric: string;
}

export interface Skill3BClaimCard {
  id: string;
  ekRef: string;
  claim: string;
  verdict: 'supported' | 'refuted';
  reasoning: string;
  presetLabel: string;
  presetParams: Partial<TorqueWork62Params>;
}

export interface Skill3BApplication {
  title: string;
  objectiveTag: string;
  steps: Skill3BStep[];
  finalLaw: string;
  finalClaim: string;
}

export function buildSkill3BApplication(
  p: TorqueWork62Params,
  res: TorqueWork62Result,
): Skill3BApplication {
  if (p.mode === 'energy_transfer') {
    const e = res.energyTransfer;
    return {
      title: 'Applying Energy-Transfer Conditions for Torque Work',
      objectiveTag: 'EK 6.2.A.1 & 6.2.A.2',
      steps: [
        {
          stepNumber: 1,
          title: 'Check Angular Displacement Requirement',
          lawApplied: 'W = ∫ τ dθ = 0 whenever Δθ = 0',
          claimStatement:
            'A torque can only transfer energy into or out of a rigid system when exerted over a nonzero angular displacement.',
          liveNumeric: `Δθ = ${e.deltaThetaRad.toFixed(2)} rad (${e.deltaThetaRev.toFixed(2)} rev)  ·  τ = ${e.torqueNm.toFixed(1)} N·m`,
        },
        {
          stepNumber: 2,
          title: 'Determine Direction of Energy Transfer',
          lawApplied: 'Same sign (τ·Δθ > 0) ⇒ Energy IN  |  Opposite sign (τ·Δθ < 0) ⇒ Energy OUT',
          claimStatement:
            e.energyFlow === 'into'
              ? 'Because τ and Δθ share the same rotational sense, positive work transfers energy INTO the flywheel, increasing K_rot.'
              : e.energyFlow === 'out'
              ? 'Because τ opposes Δθ, negative work extracts energy OUT OF the flywheel, decreasing K_rot.'
              : 'With zero product τΔθ, no energy enters or leaves the rigid body.',
          liveNumeric: `W = ${e.workJ >= 0 ? '+' : ''}${e.workJ.toFixed(1)} J  ⇒  K_rot: ${e.kInitJ.toFixed(1)} J → ${e.kFinalJ.toFixed(1)} J`,
        },
      ],
      finalLaw: 'W_net = τΔθ = ΔK_rot',
      finalClaim: e.energyFlowLabel,
    };
  }

  if (p.mode === 'variable_integral') {
    const v = res.variableIntegral;
    return {
      title: 'Applying Definite Integration to Variable Torques',
      objectiveTag: 'EK 6.2.A.2 & 6.2.A.3',
      steps: [
        {
          stepNumber: 1,
          title: 'Identify Functional Dependence τ(θ)',
          lawApplied: `W = ∫[θ₁ → θ₂] τ(θ) dθ  with  ${v.formulaText}`,
          claimStatement:
            'When torque varies with angular position, the work equals the exact signed area bounded by the τ(θ) curve between θ₁ and θ₂.',
          liveNumeric: `Positive area = +${v.positiveAreaJ.toFixed(1)} J  |  Negative area = ${v.negativeAreaJ.toFixed(1)} J`,
        },
        {
          stepNumber: 2,
          title: 'Predict Rotational Kinetic Energy Change',
          lawApplied: 'ΔK_rot = W_exact = F(θ₂) − F(θ₁)',
          claimStatement:
            'The net signed area determines whether K_rot rises, falls, or returns to its initial value.',
          liveNumeric: `W_exact = ${v.exactWorkJ >= 0 ? '+' : ''}${v.exactWorkJ.toFixed(2)} J  ⇒  K_f = ${v.kFinalJ.toFixed(1)} J`,
        },
      ],
      finalLaw: 'W = ∫[θ₁ → θ₂] τ(θ) dθ = Signed Area',
      finalClaim: `Exact integral transfers ${v.exactWorkJ >= 0 ? '+' : ''}${v.exactWorkJ.toFixed(2)} J over Δθ = ${v.deltaThetaRad.toFixed(2)} rad.`,
    };
  }

  if (p.mode === 'collection_torques') {
    const c = res.collection;
    return {
      title: 'Applying Superposition to a Collection of Torques',
      objectiveTag: 'LO 6.2.A',
      steps: [
        {
          stepNumber: 1,
          title: 'Audit Each Torque’s Individual Energy Flow',
          lawApplied: 'W_k = τ_k Δθ  for k = 1, 2, 3',
          claimStatement:
            'Simultaneous torques can pump energy IN while braking torques pull energy OUT during the same rotation.',
          liveNumeric: `W₁ = ${c.components[0].workJ.toFixed(1)} J, W₂ = ${c.components[1].workJ.toFixed(1)} J, W₃ = ${c.components[2].workJ.toFixed(1)} J`,
        },
        {
          stepNumber: 2,
          title: 'Combine Into Net Torque Work',
          lawApplied: 'W_net = W₁ + W₂ + W₃ = (Στ)Δθ = ΔK_rot',
          claimStatement:
            c.isSteadyCruiseZeroNet
              ? 'Because individual positive and negative works cancel identically (Στ = 0), W_net = 0 and the rotor maintains constant ω.'
              : 'The algebraic sum of all torque works equals ΔK_rot of the rigid rotor.',
          liveNumeric: `W_net = ${c.sumIndividualWorksJ >= 0 ? '+' : ''}${c.sumIndividualWorksJ.toFixed(1)} J  |  ΔK = ${c.deltaKJ >= 0 ? '+' : ''}${c.deltaKJ.toFixed(1)} J`,
        },
      ],
      finalLaw: 'W_net = Σ W_k = ∫ (Στ) dθ = ΔK_rot',
      finalClaim: c.isSteadyCruiseZeroNet
        ? 'Individual torques do nonzero work, yet W_net = 0 keeps K_rot constant.'
        : `Net torque ${c.netTorqueNm.toFixed(1)} N·m transfers ${c.sumIndividualWorksJ.toFixed(1)} J into ΔK_rot.`,
    };
  }

  const a = res.areaLab;
  return {
    title: 'Applying Area-Under-Curve Law to Compare Rotating Trials',
    objectiveTag: 'EK 6.2.A.3',
    steps: [
      {
        stepNumber: 1,
        title: 'Compare Signed Areas Under τ(θ) Curves',
        lawApplied: 'W = Area(τ vs. θ)',
        claimStatement:
          'Even if two torque profiles share the same peak torque or endpoint, their work ratio equals the ratio of their signed enclosed areas.',
        liveNumeric: `W_A = ${a.trialA.workExactJ.toFixed(1)} J (${a.trialA.scheduleLabel}) vs. W_B = ${a.trialB.workExactJ.toFixed(1)} J (${a.trialB.scheduleLabel})`,
      },
      {
        stepNumber: 2,
        title: 'Link Area Comparison to Final Angular Speed',
        lawApplied: 'ΔK_rot = W  ⇒  Larger Signed Area ⇒ Greater Final ω',
        claimStatement:
          'For identical rotors starting at the same ω_i, the trial with greater net signed area finishes with greater K_rot and |ω_f|.',
        liveNumeric: `|ω_A| = ${a.trialA.omegaFinalMagRadS.toFixed(2)} rad/s  vs.  |ω_B| = ${a.trialB.omegaFinalMagRadS.toFixed(2)} rad/s`,
      },
    ],
    finalLaw: 'W = ∫ τ dθ = Signed Area under τ(θ)',
    finalClaim: a.comparisonVerdict,
  };
}

export function buildSkill3BClaims(): Skill3BClaimCard[] {
  return [
    {
      id: '3b-locked-wrench-work',
      ekRef: 'EK 6.2.A.1',
      claim:
        '“A mechanic pulls hard on a rusted bolt with a steady 18 N·m torque for 10 seconds, but the bolt never budges (Δθ = 0). Because a large torque is exerted, positive work is done on the bolt.”',
      verdict: 'refuted',
      reasoning:
        'Refuted! By EK 6.2.A.1 & 6.2.A.2, a torque transfers energy ONLY over a nonzero angular displacement: with Δθ = 0, W = ∫ τ dθ = 0 J regardless of torque magnitude or time.',
      presetLabel: 'Test Locked Rotor',
      presetParams: {
        mode: 'energy_transfer',
        constTorqueNm: 18.0,
        constDeltaThetaRad: 0.0,
        constInertiaKgM2: 3.0,
        constOmegaInitRadS: 0.0,
      },
    },
    {
      id: '3b-negative-torque-negative-work',
      ekRef: 'EK 6.2.A.1',
      claim:
        '“A clockwise (negative) torque always does negative work and removes energy from a rotating flywheel.”',
      verdict: 'refuted',
      reasoning:
        'Refuted! Work sign depends on the RELATIVE direction of τ and Δθ. If a clockwise torque (−τ) accelerates a wheel clockwise (−Δθ), W = (−τ)(−Δθ) > 0 transfers energy INTO the wheel.',
      presetLabel: 'Test CW Drive',
      presetParams: {
        mode: 'energy_transfer',
        constTorqueNm: -12.0,
        constDeltaThetaRad: -6.0,
        constInertiaKgM2: 3.0,
        constOmegaInitRadS: -2.0,
      },
    },
    {
      id: '3b-steady-cruise-zero-net',
      ekRef: 'LO 6.2.A',
      claim:
        '“When a motor (+12 N·m) and a brake (−12 N·m) act simultaneously while a flywheel rotates through +6 rad at constant speed, the motor does +72 J, the brake does −72 J, and net work is 0 J.”',
      verdict: 'supported',
      reasoning:
        'Supported! Individual torques transfer +72 J in and −72 J out simultaneously, while Στ = 0 ⇒ W_net = W₁ + W₂ = 0 J = ΔK_rot, preserving constant ω.',
      presetLabel: 'Test Steady Cruise',
      presetParams: {
        mode: 'collection_torques',
        tau1DriveNm: 12.0,
        tau2BrakeNm: -12.0,
        tau3InnerNm: 0.0,
        collDeltaThetaRad: 6.0,
        collInertiaKgM2: 3.0,
        collOmegaInitRadS: 4.0,
      },
    },
    {
      id: '3b-biphasic-zero-area',
      ekRef: 'EK 6.2.A.3',
      claim:
        '“If a torque pushes at +10 N·m for the first 3 rad and then reverses to −10 N·m for the next 3 rad, the net signed area is 0 J and the rotor finishes with its original rotational kinetic energy.”',
      verdict: 'supported',
      reasoning:
        'Supported! By EK 6.2.A.3, W = (+30 J) + (−30 J) = 0 J, so ΔK_rot = 0 and K_f = K_i (provided K_i was sufficient or the positive segment came first).',
      presetLabel: 'Test Biphasic Area',
      presetParams: {
        mode: 'area_graph_lab',
        areaScheduleA: 'biphasic_cancel',
        areaScheduleB: 'constant_rect',
        areaPeakTauNm: 10.0,
        areaThetaEndRad: 6.0,
        areaOmegaInitRadS: 3.0,
      },
    },
  ];
}
