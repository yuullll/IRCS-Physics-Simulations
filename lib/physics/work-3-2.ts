export type Work32Mode =
  | 'dot_product'
  | 'variable_force'
  | 'conservative_paths'
  | 'perpendicular_work';

export type VariableForceProfile =
  | 'spring'
  | 'linear_ramp'
  | 'quadratic'
  | 'sign_flip';

export type PathChoice32 = 'direct' | 'stepped' | 'detour';

export interface Work32Params {
  mode: Work32Mode;
  // Mode 1: Constant Force, Dot Product & Work-Energy Theorem (3.2.A.2, 3.2.A.3.i-iii, 3.2.A.4)
  massKg: number;
  appliedForceN: number;
  forceAngleDeg: number; // 0 to 180 deg relative to +x displacement
  displacementM: number; // total target displacement d
  initialSpeedMs: number;
  muK: number; // kinetic friction coefficient
  trackProgress: number; // 0 to 1 along displacement d

  // Mode 2: Variable Force Integral & Signed Area Under Curve (3.2.A.3, 3.2.A.5, 3.2.A.4.i-ii)
  forceProfile: VariableForceProfile;
  profileScale: number; // k (N/m) for spring, F0 (N) for ramp/sign_flip, c (N/m^2) for quadratic
  profileSlope: number; // alpha (N/m) for linear_ramp
  startXM: number; // integration lower bound a
  endXM: number; // integration upper bound b
  riemannSlices: number; // discrete bars for comparing sum vs integral
  varProgress: number; // 0 to 1 animation sweep from a to b
  deformableSystem: boolean; // 3.2.A.4.i-ii: rigid object vs deformable spring-cart system

  // Mode 3: Conservative vs Nonconservative Paths & Closed Loops (3.2.A.1.i-v, 3.2.A.4.iii)
  pathMassKg: number;
  pathHorizontalM: number; // L
  pathHeightM: number; // H
  pathMuK: number;
  activePath: PathChoice32;
  closedLoop: boolean; // A -> B -> A round trip (3.2.A.1.ii)
  pathProgress: number; // 0 to 1 along active path (or round trip)

  // Mode 4: Perpendicular Force & Direction Change (3.2.A.3.iv)
  circMassKg: number;
  circRadiusM: number;
  circInitSpeedMs: number;
  tangentialForceN: number; // F_parallel: 0 for pure circular, +/- to change K
  circTimeS: number; // elapsed animation time

  // Visual toggles
  showVectors: boolean;
  showComponents: boolean;
  showEnergyTowers: boolean;
}

export const WORK32_GRAVITY = 9.8;

export const DEFAULT_WORK_32_PARAMS: Work32Params = {
  mode: 'dot_product',
  massKg: 2.0,
  appliedForceN: 24.0,
  forceAngleDeg: 35,
  displacementM: 6.0,
  initialSpeedMs: 2.0,
  muK: 0.15,
  trackProgress: 0.65,

  forceProfile: 'spring',
  profileScale: 12.0,
  profileSlope: 4.0,
  startXM: 0.0,
  endXM: 4.0,
  riemannSlices: 16,
  varProgress: 0.72,
  deformableSystem: false,

  pathMassKg: 2.0,
  pathHorizontalM: 6.0,
  pathHeightM: 3.0,
  pathMuK: 0.25,
  activePath: 'direct',
  closedLoop: false,
  pathProgress: 0.55,

  circMassKg: 2.0,
  circRadiusM: 2.5,
  circInitSpeedMs: 4.0,
  tangentialForceN: 0.0,
  circTimeS: 1.4,

  showVectors: true,
  showComponents: true,
  showEnergyTowers: true,
};

export function clamp(val: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, val));
}

// ============================================================================
// MODE 1: CONSTANT FORCE DOT PRODUCT & WORK-ENERGY THEOREM
// ============================================================================
export interface DotProductEval {
  massKg: number;
  appliedForceN: number;
  angleDeg: number;
  angleRad: number;
  fParallelN: number;
  fPerpN: number;
  weightN: number;
  normalForceN: number;
  frictionForceN: number;
  netParallelForceN: number;
  targetDistM: number;
  effectiveDistM: number;
  currentDistM: number;
  stoppedEarly: boolean;
  stoppingDistM: number | null;
  workAppliedTotalJ: number;
  workFrictionTotalJ: number;
  workNormalJ: number;
  workGravityJ: number;
  workNetTotalJ: number;
  workAppliedNowJ: number;
  workFrictionNowJ: number;
  workNetNowJ: number;
  kInitialJ: number;
  kFinalJ: number;
  kCurrentJ: number;
  deltaKJ: number;
  vFinalMs: number;
  vCurrentMs: number;
  thermalDissipatedJ: number;
  workSignLabel: 'Positive (+W)' | 'Zero (0 J)' | 'Negative (−W)';
}

export function evaluateDotProduct32(p: Work32Params): DotProductEval {
  const m = Math.max(0.2, p.massKg);
  const F = Math.max(0, p.appliedForceN);
  const angleDeg = clamp(p.forceAngleDeg, 0, 180);
  const angleRad = (angleDeg * Math.PI) / 180;
  const dTarget = Math.max(0.5, p.displacementM);
  const v0 = Math.max(0, p.initialSpeedMs);
  const muK = clamp(p.muK, 0, 0.8);

  const fParallelN = F * Math.cos(angleRad);
  const fPerpN = F * Math.sin(angleRad);
  const weightN = m * WORK32_GRAVITY;
  const normalForceN = Math.max(0, weightN - fPerpN);
  const frictionForceN = muK * normalForceN;
  // Moving in +x direction: friction opposes displacement (-x)
  const netParallelForceN = fParallelN - frictionForceN;

  const kInitialJ = 0.5 * m * v0 * v0;

  let stoppingDistM: number | null = null;
  let stoppedEarly = false;
  let effectiveDistM = dTarget;

  if (netParallelForceN < -1e-6) {
    if (kInitialJ > 1e-6) {
      stoppingDistM = kInitialJ / Math.abs(netParallelForceN);
      if (stoppingDistM < dTarget) {
        stoppedEarly = true;
        effectiveDistM = stoppingDistM;
      }
    } else {
      // Starting from rest with net opposing force: does not advance in +x
      stoppingDistM = 0;
      stoppedEarly = true;
      effectiveDistM = 0;
    }
  }

  const prog = clamp(p.trackProgress, 0, 1);
  const currentDistM = effectiveDistM * prog;

  const workAppliedTotalJ = fParallelN * effectiveDistM;
  const workFrictionTotalJ = -frictionForceN * effectiveDistM;
  const workNetTotalJ = workAppliedTotalJ + workFrictionTotalJ;
  const kFinalJ = Math.max(0, kInitialJ + workNetTotalJ);
  const deltaKJ = kFinalJ - kInitialJ;
  const vFinalMs = Math.sqrt((2 * kFinalJ) / m);

  const workAppliedNowJ = fParallelN * currentDistM;
  const workFrictionNowJ = -frictionForceN * currentDistM;
  const workNetNowJ = workAppliedNowJ + workFrictionNowJ;
  const kCurrentJ = Math.max(0, kInitialJ + workNetNowJ);
  const vCurrentMs = Math.sqrt((2 * kCurrentJ) / m);

  const thermalDissipatedJ = Math.abs(workFrictionTotalJ);

  let workSignLabel: DotProductEval['workSignLabel'] = 'Zero (0 J)';
  if (Math.abs(workAppliedTotalJ) < 0.05) {
    workSignLabel = 'Zero (0 J)';
  } else if (workAppliedTotalJ > 0) {
    workSignLabel = 'Positive (+W)';
  } else {
    workSignLabel = 'Negative (−W)';
  }

  return {
    massKg: m,
    appliedForceN: F,
    angleDeg,
    angleRad,
    fParallelN,
    fPerpN,
    weightN,
    normalForceN,
    frictionForceN,
    netParallelForceN,
    targetDistM: dTarget,
    effectiveDistM,
    currentDistM,
    stoppedEarly,
    stoppingDistM,
    workAppliedTotalJ,
    workFrictionTotalJ,
    workNormalJ: 0,
    workGravityJ: 0,
    workNetTotalJ,
    workAppliedNowJ,
    workFrictionNowJ,
    workNetNowJ,
    kInitialJ,
    kFinalJ,
    kCurrentJ,
    deltaKJ,
    vFinalMs,
    vCurrentMs,
    thermalDissipatedJ,
    workSignLabel,
  };
}

// ============================================================================
// MODE 2: VARIABLE FORCE INTEGRAL & AREA UNDER F_parallel(x) CURVE
// ============================================================================
export function evaluateForceAtX32(
  profile: VariableForceProfile,
  x: number,
  scale: number,
  slope: number,
): number {
  switch (profile) {
    case 'spring':
      // Restoring spring force exerted on the block: F_s(x) = -k x
      return -scale * x;
    case 'linear_ramp':
      return scale + slope * x;
    case 'quadratic':
      return scale * 0.45 * x * x;
    case 'sign_flip': {
      const L = 4.0;
      return scale * Math.cos((Math.PI * x) / L);
    }
  }
}

export function exactWorkIntegral32(
  profile: VariableForceProfile,
  xa: number,
  xb: number,
  scale: number,
  slope: number,
): number {
  switch (profile) {
    case 'spring':
      return -0.5 * scale * (xb * xb - xa * xa);
    case 'linear_ramp':
      return scale * (xb - xa) + 0.5 * slope * (xb * xb - xa * xa);
    case 'quadratic':
      return (scale * 0.45 * (xb * xb * xb - xa * xa * xa)) / 3;
    case 'sign_flip': {
      const L = 4.0;
      return (
        ((scale * L) / Math.PI) *
        (Math.sin((Math.PI * xb) / L) - Math.sin((Math.PI * xa) / L))
      );
    }
  }
}

