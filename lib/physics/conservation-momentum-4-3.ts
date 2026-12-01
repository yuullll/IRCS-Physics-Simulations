/**
 * Pure Physics Engine & Pedagogical Builders for AP Physics C: Mechanics
 * Topic 4.3: Conservation of Linear Momentum (CED Pages 85–86)
 *
 * Learning Objective 4.3.A:
 *   Describe the behavior of a system using conservation of linear momentum.
 *   4.3.A.1.i:  v_cm = (Σ p_i) / (Σ m_i) = (Σ m_i v_i) / (Σ m_i)
 *   4.3.A.1.ii: v_cm is constant in the absence of a net external force.
 *   4.3.A.2:    Total momentum of a system is the sum of constituent momenta.
 *   4.3.A.3.i:  Equal-and-opposite impulses between interacting objects (Newton's 3rd law).
 *   4.3.A.3.ii: A system may be selected so its total momentum is constant.
 *   4.3.A.3.iii: If system momentum changes, that change equals impulse J = Δp on the system.
 *   4.3.A.4:    Conservation applies immediately before and after collisions or explosions.
 *
 * Learning Objective 4.3.B:
 *   Describe how the selection of a system determines whether its momentum changes.
 *   4.3.B.1: Momentum is conserved in all interactions.
 *   4.3.B.2: If F_net,ext = 0 on the selected system, total momentum is constant.
 *   4.3.B.3: If F_net,ext ≠ 0, momentum transfers between system and environment.
 *
 * Boundary Statement:
 *   Quantitative analysis in 1D and 2D; 3D collisions analyzed qualitatively.
 *
 * Suggested Skills: 1.B, 1.A, 2.C, 3.A, 3.B
 */

export type Conservation43Mode =
  | 'collision_1d'
  | 'system_boundary'
  | 'explosion_recoil'
  | 'collision_2d';

export type SelectedSystem43 =
  | 'cart1_only'
  | 'cart2_only'
  | 'both_carts'
  | 'carts_plus_env';

export type ExplosionPresetKind =
  | 'recoil_rest'
  | 'moving_split'
  | 'burst_2d_3body';

export type Conservation43ChartKind = 'primary' | 'secondary' | 'tertiary';

export interface Conservation43Params {
  mode: Conservation43Mode;

  // Mode 1: 1D Collisions & Center-of-Mass Invariance
  m1Kg: number;
  v1iMs: number;
  m2Kg: number;
  v2iMs: number;
  restitution: number;
  simTimeS: number;

  // Mode 2: System Selection & Boundary Audit (LO 4.3.B)
  selectedSystem: SelectedSystem43;
  sysM1Kg: number;
  sysV1iMs: number;
  sysM2Kg: number;
  sysV2iMs: number;
  sysRestitution: number;
  externalForceN: number;
  sysTimeS: number;

  // Mode 3: Explosions & Multi-Body Recoil (4.3.A.1, 4.3.A.4)
  explosionKind: ExplosionPresetKind;
  expM1Kg: number;
  expM2Kg: number;
  expM3Kg: number;
  expInitVelMs: number;
  expKickSpeedMs: number;
  expAngle1Deg: number;
  expAngle2Deg: number;
  expTimeS: number;

  // Mode 4: 2D Glancing Collision & 3D Qualitative Boundary
  c2dM1Kg: number;
  c2dM2Kg: number;
  c2dV1iMs: number;
  c2dScatterDeg: number;
  c2dV1fFrac: number;
  show3DQualitative: boolean;
  c2dTimeS: number;

  // Visual Overlays
  showVectors: boolean;
  showComBeacon: boolean;
  showBoundaryBox: boolean;
}

export const DEFAULT_CONSERVATION_43_PARAMS: Conservation43Params = {
  mode: 'collision_1d',

  m1Kg: 2.0,
  v1iMs: 6.0,
  m2Kg: 4.0,
  v2iMs: 0.0,
  restitution: 1.0,
  simTimeS: 2.1,

  selectedSystem: 'both_carts',
  sysM1Kg: 2.0,
  sysV1iMs: 5.0,
  sysM2Kg: 3.0,
  sysV2iMs: -1.0,
  sysRestitution: 0.5,
  externalForceN: 0.0,
  sysTimeS: 2.1,

  explosionKind: 'recoil_rest',
  expM1Kg: 2.0,
  expM2Kg: 4.0,
  expM3Kg: 2.0,
  expInitVelMs: 0.0,
  expKickSpeedMs: 6.0,
  expAngle1Deg: 35,
  expAngle2Deg: 145,
  expTimeS: 1.9,

  c2dM1Kg: 2.0,
  c2dM2Kg: 2.0,
  c2dV1iMs: 8.0,
  c2dScatterDeg: 35,
  c2dV1fFrac: 0.72,
  show3DQualitative: false,
  c2dTimeS: 2.0,

  showVectors: true,
  showComBeacon: true,
  showBoundaryBox: true,
};

export function clamp(val: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, val));
}

export const TOTAL_WINDOW_43_S = 3.0;
export const COLLISION_START_S = 1.18;
export const COLLISION_END_S = 1.42;
export const COLLISION_MID_S = 1.3;
export const EXPLOSION_SPLIT_S = 1.0;
export const C2D_IMPACT_S = 1.2;
export const C2D_TOTAL_S = 2.8;

/**
 * Exact integral of smooth transition frac(t) from COLLISION_MID_S to t.
 * frac(u) = 0.5*(1 - cos(pi*u)) on [0,1].
 */
function evalSmoothStepFraction(t: number): number {
  if (t <= COLLISION_START_S) return 0;
  if (t >= COLLISION_END_S) return 1;
  const u = (t - COLLISION_START_S) / (COLLISION_END_S - COLLISION_START_S);
  return 0.5 * (1 - Math.cos(Math.PI * u));
}

function evalSmoothStepIntegralFromStart(t: number): number {
  const dt = COLLISION_END_S - COLLISION_START_S;
  if (t <= COLLISION_START_S) return 0;
  if (t >= COLLISION_END_S) {
    return 0.5 * dt + (t - COLLISION_END_S);
  }
  const u = (t - COLLISION_START_S) / dt;
  return dt * (0.5 * u - Math.sin(Math.PI * u) / (2 * Math.PI));
}

function integrateVelocityOffsetFromMid(vInit: number, vFinal: number, t: number): number {
  const midVal = evalSmoothStepIntegralFromStart(COLLISION_MID_S);
  const tVal = evalSmoothStepIntegralFromStart(t);
  return vInit * (t - COLLISION_MID_S) + (vFinal - vInit) * (tVal - midVal);
}

export interface Collision1DSolution {
  m1Kg: number;
  m2Kg: number;
  totalMassKg: number;
  v1iMs: number;
  v2iMs: number;
  v1fMs: number;
  v2fMs: number;
  v1NowMs: number;
  v2NowMs: number;
  p1iKgMs: number;
  p2iKgMs: number;
  p1fKgMs: number;
  p2fKgMs: number;
  p1NowKgMs: number;
  p2NowKgMs: number;
  pSysKgMs: number;
  vCmMs: number;
  j2on1Ns: number;
  j1on2Ns: number;
  f2on1NowN: number;
  f1on2NowN: number;
  isColliding: boolean;
  x1M: number;
  x2M: number;
  xCmM: number;
  kInitialJ: number;
  kFinalJ: number;
  deltaKJ: number;
}

export function solveCollision1D(
  m1Kg: number,
  v1iMs: number,
  m2Kg: number,
  v2iMs: number,
  restitution: number,
  simTimeS: number,
): Collision1DSolution {
  const m1 = Math.max(0.1, m1Kg);
  const m2 = Math.max(0.1, m2Kg);
  const M = m1 + m2;
  const e = clamp(restitution, 0, 1);
  const t = clamp(simTimeS, 0, TOTAL_WINDOW_43_S);

  const p1iKgMs = m1 * v1iMs;
  const p2iKgMs = m2 * v2iMs;
  const pSysKgMs = p1iKgMs + p2iKgMs;
  const vCmMs = pSysKgMs / M;

  const v1fMs = (pSysKgMs + m2 * e * (v2iMs - v1iMs)) / M;
  const v2fMs = (pSysKgMs + m1 * e * (v1iMs - v2iMs)) / M;

  const p1fKgMs = m1 * v1fMs;
  const p2fKgMs = m2 * v2fMs;

  const frac = evalSmoothStepFraction(t);
  const v1NowMs = v1iMs + (v1fMs - v1iMs) * frac;
  const v2NowMs = v2iMs + (v2fMs - v2iMs) * frac;
  const p1NowKgMs = m1 * v1NowMs;
  const p2NowKgMs = m2 * v2NowMs;

  const j2on1Ns = p1fKgMs - p1iKgMs;
  const j1on2Ns = p2fKgMs - p2iKgMs;

  const dtImpact = COLLISION_END_S - COLLISION_START_S;
  const isColliding = t > COLLISION_START_S && t < COLLISION_END_S;
  let f2on1NowN = 0;
  if (isColliding) {
    const u = (t - COLLISION_START_S) / dtImpact;
    f2on1NowN = j2on1Ns * (Math.PI / (2 * dtImpact)) * Math.sin(Math.PI * u);
  }
  const f1on2NowN = -f2on1NowN;

  // Cart physical separation at impact midpoint
  const halfGap = 0.55;
  const x1M = -halfGap + integrateVelocityOffsetFromMid(v1iMs, v1fMs, t) * 0.42;
  const x2M = halfGap + integrateVelocityOffsetFromMid(v2iMs, v2fMs, t) * 0.42;
  const xCmM = (m1 * x1M + m2 * x2M) / M;

  const kInitialJ = 0.5 * m1 * v1iMs * v1iMs + 0.5 * m2 * v2iMs * v2iMs;
  const kFinalJ = 0.5 * m1 * v1fMs * v1fMs + 0.5 * m2 * v2fMs * v2fMs;

  return {
    m1Kg: m1,
    m2Kg: m2,
    totalMassKg: M,
    v1iMs,
    v2iMs,
    v1fMs,
    v2fMs,
    v1NowMs,
    v2NowMs,
    p1iKgMs,
    p2iKgMs,
    p1fKgMs,
    p2fKgMs,
    p1NowKgMs,
    p2NowKgMs,
    pSysKgMs,
    vCmMs,
    j2on1Ns,
    j1on2Ns,
    f2on1NowN,
    f1on2NowN,
    isColliding,
    x1M,
    x2M,
    xCmM,
    kInitialJ,
    kFinalJ,
    deltaKJ: kFinalJ - kInitialJ,
  };
}

