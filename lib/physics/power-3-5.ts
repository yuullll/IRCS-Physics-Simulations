export type Power35Mode =
  | 'winch_hoist'
  | 'angled_tractor'
  | 'calculus_drive'
  | 'hill_cruise';

export type WinchKinematicsMode35 = 'constant_speed' | 'constant_accel';
export type CalculusProfile35 = 'const_force' | 'const_power' | 'sine_pulse';
export type Power35ChartMetric = 'power' | 'work' | 'sweep';

export interface Power35Params {
  mode: Power35Mode;

  // Mode 1: Dual Winch Lift Race (3.5.A.1, 3.5.A.2, 3.5.A.3)
  winchHeightM: number;
  winchMassAKg: number;
  winchMassBKg: number;
  winchTimeAS: number;
  winchTimeBS: number;
  winchElapsedS: number;
  winchKinematics: WinchKinematicsMode35;

  // Mode 2: Angled Pull & P_inst = F v cos(theta) (3.5.A.5)
  tractorForceN: number;
  tractorSpeedMs: number;
  tractorAngleDeg: number;
  tractorTimeS: number;

  // Mode 3: Calculus Drive P_inst = dW/dt & W = integral P dt (3.5.A.4)
  driveProfile: CalculusProfile35;
  driveMassKg: number;
  driveForceOrPower: number; // N for const_force/sine_pulse, W for const_power
  driveTotalTimeS: number;
  driveTimeProbeS: number;

  // Mode 4: Highway Hill Climb, Drag & Internal Conversion (3.5.A.1, 3.5.A.5)
  hillMassKg: number;
  hillGradeDeg: number;
  hillSpeedMs: number;
  hillDragCoeff: number; // c_d in F_drag = c_d * v^2 (N·s^2/m^2)
  hillRollMu: number;
  hillAccelMs2: number;
  hillDistancePhase: number;

  // Visual Overlays
  showPowerPillars: boolean;
  showForceVectors: boolean;
  showVelocityVector: boolean;
  showReferenceGuide: boolean;
}

export const G_35 = 9.81;

export const DEFAULT_POWER35_PARAMS: Power35Params = {
  mode: 'winch_hoist',

  winchHeightM: 8.0,
  winchMassAKg: 25,
  winchMassBKg: 25,
  winchTimeAS: 8.0,
  winchTimeBS: 4.0,
  winchElapsedS: 2.8,
  winchKinematics: 'constant_speed',

  tractorForceN: 120,
  tractorSpeedMs: 4.5,
  tractorAngleDeg: 35,
  tractorTimeS: 2.4,

  driveProfile: 'const_force',
  driveMassKg: 4.0,
  driveForceOrPower: 28,
  driveTotalTimeS: 6.0,
  driveTimeProbeS: 3.6,

  hillMassKg: 1200,
  hillGradeDeg: 8,
  hillSpeedMs: 18,
  hillDragCoeff: 0.42,
  hillRollMu: 0.015,
  hillAccelMs2: 0.0,
  hillDistancePhase: 0.35,

  showPowerPillars: true,
  showForceVectors: true,
  showVelocityVector: true,
  showReferenceGuide: true,
};

export interface WinchUnitState35 {
  label: string;
  massKg: number;
  targetTimeS: number;
  currentTimeS: number;
  heightM: number;
  speedMs: number;
  tensionN: number;
  workCurrentJ: number;
  workTotalJ: number;
  deltaUgTotalJ: number;
  deltaKTotalJ: number;
  pAvgW: number;
  pInstW: number;
  pPeakW: number;
  finished: boolean;
}

export interface WinchEvaluation35 {
  motorA: WinchUnitState35;
  motorB: WinchUnitState35;
  powerRatioBOverA: number;
  workRatioBOverA: number;
  maxRaceTimeS: number;
}

export interface TractorEvaluation35 {
  forceN: number;
  speedMs: number;
  angleDeg: number;
  angleRad: number;
  fParallelN: number;
  fPerpN: number;
  pInstW: number;
  pMaxPossibleW: number;
  displacementM: number;
  workDoneJ: number;
  regime: 'positive' | 'zero' | 'negative';
  regimeLabel: string;
}

export interface CalculusDriveEvaluation35 {
  profile: CalculusProfile35;
  timeS: number;
  totalTimeS: number;
  forceNowN: number;
  speedNowMs: number;
  positionNowM: number;
  workNowJ: number;
  workTotalJ: number;
  kineticNowJ: number;
  pInstNowW: number;
  pAvgTotalW: number;
  pAvgToNowW: number;
  pPeakW: number;
  ratioInstToAvg: number;
}

export interface HillCruiseEvaluation35 {
  massKg: number;
  gradeDeg: number;
  speedMs: number;
  fGravityN: number;
  fRollN: number;
  fDragN: number;
  fInertialN: number;
  fDriveTotalN: number;
  pGravW: number;
  pRollW: number;
  pDragW: number;
  pAccelW: number;
  pEngineTotalW: number;
  pEngineTotalKw: number;
  pEngineDoubleSpeedKw: number;
  pDragDoubleSpeedKw: number;
  dragSharePct: number;
  gravSharePct: number;
}

export interface Power35Evaluation {
  winch: WinchEvaluation35;
  tractor: TractorEvaluation35;
  drive: CalculusDriveEvaluation35;
  hill: HillCruiseEvaluation35;
  keyInsight: string;
}

export interface ChartPoint35 {
  x: number;
  y1: number;
  y2?: number;
  y3?: number;
}

export interface ChartSeries35 {
  title: string;
  xLabel: string;
  yLabel: string;
  series1Label: string;
  series2Label?: string;
  series3Label?: string;
  points: ChartPoint35[];
  cursorX: number;
  cursorY1: number;
  yMin: number;
  yMax: number;
}

export interface CalcStep35 {
  step: string;
  equation: string;
  substitution: string;
  resultWithUnits: string;
}

export interface ComparisonRow35 {
  quantity: string;
  stateA: string;
  stateB: string;
  deltaOrRatio: string;
}

export interface ComparisonTable35 {
  headerA: string;
  headerB: string;
  rows: ComparisonRow35[];
}