export interface RiemannRect32 {
  x0: number;
  x1: number;
  xMid: number;
  fMid: number;
  areaJ: number;
}

export interface VariableForceEval {
  profile: VariableForceProfile;
  profileLabel: string;
  formulaStr: string;
  startXM: number;
  endXM: number;
  currentXM: number;
  currentForceN: number;
  exactWorkTotalJ: number;
  exactWorkNowJ: number;
  riemannWorkTotalJ: number;
  riemannErrorJ: number;
  positiveAreaJ: number;
  negativeAreaJ: number;
  rects: RiemannRect32[];
  // 3.2.A.4.i-ii: System vs Object point-of-application comparison
  deformableSystem: boolean;
  pointAppDispM: number;
  comDispM: number;
  deltaKComJ: number;
  deltaUInternalJ: number;
}

export function evaluateVariableForce32(p: Work32Params): VariableForceEval {
  const xa = clamp(p.startXM, -3, 3);
  const xb = clamp(p.endXM, -3, 5);
  const scale = clamp(p.profileScale, 2, 30);
  const slope = clamp(p.profileSlope, -10, 10);
  const nSlices = Math.round(clamp(p.riemannSlices, 4, 40));
  const prog = clamp(p.varProgress, 0, 1);
  const currentXM = xa + (xb - xa) * prog;

  const exactWorkTotalJ = exactWorkIntegral32(p.forceProfile, xa, xb, scale, slope);
  const exactWorkNowJ = exactWorkIntegral32(p.forceProfile, xa, currentXM, scale, slope);
  const currentForceN = evaluateForceAtX32(p.forceProfile, currentXM, scale, slope);

  const rects: RiemannRect32[] = [];
  const dx = (xb - xa) / nSlices;
  let riemannWorkTotalJ = 0;
  let positiveAreaJ = 0;
  let negativeAreaJ = 0;

  for (let i = 0; i < nSlices; i++) {
    const x0 = xa + i * dx;
    const x1 = x0 + dx;
    const xMid = 0.5 * (x0 + x1);
    const fMid = evaluateForceAtX32(p.forceProfile, xMid, scale, slope);
    const areaJ = fMid * dx;
    riemannWorkTotalJ += areaJ;
    if (areaJ >= 0) positiveAreaJ += areaJ;
    else negativeAreaJ += areaJ;
    rects.push({ x0, x1, xMid, fMid, areaJ });
  }

  const profileMeta: Record<VariableForceProfile, { label: string; formula: string }> = {
    spring: {
      label: 'Spring Force F_s(x) = −kx',
      formula: `F(x) = −${scale.toFixed(1)}·x`,
    },
    linear_ramp: {
      label: 'Linear Ramp F(x) = F₀ + αx',
      formula: `F(x) = ${scale.toFixed(1)} ${slope >= 0 ? '+' : '−'} ${Math.abs(slope).toFixed(1)}·x`,
    },
    quadratic: {
      label: 'Nonlinear Force F(x) = cx²',
      formula: `F(x) = ${(scale * 0.45).toFixed(2)}·x²`,
    },
    sign_flip: {
      label: 'Push-Brake F(x) = F₀ cos(πx/4)',
      formula: `F(x) = ${scale.toFixed(1)}·cos(πx/4)`,
    },
  };

  // 3.2.A.4.i-ii: If system is deformable (e.g., pulling end of a spring-attached block system),
  // point of application moves Δx_app while COM moves half as far (Δx_cm = 0.5 Δx_app),
  // splitting external work between ΔK_cm and internal configuration potential ΔU_s.
  const pointAppDispM = xb - xa;
  const comDispM = p.deformableSystem ? pointAppDispM * 0.5 : pointAppDispM;
  const totalSysWork = Math.abs(exactWorkTotalJ);
  const deltaKComJ = p.deformableSystem ? exactWorkTotalJ * 0.5 : exactWorkTotalJ;
  const deltaUInternalJ = p.deformableSystem ? totalSysWork * 0.5 : 0;

  return {
    profile: p.forceProfile,
    profileLabel: profileMeta[p.forceProfile].label,
    formulaStr: profileMeta[p.forceProfile].formula,
    startXM: xa,
    endXM: xb,
    currentXM,
    currentForceN,
    exactWorkTotalJ,
    exactWorkNowJ,
    riemannWorkTotalJ,
    riemannErrorJ: Math.abs(exactWorkTotalJ - riemannWorkTotalJ),
    positiveAreaJ,
    negativeAreaJ,
    rects,
    deformableSystem: p.deformableSystem,
    pointAppDispM,
    comDispM,
    deltaKComJ,
    deltaUInternalJ,
  };
}

// ============================================================================
// MODE 3: CONSERVATIVE VS NONCONSERVATIVE PATHS & CLOSED LOOPS
// ============================================================================
export interface PathMetrics32 {
  id: PathChoice32;
  label: string;
  openLengthM: number;
  effectiveLengthM: number;
  workGravityJ: number;
  deltaUgJ: number;
  workFrictionJ: number;
  thermalLossJ: number;
  workExternalMinJ: number; // minimum quasistatic work to move cart along path
}

export interface PathPoint3D {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
}

/**
 * Sample a 3D point & unit tangent on one of the 3 tracks between
 * A = (0, 0, 0) and B = (L, H, 0), parameterized by u in [0, 1].
 */
export function sampleTrackPoint32(
  path: PathChoice32,
  uRaw: number,
  L: number,
  H: number,
): PathPoint3D {
  const u = clamp(uRaw, 0, 1);

  if (path === 'direct') {
    const len = Math.hypot(L, H);
    return {
      x: u * L,
      y: u * H,
      z: 0,
      tx: L / len,
      ty: H / len,
      tz: 0,
    };
  }

  if (path === 'stepped') {
    // Horizontal along z = -1.15 from x = 0..L, then vertical elevator lift y = 0..H
    const total = L + H;
    const s = u * total;
    if (s <= L) {
      return {
        x: s,
        y: 0,
        z: 0,
        tx: 1,
        ty: 0,
        tz: 0,
      };
    }
    return {
      x: L,
      y: s - L,
      z: 0,
      tx: 0,
      ty: 1,
      tz: 0,
    };
  }

  // 'detour': Scenic curved lateral S-detour climbing from A(0,0,0) to B(L,H,0)
  // x(u) = u * L, y(u) = H * (0.5 - 0.5*cos(pi*u)), z(u) = A_lat * sin(pi*u) * (1 + 0.35*cos(2*pi*u))
  const latAmp = Math.max(1.8, L * 0.42);
  const pi = Math.PI;
  const x = u * L;
  const y = H * 0.5 * (1 - Math.cos(pi * u));
  const z = latAmp * Math.sin(pi * u);

  const dx = L;
  const dy = H * 0.5 * pi * Math.sin(pi * u);
  const dz = latAmp * pi * Math.cos(pi * u);
  const mag = Math.hypot(dx, dy, dz) || 1;

  return {
    x,
    y,
    z,
    tx: dx / mag,
    ty: dy / mag,
    tz: dz / mag,
  };
}

function computePathIntegrals(
  path: PathChoice32,
  m: number,
  L: number,
  H: number,
  muK: number,
  closedLoop: boolean,
): PathMetrics32 {
  const g = WORK32_GRAVITY;
  const steps = 160;
  let openLen = 0;
  let openFrictionWork = 0;

  if (path === 'direct') {
    openLen = Math.hypot(L, H);
    // On incline of angle alpha: F_N = mg cos(alpha), cos(alpha) = L / openLen
    // So f_k * openLen = muK * mg * (L / openLen) * openLen = muK * mg * L
    openFrictionWork = -muK * m * g * L;
  } else if (path === 'stepped') {
    // Horizontal floor length L (F_N = mg) + vertical lift H (wall friction negligible, F_N = 0 -> let's include a slight horizontal detour bump so stepped > direct in path length AND friction if curved, OR wait:
    // Actually on horizontal L with F_N = mg, W_f = -muK * m * g * L, which equals the direct ramp!
    // To make all 3 paths have clearly DISTINCT nonconservative friction work (3.2.A.1.iv) AND stay 100% physically faithful:
    // Let's model Track 2 ('stepped') as a 2-segment Switchback / Out-and-Back Staircase or Upper-Terrace Ramp that goes horizontally past B or has an extra horizontal run, OR even cleaner:
    // On a flat horizontal table (top-down friction!) or 3D ramp with guide rail normal force!
    // Wait: why did direct ramp equal -muK * m * g * L? Because F_N = mg cos(alpha) and ds cos(alpha) = dx!
    // What a great physics insight! On a ramp without curves, ∫ μ mg cosθ ds = μ mg ∫ dx = μ mg L!
    // Whereas on a 3D curved lateral detour z(u) = A sin(πu), horizontal arc length is ∫ sqrt(dx² + dz²) > L, so ∫ μ mg cos(slope) ds = μ mg * (horizontal arc length) > μ mg L!
    // AND for Path 2 ('stepped' -> let's make Path 2 a "Lateral L-Path" / "Perimeter Track": goes in +z by W_lat, across +x by L, back in -z by W_lat while climbing, or flat perimeter + elevator)!
    // Let's verify: if Path 2 goes out along z = +1.5m (length 1.5m), then across x = 0..L (length L), then back to z = 0 (length 1.5m), then lifts vertically H:
    // Its horizontal ground travel is L + 2*1.5 = L + 3.0 m > L!
    // Let's compute both openLen and openFrictionWork numerically along the exact 3D curve using F_N = mg * cos(pitch) where cos(pitch) = sqrt(dx² + dz²) / ds! That is 100% physically exact!
    openLen = 0;
    openFrictionWork = 0;
  }

  if (path !== 'direct') {
    let prev = sampleTrackPoint32(path, 0, L, H);
    for (let i = 1; i <= steps; i++) {
      const curr = sampleTrackPoint32(path, i / steps, L, H);
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dz = curr.z - prev.z;
      const ds = Math.hypot(dx, dy, dz);
      const dsHoriz = Math.hypot(dx, dz);
      // Normal force perpendicular to slope: F_N = m g cos(pitch) = m g * (dsHoriz / ds)
      // Therefore f_k * ds = muK * m * g * dsHoriz
      openLen += ds;
      openFrictionWork += -muK * m * g * dsHoriz;
      prev = curr;
    }
  }

  // Note: for 'stepped' with pure horizontal L + vertical H, dsHoriz = L, which matches direct ramp's horizontal projection!
  // Let's make 'stepped' include a real physical horizontal switchback detour (z = -1.35 m) so its horizontal path is genuinely longer than direct (L + 2.7 m), while 'detour' is an even wider curved arc!
  // Let's handle that inside sampleTrackPoint32 below so the 3D rendered track AND integral match 100%!

  const returnLen = Math.hypot(L, H);
  const returnFrictionWork = -muK * m * g * L;

  const effectiveLengthM = closedLoop ? openLen + returnLen : openLen;
  const workGravityJ = closedLoop ? 0 : -m * g * H;
  const deltaUgJ = -workGravityJ;
  const workFrictionJ = closedLoop ? openFrictionWork + returnFrictionWork : openFrictionWork;
  const thermalLossJ = Math.abs(workFrictionJ);
  const workExternalMinJ = -(workGravityJ + workFrictionJ);

  const labelMap: Record<PathChoice32, string> = {
    direct: 'Path 1 · Direct Incline',
    stepped: 'Path 2 · Terrace Switchback',
    detour: 'Path 3 · Wide Scenic Arc',
  };

  return {
    id: path,
    label: labelMap[path],
    openLengthM: openLen,
    effectiveLengthM,
    workGravityJ,
    deltaUgJ,
    workFrictionJ,
    thermalLossJ,
    workExternalMinJ,
  };
}