export interface SystemBoundarySolution {
  selectedSystem: SelectedSystem43;
  systemLabel: string;
  m1Kg: number;
  m2Kg: number;
  externalForceN: number;
  p1i: number;
  p2i: number;
  p1Now: number;
  p2Now: number;
  pPair0: number;
  pPairNow: number;
  pEnvNow: number;
  pUnivNow: number;
  pSys0: number;
  pSysNow: number;
  deltaPSys: number;
  jExtOnSysNs: number;
  isConserved: boolean;
  transferNote: string;
  vCmNowMs: number;
  x1M: number;
  x2M: number;
  xCmM: number;
  isColliding: boolean;
}

export function solveSystemBoundary(
  selectedSystem: SelectedSystem43,
  m1Kg: number,
  v1iMs: number,
  m2Kg: number,
  v2iMs: number,
  restitution: number,
  externalForceN: number,
  sysTimeS: number,
): SystemBoundarySolution {
  const m1 = Math.max(0.1, m1Kg);
  const m2 = Math.max(0.1, m2Kg);
  const M = m1 + m2;
  const t = clamp(sysTimeS, 0, TOTAL_WINDOW_43_S);

  // Underlying collision solution (internal interaction)
  const coll = solveCollision1D(m1, v1iMs, m2, v2iMs, restitution, t);

  // External net force accelerates the 2-cart pair uniformly (preserving internal collision timing)
  const aExt = externalForceN / M;
  const p1i = coll.p1iKgMs;
  const p2i = coll.p2iKgMs;
  const p1Now = coll.p1NowKgMs + m1 * aExt * t;
  const p2Now = coll.p2NowKgMs + m2 * aExt * t;
  const pPair0 = p1i + p2i;
  const pPairNow = p1Now + p2Now; // === pPair0 + externalForceN * t
  const pEnvNow = -externalForceN * t;
  const pUnivNow = pPairNow + pEnvNow; // === pPair0 always (4.3.B.1)

  const extDisp = 0.5 * aExt * (t * t - COLLISION_MID_S * COLLISION_MID_S) * 0.42;
  const x1M = coll.x1M + extDisp;
  const x2M = coll.x2M + extDisp;
  const xCmM = (m1 * x1M + m2 * x2M) / M;

  let systemLabel = '{Cart 1 + Cart 2}';
  let pSys0 = pPair0;
  let pSysNow = pPairNow;
  let isConserved = Math.abs(externalForceN) < 1e-6;
  let transferNote = 'F_net,ext = 0 ⇒ Internal collision forces cancel inside boundary.';

  if (selectedSystem === 'cart1_only') {
    systemLabel = '{Cart 1 Only}';
    pSys0 = p1i;
    pSysNow = p1Now;
    isConserved = Math.abs(pSysNow - pSys0) < 1e-4 && Math.abs(coll.j2on1Ns) < 1e-4;
    transferNote = 'Cart 2 exerts an external impulse across Cart 1’s boundary during impact.';
  } else if (selectedSystem === 'cart2_only') {
    systemLabel = '{Cart 2 Only}';
    pSys0 = p2i;
    pSysNow = p2Now;
    isConserved = Math.abs(pSysNow - pSys0) < 1e-4 && Math.abs(coll.j1on2Ns) < 1e-4;
    transferNote = 'Cart 1 exerts an external impulse across Cart 2’s boundary during impact.';
  } else if (selectedSystem === 'both_carts') {
    systemLabel = '{Cart 1 + Cart 2}';
    pSys0 = pPair0;
    pSysNow = pPairNow;
    isConserved = Math.abs(externalForceN) < 1e-6;
    transferNote = isConserved
      ? 'Closed 2-cart system: internal forces cancel, so Δp_sys = 0!'
      : `External force ${externalForceN.toFixed(1)} N transfers Δp = ${(externalForceN * t).toFixed(1)} across boundary.`;
  } else {
    systemLabel = '{Carts + Environment}';
    pSys0 = pPair0;
    pSysNow = pUnivNow;
    isConserved = true;
    transferNote = 'Universal system includes environment recoil p_env = −∫F_ext dt ⇒ Δp_total = 0!';
  }

  const deltaPSys = pSysNow - pSys0;

  return {
    selectedSystem,
    systemLabel,
    m1Kg: m1,
    m2Kg: m2,
    externalForceN,
    p1i,
    p2i,
    p1Now,
    p2Now,
    pPair0,
    pPairNow,
    pEnvNow,
    pUnivNow,
    pSys0,
    pSysNow,
    deltaPSys,
    jExtOnSysNs: deltaPSys,
    isConserved,
    transferNote,
    vCmNowMs: pPairNow / M,
    x1M,
    x2M,
    xCmM,
    isColliding: coll.isColliding,
  };
}

export interface ExplosionBodyState {
  massKg: number;
  vxMs: number;
  vyMs: number;
  px: number;
  py: number;
  xM: number;
  yM: number;
}

export interface ExplosionRecoilSolution {
  kind: ExplosionPresetKind;
  is3Body2D: boolean;
  hasSplit: boolean;
  totalMassKg: number;
  v0Ms: number;
  pSysX0: number;
  pSysY0: number;
  pSysXNow: number;
  pSysYNow: number;
  vCmXMs: number;
  vCmYMs: number;
  xCmM: number;
  yCmM: number;
  kBeforeJ: number;
  kAfterJ: number;
  deltaKJ: number;
  bodies: ExplosionBodyState[];
}

export function solveExplosionRecoil(
  kind: ExplosionPresetKind,
  expM1Kg: number,
  expM2Kg: number,
  expM3Kg: number,
  expInitVelMs: number,
  expKickSpeedMs: number,
  expAngle1Deg: number,
  expAngle2Deg: number,
  expTimeS: number,
): ExplosionRecoilSolution {
  const m1 = Math.max(0.2, expM1Kg);
  const m2 = Math.max(0.2, expM2Kg);
  const m3 = Math.max(0.2, expM3Kg);
  const v0 = expInitVelMs;
  const kick = Math.max(0.5, expKickSpeedMs);
  const t = clamp(expTimeS, 0, TOTAL_WINDOW_43_S);
  const hasSplit = t >= EXPLOSION_SPLIT_S;
  const dtPost = Math.max(0, t - EXPLOSION_SPLIT_S);
  const tFromCenter = t - EXPLOSION_SPLIT_S;

  const is3Body2D = kind === 'burst_2d_3body';
  const totalMassKg = is3Body2D ? m1 + m2 + m3 : m1 + m2;
  const pSysX0 = totalMassKg * v0;
  const pSysY0 = 0;

  let v1x = v0;
  let v1y = 0;
  let v2x = v0;
  let v2y = 0;
  let v3x = v0;
  let v3y = 0;

  if (!is3Body2D) {
    // 1D split conserving total momentum: m1*v1f + m2*v2f = (m1 + m2)*v0
    v1x = v0 - (m2 / (m1 + m2)) * kick;
    v2x = v0 + (m1 / (m1 + m2)) * kick;
  } else {
    const r1 = (expAngle1Deg * Math.PI) / 180;
    const r2 = (expAngle2Deg * Math.PI) / 180;
    v1x = v0 + kick * Math.cos(r1);
    v1y = kick * Math.sin(r1);
    v2x = v0 + kick * 0.85 * Math.cos(r2);
    v2y = kick * 0.85 * Math.sin(r2);
    // Solve Fragment 3 from exact 2D conservation: Σ p_i = (M*v0, 0)
    v3x = (pSysX0 - m1 * v1x - m2 * v2x) / m3;
    v3y = (pSysY0 - m1 * v1y - m2 * v2y) / m3;
  }

  const curV1x = hasSplit ? v1x : v0;
  const curV1y = hasSplit ? v1y : 0;
  const curV2x = hasSplit ? v2x : v0;
  const curV2y = hasSplit ? v2y : 0;
  const curV3x = hasSplit ? v3x : v0;
  const curV3y = hasSplit ? v3y : 0;

  const basePreX = v0 * Math.min(tFromCenter, 0) * 0.42;
  const sepScale = 0.42;
  const bodies: ExplosionBodyState[] = [
    {
      massKg: m1,
      vxMs: curV1x,
      vyMs: curV1y,
      px: m1 * curV1x,
      py: m1 * curV1y,
      xM: (hasSplit ? -0.35 + v1x * dtPost * sepScale : -0.35 + basePreX),
      yM: hasSplit ? v1y * dtPost * sepScale : 0,
    },
    {
      massKg: m2,
      vxMs: curV2x,
      vyMs: curV2y,
      px: m2 * curV2x,
      py: m2 * curV2y,
      xM: (hasSplit ? 0.35 + v2x * dtPost * sepScale : 0.35 + basePreX),
      yM: hasSplit ? v2y * dtPost * sepScale : 0,
    },
  ];

  if (is3Body2D) {
    bodies.push({
      massKg: m3,
      vxMs: curV3x,
      vyMs: curV3y,
      px: m3 * curV3x,
      py: m3 * curV3y,
      xM: hasSplit ? v3x * dtPost * sepScale : basePreX,
      yM: hasSplit ? v3y * dtPost * sepScale : 0,
    });
  }

  const pSysXNow = bodies.reduce((acc, b) => acc + b.px, 0);
  const pSysYNow = bodies.reduce((acc, b) => acc + b.py, 0);
  const xCmM = bodies.reduce((acc, b) => acc + b.massKg * b.xM, 0) / totalMassKg;
  const yCmM = bodies.reduce((acc, b) => acc + b.massKg * b.yM, 0) / totalMassKg;

  const kBeforeJ = 0.5 * totalMassKg * v0 * v0;
  const kAfterJ =
    0.5 * m1 * (v1x * v1x + v1y * v1y) +
    0.5 * m2 * (v2x * v2x + v2y * v2y) +
    (is3Body2D ? 0.5 * m3 * (v3x * v3x + v3y * v3y) : 0);

  return {
    kind,
    is3Body2D,
    hasSplit,
    totalMassKg,
    v0Ms: v0,
    pSysX0,
    pSysY0,
    pSysXNow,
    pSysYNow,
    vCmXMs: pSysXNow / totalMassKg,
    vCmYMs: pSysYNow / totalMassKg,
    xCmM,
    yCmM,
    kBeforeJ,
    kAfterJ,
    deltaKJ: kAfterJ - kBeforeJ,
    bodies,
  };
}

