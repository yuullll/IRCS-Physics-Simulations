/**
 * AP Physics C: Mechanics — Topic 4.1 Linear Momentum
 * Pure deterministic physics engine for 3D/2D visualization, graphs, calculations,
 * functional-dependence scaling, and CED-aligned drills.
 *
 * Covers:
 * - LO 4.1.A: Describe the linear momentum of an object or system.
 * - 4.1.A.1: p = m * v
 * - 4.1.A.2: Momentum is a vector quantity with the same direction as velocity.
 * - 4.1.A.3.i: Collision model (|F_int| >> |F_ext| during interaction).
 * - 4.1.A.3.ii: Object model applies since only initial and final collision states are analyzed.
 * - 4.1.A.3.iii: Explosion model (internal forces move objects within the system apart).
 * - Suggested Skills: 1.C (Qualitative Graphs), 2.B (Calculations with Units),
 *   2.D (Functional Dependence / Scaling), 3.B (Apply Law/Model to Make a Claim).
 */

export type Momentum41Mode =
  | 'vector_lab'
  | 'collision_model'
  | 'object_model'
  | 'explosion_lab';

export type ObjectModelView = 'compare' | 'extended' | 'point_mass';

export type Momentum41ChartMetric = 'momentum' | 'force' | 'scaling';

export interface Momentum41Params {
  mode: Momentum41Mode;

  // Mode 1: Vector Lab (4.1.A.1 & 4.1.A.2)
  vectorSystemMode: 'single' | 'two_body';
  m1Kg: number;
  v1MagMs: number;
  v1AngleDeg: number;
  m2Kg: number;
  v2MagMs: number;
  v2AngleDeg: number;
  vectorTimeS: number;

  // Mode 2: Collision Model (4.1.A.3.i)
  collM1Kg: number;
  collM2Kg: number;
  collV1iMs: number;
  collV2iMs: number;
  collRestitution: number; // 0 = perfectly inelastic, 1 = elastic
  collDurationS: number; // contact duration Δt_coll (0.04s .. 0.60s)
  collExternalForceN: number; // net external force F_ext (-25N .. +25N)
  collElapsedS: number; // animation clock 0 .. 4.0s

  // Mode 3: Object Model (4.1.A.3.ii)
  objView: ObjectModelView;
  objM1Kg: number;
  objM2Kg: number;
  objV1iMs: number;
  objV2iMs: number;
  objRestitution: number;
  objElapsedS: number; // 0 .. 4.0s

  // Mode 4: Explosion Lab (4.1.A.3.iii)
  expM1Kg: number;
  expM2Kg: number;
  expInitialVelMs: number; // initial system velocity v_0 (-4 .. +4 m/s)
  expInternalEnergyJ: number; // stored spring/explosive energy E_int (8 .. 120 J)
  expElapsedS: number; // 0 .. 4.2s (detonation at t = 1.0s)

  // Shared 3D Visual Overlays
  showMomentumVectors: boolean;
  showVelocityVectors: boolean;
  showForceVectors: boolean;
  showComMarker: boolean;
}

export const DEFAULT_MOMENTUM41_PARAMS: Momentum41Params = {
  mode: 'vector_lab',

  vectorSystemMode: 'two_body',
  m1Kg: 3.0,
  v1MagMs: 4.0,
  v1AngleDeg: 25,
  m2Kg: 2.0,
  v2MagMs: 5.0,
  v2AngleDeg: -35,
  vectorTimeS: 0.6,

  collM1Kg: 2.0,
  collM2Kg: 3.0,
  collV1iMs: 5.0,
  collV2iMs: -2.0,
  collRestitution: 0.85,
  collDurationS: 0.08,
  collExternalForceN: 0.5,
  collElapsedS: 1.65,

  objView: 'compare',
  objM1Kg: 2.5,
  objM2Kg: 1.5,
  objV1iMs: 4.0,
  objV2iMs: -2.0,
  objRestitution: 0.5,
  objElapsedS: 1.65,

  expM1Kg: 1.5,
  expM2Kg: 4.5,
  expInitialVelMs: 0.0,
  expInternalEnergyJ: 48,
  expElapsedS: 1.9,

  showMomentumVectors: true,
  showVelocityVectors: true,
  showForceVectors: true,
  showComMarker: true,
};

export interface Vec2D {
  x: number;
  y: number;
}

export interface VectorBodyState {
  massKg: number;
  v: Vec2D;
  vMag: number;
  vAngleDeg: number;
  p: Vec2D;
  pMag: number;
  pAngleDeg: number;
  keJ: number;
  /** Cosine of angle between v and p (always +1 when vMag > 0) */
  directionAlignmentCos: number;
}

export interface VectorLabEval {
  body1: VectorBodyState;
  body2: VectorBodyState;
  pSys: Vec2D;
  pSysMag: number;
  pSysAngleDeg: number;
  totalMassKg: number;
  vCom: Vec2D;
  keSysJ: number;
  pos1: Vec2D;
  pos2: Vec2D;
}

export type InteractionPhase = 'before' | 'during' | 'after';

export interface CollisionEval {
  tImpactStart: number;
  tImpactEnd: number;
  tImpactCenter: number;
  phase: InteractionPhase;
  contactProgress: number; // 0..1 during impact
  p1i: number;
  p2i: number;
  pSysI: number;
  /** Ideal isolated post-collision velocities (F_ext = 0) */
  v1fIdeal: number;
  v2fIdeal: number;
  /** Actual post-collision velocities including F_ext impulse during Δt_coll */
  v1fActual: number;
  v2fActual: number;
  p1fActual: number;
  p2fActual: number;
  pSysFActual: number;
  /** Instantaneous velocities, momenta, and track positions at collElapsedS */
  v1Now: number;
  v2Now: number;
  p1Now: number;
  p2Now: number;
  pSysNow: number;
  x1Now: number;
  x2Now: number;
  xComNow: number;
  vComNow: number;
  /** Force comparison for 4.1.A.3.i */
  avgInternalForceN: number;
  peakInternalForceN: number;
  fIntNowN: number; // signed force on cart 1 by cart 2 at tNow
  fExtN: number;
  forceRatioIntOverExt: number;
  externalImpulseNs: number;
  relativeMomentumDriftPct: number;
  modelValidity: 'valid' | 'marginal' | 'invalid';
}

export interface ObjectModelEval {
  phase: InteractionPhase;
  contactProgress: number;
  bumperCompressionFrac: number; // 0..1 visual deformation in extended view
  v1i: number;
  v2i: number;
  v1f: number;
  v2f: number;
  p1i: number;
  p2i: number;
  p1f: number;
  p2f: number;
  pSysI: number;
  pSysF: number;
  v1Now: number;
  v2Now: number;
  p1Now: number;
  p2Now: number;
  x1Now: number;
  x2Now: number;
  xComNow: number;
  keInitialJ: number;
  keFinalJ: number;
  keLostJ: number;
}

export interface ExplosionEval {
  tDetonate: number;
  tPushEnd: number;
  phase: InteractionPhase;
  pushProgress: number; // 0..1 during spring release
  totalMassKg: number;
  pSysI: number;
  v1RelMs: number; // negative (left)
  v2RelMs: number; // positive (right)
  v1fMs: number;
  v2fMs: number;
  p1f: number;
  p2f: number;
  pSysF: number;
  speedRatioV1OverV2Rel: number; // m2 / m1
  keInitialJ: number;
  keFinalJ: number;
  deltaKeJ: number; // equals expInternalEnergyJ
  v1Now: number;
  v2Now: number;
  p1Now: number;
  p2Now: number;
  pSysNow: number;
  x1Now: number;
  x2Now: number;
  xComNow: number;
  fIntNowN: number; // magnitude of internal push force right now
  peakInternalForceN: number;
}

export interface Momentum41Evaluation {
  vectorLab: VectorLabEval;
  collision: CollisionEval;
  objectModel: ObjectModelEval;
  explosion: ExplosionEval;
  keyInsight: string;
}

export interface Momentum41Trial {
  id: number;
  mode: Momentum41Mode;
  label: string;
  xVal: number;
  yVal: number;
}

export interface ChartPoint41 {
  x: number;
  y1: number;
  y2?: number;
  y3?: number;
}

