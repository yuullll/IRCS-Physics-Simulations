/**
 * AP Physics C: Electricity and Magnetism — Unit 12, Topic 12.3:
 * Magnetic Fields of Current-Carrying Wires and the Biot–Savart Law
 * Pure deterministic physics & pedagogy engine (zero React / Three.js imports).
 *
 * Course Framework V.1 Reference (Pages 91–92):
 * - LO 12.3.A: Describe the magnetic field produced by a current-carrying wire.
 *   - EK 12.3.A.1: Biot–Savart law: dB⃗ = (μ₀ / 4π) I (dℓ⃗ × r̂) / r².
 *   - EK 12.3.A.2: B⃗ around a small wire segment is tangent to concentric circles centered
 *     on the wire (zero radial component toward/away, zero parallel component along wire).
 *   - EK 12.3.A.3: B_center_of_loop = μ₀ I / (2 R).
 * - LO 12.3.B: Describe the force exerted on current-carrying wires by a magnetic field.
 *   - EK 12.3.B.1: F⃗_B = ∫ I (dℓ⃗ × B⃗).
 * - Boundary Statement: Quantitative Biot–Savart cases:
 *   1. Perpendicular bisector of a straight conductor
 *   2. Central axis of a circular loop
 *   3. Center of a segment of a circular loop
 * - Suggested Skills: 1.C, 2.A, 2.D, 3.C
 */

export type Mag123Mode =
  | 'straight_bisector'
  | 'circular_arc_center'
  | 'loop_axial_field'
  | 'wire_force_integral';

export type ArcGeometryKind = 'single_arc' | 'concentric_hairpin';

export type WireForceScenarioId =
  | 'straight_in_b'
  | 'semicircle_in_b'
  | 'parallel_wires';

export type Derivation123Id =
  | 'straight_bisector_int'
  | 'circular_arc_loop'
  | 'loop_axis_int'
  | 'wire_force_and_parallel';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const MU0 = 4 * Math.PI * 1e-7; // T·m/A
export const MU0_OVER_4PI = 1e-7;      // T·m/A

export interface Mag123Params {
  mode: Mag123Mode;
  isPlaying: boolean;
  simSpeed: number;

  // Shared current & discretization
  currentA: number;         // 1 .. 25 A
  currentReversed: boolean; // flips current direction
  riemannSegments: number;  // 6 .. 48 discrete dℓ elements

  // Mode 1: Straight wire perpendicular bisector (Boundary Case #1)
  wireLengthM: number;       // 0.2 .. 4.0 m
  bisectorDistAM: number;    // 0.05 .. 0.80 m
  highlightSegmentFrac: number; // 0 .. 1 (which dℓ element to inspect)

  // Mode 2: Center of circular loop / arc segment (EK 12.3.A.3 & Boundary Case #3)
  arcGeometry: ArcGeometryKind;
  arcRadius1M: number;       // 0.08 .. 0.45 m
  arcRadius2M: number;       // 0.16 .. 0.65 m (outer radius for hairpin)
  arcAngleDeg: number;       // 30 .. 360 deg

  // Mode 3: Central axis of circular loop (Boundary Case #2)
  loopRadiusM: number;       // 0.10 .. 0.50 m
  axialPosXM: number;        // -1.0 .. +1.0 m
  loopTurnsN: number;        // 1 .. 10

  // Mode 4: Magnetic Force F_B = ∫ I (dℓ × B) (LO 12.3.B)
  forceScenario: WireForceScenarioId;
  extFieldBT: number;        // 0.05 .. 1.0 T
  wireAngleDeg: number;      // 0 .. 90 deg (angle between straight wire & B)
  forceWireLengthM: number;  // 0.2 .. 1.5 m (or diameter 2R for semicircle)
  secondCurrentA: number;    // 1 .. 25 A (for parallel wires)
  parallelSameDir: boolean;  // true = attract, false = repel
  parallelDistDM: number;    // 0.04 .. 0.40 m

  // Skill 2.A / 2.D controls
  derivationId: Derivation123Id;
  scaleI: number;            // 0.5 .. 3.0
  scaleR: number;            // 0.5 .. 3.0
  scaleAngle: number;        // 0.25 .. 2.0

  // Visual toggles
  showElementVectors: boolean;
  showConcentricCircles: boolean;
  showTwinCancellation: boolean;
}