export interface Collision2DSolution {
  m1Kg: number;
  m2Kg: number;
  v1iMs: number;
  v1fMs: number;
  v2fMs: number;
  theta1Deg: number;
  theta2Deg: number;
  p1ix: number;
  p1iy: number;
  p1fx: number;
  p1fy: number;
  p1fz: number;
  p2fx: number;
  p2fy: number;
  p2fz: number;
  v1fx: number;
  v1fy: number;
  v2fx: number;
  v2fy: number;
  pSysXBefore: number;
  pSysYBefore: number;
  pSysXAfter: number;
  pSysYAfter: number;
  pSysZAfter: number;
  vCmXMs: number;
  vCmYMs: number;
  hasImpacted: boolean;
  p1Pos: { x: number; y: number; z: number };
  p2Pos: { x: number; y: number; z: number };
  cmPos: { x: number; y: number; z: number };
  kBeforeJ: number;
  kAfterJ: number;
}

export function solveCollision2D(
  c2dM1Kg: number,
  c2dM2Kg: number,
  c2dV1iMs: number,
  c2dScatterDeg: number,
  c2dV1fFrac: number,
  show3DQualitative: boolean,
  c2dTimeS: number,
): Collision2DSolution {
  const m1 = Math.max(0.2, c2dM1Kg);
  const m2 = Math.max(0.2, c2dM2Kg);
  const v1i = Math.max(0.5, c2dV1iMs);
  const theta1Deg = clamp(c2dScatterDeg, 5, 80);
  const theta1Rad = (theta1Deg * Math.PI) / 180;
  const v1f = v1i * clamp(c2dV1fFrac, 0.15, 0.95);
  const t = clamp(c2dTimeS, 0, C2D_TOTAL_S);
  const hasImpacted = t >= C2D_IMPACT_S;

  const p1ix = m1 * v1i;
  const p1iy = 0;

  const v1fx = v1f * Math.cos(theta1Rad);
  const v1fy = v1f * Math.sin(theta1Rad);
  const p1fx = m1 * v1fx;
  const p1fy = m1 * v1fy;

  // Solve Puck 2 exactly from 2D momentum conservation: p1f + p2f = p1i
  const p2fx = p1ix - p1fx;
  const p2fy = p1iy - p1fy;
  const v2fx = p2fx / m2;
  const v2fy = p2fy / m2;
  const v2fMs = Math.hypot(v2fx, v2fy);
  const theta2Deg = (Math.atan2(v2fy, v2fx) * 180) / Math.PI;

  const p1fz = show3DQualitative ? 0.25 * p1ix : 0;
  const p2fz = -p1fz;

  const pSysXBefore = p1ix;
  const pSysYBefore = 0;
  const pSysXAfter = p1fx + p2fx;
  const pSysYAfter = p1fy + p2fy;
  const pSysZAfter = p1fz + p2fz;

  const vCmXMs = p1ix / (m1 + m2);
  const vCmYMs = 0;

  const dtFromImpact = t - C2D_IMPACT_S;
  const posScale = 0.34;
  const p1Pos = !hasImpacted
    ? { x: v1i * dtFromImpact * posScale, y: 0, z: 0 }
    : {
        x: v1fx * dtFromImpact * posScale,
        y: v1fy * dtFromImpact * posScale,
        z: show3DQualitative ? (p1fz / m1) * dtFromImpact * posScale : 0,
      };
  const p2Pos = !hasImpacted
    ? { x: 0.36, y: 0, z: 0 }
    : {
        x: 0.36 + v2fx * dtFromImpact * posScale,
        y: v2fy * dtFromImpact * posScale,
        z: show3DQualitative ? (p2fz / m2) * dtFromImpact * posScale : 0,
      };

  const cmPos = {
    x: (m1 * p1Pos.x + m2 * p2Pos.x) / (m1 + m2),
    y: (m1 * p1Pos.y + m2 * p2Pos.y) / (m1 + m2),
    z: (m1 * p1Pos.z + m2 * p2Pos.z) / (m1 + m2),
  };

  const kBeforeJ = 0.5 * m1 * v1i * v1i;
  const kAfterJ = 0.5 * m1 * v1f * v1f + 0.5 * m2 * v2fMs * v2fMs;

  return {
    m1Kg: m1,
    m2Kg: m2,
    v1iMs: v1i,
    v1fMs: v1f,
    v2fMs,
    theta1Deg,
    theta2Deg,
    p1ix,
    p1iy,
    p1fx,
    p1fy,
    p1fz,
    p2fx,
    p2fy,
    p2fz,
    v1fx,
    v1fy,
    v2fx,
    v2fy,
    pSysXBefore,
    pSysYBefore,
    pSysXAfter,
    pSysYAfter,
    pSysZAfter,
    vCmXMs,
    vCmYMs,
    hasImpacted,
    p1Pos,
    p2Pos,
    cmPos,
    kBeforeJ,
    kAfterJ,
  };
}

export interface Conservation43Evaluation {
  coll1d: Collision1DSolution;
  boundary: SystemBoundarySolution;
  explosion: ExplosionRecoilSolution;
  coll2d: Collision2DSolution;
  keyInsight: string;
}

export function evaluateConservation43(
  params: Conservation43Params,
): Conservation43Evaluation {
  const coll1d = solveCollision1D(
    params.m1Kg,
    params.v1iMs,
    params.m2Kg,
    params.v2iMs,
    params.restitution,
    params.simTimeS,
  );
  const boundary = solveSystemBoundary(
    params.selectedSystem,
    params.sysM1Kg,
    params.sysV1iMs,
    params.sysM2Kg,
    params.sysV2iMs,
    params.sysRestitution,
    params.externalForceN,
    params.sysTimeS,
  );
  const explosion = solveExplosionRecoil(
    params.explosionKind,
    params.expM1Kg,
    params.expM2Kg,
    params.expM3Kg,
    params.expInitVelMs,
    params.expKickSpeedMs,
    params.expAngle1Deg,
    params.expAngle2Deg,
    params.expTimeS,
  );
  const coll2d = solveCollision2D(
    params.c2dM1Kg,
    params.c2dM2Kg,
    params.c2dV1iMs,
    params.c2dScatterDeg,
    params.c2dV1fFrac,
    params.show3DQualitative,
    params.c2dTimeS,
  );

  let keyInsight = '';
  if (params.mode === 'collision_1d') {
    keyInsight = `EK 4.3.A.1–3: Equal-and-opposite impulses (J₂→₁ = ${coll1d.j2on1Ns.toFixed(1)} = −J₁→₂) cancel internally so p_sys = ${coll1d.pSysKgMs.toFixed(1)} kg·m/s and v_cm = ${coll1d.vCmMs.toFixed(2)} m/s stay invariant.`;
  } else if (params.mode === 'system_boundary') {
    keyInsight = boundary.isConserved
      ? `LO 4.3.B (${boundary.systemLabel}): ${boundary.transferNote}`
      : `LO 4.3.B (${boundary.systemLabel}): Δp_sys = ${boundary.deltaPSys.toFixed(1)} kg·m/s = J_ext! Select {Cart 1 + Cart 2} (with F_ext=0) or {Carts + Env} to conserve momentum.`;
  } else if (params.mode === 'explosion_recoil') {
    keyInsight = `EK 4.3.A.4 (${explosion.is3Body2D ? '3-Body 2D Burst' : 'Recoil Split'}): Internal spring/burst forces boost K by +${explosion.deltaKJ.toFixed(1)} J, yet Σp stays (${explosion.pSysXNow.toFixed(1)}, ${explosion.pSysYNow.toFixed(1)}) kg·m/s and v_cm = ${explosion.vCmXMs.toFixed(2)} m/s!`;
  } else {
    keyInsight = params.show3DQualitative
      ? `AP Boundary Statement (3D Qualitative): Out-of-plane p_z components balance qualitatively (p₁z + p₂z = 0), while quantitative 2D x- and y-conservation gives p_sys = (${coll2d.pSysXAfter.toFixed(1)}, 0.0) kg·m/s.`
      : `EK 4.3.A.2 & 4.3.A.4 (2D Glancing): Momentum is conserved independently along x (${coll2d.p1fx.toFixed(1)} + ${coll2d.p2fx.toFixed(1)} = ${coll2d.p1ix.toFixed(1)}) and y (${coll2d.p1fy.toFixed(1)} + (${coll2d.p2fy.toFixed(1)}) = 0).`;
  }

  return { coll1d, boundary, explosion, coll2d, keyInsight };
}

/* ========================================================================== */
/* QUANTITATIVE GRAPH BUILDERS (SUGGESTED SKILL 1.B)                          */
/* ========================================================================== */

export interface ChartDataPoint {
  x: number;
  y: number;
}

export interface ChartRefLine {
  axis: 'x' | 'y';
  value: number;
  label: string;
  color: string;
}

export interface ConservationChartData {
  title: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curveA: ChartDataPoint[];
  curveB?: ChartDataPoint[];
  curveC?: ChartDataPoint[];
  curveALabel: string;
  curveBLabel?: string;
  curveCLabel?: string;
  currentPoint: ChartDataPoint;
  secondaryPoint?: ChartDataPoint;
  refLines: ChartRefLine[];
  takeaway: string;
}

export interface ConservationTrialPoint {
  id: string;
  mode: Conservation43Mode;
  label: string;
  xPrimary: number;
  yPrimary: number;
  xSecondary: number;
  ySecondary: number;
  xTertiary: number;
  yTertiary: number;
}

export const INITIAL_CONSERVATION_TRIALS_43: ConservationTrialPoint[] = [
  {
    id: 'init-cons-1',
    mode: 'collision_1d',
    label: 't=0.5s (Pre)',
    xPrimary: 0.5,
    yPrimary: 12.0,
    xSecondary: 0.5,
    ySecondary: 6.0,
    xTertiary: 0.5,
    yTertiary: 2.0,
  },
  {
    id: 'init-cons-2',
    mode: 'collision_1d',
    label: 't=2.1s (Post)',
    xPrimary: 2.1,
    yPrimary: -4.0,
    xSecondary: 2.1,
    ySecondary: -2.0,
    xTertiary: 2.1,
    yTertiary: 2.0,
  },
];

export function getChartTabLabels43(
  mode: Conservation43Mode,
): Array<{ id: Conservation43ChartKind; label: string }> {
  if (mode === 'collision_1d') {
    return [
      { id: 'primary', label: 'p₁, p₂, p_sys(t)' },
      { id: 'secondary', label: 'v₁, v₂, v_cm(t)' },
      { id: 'tertiary', label: 'F_int(t) 3rd Law' },
    ];
  }
  if (mode === 'system_boundary') {
    return [
      { id: 'primary', label: 'p_sys(t) vs Pair' },
      { id: 'secondary', label: 'p_pair & p_env(t)' },
      { id: 'tertiary', label: 'v_cm(t)' },
    ];
  }
  if (mode === 'explosion_recoil') {
    return [
      { id: 'primary', label: 'p_x(t) Bodies' },
      { id: 'secondary', label: 'v_x & v_cm(t)' },
      { id: 'tertiary', label: 'K_sys(t) vs p_sys' },
    ];
  }
  return [
    { id: 'primary', label: 'p_y vs p_x' },
    { id: 'secondary', label: 'p_x(t) Sum' },
    { id: 'tertiary', label: 'p_y(t) Sum' },
  ];
}