export interface ChartSeries41 {
  title: string;
  xLabel: string;
  yLabel: string;
  legend1: string;
  legend2?: string;
  legend3?: string;
  yMin: number;
  yMax: number;
  cursorX: number;
  cursorY1: number;
  points: ChartPoint41[];
}

export interface CalcStep41 {
  step: string;
  formula: string;
  substitution: string;
  result: string;
}

export interface ScalingRow41 {
  change: string;
  variableLaw: string;
  factor: string;
  newValue: string;
}

export interface DrillItem41 {
  id: string;
  mode: Momentum41Mode;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClaimItem41 {
  id: string;
  ekCode: string;
  title: string;
  claim: string;
  evidence: string;
  preset: Partial<Momentum41Params>;
}

export function clamp41(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function smoothStep(u: number): number {
  const c = clamp41(u, 0, 1);
  return c * c * (3 - 2 * c);
}

/** Half-sine pulse integral from 0..u normalized so integral over 0..1 equals 1 */
function halfSineIntegral(u: number): number {
  const c = clamp41(u, 0, 1);
  return 0.5 * (1 - Math.cos(Math.PI * c));
}

/** Normalized half-sine pulse shape (peak = pi/2 so mean = 1) */
function halfSinePulse(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return (Math.PI / 2) * Math.sin(Math.PI * u);
}

// ============================================================================
// MODE 1: VECTOR LAB (4.1.A.1 & 4.1.A.2)
// ============================================================================
export function evaluateVectorLab41(params: Momentum41Params): VectorLabEval {
  const r1 = degToRad(params.v1AngleDeg);
  const v1: Vec2D = {
    x: params.v1MagMs * Math.cos(r1),
    y: params.v1MagMs * Math.sin(r1),
  };
  const p1: Vec2D = { x: params.m1Kg * v1.x, y: params.m1Kg * v1.y };
  const p1Mag = Math.hypot(p1.x, p1.y);
  const body1: VectorBodyState = {
    massKg: params.m1Kg,
    v: v1,
    vMag: params.v1MagMs,
    vAngleDeg: params.v1AngleDeg,
    p: p1,
    pMag: p1Mag,
    pAngleDeg: p1Mag > 1e-9 ? radToDeg(Math.atan2(p1.y, p1.x)) : params.v1AngleDeg,
    keJ: 0.5 * params.m1Kg * params.v1MagMs * params.v1MagMs,
    directionAlignmentCos:
      params.v1MagMs > 1e-9 && p1Mag > 1e-9
        ? (v1.x * p1.x + v1.y * p1.y) / (params.v1MagMs * p1Mag)
        : 1,
  };

  const r2 = degToRad(params.v2AngleDeg);
  const v2: Vec2D = {
    x: params.v2MagMs * Math.cos(r2),
    y: params.v2MagMs * Math.sin(r2),
  };
  const p2: Vec2D = { x: params.m2Kg * v2.x, y: params.m2Kg * v2.y };
  const p2Mag = Math.hypot(p2.x, p2.y);
  const body2: VectorBodyState = {
    massKg: params.m2Kg,
    v: v2,
    vMag: params.v2MagMs,
    vAngleDeg: params.v2AngleDeg,
    p: p2,
    pMag: p2Mag,
    pAngleDeg: p2Mag > 1e-9 ? radToDeg(Math.atan2(p2.y, p2.x)) : params.v2AngleDeg,
    keJ: 0.5 * params.m2Kg * params.v2MagMs * params.v2MagMs,
    directionAlignmentCos:
      params.v2MagMs > 1e-9 && p2Mag > 1e-9
        ? (v2.x * p2.x + v2.y * p2.y) / (params.v2MagMs * p2Mag)
        : 1,
  };

  const isTwoBody = params.vectorSystemMode === 'two_body';
  const pSys: Vec2D = isTwoBody
    ? { x: p1.x + p2.x, y: p1.y + p2.y }
    : { x: p1.x, y: p1.y };
  const pSysMag = Math.hypot(pSys.x, pSys.y);
  const pSysAngleDeg = pSysMag > 1e-6 ? radToDeg(Math.atan2(pSys.y, pSys.x)) : 0;
  const totalMassKg = isTwoBody ? params.m1Kg + params.m2Kg : params.m1Kg;
  const vCom: Vec2D = { x: pSys.x / totalMassKg, y: pSys.y / totalMassKg };
  const keSysJ = isTwoBody ? body1.keJ + body2.keJ : body1.keJ;

  // Bounded cyclic glide on the 2D air table with clean lane separation
  const cycleT = ((params.vectorTimeS % 3.2) + 3.2) % 3.2 - 1.6;
  const scalePos = 0.14;
  const base1: Vec2D = isTwoBody ? { x: -1.75, y: 1.45 } : { x: -0.35, y: 0.0 };
  const base2: Vec2D = { x: -1.75, y: -1.35 };
  const pos1: Vec2D = {
    x: clamp41(base1.x + v1.x * cycleT * scalePos, -3.5, 0.8),
    y: clamp41(base1.y + v1.y * cycleT * scalePos, 0.45, 2.25),
  };
  const pos2: Vec2D = {
    x: clamp41(base2.x + v2.x * cycleT * scalePos, -3.5, 0.8),
    y: clamp41(base2.y + v2.y * cycleT * scalePos, -2.25, -0.45),
  };

  return {
    body1,
    body2,
    pSys,
    pSysMag,
    pSysAngleDeg,
    totalMassKg,
    vCom,
    keSysJ,
    pos1,
    pos2,
  };
}

// ============================================================================
// MODE 2: COLLISION MODEL (4.1.A.3.i — |F_int| >> |F_ext|)
// ============================================================================
export function evaluateCollisionModel41(params: Momentum41Params): CollisionEval {
  const m1 = params.collM1Kg;
  const m2 = params.collM2Kg;
  const mTot = m1 + m2;
  const v1i = params.collV1iMs;
  const v2i = params.collV2iMs;
  const e = clamp41(params.collRestitution, 0, 1);
  const dtColl = clamp41(params.collDurationS, 0.03, 0.8);
  const fExt = params.collExternalForceN;

  const tImpactCenter = 1.6;
  const tImpactStart = tImpactCenter - dtColl * 0.5;
  const tImpactEnd = tImpactCenter + dtColl * 0.5;
  const t = clamp41(params.collElapsedS, 0, 4.0);

  const p1i = m1 * v1i;
  const p2i = m2 * v2i;
  const pSysI = p1i + p2i;

  // Ideal isolated collision outcome (F_ext = 0)
  // Note: collision only transfers internal impulse if carts approach (v1i > v2i)
  const closingSpeed = Math.max(0, v1i - v2i);
  const jIntMag = ((1 + e) * (m1 * m2) * closingSpeed) / mTot; // internal impulse magnitude transferred

  const v1fIdeal = v1i - jIntMag / m1;
  const v2fIdeal = v2i + jIntMag / m2;

  // External impulse during interaction window (distributed proportionally by mass as a uniform field/tilt)
  const extAccel = fExt / mTot;
  const externalImpulseNs = fExt * dtColl;
  const v1fActual = v1fIdeal + extAccel * dtColl;
  const v2fActual = v2fIdeal + extAccel * dtColl;

  const p1fActual = m1 * v1fActual;
  const p2fActual = m2 * v2fActual;
  const pSysFActual = p1fActual + p2fActual;

  const avgInternalForceN = jIntMag / dtColl;
  const peakInternalForceN = avgInternalForceN * (Math.PI / 2);
  const absExt = Math.abs(fExt);
  const forceRatioIntOverExt =
    absExt < 1e-4 ? (avgInternalForceN > 0 ? 999 : 1) : avgInternalForceN / absExt;

  const charMomentum = Math.max(1.0, Math.abs(p1i) + Math.abs(p2i));
  const relativeMomentumDriftPct = (Math.abs(pSysFActual - pSysI) / charMomentum) * 100;

  let modelValidity: 'valid' | 'marginal' | 'invalid';
  if (forceRatioIntOverExt >= 10 && relativeMomentumDriftPct <= 5) {
    modelValidity = 'valid';
  } else if (forceRatioIntOverExt >= 3 && relativeMomentumDriftPct <= 18) {
    modelValidity = 'marginal';
  } else {
    modelValidity = 'invalid';
  }

  // Kinematics along track (impact occurs at xContact = 0 with cart half-length 0.48 m)
  const halfLen = 0.48;
  const x1AtImpact = -halfLen;
  const x2AtImpact = halfLen;

  let phase: InteractionPhase = 'before';
  let contactProgress = 0;
  let v1Now = v1i;
  let v2Now = v2i;
  let x1Now = x1AtImpact;
  let x2Now = x2AtImpact;
  let fIntNowN = 0;

  if (t < tImpactStart) {
    phase = 'before';
    const dtBefore = t - tImpactStart; // negative
    v1Now = v1i;
    v2Now = v2i;
    x1Now = x1AtImpact + v1i * dtBefore * 0.42;
    x2Now = x2AtImpact + v2i * dtBefore * 0.42;
  } else if (t <= tImpactEnd) {
    phase = 'during';
    contactProgress = (t - tImpactStart) / dtColl;
    const frac = halfSineIntegral(contactProgress);
    const dtInto = t - tImpactStart;
    v1Now = v1i - (jIntMag / m1) * frac + extAccel * dtInto;
    v2Now = v2i + (jIntMag / m2) * frac + extAccel * dtInto;
    // Slight bumper squish during contact
    const squish = 0.08 * Math.sin(Math.PI * contactProgress);
    const driftShift = 0.5 * extAccel * dtInto * dtInto * 0.42;
    x1Now = x1AtImpact + squish + driftShift;
    x2Now = x2AtImpact - squish + driftShift;
    fIntNowN = -avgInternalForceN * halfSinePulse(contactProgress);
  } else {
    phase = 'after';
    contactProgress = 1;
    const dtAfter = t - tImpactEnd;
    // Apply external acceleration post-collision too only if significant, or keep clear post-state velocities
    v1Now = v1fActual;
    v2Now = v2fActual;
    const endShift = 0.5 * extAccel * dtColl * dtColl * 0.42;
    x1Now = x1AtImpact + endShift + v1fActual * dtAfter * 0.42;
    x2Now = x2AtImpact + endShift + v2fActual * dtAfter * 0.42;
  }

  x1Now = clamp41(x1Now, -4.6, 4.1);
  x2Now = clamp41(x2Now, -4.1, 4.6);
  if (x2Now - x1Now < halfLen * 1.65) {
    const mid = 0.5 * (x1Now + x2Now);
    x1Now = mid - halfLen * 0.825;
    x2Now = mid + halfLen * 0.825;
  }

  const p1Now = m1 * v1Now;
  const p2Now = m2 * v2Now;
  const pSysNow = p1Now + p2Now;
  const xComNow = (m1 * x1Now + m2 * x2Now) / mTot;
  const vComNow = pSysNow / mTot;

  return {
    tImpactStart,
    tImpactEnd,
    tImpactCenter,
    phase,
    contactProgress,
    p1i,
    p2i,
    pSysI,
    v1fIdeal,
    v2fIdeal,
    v1fActual,
    v2fActual,
    p1fActual,
    p2fActual,
    pSysFActual,
    v1Now,
    v2Now,
    p1Now,
    p2Now,
    pSysNow,
    x1Now,
    x2Now,
    xComNow,
    vComNow,
    avgInternalForceN,
    peakInternalForceN,
    fIntNowN,
    fExtN: fExt,
    forceRatioIntOverExt,
    externalImpulseNs,
    relativeMomentumDriftPct,
    modelValidity,
  };
}

// ============================================================================
// MODE 3: OBJECT MODEL (4.1.A.3.ii — Initial & Final States Only)
// ============================================================================
export function evaluateObjectModel41(params: Momentum41Params): ObjectModelEval {
  const m1 = params.objM1Kg;
  const m2 = params.objM2Kg;
  const mTot = m1 + m2;
  const v1i = params.objV1iMs;
  const v2i = params.objV2iMs;
  const e = clamp41(params.objRestitution, 0, 1);
  const dtColl = 0.36; // slightly widened visually so students can inspect bumper compression
  const tStart = 1.6 - dtColl * 0.5;
  const tEnd = 1.6 + dtColl * 0.5;
  const t = clamp41(params.objElapsedS, 0, 4.0);

  const closing = Math.max(0, v1i - v2i);
  const jMag = ((1 + e) * (m1 * m2) * closing) / mTot;
  const v1f = v1i - jMag / m1;
  const v2f = v2i + jMag / m2;

  const p1i = m1 * v1i;
  const p2i = m2 * v2i;
  const p1f = m1 * v1f;
  const p2f = m2 * v2f;
  const pSysI = p1i + p2i;
  const pSysF = p1f + p2f;

  const keInitialJ = 0.5 * m1 * v1i * v1i + 0.5 * m2 * v2i * v2i;
  const keFinalJ = 0.5 * m1 * v1f * v1f + 0.5 * m2 * v2f * v2f;
  const keLostJ = Math.max(0, keInitialJ - keFinalJ);

  const halfLen = 0.52;
  let phase: InteractionPhase = 'before';
  let contactProgress = 0;
  let bumperCompressionFrac = 0;
  let v1Now = v1i;
  let v2Now = v2i;
  let x1Now = -halfLen;
  let x2Now = halfLen;

  if (t < tStart) {
    phase = 'before';
    const dt = t - tStart;
    x1Now = -halfLen + v1i * dt * 0.44;
    x2Now = halfLen + v2i * dt * 0.44;
  } else if (t <= tEnd) {
    phase = 'during';
    contactProgress = (t - tStart) / dtColl;
    bumperCompressionFrac = Math.sin(Math.PI * contactProgress);
    const frac = halfSineIntegral(contactProgress);
    v1Now = v1i + (v1f - v1i) * frac;
    v2Now = v2i + (v2f - v2i) * frac;
    x1Now = -halfLen + 0.14 * bumperCompressionFrac;
    x2Now = halfLen - 0.14 * bumperCompressionFrac;
  } else {
    phase = 'after';
    contactProgress = 1;
    const dt = t - tEnd;
    v1Now = v1f;
    v2Now = v2f;
    x1Now = -halfLen + v1f * dt * 0.44;
    x2Now = halfLen + v2f * dt * 0.44;
  }

  x1Now = clamp41(x1Now, -4.5, 4.0);
  x2Now = clamp41(x2Now, -4.0, 4.5);

  const p1Now = m1 * v1Now;
  const p2Now = m2 * v2Now;
  const xComNow = (m1 * x1Now + m2 * x2Now) / mTot;

  return {
    phase,
    contactProgress,
    bumperCompressionFrac,
    v1i,
    v2i,
    v1f,
    v2f,
    p1i,
    p2i,
    p1f,
    p2f,
    pSysI,
    pSysF,
    v1Now,
    v2Now,
    p1Now,
    p2Now,
    x1Now,
    x2Now,
    xComNow,
    keInitialJ,
    keFinalJ,
    keLostJ,
  };
}

// ============================================================================
// MODE 4: EXPLOSION LAB (4.1.A.3.iii — Internal Separation Forces)
// ============================================================================
export function evaluateExplosionLab41(params: Momentum41Params): ExplosionEval {
  const m1 = params.expM1Kg;
  const m2 = params.expM2Kg;
  const mTot = m1 + m2;
  const v0 = params.expInitialVelMs;
  const eInt = Math.max(0.5, params.expInternalEnergyJ);

  // Conservation of momentum in COM frame: m1*v1Rel + m2*v2Rel = 0
  // Energy release: 1/2 m1 v1Rel^2 + 1/2 m2 v2Rel^2 = eInt
  // => v1Rel = -sqrt(2 * eInt * m2 / (m1 * (m1 + m2)))
  // => v2Rel = +sqrt(2 * eInt * m1 / (m2 * (m1 + m2)))
  const v1RelMs = -Math.sqrt((2 * eInt * m2) / (m1 * mTot));
  const v2RelMs = Math.sqrt((2 * eInt * m1) / (m2 * mTot));

  const v1fMs = v0 + v1RelMs;
  const v2fMs = v0 + v2RelMs;

  const pSysI = mTot * v0;
  const p1f = m1 * v1fMs;
  const p2f = m2 * v2fMs;
  const pSysF = p1f + p2f;

  const keInitialJ = 0.5 * mTot * v0 * v0;
  const keFinalJ = 0.5 * m1 * v1fMs * v1fMs + 0.5 * m2 * v2fMs * v2fMs;
  const deltaKeJ = keFinalJ - keInitialJ;

  const tDetonate = 1.0;
  const dtPush = 0.22;
  const tPushEnd = tDetonate + dtPush;
  const t = clamp41(params.expElapsedS, 0, 4.2);

  const jPush = Math.abs(m1 * v1RelMs);
  const avgForceN = jPush / dtPush;
  const peakInternalForceN = avgForceN * (Math.PI / 2);

  const halfTouch = 0.44;
  // Center of mass glides smoothly at constant velocity v0 from xCom(0) = -v0 * 0.5
  const xCom0 = clamp41(-v0 * 0.55, -2.2, 2.2);
  const xComNow = clamp41(xCom0 + v0 * t * 0.36, -3.4, 3.4);

  let phase: InteractionPhase = 'before';
  let pushProgress = 0;
  let v1Now = v0;
  let v2Now = v0;
  let fIntNowN = 0;
  let sepOffset1 = -halfTouch;
  let sepOffset2 = halfTouch;

  if (t < tDetonate) {
    phase = 'before';
    v1Now = v0;
    v2Now = v0;
  } else if (t <= tPushEnd) {
    phase = 'during';
    pushProgress = (t - tDetonate) / dtPush;
    const frac = halfSineIntegral(pushProgress);
    v1Now = v0 + v1RelMs * frac;
    v2Now = v0 + v2RelMs * frac;
    fIntNowN = avgForceN * halfSinePulse(pushProgress);
    const dtInto = t - tDetonate;
    sepOffset1 = -halfTouch + v1RelMs * 0.5 * frac * dtInto * 0.32;
    sepOffset2 = halfTouch + v2RelMs * 0.5 * frac * dtInto * 0.32;
  } else {
    phase = 'after';
    pushProgress = 1;
    v1Now = v1fMs;
    v2Now = v2fMs;
    const dtAfter = t - tPushEnd;
    const endOff1 = v1RelMs * 0.5 * dtPush * 0.32;
    const endOff2 = v2RelMs * 0.5 * dtPush * 0.32;
    sepOffset1 = -halfTouch + endOff1 + v1RelMs * dtAfter * 0.32;
    sepOffset2 = halfTouch + endOff2 + v2RelMs * dtAfter * 0.32;
  }

  const x1Now = clamp41(xComNow + sepOffset1, -4.7, 4.3);
  const x2Now = clamp41(xComNow + sepOffset2, -4.3, 4.7);
  const p1Now = m1 * v1Now;
  const p2Now = m2 * v2Now;
  const pSysNow = p1Now + p2Now;

  return {
    tDetonate,
    tPushEnd,
    phase,
    pushProgress,
    totalMassKg: mTot,
    pSysI,
    v1RelMs,
    v2RelMs,
    v1fMs,
    v2fMs,
    p1f,
    p2f,
    pSysF,
    speedRatioV1OverV2Rel: m2 / m1,
    keInitialJ,
    keFinalJ,
    deltaKeJ,
    v1Now,
    v2Now,
    p1Now,
    p2Now,
    pSysNow,
    x1Now,
    x2Now,
    xComNow,
    fIntNowN,
    peakInternalForceN,
  };
}

// ============================================================================
// MASTER EVALUATION + KEY INSIGHT
// ============================================================================
export function evaluateMomentum41(params: Momentum41Params): Momentum41Evaluation {
  const vectorLab = evaluateVectorLab41(params);
  const collision = evaluateCollisionModel41(params);
  const objectModel = evaluateObjectModel41(params);
  const explosion = evaluateExplosionLab41(params);

  let keyInsight = '';
  if (params.mode === 'vector_lab') {
    if (params.vectorSystemMode === 'single') {
      keyInsight = `p = m·v = ${vectorLab.body1.pMag.toFixed(1)} kg·m/s at ${vectorLab.body1.pAngleDeg.toFixed(0)}° — identical in direction to velocity v (4.1.A.1 & 4.1.A.2).`;
    } else if (vectorLab.pSysMag < 0.35 && vectorLab.keSysJ > 1.0) {
      keyInsight = `Opposite momenta cancel to |p_sys| ≈ ${vectorLab.pSysMag.toFixed(2)} kg·m/s, yet scalar kinetic energy stays K_sys = ${vectorLab.keSysJ.toFixed(1)} J (vector vs. scalar).`;
    } else {
      keyInsight = `System momentum adds vectorially: p_sys = p₁ + p₂ = (${vectorLab.pSys.x.toFixed(1)}, ${vectorLab.pSys.y.toFixed(1)}) kg·m/s, magnitude ${vectorLab.pSysMag.toFixed(1)} kg·m/s.`;
    }
  } else if (params.mode === 'collision_model') {
    if (collision.modelValidity === 'valid') {
      keyInsight = `Collision model valid: |F_int| ≈ ${collision.avgInternalForceN.toFixed(0)} N is ${collision.forceRatioIntOverExt >= 500 ? '≫' : `${collision.forceRatioIntOverExt.toFixed(1)}×`} larger than |F_ext| = ${Math.abs(collision.fExtN).toFixed(1)} N (4.1.A.3.i).`;
    } else if (collision.modelValidity === 'marginal') {
      keyInsight = `Borderline collision approximation: F_ext = ${collision.fExtN.toFixed(1)} N over Δt = ${params.collDurationS.toFixed(2)} s shifts p_sys by ${collision.relativeMomentumDriftPct.toFixed(1)}%.`;
    } else {
      keyInsight = `Collision model breaks down: |F_ext| is NOT negligible compared to |F_int| (${collision.forceRatioIntOverExt.toFixed(1)}×), causing ${collision.relativeMomentumDriftPct.toFixed(1)}% external momentum drift!`;
    }
  } else if (params.mode === 'object_model') {
    keyInsight = `Object model proof (4.1.A.3.ii): despite bumper compression during impact, initial p_sys = ${objectModel.pSysI.toFixed(1)} and final p_sys = ${objectModel.pSysF.toFixed(1)} kg·m/s match identically.`;
  } else {
    keyInsight = `Explosion model (4.1.A.3.iii): internal latch gives |v₁,rel|/|v₂,rel| = m₂/m₁ = ${explosion.speedRatioV1OverV2Rel.toFixed(2)}× while p_sys stays ${explosion.pSysF.toFixed(1)} kg·m/s and COM glides smoothly.`;
  }

  return {
    vectorLab,
    collision,
    objectModel,
    explosion,
    keyInsight,
  };
}

// ============================================================================
// SKILL 1.C — QUALITATIVE / QUANTITATIVE GRAPH BUILDER
// ============================================================================
export function buildChartSeries41(
  params: Momentum41Params,
  metric: Momentum41ChartMetric,
): ChartSeries41 {
  const ev = evaluateMomentum41(params);
  const points: ChartPoint41[] = [];

  if (params.mode === 'vector_lab') {
    if (metric === 'scaling') {
      // p vs v for current m1 and 2*m1
      const vMax = 10;
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const v = (i / steps) * vMax;
        points.push({
          x: v,
          y1: params.m1Kg * v,
          y2: params.m2Kg * v,
        });
      }
      const yMax = Math.max(10, Math.max(params.m1Kg, params.m2Kg) * vMax * 1.1);
      return {
        title: 'Linear Momentum |p| vs. Speed v (Slope = m)',
        xLabel: 'Speed v (m/s)',
        yLabel: '|p| (kg·m/s)',
        legend1: `Body 1 (m₁=${params.m1Kg.toFixed(1)} kg)`,
        legend2: `Body 2 (m₂=${params.m2Kg.toFixed(1)} kg)`,
        yMin: 0,
        yMax,
        cursorX: params.v1MagMs,
        cursorY1: ev.vectorLab.body1.pMag,
        points,
      };
    }

    if (metric === 'force') {
      // p_x(θ) and p_y(θ) as angle sweeps -180..+180
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const deg = -180 + (i / steps) * 360;
        const rad = degToRad(deg);
        points.push({
          x: deg,
          y1: ev.vectorLab.body1.pMag * Math.cos(rad),
          y2: ev.vectorLab.body1.pMag * Math.sin(rad),
        });
      }
      const amp = Math.max(5, ev.vectorLab.body1.pMag * 1.18);
      return {
        title: 'Vector Components pₓ(θ) & pᵧ(θ) vs. Velocity Angle',
        xLabel: 'Velocity Direction θ (°)',
        yLabel: 'Component (kg·m/s)',
        legend1: 'pₓ = m v cos θ',
        legend2: 'pᵧ = m v sin θ',
        yMin: -amp,
        yMax: amp,
        cursorX: params.v1AngleDeg,
        cursorY1: ev.vectorLab.body1.p.x,
        points,
      };
    }

    // Default 'momentum': p vs mass m at current speed v1 and v2
    const mMax = 8;
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const m = 0.5 + (i / steps) * (mMax - 0.5);
      points.push({
        x: m,
        y1: m * params.v1MagMs,
        y2: m * params.v2MagMs,
      });
    }
    const yMax = Math.max(10, mMax * Math.max(params.v1MagMs, params.v2MagMs) * 1.1);
    return {
      title: 'Momentum Magnitude |p| vs. Mass m (Slope = |v|)',
      xLabel: 'Mass m (kg)',
      yLabel: '|p| (kg·m/s)',
      legend1: `At v₁ = ${params.v1MagMs.toFixed(1)} m/s`,
      legend2: `At v₂ = ${params.v2MagMs.toFixed(1)} m/s`,
      yMin: 0,
      yMax,
      cursorX: params.m1Kg,
      cursorY1: ev.vectorLab.body1.pMag,
      points,
    };
  }

  if (params.mode === 'collision_model') {
    const steps = 64;
    if (metric === 'force') {
      // Zoomed window around collision: F_int(t) vs F_ext(t)
      const tSpan = Math.max(0.5, params.collDurationS * 2.4);
      const tLo = Math.max(0, ev.collision.tImpactCenter - tSpan * 0.5);
      const tHi = Math.min(4.0, ev.collision.tImpactCenter + tSpan * 0.5);
      let yMax = Math.max(15, Math.abs(params.collExternalForceN) * 1.6);
      let yMin = -yMax;
      for (let i = 0; i <= steps; i++) {
        const t = tLo + (i / steps) * (tHi - tLo);
        const sub = evaluateCollisionModel41({ ...params, collElapsedS: t });
        const f1 = sub.fIntNowN;
        const f2 = -sub.fIntNowN;
        const fe = sub.fExtN;
        yMax = Math.max(yMax, f1, f2, fe);
        yMin = Math.min(yMin, f1, f2, fe);
        points.push({ x: t, y1: f2, y2: f1, y3: fe });
      }
      const pad = Math.max(5, (yMax - yMin) * 0.12);
      return {
        title: 'Internal Impact Spike F_int(t) vs. External Force F_ext',
        xLabel: 'Time t (s)',
        yLabel: 'Force (N)',
        legend1: 'F_int (on 2)',
        legend2: 'F_int (on 1)',
        legend3: 'F_ext (net)',
        yMin: yMin - pad,
        yMax: yMax + pad,
        cursorX: clamp41(params.collElapsedS, tLo, tHi),
        cursorY1: -ev.collision.fIntNowN,
        points,
      };
    }

    // Momentum vs time p1(t), p2(t), p_sys(t)
    let yMin = -8;
    let yMax = 8;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 3.6;
      const sub = evaluateCollisionModel41({ ...params, collElapsedS: t });
      yMin = Math.min(yMin, sub.p1Now, sub.p2Now, sub.pSysNow);
      yMax = Math.max(yMax, sub.p1Now, sub.p2Now, sub.pSysNow);
      points.push({ x: t, y1: sub.pSysNow, y2: sub.p1Now, y3: sub.p2Now });
    }
    const pad = Math.max(2, (yMax - yMin) * 0.14);
    return {
      title: 'Collision Momentum-Time Sketch p(t)',
      xLabel: 'Time t (s)',
      yLabel: 'pₓ (kg·m/s)',
      legend1: 'p_sys(t)',
      legend2: 'p₁(t)',
      legend3: 'p₂(t)',
      yMin: yMin - pad,
      yMax: yMax + pad,
      cursorX: clamp41(params.collElapsedS, 0, 3.6),
      cursorY1: ev.collision.pSysNow,
      points,
    };
  }

  if (params.mode === 'object_model') {
    const steps = 60;
    let yMin = -8;
    let yMax = 8;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 3.6;
      const sub = evaluateObjectModel41({ ...params, objElapsedS: t });
      if (metric === 'force') {
        const comp = sub.bumperCompressionFrac * 100;
        yMin = 0;
        yMax = 115;
        points.push({ x: t, y1: comp, y2: sub.phase === 'during' ? 100 : 0 });
      } else {
        yMin = Math.min(yMin, sub.p1Now, sub.p2Now, sub.pSysI);
        yMax = Math.max(yMax, sub.p1Now, sub.p2Now, sub.pSysI);
        points.push({ x: t, y1: sub.pSysI, y2: sub.p1Now, y3: sub.p2Now });
      }
    }
    if (metric === 'force') {
      return {
        title: 'Internal Deformation Window (Hidden in Object Model)',
        xLabel: 'Time t (s)',
        yLabel: 'Bumper Compression (%)',
        legend1: 'Bumper Squish %',
        legend2: 'Contact Envelope',
        yMin: 0,
        yMax: 115,
        cursorX: clamp41(params.objElapsedS, 0, 3.6),
        cursorY1: ev.objectModel.bumperCompressionFrac * 100,
        points,
      };
    }
    const pad = Math.max(2, (yMax - yMin) * 0.14);
    return {
      title: 'Initial & Final State Momentum Sketch (Object Model)',
      xLabel: 'Time t (s)',
      yLabel: 'pₓ (kg·m/s)',
      legend1: 'p_sys (const)',
      legend2: 'p₁(t)',
      legend3: 'p₂(t)',
      yMin: yMin - pad,
      yMax: yMax + pad,
      cursorX: clamp41(params.objElapsedS, 0, 3.6),
      cursorY1: ev.objectModel.pSysI,
      points,
    };
  }

  // Explosion Lab
  const steps = 64;
  if (metric === 'scaling') {
    // Recoil speed ratio |v1,rel| vs m1 (holding m2 & E_int constant)
    let yMax = 10;
    for (let i = 0; i <= 40; i++) {
      const m1Test = 0.5 + (i / 40) * 7.5;
      const sub = evaluateExplosionLab41({ ...params, expM1Kg: m1Test });
      const s1 = Math.abs(sub.v1RelMs);
      const s2 = Math.abs(sub.v2RelMs);
      yMax = Math.max(yMax, s1, s2);
      points.push({ x: m1Test, y1: s1, y2: s2 });
    }
    return {
      title: 'Explosion Recoil Speeds vs. Fragment Mass m₁',
      xLabel: 'Fragment Mass m₁ (kg)',
      yLabel: '|v_rel| (m/s)',
      legend1: '|v₁,rel|',
      legend2: '|v₂,rel|',
      yMin: 0,
      yMax: yMax * 1.12,
      cursorX: params.expM1Kg,
      cursorY1: Math.abs(ev.explosion.v1RelMs),
      points,
    };
  }

  if (metric === 'force') {
    const tLo = 0.7;
    const tHi = 1.6;
    let yMax = Math.max(20, ev.explosion.peakInternalForceN * 1.15);
    for (let i = 0; i <= steps; i++) {
      const t = tLo + (i / steps) * (tHi - tLo);
      const sub = evaluateExplosionLab41({ ...params, expElapsedS: t });
      points.push({ x: t, y1: sub.fIntNowN, y2: -sub.fIntNowN, y3: 0 });
    }
    return {
      title: 'Equal & Opposite Internal Explosion Forces ±F_int(t)',
      xLabel: 'Time t (s)',
      yLabel: 'Force (N)',
      legend1: '+F_int (on m₂)',
      legend2: '−F_int (on m₁)',
      legend3: 'F_ext = 0',
      yMin: -yMax,
      yMax,
      cursorX: clamp41(params.expElapsedS, tLo, tHi),
      cursorY1: ev.explosion.fIntNowN,
      points,
    };
  }

  let yMin = -10;
  let yMax = 10;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 3.8;
    const sub = evaluateExplosionLab41({ ...params, expElapsedS: t });
    yMin = Math.min(yMin, sub.p1Now, sub.p2Now, sub.pSysNow);
    yMax = Math.max(yMax, sub.p1Now, sub.p2Now, sub.pSysNow);
    points.push({ x: t, y1: sub.pSysNow, y2: sub.p1Now, y3: sub.p2Now });
  }
  const pad = Math.max(2, (yMax - yMin) * 0.14);
  return {
    title: 'Explosion Momentum-Time Sketch p₁(t), p₂(t), p_sys(t)',
    xLabel: 'Time t (s)',
    yLabel: 'pₓ (kg·m/s)',
    legend1: 'p_sys (const)',
    legend2: 'p₁(t) (left)',
    legend3: 'p₂(t) (right)',
    yMin: yMin - pad,
    yMax: yMax + pad,
    cursorX: clamp41(params.expElapsedS, 0, 3.8),
    cursorY1: ev.explosion.pSysNow,
    points,
  };
}