export const DEFAULT_MAG123_PARAMS: Mag123Params = {
  mode: 'straight_bisector',
  isPlaying: true,
  simSpeed: 1.0,

  currentA: 10,
  currentReversed: false,
  riemannSegments: 24,

  wireLengthM: 1.6,
  bisectorDistAM: 0.25,
  highlightSegmentFrac: 0.72,

  arcGeometry: 'single_arc',
  arcRadius1M: 0.18,
  arcRadius2M: 0.36,
  arcAngleDeg: 180,

  loopRadiusM: 0.25,
  axialPosXM: 0.25,
  loopTurnsN: 1,

  forceScenario: 'semicircle_in_b',
  extFieldBT: 0.4,
  wireAngleDeg: 90,
  forceWireLengthM: 0.8,
  secondCurrentA: 10,
  parallelSameDir: true,
  parallelDistDM: 0.12,

  derivationId: 'straight_bisector_int',
  scaleI: 2.0,
  scaleR: 2.0,
  scaleAngle: 0.5,

  showElementVectors: true,
  showConcentricCircles: true,
  showTwinCancellation: true,
};

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y || 0,
    y: a.z * b.x - a.x * b.z || 0,
    z: a.x * b.y - a.y * b.x || 0,
  };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function mag3(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

// ---------------------------------------------------------------------------
// Computed Interfaces
// ---------------------------------------------------------------------------

export interface StraightBisectorResult {
  signedCurrentA: number;
  bExactMicroT: number;       // signed along z
  bInfiniteLimitMicroT: number;
  bRiemannMicroT: number;
  riemannErrorPct: number;
  fractionOfInfinite: number; // sin(alpha_max)
  alphaMaxDeg: number;
  // Inspected single element dℓ_k orthogonality verification (EK 12.3.A.2)
  samplePosM: Vec3;
  sampleDlM: Vec3;
  sampleRVecM: Vec3;
  sampleDbMicroT: Vec3;
  dotDbDl: number; // 0
  dotDbR: number;  // 0
  bVsDistCurve: Array<{ aM: number; bFiniteMicroT: number; bInfMicroT: number }>;
}

export interface CircularArcResult {
  arcGeometry: ArcGeometryKind;
  signedCurrentA: number;
  thetaRad: number;
  bInnerArcMicroT: number; // signed z
  bOuterArcMicroT: number; // signed z (0 for single_arc)
  bStraightLeadsMicroT: number; // ALWAYS 0 (dℓ || r̂)!
  bNetMicroT: number;
  fullLoopRefMicroT: number; // μ₀ I / (2 R₁)
  fractionOfFullLoop: number;
  bVsAngleCurve: Array<{ deg: number; bMicroT: number }>;
}

export interface LoopAxialResult {
  signedCurrentA: number;
  turnsN: number;
  radiusM: number;
  axialXM: number;
  bCenterMicroT: number; // μ₀ N I / (2 R)
  bExactAxialMicroT: number;
  bRiemannAxialMicroT: number;
  riemannErrorPct: number;
  ratioToCenter: number;
  // Twin element cancellation proof (top +y vs bottom -y)
  twinDbTopMicroT: Vec3;
  twinDbBotMicroT: Vec3;
  twinRadialSumMicroT: number; // 0!
  twinAxialSumMicroT: number;
  bVsXCurve: Array<{ xM: number; bMicroT: number }>;
}

export interface WireForceResult {
  scenario: WireForceScenarioId;
  fNetExactN: number;
  fRiemannN: number;
  riemannErrorPct: number;
  forcePerLengthNM: number; // for parallel wires
  straightEquivalentN: number; // for semicircle: I * (2R) * B === curved integral!
  closedLoopNetForceN: number; // always 0 in uniform B!
  interactionType: 'attract' | 'repel' | 'external_b';
  forceDirectionLabel: string;
  forceCurve: Array<{ xVal: number; fVal: number }>;
  forceCurveXLabel: string;
  forceCurveYLabel: string;
}

export interface Scaling2DResult {
  ratioLoopB: number;     // I^1 * R^-1
  ratioArcB: number;      // I^1 * R^-1 * theta^1
  ratioInfWireB: number;  // I^1 * a^-1
  ratioFarAxisB: number;  // I^1 * R^2 * x^-3 (dipole limit at fixed x, or 1/R at x = R)
  ratioParallelF: number; // I_1^1 * d^-1
}

export interface Mag123ComputedState {
  straight: StraightBisectorResult;
  arc: CircularArcResult;
  axial: LoopAxialResult;
  wireForce: WireForceResult;
  scaling: Scaling2DResult;
}

// ---------------------------------------------------------------------------
// Core Biot–Savart & Force Integral Solvers
// ---------------------------------------------------------------------------

function computeStraightBisector(params: Mag123Params): StraightBisectorResult {
  const I = params.currentReversed ? -params.currentA : params.currentA;
  const L = params.wireLengthM;
  const a = params.bisectorDistAM;
  const N = Math.max(4, Math.round(params.riemannSegments));

  // Wire along x in [-L/2, +L/2]; Probe P at (0, +a, 0)
  // Exact Biot-Savart: B_z = (mu0 I / (2 pi a)) * (L/2) / sqrt((L/2)^2 + a^2)
  const halfL = L * 0.5;
  const sinAlphaMax = halfL / Math.sqrt(halfL * halfL + a * a);
  const bInfT = (MU0 * I) / (2 * Math.PI * a);
  const bExactT = bInfT * sinAlphaMax;

  // Discrete N-segment 3D Biot-Savart Riemann sum
  const dx = L / N;
  const probe: Vec3 = { x: 0, y: a, z: 0 };
  let bSum: Vec3 = { x: 0, y: 0, z: 0 };

  const sampleIdx = Math.min(N - 1, Math.max(0, Math.floor(params.highlightSegmentFrac * N)));
  let samplePosM: Vec3 = { x: 0, y: 0, z: 0 };
  let sampleDlM: Vec3 = { x: dx, y: 0, z: 0 };
  let sampleRVecM: Vec3 = { x: 0, y: a, z: 0 };
  let sampleDbT: Vec3 = { x: 0, y: 0, z: 0 };

  for (let k = 0; k < N; k++) {
    const xk = -halfL + (k + 0.5) * dx;
    const pos: Vec3 = { x: xk, y: 0, z: 0 };
    const dl: Vec3 = { x: dx, y: 0, z: 0 };
    const rVec: Vec3 = { x: probe.x - pos.x, y: probe.y - pos.y, z: probe.z - pos.z };
    const rMag = mag3(rVec);
    const rHat: Vec3 = { x: rVec.x / rMag, y: rVec.y / rMag, z: rVec.z / rMag };
    const dlCrossR = cross3(dl, rHat);
    const fac = (MU0_OVER_4PI * I) / (rMag * rMag);
    const dB: Vec3 = {
      x: fac * dlCrossR.x,
      y: fac * dlCrossR.y,
      z: fac * dlCrossR.z,
    };
    bSum = { x: bSum.x + dB.x, y: bSum.y + dB.y, z: bSum.z + dB.z };

    if (k === sampleIdx) {
      samplePosM = pos;
      sampleDlM = dl;
      sampleRVecM = rVec;
      sampleDbT = dB;
    }
  }

  const riemannErrorPct =
    Math.abs(bExactT) > 1e-15
      ? (Math.abs(bSum.z - bExactT) / Math.abs(bExactT)) * 100
      : 0;

  const bVsDistCurve: Array<{ aM: number; bFiniteMicroT: number; bInfMicroT: number }> = [];
  for (let i = 0; i <= 30; i++) {
    const aScan = 0.08 + (0.72 * i) / 30;
    const bInfAbs = ((MU0 * Math.abs(I)) / (2 * Math.PI * aScan)) * 1e6;
    const sinA = halfL / Math.sqrt(halfL * halfL + aScan * aScan);
    bVsDistCurve.push({
      aM: aScan,
      bFiniteMicroT: bInfAbs * sinA,
      bInfMicroT: bInfAbs,
    });
  }

  return {
    signedCurrentA: I,
    bExactMicroT: bExactT * 1e6,
    bInfiniteLimitMicroT: bInfT * 1e6,
    bRiemannMicroT: bSum.z * 1e6,
    riemannErrorPct,
    fractionOfInfinite: sinAlphaMax,
    alphaMaxDeg: (Math.asin(sinAlphaMax) * 180) / Math.PI,
    samplePosM,
    sampleDlM,
    sampleRVecM,
    sampleDbMicroT: { x: sampleDbT.x * 1e6, y: sampleDbT.y * 1e6, z: sampleDbT.z * 1e6 },
    dotDbDl: dot3(sampleDbT, sampleDlM),
    dotDbR: dot3(sampleDbT, sampleRVecM),
    bVsDistCurve,
  };
}

function computeCircularArc(params: Mag123Params): CircularArcResult {
  const I = params.currentReversed ? -params.currentA : params.currentA; // +I = CCW (+z field)
  const R1 = params.arcRadius1M;
  const R2 = Math.max(R1 + 0.06, params.arcRadius2M);
  const thetaRad = (params.arcAngleDeg * Math.PI) / 180;
  const fullLoopT = (MU0 * I) / (2 * R1);
  const bInnerT = (MU0 * I * thetaRad) / (4 * Math.PI * R1);

  // In concentric hairpin: inner arc carries +I (CCW), outer return arc carries -I (CW)
  const bOuterT =
    params.arcGeometry === 'concentric_hairpin'
      ? -(MU0 * I * thetaRad) / (4 * Math.PI * R2)
      : 0;

  const bNetT = bInnerT + bOuterT;

  const bVsAngleCurve: Array<{ deg: number; bMicroT: number }> = [];
  for (let deg = 0; deg <= 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const b1 = (MU0 * Math.abs(I) * rad) / (4 * Math.PI * R1);
    const b2 =
      params.arcGeometry === 'concentric_hairpin'
        ? -(MU0 * Math.abs(I) * rad) / (4 * Math.PI * R2)
        : 0;
    bVsAngleCurve.push({ deg, bMicroT: (b1 + b2) * 1e6 });
  }

  return {
    arcGeometry: params.arcGeometry,
    signedCurrentA: I,
    thetaRad,
    bInnerArcMicroT: bInnerT * 1e6,
    bOuterArcMicroT: bOuterT * 1e6,
    bStraightLeadsMicroT: 0, // dℓ || r̂ along radial leads => dℓ × r̂ === 0
    bNetMicroT: bNetT * 1e6,
    fullLoopRefMicroT: fullLoopT * 1e6,
    fractionOfFullLoop: thetaRad / (2 * Math.PI),
    bVsAngleCurve,
  };
}

function computeLoopAxial(params: Mag123Params): LoopAxialResult {
  const I = params.currentReversed ? -params.currentA : params.currentA;
  const R = params.loopRadiusM;
  const x = params.axialPosXM;
  const turns = params.loopTurnsN;
  const N = Math.max(8, Math.round(params.riemannSegments));

  // Loop lies in yz-plane centered at origin; +I circulates CCW when viewed from +x (producing +x B-field!)
  const bCenterT = (MU0 * turns * I) / (2 * R);
  const bExactT = (MU0 * turns * I * R * R) / (2 * Math.pow(R * R + x * x, 1.5));

  // Discrete 3D Riemann sum around loop
  const dPhi = (2 * Math.PI) / N;
  const probe: Vec3 = { x, y: 0, z: 0 };
  let bSum: Vec3 = { x: 0, y: 0, z: 0 };

  const evalElementAtPhi = (phi: number): Vec3 => {
    // Point on loop: (0, R cos phi, R sin phi).
    // Tangent for +x B-field via RHR: from +y toward +z -> dℓ = R dPhi (0, -sin phi, cos phi)
    // Check: at phi = 0 (0, R, 0), dℓ = (0, 0, +ds), rVec = (x, -R, 0)
    // dℓ × rVec = (0, 0, ds) × (x, -R, 0) = (+R ds, +x ds, 0) -> positive x!
    const pos: Vec3 = { x: 0, y: R * Math.cos(phi), z: R * Math.sin(phi) };
    const dl: Vec3 = { x: 0, y: -R * Math.sin(phi) * dPhi, z: R * Math.cos(phi) * dPhi };
    const rVec: Vec3 = { x: probe.x - pos.x, y: probe.y - pos.y, z: probe.z - pos.z };
    const rMag = mag3(rVec);
    const rHat: Vec3 = { x: rVec.x / rMag, y: rVec.y / rMag, z: rVec.z / rMag };
    const dlxR = cross3(dl, rHat);
    const fac = (MU0_OVER_4PI * turns * I) / (rMag * rMag);
    return { x: fac * dlxR.x, y: fac * dlxR.y, z: fac * dlxR.z };
  };

  for (let k = 0; k < N; k++) {
    const dB = evalElementAtPhi(k * dPhi);
    bSum = { x: bSum.x + dB.x, y: bSum.y + dB.y, z: bSum.z + dB.z };
  }

  // Diametrically opposite twin elements at phi = 0 (top +y) and phi = pi (bottom -y)
  const twinTop = evalElementAtPhi(0);
  const twinBot = evalElementAtPhi(Math.PI);

  const riemannErrorPct =
    Math.abs(bExactT) > 1e-15 ? (Math.abs(bSum.x - bExactT) / Math.abs(bExactT)) * 100 : 0;

  const bVsXCurve: Array<{ xM: number; bMicroT: number }> = [];
  for (let i = 0; i <= 40; i++) {
    const xScan = -1.0 + (2.0 * i) / 40;
    const bVal = ((MU0 * turns * Math.abs(I) * R * R) / (2 * Math.pow(R * R + xScan * xScan, 1.5))) * 1e6;
    bVsXCurve.push({ xM: xScan, bMicroT: bVal });
  }

  return {
    signedCurrentA: I,
    turnsN: turns,
    radiusM: R,
    axialXM: x,
    bCenterMicroT: bCenterT * 1e6,
    bExactAxialMicroT: bExactT * 1e6,
    bRiemannAxialMicroT: bSum.x * 1e6,
    riemannErrorPct,
    ratioToCenter: Math.abs(bCenterT) > 1e-15 ? bExactT / bCenterT : 0,
    twinDbTopMicroT: { x: twinTop.x * 1e6, y: twinTop.y * 1e6, z: twinTop.z * 1e6 },
    twinDbBotMicroT: { x: twinBot.x * 1e6, y: twinBot.y * 1e6, z: twinBot.z * 1e6 },
    twinRadialSumMicroT: (twinTop.y + twinBot.y) * 1e6,
    twinAxialSumMicroT: (twinTop.x + twinBot.x) * 1e6,
    bVsXCurve,
  };
}

function computeWireForce(params: Mag123Params): WireForceResult {
  const I1 = params.currentReversed ? -params.currentA : params.currentA;
  const B = params.extFieldBT;
  const L = params.forceWireLengthM;
  const N = Math.max(8, Math.round(params.riemannSegments));

  if (params.forceScenario === 'straight_in_b') {
    const angRad = (params.wireAngleDeg * Math.PI) / 180;
    const fExact = Math.abs(I1) * L * B * Math.sin(angRad);
    const forceCurve: Array<{ xVal: number; fVal: number }> = [];
    for (let deg = 0; deg <= 90; deg += 5) {
      forceCurve.push({ xVal: deg, fVal: Math.abs(I1) * L * B * Math.sin((deg * Math.PI) / 180) });
    }
    return {
      scenario: 'straight_in_b',
      fNetExactN: fExact,
      fRiemannN: fExact,
      riemannErrorPct: 0,
      forcePerLengthNM: fExact / Math.max(0.05, L),
      straightEquivalentN: fExact,
      closedLoopNetForceN: 0,
      interactionType: 'external_b',
      forceDirectionLabel:
        params.wireAngleDeg === 0
          ? 'Zero (I ∥ B)'
          : I1 > 0
            ? '+y (Upward, RHR)'
            : '−y (Downward, RHR)',
      forceCurve,
      forceCurveXLabel: 'Wire Angle θ (deg)',
      forceCurveYLabel: 'Force F_B (N)',
    };
  }

  if (params.forceScenario === 'semicircle_in_b') {
    // Semicircular wire of diameter L (radius R = L/2) in xy-plane with uniform B along -z (into page)
    // Integrate dF = I (dℓ × B) from theta = pi to 0 (left endpoint -R to right endpoint +R, current flowing right!)
    const R = L * 0.5;
    const bVec: Vec3 = { x: 0, y: 0, z: -B };
    const dTh = Math.PI / N;
    let fSum: Vec3 = { x: 0, y: 0, z: 0 };

    for (let k = 0; k < N; k++) {
      // Angle goes from pi (left) to 0 (right): alpha_k = pi - (k + 0.5) dTh
      const alpha = Math.PI - (k + 0.5) * dTh;
      // Tangent going clockwise over top arch (dx > 0): dℓ = R dTh (sin alpha, -cos alpha, 0)
      const dl: Vec3 = {
        x: R * Math.sin(alpha) * dTh,
        y: -R * Math.cos(alpha) * dTh,
        z: 0,
      };
      const df = cross3(dl, bVec);
      fSum = {
        x: fSum.x + I1 * df.x,
        y: fSum.y + I1 * df.y,
        z: fSum.z + I1 * df.z,
      };
    }

    // Exact endpoint displacement theorem: ∫ I(dℓ × B) = I (L_eff × B) = I (2R x̂) × (-B ẑ) = +I (2R) B ŷ!
    const fExact = Math.abs(I1) * (2 * R) * B;
    const fRiemann = mag3(fSum);
    const errPct = fExact > 1e-12 ? (Math.abs(fRiemann - fExact) / fExact) * 100 : 0;

    // Curve showing cumulative y-force integrand sin(alpha) along arch
    const forceCurve: Array<{ xVal: number; fVal: number }> = [];
    for (let deg = 0; deg <= 180; deg += 10) {
      forceCurve.push({ xVal: deg, fVal: Math.abs(I1) * B * Math.sin((deg * Math.PI) / 180) });
    }

    return {
      scenario: 'semicircle_in_b',
      fNetExactN: fExact,
      fRiemannN: fRiemann,
      riemannErrorPct: errPct,
      forcePerLengthNM: fExact / Math.max(0.05, 2 * R),
      straightEquivalentN: fExact,
      closedLoopNetForceN: 0,
      interactionType: 'external_b',
      forceDirectionLabel: I1 > 0 ? '+y (Upward, x-parts cancel!)' : '−y (Downward, x-parts cancel!)',
      forceCurve,
      forceCurveXLabel: 'Arch Angle α (deg)',
      forceCurveYLabel: 'dF_y/ds (N/m)',
    };
  }

  // Parallel current-carrying wires (I_1, I_2, separation d)
  const I2 = params.secondCurrentA;
  const d = params.parallelDistDM;
  const fPerL = (MU0 * Math.abs(I1) * I2) / (2 * Math.PI * d);
  const fTotal = fPerL * L;

  const forceCurve: Array<{ xVal: number; fVal: number }> = [];
  for (let i = 0; i <= 24; i++) {
    const dScan = 0.04 + (0.36 * i) / 24;
    forceCurve.push({
      xVal: dScan * 100, // cm
      fVal: ((MU0 * Math.abs(I1) * I2) / (2 * Math.PI * dScan)) * 1e4, // 10^-4 N/m
    });
  }

  return {
    scenario: 'parallel_wires',
    fNetExactN: fTotal,
    fRiemannN: fTotal,
    riemannErrorPct: 0,
    forcePerLengthNM: fPerL,
    straightEquivalentN: fTotal,
    closedLoopNetForceN: 0,
    interactionType: params.parallelSameDir ? 'attract' : 'repel',
    forceDirectionLabel: params.parallelSameDir
      ? 'ATTRACTIVE (Same-Dir I)'
      : 'REPULSIVE (Opposite-Dir I)',
    forceCurve,
    forceCurveXLabel: 'Separation d (cm)',
    forceCurveYLabel: 'F/L (×10⁻⁴ N/m)',
  };
}

export function computeMag123State(params: Mag123Params): Mag123ComputedState {
  const sI = params.scaleI;
  const sR = params.scaleR;
  const sA = params.scaleAngle;

  return {
    straight: computeStraightBisector(params),
    arc: computeCircularArc(params),
    axial: computeLoopAxial(params),
    wireForce: computeWireForce(params),
    scaling: {
      ratioLoopB: sI / sR,
      ratioArcB: (sI * sA) / sR,
      ratioInfWireB: sI / sR,
      ratioFarAxisB: (sI * sR * sR) / (sR * sR * sR), // scaling both R and x by sR -> 1/sR; or at fixed x, R^2!
      ratioParallelF: sI / sR,
    },
  };
}

// ---------------------------------------------------------------------------
// Curated CED Topic 12.3 Derivations & AP Skill Checks (2.A, 2.D, 3.C)
// ---------------------------------------------------------------------------

export interface Derivation123 {
  id: Derivation123Id;
  title: string;
  cedRef: string;
  steps: Array<{ label: string; math: string; note: string }>;
  finalResult: string;
}

export const DERIVATIONS_123: Record<Derivation123Id, Derivation123> = {
  straight_bisector_int: {
    id: 'straight_bisector_int',
    title: 'Perpendicular Bisector of a Straight Wire',
    cedRef: 'EK 12.3.A.1–2 & Boundary',
    steps: [
      { label: '1. Set Up Biot–Savart Element', math: 'dB = (μ₀ I / 4π) · (dx sinφ) / (x² + a²)', note: 'All dB⃗ point in the SAME tangential direction (+z).' },
      { label: '2. Substitute sinφ = a / √(x² + a²)', math: 'B = (μ₀ I a / 4π) ∫_{-L/2}^{+L/2} dx / (x² + a²)^(3/2)', note: 'Integrate symmetrically along wire length L.' },
      { label: '3. Evaluate Definite Integral', math: 'B = (μ₀ I / 2π a) · (L/2) / √((L/2)² + a²)', note: 'Equals (μ₀ I / 2πa) sinα_max.' },
      { label: '4. Long-Wire Limit (L ≫ a)', math: 'sinα_max → 1  ⇒  B = μ₀ I / (2π a)', note: 'Classic inverse-distance 1/a decay.' },
    ],
    finalResult: 'B_bisector = (μ₀ I / 2πa) · (L/2) / √((L/2)² + a²)',
  },
  circular_arc_loop: {
    id: 'circular_arc_loop',
    title: 'Center of a Circular Arc & Complete Loop',
    cedRef: 'EK 12.3.A.3 & Boundary',
    steps: [
      { label: '1. Radial Straight Leads Vanish', math: 'dℓ⃗ ∥ r̂  ⇒  dℓ⃗ × r̂ = 0', note: 'Straight radial wires aimed at center O contribute ZERO field!' },
      { label: '2. Along the Circular Arc', math: 'r = R (const),  dℓ⃗ ⊥ r̂ (sin90° = 1),  dℓ = R dφ', note: 'Every arc element points identically into or out of page.' },
      { label: '3. Integrate Over Arc Angle θ', math: 'B_arc = (μ₀ I / 4π R²) ∫_0^θ R dφ = μ₀ I θ / (4π R)', note: 'Proportional to subtended angle θ.' },
      { label: '4. Full Loop Special Case (θ = 2π)', math: 'B_center of loop = μ₀ I / (2 R)', note: 'Official CED derived equation (p. 91).' },
    ],
    finalResult: 'B_arc = μ₀ I θ / (4π R)  ⇒  B_loop = μ₀ I / (2 R)',
  },
  loop_axis_int: {
    id: 'loop_axis_int',
    title: 'Central Axis of a Circular Current Loop',
    cedRef: 'Boundary Statement (p. 92)',
    steps: [
      { label: '1. Orthogonal Cross Product on Loop', math: 'dℓ⃗ ⊥ r̂ everywhere ⇒ dB = (μ₀ I / 4π) · dℓ / (R² + x²)', note: 'Distance r = √(R² + x²) is identical for all loop elements.' },
      { label: '2. Symmetry Cancels Radial dB_⊥', math: '∮ dB⃗_⊥ = 0  ⇒  only axial dB_x = dB · (R / √(R² + x²)) survives', note: 'Opposite elements cancel radial components pairwise.' },
      { label: '3. Integrate Around Circumference 2πR', math: 'B_x = [μ₀ I R / (4π (R²+x²)^(3/2))] · (2π R)', note: 'Factor 2π cancels 4π to leave 2 in denominator.' },
    ],
    finalResult: 'B_x(x) = μ₀ I R² / [2 (R² + x²)^(3/2)]',
  },
  wire_force_and_parallel: {
    id: 'wire_force_and_parallel',
    title: 'Curved Wire Force Integral & Parallel Wires',
    cedRef: 'LO 12.3.B (EK 12.3.B.1)',
    steps: [
      { label: '1. General Magnetic Wire Force', math: 'F⃗_B = ∫ I (dℓ⃗ × B⃗)', note: 'Valid for any wire shape or nonuniform B⃗.' },
      { label: '2. Uniform B⃗ Endpoint Theorem', math: 'F⃗_B = I (∫ dℓ⃗) × B⃗ = I (L⃗_eff × B⃗)', note: 'Semicircle of radius R feels exact same force as straight diameter 2R!' },
      { label: '3. Closed Loop in Uniform B⃗', math: '∮ dℓ⃗ = 0  ⇒  F⃗_net = 0', note: 'Net force vanishes (though torque may exist).' },
      { label: '4. Two Parallel Wires', math: 'B₁ = μ₀ I₁ / (2π d)  ⇒  F / L = μ₀ I₁ I₂ / (2π d)', note: 'Same-direction currents attract; opposite currents repel.' },
    ],
    finalResult: 'F⃗_B = I (L⃗_eff × B⃗),   F/L = μ₀ I₁ I₂ / (2π d)',
  },
};

export interface Skill123Question {
  id: string;
  skill: '2.A' | '2.D' | '3.C';
  claim?: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  cedRef: string;
  explanation: string;
  applyPreset?: Partial<Mag123Params>;
}

export const SKILL_123_QUESTIONS: Skill123Question[] = [
  {
    id: 'q2a-quarter-arc',
    skill: '2.A',
    prompt:
      'A current I flows along a straight radial wire toward point O, around a 90° (π/2) circular arc of radius R centered at O, and straight radially away from O. What is B at point O?',
    choices: ['μ₀ I / (2 R)', 'μ₀ I / (4 R)', 'μ₀ I / (8 R)', 'μ₀ I / (2π R)'],
    correctIndex: 2,
    cedRef: 'EK 12.3.A.1 & 12.3.A.3',
    explanation:
      'The two straight radial segments have dℓ⃗ ∥ r̂ so they contribute 0. The 90° quarter-arc gives (1/4) × (μ₀I / 2R) = μ₀I / (8R)!',
    applyPreset: { mode: 'circular_arc_center', arcGeometry: 'single_arc', arcAngleDeg: 90 },
  },
  {
    id: 'q2d-loop-scale',
    skill: '2.D',
    prompt:
      'Loop B has twice the current (2I) and twice the radius (2R) of single-turn Loop A. How does B_center of Loop B compare to Loop A?',
    choices: ['4× larger', '2× larger', 'Identical (1×)', 'Half as large (½×)'],
    correctIndex: 2,
    cedRef: 'EK 12.3.A.3',
    explanation:
      'Since B_center = μ₀I/(2R) ∝ I/R, doubling both I and R multiplies B by 2 / 2 = 1× (unchanged!).',
    applyPreset: { mode: 'circular_arc_center', arcGeometry: 'single_arc', arcAngleDeg: 360 },
  },
  {
    id: 'q2d-far-axis',
    skill: '2.D',
    prompt:
      'Along the central axis of a circular loop far from the loop (x ≫ R), doubling axial distance x from 4R to 8R reduces B_x approximately by what factor?',
    choices: ['1/2', '1/4', '1/8', '1/16'],
    correctIndex: 2,
    cedRef: 'Boundary Case #2',
    explanation:
      'For x ≫ R, B_x = μ₀IR² / [2(R²+x²)^(3/2)] ≈ μ₀IR² / (2x³) ∝ 1/x³, so doubling x cuts B_x by (1/2)³ = 1/8!',
    applyPreset: { mode: 'loop_axial_field', loopRadiusM: 0.2, axialPosXM: 0.8 },
  },
  {
    id: 'q3c-tangential-proof',
    skill: '3.C',
    claim: 'The magnetic field around a small straight wire segment has NO radial component toward/away from the wire and NO component parallel to the wire.',
    prompt: 'Which mathematical principle from the Biot–Savart law directly justifies this claim?',
    choices: [
      'Magnetic fields always point from North to South poles.',
      'Since dB⃗ ∝ dℓ⃗ × r̂, the cross product is strictly perpendicular to BOTH the wire segment dℓ⃗ and the radial vector r̂ (dB⃗·dℓ⃗ = 0 and dB⃗·r̂ = 0), forcing dB⃗ to be purely tangent to circles around the wire.',
      'Electric charges inside wires only move in circles.',
      'The factor 1/r² removes radial components.',
    ],
    correctIndex: 1,
    cedRef: 'EK 12.3.A.1 & 12.3.A.2',
    explanation:
      'By definition of the vector cross product dℓ⃗ × r̂, dB⃗ is orthogonal to both dℓ⃗ (no parallel component) and r̂ (no radial component toward/away from wire).',
    applyPreset: { mode: 'straight_bisector', showConcentricCircles: true, showElementVectors: true },
  },
  {
    id: 'q3c-semicircle-force',
    skill: '3.C',
    claim: 'A semicircular wire of radius R carrying current I in a uniform perpendicular magnetic field B experiences the EXACT same net magnetic force as a straight wire of length 2R connecting its endpoints.',
    prompt: 'Which calculus/vector evidence justifies this claim?',
    choices: [
      'A semicircle and its diameter have the same arc length.',
      'Pulling constant B⃗ out of F⃗_B = ∫ I(dℓ⃗ × B⃗) yields I(∫ dℓ⃗) × B⃗ = I(L⃗_eff × B⃗); horizontal dF_x forces on symmetric halves cancel while vertical dF_y integrates to I(2R)B.',
      'Magnetic force does not act on curved wires.',
      'The magnetic field becomes zero at the top of the semicircle.',
    ],
    correctIndex: 1,
    cedRef: 'EK 12.3.B.1',
    explanation:
      'Because uniform B⃗ factors outside the integral ∫ I(dℓ⃗ × B⃗), only the net endpoint displacement vector L⃗_eff = ∫ dℓ⃗ = 2R x̂ matters!',
    applyPreset: { mode: 'wire_force_integral', forceScenario: 'semicircle_in_b' },
  },
  {
    id: 'q3c-parallel-n3l',
    skill: '3.C',
    claim: 'Two long parallel wires carry currents I₁ = 2 A and I₂ = 10 A in the SAME direction. Wire 1 and Wire 2 exert equal-magnitude attractive forces on each other.',
    prompt: 'Which physical law and Biot–Savart calculation justify this claim?',
    choices: [
      'Wire 2 exerts 5× more force because I₂ = 5 I₁.',
      'Both F₁→₂/L and F₂→₁/L equal μ₀ I₁ I₂ / (2π d) (symmetric in I₁I₂) and RHR on B⃗₁×I₂ and B⃗₂×I₁ points them toward each other, obeying Newton’s 3rd Law.',
      'Same-direction parallel currents repel each other.',
      'The forces depend only on the larger current I₂.',
    ],
    correctIndex: 1,
    cedRef: 'EK 12.3.A.1 & 12.3.B.1',
    explanation:
      'Wire 1 creates a smaller field B₁ acting on larger current I₂, while Wire 2 creates a 5× larger field B₂ acting on smaller current I₁ — their product μ₀I₁I₂/(2πd) is identical and attractive!',
    applyPreset: { mode: 'wire_force_integral', forceScenario: 'parallel_wires', currentA: 2, secondCurrentA: 10, parallelSameDir: true },
  },
];