export function buildConservationChartData43(
  params: Conservation43Params,
  evaluation: Conservation43Evaluation,
  kind: Conservation43ChartKind,
): ConservationChartData {
  if (params.mode === 'collision_1d') {
    const c = evaluation.coll1d;
    if (kind === 'primary') {
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      const curveC: ChartDataPoint[] = [];
      const vals: number[] = [c.pSysKgMs];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * TOTAL_WINDOW_43_S;
        const s = solveCollision1D(
          c.m1Kg,
          c.v1iMs,
          c.m2Kg,
          c.v2iMs,
          params.restitution,
          t,
        );
        curveA.push({ x: t, y: s.p1NowKgMs });
        curveB.push({ x: t, y: s.p2NowKgMs });
        curveC.push({ x: t, y: s.pSysKgMs });
        vals.push(s.p1NowKgMs, s.p2NowKgMs);
      }
      const lo = Math.min(...vals, -5);
      const hi = Math.max(...vals, 5);
      const pad = Math.max(4, (hi - lo) * 0.16);
      return {
        title: `1D Momentum Conservation (p_sys = ${c.pSysKgMs.toFixed(1)} kg·m/s)`,
        xLabel: 'Time t (s)',
        yLabel: 'Momentum p (kg·m/s)',
        xMin: 0,
        xMax: TOTAL_WINDOW_43_S,
        yMin: lo - pad,
        yMax: hi + pad,
        curveA,
        curveB,
        curveC,
        curveALabel: 'p₁(t)',
        curveBLabel: 'p₂(t)',
        curveCLabel: 'p_sys = p₁+p₂',
        currentPoint: { x: params.simTimeS, y: c.p1NowKgMs },
        secondaryPoint: { x: params.simTimeS, y: c.p2NowKgMs },
        refLines: [{ axis: 'y', value: 0, label: '0', color: '#64748b' }],
        takeaway:
          'EK 4.3.A.2 & 4.3.A.3: While p₁(t) and p₂(t) swap opposite momentum Δp₁ = −Δp₂ during impact, their sum p_sys(t) (cyan) stays perfectly horizontal.',
      };
    }

    if (kind === 'secondary') {
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      const curveC: ChartDataPoint[] = [];
      const vals: number[] = [c.vCmMs];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * TOTAL_WINDOW_43_S;
        const s = solveCollision1D(
          c.m1Kg,
          c.v1iMs,
          c.m2Kg,
          c.v2iMs,
          params.restitution,
          t,
        );
        curveA.push({ x: t, y: s.v1NowMs });
        curveB.push({ x: t, y: s.v2NowMs });
        curveC.push({ x: t, y: s.vCmMs });
        vals.push(s.v1NowMs, s.v2NowMs);
      }
      const lo = Math.min(...vals, -2);
      const hi = Math.max(...vals, 4);
      const pad = Math.max(2, (hi - lo) * 0.16);
      return {
        title: `Velocities vs. Invariant v_cm = ${c.vCmMs.toFixed(2)} m/s`,
        xLabel: 'Time t (s)',
        yLabel: 'Velocity v (m/s)',
        xMin: 0,
        xMax: TOTAL_WINDOW_43_S,
        yMin: lo - pad,
        yMax: hi + pad,
        curveA,
        curveB,
        curveC,
        curveALabel: 'v₁(t)',
        curveBLabel: 'v₂(t)',
        curveCLabel: 'v_cm (const)',
        currentPoint: { x: params.simTimeS, y: c.v1NowMs },
        secondaryPoint: { x: params.simTimeS, y: c.v2NowMs },
        refLines: [{ axis: 'y', value: 0, label: '0 m/s', color: '#64748b' }],
        takeaway:
          'EK 4.3.A.1.i–ii: Center-of-mass velocity v_cm = Σ(m_i v_i)/Σm_i remains constant through elastic and inelastic collisions alike.',
      };
    }

    // tertiary: F_2on1(t) and F_1on2(t)
    const curveA: ChartDataPoint[] = [];
    const curveB: ChartDataPoint[] = [];
    let maxF = 20;
    for (let i = 0; i <= 80; i++) {
      const t = (i / 80) * TOTAL_WINDOW_43_S;
      const s = solveCollision1D(
        c.m1Kg,
        c.v1iMs,
        c.m2Kg,
        c.v2iMs,
        params.restitution,
        t,
      );
      curveA.push({ x: t, y: s.f2on1NowN });
      curveB.push({ x: t, y: s.f1on2NowN });
      maxF = Math.max(maxF, Math.abs(s.f2on1NowN) * 1.15);
    }
    return {
      title: 'Newton’s 3rd Law Internal Impulses (F₂→₁ = −F₁→₂)',
      xLabel: 'Time t (s)',
      yLabel: 'Internal Force (N)',
      xMin: 0,
      xMax: TOTAL_WINDOW_43_S,
      yMin: -maxF,
      yMax: maxF,
      curveA,
      curveB,
      curveALabel: 'F₂ on 1',
      curveBLabel: 'F₁ on 2',
      currentPoint: { x: params.simTimeS, y: c.f2on1NowN },
      secondaryPoint: { x: params.simTimeS, y: c.f1on2NowN },
      refLines: [{ axis: 'y', value: 0, label: '0 N', color: '#64748b' }],
      takeaway:
        'EK 4.3.A.3.i: Equal-and-opposite force curves enclose equal-and-opposite areas (J₂→₁ = −J₁→₂), explaining why internal forces never alter p_sys.',
    };
  }

  if (params.mode === 'system_boundary') {
    const b = evaluation.boundary;
    if (kind === 'primary') {
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      const vals: number[] = [];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * TOTAL_WINDOW_43_S;
        const s = solveSystemBoundary(
          params.selectedSystem,
          params.sysM1Kg,
          params.sysV1iMs,
          params.sysM2Kg,
          params.sysV2iMs,
          params.sysRestitution,
          params.externalForceN,
          t,
        );
        curveA.push({ x: t, y: s.pSysNow });
        curveB.push({ x: t, y: s.pPairNow });
        vals.push(s.pSysNow, s.pPairNow);
      }
      const lo = Math.min(...vals, -4);
      const hi = Math.max(...vals, 4);
      const pad = Math.max(4, (hi - lo) * 0.16);
      return {
        title: `Selected System Momentum: ${b.systemLabel}`,
        xLabel: 'Time t (s)',
        yLabel: 'Momentum p (kg·m/s)',
        xMin: 0,
        xMax: TOTAL_WINDOW_43_S,
        yMin: lo - pad,
        yMax: hi + pad,
        curveA,
        curveB,
        curveALabel: `p_sys (${b.systemLabel})`,
        curveBLabel: 'p₁ + p₂ (2-Cart Pair)',
        currentPoint: { x: params.sysTimeS, y: b.pSysNow },
        secondaryPoint: { x: params.sysTimeS, y: b.pPairNow },
        refLines: [{ axis: 'y', value: b.pSys0, label: `p₀=${b.pSys0.toFixed(1)}`, color: '#38bdf8' }],
        takeaway:
          'LO 4.3.B: Choosing {Cart 1 Only} or {Cart 2 Only} turns the collision into an external impulse; choosing {Carts + Env} always keeps Δp_total = 0.',
      };
    }

    if (kind === 'secondary') {
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      const curveC: ChartDataPoint[] = [];
      const vals: number[] = [b.pPair0];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * TOTAL_WINDOW_43_S;
        const s = solveSystemBoundary(
          params.selectedSystem,
          params.sysM1Kg,
          params.sysV1iMs,
          params.sysM2Kg,
          params.sysV2iMs,
          params.sysRestitution,
          params.externalForceN,
          t,
        );
        curveA.push({ x: t, y: s.pPairNow });
        curveB.push({ x: t, y: s.pEnvNow });
        curveC.push({ x: t, y: s.pUnivNow });
        vals.push(s.pPairNow, s.pEnvNow);
      }
      const lo = Math.min(...vals, -6);
      const hi = Math.max(...vals, 6);
      const pad = Math.max(4, (hi - lo) * 0.16);
      return {
        title: 'Universal Momentum Transfer: Pair vs. Environment',
        xLabel: 'Time t (s)',
        yLabel: 'Momentum p (kg·m/s)',
        xMin: 0,
        xMax: TOTAL_WINDOW_43_S,
        yMin: lo - pad,
        yMax: hi + pad,
        curveA,
        curveB,
        curveC,
        curveALabel: 'p_pair(t)',
        curveBLabel: 'p_env(t)',
        curveCLabel: 'p_univ (const)',
        currentPoint: { x: params.sysTimeS, y: b.pPairNow },
        secondaryPoint: { x: params.sysTimeS, y: b.pEnvNow },
        refLines: [{ axis: 'y', value: 0, label: '0', color: '#64748b' }],
        takeaway:
          'EK 4.3.B.1 & 4.3.B.3: Any external momentum gained by the cart pair comes from an equal-and-opposite loss in the environment.',
      };
    }

    // tertiary: v_cm(t)
    const curveA: ChartDataPoint[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * TOTAL_WINDOW_43_S;
      const s = solveSystemBoundary(
        params.selectedSystem,
        params.sysM1Kg,
        params.sysV1iMs,
        params.sysM2Kg,
        params.sysV2iMs,
        params.sysRestitution,
        params.externalForceN,
        t,
      );
      curveA.push({ x: t, y: s.vCmNowMs });
    }
    const vVals = curveA.map(pt => pt.y);
    const lo = Math.min(...vVals, -2) - 1;
    const hi = Math.max(...vVals, 2) + 1;
    return {
      title: '2-Cart Center-of-Mass Velocity v_cm(t)',
      xLabel: 'Time t (s)',
      yLabel: 'v_cm (m/s)',
      xMin: 0,
      xMax: TOTAL_WINDOW_43_S,
      yMin: lo,
      yMax: hi,
      curveA,
      curveALabel: 'v_cm(t)',
      currentPoint: { x: params.sysTimeS, y: b.vCmNowMs },
      refLines: [{ axis: 'y', value: 0, label: '0', color: '#64748b' }],
      takeaway:
        'EK 4.3.A.1.ii: v_cm has slope F_ext / M_total—flat when F_ext = 0, tilted only when external force acts.',
    };
  }

  if (params.mode === 'explosion_recoil') {
    const ex = evaluation.explosion;
    if (kind === 'primary') {
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      const curveC: ChartDataPoint[] = [];
      const vals: number[] = [ex.pSysX0];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * TOTAL_WINDOW_43_S;
        const s = solveExplosionRecoil(
          params.explosionKind,
          params.expM1Kg,
          params.expM2Kg,
          params.expM3Kg,
          params.expInitVelMs,
          params.expKickSpeedMs,
          params.expAngle1Deg,
          params.expAngle2Deg,
          t,
        );
        curveA.push({ x: t, y: s.bodies[0].px });
        curveB.push({ x: t, y: s.bodies[1].px });
        curveC.push({ x: t, y: s.pSysXNow });
        vals.push(s.bodies[0].px, s.bodies[1].px);
      }
      const lo = Math.min(...vals, -6);
      const hi = Math.max(...vals, 6);
      const pad = Math.max(4, (hi - lo) * 0.16);
      return {
        title: `Explosion x-Momentum Balance (p_sys,x = ${ex.pSysX0.toFixed(1)})`,
        xLabel: 'Time t (s)',
        yLabel: 'x-Momentum p_x (kg·m/s)',
        xMin: 0,
        xMax: TOTAL_WINDOW_43_S,
        yMin: lo - pad,
        yMax: hi + pad,
        curveA,
        curveB,
        curveC,
        curveALabel: 'p₁,x(t)',
        curveBLabel: 'p₂,x(t)',
        curveCLabel: 'p_sys,x (const)',
        currentPoint: { x: params.expTimeS, y: ex.bodies[0].px },
        secondaryPoint: { x: params.expTimeS, y: ex.bodies[1].px },
        refLines: [{ axis: 'x', value: EXPLOSION_SPLIT_S, label: 'Split t=1.0s', color: '#f59e0b' }],
        takeaway:
          'EK 4.3.A.4: Internal explosion forces push fragments apart, yet Σp_x(t) stays invariant across the split instant.',
      };
    }

    if (kind === 'secondary') {
      const curveA: ChartDataPoint[] = [];
      const curveB: ChartDataPoint[] = [];
      const curveC: ChartDataPoint[] = [];
      const vals: number[] = [ex.vCmXMs];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * TOTAL_WINDOW_43_S;
        const s = solveExplosionRecoil(
          params.explosionKind,
          params.expM1Kg,
          params.expM2Kg,
          params.expM3Kg,
          params.expInitVelMs,
          params.expKickSpeedMs,
          params.expAngle1Deg,
          params.expAngle2Deg,
          t,
        );
        curveA.push({ x: t, y: s.bodies[0].vxMs });
        curveB.push({ x: t, y: s.bodies[1].vxMs });
        curveC.push({ x: t, y: s.vCmXMs });
        vals.push(s.bodies[0].vxMs, s.bodies[1].vxMs);
      }
      const lo = Math.min(...vals, -3);
      const hi = Math.max(...vals, 3);
      const pad = Math.max(2, (hi - lo) * 0.16);
      return {
        title: `Fragment Velocities vs. Unchanged v_cm = ${ex.vCmXMs.toFixed(2)} m/s`,
        xLabel: 'Time t (s)',
        yLabel: 'x-Velocity (m/s)',
        xMin: 0,
        xMax: TOTAL_WINDOW_43_S,
        yMin: lo - pad,
        yMax: hi + pad,
        curveA,
        curveB,
        curveC,
        curveALabel: 'v₁,x',
        curveBLabel: 'v₂,x',
        curveCLabel: 'v_cm,x (const)',
        currentPoint: { x: params.expTimeS, y: ex.bodies[0].vxMs },
        secondaryPoint: { x: params.expTimeS, y: ex.bodies[1].vxMs },
        refLines: [{ axis: 'x', value: EXPLOSION_SPLIT_S, label: 'Split', color: '#f59e0b' }],
        takeaway:
          'Even as fragments shoot apart in opposite directions, the center-of-mass velocity v_cm continues smoothly unchanged.',
      };
    }

    // tertiary: K_sys jumps while p_sys stays flat
    const curveA: ChartDataPoint[] = [
      { x: 0, y: ex.kBeforeJ },
      { x: EXPLOSION_SPLIT_S - 0.01, y: ex.kBeforeJ },
      { x: EXPLOSION_SPLIT_S + 0.01, y: ex.kAfterJ },
      { x: TOTAL_WINDOW_43_S, y: ex.kAfterJ },
    ];
    const curveB: ChartDataPoint[] = [
      { x: 0, y: Math.abs(ex.pSysX0) },
      { x: TOTAL_WINDOW_43_S, y: Math.abs(ex.pSysX0) },
    ];
    const yMax = Math.max(40, ex.kAfterJ * 1.2, Math.abs(ex.pSysX0) * 1.2);
    return {
      title: 'Explosion: Kinetic Energy Jumps While |p_sys| Stays Constant',
      xLabel: 'Time t (s)',
      yLabel: 'K (J) / |p_sys| (kg·m/s)',
      xMin: 0,
      xMax: TOTAL_WINDOW_43_S,
      yMin: 0,
      yMax,
      curveA,
      curveB,
      curveALabel: 'K_sys(t) (J)',
      curveBLabel: '|p_sys| (kg·m/s)',
      currentPoint: { x: params.expTimeS, y: ex.hasSplit ? ex.kAfterJ : ex.kBeforeJ },
      secondaryPoint: { x: params.expTimeS, y: Math.abs(ex.pSysXNow) },
      refLines: [],
      takeaway:
        'Released spring/chemical energy increases K_sys (+ΔK > 0), proving momentum conservation holds even when kinetic energy is NOT conserved.',
    };
  }

  // collision_2d
  const d2 = evaluation.coll2d;
  if (kind === 'primary') {
    const bound = Math.max(10, d2.p1ix * 1.25, Math.hypot(d2.p2fx, d2.p2fy) * 1.3);
    return {
      title: '2D Momentum Vector Space: p₁f + p₂f = p₁i',
      xLabel: 'p_x (kg·m/s)',
      yLabel: 'p_y (kg·m/s)',
      xMin: -bound * 0.2,
      xMax: bound,
      yMin: -bound * 0.75,
      yMax: bound * 0.75,
      curveA: [
        { x: 0, y: 0 },
        { x: d2.p1fx, y: d2.p1fy },
        { x: d2.pSysXAfter, y: d2.pSysYAfter },
      ],
      curveB: [
        { x: 0, y: 0 },
        { x: d2.p1ix, y: 0 },
      ],
      curveALabel: 'Tip-to-Tail: p₁f + p₂f',
      curveBLabel: 'Initial p₁i',
      currentPoint: { x: d2.p1fx, y: d2.p1fy },
      secondaryPoint: { x: d2.pSysXAfter, y: d2.pSysYAfter },
      refLines: [{ axis: 'y', value: 0, label: 'p_y=0', color: '#64748b' }],
      takeaway:
        'EK 4.3.A.2 & 4.3.A.4: Placing p₂f tip-to-tail at the end of p₁f closes identically onto the initial momentum vector p₁i!',
    };
  }

  if (kind === 'secondary') {
    const curveA: ChartDataPoint[] = [
      { x: 0, y: d2.p1ix },
      { x: C2D_IMPACT_S - 0.04, y: d2.p1ix },
      { x: C2D_IMPACT_S + 0.04, y: d2.p1fx },
      { x: C2D_TOTAL_S, y: d2.p1fx },
    ];
    const curveB: ChartDataPoint[] = [
      { x: 0, y: 0 },
      { x: C2D_IMPACT_S - 0.04, y: 0 },
      { x: C2D_IMPACT_S + 0.04, y: d2.p2fx },
      { x: C2D_TOTAL_S, y: d2.p2fx },
    ];
    const curveC: ChartDataPoint[] = [
      { x: 0, y: d2.pSysXBefore },
      { x: C2D_TOTAL_S, y: d2.pSysXAfter },
    ];
    return {
      title: '2D x-Momentum Conservation: p₁x + p₂x = p₁i',
      xLabel: 'Time t (s)',
      yLabel: 'p_x (kg·m/s)',
      xMin: 0,
      xMax: C2D_TOTAL_S,
      yMin: -2,
      yMax: Math.max(12, d2.p1ix * 1.25),
      curveA,
      curveB,
      curveC,
      curveALabel: 'p₁,x(t)',
      curveBLabel: 'p₂,x(t)',
      curveCLabel: 'p_sys,x (const)',
      currentPoint: { x: params.c2dTimeS, y: d2.hasImpacted ? d2.p1fx : d2.p1ix },
      secondaryPoint: { x: params.c2dTimeS, y: d2.hasImpacted ? d2.p2fx : 0 },
      refLines: [],
      takeaway:
        'Along the incoming x-axis, Puck 1’s lost x-momentum equals Puck 2’s gained x-momentum.',
    };
  }

  // tertiary: p_y(t) sum = 0
  const boundY = Math.max(6, Math.abs(d2.p1fy) * 1.35);
  return {
    title: '2D y-Momentum Cancellation: p₁y + p₂y = 0',
    xLabel: 'Time t (s)',
    yLabel: 'p_y (kg·m/s)',
    xMin: 0,
    xMax: C2D_TOTAL_S,
    yMin: -boundY,
    yMax: boundY,
    curveA: [
      { x: 0, y: 0 },
      { x: C2D_IMPACT_S - 0.04, y: 0 },
      { x: C2D_IMPACT_S + 0.04, y: d2.p1fy },
      { x: C2D_TOTAL_S, y: d2.p1fy },
    ],
    curveB: [
      { x: 0, y: 0 },
      { x: C2D_IMPACT_S - 0.04, y: 0 },
      { x: C2D_IMPACT_S + 0.04, y: d2.p2fy },
      { x: C2D_TOTAL_S, y: d2.p2fy },
    ],
    curveC: [
      { x: 0, y: 0 },
      { x: C2D_TOTAL_S, y: 0 },
    ],
    curveALabel: 'p₁,y(t)',
    curveBLabel: 'p₂,y(t)',
    curveCLabel: 'p_sys,y = 0',
    currentPoint: { x: params.c2dTimeS, y: d2.hasImpacted ? d2.p1fy : 0 },
    secondaryPoint: { x: params.c2dTimeS, y: d2.hasImpacted ? d2.p2fy : 0 },
    refLines: [],
    takeaway:
      'Because initial y-momentum was zero, Puck 1 and Puck 2 always scatter with equal-and-opposite y-momenta (p₁y = −p₂y).',
  };
}