// ============================================================================
// SKILL 2.B — STEP-BY-STEP COMPUTATIONAL PATHWAYS WITH SI UNITS
// ============================================================================
export function buildCalcSteps41(
  params: Momentum41Params,
  ev: Momentum41Evaluation,
): CalcStep41[] {
  if (params.mode === 'vector_lab') {
    const b1 = ev.vectorLab.body1;
    const b2 = ev.vectorLab.body2;
    if (params.vectorSystemMode === 'single') {
      return [
        {
          step: '1. Velocity components',
          formula: 'vₓ = v cos θ,  vᵧ = v sin θ',
          substitution: `vₓ = ${b1.vMag.toFixed(1)} cos(${b1.vAngleDeg.toFixed(0)}°), vᵧ = ${b1.vMag.toFixed(1)} sin(${b1.vAngleDeg.toFixed(0)}°)`,
          result: `v = (${b1.v.x.toFixed(2)}, ${b1.v.y.toFixed(2)}) m/s`,
        },
        {
          step: '2. Linear momentum vector (4.1.A.1)',
          formula: 'p = m v',
          substitution: `p = (${b1.massKg.toFixed(1)} kg)(${b1.v.x.toFixed(2)}, ${b1.v.y.toFixed(2)}) m/s`,
          result: `p = (${b1.p.x.toFixed(2)}, ${b1.p.y.toFixed(2)}) kg·m/s`,
        },
        {
          step: '3. Magnitude & direction (4.1.A.2)',
          formula: '|p| = m|v|,  θ_p = atan2(pᵧ, pₓ)',
          substitution: `|p| = ${b1.massKg.toFixed(1)} × ${b1.vMag.toFixed(1)}, θ_p = θ_v`,
          result: `${b1.pMag.toFixed(2)} kg·m/s at ${b1.pAngleDeg.toFixed(0)}°`,
        },
      ];
    }
    return [
      {
        step: '1. Individual momenta',
        formula: 'p₁ = m₁v₁,  p₂ = m₂v₂',
        substitution: `p₁=(${b1.p.x.toFixed(1)}, ${b1.p.y.toFixed(1)}), p₂=(${b2.p.x.toFixed(1)}, ${b2.p.y.toFixed(1)})`,
        result: `|p₁|=${b1.pMag.toFixed(1)}, |p₂|=${b2.pMag.toFixed(1)} kg·m/s`,
      },
      {
        step: '2. Vector system sum',
        formula: 'p_sys = p₁ + p₂',
        substitution: `p_sys = (${b1.p.x.toFixed(1)}+${b2.p.x.toFixed(1)}, ${b1.p.y.toFixed(1)}+${b2.p.y.toFixed(1)})`,
        result: `(${ev.vectorLab.pSys.x.toFixed(2)}, ${ev.vectorLab.pSys.y.toFixed(2)}) kg·m/s`,
      },
      {
        step: '3. Resultant magnitude & v_cm',
        formula: '|p_sys| = √(pₓ² + pᵧ²),  v_cm = p_sys / M',
        substitution: `|p_sys| / ${ev.vectorLab.totalMassKg.toFixed(1)} kg`,
        result: `${ev.vectorLab.pSysMag.toFixed(2)} kg·m/s (${ev.vectorLab.pSysAngleDeg.toFixed(0)}°)`,
      },
    ];
  }

  if (params.mode === 'collision_model') {
    const c = ev.collision;
    return [
      {
        step: '1. Initial system momentum',
        formula: 'p_sys,i = m₁v₁ᵢ + m₂v₂ᵢ',
        substitution: `(${params.collM1Kg.toFixed(1)})(${params.collV1iMs.toFixed(1)}) + (${params.collM2Kg.toFixed(1)})(${params.collV2iMs.toFixed(1)})`,
        result: `${c.pSysI.toFixed(2)} kg·m/s`,
      },
      {
        step: '2. Average internal impact force',
        formula: '|F_int,avg| = |Δp₁| / Δt_coll',
        substitution: `|${(c.p1fActual - c.p1i).toFixed(2)} N·s| / ${params.collDurationS.toFixed(2)} s`,
        result: `${c.avgInternalForceN.toFixed(1)} N`,
      },
      {
        step: '3. External impulse audit (4.1.A.3.i)',
        formula: 'Δp_sys = F_ext · Δt_coll',
        substitution: `(${c.fExtN.toFixed(1)} N)(${params.collDurationS.toFixed(2)} s) → |F_int|/|F_ext|`,
        result: `${c.externalImpulseNs >= 0 ? '+' : ''}${c.externalImpulseNs.toFixed(2)} N·s (${c.forceRatioIntOverExt >= 500 ? '≫1' : `${c.forceRatioIntOverExt.toFixed(1)}×`})`,
      },
    ];
  }

  if (params.mode === 'object_model') {
    const o = ev.objectModel;
    return [
      {
        step: '1. Initial state (object model)',
        formula: 'p_sys,i = m₁v₁ᵢ + m₂v₂ᵢ',
        substitution: `(${params.objM1Kg.toFixed(1)})(${o.v1i.toFixed(1)}) + (${params.objM2Kg.toFixed(1)})(${o.v2i.toFixed(1)})`,
        result: `${o.pSysI.toFixed(2)} kg·m/s`,
      },
      {
        step: '2. Final velocities (e = restitution)',
        formula: 'v₂f − v₁f = e(v₁ᵢ − v₂ᵢ)',
        substitution: `e = ${params.objRestitution.toFixed(2)}, v₁f = ${o.v1f.toFixed(2)}, v₂f = ${o.v2f.toFixed(2)}`,
        result: `p₁f = ${o.p1f.toFixed(2)}, p₂f = ${o.p2f.toFixed(2)} kg·m/s`,
      },
      {
        step: '3. Initial = Final invariance (4.1.A.3.ii)',
        formula: 'p_sys,f = p₁f + p₂f = p_sys,i',
        substitution: `${o.p1f.toFixed(2)} + (${o.p2f.toFixed(2)})`,
        result: `${o.pSysF.toFixed(2)} kg·m/s (ΔK = −${o.keLostJ.toFixed(1)} J)`,
      },
    ];
  }

  const ex = ev.explosion;
  return [
    {
      step: '1. Initial coupled momentum',
      formula: 'p_sys,i = (m₁ + m₂) v₀',
      substitution: `(${ex.totalMassKg.toFixed(1)} kg)(${params.expInitialVelMs.toFixed(1)} m/s)`,
      result: `${ex.pSysI.toFixed(2)} kg·m/s`,
    },
    {
      step: '2. Internal recoil speeds (COM frame)',
      formula: 'm₁v₁,rel + m₂v₂,rel = 0,  ΔK = E_int',
      substitution: `E_int = ${params.expInternalEnergyJ.toFixed(0)} J, m₂/m₁ = ${ex.speedRatioV1OverV2Rel.toFixed(2)}`,
      result: `v₁,rel = ${ex.v1RelMs.toFixed(2)}, v₂,rel = +${ex.v2RelMs.toFixed(2)} m/s`,
    },
    {
      step: '3. Final lab momenta (4.1.A.3.iii)',
      formula: 'p₁f + p₂f = m₁(v₀+v₁,rel) + m₂(v₀+v₂,rel)',
      substitution: `${ex.p1f.toFixed(2)} + ${ex.p2f.toFixed(2)}`,
      result: `${ex.pSysF.toFixed(2)} kg·m/s (= p_sys,i)`,
    },
  ];
}

