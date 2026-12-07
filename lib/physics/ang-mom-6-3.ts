// Pure physics & AP Physics C: Mechanics CED Topic 6.3 calculations
// Topic 6.3: Angular Momentum and Angular Impulse (Unit 6, CED pp. 113-114)
// LO 6.3.A: Describe the angular momentum of an object or rigid system.
//   EK 6.3.A.1: L = I ω (rigid system about a specific axis)
//   EK 6.3.A.2: L_vec = r_vec × p_vec (object about a given point)
//   EK 6.3.A.2.i: Selection of axis influences determination of angular momentum
//   EK 6.3.A.2.ii: Straight-line particle L depends on r, m, v, and angle φ (L = r m v sin φ = r_perp m v)
// LO 6.3.B: Describe the angular impulse delivered to an object or rigid system by a torque.
//   EK 6.3.B.1: angular impulse = ∫ τ dt
//   EK 6.3.B.2: Angular impulse has the same direction as the torque imparting it
//   EK 6.3.B.3: Angular impulse equals the area under the τ(t) vs. t graph
// LO 6.3.C: Relate the change in angular momentum to the angular impulse given to an object or rigid system.
//   EK 6.3.C.1: ΔL = L - L₀
//   EK 6.3.C.2.i: ΔL = ∫_{t₁}^{t₂} τ dt
//   EK 6.3.C.2.ii: τ_net = dL/dt = I dω/dt = I α (for constant I)
//   EK 6.3.C.3: Net torque equals the slope of the L(t) vs. t graph
//   EK 6.3.C.4: Angular impulse equals the area under the τ_net(t) vs. t graph
// Suggested Skills: 1.C, 2.A, 2.C, 3.C

export type AngMom63Mode =
  | 'rigid_body'
  | 'point_particle'
  | 'impulse_theorem'
  | 'graph_slope_area';

export type AngMom63SkillTab = '1C' | '2A' | '2C' | '3C';

export type RigidShapeId =
  | 'solid_disk'
  | 'thin_hoop'
  | 'solid_sphere'
  | 'thin_rod';

export type ImpulseProfileId =
  | 'constant'
  | 'linear_ramp'
  | 'triangular_pulse'
  | 'biphasic_torque';

export type ComparisonScheduleId =
  | 'rect_full'
  | 'tri_pulse'
  | 'double_short'
  | 'biphasic_zero'
  | 'ramp_down'
  | 'reverse_brake';

export interface AngMom63Params {
  mode: AngMom63Mode;
  isPlaying: boolean;

  // Mode 1: Rigid System L = Iω & Axis Selection (EK 6.3.A.1 & 6.3.A.2.i)
  rigidShape: RigidShapeId;
  rigidMassKg: number; // 1.0 to 10.0 kg
  rigidRadiusM: number; // 0.4 to 1.6 m (half-length for rod)
  rigidOmegaRadS: number; // -10 to +10 rad/s
  rigidAxisOffsetM: number; // 0 to 1.2 m (parallel-axis distance d)

  // Mode 2: Straight-Line Particle L = r × p (EK 6.3.A.2, 6.3.A.2.i, 6.3.A.2.ii)
  particleMassKg: number; // 0.5 to 6.0 kg
  particleSpeedMS: number; // 1.0 to 10.0 m/s
  particleImpactParamM: number; // -2.5 to +2.5 m (signed r_perp; 0 = through pivot!)
  particlePosXM: number; // -3.5 to +3.5 m (instantaneous x along straight line)
  particleRefXM: number; // -2.0 to +2.0 m (horizontal reference pivot position)

  // Mode 3: Angular Impulse & Impulse-Momentum Theorem (LO 6.3.B & 6.3.C)
  impProfile: ImpulseProfileId;
  impInertiaKgM2: number; // 1.0 to 8.0 kg·m²
  impOmegaInitRadS: number; // -8 to +8 rad/s
  impT1S: number; // 0 to 2 s
  impT2S: number; // 1 to 6 s
  impTau0Nm: number; // -16 to +16 N·m (constant / peak / base)
  impSlopeNmS: number; // -5 to +5 N·m/s (for linear ramp)
  impRiemannN: number; // 6 to 36 bars
  showRiemannBars: boolean;

  // Mode 4: Dual-Trial Area & Slope Comparison Lab (EK 6.3.B.3, 6.3.C.3, 6.3.C.4 & Skill 2.C)
  compScheduleA: ComparisonScheduleId;
  compScheduleB: ComparisonScheduleId;
  compPeakTauNm: number; // 2 to 16 N·m
  compDurationS: number; // 2 to 8 s
  compInertiaKgM2: number; // 1 to 8 kg·m²
  compOmegaInitRadS: number; // -6 to +6 rad/s

  // Visual overlays
  showVectors: boolean;
  showLeverArm: boolean;
  showColumns: boolean;
}

export const DEFAULT_ANGMOM63_PARAMS: AngMom63Params = {
  mode: 'rigid_body',
  isPlaying: true,

  // Mode 1 default: Solid disk with non-zero axis shift ready to inspect
  rigidShape: 'solid_disk',
  rigidMassKg: 4.0,
  rigidRadiusM: 1.0,
  rigidOmegaRadS: 5.0,
  rigidAxisOffsetM: 0.0,

  // Mode 2 default: Straight-line glider passing offset pivot (+L along +z)
  particleMassKg: 2.0,
  particleSpeedMS: 4.0,
  particleImpactParamM: 1.5,
  particlePosXM: -1.5,
  particleRefXM: 0.0,

  // Mode 3 default: Triangular torque pulse delivering clear impulse & S-curve L(t)
  impProfile: 'triangular_pulse',
  impInertiaKgM2: 3.0,
  impOmegaInitRadS: 2.0,
  impT1S: 0.0,
  impT2S: 4.0,
  impTau0Nm: 12.0,
  impSlopeNmS: 2.0,
  impRiemannN: 12,
  showRiemannBars: true,

  // Mode 4 default: Constant Rect vs Triangular Pulse (2× angular impulse)
  compScheduleA: 'rect_full',
  compScheduleB: 'tri_pulse',
  compPeakTauNm: 10.0,
  compDurationS: 4.0,
  compInertiaKgM2: 4.0,
  compOmegaInitRadS: 1.0,

  showVectors: true,
  showLeverArm: true,
  showColumns: true,
};

export interface TimeTorquePoint {
  t: number;
  tau: number;
  L: number;
}

export interface TimeRiemannBar {
  tLeft: number;
  tRight: number;
  tMid: number;
  tauMid: number;
  dt: number;
  barImpulseNms: number;
}

export interface RigidBodyResult {
  shape: RigidShapeId;
  shapeLabel: string;
  shapeFactorLabel: string;
  massKg: number;
  radiusM: number;
  axisOffsetM: number;
  omegaRadS: number;
  inertiaCmKgM2: number;
  parallelShiftKgM2: number;
  inertiaAxisKgM2: number;
  angularMomentumCmKgM2S: number;
  angularMomentumAxisKgM2S: number;
  axisRatio: number;
  directionLabel: string;
  curveLvsOmega: Array<{ x: number; y: number }>;
  curveLvsOffset: Array<{ x: number; y: number }>;
}

export interface PointParticleResult {
  massKg: number;
  speedMS: number;
  linearMomentumKgMS: number;
  impactParamM: number; // signed perpendicular distance r_perp (y_track - y_ref)
  posXM: number;
  refXM: number;
  dxM: number;
  radialDistM: number; // r = sqrt(dx^2 + r_perp^2)
  angleRad: number; // φ between r_vec and p_vec in [0, π]
  angleDeg: number;
  sinPhi: number;
  angularMomentumZKgM2S: number; // L_z = (r × p)_z = -r_perp * m * v? We define CCW (+) when passing below/right: let track at y = +r_perp moving +x => r = (dx, r_perp), p = (mv, 0) => (r × p)_z = dx*0 - r_perp*mv. To make +r_perp produce intuitive +L_z (CCW around pivot below track), we orient glider velocity along -x OR put pivot at y = -r_perp while puck moves +x and define L_z = +r_perp * m * v (puck passes below pivot moving +x => r = (dx, -r_perp), p = (+mv, 0) => (r × p)_z = +r_perp * mv!).
  isCollinearZero: boolean;
  directionLabel: string;
  constancySamples: Array<{
    x: number;
    r: number;
    phiDeg: number;
    rSinPhi: number;
    L: number;
  }>;
}

export interface ImpulseTheoremResult {
  profile: ImpulseProfileId;
  profileLabel: string;
  formulaText: string;
  inertiaKgM2: number;
  omegaInitRadS: number;
  omegaFinalRadS: number;
  t1S: number;
  t2S: number;
  deltaTS: number;
  lInitKgM2S: number;
  lFinalKgM2S: number;
  deltaLKgM2S: number;
  exactImpulseNms: number;
  positiveAreaNms: number;
  negativeAreaNms: number;
  riemannMidImpulseNms: number;
  riemannErrorPct: number;
  tauAvgNm: number;
  alphaAvgRadS2: number;
  tauPeakAbsNm: number;
  directionLabel: string;
  curve: TimeTorquePoint[];
  riemannBars: TimeRiemannBar[];
}