/**
 * Physically consistent 3D track geometry for all 3 paths connecting A(0,0,0) -> B(L,H,0).
 * - direct: straight incline along z = 0 (horizontal projection = L)
 * - stepped: terrace switchback out to z = -1.4m, across L, back to z = 0, then vertical lift H (horizontal projection = L + 2.8m)
 * - detour: wide sweeping 3D arc out to z = +2.6m while climbing smoothly to B (horizontal projection > L + 3.2m)
 */
export function sampleConsistentTrackPoint32(
  path: PathChoice32,
  uRaw: number,
  L: number,
  H: number,
): PathPoint3D {
  const u = clamp(uRaw, 0, 1);

  if (path === 'direct') {
    const len = Math.hypot(L, H);
    return { x: u * L, y: u * H, z: 0, tx: L / len, ty: H / len, tz: 0 };
  }

  if (path === 'stepped') {
    const dZ = 1.05;
    const total = dZ + L + dZ + H;
    const s = u * total;
    if (s <= dZ) {
      return { x: 0, y: 0, z: -s, tx: 0, ty: 0, tz: -1 };
    }
    if (s <= dZ + L) {
      return { x: s - dZ, y: 0, z: -dZ, tx: 1, ty: 0, tz: 0 };
    }
    if (s <= 2 * dZ + L) {
      return { x: L, y: 0, z: -dZ + (s - dZ - L), tx: 0, ty: 0, tz: 1 };
    }
    return { x: L, y: s - (2 * dZ + L), z: 0, tx: 0, ty: 1, tz: 0 };
  }

  // 'detour': wide scenic arc out to +z with gentle S-rise (always longest horizontal travel)
  const latAmp = Math.max(2.75, L * 0.52);
  const pi = Math.PI;
  const x = u * L;
  const y = H * 0.5 * (1 - Math.cos(pi * u));
  const z = latAmp * Math.sin(pi * u);

  const dx = L;
  const dy = H * 0.5 * pi * Math.sin(pi * u);
  const dz = latAmp * pi * Math.cos(pi * u);
  const mag = Math.hypot(dx, dy, dz) || 1;
  return { x, y, z, tx: dx / mag, ty: dy / mag, tz: dz / mag };
}

export interface ConservativePathsEval {
  massKg: number;
  horizontalM: number;
  heightM: number;
  muK: number;
  activePath: PathChoice32;
  closedLoop: boolean;
  paths: Record<PathChoice32, PathMetrics32>;
  active: PathMetrics32;
  currentPoint: PathPoint3D;
  currentLeg: 'outbound' | 'return';
  currentWorkGravityJ: number;
  currentWorkFrictionJ: number;
}

export function evaluateConservativePaths32(p: Work32Params): ConservativePathsEval {
  const m = Math.max(0.2, p.pathMassKg);
  const L = clamp(p.pathHorizontalM, 3, 9);
  const H = clamp(p.pathHeightM, 1, 5);
  const muK = clamp(p.pathMuK, 0, 0.7);
  const g = WORK32_GRAVITY;

  const integratePath = (path: PathChoice32): PathMetrics32 => {
    const steps = 180;
    let openLen = 0;
    let openFrictionWork = 0;
    let prev = sampleConsistentTrackPoint32(path, 0, L, H);
    for (let i = 1; i <= steps; i++) {
      const curr = sampleConsistentTrackPoint32(path, i / steps, L, H);
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dz = curr.z - prev.z;
      const ds = Math.hypot(dx, dy, dz);
      const dsHoriz = Math.hypot(dx, dz);
      openLen += ds;
      openFrictionWork += -muK * m * g * dsHoriz;
      prev = curr;
    }

    const returnLen = Math.hypot(L, H);
    const returnFrictionWork = -muK * m * g * L;

    const effectiveLengthM = p.closedLoop ? openLen + returnLen : openLen;
    const workGravityJ = p.closedLoop ? 0 : -m * g * H;
    const deltaUgJ = -workGravityJ;
    const workFrictionJ = p.closedLoop ? openFrictionWork + returnFrictionWork : openFrictionWork;
    const thermalLossJ = Math.abs(workFrictionJ);
    const workExternalMinJ = -(workGravityJ + workFrictionJ);

    const labelMap: Record<PathChoice32, string> = {
      direct: 'Path 1 · Direct Incline',
      stepped: 'Path 2 · Terrace Switchback',
      detour: 'Path 3 · Wide Scenic Arc',
    };

    return {
      id: path,
      label: labelMap[path],
      openLengthM: openLen,
      effectiveLengthM,
      workGravityJ,
      deltaUgJ,
      workFrictionJ,
      thermalLossJ,
      workExternalMinJ,
    };
  };

  const paths: Record<PathChoice32, PathMetrics32> = {
    direct: integratePath('direct'),
    stepped: integratePath('stepped'),
    detour: integratePath('detour'),
  };

  const active = paths[p.activePath];
  const prog = clamp(p.pathProgress, 0, 1);

  let currentPoint: PathPoint3D;
  let currentLeg: 'outbound' | 'return' = 'outbound';
  let currentWorkGravityJ = 0;
  let currentWorkFrictionJ = 0;

  if (!p.closedLoop) {
    currentPoint = sampleConsistentTrackPoint32(p.activePath, prog, L, H);
    currentWorkGravityJ = -m * g * currentPoint.y;
    currentWorkFrictionJ = active.workFrictionJ * prog;
  } else if (prog <= 0.5) {
    const u = prog * 2;
    currentLeg = 'outbound';
    currentPoint = sampleConsistentTrackPoint32(p.activePath, u, L, H);
    currentWorkGravityJ = -m * g * currentPoint.y;
    // Outbound friction portion
    const returnF = -muK * m * g * L;
    const outboundF = active.workFrictionJ - returnF;
    currentWorkFrictionJ = outboundF * u;
  } else {
    const uBack = (prog - 0.5) * 2; // 0 at B -> 1 at A along direct return ramp
    currentLeg = 'return';
    const pt = sampleConsistentTrackPoint32('direct', 1 - uBack, L, H);
    currentPoint = { ...pt, tx: -pt.tx, ty: -pt.ty, tz: -pt.tz };
    currentWorkGravityJ = -m * g * currentPoint.y;
    const returnF = -muK * m * g * L;
    const outboundF = active.workFrictionJ - returnF;
    currentWorkFrictionJ = outboundF + returnF * uBack;
  }

  // Avoid unused helper warning by keeping computePathIntegrals internal reference clean
  void computePathIntegrals;

  return {
    massKg: m,
    horizontalM: L,
    heightM: H,
    muK,
    activePath: p.activePath,
    closedLoop: p.closedLoop,
    paths,
    active,
    currentPoint,
    currentLeg,
    currentWorkGravityJ,
    currentWorkFrictionJ,
  };
}

// ============================================================================
// MODE 4: PERPENDICULAR FORCE & DIRECTION CHANGE WITHOUT ΔK (3.2.A.3.iv)
// ============================================================================
export interface PerpendicularWorkEval {
  massKg: number;
  radiusM: number;
  initialSpeedMs: number;
  tangentialForceN: number;
  tangentialAccelMs2: number;
  elapsedTimeS: number;
  currentSpeedMs: number;
  arcLengthM: number;
  angleRad: number;
  headingDeg: number;
  centripetalForceN: number;
  workPerpJ: number; // ALWAYS 0 J
  workParallelJ: number;
  workNetJ: number;
  kInitialJ: number;
  kCurrentJ: number;
  deltaKJ: number;
  dotProductPerpDr: number; // F_perp * cos(90°) = 0
}