// ============================================================================
// SKILL 2.D — FUNCTIONAL DEPENDENCE & SCALING PREDICTIONS
// ============================================================================
export function buildScalingRows41(
  params: Momentum41Params,
  ev: Momentum41Evaluation,
): ScalingRow41[] {
  if (params.mode === 'vector_lab') {
    const p1 = ev.vectorLab.body1.pMag;
    const k1 = ev.vectorLab.body1.keJ;
    return [
      {
        change: 'Double speed (v₁ → 2v₁)',
        variableLaw: '|p| ∝ v  (linear)',
        factor: '2.0×',
        newValue: `${(2 * p1).toFixed(1)} kg·m/s`,
      },
      {
        change: 'Double mass & halve speed (2m₁, ½v₁)',
        variableLaw: '|p| = (2m)(½v) = mv',
        factor: '1.0× (K → 0.5×)',
        newValue: `${p1.toFixed(1)} kg·m/s (K=${(0.5 * k1).toFixed(1)} J)`,
      },
      {
        change: 'Reverse velocity (θ → θ + 180°)',
        variableLaw: 'p(−v) = −p(v)',
        factor: '−1× (flips dir)',
        newValue: `${p1.toFixed(1)} kg·m/s opp.`,
      },
      {
        change: 'Triple mass & double speed (3m₁, 2v₁)',
        variableLaw: '|p| ∝ m · v',
        factor: '6.0×',
        newValue: `${(6 * p1).toFixed(1)} kg·m/s`,
      },
    ];
  }

  if (params.mode === 'collision_model') {
    const c = ev.collision;
    return [
      {
        change: 'Halve contact time (Δt → ½Δt)',
        variableLaw: '|F_int| = |Δp|/Δt ∝ 1/Δt',
        factor: '2.0× larger F_int',
        newValue: `${(c.avgInternalForceN * 2).toFixed(0)} N (better model)`,
      },
      {
        change: 'Double external force (F_ext → 2F_ext)',
        variableLaw: 'Δp_sys = F_ext Δt ∝ F_ext',
        factor: '2.0× drift',
        newValue: `${(c.externalImpulseNs * 2).toFixed(2)} N·s`,
      },
      {
        change: 'Double both masses (2m₁, 2m₂)',
        variableLaw: 'p_sys,i ∝ m,  v_f unchanged (F_ext=0)',
        factor: '2.0× momentum',
        newValue: `${(c.pSysI * 2).toFixed(1)} kg·m/s`,
      },
      {
        change: 'Drop restitution (e → 0, sticky)',
        variableLaw: 'v_f = p_sys / (m₁+m₂)',
        factor: 'Min Δp₁ transfer',
        newValue: `v_f = ${(c.pSysI / (params.collM1Kg + params.collM2Kg)).toFixed(2)} m/s`,
      },
    ];
  }

  if (params.mode === 'object_model') {
    const o = ev.objectModel;
    return [
      {
        change: 'Stiffer bumper (½ Δt_coll)',
        variableLaw: 'Initial & final p independent of Δt',
        factor: '1.0× (unchanged)',
        newValue: `p_sys = ${o.pSysF.toFixed(1)} kg·m/s`,
      },
      {
        change: 'Double both initial speeds',
        variableLaw: 'v_f ∝ v_i,  p_f ∝ v_i',
        factor: '2.0×',
        newValue: `p_sys = ${(o.pSysF * 2).toFixed(1)} kg·m/s`,
      },
      {
        change: 'Swap extended ↔ point-mass model',
        variableLaw: '4.1.A.3.ii state equivalence',
        factor: '1.0× (exact match)',
        newValue: `Δp_diff = 0.00 kg·m/s`,
      },
    ];
  }

  const ex = ev.explosion;
  return [
    {
      change: 'Quadruple E_int (4× spring energy)',
      variableLaw: '|v_rel| ∝ √E_int',
      factor: '2.0× recoil speed',
      newValue: `|v₁,rel| = ${(Math.abs(ex.v1RelMs) * 2).toFixed(2)} m/s`,
    },
    {
      change: 'Mass ratio m₂ / m₁',
      variableLaw: '|v₁,rel| / |v₂,rel| = m₂ / m₁',
      factor: `${ex.speedRatioV1OverV2Rel.toFixed(2)}×`,
      newValue: `${Math.abs(ex.v1RelMs).toFixed(2)} vs ${Math.abs(ex.v2RelMs).toFixed(2)} m/s`,
    },
    {
      change: 'Recoil kinetic energy ratio K₁/K₂ (v₀=0)',
      variableLaw: 'K = p²/(2m) ⇒ K₁/K₂ = m₂/m₁',
      factor: `${ex.speedRatioV1OverV2Rel.toFixed(2)}×`,
      newValue: 'Lighter gets more K',
    },
    {
      change: 'Boost initial speed v₀ → v₀ + 2 m/s',
      variableLaw: 'p_sys shifts by +M(2); v_rel unchanged',
      factor: `+${(ex.totalMassKg * 2).toFixed(1)} kg·m/s`,
      newValue: `${(ex.pSysF + ex.totalMassKg * 2).toFixed(1)} kg·m/s`,
    },
  ];
}