export interface Power35Drill {
  id: string;
  skill: '1.A' | '2.B' | '2.C';
  mode: Power35Mode;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Power35ClaimCard {
  id: string;
  ekRef: string;
  claim: string;
  verdict: 'Supported' | 'Refuted';
  reasoning: string;
  presetParams: Partial<Power35Params>;
}

export interface Power35Trial {
  id: number;
  mode: Power35Mode;
  label: string;
  xVal: number;
  yVal: number;
}

export function clamp35(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function evaluateSingleWinch(
  label: string,
  massKg: number,
  heightM: number,
  targetTimeS: number,
  elapsedS: number,
  kinematics: WinchKinematicsMode35,
): WinchUnitState35 {
  const m = clamp35(massKg, 2, 100);
  const h = clamp35(heightM, 1, 20);
  const T = clamp35(targetTimeS, 1, 16);
  const t = clamp35(elapsedS, 0, T);
  const finished = elapsedS >= T - 1e-6;
  const deltaUgTotalJ = m * G_35 * h;

  if (kinematics === 'constant_speed') {
    const vConst = h / T;
    const tensionN = m * G_35;
    const yNow = vConst * t;
    const speedMs = finished ? 0 : vConst;
    const workCurrentJ = tensionN * yNow;
    const workTotalJ = deltaUgTotalJ;
    const pAvgW = workTotalJ / T;
    const pInstW = finished ? 0 : tensionN * vConst;
    return {
      label,
      massKg: m,
      targetTimeS: T,
      currentTimeS: t,
      heightM: yNow,
      speedMs,
      tensionN,
      workCurrentJ,
      workTotalJ,
      deltaUgTotalJ,
      deltaKTotalJ: 0,
      pAvgW,
      pInstW,
      pPeakW: pAvgW,
      finished,
    };
  }

  // Constant acceleration from rest: h = 0.5 * a * T^2 => a = 2h / T^2
  const a = (2 * h) / (T * T);
  const tensionN = m * (G_35 + a);
  const yNow = 0.5 * a * t * t;
  const vTop = a * T;
  const speedMs = finished ? 0 : a * t;
  const deltaKTotalJ = 0.5 * m * vTop * vTop;
  const workTotalJ = deltaUgTotalJ + deltaKTotalJ; // equals tensionN * h
  const workCurrentJ = tensionN * yNow;
  const pAvgW = workTotalJ / T;
  const pPeakW = tensionN * vTop; // strictly 2 * pAvgW!
  const pInstW = finished ? 0 : tensionN * (a * t);

  return {
    label,
    massKg: m,
    targetTimeS: T,
    currentTimeS: t,
    heightM: yNow,
    speedMs,
    tensionN,
    workCurrentJ,
    workTotalJ,
    deltaUgTotalJ,
    deltaKTotalJ,
    pAvgW,
    pInstW,
    pPeakW,
    finished,
  };
}

export function evaluateWinchRace35(params: Power35Params): WinchEvaluation35 {
  const motorA = evaluateSingleWinch(
    'Motor A',
    params.winchMassAKg,
    params.winchHeightM,
    params.winchTimeAS,
    params.winchElapsedS,
    params.winchKinematics,
  );
  const motorB = evaluateSingleWinch(
    'Motor B',
    params.winchMassBKg,
    params.winchHeightM,
    params.winchTimeBS,
    params.winchElapsedS,
    params.winchKinematics,
  );
  return {
    motorA,
    motorB,
    powerRatioBOverA: motorA.pAvgW > 1e-6 ? motorB.pAvgW / motorA.pAvgW : 1,
    workRatioBOverA: motorA.workTotalJ > 1e-6 ? motorB.workTotalJ / motorA.workTotalJ : 1,
    maxRaceTimeS: Math.max(motorA.targetTimeS, motorB.targetTimeS),
  };
}

export function evaluateAngledTractor35(params: Power35Params): TractorEvaluation35 {
  const F = clamp35(params.tractorForceN, 10, 300);
  const v = clamp35(params.tractorSpeedMs, 0, 15);
  const angleDeg = clamp35(params.tractorAngleDeg, 0, 180);
  const angleRad = (angleDeg * Math.PI) / 180;
  const cosTheta = Math.abs(angleDeg - 90) < 1e-6 ? 0 : Math.cos(angleRad);
  const sinTheta = Math.sin(angleRad);
  const fParallelN = F * cosTheta;
  const fPerpN = F * sinTheta;
  const pInstW = fParallelN * v;
  const pMaxPossibleW = F * v;
  const t = clamp35(params.tractorTimeS, 0, 10);
  const displacementM = v * t;
  const workDoneJ = pInstW * t;

  let regime: 'positive' | 'zero' | 'negative' = 'zero';
  let regimeLabel = 'Zero Power (F ⊥ v)';
  if (pInstW > 1e-4) {
    regime = 'positive';
    regimeLabel = 'Positive Power (Energy In)';
  } else if (pInstW < -1e-4) {
    regime = 'negative';
    regimeLabel = 'Negative Power (Energy Out)';
  }

  return {
    forceN: F,
    speedMs: v,
    angleDeg,
    angleRad,
    fParallelN,
    fPerpN,
    pInstW,
    pMaxPossibleW,
    displacementM,
    workDoneJ,
    regime,
    regimeLabel,
  };
}

/** Exact analytical or closed-form evaluation of calculus drive at any time t in [0, T]. */
export function calculusDriveStateAtTime35(
  profile: CalculusProfile35,
  massKg: number,
  driveParam: number,
  totalTimeS: number,
  tInput: number,
): {
  forceN: number;
  speedMs: number;
  positionM: number;
  workJ: number;
  pInstW: number;
} {
  const m = clamp35(massKg, 0.5, 25);
  const T = clamp35(totalTimeS, 2, 12);
  const t = clamp35(tInput, 0, T);

  if (profile === 'const_force') {
    const F0 = clamp35(driveParam, 5, 120);
    const a = F0 / m;
    const v = a * t;
    const x = 0.5 * a * t * t;
    const W = F0 * x; // = 0.5 * m * v^2 = F0^2 * t^2 / (2m)
    const P = F0 * v; // = dW/dt = F0^2 * t / m
    return { forceN: F0, speedMs: v, positionM: x, workJ: W, pInstW: P };
  }

  if (profile === 'const_power') {
    // Engine delivers constant power P0 = driveParam * 5 (W) starting from gentle initial v0 = 1.0 m/s
    const P0 = clamp35(driveParam * 5, 20, 600);
    const v0 = 1.0;
    const K0 = 0.5 * m * v0 * v0;
    const W = P0 * t;
    const v = Math.sqrt((2 * (K0 + W)) / m);
    const F = P0 / Math.max(0.1, v);
    // Exact integral of sqrt(v0^2 + (2P0/m) t) dt = (m / (3 P0)) * (v^3 - v0^3)
    const x = (m / (3 * P0)) * (v * v * v - v0 * v0 * v0);
    return { forceN: F, speedMs: v, positionM: x, workJ: W, pInstW: P0 };
  }

  // Smooth thrust pulse: F(t) = F0 * sin(pi * t / T)
  // Exact impulse: m * v(t) = (F0 * T / pi) * (1 - cos(pi * t / T))
  // Exact work: W(t) = 0.5 * m * v(t)^2, and dW/dt = m * v(t) * a(t) = F(t) * v(t)
  const F0 = clamp35(driveParam * 1.4, 8, 160);
  const omega = Math.PI / T;
  const F = F0 * Math.sin(omega * t);
  const v = (F0 / (m * omega)) * (1 - Math.cos(omega * t));
  const x = (F0 / (m * omega)) * (t - Math.sin(omega * t) / omega);
  const W = 0.5 * m * v * v;
  const P = F * v;
  return { forceN: F, speedMs: v, positionM: x, workJ: W, pInstW: P };
}

export function evaluateCalculusDrive35(params: Power35Params): CalculusDriveEvaluation35 {
  const T = clamp35(params.driveTotalTimeS, 2, 12);
  const t = clamp35(params.driveTimeProbeS, 0, T);
  const now = calculusDriveStateAtTime35(
    params.driveProfile,
    params.driveMassKg,
    params.driveForceOrPower,
    T,
    t,
  );
  const end = calculusDriveStateAtTime35(
    params.driveProfile,
    params.driveMassKg,
    params.driveForceOrPower,
    T,
    T,
  );

  // Sample peak power across [0, T]
  let pPeakW = Math.max(now.pInstW, end.pInstW, 1);
  for (let i = 0; i <= 40; i++) {
    const sample = calculusDriveStateAtTime35(
      params.driveProfile,
      params.driveMassKg,
      params.driveForceOrPower,
      T,
      (i / 40) * T,
    );
    if (sample.pInstW > pPeakW) pPeakW = sample.pInstW;
  }

  const pAvgTotalW = end.workJ / T;
  const pAvgToNowW = t > 1e-4 ? now.workJ / t : 0;
  const k0 = params.driveProfile === 'const_power' ? 0.5 * params.driveMassKg * 1.0 : 0;

  return {
    profile: params.driveProfile,
    timeS: t,
    totalTimeS: T,
    forceNowN: now.forceN,
    speedNowMs: now.speedMs,
    positionNowM: now.positionM,
    workNowJ: now.workJ,
    workTotalJ: end.workJ,
    kineticNowJ: k0 + now.workJ,
    pInstNowW: now.pInstW,
    pAvgTotalW,
    pAvgToNowW,
    pPeakW,
    ratioInstToAvg: pAvgTotalW > 1e-6 ? now.pInstW / pAvgTotalW : 0,
  };
}

export function evaluateHillCruise35(params: Power35Params): HillCruiseEvaluation35 {
  const m = clamp35(params.hillMassKg, 400, 3000);
  const gradeDeg = clamp35(params.hillGradeDeg, 0, 22);
  const alpha = (gradeDeg * Math.PI) / 180;
  const v = clamp35(params.hillSpeedMs, 2, 40);
  const cd = clamp35(params.hillDragCoeff, 0, 1.2);
  const muR = clamp35(params.hillRollMu, 0, 0.06);
  const a = clamp35(params.hillAccelMs2, 0, 3.0);

  const fGravityN = m * G_35 * Math.sin(alpha);
  const fRollN = muR * m * G_35 * Math.cos(alpha);
  const fDragN = cd * v * v;
  const fInertialN = m * a;
  const fDriveTotalN = fGravityN + fRollN + fDragN + fInertialN;

  const pGravW = fGravityN * v;
  const pRollW = fRollN * v;
  const pDragW = fDragN * v; // = c_d * v^3
  const pAccelW = fInertialN * v;
  const pEngineTotalW = fDriveTotalN * v;

  const v2 = v * 2;
  const pDragDoubleW = cd * v2 * v2 * v2;
  const pEngineDoubleW = (fGravityN + fRollN + cd * v2 * v2 + fInertialN) * v2;

  return {
    massKg: m,
    gradeDeg,
    speedMs: v,
    fGravityN,
    fRollN,
    fDragN,
    fInertialN,
    fDriveTotalN,
    pGravW,
    pRollW,
    pDragW,
    pAccelW,
    pEngineTotalW,
    pEngineTotalKw: pEngineTotalW / 1000,
    pEngineDoubleSpeedKw: pEngineDoubleW / 1000,
    pDragDoubleSpeedKw: pDragDoubleW / 1000,
    dragSharePct: pEngineTotalW > 1e-6 ? (pDragW / pEngineTotalW) * 100 : 0,
    gravSharePct: pEngineTotalW > 1e-6 ? (pGravW / pEngineTotalW) * 100 : 0,
  };
}

export function evaluatePower35(params: Power35Params): Power35Evaluation {
  const winch = evaluateWinchRace35(params);
  const tractor = evaluateAngledTractor35(params);
  const drive = evaluateCalculusDrive35(params);
  const hill = evaluateHillCruise35(params);

  let keyInsight = '';
  if (params.mode === 'winch_hoist') {
    const sameWork = Math.abs(winch.motorA.workTotalJ - winch.motorB.workTotalJ) < 1;
    keyInsight = sameWork
      ? `Same work W = ${winch.motorA.workTotalJ.toFixed(0)} J for both winches (3.5.A.3), yet Motor B finishes in ${winch.motorB.targetTimeS.toFixed(1)} s vs ${winch.motorA.targetTimeS.toFixed(1)} s → ${winch.powerRatioBOverA.toFixed(2)}× average power.`
      : `P_avg = W / Δt (3.5.A.2–3): Motor A averages ${winch.motorA.pAvgW.toFixed(0)} W while Motor B averages ${winch.motorB.pAvgW.toFixed(0)} W (${winch.powerRatioBOverA.toFixed(2)}× ratio).`;
  } else if (params.mode === 'angled_tractor') {
    if (tractor.regime === 'zero') {
      keyInsight = `At θ = 90° (F ⊥ v), F_∥ = 0 N so instantaneous power P_inst = F v cos 90° = 0 W (3.5.A.5) — zero energy transfers into or out of the rover.`;
    } else if (tractor.regime === 'negative') {
      keyInsight = `At θ = ${tractor.angleDeg.toFixed(0)}° (> 90°), F_∥ = ${tractor.fParallelN.toFixed(1)} N opposes velocity so P_inst = ${tractor.pInstW.toFixed(0)} W extracts energy out of the system (3.5.A.1 & 3.5.A.5).`;
    } else {
      keyInsight = `Only the parallel component F_∥ = F cos(${tractor.angleDeg.toFixed(0)}°) = ${tractor.fParallelN.toFixed(1)} N delivers power: P_inst = F_∥ v = ${tractor.pInstW.toFixed(0)} W (3.5.A.5).`;
    }
  } else if (params.mode === 'calculus_drive') {
    keyInsight =
      params.driveProfile === 'const_force'
        ? `Constant force F = ${drive.forceNowN.toFixed(0)} N yields linear P_inst(t) = dW/dt = (F²/m)t (3.5.A.4): at t = ${drive.timeS.toFixed(1)} s, P_inst = ${drive.pInstNowW.toFixed(0)} W vs interval P_avg = ${drive.pAvgTotalW.toFixed(0)} W.`
        : params.driveProfile === 'const_power'
          ? `Constant power P = ${drive.pInstNowW.toFixed(0)} W keeps W(t) = Pt strictly linear (slope dW/dt = const), so drive force F = P/v drops to ${drive.forceNowN.toFixed(1)} N as speed rises.`
          : `Variable thrust pulse (3.5.A.4): instantaneous power P_inst = dW/dt = F(t)v(t) = ${drive.pInstNowW.toFixed(0)} W equals the tangent slope of W(t) while W = ∫P dt = ${drive.workNowJ.toFixed(0)} J.`;
  } else {
    keyInsight = `Hill climb power budget (3.5.A.1 & 3.5.A.5): P_eng = ${hill.pEngineTotalKw.toFixed(1)} kW (${hill.gravSharePct.toFixed(0)}% climbing U_g, ${hill.dragSharePct.toFixed(0)}% air drag c_d v³). Doubling v scales drag power 8×!`;
  }

  return { winch, tractor, drive, hill, keyInsight };
}

export function buildChartSeries35(
  params: Power35Params,
  metric: Power35ChartMetric,
): ChartSeries35 {
  const pts: ChartPoint35[] = [];
  const N = 44;

  if (params.mode === 'winch_hoist') {
    const evalW = evaluateWinchRace35(params);
    const maxT = Math.max(evalW.maxRaceTimeS, 2);

    if (metric === 'work') {
      let yMax = Math.max(evalW.motorA.workTotalJ, evalW.motorB.workTotalJ, 100);
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * maxT;
        const sA = evaluateSingleWinch(
          'A',
          params.winchMassAKg,
          params.winchHeightM,
          params.winchTimeAS,
          t,
          params.winchKinematics,
        );
        const sB = evaluateSingleWinch(
          'B',
          params.winchMassBKg,
          params.winchHeightM,
          params.winchTimeBS,
          t,
          params.winchKinematics,
        );
        pts.push({ x: t, y1: sA.workCurrentJ, y2: sB.workCurrentJ });
        yMax = Math.max(yMax, sA.workCurrentJ, sB.workCurrentJ);
      }
      return {
        title: 'Cumulative Work W(t) = ΔE vs. Time',
        xLabel: 'Time t (s)',
        yLabel: 'Work W (J)',
        series1Label: 'W_A(t)',
        series2Label: 'W_B(t)',
        points: pts,
        cursorX: clamp35(params.winchElapsedS, 0, maxT),
        cursorY1: evalW.motorA.workCurrentJ,
        yMin: 0,
        yMax: yMax * 1.12,
      };
    }

    if (metric === 'sweep') {
      // P_avg vs Lift Time Δt hyperbola (W / Δt)
      const Wref = evalW.motorA.workTotalJ;
      let yMax = 100;
      for (let i = 0; i <= N; i++) {
        const dt = 1.5 + (i / N) * 12.5;
        const pA = Wref / dt;
        const pB = evalW.motorB.workTotalJ / dt;
        pts.push({ x: dt, y1: pA, y2: pB });
        yMax = Math.max(yMax, pA, pB);
      }
      return {
        title: 'Inverse Law: P_avg = W / Δt vs. Lift Time',
        xLabel: 'Lift Time Δt (s)',
        yLabel: 'Avg Power (W)',
        series1Label: 'P_avg(Δt) [A]',
        series2Label: 'P_avg(Δt) [B]',
        points: pts,
        cursorX: clamp35(params.winchTimeBS, 1.5, 14),
        cursorY1: evalW.motorB.pAvgW,
        yMin: 0,
        yMax: yMax * 1.1,
      };
    }

    // Default: Power vs Time
    let yMax = Math.max(evalW.motorA.pPeakW, evalW.motorB.pPeakW, 50);
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * maxT;
      const sA = evaluateSingleWinch(
        'A',
        params.winchMassAKg,
        params.winchHeightM,
        params.winchTimeAS,
        t,
        params.winchKinematics,
      );
      const sB = evaluateSingleWinch(
        'B',
        params.winchMassBKg,
        params.winchHeightM,
        params.winchTimeBS,
        t,
        params.winchKinematics,
      );
      pts.push({ x: t, y1: sA.pInstW, y2: sB.pInstW, y3: evalW.motorB.pAvgW });
      yMax = Math.max(yMax, sA.pInstW, sB.pInstW);
    }
    return {
      title: 'Instantaneous Power P_A(t) & P_B(t)',
      xLabel: 'Time t (s)',
      yLabel: 'Power (W)',
      series1Label: 'P_A(t)',
      series2Label: 'P_B(t)',
      series3Label: 'P_avg,B',
      points: pts,
      cursorX: clamp35(params.winchElapsedS, 0, maxT),
      cursorY1: evalW.motorA.pInstW,
      yMin: 0,
      yMax: yMax * 1.15,
    };
  }