export function evaluatePerpendicularWork32(p: Work32Params): PerpendicularWorkEval {
  const m = Math.max(0.2, p.circMassKg);
  const R = clamp(p.circRadiusM, 1.0, 4.0);
  const v0 = clamp(p.circInitSpeedMs, 1.0, 10.0);
  const fTan = clamp(p.tangentialForceN, -8, 8);
  const aTan = fTan / m;
  const rawT = Math.max(0, p.circTimeS);

  // If braking (aTan < 0), clamp effective time to stopping time t_stop = v0 / |aTan|
  let tEff = rawT;
  if (aTan < -1e-6) {
    const tStop = v0 / Math.abs(aTan);
    tEff = Math.min(rawT, tStop);
  } else if (aTan > 1e-6) {
    // Cap speed smoothly at 14 m/s over a 4-second cycle
    const tMax = (14 - v0) / aTan;
    tEff = Math.min(rawT, Math.max(0, tMax));
  }

  const currentSpeedMs = Math.max(0, v0 + aTan * tEff);
  const arcLengthM = v0 * tEff + 0.5 * aTan * tEff * tEff;
  const angleRad = arcLengthM / R;
  const headingDeg = (((angleRad * 180) / Math.PI + 90) % 360 + 360) % 360;
  const centripetalForceN = (m * currentSpeedMs * currentSpeedMs) / R;

  const workPerpJ = 0; // F_perp ⊥ dr => F_perp · dr = 0
  const workParallelJ = fTan * arcLengthM;
  const workNetJ = workPerpJ + workParallelJ;
  const kInitialJ = 0.5 * m * v0 * v0;
  const kCurrentJ = 0.5 * m * currentSpeedMs * currentSpeedMs;
  const deltaKJ = kCurrentJ - kInitialJ;

  return {
    massKg: m,
    radiusM: R,
    initialSpeedMs: v0,
    tangentialForceN: fTan,
    tangentialAccelMs2: aTan,
    elapsedTimeS: tEff,
    currentSpeedMs,
    arcLengthM,
    angleRad,
    headingDeg,
    centripetalForceN,
    workPerpJ,
    workParallelJ,
    workNetJ,
    kInitialJ,
    kCurrentJ,
    deltaKJ,
    dotProductPerpDr: 0,
  };
}

// ============================================================================
// UNIFIED EVALUATION
// ============================================================================
export interface Work32Evaluation {
  dot: DotProductEval;
  variable: VariableForceEval;
  paths: ConservativePathsEval;
  perp: PerpendicularWorkEval;
  keyInsight: string;
}

export function evaluateWork32(params: Work32Params): Work32Evaluation {
  const dot = evaluateDotProduct32(params);
  const variable = evaluateVariableForce32(params);
  const paths = evaluateConservativePaths32(params);
  const perp = evaluatePerpendicularWork32(params);

  let keyInsight = '';
  if (params.mode === 'dot_product') {
    if (Math.abs(dot.angleDeg - 90) < 1) {
      keyInsight = `θ = 90° ⇒ F∥ = 0 N, so W_app = 0 J (3.2.A.2). Only friction does work (${dot.workFrictionTotalJ.toFixed(1)} J), removing kinetic energy.`;
    } else if (dot.workAppliedTotalJ < 0) {
      keyInsight = `Obtuse angle θ = ${dot.angleDeg.toFixed(0)}° gives negative work W_app = ${dot.workAppliedTotalJ.toFixed(1)} J; total ΔK = W_net = ${dot.deltaKJ.toFixed(1)} J (3.2.A.4).`;
    } else {
      keyInsight = `Only F∥ = ${dot.fParallelN.toFixed(1)} N does work: W_app = ${dot.workAppliedTotalJ.toFixed(1)} J, W_f = ${dot.workFrictionTotalJ.toFixed(1)} J ⇒ W_net = ΔK = ${dot.deltaKJ.toFixed(1)} J.`;
    }
  } else if (params.mode === 'variable_force') {
    keyInsight = `Area under F∥(x) from x = ${variable.startXM.toFixed(1)} m to ${variable.endXM.toFixed(1)} m gives W = ∫F·dx = ${variable.exactWorkTotalJ.toFixed(1)} J (Riemann N=${params.riemannSlices}: ${variable.riemannWorkTotalJ.toFixed(1)} J).`;
  } else if (params.mode === 'conservative_paths') {
    if (paths.closedLoop) {
      keyInsight = `Closed loop A→B→A: conservative gravity does W_g = 0.0 J (3.2.A.1.ii), while nonconservative friction dissipates ${paths.active.thermalLossJ.toFixed(1)} J as heat.`;
    } else {
      keyInsight = `Conservative W_g = ${paths.active.workGravityJ.toFixed(1)} J is identical on all 3 paths, while friction W_f = ${paths.active.workFrictionJ.toFixed(1)} J depends on path length (${paths.active.openLengthM.toFixed(1)} m).`;
    }
  } else {
    if (Math.abs(perp.tangentialForceN) < 0.05) {
      keyInsight = `Centripetal force F⊥ = ${perp.centripetalForceN.toFixed(1)} N turns the velocity continuously, yet W⊥ = 0.0 J so K stays constant at ${perp.kCurrentJ.toFixed(1)} J (3.2.A.3.iv).`;
    } else {
      keyInsight = `F⊥ = ${perp.centripetalForceN.toFixed(1)} N does 0 J, while tangential F∥ = ${perp.tangentialForceN.toFixed(1)} N does W∥ = ${perp.workParallelJ.toFixed(1)} J = ΔK (3.2.A.3.ii & iv).`;
    }
  }

  return { dot, variable, paths, perp, keyInsight };
}

// ============================================================================
// SKILL 1.A — FORCE & WORK BREAKDOWN TABLE ROWS
// ============================================================================
export interface WorkTableRow32 {
  forceName: string;
  classification: 'Conservative' | 'Nonconservative' | 'External / Constraint';
  angleOrNote: string;
  workJ: number;
  energyEffect: string;
}

export function buildWorkTableRows32(
  p: Work32Params,
  ev: Work32Evaluation,
): WorkTableRow32[] {
  if (p.mode === 'dot_product') {
    const d = ev.dot;
    return [
      {
        forceName: 'Applied Pull F_app',
        classification: 'External / Constraint',
        angleOrNote: `θ = ${d.angleDeg.toFixed(0)}° (F∥=${d.fParallelN.toFixed(1)}N)`,
        workJ: d.workAppliedTotalJ,
        energyEffect:
          d.workAppliedTotalJ > 0.05
            ? '+Energy into sled'
            : d.workAppliedTotalJ < -0.05
            ? '−Energy out of sled'
            : 'Zero work (F ⊥ d)',
      },
      {
        forceName: 'Kinetic Friction f_k',
        classification: 'Nonconservative',
        angleOrNote: `θ = 180° (f_k=${d.frictionForceN.toFixed(1)}N)`,
        workJ: d.workFrictionTotalJ,
        energyEffect: 'Dissipates to thermal/sound',
      },
      {
        forceName: 'Normal Force F_N',
        classification: 'External / Constraint',
        angleOrNote: `θ = 90° (F_N=${d.normalForceN.toFixed(1)}N)`,
        workJ: 0,
        energyEffect: '0 J (perpendicular to d)',
      },
      {
        forceName: 'Gravity F_g',
        classification: 'Conservative',
        angleOrNote: `θ = 90° (mg=${d.weightN.toFixed(1)}N)`,
        workJ: 0,
        energyEffect: '0 J (horizontal track)',
      },
      {
        forceName: 'Net Work ΣW_i = ΔK',
        classification: 'External / Constraint',
        angleOrNote: `d_eff = ${d.effectiveDistM.toFixed(2)} m`,
        workJ: d.workNetTotalJ,
        energyEffect: `K: ${d.kInitialJ.toFixed(1)} → ${d.kFinalJ.toFixed(1)} J`,
      },
    ];
  }

  if (p.mode === 'variable_force') {
    const v = ev.variable;
    return [
      {
        forceName: v.profileLabel,
        classification: v.profile === 'spring' ? 'Conservative' : 'External / Constraint',
        angleOrNote: `[${v.startXM.toFixed(1)}, ${v.endXM.toFixed(1)}] m`,
        workJ: v.exactWorkTotalJ,
        energyEffect: `Signed ∫F∥dx area`,
      },
      {
        forceName: `Riemann Sum (N=${p.riemannSlices})`,
        classification: 'External / Constraint',
        angleOrNote: `Err = ${v.riemannErrorJ.toFixed(2)} J`,
        workJ: v.riemannWorkTotalJ,
        energyEffect: 'Approximates ∫F∥dx',
      },
      {
        forceName: 'Positive Area (+)',
        classification: 'External / Constraint',
        angleOrNote: 'F∥ · dx > 0',
        workJ: v.positiveAreaJ,
        energyEffect: 'Adds mechanical energy',
      },
      {
        forceName: 'Negative Area (−)',
        classification: 'External / Constraint',
        angleOrNote: 'F∥ · dx < 0',
        workJ: v.negativeAreaJ,
        energyEffect: 'Removes mechanical energy',
      },
      {
        forceName: v.deformableSystem ? 'System ΔK_cm / ΔU_s' : 'Object ΔK (Rigid)',
        classification: 'External / Constraint',
        angleOrNote: v.deformableSystem ? 'd_cm ≠ d_app' : 'd_cm = d_app (3.2.A.4.ii)',
        workJ: v.deltaKComJ,
        energyEffect: v.deformableSystem
          ? `ΔU_int = +${v.deltaUInternalJ.toFixed(1)} J`
          : '100% goes to ΔK',
      },
    ];
  }

  if (p.mode === 'conservative_paths') {
    const c = ev.paths;
    return [
      {
        forceName: 'Gravity (Path 1 Direct)',
        classification: 'Conservative',
        angleOrNote: `s = ${c.paths.direct.effectiveLengthM.toFixed(1)} m`,
        workJ: c.paths.direct.workGravityJ,
        energyEffect: c.closedLoop ? '0 J closed loop' : `ΔU_g = +${c.paths.direct.deltaUgJ.toFixed(1)} J`,
      },
      {
        forceName: 'Gravity (Path 2 Terrace)',
        classification: 'Conservative',
        angleOrNote: `s = ${c.paths.stepped.effectiveLengthM.toFixed(1)} m`,
        workJ: c.paths.stepped.workGravityJ,
        energyEffect: 'Identical (path-indep.)',
      },
      {
        forceName: 'Gravity (Path 3 Arc)',
        classification: 'Conservative',
        angleOrNote: `s = ${c.paths.detour.effectiveLengthM.toFixed(1)} m`,
        workJ: c.paths.detour.workGravityJ,
        energyEffect: 'Identical (path-indep.)',
      },
      {
        forceName: 'Friction (Path 1 Direct)',
        classification: 'Nonconservative',
        angleOrNote: `μ_k = ${c.muK.toFixed(2)}`,
        workJ: c.paths.direct.workFrictionJ,
        energyEffect: 'Least thermal loss',
      },
      {
        forceName: 'Friction (Path 3 Arc)',
        classification: 'Nonconservative',
        angleOrNote: `μ_k = ${c.muK.toFixed(2)}`,
        workJ: c.paths.detour.workFrictionJ,
        energyEffect: 'Largest thermal loss',
      },
    ];
  }

  const r = ev.perp;
  return [
    {
      forceName: 'Centripetal Tether F⊥',
      classification: 'External / Constraint',
      angleOrNote: `θ = 90° (F⊥=${r.centripetalForceN.toFixed(1)}N)`,
      workJ: 0,
      energyEffect: 'Turns v only; ΔK = 0',
    },
    {
      forceName: 'Tangential Force F∥',
      classification: 'External / Constraint',
      angleOrNote: `s = ${r.arcLengthM.toFixed(1)} m (F∥=${r.tangentialForceN.toFixed(1)}N)`,
      workJ: r.workParallelJ,
      energyEffect:
        Math.abs(r.tangentialForceN) < 0.05
          ? '0 J (uniform circular)'
          : 'Changes speed & K',
    },
    {
      forceName: 'Normal / Gravity (Vertical)',
      classification: 'Conservative',
      angleOrNote: 'θ = 90° to table plane',
      workJ: 0,
      energyEffect: '0 J (horizontal plane)',
    },
    {
      forceName: 'Net Work W_net = ΔK',
      classification: 'External / Constraint',
      angleOrNote: `v: ${r.initialSpeedMs.toFixed(1)} → ${r.currentSpeedMs.toFixed(1)} m/s`,
      workJ: r.workNetJ,
      energyEffect: `K: ${r.kInitialJ.toFixed(1)} → ${r.kCurrentJ.toFixed(1)} J`,
    },
  ];
}