// ============================================================================
// AP SUGGESTED SKILLS DRILLS (1.C, 2.B, 2.D) & 3.B CLAIMS
// ============================================================================
export const SKILL_1C_DRILLS_41: DrillItem41[] = [
  {
    id: '1c-vector',
    mode: 'vector_lab',
    prompt: '1.C Sketch check: On a |p| vs. speed v graph for two blocks (m₁ = 3 kg, m₂ = 1 kg), how do their lines compare?',
    choices: [
      'Both are straight lines through the origin; m₁ has 3× the slope of m₂',
      'Both are upward-opening parabolas passing through the origin',
      'Both are horizontal lines at heights 3 and 1',
    ],
    correctIndex: 0,
    explanation: 'Since |p| = m|v| (4.1.A.1), momentum is directly proportional to speed with slope equal to mass m.',
  },
  {
    id: '1c-collision',
    mode: 'collision_model',
    prompt: '1.C Sketch check: During a valid isolated collision (F_int ≫ F_ext), what shape does the total system momentum graph p_sys(t) have?',
    choices: [
      'A sharp spike upward during contact, then dropping back down',
      'A flat horizontal line before, during, and after the interaction',
      'A steady diagonal slope from p₁ᵢ to p₂f',
    ],
    correctIndex: 1,
    explanation: 'Internal forces occur in equal-and-opposite pairs and cancel for the system, so p_sys(t) stays constant while p₁(t) and p₂(t) step symmetrically.',
  },
  {
    id: '1c-object',
    mode: 'object_model',
    prompt: '1.C Sketch check: Comparing an extended cart collision with a point-mass object model on a p(t) graph, which feature matches identically?',
    choices: [
      'Only the peak bumper deformation percentage during contact',
      'The horizontal initial plateaus (t < t_c) and final plateaus (t > t_c)',
      'Neither; point masses cannot have linear momentum',
    ],
    correctIndex: 1,
    explanation: 'Per 4.1.A.3.ii, because collision analysis compares initial and final states, the object model reproduces identical initial and final momentum plateaus.',
  },
  {
    id: '1c-explosion',
    mode: 'explosion_lab',
    prompt: '1.C Sketch check: Two carts start at rest (v₀ = 0) and explode apart. How do p₁(t) and p₂(t) appear after the latch fires?',
    choices: [
      'Two mirror-image horizontal lines symmetric about p = 0, summing to p_sys = 0',
      'Both jump to positive values proportional to their masses',
      'The heavier cart has a larger magnitude momentum plateau than the lighter cart',
    ],
    correctIndex: 0,
    explanation: 'Internal explosion forces impart equal-and-opposite momenta (p₁ = −p₂), so p₁(t) and p₂(t) are symmetric about zero while p_sys(t) remains 0.',
  },
];