  if (params.mode === 'angled_tractor') {
    const tr = evaluateAngledTractor35(params);
    if (metric === 'work') {
      const wMax = Math.max(100, Math.abs(tr.pMaxPossibleW * 6));
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * 6;
        pts.push({ x: t, y1: tr.pInstW * t, y2: tr.pMaxPossibleW * t });
      }
      return {
        title: 'Work W(t) = (F v cos θ) · t vs. Time',
        xLabel: 'Time t (s)',
        yLabel: 'Work W (J)',
        series1Label: 'W(t) at θ',
        series2Label: 'W_max (0°)',
        points: pts,
        cursorX: clamp35(params.tractorTimeS, 0, 6),
        cursorY1: tr.pInstW * clamp35(params.tractorTimeS, 0, 6),
        yMin: -wMax * 1.08,
        yMax: wMax * 1.08,
      };
    }

    // Power vs Angle theta (0° to 180°)
    const pMax = Math.max(50, tr.pMaxPossibleW);
    for (let i = 0; i <= N; i++) {
      const deg = (i / N) * 180;
      const rad = (deg * Math.PI) / 180;
      const pVal = tr.forceN * tr.speedMs * Math.cos(rad);
      pts.push({ x: deg, y1: pVal, y2: 0 });
    }
    return {
      title: 'Instantaneous Power P(θ) = F v cos θ',
      xLabel: 'Force-Velocity Angle θ (deg)',
      yLabel: 'Power P (W)',
      series1Label: 'P_inst(θ)',
      series2Label: 'P = 0 line',
      points: pts,
      cursorX: tr.angleDeg,
      cursorY1: tr.pInstW,
      yMin: -pMax * 1.12,
      yMax: pMax * 1.12,
    };
  }

  if (params.mode === 'calculus_drive') {
    const dr = evaluateCalculusDrive35(params);
    const T = dr.totalTimeS;

    if (metric === 'work') {
      let yMax = Math.max(dr.workTotalJ, 20);
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * T;
        const s = calculusDriveStateAtTime35(
          params.driveProfile,
          params.driveMassKg,
          params.driveForceOrPower,
          T,
          t,
        );
        // Tangent line at probe time t_probe: W(t_p) + P_inst(t_p) * (t - t_p)
        const tangent = dr.workNowJ + dr.pInstNowW * (t - dr.timeS);
        pts.push({ x: t, y1: s.workJ, y2: clamp35(tangent, 0, yMax * 1.25) });
        yMax = Math.max(yMax, s.workJ);
      }
      return {
        title: 'Work W(t) & Tangent Slope dW/dt = P_inst',
        xLabel: 'Time t (s)',
        yLabel: 'Work W (J)',
        series1Label: 'W(t) = ΔK',
        series2Label: 'Slope dW/dt',
        points: pts,
        cursorX: dr.timeS,
        cursorY1: dr.workNowJ,
        yMin: 0,
        yMax: yMax * 1.15,
      };
    }

    if (metric === 'sweep') {
      let yMax = 5;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * T;
        const s = calculusDriveStateAtTime35(
          params.driveProfile,
          params.driveMassKg,
          params.driveForceOrPower,
          T,
          t,
        );
        pts.push({ x: t, y1: s.speedMs, y2: s.forceN / 4 });
        yMax = Math.max(yMax, s.speedMs, s.forceN / 4);
      }
      return {
        title: 'Speed v(t) & Scaled Force F(t)/4',
        xLabel: 'Time t (s)',
        yLabel: 'v (m/s) · F/4',
        series1Label: 'v(t) m/s',
        series2Label: 'F(t)/4',
        points: pts,
        cursorX: dr.timeS,
        cursorY1: dr.speedNowMs,
        yMin: 0,
        yMax: yMax * 1.15,
      };
    }

    // Power P_inst(t) vs P_avg
    let yMax = Math.max(dr.pPeakW, 20);
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * T;
      const s = calculusDriveStateAtTime35(
        params.driveProfile,
        params.driveMassKg,
        params.driveForceOrPower,
        T,
        t,
      );
      pts.push({ x: t, y1: s.pInstW, y2: dr.pAvgTotalW });
      yMax = Math.max(yMax, s.pInstW);
    }
    return {
      title: 'P_inst(t) = dW/dt vs. Interval P_avg',
      xLabel: 'Time t (s)',
      yLabel: 'Power (W)',
      series1Label: 'P_inst(t)',
      series2Label: 'P_avg',
      points: pts,
      cursorX: dr.timeS,
      cursorY1: dr.pInstNowW,
      yMin: 0,
      yMax: yMax * 1.15,
    };
  }

  // Mode 4: Hill Cruise — P_total(v), P_grav(v), P_drag(v) in kW vs Speed v
  const hl = evaluateHillCruise35(params);
  let yMax = Math.max(hl.pEngineTotalKw, 10);
  const alpha = (hl.gradeDeg * Math.PI) / 180;
  for (let i = 0; i <= N; i++) {
    const v = 2 + (i / N) * 38;
    const pG = (hl.massKg * G_35 * Math.sin(alpha) * v) / 1000;
    const pR = (params.hillRollMu * hl.massKg * G_35 * Math.cos(alpha) * v) / 1000;
    const pD = (params.hillDragCoeff * v * v * v) / 1000;
    const pA = (hl.massKg * params.hillAccelMs2 * v) / 1000;
    const pTot = pG + pR + pD + pA;
    pts.push({ x: v, y1: pTot, y2: pG, y3: pD });
    yMax = Math.max(yMax, pTot);
  }
  return {
    title: 'Engine Power vs. Speed (Linear U_g + Cubic c_d v³)',
    xLabel: 'Cruising Speed v (m/s)',
    yLabel: 'Power (kW)',
    series1Label: 'P_total',
    series2Label: 'P_grav (∝v)',
    series3Label: 'P_drag (∝v³)',
    points: pts,
    cursorX: hl.speedMs,
    cursorY1: hl.pEngineTotalKw,
    yMin: 0,
    yMax: yMax * 1.08,
  };
}