export interface ComparisonTrialMetrics {
  scheduleId: ComparisonScheduleId;
  scheduleLabel: string;
  geometryNote: string;
  exactImpulseNms: number;
  positiveAreaNms: number;
  negativeAreaNms: number;
  lInitKgM2S: number;
  lFinalKgM2S: number;
  deltaLKgM2S: number;
  omegaFinalRadS: number;
  peakSlopeNm: number;
  curve: TimeTorquePoint[];
}

export interface GraphSlopeAreaResult {
  trialA: ComparisonTrialMetrics;
  trialB: ComparisonTrialMetrics;
  durationS: number;
  ratioAtoB: number | null;
  diffAminusBNms: number;
  comparisonVerdict: string;
}

export interface AngMom63Result {
  rigidBody: RigidBodyResult;
  pointParticle: PointParticleResult;
  impulseTheorem: ImpulseTheoremResult;
  graphSlopeArea: GraphSlopeAreaResult;
  activeLPrimary: number;
  activeImpulseOrShift: number;
  activeTorqueOrRate: number;
  activeFinalL: number;
  activeStatusLabel: string;
}

export function cleanZero(v: number, eps = 0.005): number {
  return Math.abs(v) < eps ? 0 : v;
}

export function getShapeCmFactor(shape: RigidShapeId): {
  factor: number;
  label: string;
  formula: string;
} {
  switch (shape) {
    case 'solid_disk':
      return { factor: 0.5, label: 'Solid Disk / Cylinder', formula: '½MR²' };
    case 'thin_hoop':
      return { factor: 1.0, label: 'Thin Cylindrical Hoop', formula: 'MR²' };
    case 'solid_sphere':
      return { factor: 0.4, label: 'Solid Uniform Sphere', formula: '⅖MR²' };
    case 'thin_rod':
      return { factor: 1 / 3, label: 'Uniform Rod (Length 2R)', formula: '⅓MR² (¹⁄₁₂ML²)' };
  }
}

export function evaluateRigidBody(p: AngMom63Params): RigidBodyResult {
  const { factor, label, formula } = getShapeCmFactor(p.rigidShape);
  const M = Math.max(0.5, p.rigidMassKg);
  const R = Math.max(0.2, p.rigidRadiusM);
  const d = Math.max(0, p.rigidAxisOffsetM);
  const omega = cleanZero(p.rigidOmegaRadS, 0.01);

  const inertiaCmKgM2 = factor * M * R * R;
  const parallelShiftKgM2 = M * d * d;
  const inertiaAxisKgM2 = inertiaCmKgM2 + parallelShiftKgM2;

  const angularMomentumCmKgM2S = cleanZero(inertiaCmKgM2 * omega, 0.005);
  const angularMomentumAxisKgM2S = cleanZero(inertiaAxisKgM2 * omega, 0.005);
  const axisRatio = inertiaCmKgM2 > 1e-6 ? inertiaAxisKgM2 / inertiaCmKgM2 : 1;

  const directionLabel =
    angularMomentumAxisKgM2S > 0.01
      ? '+z (Out of Page · CCW)'
      : angularMomentumAxisKgM2S < -0.01
        ? '−z (Into Page · CW)'
        : 'Zero Angular Momentum (ω = 0)';

  const curveLvsOmega: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= 24; i++) {
    const w = -10 + (i / 24) * 20;
    curveLvsOmega.push({ x: w, y: inertiaAxisKgM2 * w });
  }

  const curveLvsOffset: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= 24; i++) {
    const dSample = (i / 24) * 1.4;
    const iSample = inertiaCmKgM2 + M * dSample * dSample;
    curveLvsOffset.push({ x: dSample, y: iSample * omega });
  }

  return {
    shape: p.rigidShape,
    shapeLabel: label,
    shapeFactorLabel: formula,
    massKg: M,
    radiusM: R,
    axisOffsetM: d,
    omegaRadS: omega,
    inertiaCmKgM2,
    parallelShiftKgM2,
    inertiaAxisKgM2,
    angularMomentumCmKgM2S,
    angularMomentumAxisKgM2S,
    axisRatio,
    directionLabel,
    curveLvsOmega,
    curveLvsOffset,
  };
}

/**
 * Straight-line particle kinematics about Reference Point P = (refX, r_perp):
 * Particle travels along y = 0 in the +x direction with p = (+m*v, 0, 0).
 * Pivot sits at (refX, +r_perp) so vector r = r_particle - r_pivot = (x - refX, -r_perp, 0).
 * Then L = r × p = (0, 0, (x - refX)*0 - (-r_perp)*(m*v)) = (0, 0, +r_perp * m * v)!
 * Thus positive r_perp places pivot ABOVE the track and produces +z (CCW) angular momentum,
 * zero r_perp places pivot ON the track (L = 0), and negative r_perp places pivot BELOW the track (−z CW).
 */
export function evaluatePointParticle(p: AngMom63Params): PointParticleResult {
  const m = Math.max(0.2, p.particleMassKg);
  const v = Math.max(0.1, p.particleSpeedMS);
  const rPerp = cleanZero(p.particleImpactParamM, 0.01);
  const x = p.particlePosXM;
  const refX = p.particleRefXM;
  const dx = x - refX;
  const ry = -rPerp;

  const pMag = m * v;
  const rMag = Math.hypot(dx, ry);
  const Lz = cleanZero(rPerp * pMag, 0.005);

  // Angle φ between r = (dx, -rPerp) and p = (+pMag, 0) in [0, π]
  let angleRad = 0;
  let sinPhi = 0;
  if (rMag > 1e-6) {
    const cosPhi = Math.max(-1, Math.min(1, dx / rMag));
    angleRad = Math.acos(cosPhi);
    sinPhi = Math.abs(ry) / rMag;
  }
  const angleDeg = (angleRad * 180) / Math.PI;
  const isCollinearZero = Math.abs(rPerp) < 0.02;

  const directionLabel = isCollinearZero
    ? 'L = 0 (Reference Point on Line of Motion)'
    : Lz > 0
      ? '+z (CCW · Out of Page)'
      : '−z (CW · Into Page)';

  const sampleXs = [-3.0, -1.5, 0.0, 1.5, 3.0];
  const constancySamples = sampleXs.map((sx) => {
    const sdx = sx - refX;
    const sr = Math.hypot(sdx, ry);
    const sSin = sr > 1e-6 ? Math.abs(ry) / sr : 0;
    const sPhi = sr > 1e-6 ? (Math.acos(Math.max(-1, Math.min(1, sdx / sr))) * 180) / Math.PI : 0;
    return {
      x: sx,
      r: sr,
      phiDeg: sPhi,
      rSinPhi: sr * sSin,
      L: Lz,
    };
  });

  return {
    massKg: m,
    speedMS: v,
    linearMomentumKgMS: pMag,
    impactParamM: rPerp,
    posXM: x,
    refXM: refX,
    dxM: dx,
    radialDistM: rMag,
    angleRad,
    angleDeg,
    sinPhi,
    angularMomentumZKgM2S: Lz,
    isCollinearZero,
    directionLabel,
    constancySamples,
  };
}

export function evaluateImpulseTorqueAt(
  profile: ImpulseProfileId,
  t: number,
  t1: number,
  t2: number,
  tau0: number,
  slopeK: number,
): number {
  const dt = t2 - t1;
  if (Math.abs(dt) < 1e-6) return 0;
  const u = (t - t1) / dt;
  if (u < -1e-6 || u > 1 + 1e-6) return 0;
  const uc = Math.max(0, Math.min(1, u));

  switch (profile) {
    case 'constant':
      return tau0;
    case 'linear_ramp':
      return tau0 + slopeK * (t - t1);
    case 'triangular_pulse':
      return uc <= 0.5 ? tau0 * (2 * uc) : tau0 * (2 * (1 - uc));
    case 'biphasic_torque':
      return uc < 0.5 ? tau0 : -tau0;
  }
}

export function evaluateImpulseAntiderivative(
  profile: ImpulseProfileId,
  t: number,
  t1: number,
  t2: number,
  tau0: number,
  slopeK: number,
): number {
  const dt = t2 - t1;
  if (dt <= 1e-6) return 0;
  const s = Math.max(0, Math.min(dt, t - t1));
  const u = s / dt;

  switch (profile) {
    case 'constant':
      return tau0 * s;
    case 'linear_ramp':
      return tau0 * s + 0.5 * slopeK * s * s;
    case 'triangular_pulse': {
      if (u <= 0.5) {
        // ∫_0^s (2 * tau0 / dt) * x dx = (tau0 / dt) * s^2
        return (tau0 / dt) * s * s;
      }
      const halfArea = 0.25 * tau0 * dt;
      const rem = dt - s;
      const tailArea = (tau0 / dt) * rem * rem;
      return 0.5 * tau0 * dt - tailArea + (halfArea - halfArea);
    }
    case 'biphasic_torque': {
      const half = 0.5 * dt;
      if (s <= half) return tau0 * s;
      return tau0 * half - tau0 * (s - half);
    }
  }
}