/* ========================================================================== */
/* MOMENTUM BAR CHART & SCHEMATIC MODEL (SUGGESTED SKILL 1.A)                 */
/* ========================================================================== */

export interface MomentumBarEntry {
  label: string;
  value: number;
  color: string;
}

export interface MomentumBarModel43 {
  title: string;
  initialBars: MomentumBarEntry[];
  impulseBar: MomentumBarEntry;
  finalBars: MomentumBarEntry[];
  maxAbs: number;
  internalInteractionText: string;
  externalInteractionText: string;
}

export function buildMomentumBarModel43(
  params: Conservation43Params,
  evaluation: Conservation43Evaluation,
): MomentumBarModel43 {
  let title = 'Initial + J_ext = Final Momentum';
  let initialBars: MomentumBarEntry[] = [];
  let impulseBar: MomentumBarEntry = { label: 'J_ext', value: 0, color: '#fb7185' };
  let finalBars: MomentumBarEntry[] = [];
  let internalInteractionText = '';
  let externalInteractionText = '';

  if (params.mode === 'collision_1d') {
    const c = evaluation.coll1d;
    title = '1D Closed System: p₁i + p₂i + 0 = p₁f + p₂f';
    initialBars = [
      { label: 'p₁i', value: c.p1iKgMs, color: '#10b981' },
      { label: 'p₂i', value: c.p2iKgMs, color: '#f59e0b' },
      { label: 'p_sys,i', value: c.pSysKgMs, color: '#38bdf8' },
    ];
    impulseBar = { label: 'J_ext', value: 0, color: '#94a3b8' };
    finalBars = [
      { label: 'p₁f', value: c.p1fKgMs, color: '#10b981' },
      { label: 'p₂f', value: c.p2fKgMs, color: '#f59e0b' },
      { label: 'p_sys,f', value: c.pSysKgMs, color: '#38bdf8' },
    ];
    internalInteractionText = `Internal Pair: J₂→₁ (${c.j2on1Ns.toFixed(1)}) + J₁→₂ (${c.j1on2Ns.toFixed(1)}) = 0`;
    externalInteractionText = 'F_net,ext = 0 N (Frictionless horizontal air track)';
  } else if (params.mode === 'system_boundary') {
    const b = evaluation.boundary;
    title = `System ${b.systemLabel}: p_sys,0 + J_ext = p_sys(t)`;
    initialBars = [
      { label: 'p₁(0)', value: b.p1i, color: '#10b981' },
      { label: 'p₂(0)', value: b.p2i, color: '#f59e0b' },
      { label: 'p_sys(0)', value: b.pSys0, color: '#38bdf8' },
    ];
    impulseBar = { label: 'J_ext', value: b.jExtOnSysNs, color: '#fb7185' };
    finalBars = [
      { label: 'p₁(t)', value: b.p1Now, color: '#10b981' },
      { label: 'p₂(t)', value: b.p2Now, color: '#f59e0b' },
      { label: 'p_sys(t)', value: b.pSysNow, color: '#38bdf8' },
    ];
    internalInteractionText =
      params.selectedSystem === 'both_carts' || params.selectedSystem === 'carts_plus_env'
        ? 'Cart 1 ↔ Cart 2 forces are INTERNAL (cancel inside boundary)'
        : 'Cart 1 ↔ Cart 2 force CROSSES single-cart boundary!';
    externalInteractionText = b.transferNote;
  } else if (params.mode === 'explosion_recoil') {
    const ex = evaluation.explosion;
    title = 'Explosion Split (x-axis): p_sys,0 + 0 = Σp_f,x';
    initialBars = [
      { label: 'p_sys,0', value: ex.pSysX0, color: '#38bdf8' },
    ];
    impulseBar = { label: 'J_ext', value: 0, color: '#94a3b8' };
    finalBars = [
      { label: 'p₁,x', value: ex.bodies[0].px, color: '#10b981' },
      { label: 'p₂,x', value: ex.bodies[1].px, color: '#f59e0b' },
      ...(ex.bodies[2]
        ? [{ label: 'p₃,x', value: ex.bodies[2].px, color: '#a78bfa' }]
        : []),
      { label: 'p_sys,f', value: ex.pSysXNow, color: '#38bdf8' },
    ];
    internalInteractionText = 'Internal spring/blast forces sum to zero inside the payload.';
    externalInteractionText = 'No external horizontal impulse ⇒ p_sys & v_cm remain unchanged.';
  } else {
    const d2 = evaluation.coll2d;
    title = '2D Component Bars: x-Axis & y-Axis Conservation';
    initialBars = [
      { label: 'p₁i,x', value: d2.p1ix, color: '#10b981' },
      { label: 'p_sys,y0', value: 0, color: '#38bdf8' },
    ];
    impulseBar = { label: 'J_ext', value: 0, color: '#94a3b8' };
    finalBars = [
      { label: 'p₁f,x', value: d2.p1fx, color: '#10b981' },
      { label: 'p₂f,x', value: d2.p2fx, color: '#f59e0b' },
      { label: 'p₁f,y', value: d2.p1fy, color: '#34d399' },
      { label: 'p₂f,y', value: d2.p2fy, color: '#fbbf24' },
    ];
    internalInteractionText = 'Contact impulse between pucks is internal: J₁→₂ = −J₂→₁.';
    externalInteractionText = 'Horizontal frictionless table ⇒ J_ext,x = 0 and J_ext,y = 0.';
  }

  const allVals = [...initialBars, impulseBar, ...finalBars].map(b => Math.abs(b.value));
  const maxAbs = Math.max(6, ...allVals);

  return {
    title,
    initialBars,
    impulseBar,
    finalBars,
    maxAbs,
    internalInteractionText,
    externalInteractionText,
  };
}