export function buildCalcSteps35(
  params: Power35Params,
  ev: Power35Evaluation,
): CalcStep35[] {
  if (params.mode === 'winch_hoist') {
    const A = ev.winch.motorA;
    const B = ev.winch.motorB;
    return [
      {
        step: '1. Total Energy Change ΔE = W (3.5.A.3)',
        equation:
          params.winchKinematics === 'constant_speed'
            ? 'W = ΔU_g = m g h'
            : 'W = m(g + a)h = mgh + ½mv_f²',
        substitution: `A: (${A.massKg.toFixed(0)} kg)(9.81 m/s²)(${params.winchHeightM.toFixed(1)} m)`,
        resultWithUnits: `W_A = ${A.workTotalJ.toFixed(0)} J · W_B = ${B.workTotalJ.toFixed(0)} J`,
      },
      {
        step: '2. Average Power P_avg = W / Δt (3.5.A.2)',
        equation: 'P_avg = ΔE / Δt = W / Δt',
        substitution: `B: ${B.workTotalJ.toFixed(0)} J / ${B.targetTimeS.toFixed(1)} s`,
        resultWithUnits: `P_avg,A = ${A.pAvgW.toFixed(1)} W · P_avg,B = ${B.pAvgW.toFixed(1)} W`,
      },
      {
        step: '3. Instantaneous Power P_inst = T·v (3.5.A.5)',
        equation: 'P_inst(t) = T · v(t)',
        substitution: `B now: (${B.tensionN.toFixed(1)} N)(${B.speedMs.toFixed(2)} m/s)`,
        resultWithUnits: `P_inst,B = ${B.pInstW.toFixed(1)} W (Peak ${B.pPeakW.toFixed(1)} W)`,
      },
    ];
  }

  if (params.mode === 'angled_tractor') {
    const T = ev.tractor;
    return [
      {
        step: '1. Parallel Force Component F_∥ (3.5.A.5)',
        equation: 'F_∥ = F cos θ',
        substitution: `(${T.forceN.toFixed(0)} N) cos(${T.angleDeg.toFixed(0)}°)`,
        resultWithUnits: `F_∥ = ${T.fParallelN.toFixed(1)} N (F_⊥ = ${T.fPerpN.toFixed(1)} N → 0 W)`,
      },
      {
        step: '2. Instantaneous Power P_inst (3.5.A.5)',
        equation: 'P_inst = F_∥ v = F v cos θ',
        substitution: `(${T.fParallelN.toFixed(1)} N)(${T.speedMs.toFixed(1)} m/s)`,
        resultWithUnits: `P_inst = ${T.pInstW.toFixed(1)} W (${(T.pInstW / 745.7).toFixed(2)} hp)`,
      },
      {
        step: '3. Energy Transferred in Δt (3.5.A.2–3)',
        equation: 'W = ΔE = P_inst · Δt',
        substitution: `(${T.pInstW.toFixed(1)} W)(${params.tractorTimeS.toFixed(1)} s)`,
        resultWithUnits: `W = ${T.workDoneJ.toFixed(0)} J over d = ${T.displacementM.toFixed(1)} m`,
      },
    ];
  }

  if (params.mode === 'calculus_drive') {
    const D = ev.drive;
    return [
      {
        step: '1. Instantaneous Derivative P_inst = dW/dt (3.5.A.4)',
        equation: 'P_inst(t) = dW/dt = F(t) · v(t)',
        substitution: `t = ${D.timeS.toFixed(1)} s: (${D.forceNowN.toFixed(1)} N)(${D.speedNowMs.toFixed(2)} m/s)`,
        resultWithUnits: `P_inst = ${D.pInstNowW.toFixed(1)} W`,
      },
      {
        step: '2. Cumulative Work Integral W = ∫ P dt (3.5.A.4)',
        equation: 'W(t) = ∫₀ᵗ P_inst(τ) dτ = ΔK',
        substitution: `0 → ${D.timeS.toFixed(1)} s (Total 0 → ${D.totalTimeS.toFixed(1)} s)`,
        resultWithUnits: `W(t) = ${D.workNowJ.toFixed(1)} J · W_tot = ${D.workTotalJ.toFixed(1)} J`,
      },
      {
        step: '3. Interval Average Power P_avg (3.5.A.3)',
        equation: 'P_avg = W_tot / Δt',
        substitution: `${D.workTotalJ.toFixed(1)} J / ${D.totalTimeS.toFixed(1)} s`,
        resultWithUnits: `P_avg = ${D.pAvgTotalW.toFixed(1)} W (P_inst / P_avg = ${D.ratioInstToAvg.toFixed(2)}×)`,
      },
    ];
  }

  const H = ev.hill;
  return [
    {
      step: '1. Climbing Gravity Conversion Power (3.5.A.1)',
      equation: 'P_grav = (m g sin α) · v',
      substitution: `(${H.fGravityN.toFixed(0)} N)(${H.speedMs.toFixed(1)} m/s)`,
      resultWithUnits: `P_grav = ${(H.pGravW / 1000).toFixed(2)} kW (${H.pGravW.toFixed(0)} W)`,
    },
    {
      step: '2. Aerodynamic Drag Dissipation (3.5.A.5)',
      equation: 'P_drag = F_d · v = (c_d v²) v = c_d v³',
      substitution: `(${params.hillDragCoeff.toFixed(2)} kg/m)(${H.speedMs.toFixed(1)} m/s)³`,
      resultWithUnits: `P_drag = ${(H.pDragW / 1000).toFixed(2)} kW`,
    },
    {
      step: '3. Total Engine Power Output (3.5.A.1 & 3.5.A.5)',
      equation: 'P_eng = (F_g∥ + F_roll + F_drag + ma) v',
      substitution: `(${H.fDriveTotalN.toFixed(0)} N)(${H.speedMs.toFixed(1)} m/s)`,
      resultWithUnits: `P_eng = ${H.pEngineTotalKw.toFixed(2)} kW (${(H.pEngineTotalW / 745.7).toFixed(1)} hp)`,
    },
  ];
}