export function evaluateImpulseTheorem(p: AngMom63Params): ImpulseTheoremResult {
  const I = Math.max(0.5, p.impInertiaKgM2);
  const w0 = cleanZero(p.impOmegaInitRadS, 0.01);
  const t1 = Math.min(p.impT1S, p.impT2S - 0.5);
  const t2 = Math.max(t1 + 0.5, p.impT2S);
  const deltaT = t2 - t1;
  const tau0 = cleanZero(p.impTau0Nm, 0.01);
  const slopeK = cleanZero(p.impSlopeNmS, 0.01);
  const N = Math.max(4, Math.min(40, Math.round(p.impRiemannN)));

  const lInit = cleanZero(I * w0, 0.005);
  const exactImpulse = cleanZero(
    evaluateImpulseAntiderivative(p.impProfile, t2, t1, t2, tau0, slopeK),
    0.0005,
  );
  const lFinal = cleanZero(lInit + exactImpulse, 0.005);
  const deltaL = cleanZero(lFinal - lInit, 0.0005);
  const wFinal = cleanZero(lFinal / I, 0.005);

  // Fine pass for positive & negative signed areas
  const fineSteps = 240;
  const fineDt = deltaT / fineSteps;
  let posArea = 0;
  let negArea = 0;
  let peakAbs = 0;
  for (let i = 0; i < fineSteps; i++) {
    const tm = t1 + (i + 0.5) * fineDt;
    const tau = evaluateImpulseTorqueAt(p.impProfile, tm, t1, t2, tau0, slopeK);
    peakAbs = Math.max(peakAbs, Math.abs(tau));
    const dJ = tau * fineDt;
    if (dJ >= 0) posArea += dJ;
    else negArea += dJ;
  }
  posArea = cleanZero(posArea, 0.001);
  negArea = cleanZero(negArea, 0.001);

  // Midpoint Riemann bars
  const h = deltaT / N;
  const riemannBars: TimeRiemannBar[] = [];
  let riemannMid = 0;
  for (let i = 0; i < N; i++) {
    const tl = t1 + i * h;
    const tr = tl + h;
    const tm = 0.5 * (tl + tr);
    const tauM = evaluateImpulseTorqueAt(p.impProfile, tm, t1, t2, tau0, slopeK);
    const barJ = tauM * h;
    riemannMid += barJ;
    riemannBars.push({
      tLeft: tl,
      tRight: tr,
      tMid: tm,
      tauMid: tauM,
      dt: h,
      barImpulseNms: barJ,
    });
  }
  riemannMid = cleanZero(riemannMid, 0.0005);
  const riemannErr = Math.abs(riemannMid - exactImpulse);
  const riemannErrPct =
    Math.abs(exactImpulse) > 0.05 ? (riemannErr / Math.abs(exactImpulse)) * 100 : 0;

  // High-res coupled τ(t) and L(t) curve
  const curve: TimeTorquePoint[] = [];
  const curveSteps = 72;
  for (let i = 0; i <= curveSteps; i++) {
    const t = t1 + (i / curveSteps) * deltaT;
    const sampleT =
      p.impProfile === 'biphasic_torque' && i === curveSteps / 2 ? t - 0.0001 : t;
    const tau = evaluateImpulseTorqueAt(p.impProfile, sampleT, t1, t2, tau0, slopeK);
    const L = lInit + evaluateImpulseAntiderivative(p.impProfile, t, t1, t2, tau0, slopeK);
    curve.push({ t, tau, L });
    if (p.impProfile === 'biphasic_torque' && i === curveSteps / 2) {
      const tauAfter = evaluateImpulseTorqueAt(p.impProfile, t + 0.0001, t1, t2, tau0, slopeK);
      curve.push({ t, tau: tauAfter, L });
    }
  }

  let profileLabel = 'Constant Torque Pulse';
  let formulaText = `τ(t) = ${tau0.toFixed(1)} N·m`;
  if (p.impProfile === 'linear_ramp') {
    profileLabel = 'Linear Torque Ramp';
    const signStr = slopeK >= 0 ? '+' : '−';
    formulaText = `τ(t) = ${tau0.toFixed(1)} ${signStr} ${Math.abs(slopeK).toFixed(1)}(t − t₁)`;
  } else if (p.impProfile === 'triangular_pulse') {
    profileLabel = 'Triangular Impact Pulse';
    formulaText = `Triangular pulse, τ_peak = ${tau0.toFixed(1)} N·m`;
  } else if (p.impProfile === 'biphasic_torque') {
    profileLabel = 'Biphasic (+τ then −τ)';
    formulaText = `+${tau0.toFixed(1)} N·m (1st half), −${tau0.toFixed(1)} N·m (2nd half)`;
  }

  const tauAvg = deltaT > 1e-6 ? exactImpulse / deltaT : 0;
  const alphaAvg = tauAvg / I;
  const directionLabel =
    exactImpulse > 0.02
      ? '+z Impulse (Same Dir. as +τ · L ↑)'
      : exactImpulse < -0.02
        ? '−z Impulse (Same Dir. as −τ · L ↓)'
        : 'Net Impulse = 0 (ΔL = 0, L_f = L₀)';

  return {
    profile: p.impProfile,
    profileLabel,
    formulaText,
    inertiaKgM2: I,
    omegaInitRadS: w0,
    omegaFinalRadS: wFinal,
    t1S: t1,
    t2S: t2,
    deltaTS: deltaT,
    lInitKgM2S: lInit,
    lFinalKgM2S: lFinal,
    deltaLKgM2S: deltaL,
    exactImpulseNms: exactImpulse,
    positiveAreaNms: posArea,
    negativeAreaNms: negArea,
    riemannMidImpulseNms: riemannMid,
    riemannErrorPct: riemannErrPct,
    tauAvgNm: cleanZero(tauAvg, 0.005),
    alphaAvgRadS2: cleanZero(alphaAvg, 0.005),
    tauPeakAbsNm: peakAbs,
    directionLabel,
    curve,
    riemannBars,
  };
}

export function evaluateComparisonScheduleTorque(
  schedule: ComparisonScheduleId,
  t: number,
  duration: number,
  peakTau: number,
): number {
  const T = Math.max(0.5, duration);
  const u = Math.max(0, Math.min(1, t / T));
  switch (schedule) {
    case 'rect_full':
      return peakTau;
    case 'tri_pulse':
      return u <= 0.5 ? peakTau * (2 * u) : peakTau * (2 * (1 - u));
    case 'double_short':
      return u < 0.5 ? 2 * peakTau : 0;
    case 'biphasic_zero':
      return u < 0.5 ? peakTau : -peakTau;
    case 'ramp_down':
      return peakTau * (1 - u);
    case 'reverse_brake':
      return -peakTau;
  }
}

export function evaluateComparisonScheduleImpulseAt(
  schedule: ComparisonScheduleId,
  t: number,
  duration: number,
  peakTau: number,
): number {
  const T = Math.max(0.5, duration);
  const s = Math.max(0, Math.min(T, t));
  const u = s / T;
  switch (schedule) {
    case 'rect_full':
      return peakTau * s;
    case 'tri_pulse':
      if (u <= 0.5) return (peakTau / T) * s * s;
      return 0.5 * peakTau * T - (peakTau / T) * (T - s) * (T - s);
    case 'double_short':
      return u <= 0.5 ? 2 * peakTau * s : peakTau * T;
    case 'biphasic_zero':
      return u <= 0.5 ? peakTau * s : peakTau * (T - s);
    case 'ramp_down':
      return peakTau * (s - (s * s) / (2 * T));
    case 'reverse_brake':
      return -peakTau * s;
  }
}