/* ========================================================================== */
/* COMPARISON TABLE BUILDER (SUGGESTED SKILL 2.C)                             */
/* ========================================================================== */

export interface ComparisonRow43 {
  quantity: string;
  colALabel: string;
  colAValue: string;
  colBLabel: string;
  colBValue: string;
  relation: string;
}

export function buildComparisonRows43(
  params: Conservation43Params,
  evaluation: Conservation43Evaluation,
): ComparisonRow43[] {
  if (params.mode === 'collision_1d') {
    const c = evaluation.coll1d;
    return [
      {
        quantity: 'Cart 1 & 2 Momenta (Initial)',
        colALabel: 'p₁i',
        colAValue: `${c.p1iKgMs.toFixed(1)} kg·m/s`,
        colBLabel: 'p₂i',
        colBValue: `${c.p2iKgMs.toFixed(1)} kg·m/s`,
        relation: `Sum = ${c.pSysKgMs.toFixed(1)}`,
      },
      {
        quantity: 'Cart 1 & 2 Momenta (Final)',
        colALabel: 'p₁f',
        colAValue: `${c.p1fKgMs.toFixed(1)} kg·m/s`,
        colBLabel: 'p₂f',
        colBValue: `${c.p2fKgMs.toFixed(1)} kg·m/s`,
        relation: `Sum = ${c.pSysKgMs.toFixed(1)}`,
      },
      {
        quantity: 'Newton’s 3rd Law Impulses',
        colALabel: 'J₂→₁',
        colAValue: `${c.j2on1Ns.toFixed(1)} N·s`,
        colBLabel: 'J₁→₂',
        colBValue: `${c.j1on2Ns.toFixed(1)} N·s`,
        relation: 'J₂→₁ = −J₁→₂',
      },
      {
        quantity: 'Kinetic Energy vs. COM Speed',
        colALabel: 'ΔK_sys',
        colAValue: `${c.deltaKJ.toFixed(1)} J`,
        colBLabel: 'v_cm',
        colBValue: `${c.vCmMs.toFixed(2)} m/s`,
        relation: Math.abs(c.deltaKJ) < 0.05 ? 'Elastic (ΔK=0)' : 'Inelastic (ΔK<0)',
      },
    ];
  }

  if (params.mode === 'system_boundary') {
    const b = evaluation.boundary;
    return [
      {
        quantity: `Selected ${b.systemLabel}`,
        colALabel: 'p_sys(0)',
        colAValue: `${b.pSys0.toFixed(1)} kg·m/s`,
        colBLabel: 'p_sys(t)',
        colBValue: `${b.pSysNow.toFixed(1)} kg·m/s`,
        relation: b.isConserved ? 'Conserved (Δp=0)' : `Δp = ${b.deltaPSys.toFixed(1)}`,
      },
      {
        quantity: '2-Cart Pair vs. Environment',
        colALabel: 'p_pair(t)',
        colAValue: `${b.pPairNow.toFixed(1)}`,
        colBLabel: 'p_env(t)',
        colBValue: `${b.pEnvNow.toFixed(1)}`,
        relation: `p_univ = ${b.pUnivNow.toFixed(1)}`,
      },
      {
        quantity: 'External Impulse on System',
        colALabel: 'J_ext',
        colAValue: `${b.jExtOnSysNs.toFixed(1)} N·s`,
        colBLabel: 'F_ext',
        colBValue: `${b.externalForceN.toFixed(1)} N`,
        relation: 'J_ext = Δp_sys',
      },
      {
        quantity: 'Individual Cart Momenta',
        colALabel: 'p₁(t)',
        colAValue: `${b.p1Now.toFixed(1)}`,
        colBLabel: 'p₂(t)',
        colBValue: `${b.p2Now.toFixed(1)}`,
        relation: `v_cm = ${b.vCmNowMs.toFixed(2)} m/s`,
      },
    ];
  }

  if (params.mode === 'explosion_recoil') {
    const ex = evaluation.explosion;
    return [
      {
        quantity: 'System Momentum (x)',
        colALabel: 'Before',
        colAValue: `${ex.pSysX0.toFixed(1)} kg·m/s`,
        colBLabel: 'After',
        colBValue: `${ex.pSysXNow.toFixed(1)} kg·m/s`,
        relation: 'Exact Match',
      },
      {
        quantity: 'System Momentum (y)',
        colALabel: 'Before',
        colAValue: `${ex.pSysY0.toFixed(1)} kg·m/s`,
        colBLabel: 'After',
        colBValue: `${ex.pSysYNow.toFixed(1)} kg·m/s`,
        relation: 'Exact Match',
      },
      {
        quantity: 'Center-of-Mass Velocity',
        colALabel: 'v_cm,0',
        colAValue: `${ex.v0Ms.toFixed(2)} m/s`,
        colBLabel: 'v_cm,f',
        colBValue: `${ex.vCmXMs.toFixed(2)} m/s`,
        relation: 'v_cm Invariant',
      },
      {
        quantity: 'Mechanical Kinetic Energy',
        colALabel: 'K_before',
        colAValue: `${ex.kBeforeJ.toFixed(1)} J`,
        colBLabel: 'K_after',
        colBValue: `${ex.kAfterJ.toFixed(1)} J`,
        relation: `ΔK = +${ex.deltaKJ.toFixed(1)} J`,
      },
    ];
  }

  const d2 = evaluation.coll2d;
  return [
    {
      quantity: 'x-Momentum Conservation',
      colALabel: 'Before (p₁i)',
      colAValue: `${d2.pSysXBefore.toFixed(1)}`,
      colBLabel: 'p₁fx + p₂fx',
      colBValue: `${d2.pSysXAfter.toFixed(1)}`,
      relation: 'Exact x Match',
    },
    {
      quantity: 'y-Momentum Conservation',
      colALabel: 'Before (0)',
      colAValue: `${d2.pSysYBefore.toFixed(1)}`,
      colBLabel: 'p₁fy + p₂fy',
      colBValue: `${d2.pSysYAfter.toFixed(1)}`,
      relation: 'p₁fy = −p₂fy',
    },
    {
      quantity: 'Final Speeds',
      colALabel: 'v₁f',
      colAValue: `${d2.v1fMs.toFixed(2)} m/s`,
      colBLabel: 'v₂f',
      colBValue: `${d2.v2fMs.toFixed(2)} m/s`,
      relation: `θ₁=${d2.theta1Deg.toFixed(0)}°, θ₂=${d2.theta2Deg.toFixed(0)}°`,
    },
    {
      quantity: '3D Qualitative & COM',
      colALabel: 'v_cm,x',
      colAValue: `${d2.vCmXMs.toFixed(2)} m/s`,
      colBLabel: 'p₁z + p₂z',
      colBValue: `${d2.pSysZAfter.toFixed(1)}`,
      relation: params.show3DQualitative ? '3D Qualitative' : '2D Quantitative',
    },
  ];
}