export const SKILL_2B_DRILLS_41: DrillItem41[] = [
  {
    id: '2b-vector',
    mode: 'vector_lab',
    prompt: '2.B Calculate: A 4.0 kg puck glides at 3.0 m/s east and a 2.0 kg puck glides at 4.0 m/s north. What is |p_sys|?',
    choices: [
      '20.0 kg·m/s',
      '14.4 kg·m/s (√(12² + 8²))',
      '4.0 kg·m/s',
    ],
    correctIndex: 1,
    explanation: 'Momentum is a vector (4.1.A.2): p₁ = 12 î and p₂ = 8 ĵ kg·m/s, so |p_sys| = √(12² + 8²) = √208 ≈ 14.4 kg·m/s.',
  },
  {
    id: '2b-collision',
    mode: 'collision_model',
    prompt: '2.B Estimate: A 2.0 kg cart changes velocity from +5.0 m/s to −1.0 m/s during a 0.040 s collision. What is |F_int,avg|?',
    choices: [
      '300 N',
      '12 N',
      '200 N',
    ],
    correctIndex: 0,
    explanation: '|Δp| = m|v_f − v_i| = (2.0 kg)(6.0 m/s) = 12 kg·m/s. Dividing by Δt = 0.040 s gives |F_int,avg| = 300 N ≫ typical small friction.',
  },
  {
    id: '2b-object',
    mode: 'object_model',
    prompt: '2.B Calculate: A 3.0 kg cart at +4.0 m/s strikes a stationary 1.0 kg cart and sticks. What is the final speed using the object model?',
    choices: [
      '3.0 m/s',
      '4.0 m/s',
      '1.5 m/s',
    ],
    correctIndex: 0,
    explanation: 'p_sys,i = (3.0)(4.0) + 0 = 12 kg·m/s. Treating the combined system as 4.0 kg gives v_f = 12 / 4.0 = 3.0 m/s.',
  },
  {
    id: '2b-explosion',
    mode: 'explosion_lab',
    prompt: '2.B Calculate: A stationary 6.0 kg spacecraft splits into a 2.0 kg probe moving at +9.0 m/s and a 4.0 kg stage. What is the stage velocity?',
    choices: [
      '−4.5 m/s',
      '−9.0 m/s',
      '−18.0 m/s',
    ],
    correctIndex: 0,
    explanation: 'p_sys = 0 ⇒ (2.0)(+9.0) + (4.0)v₂ = 0 ⇒ v₂ = −18.0 / 4.0 = −4.5 m/s (opposite direction, half the speed).',
  },
];