function buildComparisonTrial(
  schedule: ComparisonScheduleId,
  peakTau: number,
  duration: number,
  inertia: number,
  omegaInit: number,
): ComparisonTrialMetrics {
  const T = Math.max(0.5, duration);
  const I = Math.max(0.5, inertia);
  const lInit = cleanZero(I * omegaInit, 0.005);

  let scheduleLabel = 'Constant Rectangle';
  let geometryNote = 'J = τ_max · T (Constant slope dL/dt = τ_max)';
  let exactImpulse = peakTau * T;
  let posA = Math.max(0, exactImpulse);
  let negA = Math.min(0, exactImpulse);
  let peakSlope = Math.abs(peakTau);

  if (schedule === 'tri_pulse') {
    scheduleLabel = 'Triangular Pulse';
    geometryNote = 'J = ½ · τ_max · T (Peak slope at t = ½T)';
    exactImpulse = 0.5 * peakTau * T;
    posA = Math.max(0, exactImpulse);
    negA = Math.min(0, exactImpulse);
  } else if (schedule === 'double_short') {
    scheduleLabel = '2× Torque, ½ Time';
    geometryNote = 'J = (2τ_max)(½T) = τ_max · T (2× steeper initial slope)';
    exactImpulse = peakTau * T;
    posA = Math.max(0, exactImpulse);
    negA = Math.min(0, exactImpulse);
    peakSlope = Math.abs(2 * peakTau);
  } else if (schedule === 'biphasic_zero') {
    scheduleLabel = 'Biphasic (+τ then −τ)';
    geometryNote = 'J = +½τ_maxT − ½τ_maxT = 0 (Slope flips sign)';
    exactImpulse = 0;
    posA = 0.5 * Math.abs(peakTau) * T;
    negA = -0.5 * Math.abs(peakTau) * T;
  } else if (schedule === 'ramp_down') {
    scheduleLabel = 'Linearly Decaying τ';
    geometryNote = 'J = ½ · τ_max · T (Concave-down L(t))';
    exactImpulse = 0.5 * peakTau * T;
    posA = Math.max(0, exactImpulse);
    negA = Math.min(0, exactImpulse);
  } else if (schedule === 'reverse_brake') {
    scheduleLabel = 'Opposing Brake (−τ)';
    geometryNote = 'J = −τ_max · T (Constant negative slope dL/dt)';
    exactImpulse = -peakTau * T;
    posA = 0;
    negA = exactImpulse;
  }

  const curve: TimeTorquePoint[] = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * T;
    const isStep =
      i === steps / 2 && (schedule === 'double_short' || schedule === 'biphasic_zero');
    const sampleT = isStep ? t - 0.0001 : t;
    const tau = evaluateComparisonScheduleTorque(schedule, sampleT, T, peakTau);
    const L = lInit + evaluateComparisonScheduleImpulseAt(schedule, t, T, peakTau);
    curve.push({ t, tau, L });
    if (isStep) {
      const tauAfter = evaluateComparisonScheduleTorque(schedule, t + 0.0001, T, peakTau);
      curve.push({ t, tau: tauAfter, L });
    }
  }

  const lFinal = cleanZero(lInit + exactImpulse, 0.005);
  return {
    scheduleId: schedule,
    scheduleLabel,
    geometryNote,
    exactImpulseNms: cleanZero(exactImpulse, 0.001),
    positiveAreaNms: cleanZero(posA, 0.001),
    negativeAreaNms: cleanZero(negA, 0.001),
    lInitKgM2S: lInit,
    lFinalKgM2S: lFinal,
    deltaLKgM2S: cleanZero(lFinal - lInit, 0.001),
    omegaFinalRadS: cleanZero(lFinal / I, 0.005),
    peakSlopeNm: peakSlope,
    curve,
  };
}

export function evaluateGraphSlopeArea(p: AngMom63Params): GraphSlopeAreaResult {
  const trialA = buildComparisonTrial(
    p.compScheduleA,
    p.compPeakTauNm,
    p.compDurationS,
    p.compInertiaKgM2,
    p.compOmegaInitRadS,
  );
  const trialB = buildComparisonTrial(
    p.compScheduleB,
    p.compPeakTauNm,
    p.compDurationS,
    p.compInertiaKgM2,
    p.compOmegaInitRadS,
  );

  const diff = cleanZero(trialA.exactImpulseNms - trialB.exactImpulseNms, 0.01);
  const ratioAtoB =
    Math.abs(trialB.exactImpulseNms) > 0.05
      ? trialA.exactImpulseNms / trialB.exactImpulseNms
      : null;

  let verdict = 'ΔL_A = ΔL_B (Equal Angular Impulse)';
  if (Math.abs(diff) > 0.05) {
    if (diff > 0) {
      verdict =
        ratioAtoB !== null && ratioAtoB > 0
          ? `ΔL_A > ΔL_B (${ratioAtoB.toFixed(2)}× Impulse)`
          : `ΔL_A > ΔL_B (+${diff.toFixed(1)} N·m·s)`;
    } else {
      const ratioBtoA =
        Math.abs(trialA.exactImpulseNms) > 0.05
          ? trialB.exactImpulseNms / trialA.exactImpulseNms
          : null;
      verdict =
        ratioBtoA !== null && ratioBtoA > 0
          ? `ΔL_B > ΔL_A (${ratioBtoA.toFixed(2)}× Impulse)`
          : `ΔL_B > ΔL_A (+${Math.abs(diff).toFixed(1)} N·m·s)`;
    }
  }

  return {
    trialA,
    trialB,
    durationS: p.compDurationS,
    ratioAtoB,
    diffAminusBNms: diff,
    comparisonVerdict: verdict,
  };
}

export function computeAngMom63State(p: AngMom63Params): AngMom63Result {
  const rigidBody = evaluateRigidBody(p);
  const pointParticle = evaluatePointParticle(p);
  const impulseTheorem = evaluateImpulseTheorem(p);
  const graphSlopeArea = evaluateGraphSlopeArea(p);

  if (p.mode === 'rigid_body') {
    return {
      rigidBody,
      pointParticle,
      impulseTheorem,
      graphSlopeArea,
      activeLPrimary: rigidBody.angularMomentumAxisKgM2S,
      activeImpulseOrShift: rigidBody.inertiaAxisKgM2,
      activeTorqueOrRate: rigidBody.omegaRadS,
      activeFinalL: rigidBody.angularMomentumCmKgM2S,
      activeStatusLabel: rigidBody.directionLabel,
    };
  }
  if (p.mode === 'point_particle') {
    return {
      rigidBody,
      pointParticle,
      impulseTheorem,
      graphSlopeArea,
      activeLPrimary: pointParticle.angularMomentumZKgM2S,
      activeImpulseOrShift: pointParticle.impactParamM,
      activeTorqueOrRate: pointParticle.linearMomentumKgMS,
      activeFinalL: pointParticle.angleDeg,
      activeStatusLabel: pointParticle.directionLabel,
    };
  }
  if (p.mode === 'impulse_theorem') {
    return {
      rigidBody,
      pointParticle,
      impulseTheorem,
      graphSlopeArea,
      activeLPrimary: impulseTheorem.lInitKgM2S,
      activeImpulseOrShift: impulseTheorem.exactImpulseNms,
      activeTorqueOrRate: impulseTheorem.tauAvgNm,
      activeFinalL: impulseTheorem.lFinalKgM2S,
      activeStatusLabel: impulseTheorem.directionLabel,
    };
  }
  return {
    rigidBody,
    pointParticle,
    impulseTheorem,
    graphSlopeArea,
    activeLPrimary: graphSlopeArea.trialA.lInitKgM2S,
    activeImpulseOrShift: graphSlopeArea.trialA.exactImpulseNms,
    activeTorqueOrRate: p.compPeakTauNm,
    activeFinalL: graphSlopeArea.trialA.lFinalKgM2S,
    activeStatusLabel: graphSlopeArea.comparisonVerdict,
  };
}

// ============================================================================
// AP PHYSICS C: MECHANICS — TOPIC 6.3 SUGGESTED SKILLS BUILDERS
// Exact CED p. 113 Skills: 1.C, 2.A, 2.C, 3.C
// ============================================================================

export interface Skill1CGraphSpec {
  title: string;
  subtitle: string;
  topPlot: {
    label: string;
    xLabel: string;
    yLabel: string;
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
    primaryPts: Array<{ x: number; y: number }>;
    primaryTag: string;
    secondaryPts?: Array<{ x: number; y: number }>;
    secondaryTag?: string;
    shadeArea: boolean;
    riemannBars?: TimeRiemannBar[];
    areaCaption: string;
  };
  bottomPlot: {
    label: string;
    xLabel: string;
    yLabel: string;
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
    primaryPts: Array<{ x: number; y: number }>;
    primaryTag: string;
    secondaryPts?: Array<{ x: number; y: number }>;
    secondaryTag?: string;
    slopeCallout: string;
  };
  qualitativeFeatures: Array<{ feature: string; behavior: string }>;
}