/* ========================================================================== */
/* LAW APPLICATION & DERIVATION STEPS (SUGGESTED SKILL 3.B)                   */
/* ========================================================================== */

export interface LawStep43 {
  step: number;
  title: string;
  equation: string;
  note: string;
}

export function buildLawSteps43(
  params: Conservation43Params,
  evaluation: Conservation43Evaluation,
): LawStep43[] {
  if (params.mode === 'collision_1d') {
    const c = evaluation.coll1d;
    return [
      {
        step: 1,
        title: 'Define System & Center-of-Mass Velocity (4.3.A.1.i)',
        equation: `v_cm = (m₁v₁i + m₂v₂i) / (m₁ + m₂) = ${c.pSysKgMs.toFixed(1)} / ${c.totalMassKg.toFixed(1)} = ${c.vCmMs.toFixed(2)} m/s`,
        note: 'With F_net,ext = 0, v_cm stays constant throughout the entire interaction.',
      },
      {
        step: 2,
        title: 'Apply Newton’s 3rd Law Internal Impulses (4.3.A.3.i)',
        equation: `J₂→₁ = ${c.j2on1Ns.toFixed(1)} N·s  =  −J₁→₂ = −(${c.j1on2Ns.toFixed(1)} N·s)`,
        note: 'Internal collision forces act for equal time with equal magnitude and opposite direction.',
      },
      {
        step: 3,
        title: 'Equate Total Momentum Before & After (4.3.A.2 & 4.3.A.4)',
        equation: `p₁i + p₂i = ${c.pSysKgMs.toFixed(1)} kg·m/s = p₁f + p₂f = ${c.p1fKgMs.toFixed(1)} + (${c.p2fKgMs.toFixed(1)})`,
        note: 'Momentum conservation holds for ALL restitution values e ∈ [0, 1].',
      },
      {
        step: 4,
        title: 'Contrast Momentum Conservation vs. Kinetic Energy',
        equation: `Δp_sys = 0 kg·m/s  |  ΔK_sys = ${c.deltaKJ.toFixed(1)} J`,
        note: 'Only elastic collisions (e = 1) conserve kinetic energy; momentum is conserved in all closed collisions.',
      },
    ];
  }

  if (params.mode === 'system_boundary') {
    const b = evaluation.boundary;
    return [
      {
        step: 1,
        title: 'Declare the System Boundary (LO 4.3.B)',
        equation: `Selected System = ${b.systemLabel}`,
        note: 'Forces inside the boundary are internal (cancel); forces crossing it are external.',
      },
      {
        step: 2,
        title: 'Audit Net External Force on Selected System (4.3.B.2–3)',
        equation: b.isConserved
          ? 'F_net,ext = 0 ⇒ Δp_sys = 0 (Constant System Momentum)'
          : `F_net,ext ≠ 0 ⇒ J_ext = Δp_sys = ${b.deltaPSys.toFixed(1)} N·s`,
        note: b.transferNote,
      },
      {
        step: 3,
        title: 'Apply Impulse–Momentum Theorem to Open Systems (4.3.A.3.iii)',
        equation: `p_sys(t) − p_sys(0) = ${b.pSysNow.toFixed(1)} − (${b.pSys0.toFixed(1)}) = ${b.deltaPSys.toFixed(1)} kg·m/s`,
        note: 'Any change in system momentum equals the net impulse transferred across its boundary.',
      },
      {
        step: 4,
        title: 'Verify Universal Conservation (4.3.B.1)',
        equation: `p_pair + p_env = ${b.pPairNow.toFixed(1)} + (${b.pEnvNow.toFixed(1)}) = ${b.pUnivNow.toFixed(1)} kg·m/s`,
        note: 'Momentum is ALWAYS conserved when the interacting environment is included.',
      },
    ];
  }

  if (params.mode === 'explosion_recoil') {
    const ex = evaluation.explosion;
    return [
      {
        step: 1,
        title: 'Compute Pre-Explosion Momentum (4.3.A.4)',
        equation: `p_sys,0 = M v₀ = (${ex.totalMassKg.toFixed(1)} kg)(${ex.v0Ms.toFixed(1)} m/s) = ${ex.pSysX0.toFixed(1)} kg·m/s`,
        note: 'Before the internal latch releases, all fragments share velocity (v₀, 0).',
      },
      {
        step: 2,
        title: 'Verify Internal Forces Cancel',
        equation: `Σ F_int = 0,  F_ext = 0 ⇒ Δp_sys = 0`,
        note: 'Spring/explosive forces push fragments symmetrically with zero external impulse.',
      },
      {
        step: 3,
        title: 'Balance Post-Explosion Vector Components',
        equation: `Σ p_x = ${ex.pSysXNow.toFixed(1)} kg·m/s,  Σ p_y = ${ex.pSysYNow.toFixed(1)} kg·m/s`,
        note: 'Smaller mass fragment receives proportionally greater recoil speed.',
      },
      {
        step: 4,
        title: 'Confirm Center-of-Mass Trajectory (4.3.A.1.ii)',
        equation: `v_cm = (${ex.vCmXMs.toFixed(2)}, ${ex.vCmYMs.toFixed(2)}) m/s = const`,
        note: 'Center of mass continues unaffected even while K_sys rises by +' + ex.deltaKJ.toFixed(1) + ' J.',
      },
    ];
  }

  const d2 = evaluation.coll2d;
  return [
    {
      step: 1,
      title: 'Apply Vector Conservation Separately by Axis (4.3.A.2)',
      equation: `Σ p_ix = Σ p_fx  AND  Σ p_iy = Σ p_fy`,
      note: '2D momentum conservation provides two independent scalar component equations.',
    },
    {
      step: 2,
      title: 'Solve Puck 2 x-Momentum',
      equation: `p₂fx = p₁ix − p₁fx = ${d2.p1ix.toFixed(1)} − ${d2.p1fx.toFixed(1)} = ${d2.p2fx.toFixed(1)} kg·m/s`,
      note: `Gives v₂fx = ${d2.v2fx.toFixed(2)} m/s.`,
    },
    {
      step: 3,
      title: 'Solve Puck 2 y-Momentum',
      equation: `p₂fy = 0 − p₁fy = −(${d2.p1fy.toFixed(1)}) = ${d2.p2fy.toFixed(1)} kg·m/s`,
      note: `Gives v₂fy = ${d2.v2fy.toFixed(2)} m/s (opposite perpendicular deflection).`,
    },
    {
      step: 4,
      title: 'AP Boundary Statement (2D Quantitative vs. 3D Qualitative)',
      equation: params.show3DQualitative
        ? `3D Qualitative z-balance: p₁z (${d2.p1fz.toFixed(1)}) + p₂z (${d2.p2fz.toFixed(1)}) = 0`
        : `v_cm = (${d2.vCmXMs.toFixed(2)}, 0.00) m/s (constant)`,
      note: 'AP Physics C expects quantitative collision analysis in 1D/2D and qualitative reasoning in 3D.',
    },
  ];
}

/* ========================================================================== */
/* INTERACTIVE CHALLENGE & PROCEDURE BANKS (SKILLS 2.C, 3.A, 3.B)             */
/* ========================================================================== */