export function buildComparisonRows35(
  params: Power35Params,
  ev: Power35Evaluation,
): ComparisonTable35 {
  if (params.mode === 'winch_hoist') {
    const A = ev.winch.motorA;
    const B = ev.winch.motorB;
    return {
      headerA: `Motor A (${A.targetTimeS.toFixed(1)}s)`,
      headerB: `Motor B (${B.targetTimeS.toFixed(1)}s)`,
      rows: [
        {
          quantity: 'Total Work W',
          stateA: `${A.workTotalJ.toFixed(0)} J`,
          stateB: `${B.workTotalJ.toFixed(0)} J`,
          deltaOrRatio: `B/A = ${ev.winch.workRatioBOverA.toFixed(2)}×`,
        },
        {
          quantity: 'Lift Time Δt',
          stateA: `${A.targetTimeS.toFixed(1)} s`,
          stateB: `${B.targetTimeS.toFixed(1)} s`,
          deltaOrRatio: `Δt = ${(B.targetTimeS - A.targetTimeS).toFixed(1)} s`,
        },
        {
          quantity: 'Avg Power P_avg',
          stateA: `${A.pAvgW.toFixed(0)} W`,
          stateB: `${B.pAvgW.toFixed(0)} W`,
          deltaOrRatio: `B/A = ${ev.winch.powerRatioBOverA.toFixed(2)}×`,
        },
        {
          quantity: 'Peak P_inst',
          stateA: `${A.pPeakW.toFixed(0)} W`,
          stateB: `${B.pPeakW.toFixed(0)} W`,
          deltaOrRatio:
            params.winchKinematics === 'constant_accel' ? 'Peak = 2·P_avg' : 'Peak = P_avg',
        },
      ],
    };
  }

  if (params.mode === 'angled_tractor') {
    const T = ev.tractor;
    return {
      headerA: `At θ = ${T.angleDeg.toFixed(0)}°`,
      headerB: 'Aligned (0°)',
      rows: [
        {
          quantity: 'Parallel F_∥',
          stateA: `${T.fParallelN.toFixed(1)} N`,
          stateB: `${T.forceN.toFixed(1)} N`,
          deltaOrRatio: `cos θ = ${Math.cos(T.angleRad).toFixed(2)}`,
        },
        {
          quantity: 'Perp. F_⊥',
          stateA: `${T.fPerpN.toFixed(1)} N`,
          stateB: '0.0 N',
          deltaOrRatio: 'Power = 0 W',
        },
        {
          quantity: 'Instant. P',
          stateA: `${T.pInstW.toFixed(0)} W`,
          stateB: `${T.pMaxPossibleW.toFixed(0)} W`,
          deltaOrRatio: `ΔP = ${(T.pInstW - T.pMaxPossibleW).toFixed(0)} W`,
        },
        {
          quantity: `Work (${params.tractorTimeS.toFixed(1)}s)`,
          stateA: `${T.workDoneJ.toFixed(0)} J`,
          stateB: `${(T.pMaxPossibleW * params.tractorTimeS).toFixed(0)} J`,
          deltaOrRatio: T.regime === 'negative' ? 'Braking (Out)' : T.regime === 'zero' ? 'Zero Transfer' : 'Driving (In)',
        },
      ],
    };
  }

  if (params.mode === 'calculus_drive') {
    const D = ev.drive;
    return {
      headerA: `At t=${D.timeS.toFixed(1)}s`,
      headerB: `Avg [0,${D.totalTimeS.toFixed(0)}s]`,
      rows: [
        {
          quantity: 'Power P',
          stateA: `${D.pInstNowW.toFixed(0)} W`,
          stateB: `${D.pAvgTotalW.toFixed(0)} W`,
          deltaOrRatio: `Ratio = ${D.ratioInstToAvg.toFixed(2)}×`,
        },
        {
          quantity: 'Work W',
          stateA: `${D.workNowJ.toFixed(0)} J`,
          stateB: `${D.workTotalJ.toFixed(0)} J`,
          deltaOrRatio: `${((D.workNowJ / Math.max(1, D.workTotalJ)) * 100).toFixed(0)}% done`,
        },
        {
          quantity: 'Speed v',
          stateA: `${D.speedNowMs.toFixed(1)} m/s`,
          stateB: `${(D.positionNowM / Math.max(0.05, D.timeS)).toFixed(1)} m/s`,
          deltaOrRatio: `F = ${D.forceNowN.toFixed(1)} N`,
        },
        {
          quantity: 'Peak P_inst',
          stateA: `${D.pPeakW.toFixed(0)} W`,
          stateB: `${D.pAvgTotalW.toFixed(0)} W`,
          deltaOrRatio: `Peak/Avg = ${(D.pPeakW / Math.max(1, D.pAvgTotalW)).toFixed(2)}×`,
        },
      ],
    };
  }

  const H = ev.hill;
  return {
    headerA: `v = ${H.speedMs.toFixed(0)} m/s`,
    headerB: `2v = ${(H.speedMs * 2).toFixed(0)} m/s`,
    rows: [
      {
        quantity: 'Drag Power',
        stateA: `${(H.pDragW / 1000).toFixed(2)} kW`,
        stateB: `${H.pDragDoubleSpeedKw.toFixed(2)} kW`,
        deltaOrRatio: '2³ = 8.0× (∝ v³)',
      },
      {
        quantity: 'Climb Power',
        stateA: `${(H.pGravW / 1000).toFixed(2)} kW`,
        stateB: `${((H.pGravW * 2) / 1000).toFixed(2)} kW`,
        deltaOrRatio: '2.0× (∝ v)',
      },
      {
        quantity: 'Rolling P',
        stateA: `${(H.pRollW / 1000).toFixed(2)} kW`,
        stateB: `${((H.pRollW * 2) / 1000).toFixed(2)} kW`,
        deltaOrRatio: '2.0× (∝ v)',
      },
      {
        quantity: 'Total P_eng',
        stateA: `${H.pEngineTotalKw.toFixed(2)} kW`,
        stateB: `${H.pEngineDoubleSpeedKw.toFixed(2)} kW`,
        deltaOrRatio: `Ratio = ${(H.pEngineDoubleSpeedKw / Math.max(0.01, H.pEngineTotalKw)).toFixed(2)}×`,
      },
    ],
  };
}