export const SKILL_2D_DRILLS_41: DrillItem41[] = [
  {
    id: '2d-vector',
    mode: 'vector_lab',
    prompt: '2.D Predict: If an object’s mass is halved (m → ½m) while its velocity triples (v → 3v), by what factor does |p| change?',
    choices: [
      '1.5× (scales linearly with m and v)',
      '4.5× (scales with v²)',
      '0.5× (depends only on mass)',
    ],
    correctIndex: 0,
    explanation: 'From p = mv (4.1.A.1), p′ = (½m)(3v) = 1.5 mv. (Kinetic energy would scale by 4.5×, not momentum!)',
  },
  {
    id: '2d-collision',
    mode: 'collision_model',
    prompt: '2.D Predict: Doubling a collision’s contact duration Δt while keeping Δp and F_ext fixed changes the validity ratio |F_int|/|F_ext| by:',
    choices: [
      'A factor of 0.5× (weaker collision approximation)',
      'A factor of 2.0× (stronger collision approximation)',
      'No change (independent of Δt)',
    ],
    correctIndex: 0,
    explanation: 'Since |F_int,avg| = |Δp|/Δt, doubling Δt cuts |F_int| in half while doubling external impulse F_ext·Δt.',
  },
  {
    id: '2d-object',
    mode: 'object_model',
    prompt: '2.D Predict: If both carts in an isolated collision have their initial velocities doubled (v₁ᵢ → 2v₁ᵢ, v₂ᵢ → 2v₂ᵢ) at fixed e, p_sys,f changes by:',
    choices: [
      '2×',
      '4×',
      '1× (unchanged)',
    ],
    correctIndex: 0,
    explanation: 'Total momentum is linear in velocity: p_sys,f = p_sys,i = m₁(2v₁ᵢ) + m₂(2v₂ᵢ) = 2 p_sys,i.',
  },
  {
    id: '2d-explosion',
    mode: 'explosion_lab',
    prompt: '2.D Predict: In a rest explosion where m₂ = 4 m₁, how does the lighter fragment’s speed |v₁| compare to |v₂|?',
    choices: [
      '|v₁| = 4 |v₂| (inversely proportional to mass)',
      '|v₁| = 2 |v₂| (inverse square root of mass)',
      '|v₁| = |v₂| (equal internal force means equal speed)',
    ],
    correctIndex: 0,
    explanation: 'Equal-and-opposite momenta |p₁| = |p₂| ⇒ m₁|v₁| = m₂|v₂| ⇒ |v₁|/|v₂| = m₂/m₁ = 4.',
  },
];