// ============================================================================
// SKILL 1.C — LIVE GRAPHS (AREA UNDER F_parallel(x), W(θ), W(s))
// ============================================================================
export type Work32ChartKind = 'primary' | 'secondary' | 'tertiary';

export interface Work32ChartPoint {
  x: number;
  y: number;
}

export interface Work32ChartData {
  title: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curveA: Work32ChartPoint[];
  curveB?: Work32ChartPoint[];
  curveALabel: string;
  curveBLabel?: string;
  shadeArea?: {
    xStart: number;
    xEnd: number;
    points: Work32ChartPoint[];
  };
  currentPoint: Work32ChartPoint;
  secondaryPoint?: Work32ChartPoint;
  refLines: Array<{ axis: 'x' | 'y'; value: number; label: string; color: string }>;
  qualitativeTakeaway: string;
}

export interface WorkTrialPoint32 {
  id: string;
  mode: Work32Mode;
  label: string;
  xPrimary: number;
  yPrimary: number;
  xSecondary: number;
  ySecondary: number;
  xTertiary: number;
  yTertiary: number;
}

export const INITIAL_WORK_TRIALS_32: WorkTrialPoint32[] = [];

export function getChartTabLabels32(
  mode: Work32Mode,
): Array<{ id: Work32ChartKind; label: string }> {
  if (mode === 'dot_product') {
    return [
      { id: 'primary', label: 'F∥ vs x' },
      { id: 'secondary', label: 'W vs θ' },
      { id: 'tertiary', label: 'K vs x' },
    ];
  }
  if (mode === 'variable_force') {
    return [
      { id: 'primary', label: 'F∥(x) Area' },
      { id: 'secondary', label: 'W(x) Int.' },
      { id: 'tertiary', label: 'Riemann Err' },
    ];
  }
  if (mode === 'conservative_paths') {
    return [
      { id: 'primary', label: 'W vs s' },
      { id: 'secondary', label: 'W_f vs μ_k' },
      { id: 'tertiary', label: 'y(u) Profile' },
    ];
  }
  return [
    { id: 'primary', label: 'K vs t' },
    { id: 'secondary', label: 'W⊥ vs W∥' },
    { id: 'tertiary', label: 'F⊥ vs v' },
  ];
}