export const SKILL_1A_DRILLS_35: Power35Drill[] = [
  {
    id: '1a-winch',
    skill: '1.A',
    mode: 'winch_hoist',
    prompt:
      'On a Work-vs-Time graph W(t) for two winches lifting identical masses at constant speed, how does the faster winch appear?',
    options: [
      'A steeper straight line reaching the same final height W = mgh in less time',
      'A taller line reaching twice the final work value 2mgh',
      'A flatter horizontal line with zero slope',
    ],
    correctIndex: 0,
    explanation:
      'Slope dW/dt equals instantaneous power P. Lifting the same mass to the same height yields the same final W = mgh, so the faster winch has a steeper slope.',
  },
  {
    id: '1a-tractor',
    skill: '1.A',
    mode: 'angled_tractor',
    prompt:
      'On a graph of P_inst vs. angle θ from 0° to 180° for constant F and v, where does the curve cross P = 0?',
    options: [
      'At θ = 90°, transitioning smoothly from positive power to negative power',
      'At θ = 180°, staying positive everywhere in between',
      'At θ = 45° where F_∥ equals F_⊥',
    ],
    correctIndex: 0,
    explanation:
      'Since P_inst = Fv cos θ (3.5.A.5), P crosses zero at θ = 90° (F ⊥ v) and becomes negative for 90° < θ ≤ 180°.',
  },
  {
    id: '1a-drive',
    skill: '1.A',
    mode: 'calculus_drive',
    prompt:
      'What physical quantity is represented by the area under a Power-vs-Time graph P(t) between t = 0 and t = T?',
    options: [
      'Total work done (and net energy transferred ΔE = ∫ P dt)',
      'Instantaneous acceleration of the sled',
      'Maximum force applied during the interval',
    ],
    correctIndex: 0,
    explanation:
      'Because P_inst = dW/dt (3.5.A.4), integrating both sides gives W = ΔE = ∫ P(t) dt, the signed area under P(t).',
  },
  {
    id: '1a-hill',
    skill: '1.A',
    mode: 'hill_cruise',
    prompt:
      'On a chart of required highway power vs. speed v on a flat road with air drag F_d = c_d v², what curve shape dominates at high speed?',
    options: [
      'A steep cubic curve P_drag = c_d v³ rising 8× whenever speed doubles',
      'A straight line proportional to v',
      'A horizontal line independent of speed',
    ],
    correctIndex: 0,
    explanation:
      'Power against drag is P_drag = F_d · v = (c_d v²)v = c_d v³ (3.5.A.5), so high-speed power demand grows cubically.',
  },
];