export function buildSkill1CGraphs(
  p: AngMom63Params,
  res: AngMom63Result,
): Skill1CGraphSpec {
  if (p.mode === 'rigid_body') {
    const rb = res.rigidBody;
    const maxL = Math.max(25, Math.abs(rb.inertiaAxisKgM2 * 10) * 1.1);
    const maxOffsetL = Math.max(
      20,
      Math.max(...rb.curveLvsOffset.map((pt) => Math.abs(pt.y))) * 1.15,
    );

    return {
      title: 'Qualitative Graphs for Rigid-System Angular Momentum',
      subtitle: 'L(ω) is linear with constant slope I; shifting axis distance d makes L(d) quadratic via I = I_cm + Md².',
      topPlot: {
        label: 'L vs. ω (Linear · Slope = I)',
        xLabel: 'Angular Velocity ω (rad/s)',
        yLabel: 'L (kg·m²/s)',
        xMin: -10,
        xMax: 10,
        yMin: -maxL,
        yMax: maxL,
        primaryPts: rb.curveLvsOmega,
        primaryTag: `Slope I = ${rb.inertiaAxisKgM2.toFixed(2)} kg·m²`,
        shadeArea: false,
        areaCaption: `Current: ω = ${rb.omegaRadS.toFixed(1)} ⇒ L = ${rb.angularMomentumAxisKgM2S.toFixed(1)} kg·m²/s`,
      },
      bottomPlot: {
        label: 'L vs. Axis Shift d (Quadratic · EK 6.3.A.2.i)',
        xLabel: 'Axis Offset d (m)',
        yLabel: 'L (kg·m²/s)',
        xMin: 0,
        xMax: 1.4,
        yMin: rb.omegaRadS < 0 ? -maxOffsetL : 0,
        yMax: rb.omegaRadS < 0 ? 0 : maxOffsetL,
        primaryPts: rb.curveLvsOffset,
        primaryTag: `I(d) = ${rb.inertiaCmKgM2.toFixed(2)} + ${rb.massKg.toFixed(1)}d²`,
        slopeCallout: `Axis shift boosts L by ${rb.axisRatio.toFixed(2)}× vs. CM`,
      },
      qualitativeFeatures: [
        { feature: 'L vs. ω Shape', behavior: 'Straight line through origin with constant slope dL/dω = I.' },
        { feature: 'Axis Selection (d)', behavior: 'Parabolic growth L(d) = (I_cm + Md²)ω as axis moves away from CM.' },
        { feature: 'Direction Sign', behavior: 'Sign of L matches sign of ω (+z CCW, −z CW).' },
      ],
    };
  }

  if (p.mode === 'point_particle') {
    const pp = res.pointParticle;
    const ptsL: Array<{ x: number; y: number }> = [];
    const ptsR: Array<{ x: number; y: number }> = [];
    const ptsSin: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 36; i++) {
      const sx = -3.5 + (i / 36) * 7.0;
      const r = Math.hypot(sx - pp.refXM, -pp.impactParamM);
      const sPhi = r > 1e-6 ? Math.abs(pp.impactParamM) / r : 0;
      ptsL.push({ x: sx, y: pp.angularMomentumZKgM2S });
      ptsR.push({ x: sx, y: r });
      ptsSin.push({ x: sx, y: sPhi * 4.0 }); // scaled for display
    }
    const maxL = Math.max(15, Math.abs(pp.angularMomentumZKgM2S) * 1.4);
    const maxR = Math.max(4.5, ...ptsR.map((pt) => pt.y) ) * 1.1;

    return {
      title: 'Straight-Line Particle: Constant L vs. Changing r(x) & sin φ(x)',
      subtitle: 'As the glider moves in a straight line, r grows while sin φ shrinks so r·sin φ = r_⊥ and L stay strictly constant!',
      topPlot: {
        label: 'Angular Momentum L_z(x) vs. Track Position x',
        xLabel: 'Particle Position x (m)',
        yLabel: 'L_z (kg·m²/s)',
        xMin: -3.5,
        xMax: 3.5,
        yMin: -maxL,
        yMax: maxL,
        primaryPts: ptsL,
        primaryTag: `L_z = ${pp.angularMomentumZKgM2S.toFixed(1)} (Flat Horizontal Line!)`,
        shadeArea: false,
        areaCaption: `Slope dL/dt = 0 (no net torque about P)`,
      },
      bottomPlot: {
        label: 'Radial Distance r(x) [Sky] vs. 4·sin φ(x) [Amber]',
        xLabel: 'Particle Position x (m)',
        yLabel: 'r (m) / 4 sin φ',
        xMin: -3.5,
        xMax: 3.5,
        yMin: 0,
        yMax: maxR,
        primaryPts: ptsR,
        primaryTag: `r = ${pp.radialDistM.toFixed(2)} m`,
        secondaryPts: ptsSin,
        secondaryTag: `sin φ = ${pp.sinPhi.toFixed(2)} (φ = ${pp.angleDeg.toFixed(0)}°)`,
        slopeCallout: `r·sin φ = ${Math.abs(pp.impactParamM).toFixed(2)} m = const`,
      },
      qualitativeFeatures: [
        { feature: 'L(x) Horizontal Line', behavior: 'Constant nonzero L whenever pivot lies off the line of motion (r_⊥ ≠ 0).' },
        { feature: 'Inverse Trade-off', behavior: 'r reaches minimum |r_⊥| at closest approach where sin φ peaks at 1 (90°).' },
        { feature: 'Collinear Zero Case', behavior: 'Placing P on the line of motion makes sin φ = 0 and L = 0 everywhere.' },
      ],
    };
  }

  if (p.mode === 'impulse_theorem') {
    const imp = res.impulseTheorem;
    const maxTau = Math.max(10, imp.tauPeakAbsNm * 1.25);
    const lVals = imp.curve.map((c) => c.L);
    const minL = Math.min(0, ...lVals);
    const maxL = Math.max(0, ...lVals);
    const padL = Math.max(8, (maxL - minL) * 0.2);

    const curvatureNote =
      p.impProfile === 'constant'
        ? 'Constant τ ⇒ L(t) is a straight line with constant slope τ₀.'
        : p.impProfile === 'linear_ramp'
          ? 'Linear τ(t) ⇒ L(t) is parabolic with slope changing linearly.'
          : p.impProfile === 'triangular_pulse'
            ? 'Triangular τ(t) ⇒ L(t) forms an S-curve with steepest slope at t_mid.'
            : 'Biphasic τ(t) ⇒ L(t) rises linearly then falls back to L₀ (zero net ΔL).';

    return {
      title: 'Coupled τ_net(t) Area & L(t) Slope Qualitative Sketches',
      subtitle: 'EK 6.3.C.3 & 6.3.C.4: Area under τ_net(t) gives ΔL; slope of L(t) at every instant equals τ_net(t).',
      topPlot: {
        label: 'Net Torque τ_net(t) vs. Time — Shaded Area = J_ang',
        xLabel: 'Time t (s)',
        yLabel: 'τ (N·m)',
        xMin: imp.t1S,
        xMax: imp.t2S,
        yMin: -maxTau,
        yMax: maxTau,
        primaryPts: imp.curve.map((c) => ({ x: c.t, y: c.tau })),
        primaryTag: imp.formulaText,
        shadeArea: true,
        riemannBars: p.showRiemannBars ? imp.riemannBars : undefined,
        areaCaption: `Signed Area J = ∫τ dt = ${imp.exactImpulseNms >= 0 ? '+' : ''}${imp.exactImpulseNms.toFixed(1)} N·m·s`,
      },
      bottomPlot: {
        label: 'Angular Momentum L(t) vs. Time — Slope dL/dt = τ_net',
        xLabel: 'Time t (s)',
        yLabel: 'L (kg·m²/s)',
        xMin: imp.t1S,
        xMax: imp.t2S,
        yMin: minL - padL,
        yMax: maxL + padL,
        primaryPts: imp.curve.map((c) => ({ x: c.t, y: c.L })),
        primaryTag: `L₀ = ${imp.lInitKgM2S.toFixed(1)} → L_f = ${imp.lFinalKgM2S.toFixed(1)}`,
        slopeCallout: `ΔL = L_f − L₀ = ${imp.deltaLKgM2S >= 0 ? '+' : ''}${imp.deltaLKgM2S.toFixed(1)} kg·m²/s`,
      },
      qualitativeFeatures: [
        { feature: 'Area-to-Change Link', behavior: `Shaded area under τ(t) equals exact vertical rise ΔL = ${imp.deltaLKgM2S.toFixed(1)}.` },
        { feature: 'Curvature & Slope', behavior: curvatureNote },
        { feature: 'Direction Alignment', behavior: 'Impulse vector J shares the sign/direction of net torque τ (EK 6.3.B.2).' },
      ],
    };
  }

  const g = res.graphSlopeArea;
  const maxTau = Math.max(
    12,
    ...g.trialA.curve.map((c) => Math.abs(c.tau)),
    ...g.trialB.curve.map((c) => Math.abs(c.tau)),
  ) * 1.15;
  const allL = [...g.trialA.curve.map((c) => c.L), ...g.trialB.curve.map((c) => c.L)];
  const minL = Math.min(0, ...allL);
  const maxL = Math.max(0, ...allL);
  const padL = Math.max(8, (maxL - minL) * 0.2);

  return {
    title: 'Dual-Scenario τ(t) Area & L(t) Slope Overlay (Trial A vs. B)',
    subtitle: 'Compare how different torque-time shapes produce identical or differing final angular momentum L_f.',
    topPlot: {
      label: 'Torque τ(t) Overlay — Sky (A) vs. Amber (B)',
      xLabel: 'Time t (s)',
      yLabel: 'τ (N·m)',
      xMin: 0,
      xMax: g.durationS,
      yMin: -maxTau,
      yMax: maxTau,
      primaryPts: g.trialA.curve.map((c) => ({ x: c.t, y: c.tau })),
      primaryTag: `A: ${g.trialA.exactImpulseNms.toFixed(1)} N·m·s`,
      secondaryPts: g.trialB.curve.map((c) => ({ x: c.t, y: c.tau })),
      secondaryTag: `B: ${g.trialB.exactImpulseNms.toFixed(1)} N·m·s`,
      shadeArea: true,
      areaCaption: g.comparisonVerdict,
    },
    bottomPlot: {
      label: 'Resulting Angular Momentum L(t) — Sky (A) vs. Amber (B)',
      xLabel: 'Time t (s)',
      yLabel: 'L (kg·m²/s)',
      xMin: 0,
      xMax: g.durationS,
      yMin: minL - padL,
      yMax: maxL + padL,
      primaryPts: g.trialA.curve.map((c) => ({ x: c.t, y: c.L })),
      primaryTag: `L_f,A = ${g.trialA.lFinalKgM2S.toFixed(1)}`,
      secondaryPts: g.trialB.curve.map((c) => ({ x: c.t, y: c.L })),
      secondaryTag: `L_f,B = ${g.trialB.lFinalKgM2S.toFixed(1)}`,
      slopeCallout: `Peak slopes: A=${g.trialA.peakSlopeNm.toFixed(1)} vs B=${g.trialB.peakSlopeNm.toFixed(1)} N·m`,
    },
    qualitativeFeatures: [
      { feature: 'Equal Area ⇒ Equal L_f', behavior: 'Different τ(t) graphs with equal signed area land at the exact same final L_f.' },
      { feature: 'Zero Torque Plateau', behavior: 'Wherever τ(t) = 0, L(t) becomes a horizontal line (zero slope).' },
      { feature: 'Negative Torque Segment', behavior: 'When τ(t) < 0, L(t) slopes downward and subtracts signed area.' },
    ],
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
  p: AngMom63Params,
  res: AngMom63Result,
): Skill2ADerivation {
  if (p.mode === 'rigid_body') {
    const rb = res.rigidBody;
    return {
      title: 'Deriving Rigid-System L About a Shifted Parallel Axis',
      objectiveTag: 'EK 6.3.A.1 & 6.3.A.2.i',
      steps: [
        {
          stepNumber: 1,
          title: 'Start with Rigid-System Angular Momentum',
          symbolicMath: 'L = I_axis · ω',
          explanation:
            'About any fixed rotation axis, the angular momentum magnitude of a rigid body equals its rotational inertia about that axis times angular velocity.',
          liveNumeric: `L_cm = (${rb.inertiaCmKgM2.toFixed(2)} kg·m²)(${rb.omegaRadS.toFixed(1)} rad/s) = ${rb.angularMomentumCmKgM2S.toFixed(2)} kg·m²/s`,
        },
        {
          stepNumber: 2,
          title: 'Apply Parallel-Axis Theorem for Axis Offset d',
          symbolicMath: 'I_axis = I_cm + M d²',
          explanation:
            'Moving the rotation axis by distance d from the center of mass adds Md² to rotational inertia, proving axis choice changes L (EK 6.3.A.2.i).',
          liveNumeric: `I_axis = ${rb.inertiaCmKgM2.toFixed(2)} + (${rb.massKg.toFixed(1)})(${rb.axisOffsetM.toFixed(2)})² = ${rb.inertiaAxisKgM2.toFixed(2)} kg·m²`,
        },
        {
          stepNumber: 3,
          title: 'Combine to Obtain Axis-Dependent Angular Momentum',
          symbolicMath: 'L_axis = (I_cm + M d²) ω',
          explanation:
            'Even at the same angular speed ω, shifting the axis multiplies angular momentum by (1 + Md²/I_cm).',
          liveNumeric: `L_axis = ${rb.angularMomentumAxisKgM2S.toFixed(2)} kg·m²/s (${rb.axisRatio.toFixed(2)}× L_cm)`,
        },
      ],
      finalExpression: 'L_axis = (I_cm + M d²) ω',
      checkpoint: {
        prompt:
          'A solid uniform disk (I_cm = ½MR²) spins at angular speed ω. Its rotation axis is shifted from the center to the outer rim (d = R) at the same ω. What is the new angular momentum L_rim?',
        options: [
          { id: 'a', label: 'L_rim = ½ M R² ω' },
          { id: 'b', label: 'L_rim = M R² ω' },
          { id: 'c', label: 'L_rim = (3/2) M R² ω' },
          { id: 'd', label: 'L_rim = 2 M R² ω' },
        ],
        correctId: 'c',
        feedbackCorrect:
          'Exact! By the parallel-axis theorem, I_rim = ½MR² + MR² = (3/2)MR², so L_rim = (3/2)MR²ω = 3 L_cm.',
        feedbackWrong:
          'Apply I_rim = I_cm + Md² with I_cm = ½MR² and d = R, then multiply by ω.',
      },
    };
  }

  if (p.mode === 'point_particle') {
    const pp = res.pointParticle;
    return {
      title: 'Deriving Straight-Line Particle Angular Momentum L = r × p',
      objectiveTag: 'EK 6.3.A.2 & 6.3.A.2.ii',
      steps: [
        {
          stepNumber: 1,
          title: 'Write Cross-Product Definition About Reference Point P',
          symbolicMath: 'L = r × p   ⇒   |L| = r · p · sin φ',
          explanation:
            'Angular momentum of an object about point P depends on radial distance r, mass m, speed v, and angle φ between r and v.',
          liveNumeric: `|L| = (${pp.radialDistM.toFixed(2)} m)(${pp.linearMomentumKgMS.toFixed(1)} kg·m/s) sin(${pp.angleDeg.toFixed(1)}°) = ${Math.abs(pp.angularMomentumZKgM2S).toFixed(2)} kg·m²/s`,
        },
        {
          stepNumber: 2,
          title: 'Substitute Perpendicular Lever Arm r_⊥ = r sin φ',
          symbolicMath: 'r sin φ = r_⊥   ⇒   L_z = r_⊥ m v',
          explanation:
            'For straight-line motion at constant velocity, the perpendicular distance r_⊥ from P to the line of motion never changes, so L stays strictly constant!',
          liveNumeric: `L_z = (${pp.impactParamM.toFixed(2)} m)(${pp.massKg.toFixed(1)} kg)(${pp.speedMS.toFixed(1)} m/s) = ${pp.angularMomentumZKgM2S.toFixed(2)} kg·m²/s`,
        },
      ],
      finalExpression: 'L = r × p   ⇒   |L| = r m v sin φ = r_⊥ m v',
      checkpoint: {
        prompt:
          'A puck of mass m slides in a straight line at constant speed v at perpendicular distance d from fixed point P. When the puck is at distance r = 2d from P (so sin φ = ½), what is |L| about P?',
        options: [
          { id: 'a', label: '0 (moving in a straight line)' },
          { id: 'b', label: '½ m v d' },
          { id: 'c', label: 'm v d' },
          { id: 'd', label: '2 m v d' },
        ],
        correctId: 'c',
        feedbackCorrect:
          'Spot on! |L| = r m v sin φ = (2d)(mv)(½) = mvd — identical to closest approach because r sin φ = d is constant.',
        feedbackWrong:
          'Multiply r = 2d by mv and sin φ = d/r = ½: the factor of 2 cancels!',
      },
    };
  }

  if (p.mode === 'impulse_theorem') {
    const imp = res.impulseTheorem;
    const integralExpr =
      p.impProfile === 'constant'
        ? 'ΔL = ∫ τ₀ dt = τ₀ Δt'
        : p.impProfile === 'linear_ramp'
          ? 'ΔL = ∫ (τ₀ + k(t−t₁)) dt = τ₀Δt + ½k(Δt)²'
          : p.impProfile === 'triangular_pulse'
            ? 'ΔL = ∫ τ_tri(t) dt = ½ τ_peak Δt'
            : 'ΔL = +τ₀(½Δt) − τ₀(½Δt) = 0';

    return {
      title: 'Deriving the Rotational Impulse-Momentum Theorem from Newton’s 2nd Law',
      objectiveTag: 'EK 6.3.B.1, 6.3.C.2.i & 6.3.C.2.ii',
      steps: [
        {
          stepNumber: 1,
          title: 'Start from Rotational Newton’s Second Law (Constant I)',
          symbolicMath: 'τ_net = I α = I (dω/dt) = d(Iω)/dt = dL/dt',
          explanation:
            'When rotational inertia I is constant, net external torque equals the instantaneous time rate of change (slope) of angular momentum.',
          liveNumeric: `τ_avg = ${imp.tauAvgNm.toFixed(2)} N·m = (${imp.inertiaKgM2.toFixed(1)} kg·m²)(${imp.alphaAvgRadS2.toFixed(2)} rad/s²)`,
        },
        {
          stepNumber: 2,
          title: 'Separate Differentials and Integrate Over [t₁, t₂]',
          symbolicMath: '∫[L₀ → L] dL = ∫[t₁ → t₂] τ_net dt   ⇒   ΔL = L − L₀ = J_ang',
          explanation:
            'Integrating both sides proves the change in angular momentum equals the angular impulse (signed area under τ_net vs. t).',
          liveNumeric: `${integralExpr} = ${imp.exactImpulseNms >= 0 ? '+' : ''}${imp.exactImpulseNms.toFixed(2)} N·m·s`,
        },
        {
          stepNumber: 3,
          title: 'Solve for Final Angular Momentum & Final Angular Velocity',
          symbolicMath: 'L_f = L₀ + ∫ τ dt   ⇒   ω_f = ω₀ + (1/I) ∫ τ dt',
          explanation:
            'Dividing final angular momentum L_f by constant I yields final angular velocity ω_f.',
          liveNumeric: `L_f = ${imp.lInitKgM2S.toFixed(1)} + (${imp.exactImpulseNms >= 0 ? '+' : ''}${imp.exactImpulseNms.toFixed(1)}) = ${imp.lFinalKgM2S.toFixed(1)} ⇒ ω_f = ${imp.omegaFinalRadS.toFixed(2)} rad/s`,
        },
      ],
      finalExpression: 'τ_net = dL/dt = Iα   ⇒   ΔL = L − L₀ = ∫[t₁ → t₂] τ dt',
      checkpoint: {
        prompt:
          'A rotor of constant inertia I starts from rest and receives a triangular torque pulse peaking at τ_max over duration T. What is its final angular speed ω_f?',
        options: [
          { id: 'a', label: 'ω_f = τ_max T / I' },
          { id: 'b', label: 'ω_f = τ_max T / (2I)' },
          { id: 'c', label: 'ω_f = 2 τ_max T / I' },
          { id: 'd', label: 'ω_f = τ_max / (2IT)' },
        ],
        correctId: 'b',
        feedbackCorrect:
          'Correct! The triangular area is J = ½ τ_max T = ΔL = I ω_f, giving ω_f = τ_max T / (2I).',
        feedbackWrong:
          'Compute the triangular area under τ(t) first (½ · base · height = ½ T τ_max), then set ΔL = I ω_f.',
      },
    };
  }

  const g = res.graphSlopeArea;
  return {
    title: 'Relating Graph Area (Impulse) & Graph Slope (Net Torque)',
    objectiveTag: 'EK 6.3.C.3 & 6.3.C.4',
    steps: [
      {
        stepNumber: 1,
        title: 'Compute Net Impulse via Signed Area Under τ(t)',
        symbolicMath: 'ΔL = J_ang = Σ Area_above − Σ |Area_below|',
        explanation:
          'Each torque-time schedule transfers angular impulse equal to its exact signed geometric area.',
        liveNumeric: `A: ${g.trialA.exactImpulseNms.toFixed(1)} N·m·s  vs.  B: ${g.trialB.exactImpulseNms.toFixed(1)} N·m·s`,
      },
      {
        stepNumber: 2,
        title: 'Read Instantaneous Net Torque as Slope of L(t)',
        symbolicMath: 'τ_net(t) = dL/dt = slope of L(t) vs. t',
        explanation:
          'A steeper L(t) graph indicates larger instantaneous net torque, even when two trials enclose the same total area.',
        liveNumeric: `Peak slope A = ${g.trialA.peakSlopeNm.toFixed(1)} N·m  vs.  Peak slope B = ${g.trialB.peakSlopeNm.toFixed(1)} N·m`,
      },
    ],
    finalExpression: 'ΔL = Area under τ_net(t)   &   τ_net(t) = Slope of L(t)',
    checkpoint: {
      prompt:
        'An L(t) vs. t graph rises linearly from L = 4 kg·m²/s at t = 0 s to L = 20 kg·m²/s at t = 4 s. What is the constant net torque exerted on the system?',
      options: [
        { id: 'a', label: '4.0 N·m' },
        { id: 'b', label: '5.0 N·m' },
        { id: 'c', label: '16.0 N·m' },
        { id: 'd', label: '64.0 N·m' },
      ],
      correctId: 'a',
      feedbackCorrect:
        'Correct! By EK 6.3.C.3, τ_net = slope of L(t) = (20 − 4) / (4 − 0) = 16 / 4 = 4.0 N·m.',
      feedbackWrong:
        'Net torque is the slope ΔL / Δt = (L_f − L₀) / (t_f − t₀), not the final value or area.',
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
  presetParams: Partial<AngMom63Params>;
}

export function buildSkill2CScenarios(): Skill2CScenario[] {
  return [
    {
      id: '2c-rect-vs-tri-impulse',
      ekRef: 'EK 6.3.B.3 & 6.3.C.4',
      question:
        'Rotor A experiences constant torque τ_max over [0, T]. Identical Rotor B experiences a triangular pulse peaking at τ_max over [0, T]. How does ΔL_A compare to ΔL_B?',
      relation: 'ΔL_A = τ_max T   vs.   ΔL_B = ½ τ_max T',
      options: [
        { id: 'eq', label: 'ΔL_A = ΔL_B' },
        { id: '2x', label: 'ΔL_A = 2 ΔL_B' },
        { id: 'half', label: 'ΔL_A = ½ ΔL_B' },
        { id: '4x', label: 'ΔL_A = 4 ΔL_B' },
      ],
      correctOptionId: '2x',
      explanation:
        'Angular impulse equals the area under τ(t): the rectangle has area τ_max T while the triangle has ½ τ_max T, so ΔL_A = 2 ΔL_B.',
      presetParams: {
        mode: 'graph_slope_area',
        compScheduleA: 'rect_full',
        compScheduleB: 'tri_pulse',
        compPeakTauNm: 10,
        compDurationS: 4,
      },
    },
    {
      id: '2c-double-tau-half-time',
      ekRef: 'EK 6.3.B.1 & 6.3.C.2.i',
      question:
        'Rotor A receives constant torque τ_max for duration T. Rotor B receives 2τ_max for half the duration (½T), then zero torque. Compare ΔL_A and ΔL_B.',
      relation: 'J_A = (τ_max)(T)   vs.   J_B = (2τ_max)(½T)',
      options: [
        { id: 'eq', label: 'ΔL_A = ΔL_B (Equal Impulse)' },
        { id: 'b2', label: 'ΔL_B = 2 ΔL_A' },
        { id: 'a2', label: 'ΔL_A = 2 ΔL_B' },
        { id: 'zero', label: 'ΔL_B = 0' },
      ],
      correctOptionId: 'eq',
      explanation:
        'Doubling torque while halving time interval preserves the product ∫τ dt, delivering equal angular impulse and identical final angular momentum L_f.',
      presetParams: {
        mode: 'graph_slope_area',
        compScheduleA: 'rect_full',
        compScheduleB: 'double_short',
        compPeakTauNm: 10,
        compDurationS: 4,
      },
    },
    {
      id: '2c-straight-line-two-points',
      ekRef: 'EK 6.3.A.2.ii',
      question:
        'A glider moves at constant velocity v along a straight track offset by r_⊥ = 1.5 m from pivot P. Compare |L| when the glider is far away (x = −3 m) vs. at closest approach (x = 0 m).',
      relation: 'L(x) = r(x) m v sin φ(x) = r_⊥ m v',
      options: [
        { id: 'far', label: 'Larger when far away (larger r)' },
        { id: 'close', label: 'Larger at closest approach (φ = 90°)' },
        { id: 'eq', label: 'Strictly equal at every position' },
        { id: 'zero', label: 'Zero at both positions' },
      ],
      correctOptionId: 'eq',
      explanation:
        'As the glider approaches P, r decreases while sin φ increases so that r sin φ = r_⊥ remains constant — angular momentum about P is identical at every point.',
      presetParams: {
        mode: 'point_particle',
        particleMassKg: 2.0,
        particleSpeedMS: 4.0,
        particleImpactParamM: 1.5,
        particlePosXM: -3.0,
        particleRefXM: 0.0,
      },
    },
    {
      id: '2c-hoop-vs-disk-offset',
      ekRef: 'EK 6.3.A.1 & 6.3.A.2.i',
      question:
        'A solid disk (I_cm = ½MR²) spins at ω = 5 rad/s. Case 1 measures L about its center (d = 0); Case 2 shifts the rotation axis to d = R at the same ω. Compare L₂ to L₁.',
      relation: 'I₁ = ½MR²   vs.   I₂ = ½MR² + MR² = 1.5 MR²',
      options: [
        { id: 'eq', label: 'L₂ = L₁' },
        { id: '2x', label: 'L₂ = 2 L₁' },
        { id: '3x', label: 'L₂ = 3 L₁' },
        { id: 'half', label: 'L₂ = ½ L₁' },
      ],
      correctOptionId: '3x',
      explanation:
        'Shifting the axis to d = R triples rotational inertia from 0.5 MR² to 1.5 MR², so at the same angular speed ω, L₂ = 3 L₁.',
      presetParams: {
        mode: 'rigid_body',
        rigidShape: 'solid_disk',
        rigidMassKg: 4.0,
        rigidRadiusM: 1.0,
        rigidOmegaRadS: 5.0,
        rigidAxisOffsetM: 1.0,
      },
    },
  ];
}

export interface Skill3CEvidenceFrame {
  lawTitle: string;
  lawEquation: string;
  evidenceSummary: string;
  reasoningChain: string;
  claimConclusion: string;
}

export interface Skill3CClaimCard {
  id: string;
  ekRef: string;
  statement: string;
  verdict: 'supported' | 'refuted';
  justification: string;
  presetParams: Partial<AngMom63Params>;
}

export function buildSkill3CEvidenceFrame(
  p: AngMom63Params,
  res: AngMom63Result,
): Skill3CEvidenceFrame {
  if (p.mode === 'rigid_body') {
    const rb = res.rigidBody;
    return {
      lawTitle: 'Rigid-System Angular Momentum & Axis Dependence',
      lawEquation: 'L = I_axis ω = (I_cm + M d²) ω',
      evidenceSummary: `Measured I_cm = ${rb.inertiaCmKgM2.toFixed(2)} kg·m², axis shift d = ${rb.axisOffsetM.toFixed(2)} m ⇒ I_axis = ${rb.inertiaAxisKgM2.toFixed(2)} kg·m² at ω = ${rb.omegaRadS.toFixed(1)} rad/s.`,
      reasoningChain:
        'Because angular momentum of a rigid system is proportional to rotational inertia about the chosen axis (EK 6.3.A.1 & 6.3.A.2.i), shifting the axis away from the CM increases I by Md².',
      claimConclusion:
        rb.axisOffsetM > 0.02
          ? `Claim Justified: Shifting the axis by d = ${rb.axisOffsetM.toFixed(2)} m increases L from ${rb.angularMomentumCmKgM2S.toFixed(1)} to ${rb.angularMomentumAxisKgM2S.toFixed(1)} kg·m²/s (${rb.axisRatio.toFixed(2)}×).`
          : `Claim Justified: About the CM axis (d = 0), L = I_cm ω = ${rb.angularMomentumAxisKgM2S.toFixed(1)} kg·m²/s along ${rb.directionLabel}.`,
    };
  }

  if (p.mode === 'point_particle') {
    const pp = res.pointParticle;
    return {
      lawTitle: 'Cross-Product Angular Momentum for Straight-Line Motion',
      lawEquation: 'L = r × p   ⇒   L_z = r m v sin φ = r_⊥ m v',
      evidenceSummary: `Glider m = ${pp.massKg.toFixed(1)} kg, v = ${pp.speedMS.toFixed(1)} m/s, r = ${pp.radialDistM.toFixed(2)} m, φ = ${pp.angleDeg.toFixed(1)}°, r_⊥ = ${pp.impactParamM.toFixed(2)} m.`,
      reasoningChain:
        'Straight-line motion still has nonzero angular momentum whenever the reference point does not lie on the line of motion (r_⊥ = r sin φ ≠ 0; EK 6.3.A.2.ii).',
      claimConclusion: pp.isCollinearZero
        ? 'Claim Justified: Because reference point P lies on the line of motion (r_⊥ = 0, sin φ = 0), L = 0 kg·m²/s.'
        : `Claim Justified: Even though the puck travels in a straight line, its angular momentum about P is constant at L_z = ${pp.angularMomentumZKgM2S >= 0 ? '+' : ''}${pp.angularMomentumZKgM2S.toFixed(1)} kg·m²/s.`,
    };
  }

  if (p.mode === 'impulse_theorem') {
    const imp = res.impulseTheorem;
    return {
      lawTitle: 'Rotational Impulse-Momentum Theorem & Graphical Calculus',
      lawEquation: 'ΔL = L − L₀ = ∫[t₁ → t₂] τ_net dt   &   τ_net = dL/dt = Iα',
      evidenceSummary: `Area under τ(t) = ${imp.exactImpulseNms >= 0 ? '+' : ''}${imp.exactImpulseNms.toFixed(2)} N·m·s; L changes from ${imp.lInitKgM2S.toFixed(1)} to ${imp.lFinalKgM2S.toFixed(1)} kg·m²/s (ΔL = ${imp.deltaLKgM2S >= 0 ? '+' : ''}${imp.deltaLKgM2S.toFixed(2)}).`,
      reasoningChain:
        'By EK 6.3.C.2.i and 6.3.C.4, the signed area under the net torque-time curve equals the exact change in angular momentum ΔL, while the slope of L(t) at every instant equals τ_net(t) (EK 6.3.C.3).',
      claimConclusion:
        Math.abs(imp.exactImpulseNms) < 0.05
          ? `Claim Justified: Equal positive (+${imp.positiveAreaNms.toFixed(1)}) and negative (${imp.negativeAreaNms.toFixed(1)}) torque areas cancel to J = 0, returning L_f exactly to L₀ = ${imp.lInitKgM2S.toFixed(1)} kg·m²/s.`
          : `Claim Justified: The net angular impulse (${imp.exactImpulseNms >= 0 ? '+' : ''}${imp.exactImpulseNms.toFixed(1)} N·m·s) matches ΔL exactly and shares the direction of the net torque.`,
    };
  }

  const g = res.graphSlopeArea;
  return {
    lawTitle: 'Graphical Evidence: Signed Area Under τ(t) & Slope of L(t)',
    lawEquation: 'ΔL = ∫ τ_net dt = Signed Area   |   τ_net = dL/dt',
    evidenceSummary: `Trial A area = ${g.trialA.exactImpulseNms.toFixed(1)} N·m·s (L_f = ${g.trialA.lFinalKgM2S.toFixed(1)}); Trial B area = ${g.trialB.exactImpulseNms.toFixed(1)} N·m·s (L_f = ${g.trialB.lFinalKgM2S.toFixed(1)}).`,
    reasoningChain:
      'Only the total signed area under τ_net(t) determines ΔL = L_f − L₀, whereas instantaneous τ_net sets the slope of L(t) at any moment.',
    claimConclusion: `Claim Justified: Graphical area evidence directly proves ${g.comparisonVerdict}.`,
  };
}

export function buildSkill3CClaims(): Skill3CClaimCard[] {
  return [
    {
      id: '3c-straight-line-zero-myth',
      ekRef: 'EK 6.3.A.2.ii',
      statement:
        '“An object moving in a perfectly straight line at constant velocity always has zero angular momentum about any point.”',
      verdict: 'refuted',
      justification:
        'Refuted by EK 6.3.A.2.ii: L = r × p has magnitude r m v sin φ = r_⊥ m v. It is only zero if the reference point lies directly on the line of motion (r_⊥ = 0).',
      presetParams: {
        mode: 'point_particle',
        particleMassKg: 2.0,
        particleSpeedMS: 4.0,
        particleImpactParamM: 1.5,
        particlePosXM: -1.5,
        particleRefXM: 0.0,
      },
    },
    {
      id: '3c-slope-equals-torque',
      ekRef: 'EK 6.3.C.3',
      statement:
        '“At any instant t, the net external torque exerted on a rigid rotor equals the slope dL/dt of its angular momentum vs. time graph.”',
      verdict: 'supported',
      justification:
        'Supported by EK 6.3.C.2.ii & 6.3.C.3: τ_net = dL/dt = I(dω/dt) = Iα, so steeper L(t) slope means larger net torque, and horizontal L(t) means τ_net = 0.',
      presetParams: {
        mode: 'impulse_theorem',
        impProfile: 'triangular_pulse',
        impTau0Nm: 12.0,
        impT1S: 0.0,
        impT2S: 4.0,
        impOmegaInitRadS: 2.0,
      },
    },
    {
      id: '3c-biphasic-returns-l0',
      ekRef: 'EK 6.3.B.3 & 6.3.C.1',
      statement:
        '“If a flywheel experiences +10 N·m for 2 s followed immediately by −10 N·m for 2 s, its final angular momentum L_f equals its initial angular momentum L₀.”',
      verdict: 'supported',
      justification:
        'Supported by EK 6.3.B.3 & 6.3.C.4: The signed areas (+20 N·m·s and −20 N·m·s) sum to J_net = 0, so ΔL = L_f − L₀ = 0 and L_f = L₀.',
      presetParams: {
        mode: 'impulse_theorem',
        impProfile: 'biphasic_torque',
        impTau0Nm: 10.0,
        impT1S: 0.0,
        impT2S: 4.0,
        impOmegaInitRadS: 3.0,
      },
    },
    {
      id: '3c-impulse-dir-matches-L0',
      ekRef: 'EK 6.3.B.2',
      statement:
        '“Angular impulse always points in the same direction as the object’s initial angular momentum L₀.”',
      verdict: 'refuted',
      justification:
        'Refuted by EK 6.3.B.2: Angular impulse points in the same direction as the net torque imparting it — a braking torque opposite L₀ delivers negative impulse opposing L₀.',
      presetParams: {
        mode: 'graph_slope_area',
        compScheduleA: 'rect_full',
        compScheduleB: 'reverse_brake',
        compPeakTauNm: 10.0,
        compDurationS: 4.0,
        compOmegaInitRadS: 4.0,
      },
    },
  ];
}