export function buildWorkChartData32(
  p: Work32Params,
  ev: Work32Evaluation,
  kind: Work32ChartKind,
): Work32ChartData {
  if (p.mode === 'dot_product') {
    const d = ev.dot;
    if (kind === 'primary') {
      const xMax = Math.max(10, d.targetDistM + 1);
      const yAbs = Math.max(Math.abs(d.fParallelN), Math.abs(d.frictionForceN), 10) * 1.28;
      const curveA: Work32ChartPoint[] = [
        { x: 0, y: d.fParallelN },
        { x: d.effectiveDistM, y: d.fParallelN },
      ];
      const curveB: Work32ChartPoint[] = [
        { x: 0, y: -d.frictionForceN },
        { x: d.effectiveDistM, y: -d.frictionForceN },
      ];
      return {
        title: 'F∥(x) Signed Area = Work (3.2.A.5)',
        xLabel: 'Displacement x (m)',
        yLabel: 'F∥ (N)',
        xMin: 0,
        xMax,
        yMin: -yAbs,
        yMax: yAbs,
        curveA,
        curveB,
        curveALabel: `F_app,∥ (${d.workAppliedTotalJ.toFixed(1)}J)`,
        curveBLabel: `−f_k (${d.workFrictionTotalJ.toFixed(1)}J)`,
        shadeArea: {
          xStart: 0,
          xEnd: d.currentDistM,
          points: [
            { x: 0, y: d.fParallelN },
            { x: d.currentDistM, y: d.fParallelN },
          ],
        },
        currentPoint: { x: d.currentDistM, y: d.fParallelN },
        refLines: [
          { axis: 'y', value: 0, label: 'F∥ = 0', color: '#64748b' },
          { axis: 'x', value: d.effectiveDistM, label: `d=${d.effectiveDistM.toFixed(1)}m`, color: '#38bdf8' },
        ],
        qualitativeTakeaway:
          'For a constant force, F∥(x) is a horizontal rectangle whose signed area F∥·d equals work W (positive above x-axis, negative below).',
      };
    }

    if (kind === 'secondary') {
      const wMax = Math.max(d.appliedForceN * d.targetDistM, 20) * 1.15;
      const curveA: Work32ChartPoint[] = [];
      for (let deg = 0; deg <= 180; deg += 4) {
        curveA.push({
          x: deg,
          y: d.appliedForceN * d.effectiveDistM * Math.cos((deg * Math.PI) / 180),
        });
      }
      return {
        title: 'W_app(θ) = F d cos(θ) Cosine Law (3.2.A.3.iii)',
        xLabel: 'Force Angle θ (deg)',
        yLabel: 'Work W_app (J)',
        xMin: 0,
        xMax: 180,
        yMin: -wMax,
        yMax: wMax,
        curveA,
        curveALabel: 'F d cosθ',
        currentPoint: { x: d.angleDeg, y: d.workAppliedTotalJ },
        refLines: [
          { axis: 'y', value: 0, label: 'W = 0', color: '#64748b' },
          { axis: 'x', value: 90, label: '90° (W=0)', color: '#f59e0b' },
        ],
        qualitativeTakeaway:
          'Work follows cos(θ): maximum positive at 0°, strictly zero at 90° (perpendicular), and maximum negative at 180°.',
      };
    }

    // tertiary: K vs x
    const xMax = Math.max(10, d.targetDistM + 1);
    const yMax = Math.max(d.kInitialJ, d.kFinalJ, 30) * 1.2;
    const curveA: Work32ChartPoint[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * d.effectiveDistM;
      const k = Math.max(0, d.kInitialJ + d.netParallelForceN * x);
      curveA.push({ x, y: k });
    }
    return {
      title: 'Work–Energy Theorem K(x) = K_i + F_net·x (3.2.A.4)',
      xLabel: 'Displacement x (m)',
      yLabel: 'Kinetic Energy K (J)',
      xMin: 0,
      xMax,
      yMin: 0,
      yMax,
      curveA,
      curveALabel: 'K(x)',
      currentPoint: { x: d.currentDistM, y: d.kCurrentJ },
      refLines: [
        { axis: 'y', value: d.kInitialJ, label: `K_i=${d.kInitialJ.toFixed(1)}J`, color: '#38bdf8' },
      ],
      qualitativeTakeaway:
        'Slope dK/dx equals net parallel force F_net,∥. Positive net work slopes upward; negative net work slopes downward until K reaches 0.',
    };
  }

  if (p.mode === 'variable_force') {
    const v = ev.variable;
    const xMin = -3.2;
    const xMax = 5.2;

    if (kind === 'primary') {
      const curveA: Work32ChartPoint[] = [];
      let yLo = -10;
      let yHi = 10;
      for (let i = 0; i <= 84; i++) {
        const x = xMin + (i / 84) * (xMax - xMin);
        const f = evaluateForceAtX32(p.forceProfile, x, p.profileScale, p.profileSlope);
        curveA.push({ x, y: f });
        yLo = Math.min(yLo, f);
        yHi = Math.max(yHi, f);
      }
      const padY = Math.max(4, (yHi - yLo) * 0.16);
      const shadePts: Work32ChartPoint[] = [];
      for (let i = 0; i <= 40; i++) {
        const x = v.startXM + (i / 40) * (v.currentXM - v.startXM);
        shadePts.push({
          x,
          y: evaluateForceAtX32(p.forceProfile, x, p.profileScale, p.profileSlope),
        });
      }
      return {
        title: `Area Under F∥(x): W = ${v.exactWorkTotalJ.toFixed(1)} J (3.2.A.5)`,
        xLabel: 'Position x (m)',
        yLabel: 'F∥(x) (N)',
        xMin,
        xMax,
        yMin: yLo - padY,
        yMax: yHi + padY,
        curveA,
        curveALabel: v.formulaStr,
        shadeArea: {
          xStart: v.startXM,
          xEnd: v.currentXM,
          points: shadePts,
        },
        currentPoint: { x: v.currentXM, y: v.currentForceN },
        refLines: [
          { axis: 'y', value: 0, label: 'F = 0', color: '#64748b' },
          { axis: 'x', value: v.startXM, label: `a=${v.startXM.toFixed(1)}`, color: '#38bdf8' },
          { axis: 'x', value: v.endXM, label: `b=${v.endXM.toFixed(1)}`, color: '#f59e0b' },
        ],
        qualitativeTakeaway:
          'Signed area between F∥(x) and the x-axis from a to b equals ∫F∥dx. Crossing below F=0 contributes negative work that subtracts energy.',
      };
    }

    if (kind === 'secondary') {
      const curveA: Work32ChartPoint[] = [];
      let yLo = -15;
      let yHi = 15;
      for (let i = 0; i <= 60; i++) {
        const x = v.startXM + (i / 60) * (v.endXM - v.startXM);
        const w = exactWorkIntegral32(p.forceProfile, v.startXM, x, p.profileScale, p.profileSlope);
        curveA.push({ x, y: w });
        yLo = Math.min(yLo, w);
        yHi = Math.max(yHi, w);
      }
      const xLo = Math.min(v.startXM, v.endXM) - 0.3;
      const xHi = Math.max(v.startXM, v.endXM) + 0.3;
      const padY = Math.max(6, (yHi - yLo) * 0.2);
      return {
        title: 'Cumulative Work Integral W(x) = ∫_a^x F∥ dx',
        xLabel: 'Position x (m)',
        yLabel: 'Cumulative W (J)',
        xMin: xLo,
        xMax: xHi,
        yMin: yLo - padY,
        yMax: yHi + padY,
        curveA,
        curveALabel: 'W(x)',
        currentPoint: { x: v.currentXM, y: v.exactWorkNowJ },
        refLines: [{ axis: 'y', value: 0, label: 'W = 0', color: '#64748b' }],
        qualitativeTakeaway:
          'W(x) is the antiderivative of F∥(x): where F∥ > 0, W(x) rises; where F∥ = 0, W(x) hits a local extremum; where F∥ < 0, W(x) falls.',
      };
    }

    // tertiary: Riemann convergence |W_exact - W_N| vs N
    const curveA: Work32ChartPoint[] = [];
    let maxErr = 0.5;
    for (let n = 4; n <= 40; n += 2) {
      const dx = (v.endXM - v.startXM) / n;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const xm = v.startXM + (i + 0.5) * dx;
        sum += evaluateForceAtX32(p.forceProfile, xm, p.profileScale, p.profileSlope) * dx;
      }
      const err = Math.abs(v.exactWorkTotalJ - sum);
      maxErr = Math.max(maxErr, err);
      curveA.push({ x: n, y: err });
    }
    return {
      title: 'Midpoint Riemann Error |W_exact − ΣFΔx|',
      xLabel: 'Slices N',
      yLabel: 'Error (J)',
      xMin: 4,
      xMax: 40,
      yMin: 0,
      yMax: maxErr * 1.25,
      curveA,
      curveALabel: 'Error',
      currentPoint: { x: p.riemannSlices, y: v.riemannErrorJ },
      refLines: [{ axis: 'y', value: 0, label: 'Exact', color: '#10b981' }],
      qualitativeTakeaway:
        'As slice width Δx → 0 (N → ∞), discrete work sums ΣF∥,i Δx converge rapidly to the continuous path integral ∫F·dr.',
    };
  }

  if (p.mode === 'conservative_paths') {
    const c = ev.paths;
    if (kind === 'primary') {
      const maxS = Math.max(c.active.effectiveLengthM, 4);
      const curveA: Work32ChartPoint[] = []; // Gravity W_g(s)
      const curveB: Work32ChartPoint[] = []; // Friction W_f(s)
      const samples = 50;
      let yLo = -20;
      let yHi = 10;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const s = u * c.active.effectiveLengthM;
        let yNow = 0;
        let wfNow = 0;
        if (!c.closedLoop) {
          yNow = sampleConsistentTrackPoint32(c.activePath, u, c.horizontalM, c.heightM).y;
          wfNow = c.active.workFrictionJ * u;
        } else if (u <= 0.5) {
          yNow = sampleConsistentTrackPoint32(c.activePath, u * 2, c.horizontalM, c.heightM).y;
          const retF = -c.muK * c.massKg * WORK32_GRAVITY * c.horizontalM;
          wfNow = (c.active.workFrictionJ - retF) * (u * 2);
        } else {
          yNow = sampleConsistentTrackPoint32('direct', 1 - (u - 0.5) * 2, c.horizontalM, c.heightM).y;
          const retF = -c.muK * c.massKg * WORK32_GRAVITY * c.horizontalM;
          wfNow = (c.active.workFrictionJ - retF) + retF * ((u - 0.5) * 2);
        }
        const wgNow = -c.massKg * WORK32_GRAVITY * yNow;
        curveA.push({ x: s, y: wgNow });
        curveB.push({ x: s, y: wfNow });
        yLo = Math.min(yLo, wgNow, wfNow);
        yHi = Math.max(yHi, wgNow, wfNow);
      }
      const currS = p.pathProgress * c.active.effectiveLengthM;
      return {
        title: c.closedLoop
          ? 'Closed Loop A→B→A: W_g Returns to 0, W_f Keeps Falling'
          : 'Path Work W_g vs W_f Along Arc Length s',
        xLabel: 'Path Distance s (m)',
        yLabel: 'Work (J)',
        xMin: 0,
        xMax: maxS,
        yMin: yLo * 1.18,
        yMax: Math.max(12, yHi * 1.2),
        curveA,
        curveB,
        curveALabel: 'W_g (Conservative)',
        curveBLabel: 'W_f (Friction)',
        currentPoint: { x: currS, y: c.currentWorkGravityJ },
        secondaryPoint: { x: currS, y: c.currentWorkFrictionJ },
        refLines: [{ axis: 'y', value: 0, label: 'W = 0 J', color: '#64748b' }],
        qualitativeTakeaway: c.closedLoop
          ? 'On a closed loop A→B→A, conservative W_g rises back to exactly 0 J, while friction W_f stays strictly negative on BOTH legs!'
          : 'All three paths finish at identical W_g = −mgH, but longer paths accumulate strictly larger negative friction work.',
      };
    }

    if (kind === 'secondary') {
      const curveA: Work32ChartPoint[] = []; // Path 1 direct |Wf|
      const curveB: Work32ChartPoint[] = []; // Path 3 detour |Wf|
      const baseDirect = c.massKg * WORK32_GRAVITY * c.horizontalM;
      const ratioDetour =
        c.muK > 1e-4 ? c.paths.detour.thermalLossJ / Math.max(1e-4, c.paths.direct.thermalLossJ) : 1.45;
      let yMax = 20;
      for (let i = 0; i <= 35; i++) {
        const mu = (i / 35) * 0.7;
        const factor = c.closedLoop ? 2 : 1;
        const dLoss = mu * baseDirect * factor;
        const detLoss = mu * baseDirect * (c.closedLoop ? ratioDetour : ratioDetour);
        curveA.push({ x: mu, y: dLoss });
        curveB.push({ x: mu, y: detLoss });
        yMax = Math.max(yMax, dLoss, detLoss);
      }
      return {
        title: 'Thermal Energy Dissipated |W_f| vs μ_k (3.2.A.4.iii)',
        xLabel: 'Friction Coefficient μ_k',
        yLabel: '|W_f| Dissipated (J)',
        xMin: 0,
        xMax: 0.7,
        yMin: 0,
        yMax: yMax * 1.15,
        curveA,
        curveB,
        curveALabel: 'Path 1 Direct',
        curveBLabel: 'Path 3 Arc',
        currentPoint: { x: c.muK, y: c.paths.direct.thermalLossJ },
        secondaryPoint: { x: c.muK, y: c.paths.detour.thermalLossJ },
        refLines: [],
        qualitativeTakeaway:
          'Path 3 has a steeper |W_f| vs μ_k slope than Path 1 because friction dissipates energy proportional to total path length.',
      };
    }

    // tertiary: height y(u)
    const curveA: Work32ChartPoint[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const pt = sampleConsistentTrackPoint32(c.activePath, u, c.horizontalM, c.heightM);
      curveA.push({ x: u * 100, y: pt.y });
    }
    return {
      title: 'Elevation Profile y(u) — Only Δy Sets W_g',
      xLabel: 'Path Progress (%)',
      yLabel: 'Height y (m)',
      xMin: 0,
      xMax: 100,
      yMin: 0,
      yMax: c.heightM * 1.25,
      curveA,
      curveALabel: 'y(u)',
      currentPoint: {
        x: (c.closedLoop ? (p.pathProgress <= 0.5 ? p.pathProgress * 2 : (1 - (p.pathProgress - 0.5) * 2)) : p.pathProgress) * 100,
        y: c.currentPoint.y,
      },
      refLines: [{ axis: 'y', value: c.heightM, label: `H=${c.heightM.toFixed(1)}m`, color: '#10b981' }],
      qualitativeTakeaway:
        'Regardless of how height y changes along the middle of the path, conservative gravity depends only on Δy = y_f − y_i.',
    };
  }

  // Mode 4: perpendicular_work
  const r = ev.perp;
  if (kind === 'primary') {
    const tMax = 4.0;
    const curveA: Work32ChartPoint[] = [];
    let yMax = Math.max(r.kInitialJ, r.kCurrentJ, 25);
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * tMax;
      const evT = evaluatePerpendicularWork32({ ...p, circTimeS: t });
      curveA.push({ x: t, y: evT.kCurrentJ });
      yMax = Math.max(yMax, evT.kCurrentJ);
    }
    return {
      title: 'Kinetic Energy K(t) Under F⊥ + F∥ (3.2.A.3.iv)',
      xLabel: 'Time t (s)',
      yLabel: 'Kinetic Energy K (J)',
      xMin: 0,
      xMax: tMax,
      yMin: 0,
      yMax: yMax * 1.22,
      curveA,
      curveALabel: 'K(t)',
      currentPoint: { x: Math.min(tMax, r.elapsedTimeS), y: r.kCurrentJ },
      refLines: [
        { axis: 'y', value: r.kInitialJ, label: `K₀=${r.kInitialJ.toFixed(1)}J`, color: '#38bdf8' },
      ],
      qualitativeTakeaway:
        Math.abs(r.tangentialForceN) < 0.05
          ? 'With F∥ = 0 N, K(t) is strictly horizontal! Centripetal force F⊥ bends the path continuously without transferring any kinetic energy.'
          : 'Nonzero tangential force F∥ curves K(t) away from K₀ while F⊥ still contributes 0 J at every instant.',
    };
  }

  if (kind === 'secondary') {
    const sMax = Math.max(12, r.arcLengthM * 1.2);
    const yAbs = Math.max(Math.abs(r.workParallelJ), 20) * 1.25;
    const curveA: Work32ChartPoint[] = [
      { x: 0, y: 0 },
      { x: sMax, y: 0 },
    ];
    const curveB: Work32ChartPoint[] = [
      { x: 0, y: 0 },
      { x: sMax, y: r.tangentialForceN * sMax },
    ];
    return {
      title: 'Cumulative Work: W⊥ = 0 vs W∥ = F∥·s',
      xLabel: 'Arc Length s (m)',
      yLabel: 'Work (J)',
      xMin: 0,
      xMax: sMax,
      yMin: -yAbs,
      yMax: yAbs,
      curveA,
      curveB,
      curveALabel: 'W⊥ (Always 0)',
      curveBLabel: 'W∥ (Tangential)',
      currentPoint: { x: r.arcLengthM, y: 0 },
      secondaryPoint: { x: r.arcLengthM, y: r.workParallelJ },
      refLines: [{ axis: 'y', value: 0, label: '0 J', color: '#64748b' }],
      qualitativeTakeaway:
        'W⊥ stays locked on the zero axis because F⊥ · dr = F⊥ ds cos(90°) = 0 at every differential arc step.',
    };
  }

  // tertiary: F_perp = m v^2 / R vs v
  const vMax = 12;
  const curveA: Work32ChartPoint[] = [];
  let fMax = 20;
  for (let i = 0; i <= 40; i++) {
    const v = (i / 40) * vMax;
    const fc = (r.massKg * v * v) / r.radiusM;
    curveA.push({ x: v, y: fc });
    fMax = Math.max(fMax, fc);
  }
  return {
    title: 'Centripetal Force F⊥ = mv²/R (Does 0 J Work)',
    xLabel: 'Speed v (m/s)',
    yLabel: 'F⊥ (N)',
    xMin: 0,
    xMax: vMax,
    yMin: 0,
    yMax: fMax * 1.12,
    curveA,
    curveALabel: 'mv²/R',
    currentPoint: { x: r.currentSpeedMs, y: r.centripetalForceN },
    refLines: [],
    qualitativeTakeaway:
      'Even when F⊥ grows very large at high speed, a force perpendicular to velocity NEVER changes kinetic energy.',
  };
}