export const SKILL_2B_DRILLS_35: Power35Drill[] = [
  {
    id: '2b-winch',
    skill: '2.B',
    mode: 'winch_hoist',
    prompt:
      'A crane lifts a 25 kg load vertically by 8.0 m at constant speed in 4.0 s. Using g ≈ 9.81 m/s², what average power does it deliver?',
    options: ['490.5 W (J/s)', '1962 W', '245.3 W'],
    correctIndex: 0,
    explanation:
      'W = mgh = (25 kg)(9.81 m/s²)(8.0 m) = 1962 J. Dividing by Δt = 4.0 s gives P_avg = 1962 / 4.0 = 490.5 W.',
  },
  {
    id: '2b-tractor',
    skill: '2.B',
    mode: 'angled_tractor',
    prompt:
      'A 100 N cable pulls a rover at 60° above the horizontal while it moves at 4.0 m/s horizontally. Calculate P_inst.',
    options: ['200 W', '400 W', '346 W'],
    correctIndex: 0,
    explanation:
      'P_inst = F v cos θ = (100 N)(4.0 m/s)(cos 60°) = 400 × 0.5 = 200 W.',
  },
  {
    id: '2b-drive',
    skill: '2.B',
    mode: 'calculus_drive',
    prompt:
      'A net work function obeys W(t) = 12t² + 5t (in joules, t in seconds). What is the instantaneous power at t = 3.0 s?',
    options: ['77 W', '123 W', '41 W'],
    correctIndex: 0,
    explanation:
      'By 3.5.A.4, P_inst(t) = dW/dt = 24t + 5. Evaluating at t = 3.0 s yields 24(3.0) + 5 = 77 W.',
  },
  {
    id: '2b-hill',
    skill: '2.B',
    mode: 'hill_cruise',
    prompt:
      'An EV experiences a total opposing force of 1500 N while cruising at a steady 20 m/s. What power must the drive wheels deliver?',
    options: ['30.0 kW (30,000 W)', '75 W', '60.0 kW'],
    correctIndex: 0,
    explanation:
      'At constant velocity F_drive = F_oppose = 1500 N, so P = F_drive · v = (1500 N)(20 m/s) = 30,000 W = 30.0 kW.',
  },
];