export interface ComparisonChallenge43 {
  id: string;
  ek: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const COMPARISON_CHALLENGES_43: ComparisonChallenge43[] = [
  {
    id: 'cc43-1',
    ek: '4.3.A.3.i / 2.C',
    prompt: 'A 1 kg cart at +6 m/s collides elastically with a stationary 5 kg cart. Compare impulse magnitudes |J₂→₁| vs |J₁→₂|.',
    options: ['|J₂→₁| = 5 |J₁→₂|', '|J₂→₁| = |J₁→₂|', '|J₂→₁| = 1/5 |J₁→₂|', 'Depends on restitution'],
    correctIndex: 1,
    explanation: 'By Newton’s 3rd Law (4.3.A.3.i), impulse exerted by Cart 2 on Cart 1 is always equal in magnitude and opposite in direction to J₁→₂.',
  },
  {
    id: 'cc43-2',
    ek: '4.3.A.1.ii / 2.C',
    prompt: 'Cart A (2 kg, +6 m/s) sticks to Cart B (4 kg, 0 m/s) in an inelastic collision. Compare v_cm before vs. after impact.',
    options: ['v_cm drops to 0', 'v_cm halves', 'v_cm stays 2.0 m/s', 'v_cm increases to 3.0 m/s'],
    correctIndex: 2,
    explanation: 'v_cm = (2·6 + 4·0)/(2+4) = 2.0 m/s before AND after collision because F_net,ext = 0.',
  },
  {
    id: 'cc43-3',
    ek: '4.3.A.4 / 2.C',
    prompt: 'A rocket stage at rest splits into Light Piece (m) and Heavy Piece (3m). Compare their recoil kinetic energies K_light / K_heavy.',
    options: ['1/3', '1', '3', '9'],
    correctIndex: 2,
    explanation: 'Momentum conservation gives |p_light| = |p_heavy|. Using K = p²/(2m), K_light / K_heavy = m_heavy / m_light = 3.',
  },
  {
    id: 'cc43-4',
    ek: '4.3.B.2–3 / 2.C',
    prompt: 'Two carts collide on a frictionless track. Compare Δp_sys for {Cart 1 Only} vs. {Cart 1 + Cart 2}.',
    options: ['Both have Δp_sys = 0', '{Cart 1} has Δp ≠ 0; {Both} has Δp = 0', '{Cart 1} has Δp = 0; {Both} has Δp ≠ 0', 'Neither conserves momentum'],
    correctIndex: 1,
    explanation: 'Cart 2’s contact force is external to {Cart 1 Only} (so Δp₁ ≠ 0), but internal to {Cart 1 + Cart 2} (so Δp_sys = 0).',
  },
  {
    id: 'cc43-5',
    ek: '4.3.A.4 / 2.C',
    prompt: 'Puck 1 enters along +x and scatters at +30° above +x off stationary Puck 2. How does Puck 2’s y-momentum compare?',
    options: ['p₂y = 0', 'p₂y = +p₁y', 'p₂y = −p₁y', 'p₂y = 2 p₁y'],
    correctIndex: 2,
    explanation: 'Initial y-momentum is 0, so p₁fy + p₂fy = 0 ⇒ p₂y = −p₁y.',
  },
];

export interface LabProcedureBlueprint43 {
  id: string;
  title: string;
  question: string;
  apparatus: string;
  controls: string;
  analysisPlan: string;
}

export const LAB_PROCEDURES_43: LabProcedureBlueprint43[] = [
  {
    id: 'proc-1d',
    title: '1. Verify 1D Momentum & COM Invariance',
    question: 'Does total momentum p_sys remain constant across elastic and inelastic collisions?',
    apparatus: 'Level frictionless air track, 2 dynamics carts with bumper/Velcro, dual photogates & digital balance.',
    controls: 'Level track with spirit level (F_ext = 0); keep m₁ and m₂ measured before each trial.',
    analysisPlan: 'Plot p₁ + p₂ after vs. p₁ + p₂ before across multiple trials; verify slope = 1.00 and v_cm constancy.',
  },
  {
    id: 'proc-boundary',
    title: '2. Test System Boundary & External Force',
    question: 'How does tilting the track (or adding fan thrust F_ext) alter p_sys vs. individual cart momenta?',
    apparatus: 'Air track, motion sensors recording x₁(t) and x₂(t), force probe or known incline angle θ.',
    controls: 'Compare horizontal (θ = 0°) against tilted (θ > 0°) runs using identical initial velocities.',
    analysisPlan: 'Graph p_sys(t) = m₁v₁ + m₂v₂; verify slope dp_sys/dt = F_net,ext and Δp_sys = ∫F_ext dt.',
  },
  {
    id: 'proc-2d',
    title: '3. Analyze 2D Glancing Collision',
    question: 'Are x- and y-components of linear momentum conserved independently in 2D?',
    apparatus: 'Air hockey table, overhead high-speed video camera, calibration meterstick, two pucks.',
    controls: 'Keep table level and friction negligible; track puck centers frame-by-frame before/after contact.',
    analysisPlan: 'Compute p₁fx + p₂fx vs. p₁ix and check |p₁fy + p₂fy| ≈ 0 within video tracking uncertainty.',
  },
];

export interface ProcedureCheck43 {
  id: string;
  ek: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const PROCEDURE_CHECKS_43: ProcedureCheck43[] = [
  {
    id: 'pc43-1',
    ek: '4.3.A.4 / 3.A',
    prompt: 'A student wants to verify momentum conservation during a collision on a lab track. Which first setup step minimizes F_net,ext?',
    options: [
      'Use identical masses for both carts',
      'Level the track so a pushed cart glides at constant velocity',
      'Always use Velcro for perfectly inelastic collisions',
      'Drop a third mass onto Cart 2 during impact',
    ],
    correctIndex: 1,
    explanation: 'If the track is tilted or has significant friction, F_net,ext ≠ 0 changes system momentum; leveling ensures constant v and F_ext ≈ 0.',
  },
  {
    id: 'pc43-2',
    ek: '4.3.A.1.i / 3.A',
    prompt: 'To measure v_cm(t) experimentally during a 2-cart collision, what minimum measurements are needed at each timestamp?',
    options: [
      'Only velocity of Cart 1',
      'Masses m₁, m₂ and both velocities v₁(t), v₂(t)',
      'Only spring bumper stiffness k',
      'Total kinetic energy K_i and K_f',
    ],
    correctIndex: 1,
    explanation: 'By 4.3.A.1.i, v_cm = (m₁v₁ + m₂v₂)/(m₁ + m₂), requiring both masses and both instantaneous velocities.',
  },
  {
    id: 'pc43-3',
    ek: '4.3.B.3 / 3.A',
    prompt: 'In an experiment with a fan attached to Cart 1 running continuously, a student finds p₁ + p₂ increases steadily. Why?',
    options: [
      'Conservation of momentum fails for fans',
      'Air pushes Cart 1 externally across the {Cart 1 + Cart 2} boundary',
      'Internal forces between Cart 1 and Cart 2 do not cancel',
      'Velocity was measured too close to the collision',
    ],
    correctIndex: 1,
    explanation: 'The fan pushes backward on surrounding air, so air exerts a net external forward force on {Cart 1 + Cart 2}. Including air in the system restores Δp = 0.',
  },
  {
    id: 'pc43-4',
    ek: '4.3.A.4 / 3.A',
    prompt: 'In a 2D air-table collision video lab, why must measurements be taken immediately before and immediately after impact?',
    options: [
      'To make restitution e equal 1.0',
      'To prevent tiny residual table friction from transferring external impulse over long times',
      'Because momentum conservation fails 1 second after impact',
      'So y-momentum equals x-momentum',
    ],
    correctIndex: 1,
    explanation: 'By 4.3.A.4, comparing states immediately before and after collision minimizes cumulative impulse J_ext = ∫F_friction dt.',
  },
];

export interface ClaimCard43 {
  id: string;
  ek: string;
  claim: string;
  isTrue: boolean;
  justification: string;
  testPreset: Partial<Conservation43Params>;
}

export const CLAIM_CARDS_43: ClaimCard43[] = [
  {
    id: 'cc43-card-1',
    ek: '4.3.A.1.ii',
    claim: 'In an inelastic collision where carts stick together and lose kinetic energy, the center-of-mass velocity v_cm also decreases.',
    isTrue: false,
    justification:
      'Refuted by 4.3.A.1.ii: With no net external force, total momentum is conserved so v_cm = p_sys / M stays constant even when kinetic energy drops!',
    testPreset: {
      mode: 'collision_1d',
      m1Kg: 2.0,
      v1iMs: 6.0,
      m2Kg: 4.0,
      v2iMs: 0.0,
      restitution: 0.0,
      simTimeS: 2.1,
    },
  },
  {
    id: 'cc43-card-2',
    ek: '4.3.B.2–3',
    claim: 'Whether a system’s momentum changes during a collision depends on how the system boundary is chosen.',
    isTrue: true,
    justification:
      'Supported by LO 4.3.B: Choosing {Cart 1 Only} leaves Cart 2 outside the boundary (Δp₁ ≠ 0), whereas choosing {Cart 1 + Cart 2} makes the collision force internal (Δp_sys = 0).',
    testPreset: {
      mode: 'system_boundary',
      selectedSystem: 'cart1_only',
      externalForceN: 0.0,
      sysTimeS: 2.1,
    },
  },
  {
    id: 'cc43-card-3',
    ek: '4.3.A.4',
    claim: 'When an object at rest explodes into fragments, total momentum remains zero even though total kinetic energy increases.',
    isTrue: true,
    justification:
      'Supported by 4.3.A.4: Internal explosion forces cancel in Newton’s 3rd law pairs (Σp_f = Σp_i = 0) while stored potential/chemical energy increases ΣK.',
    testPreset: {
      mode: 'explosion_recoil',
      explosionKind: 'burst_2d_3body',
      expInitVelMs: 0.0,
      expKickSpeedMs: 6.0,
      expTimeS: 2.0,
    },
  },
  {
    id: 'cc43-card-4',
    ek: '4.3.A.3.i',
    claim: 'When a light 1 kg cart hits a heavy 5 kg cart, the heavy cart exerts a larger impulse on the light cart than vice versa.',
    isTrue: false,
    justification:
      'Refuted by 4.3.A.3.i: Impulse pairs are equal and opposite (J₂→₁ = −J₁→₂). The light cart experiences a larger velocity change only because its mass is smaller.',
    testPreset: {
      mode: 'collision_1d',
      m1Kg: 1.0,
      v1iMs: 8.0,
      m2Kg: 5.0,
      v2iMs: 0.0,
      restitution: 1.0,
      simTimeS: 2.1,
    },
  },
  {
    id: 'cc43-card-5',
    ek: '4.3.B.1',
    claim: 'If an external force acts on {Cart 1 + Cart 2}, momentum is no longer conserved anywhere in the universe.',
    isTrue: false,
    justification:
      'Refuted by 4.3.B.1 & 4.3.B.3: Momentum transfers across the boundary to the environment (p_env = −∫F_ext dt), so {Carts + Environment} still keeps total momentum constant.',
    testPreset: {
      mode: 'system_boundary',
      selectedSystem: 'carts_plus_env',
      externalForceN: 6.0,
      sysTimeS: 2.1,
    },
  },
  {
    id: 'cc43-card-6',
    ek: '4.3.A.2',
    claim: 'In a 2D glancing collision on a frictionless table, x-momentum and y-momentum are conserved independently.',
    isTrue: true,
    justification:
      'Supported by 4.3.A.2 & Boundary Statement: Vector conservation p_sys = Σp_i requires both Σp_x and Σp_y to remain constant separately.',
    testPreset: {
      mode: 'collision_2d',
      c2dM1Kg: 2.0,
      c2dM2Kg: 3.0,
      c2dV1iMs: 8.0,
      c2dScatterDeg: 40,
      c2dV1fFrac: 0.7,
      show3DQualitative: false,
      c2dTimeS: 2.1,
    },
  },
];