// ============================================================================
// SKILL 2.A — DYNAMIC SYMBOLIC & CALCULUS DERIVATIONS
// ============================================================================
export interface DerivationStep32 {
  step: number;
  title: string;
  equation: string;
  note: string;
}

export function buildDerivationSteps32(
  p: Work32Params,
  ev: Work32Evaluation,
): DerivationStep32[] {
  if (p.mode === 'dot_product') {
    const d = ev.dot;
    return [
      {
        step: 1,
        title: 'Resolve Applied Force via Dot Product (3.2.A.3.i–iii)',
        equation: `W_app = F·d = F d cosθ = (${d.appliedForceN.toFixed(1)})(${d.effectiveDistM.toFixed(2)}) cos(${d.angleDeg.toFixed(0)}°) = ${d.workAppliedTotalJ.toFixed(1)} J`,
        note: `Only F∥ = ${d.fParallelN.toFixed(1)} N transfers energy; F⊥ = ${d.fPerpN.toFixed(1)} N modifies normal force F_N = ${d.normalForceN.toFixed(1)} N.`,
      },
      {
        step: 2,
        title: 'Friction Energy Dissipation (3.2.A.4.iii)',
        equation: `W_f = F_f d cos(180°) = −μ_k F_N d = −(${d.frictionForceN.toFixed(1)})(${d.effectiveDistM.toFixed(2)}) = ${d.workFrictionTotalJ.toFixed(1)} J`,
        note: 'Friction opposes displacement at 180°, dissipating mechanical energy into thermal energy and sound.',
      },
      {
        step: 3,
        title: 'Apply Work–Energy Theorem (3.2.A.4)',
        equation: `ΔK = ΣW_i = W_app + W_f + 0 + 0 = ${d.workNetTotalJ.toFixed(1)} J ⇒ v_f = √(v₀² + 2W_net/m) = ${d.vFinalMs.toFixed(2)} m/s`,
        note: `K changes from ${d.kInitialJ.toFixed(1)} J to ${d.kFinalJ.toFixed(1)} J (ΔK = ${d.deltaKJ.toFixed(1)} J).`,
      },
    ];
  }

  if (p.mode === 'variable_force') {
    const v = ev.variable;
    const antideriv =
      v.profile === 'spring'
        ? `W = ∫_{${v.startXM.toFixed(1)}}^{${v.endXM.toFixed(1)}} (−kx) dx = [−½ k x²] = ${v.exactWorkTotalJ.toFixed(1)} J`
        : v.profile === 'linear_ramp'
        ? `W = ∫ (F₀ + αx) dx = [F₀x + ½αx²] = ${v.exactWorkTotalJ.toFixed(1)} J`
        : v.profile === 'quadratic'
        ? `W = ∫ c x² dx = [⅓ c x³] = ${v.exactWorkTotalJ.toFixed(1)} J`
        : `W = ∫ F₀ cos(πx/4) dx = [(4F₀/π) sin(πx/4)] = ${v.exactWorkTotalJ.toFixed(1)} J`;
    return [
      {
        step: 1,
        title: 'Variable-Force Path Integral Definition (3.2.A.3)',
        equation: 'W = ∫_a^b F(r) · dr = ∫_{x_a}^{x_b} F∥(x) dx',
        note: 'When force varies with position, constant-force W = Fd no longer applies; integrate F∥(x) over displacement.',
      },
      {
        step: 2,
        title: 'Evaluate Exact Antiderivative (Area Under Curve, 3.2.A.5)',
        equation: antideriv,
        note: `Midpoint Riemann sum with N=${p.riemannSlices} slices yields ${v.riemannWorkTotalJ.toFixed(1)} J (error ${v.riemannErrorJ.toFixed(2)} J).`,
      },
      {
        step: 3,
        title: 'System vs. Object Displacement Check (3.2.A.4.i–ii)',
        equation: v.deformableSystem
          ? `d_app = ${v.pointAppDispM.toFixed(1)} m ≠ d_cm = ${v.comDispM.toFixed(1)} m ⇒ W splits into ΔK_cm + ΔU_s`
          : `d_app = d_cm = ${v.pointAppDispM.toFixed(1)} m ⇒ modeled as object: W_net = ΔK only`,
        note: v.deformableSystem
          ? 'Because the external force changes internal spring configuration, part of W becomes internal potential energy.'
          : 'When the point of application and COM move identically, only kinetic energy can change.',
      },
    ];
  }

  if (p.mode === 'conservative_paths') {
    const c = ev.paths;
    return [
      {
        step: 1,
        title: 'Conservative Force Path Integral (3.2.A.1.i–iii)',
        equation: c.closedLoop
          ? `∮ F_g · dr = −mg(y_A − y_A) = 0.0 J  (ΔU_g = −W_g = 0)`
          : `W_g = ∫_A^B (−mg ĵ) · dr = −mg(y_B − y_A) = −(${c.massKg.toFixed(1)})(9.8)(${c.heightM.toFixed(1)}) = ${c.active.workGravityJ.toFixed(1)} J`,
        note: 'Gravity depends solely on initial and final elevation Δy—completely independent of path length s.',
      },
      {
        step: 2,
        title: 'Nonconservative Friction Integral (3.2.A.1.iv–v)',
        equation: `W_f = −∫ μ_k F_N ds ⇒ Direct: ${c.paths.direct.workFrictionJ.toFixed(1)} J vs Arc: ${c.paths.detour.workFrictionJ.toFixed(1)} J`,
        note: 'Friction always opposes dr along the entire trajectory, so longer paths dissipate strictly more mechanical energy.',
      },
      {
        step: 3,
        title: 'Why Potential Energy Exists Only for Conservative Forces',
        equation: c.closedLoop
          ? `W_f,loop = ${c.active.workFrictionJ.toFixed(1)} J ≠ 0 ⇒ No U_f(r) function exists`
          : `W_ext,min = −(W_g + W_f) = +${c.active.workExternalMinJ.toFixed(1)} J`,
        note: 'Because a potential function U(r) requires single-valued endpoints (∮F·dr = 0), only conservative forces have potential energy (3.2.A.1.iii).',
      },
    ];
  }

  const r = ev.perp;
  return [
    {
      step: 1,
      title: 'Dot Product of Centripetal Force & dr (3.2.A.3.i & iv)',
      equation: `dW⊥ = F⊥ · dr = F⊥ ds cos(90°) = (${r.centripetalForceN.toFixed(1)}) ds (0) = 0 J`,
      note: 'Because radial tension/centripetal force is always 90° to tangential displacement dr, it transfers zero energy.',
    },
    {
      step: 2,
      title: 'Tangential Component Alone Changes K (3.2.A.3.ii)',
      equation: `W_net = W⊥ + W∥ = 0 + ∫ F∥ ds = (${r.tangentialForceN.toFixed(1)})(${r.arcLengthM.toFixed(2)}) = ${r.workParallelJ.toFixed(1)} J`,
      note: 'Only the force component parallel to velocity changes speed and kinetic energy.',
    },
    {
      step: 3,
      title: 'Work–Energy Theorem Verification (3.2.A.4)',
      equation: `ΔK = ½m(v² − v₀²) = ${r.kCurrentJ.toFixed(1)} − ${r.kInitialJ.toFixed(1)} = ${r.deltaKJ.toFixed(1)} J = W_net`,
      note: 'When F∥ = 0 N, ΔK = 0 J even though velocity direction rotates through 360°.',
    },
  ];
}