export const SKILL_2C_DRILLS_35: Power35Drill[] = [
  {
    id: '2c-winch',
    skill: '2.C',
    mode: 'winch_hoist',
    prompt:
      'Winch B lifts the exact same mass to the exact same height as Winch A, but in half the time. Compare W_B to W_A and P_avg,B to P_avg,A.',
    options: [
      'W_B = W_A, and P_avg,B = 2 P_avg,A',
      'W_B = 2 W_A, and P_avg,B = 2 P_avg,A',
      'W_B = ½ W_A, and P_avg,B = P_avg,A',
    ],
    correctIndex: 0,
    explanation:
      'Work depends on mgh (same for both), while P_avg = W / Δt doubles when Δt is cut in half.',
  },
  {
    id: '2c-tractor',
    skill: '2.C',
    mode: 'angled_tractor',
    prompt:
      'Compare instantaneous power at θ = 60° versus θ = 120° for the same force magnitude F and speed v.',
    options: [
      'Equal magnitudes, opposite signs: P(120°) = −P(60°)',
      'Both are positive and equal because sin 60° = sin 120°',
      'P(120°) is zero because the force tilts backward',
    ],
    correctIndex: 0,
    explanation:
      'cos 60° = +0.5 transfers energy into the rover (+0.5 Fv), while cos 120° = −0.5 extracts energy at the exact same rate (−0.5 Fv).',
  },
  {
    id: '2c-drive',
    skill: '2.C',
    mode: 'calculus_drive',
    prompt:
      'A block starts from rest under a constant net force F_0 for time T. Compare its final instantaneous power P_inst(T) to its average power P_avg over [0, T].',
    options: [
      'P_inst(T) = 2 P_avg because P(t) grows linearly from 0 to P_max',
      'P_inst(T) = P_avg because the force is constant',
      'P_inst(T) = 4 P_avg because kinetic energy scales with t²',
    ],
    correctIndex: 0,
    explanation:
      'Since v(t) = at grows linearly from 0, P(t) = F_0 a t is a triangle whose average height P_avg is exactly half its final height P_inst(T).',
  },
  {
    id: '2c-hill',
    skill: '2.C',
    mode: 'hill_cruise',
    prompt:
      'On a level highway where aerodynamic drag (F_d = c_d v²) dominates, compare the power needed at 2v versus v.',
    options: [
      '8× greater power (2³) because force quadruples and speed doubles',
      '4× greater power because drag force scales with v²',
      '2× greater power because P = Fv is linear in v',
    ],
    correctIndex: 0,
    explanation:
      'P_drag = F_d · v = (c_d v²) · v = c_d v³. Replacing v with 2v multiplies power by 2³ = 8.',
  },
];

export const SKILL_3B_CLAIMS_35: Power35ClaimCard[] = [
  {
    id: 'claim-winch-work',
    ekRef: 'EK 3.5.A.2–3',
    claim:
      '"Lifting a 25 kg load to 8 m in half the time requires twice as much total work as lifting it slowly."',
    verdict: 'Refuted',
    reasoning:
      'At constant speed, total work equals ΔU_g = mgh regardless of lift time. Halving Δt doubles the average POWER P_avg = W / Δt, not the total work W.',
    presetParams: {
      mode: 'winch_hoist',
      winchKinematics: 'constant_speed',
      winchMassAKg: 25,
      winchMassBKg: 25,
      winchHeightM: 8,
      winchTimeAS: 8,
      winchTimeBS: 4,
      winchElapsedS: 3.2,
    },
  },
  {
    id: 'claim-perp-power',
    ekRef: 'EK 3.5.A.5',
    claim:
      '"A strong 200 N force pulling perpendicular (θ = 90°) to a rover moving at 6 m/s still delivers positive instantaneous power."',
    verdict: 'Refuted',
    reasoning:
      'By 3.5.A.5, P_inst = F_∥ v = F v cos θ. At θ = 90°, F_∥ = 0 and cos 90° = 0, so instantaneous power is strictly 0 W regardless of how large F or v is.',
    presetParams: {
      mode: 'angled_tractor',
      tractorForceN: 200,
      tractorSpeedMs: 6.0,
      tractorAngleDeg: 90,
      tractorTimeS: 3.0,
    },
  },
  {
    id: 'claim-const-force-power',
    ekRef: 'EK 3.5.A.4',
    claim:
      '"Applying a constant net force to a sled starting from rest delivers constant instantaneous power throughout the push."',
    verdict: 'Refuted',
    reasoning:
      'Because the sled accelerates (v = (F/m)t), P_inst = dW/dt = Fv = (F²/m)t increases linearly with time — reaching 2× the interval average power at the end.',
    presetParams: {
      mode: 'calculus_drive',
      driveProfile: 'const_force',
      driveMassKg: 4,
      driveForceOrPower: 32,
      driveTotalTimeS: 6,
      driveTimeProbeS: 6,
    },
  },
  {
    id: 'claim-negative-power',
    ekRef: 'EK 3.5.A.1 & 3.5.A.5',
    claim:
      '"When a braking cable pulls at θ = 140° against a moving rover, its instantaneous power is negative because energy is being transferred OUT of the rover."',
    verdict: 'Supported',
    reasoning:
      'Since cos 140° ≈ −0.766 < 0, F_∥ opposes velocity and P_inst = Fv cos θ < 0. Negative power directly indicates the rate of energy removal from the system (3.5.A.1).',
    presetParams: {
      mode: 'angled_tractor',
      tractorForceN: 140,
      tractorSpeedMs: 5.0,
      tractorAngleDeg: 140,
      tractorTimeS: 2.5,
    },
  },
  {
    id: 'claim-cubic-drag',
    ekRef: 'EK 3.5.A.1 & 3.5.A.5',
    claim:
      '"On a level highway dominated by quadratic air drag F_d = c_d v², doubling cruising speed requires 8 times as much aerodynamic power."',
    verdict: 'Supported',
    reasoning:
      'Aerodynamic power is P_drag = F_d · v = (c_d v²)v = c_d v³. Doubling v multiplies drag power by 2³ = 8, explaining why high-speed EV range drops steeply.',
    presetParams: {
      mode: 'hill_cruise',
      hillGradeDeg: 0,
      hillRollMu: 0,
      hillAccelMs2: 0,
      hillSpeedMs: 25,
      hillDragCoeff: 0.45,
    },
  },
];