export const SKILL_3B_CLAIMS_41: ClaimItem41[] = [
  {
    id: 'claim-opposite-cancel',
    ekCode: '4.1.A.2',
    title: 'Zero System Momentum ≠ Zero Motion',
    claim: 'A two-object system can have zero total linear momentum (p_sys = 0) while both objects move with large kinetic energy.',
    evidence: 'Because momentum is a vector (4.1.A.2) with velocity’s direction, opposite momenta +12 and −12 kg·m/s cancel to 0, whereas scalar K = ½mv² adds positively.',
    preset: {
      mode: 'vector_lab',
      vectorSystemMode: 'two_body',
      m1Kg: 3.0,
      v1MagMs: 4.0,
      v1AngleDeg: 0,
      m2Kg: 2.0,
      v2MagMs: 6.0,
      v2AngleDeg: 180,
    },
  },
  {
    id: 'claim-collision-valid',
    ekCode: '4.1.A.3.i',
    title: 'When the Collision Model Breaks Down',
    claim: 'A collision model holds only when internal impact forces greatly exceed net external forces during contact.',
    evidence: 'Load a long soft contact (Δt = 0.55 s) with strong external drag/tilt (F_ext = −20 N): F_ext·Δt causes >25% momentum drift, invalidating the isolated collision model.',
    preset: {
      mode: 'collision_model',
      collM1Kg: 2.0,
      collM2Kg: 3.0,
      collV1iMs: 4.0,
      collV2iMs: -1.0,
      collRestitution: 0.7,
      collDurationS: 0.55,
      collExternalForceN: -20.0,
      collElapsedS: 2.4,
    },
  },
  {
    id: 'claim-object-model',
    ekCode: '4.1.A.3.ii',
    title: 'Why the Object Model Works for Collisions',
    claim: 'Ignoring cart geometry and bumper deformation via the point-mass object model still predicts exact final momenta.',
    evidence: 'Collision analysis evaluates only initial (before contact) and final (after separation) states, so internal spring compression cancels inside the system.',
    preset: {
      mode: 'object_model',
      objView: 'compare',
      objM1Kg: 3.0,
      objM2Kg: 1.5,
      objV1iMs: 4.5,
      objV2iMs: -1.5,
      objRestitution: 0.4,
      objElapsedS: 2.4,
    },
  },
  {
    id: 'claim-moving-explosion',
    ekCode: '4.1.A.3.iii',
    title: 'Explosion While Moving Preserves COM Velocity',
    claim: 'Internal explosive forces push fragments apart and increase kinetic energy without altering the system’s total momentum or COM velocity.',
    evidence: 'Load a coupled pair drifting at v₀ = +2.5 m/s before separating: Δp₁ = −Δp₂, so p_sys stays constant and the COM marker continues uniformly at +2.5 m/s.',
    preset: {
      mode: 'explosion_lab',
      expM1Kg: 1.5,
      expM2Kg: 4.5,
      expInitialVelMs: 2.5,
      expInternalEnergyJ: 54,
      expElapsedS: 2.3,
    },
  },
];