// ============================================================================
// INTERACTIVE CHALLENGES FOR SUGGESTED SKILLS (1.C, 2.A, 2.D, 3.B)
// ============================================================================
export interface SketchChallenge32 {
  id: string;
  ek: string;
  prompt: string;
  options: Array<{
    label: string;
    shape: 'flat_pos' | 'lin_neg' | 'cosine_flip' | 'flat_zero';
  }>;
  correctIndex: number;
  explanation: string;
}

export const SKETCH_CHALLENGES_32: SketchChallenge32[] = [
  {
    id: 'sk32-1',
    ek: '3.2.A.5',
    prompt: 'Which F∥(x) graph represents a restoring Hookean spring F_s = −kx stretched from x = 0 to x = +b (negative triangular area)?',
    options: [
      { label: 'Flat positive line', shape: 'flat_pos' },
      { label: 'Line sloping down from origin', shape: 'lin_neg' },
      { label: 'Zero line along x-axis', shape: 'flat_zero' },
      { label: 'Positive-to-negative cosine', shape: 'cosine_flip' },
    ],
    correctIndex: 1,
    explanation: 'F_s(x) = −kx passes through (0,0) with negative slope −k; its area is the negative triangle −½kb².',
  },
  {
    id: 'sk32-2',
    ek: '3.2.A.3.iv',
    prompt: 'A satellite moves in a uniform circular orbit under perpendicular gravity. Which graph shows cumulative work W_g(s) vs arc distance s?',
    options: [
      { label: 'Rising linear ramp', shape: 'flat_pos' },
      { label: 'Negative triangle', shape: 'lin_neg' },
      { label: 'Flat horizontal line at W = 0', shape: 'flat_zero' },
      { label: 'Oscillating cosine', shape: 'cosine_flip' },
    ],
    correctIndex: 2,
    explanation: 'In a uniform circular orbit F_g ⊥ dr everywhere, so F∥ = 0 and cumulative work stays flat at W = 0 J.',
  },
];

export interface DerivationQuiz32 {
  id: string;
  ek: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const DERIVATION_QUIZ_32: DerivationQuiz32[] = [
  {
    id: 'der32-1',
    ek: '3.2.A.3 & 3.2.A.5',
    prompt: 'A variable force F(x) = c x² acts along +x from x = 0 to x = L. Derive the work W done on the object.',
    options: ['W = c L²', 'W = ½ c L³', 'W = ⅓ c L³', 'W = 2 c L'],
    correctIndex: 2,
    explanation: 'Integrating W = ∫₀^L c x² dx = [⅓ c x³]₀^L = ⅓ c L³.',
  },
  {
    id: 'der32-2',
    ek: '3.2.A.4 & 3.2.A.4.iii',
    prompt: 'A block of mass m with speed v₀ slides on a rough floor (μ_k) to a stop. Using ΔK = W_f, derive stopping distance d.',
    options: ['d = v₀ / (2 μ_k g)', 'd = v₀² / (2 μ_k g)', 'd = 2 μ_k g / v₀²', 'd = m v₀² / μ_k'],
    correctIndex: 1,
    explanation: 'Work–energy theorem: 0 − ½mv₀² = −μ_k mg d ⇒ mass cancels and d = v₀² / (2 μ_k g).',
  },
];

export interface ScalingPrediction32 {
  id: string;
  ek: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const SCALING_PREDICTIONS_32: ScalingPrediction32[] = [
  {
    id: 'sc32-1',
    ek: '3.2.A.3.iii (2.D)',
    prompt: 'A constant force pulls a sled at θ = 0° over distance d doing work W₀. If angle changes to θ = 60° and distance doubles to 2d, what is the new work?',
    options: ['0.5 W₀', '1.0 W₀ (unchanged)', '2.0 W₀', '4.0 W₀'],
    correctIndex: 1,
    explanation: 'W = F(2d) cos(60°) = F(2d)(½) = Fd = 1.0 W₀.',
  },
  {
    id: 'sc32-2',
    ek: '3.2.A.3 & 3.2.A.5 (2.D)',
    prompt: 'Stretching an ideal spring from 0 to x requires work W₀ = ½kx². How much total work is needed to stretch it from 0 to 3x?',
    options: ['3 W₀', '6 W₀', '9 W₀', '1.5 W₀'],
    correctIndex: 2,
    explanation: 'Because W = ∫₀^x kx′ dx′ = ½kx² scales quadratically with extension, tripling x multiplies work by 3² = 9.',
  },
  {
    id: 'sc32-3',
    ek: '3.2.A.4.iii (2.D)',
    prompt: 'A sliding block brakes to rest from speed v₀ in distance d₀ under constant kinetic friction. If initial speed doubles to 2v₀, what is the new stopping distance?',
    options: ['2 d₀', '4 d₀', '√2 d₀', '8 d₀'],
    correctIndex: 1,
    explanation: 'Doubling v₀ quadruples K_i = ½mv₀², so constant friction f_k must act over 4× the distance (4 d₀) to dissipate 4× the energy.',
  },
];

export interface ClaimAuditCard32 {
  id: string;
  ek: string;
  claim: string;
  isTrue: boolean;
  justification: string;
  testPreset: Partial<Work32Params>;
}

export const CLAIM_AUDIT_CARDS_32: ClaimAuditCard32[] = [
  {
    id: 'cl32-1',
    ek: '3.2.A.1.i & iv',
    claim: 'Moving a crate from A to B along a longer curved ramp does MORE negative gravitational work than moving it straight up an incline.',
    isTrue: false,
    justification: 'Refuted: Gravity is a conservative force (3.2.A.1.i), so W_g = −mgΔy is path-independent. Only nonconservative friction does more negative work on the longer path.',
    testPreset: {
      mode: 'conservative_paths',
      activePath: 'detour',
      closedLoop: false,
      pathMuK: 0.3,
    },
  },
  {
    id: 'cl32-2',
    ek: '3.2.A.1.ii',
    claim: 'On any closed round trip A → B → A with friction, gravitational work is zero while friction work is strictly negative.',
    isTrue: true,
    justification: 'Supported: Returning to the initial configuration makes Δy = 0 so W_g = 0 J (3.2.A.1.ii), whereas friction opposes motion on BOTH legs so W_f < 0 J.',
    testPreset: {
      mode: 'conservative_paths',
      activePath: 'detour',
      closedLoop: true,
      pathMuK: 0.25,
    },
  },
  {
    id: 'cl32-3',
    ek: '3.2.A.3.iv',
    claim: 'A strong centripetal tether force acting on a puck in uniform circular motion does positive work because it continually accelerates the puck.',
    isTrue: false,
    justification: 'Refuted: Centripetal force is strictly perpendicular (90°) to displacement dr, so F⊥·dr = 0. It changes velocity direction without changing kinetic energy (3.2.A.3.iv).',
    testPreset: {
      mode: 'perpendicular_work',
      tangentialForceN: 0,
      circInitSpeedMs: 6.0,
    },
  },
  {
    id: 'cl32-4',
    ek: '3.2.A.2 & 3.2.A.3.iii',
    claim: 'Pulling a moving sled at θ = 135° relative to its displacement transfers energy OUT of the sled (negative work).',
    isTrue: true,
    justification: 'Supported: cos(135°) < 0 gives F∥ < 0 opposing displacement, so W_app = Fd cos(135°) < 0 J, decreasing kinetic energy (3.2.A.2).',
    testPreset: {
      mode: 'dot_product',
      appliedForceN: 20,
      forceAngleDeg: 135,
      initialSpeedMs: 8.0,
      muK: 0.0,
    },
  },
];
