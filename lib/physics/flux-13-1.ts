/**
 * AP Physics C: Electricity & Magnetism — Unit 13, Topic 13.1
 * Magnetic Flux (CED Page 101)
 *
 * Pure deterministic physics engine (zero React / Three.js dependencies):
 *  - LO 13.1.A: Describe magnetic flux through an arbitrary area or geometric shape
 *  - EK 13.1.A.1: Constant field flux Φ_B = B · A = B A cos θ
 *  - EK 13.1.A.1.i: Area vector A perpendicular to surface plane and outward from a closed surface
 *  - EK 13.1.A.1.ii: Sign of flux determined by dot product B · A (+, 0, −)
 *  - EK 13.1.A.2: Surface integral Φ_B = ∫ B · dA for nonuniform fields & arbitrary curved/planar surfaces
 *  - Suggested AP Skills: 1.A, 2.A, 2.C, 3.B
 */

export const MU_0 = 4 * Math.PI * 1e-7; // T·m/A

export type Flux131Mode =
  | 'uniform_tilt'
  | 'nonuniform_integral'
  | 'closed_surface'
  | 'dual_compare';

export type PlanarShapeId = 'rectangle' | 'circle' | 'triangle' | 'semicircle';

export type NonuniformPresetId =
  | 'wire_rect'
  | 'linear_rect'
  | 'linear_triangle'
  | 'quadratic_rect';

export type ClosedShapeId = 'triangular_prism' | 'tilted_cube' | 'hemisphere_cap';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Flux131Params {
  mode: Flux131Mode;
  isPlaying: boolean;

  // Mode 1: Uniform Field & Tilted Arbitrary Shapes (13.1.A.1)
  planarShape: PlanarShapeId;
  uniformFieldMT: number; // 0 to 120 mT (along +x)
  tiltAngleDeg: number; // 0 to 180 deg (angle between \\vec{B} and normal \\vec{A})
  flipNormal: boolean; // flips \\vec{A} → -\\vec{A} to test EK 13.1.A.1.ii sign convention
  autoRotateLoop: boolean; // rotates θ(t) smoothly in viewport
  shapeWidthCm: number; // 4 to 20 cm (or diameter for circle/semicircle)
  shapeHeightCm: number; // 4 to 20 cm

  // Mode 2: Nonuniform Surface Integral ∫ B · dA (13.1.A.2)
  nonuniformPreset: NonuniformPresetId;
  wireCurrentA: number; // -30 to +30 A
  loopDistanceCm: number; // d: 2 to 12 cm from wire (or origin offset)
  integralWidthCm: number; // w: 4 to 16 cm
  integralHeightCm: number; // h: 4 to 16 cm
  integralTiltDeg: number; // 0 to 180 deg
  gradientB0MT: number; // B_0 in mT (-40 to +60)
  gradientSlopeMTPerM: number; // α in mT/m (-400 to +600) or β scaling
  riemannStrips: number; // N: 4 to 48
  selectedStripIndex: number; // 0..N-1 highlighted dA strip

  // Mode 3: Closed 3D Surfaces & Outward Normals (13.1.A.1.i–ii)
  closedShape: ClosedShapeId;
  closedFieldMT: number; // 10 to 100 mT along +x
  prismAngleDeg: number; // 20 to 70 deg (hypotenuse tilt α)
  cubeYawDeg: number; // -60 to +60 deg
  cubePitchDeg: number; // -45 to +45 deg
  closedScaleCm: number; // 6 to 16 cm

  // Mode 4: Dual Scenario Comparison (Skill 2.C)
  compShapeA: PlanarShapeId;
  compShapeB: PlanarShapeId;
  compFieldAMT: number; // 10 to 100 mT
  compFieldBMT: number; // 10 to 100 mT
  compSizeACm: number; // 4 to 18 cm
  compSizeBCm: number; // 4 to 18 cm
  compTiltADeg: number; // 0 to 180 deg
  compTiltBDeg: number; // 0 to 180 deg

  // Visual toggles
  showFieldLines: boolean;
  showProjectedShadow: boolean;
  showNormals: boolean;
}

export const DEFAULT_FLUX131_PARAMS: Flux131Params = {
  mode: 'uniform_tilt',
  isPlaying: true,

  planarShape: 'rectangle',
  uniformFieldMT: 50,
  tiltAngleDeg: 35,
  flipNormal: false,
  autoRotateLoop: false,
  shapeWidthCm: 12,
  shapeHeightCm: 10,

  nonuniformPreset: 'wire_rect',
  wireCurrentA: 15,
  loopDistanceCm: 4,
  integralWidthCm: 10,
  integralHeightCm: 10,
  integralTiltDeg: 0,
  gradientB0MT: 20,
  gradientSlopeMTPerM: 300,
  riemannStrips: 12,
  selectedStripIndex: 3,

  closedShape: 'triangular_prism',
  closedFieldMT: 60,
  prismAngleDeg: 37,
  cubeYawDeg: 28,
  cubePitchDeg: 18,
  closedScaleCm: 10,

  compShapeA: 'circle',
  compShapeB: 'circle',
  compFieldAMT: 50,
  compFieldBMT: 50,
  compSizeACm: 8,
  compSizeBCm: 16,
  compTiltADeg: 0,
  compTiltBDeg: 60,

  showFieldLines: true,
  showProjectedShadow: true,
  showNormals: true,
};

export interface UniformTiltResult {
  shape: PlanarShapeId;
  areaCm2: number;
  areaM2: number;
  effectiveAreaCm2: number; // A * |cos θ|
  normalAngleDeg: number; // effective θ between \\vec{B} and \\vec{A} (0..180)
  planeAngleDeg: number; // angle between \\vec{B} and surface plane (90 - θ_acute)
  cosTheta: number;
  fluxMicroWb: number; // Φ_B in μWb (10^-6 Wb)
  fluxMaxMicroWb: number; // B * A in μWb
  signStatus: 'positive' | 'zero' | 'negative';
  normalVec: Vec3;
  fluxVsAngleCurve: { deg: number; fluxMicroWb: number }[];
}

export interface IntegralStrip {
  index: number;
  xCenterCm: number;
  dxCm: number;
  stripHeightCm: number;
  dACm2: number;
  bLocalMT: number; // local B(x) in mT (or μT converted to mT)
  dFluxMicroWb: number;
}

export interface NonuniformIntegralResult {
  preset: NonuniformPresetId;
  strips: IntegralStrip[];
  selectedStrip: IntegralStrip;
  riemannFluxMicroWb: number;
  exactFluxMicroWb: number;
  errorPct: number;
  totalAreaCm2: number;
  averageFieldMT: number;
  bMinMT: number;
  bMaxMT: number;
  cosTheta: number;
  analyticFormulaLabel: string;
}

export interface ClosedFaceFlux {
  id: string;
  label: string;
  areaCm2: number;
  normal: Vec3;
  angleToBDeg: number;
  fluxMicroWb: number;
  role: 'exiting' | 'entering' | 'grazing';
}

export interface ClosedSurfaceResult {
  shape: ClosedShapeId;
  faces: ClosedFaceFlux[];
  fluxExitingMicroWb: number;
  fluxEnteringMicroWb: number;
  netFluxMicroWb: number;
  lawNote: string;
}

export interface DualCompareResult {
  areaACm2: number;
  areaBCm2: number;
  fluxAMicroWb: number;
  fluxBMicroWb: number;
  effAreaACm2: number;
  effAreaBCm2: number;
  ratioBtoA: number | null;
  absRatioBtoA: number | null;
  diffBMinusAMicroWb: number;
  verdictLabel: string;
  sameSign: boolean;
}

export interface Flux131State {
  mode: Flux131Mode;
  uniform: UniformTiltResult;
  nonuniform: NonuniformIntegralResult;
  closed: ClosedSurfaceResult;
  compare: DualCompareResult;
  activeEkBadge: string;
  activeInsight: string;
}

export function cleanZero(v: number): number {
  return Math.abs(v) < 1e-11 ? 0 : v;
}

export function computePlanarAreaCm2(
  shape: PlanarShapeId,
  widthCm: number,
  heightCm: number
): number {
  const w = Math.max(0.5, widthCm);
  const h = Math.max(0.5, heightCm);
  if (shape === 'rectangle') return w * h;
  if (shape === 'triangle') return 0.5 * w * h;
  if (shape === 'circle') {
    const r = 0.5 * w;
    return Math.PI * r * r;
  }
  // semicircle of diameter w (radius w/2)
  const r = 0.5 * w;
  return 0.5 * Math.PI * r * r;
}

export function computeUniformTilt(params: Flux131Params): UniformTiltResult {
  const areaCm2 = computePlanarAreaCm2(params.planarShape, params.shapeWidthCm, params.shapeHeightCm);
  const areaM2 = areaCm2 * 1e-4;
  const effectiveAngleDeg = params.flipNormal
    ? 180 - params.tiltAngleDeg
    : params.tiltAngleDeg;
  const rad = (effectiveAngleDeg * Math.PI) / 180;
  const cosTheta = cleanZero(Math.cos(rad));
  const sinTheta = cleanZero(Math.sin(rad));

  // B along +x, area normal in xy-plane: Â = (cos θ, sin θ, 0)
  const normalVec: Vec3 = { x: cosTheta, y: sinTheta, z: 0 };
  const bTesla = params.uniformFieldMT * 1e-3;
  const fluxMaxMicroWb = cleanZero(bTesla * areaM2 * 1e6);
  const fluxMicroWb = cleanZero(fluxMaxMicroWb * cosTheta);
  const effectiveAreaCm2 = cleanZero(areaCm2 * Math.abs(cosTheta));
  const planeAngleDeg = cleanZero(Math.abs(90 - effectiveAngleDeg));

  const signStatus: 'positive' | 'zero' | 'negative' =
    Math.abs(fluxMicroWb) < 1e-4 ? 'zero' : fluxMicroWb > 0 ? 'positive' : 'negative';

  const fluxVsAngleCurve: { deg: number; fluxMicroWb: number }[] = [];
  for (let deg = 0; deg <= 180; deg += 5) {
    fluxVsAngleCurve.push({
      deg,
      fluxMicroWb: cleanZero(fluxMaxMicroWb * Math.cos((deg * Math.PI) / 180)),
    });
  }

  return {
    shape: params.planarShape,
    areaCm2: cleanZero(areaCm2),
    areaM2,
    effectiveAreaCm2,
    normalAngleDeg: cleanZero(effectiveAngleDeg),
    planeAngleDeg,
    cosTheta,
    fluxMicroWb,
    fluxMaxMicroWb,
    signStatus,
    normalVec,
    fluxVsAngleCurve,
  };
}

export function computeNonuniformIntegral(params: Flux131Params): NonuniformIntegralResult {
  const N = Math.max(4, Math.min(60, Math.round(params.riemannStrips)));
  const dCm = Math.max(1.0, params.loopDistanceCm);
  const wCm = Math.max(2.0, params.integralWidthCm);
  const hCm = Math.max(2.0, params.integralHeightCm);
  const dM = dCm * 0.01;
  const wM = wCm * 0.01;
  const hM = hCm * 0.01;
  const cosTheta = cleanZero(Math.cos((params.integralTiltDeg * Math.PI) / 180));

  const strips: IntegralStrip[] = [];
  let riemannWb = 0;
  let totalAreaCm2 = 0;
  let bMinMT = Number.POSITIVE_INFINITY;
  let bMaxMT = Number.NEGATIVE_INFINITY;

  const xStartCm = params.nonuniformPreset === 'wire_rect' ? dCm : 0;
  const dxCm = wCm / N;
  const dxM = dxCm * 0.01;

  for (let i = 0; i < N; i++) {
    const xCenterCm = xStartCm + (i + 0.5) * dxCm;
    const xCenterM = xCenterCm * 0.01;
    let stripHeightCm = hCm;
    let bLocalT = 0;

    if (params.nonuniformPreset === 'wire_rect') {
      // B(x) = μ₀ I / (2π x)
      bLocalT = (MU_0 * params.wireCurrentA) / (2 * Math.PI * xCenterM);
    } else if (params.nonuniformPreset === 'linear_rect') {
      // B(x) = B_0 + α x
      bLocalT = params.gradientB0MT * 1e-3 + params.gradientSlopeMTPerM * 1e-3 * xCenterM;
    } else if (params.nonuniformPreset === 'linear_triangle') {
      // Right triangle: height tapers linearly from h at x=0 to 0 at x=w
      const u = (i + 0.5) / N;
      stripHeightCm = hCm * (1 - u);
      bLocalT = params.gradientB0MT * 1e-3 + params.gradientSlopeMTPerM * 1e-3 * xCenterM;
    } else {
      // quadratic_rect: B(x) = B_0 + β x^2 where β = gradientSlopeMTPerM / wM (so scale is clear)
      const betaTPerM2 = (params.gradientSlopeMTPerM * 1e-3) / Math.max(0.02, wM);
      bLocalT = params.gradientB0MT * 1e-3 + betaTPerM2 * xCenterM * xCenterM;
    }

    const dAM2 = stripHeightCm * 0.01 * dxM;
    const dACm2 = stripHeightCm * dxCm;
    const dFluxWb = bLocalT * dAM2 * cosTheta;
    const bLocalMT = cleanZero(bLocalT * 1e3);

    riemannWb += dFluxWb;
    totalAreaCm2 += dACm2;
    if (bLocalMT < bMinMT) bMinMT = bLocalMT;
    if (bLocalMT > bMaxMT) bMaxMT = bLocalMT;

    strips.push({
      index: i,
      xCenterCm: cleanZero(xCenterCm),
      dxCm: cleanZero(dxCm),
      stripHeightCm: cleanZero(stripHeightCm),
      dACm2: cleanZero(dACm2),
      bLocalMT,
      dFluxMicroWb: cleanZero(dFluxWb * 1e6),
    });
  }

  let exactWb = 0;
  let analyticFormulaLabel = '';

  if (params.nonuniformPreset === 'wire_rect') {
    exactWb = ((MU_0 * params.wireCurrentA * hM) / (2 * Math.PI)) * Math.log((dM + wM) / dM) * cosTheta;
    analyticFormulaLabel = 'Φ_B = (μ₀ I h / 2π) · ln((d + w) / d) · cos θ';
  } else if (params.nonuniformPreset === 'linear_rect') {
    const B0 = params.gradientB0MT * 1e-3;
    const alpha = params.gradientSlopeMTPerM * 1e-3;
    exactWb = hM * wM * (B0 + 0.5 * alpha * wM) * cosTheta;
    analyticFormulaLabel = 'Φ_B = h w (B₀ + ½ α w) · cos θ';
  } else if (params.nonuniformPreset === 'linear_triangle') {
    const B0 = params.gradientB0MT * 1e-3;
    const alpha = params.gradientSlopeMTPerM * 1e-3;
    // ∫_0^w (B0 + α x) h(1 - x/w) dx = (1/2) h w (B0 + (1/3) α w)
    exactWb = 0.5 * hM * wM * (B0 + (alpha * wM) / 3) * cosTheta;
    analyticFormulaLabel = 'Φ_B = ½ h w (B₀ + ⅓ α w) · cos θ';
  } else {
    const B0 = params.gradientB0MT * 1e-3;
    const beta = (params.gradientSlopeMTPerM * 1e-3) / Math.max(0.02, wM);
    exactWb = hM * (B0 * wM + (beta * wM ** 3) / 3) * cosTheta;
    analyticFormulaLabel = 'Φ_B = h (B₀ w + ⅓ β w³) · cos θ';
  }

  const riemannFluxMicroWb = cleanZero(riemannWb * 1e6);
  const exactFluxMicroWb = cleanZero(exactWb * 1e6);
  const denom = Math.max(Math.abs(exactFluxMicroWb), 1e-8);
  const errorPct =
    Math.abs(exactFluxMicroWb) < 1e-8
      ? Math.abs(riemannFluxMicroWb) < 1e-5
        ? 0
        : Math.abs(riemannFluxMicroWb)
      : (Math.abs(riemannFluxMicroWb - exactFluxMicroWb) / denom) * 100;

  const safeIdx = Math.max(0, Math.min(strips.length - 1, params.selectedStripIndex));
  const totalAreaM2 = totalAreaCm2 * 1e-4;
  const averageFieldMT =
    Math.abs(cosTheta) > 1e-5 && totalAreaM2 > 0
      ? cleanZero((exactWb / (totalAreaM2 * cosTheta)) * 1e3)
      : cleanZero((bMinMT + bMaxMT) * 0.5);

  return {
    preset: params.nonuniformPreset,
    strips,
    selectedStrip: strips[safeIdx],
    riemannFluxMicroWb,
    exactFluxMicroWb,
    errorPct,
    totalAreaCm2: cleanZero(totalAreaCm2),
    averageFieldMT,
    bMinMT: Number.isFinite(bMinMT) ? bMinMT : 0,
    bMaxMT: Number.isFinite(bMaxMT) ? bMaxMT : 0,
    cosTheta,
    analyticFormulaLabel,
  };
}

function classifyFaceRole(fluxMicroWb: number): 'exiting' | 'entering' | 'grazing' {
  if (Math.abs(fluxMicroWb) < 1e-4) return 'grazing';
  return fluxMicroWb > 0 ? 'exiting' : 'entering';
}

export function computeClosedSurface(params: Flux131Params): ClosedSurfaceResult {
  const bTesla = params.closedFieldMT * 1e-3; // \\vec{B} = (+B, 0, 0)
  const Lcm = Math.max(4, params.closedScaleCm);
  const faces: ClosedFaceFlux[] = [];

  if (params.closedShape === 'triangular_prism') {
    // Right triangular prism (wedge):
    // Vertical back face at x = 0: height H = L, depth D = L, outward normal (-1, 0, 0)
    // Bottom horizontal base: length W = H / tan(α), depth D = L, outward normal (0, -1, 0)
    // Slanted hypotenuse face at angle α to horizontal (normal tilts α from +y -> normal = (sin α, cos α, 0))
    // Wait: let α be the angle between the slanted face and the vertical back face? Even clearer:
    // Let α = prismAngleDeg be the wedge angle at the bottom-right corner (between bottom base and hypotenuse)!
    // Then H = L, base width W = H / tan α, slant length S = H / sin α.
    // Outward normal of slanted face = (+sin α, +cos α, 0).
    // Check dot product with B = (B, 0, 0): B · A_slant = B (S · D) sin α = B (H / sin α) D sin α = +B H D!
    // Back face: B · A_back = B (H · D) (-1) = -B H D! Exact cancellation!
    const alphaRad = (params.prismAngleDeg * Math.PI) / 180;
    const sinA = Math.sin(alphaRad);
    const cosA = Math.cos(alphaRad);
    const H = Lcm;
    const D = Lcm;
    const W = H / Math.max(0.15, Math.tan(alphaRad));
    const S = H / Math.max(0.15, sinA);

    const backAreaCm2 = H * D;
    const slantAreaCm2 = S * D;
    const bottomAreaCm2 = W * D;
    const triCapAreaCm2 = 0.5 * W * H;

    const rawFaces: { id: string; label: string; areaCm2: number; normal: Vec3 }[] = [
      { id: 'back', label: 'Vertical Back Face (−x̂)', areaCm2: backAreaCm2, normal: { x: -1, y: 0, z: 0 } },
      { id: 'slant', label: `Slanted Face (α = ${params.prismAngleDeg}°)`, areaCm2: slantAreaCm2, normal: { x: sinA, y: cosA, z: 0 } },
      { id: 'bottom', label: 'Bottom Base (−ŷ)', areaCm2: bottomAreaCm2, normal: { x: 0, y: -1, z: 0 } },
      { id: 'front-cap', label: 'Front Triangle Cap (+ẑ)', areaCm2: triCapAreaCm2, normal: { x: 0, y: 0, z: 1 } },
      { id: 'rear-cap', label: 'Rear Triangle Cap (−ẑ)', areaCm2: triCapAreaCm2, normal: { x: 0, y: 0, z: -1 } },
    ];

    for (const f of rawFaces) {
      const cosAng = Math.max(-1, Math.min(1, f.normal.x));
      const angleToBDeg = cleanZero((Math.acos(cosAng) * 180) / Math.PI);
      const fluxMicroWb = cleanZero(bTesla * (f.areaCm2 * 1e-4) * f.normal.x * 1e6);
      faces.push({
        id: f.id,
        label: f.label,
        areaCm2: cleanZero(f.areaCm2),
        normal: { x: cleanZero(f.normal.x), y: cleanZero(f.normal.y), z: cleanZero(f.normal.z) },
        angleToBDeg,
        fluxMicroWb,
        role: classifyFaceRole(fluxMicroWb),
      });
    }
  } else if (params.closedShape === 'tilted_cube') {
    // Rotate standard 6 cube face normals by yaw (around y) then pitch (around z)
    const yaw = (params.cubeYawDeg * Math.PI) / 180;
    const pitch = (params.cubePitchDeg * Math.PI) / 180;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const rotateNormal = (v: Vec3): Vec3 => {
      // Pitch around Z: (x', y', z') = (x cp - y sp, x sp + y cp, z)
      const x1 = v.x * cp - v.y * sp;
      const y1 = v.x * sp + v.y * cp;
      const z1 = v.z;
      // Yaw around Y: (x'', y'', z'') = (x1 cy + z1 sy, y1, -x1 sy + z1 cy)
      return {
        x: cleanZero(x1 * cy + z1 * sy),
        y: cleanZero(y1),
        z: cleanZero(-x1 * sy + z1 * cy),
      };
    };

    const faceAreaCm2 = Lcm * Lcm;
    const baseNormals: { id: string; label: string; n: Vec3 }[] = [
      { id: 'px', label: 'Face +X′', n: { x: 1, y: 0, z: 0 } },
      { id: 'nx', label: 'Face −X′', n: { x: -1, y: 0, z: 0 } },
      { id: 'py', label: 'Face +Y′', n: { x: 0, y: 1, z: 0 } },
      { id: 'ny', label: 'Face −Y′', n: { x: 0, y: -1, z: 0 } },
      { id: 'pz', label: 'Face +Z′', n: { x: 0, y: 0, z: 1 } },
      { id: 'nz', label: 'Face −Z′', n: { x: 0, y: 0, z: -1 } },
    ];

    for (const bf of baseNormals) {
      const n = rotateNormal(bf.n);
      const cosAng = Math.max(-1, Math.min(1, n.x));
      const angleToBDeg = cleanZero((Math.acos(cosAng) * 180) / Math.PI);
      const fluxMicroWb = cleanZero(bTesla * (faceAreaCm2 * 1e-4) * n.x * 1e6);
      faces.push({
        id: bf.id,
        label: bf.label,
        areaCm2: cleanZero(faceAreaCm2),
        normal: n,
        angleToBDeg,
        fluxMicroWb,
        role: classifyFaceRole(fluxMicroWb),
      });
    }
  } else {
    // Hemisphere cap (axis along +x): flat circular base at x=0 (normal -x̂), curved dome for x>0 (outward radial)
    const R = 0.5 * Lcm;
    const baseAreaCm2 = Math.PI * R * R;
    const domeAreaCm2 = 2 * Math.PI * R * R;
    const fluxBaseMicroWb = cleanZero(-bTesla * (baseAreaCm2 * 1e-4) * 1e6);
    const fluxDomeMicroWb = cleanZero(+bTesla * (baseAreaCm2 * 1e-4) * 1e6);

    faces.push(
      {
        id: 'flat-base',
        label: 'Flat Circular Base (−x̂)',
        areaCm2: cleanZero(baseAreaCm2),
        normal: { x: -1, y: 0, z: 0 },
        angleToBDeg: 180,
        fluxMicroWb: fluxBaseMicroWb,
        role: 'entering',
      },
      {
        id: 'curved-dome',
        label: 'Curved Hemispherical Dome (∫ \\vec{B}·d\\vec{A})',
        areaCm2: cleanZero(domeAreaCm2),
        normal: { x: 1, y: 0, z: 0 }, // effective outward axis
        angleToBDeg: 0,
        fluxMicroWb: fluxDomeMicroWb,
        role: 'exiting',
      }
    );
  }

  let fluxExitingMicroWb = 0;
  let fluxEnteringMicroWb = 0;
  for (const f of faces) {
    if (f.fluxMicroWb > 0) fluxExitingMicroWb += f.fluxMicroWb;
    if (f.fluxMicroWb < 0) fluxEnteringMicroWb += f.fluxMicroWb;
  }
  const netFluxMicroWb = cleanZero(fluxExitingMicroWb + fluxEnteringMicroWb);

  const lawNote =
    params.closedShape === 'triangular_prism'
      ? 'Slanted face has larger area S·D = (H·D)/sin α, but cos(90°−α) = sin α cancels exactly → Φ_slant = +BHD = −Φ_back!'
      : params.closedShape === 'hemisphere_cap'
      ? 'Although the hemisphere surface area is 2πR², integrating \\vec{B}·d\\vec{A} over the curved dome gives +B(πR²) = exact projected disk flux!'
      : 'Rotating the cube tilts individual faces, yet opposite outward normals always pair so ∮ \\vec{B}·d\\vec{A} = Φ_out + Φ_in ≡ 0!';

  return {
    shape: params.closedShape,
    faces,
    fluxExitingMicroWb: cleanZero(fluxExitingMicroWb),
    fluxEnteringMicroWb: cleanZero(fluxEnteringMicroWb),
    netFluxMicroWb,
    lawNote,
  };
}

export function computeDualCompare(params: Flux131Params): DualCompareResult {
  const areaACm2 = computePlanarAreaCm2(params.compShapeA, params.compSizeACm, params.compSizeACm);
  const areaBCm2 = computePlanarAreaCm2(params.compShapeB, params.compSizeBCm, params.compSizeBCm);
  const cosA = cleanZero(Math.cos((params.compTiltADeg * Math.PI) / 180));
  const cosB = cleanZero(Math.cos((params.compTiltBDeg * Math.PI) / 180));

  const fluxAMicroWb = cleanZero(params.compFieldAMT * 1e-3 * (areaACm2 * 1e-4) * cosA * 1e6);
  const fluxBMicroWb = cleanZero(params.compFieldBMT * 1e-3 * (areaBCm2 * 1e-4) * cosB * 1e6);
  const effAreaACm2 = cleanZero(areaACm2 * Math.abs(cosA));
  const effAreaBCm2 = cleanZero(areaBCm2 * Math.abs(cosB));

  const ratioBtoA = Math.abs(fluxAMicroWb) > 1e-5 ? cleanZero(fluxBMicroWb / fluxAMicroWb) : null;
  const absRatioBtoA = ratioBtoA !== null ? Math.abs(ratioBtoA) : null;
  const diffBMinusAMicroWb = cleanZero(fluxBMicroWb - fluxAMicroWb);
  const sameSign = fluxAMicroWb * fluxBMicroWb >= 0;

  let verdictLabel = 'Equal Magnetic Flux (Φ_B = Φ_A)';
  if (Math.abs(fluxBMicroWb - fluxAMicroWb) < 1e-2) {
    verdictLabel = 'Identical Signed Flux (Φ_B = Φ_A)';
  } else if (Math.abs(Math.abs(fluxBMicroWb) - Math.abs(fluxAMicroWb)) < 1e-2 && !sameSign) {
    verdictLabel = 'Equal Magnitude, Opposite Sign (Φ_B = −Φ_A)';
  } else if (Math.abs(fluxBMicroWb) > Math.abs(fluxAMicroWb)) {
    verdictLabel =
      absRatioBtoA !== null
        ? `|Φ_B| > |Φ_A| (${absRatioBtoA.toFixed(2)}× magnitude${sameSign ? '' : ', opposite sign'})`
        : '|Φ_B| > |Φ_A| (Φ_A = 0)';
  } else {
    verdictLabel =
      absRatioBtoA !== null
        ? `|Φ_B| < |Φ_A| (${absRatioBtoA.toFixed(2)}× magnitude${sameSign ? '' : ', opposite sign'})`
        : '|Φ_B| < |Φ_A|';
  }

  return {
    areaACm2: cleanZero(areaACm2),
    areaBCm2: cleanZero(areaBCm2),
    fluxAMicroWb,
    fluxBMicroWb,
    effAreaACm2,
    effAreaBCm2,
    ratioBtoA,
    absRatioBtoA,
    diffBMinusAMicroWb,
    verdictLabel,
    sameSign,
  };
}

export function computeFlux131State(params: Flux131Params): Flux131State {
  const uniform = computeUniformTilt(params);
  const nonuniform = computeNonuniformIntegral(params);
  const closed = computeClosedSurface(params);
  const compare = computeDualCompare(params);

  let activeEkBadge = '13.1.A.1';
  let activeInsight = '';

  if (params.mode === 'uniform_tilt') {
    activeEkBadge = uniform.signStatus === 'negative' ? '13.1.A.1.ii' : '13.1.A.1';
    activeInsight =
      uniform.signStatus === 'zero'
        ? `Normal vector \\vec{A} is perpendicular to \\vec{B} (θ = 90°, plane parallel to field) → zero field lines pierce the surface, so Φ_B = B·A = 0.`
        : `Normal angle θ = ${uniform.normalAngleDeg.toFixed(0)}° (plane angle ${uniform.planeAngleDeg.toFixed(0)}°) gives projected area A_⊥ = ${uniform.effectiveAreaCm2.toFixed(1)} cm² and ${uniform.signStatus} flux Φ_B = ${uniform.fluxMicroWb.toFixed(2)} μWb.`;
  } else if (params.mode === 'nonuniform_integral') {
    activeEkBadge = '13.1.A.2';
    activeInsight = `${params.riemannStrips}-strip Riemann sum gives ${nonuniform.riemannFluxMicroWb.toFixed(3)} μWb vs. exact ∫ \\vec{B}·d\\vec{A} = ${nonuniform.exactFluxMicroWb.toFixed(3)} μWb (error ${nonuniform.errorPct.toFixed(2)}%).`;
  } else if (params.mode === 'closed_surface') {
    activeEkBadge = '13.1.A.1.i · Closed';
    activeInsight = `${closed.lawNote} Exiting (+${closed.fluxExitingMicroWb.toFixed(2)} μWb) + Entering (${closed.fluxEnteringMicroWb.toFixed(2)} μWb) = ${closed.netFluxMicroWb.toFixed(2)} μWb.`;
  } else {
    activeEkBadge = 'Skill 2.C · Compare';
    activeInsight = `Scenario A: Φ_A = ${compare.fluxAMicroWb.toFixed(2)} μWb vs. Scenario B: Φ_B = ${compare.fluxBMicroWb.toFixed(2)} μWb → ${compare.verdictLabel}.`;
  }

  return {
    mode: params.mode,
    uniform,
    nonuniform,
    closed,
    compare,
    activeEkBadge,
    activeInsight,
  };
}

// ============================================================================
// SKILL 2.A — Symbolic Derivations (AP CED Topic 13.1)
// ============================================================================

export interface DerivationStep131 {
  step: string;
  formula: string;
  note: string;
}

export interface DerivationItem131 {
  id: string;
  title: string;
  ekRef: string;
  targetFormula: string;
  steps: DerivationStep131[];
}

export const DERIVATIONS_131: DerivationItem131[] = [
  {
    id: 'tilted_planar',
    title: 'Constant Field Through Tilted Surface',
    ekRef: 'EK 13.1.A.1',
    targetFormula: 'Φ_B = B A cos θ = B A sin φ_plane',
    steps: [
      {
        step: '1. Define area vector \\vec{A}',
        formula: '\\vec{A} = A n̂  (n̂ ⊥ plane of loop)',
        note: 'The area vector is ALWAYS perpendicular to the surface plane — never parallel to it (13.1.A.1.i).',
      },
      {
        step: '2. Take vector dot product',
        formula: 'Φ_B = \\vec{B} · \\vec{A} = |\\vec{B}| |\\vec{A}| cos θ',
        note: 'θ is the angle between \\vec{B} and the normal n̂. If a problem gives angle φ to the surface plane, θ = 90° − φ so cos θ = sin φ.',
      },
      {
        step: '3. Determine flux sign',
        formula: '0° ≤ θ < 90° ⇒ +Φ_B · θ = 90° ⇒ 0 · 90° < θ ≤ 180° ⇒ −Φ_B',
        note: 'Sign comes strictly from the cosine of the angle between \\vec{B} and n̂ (13.1.A.1.ii).',
      },
      {
        step: '4. Geometric projection view',
        formula: 'Φ_B = B (A cos θ) = B A_⊥',
        note: 'Only the projected cross-sectional area perpendicular to the magnetic field lines captures flux.',
      },
    ],
  },
  {
    id: 'wire_rect_flux',
    title: 'Rectangular Loop Next to Long Straight Wire',
    ekRef: 'EK 13.1.A.2',
    targetFormula: 'Φ_B = (μ₀ I h / 2π) ln((d + w) / d)',
    steps: [
      {
        step: '1. Write spatial field B(x)',
        formula: 'B(x) = μ₀ I / (2π x)',
        note: 'Since B varies with distance x from the wire, constant-field Φ = BA cannot be used; integrate ∫ \\vec{B}·d\\vec{A}.',
      },
      {
        step: '2. Choose parallel strip dA',
        formula: 'dA = h dx  (parallel to wire)',
        note: 'Every point along a thin vertical strip at distance x shares the exact same magnetic field B(x).',
      },
      {
        step: '3. Set up definite integral',
        formula: 'Φ_B = ∫_d^(d+w) [μ₀ I / (2π x)] h dx',
        note: 'Pull constant factors μ₀ I h / (2π) outside the integral over x from inner edge d to outer edge d + w.',
      },
      {
        step: '4. Evaluate logarithm',
        formula: 'Φ_B = (μ₀ I h / 2π) [ln x]_d^(d+w) = (μ₀ I h / 2π) ln((d + w)/d)',
        note: 'Notice that multiplying both d and w by the same factor leaves (d+w)/d — and hence Φ_B — unchanged!',
      },
    ],
  },
  {
    id: 'linear_triangle_flux',
    title: 'Linear Field Gradient B(x) = B₀ + αx on Triangle',
    ekRef: 'EK 13.1.A.2',
    targetFormula: 'Φ_B = ½ h w (B₀ + ⅓ α w)',
    steps: [
      {
        step: '1. Express variable strip height',
        formula: 'y(x) = h (1 − x / w)  ⇒  dA = h (1 − x/w) dx',
        note: 'For a right triangle tapering from height h at x = 0 to 0 at x = w, strip height varies linearly with x.',
      },
      {
        step: '2. Substitute B(x) into ∫ B dA',
        formula: 'Φ_B = ∫₀^w (B₀ + α x) · h (1 − x/w) dx',
        note: 'Expand the integrand: h [B₀ + (α − B₀/w) x − (α/w) x²].',
      },
      {
        step: '3. Integrate term-by-term',
        formula: 'Φ_B = h [B₀ w + ½(α − B₀/w) w² − ⅓(α/w) w³]',
        note: 'Collect B₀ terms (w − ½w = ½w) and α terms (½w² − ⅓w² = ⅙w²).',
      },
      {
        step: '4. Factor area A = ½ h w',
        formula: 'Φ_B = (½ h w)(B₀ + ⅓ α w) = A · B(x_centroid)',
        note: 'Because a triangle’s area centroid is at x = w/3 (not w/2), the weighted average field equals B(w/3)!',
      },
    ],
  },
  {
    id: 'wedge_closed_flux',
    title: 'Closed Wedge / Curved Cap Projection Theorem',
    ekRef: 'EK 13.1.A.1.i–ii',
    targetFormula: 'Φ_slant = +B H D · ∮ \\vec{B} · d\\vec{A} = 0',
    steps: [
      {
        step: '1. Assign outward normals',
        formula: 'Back: n̂ = −x̂ · Base: n̂ = −ŷ · Slant: n̂ = sin α x̂ + cos α ŷ',
        note: 'Every closed-surface face normal points strictly OUTWARD from the enclosed volume (13.1.A.1.i).',
      },
      {
        step: '2. Evaluate entering back face',
        formula: 'Φ_back = (B x̂) · (H D)(−x̂) = −B H D',
        note: 'Field enters opposite the outward normal (θ = 180°), yielding negative flux.',
      },
      {
        step: '3. Evaluate exiting slanted face',
        formula: 'A_slant = (H / sin α) D  ⇒  Φ_slant = B (H D / sin α) sin α = +B H D',
        note: 'Larger slanted area cancels smaller normal projection sin α identically.',
      },
      {
        step: '4. Sum over all 5 closed faces',
        formula: 'Φ_net = −BHD + BHD + 0 + 0 + 0 = 0',
        note: 'For any uniform field (or any real magnetic field with no monopoles), net flux through a closed surface is 0.',
      },
    ],
  },
];

// ============================================================================
// SKILL 3.B — Claim-Making Conceptual Checks (AP CED Topic 13.1)
// ============================================================================

export interface Skill3BQuestion131 {
  id: string;
  ekRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const SKILL_3B_QUESTIONS_131: Skill3BQuestion131[] = [
  {
    id: 'q-angle-trap',
    ekRef: 'EK 13.1.A.1.i',
    prompt:
      'A uniform magnetic field B makes an angle of 30° with the PLANE of a flat circular loop of area A. What is the magnitude of the magnetic flux through the loop?',
    choices: [
      '½ B A  (since θ between \\vec{B} and normal \\vec{A} is 60°, and cos 60° = sin 30° = ½)',
      '(√3 / 2) B A  (using cos 30° directly)',
      'B A  (because field lines pass through the entire circle)',
      '0  (because the field is not perpendicular to the loop)',
    ],
    correctIndex: 0,
    explanation:
      'In Φ_B = \\vec{B}·\\vec{A} = BA cos θ, θ is the angle between \\vec{B} and the area vector \\vec{A} (perpendicular to the plane). A 30° angle with the plane corresponds to θ = 90° − 30° = 60° with the normal, giving BA cos 60° = ½ BA.',
  },
  {
    id: 'q-hemisphere-cap',
    ekRef: 'EK 13.1.A.2',
    prompt:
      'A uniform magnetic field B passes perpendicularly into the flat circular base (radius R) of an open hemispherical bowl of curved area 2πR². What is the magnitude of the magnetic flux through the curved dome?',
    choices: [
      'B (π R²), identical to the flat circular opening because all entering field lines exit the dome.',
      'B (2π R²), because the curved surface area is twice the flat circle.',
      '0, because the curved dome has outward normals pointing in every direction.',
      '½ B (π R²), because the average angle on a sphere is 60°.',
    ],
    correctIndex: 0,
    explanation:
      'Closing the dome with its flat base forms a closed surface with net flux ∮ \\vec{B}·d\\vec{A} = 0. Since Φ_base = −B(πR²), the integral over the curved hemisphere MUST be Φ_dome = +B(πR²).',
  },
  {
    id: 'q-wire-shift',
    ekRef: 'EK 13.1.A.2 · 2.C',
    prompt:
      'A square loop of side w sits coplanar with a long straight current-carrying wire at inner distance d = w. If the loop is slid farther away to d′ = 2w without rotating, how does Φ_B change?',
    choices: [
      'It decreases by a factor ln(3/2) / ln(2) ≈ 0.585 (less than half is lost, not simply 1/2).',
      'It drops to exactly ½ of its original value because B ∝ 1/r.',
      'It stays constant because the loop area w² did not change.',
      'It drops to ¼ of its original value by an inverse-square law.',
    ],
    correctIndex: 0,
    explanation:
      'Integrating B(x) = μ₀I/(2πx) yields Φ_B = (μ₀Iw/2π) ln((d+w)/d). At d = w, the factor is ln(2) ≈ 0.693; at d = 2w, it is ln(3/2) ≈ 0.405, so Φ′/Φ = ln(1.5)/ln(2) ≈ 0.585.',
  },
  {
    id: 'q-negative-flux',
    ekRef: 'EK 13.1.A.1.ii',
    prompt:
      'A closed cube rests in a uniform magnetic field directed along +x̂. Which statement about the magnetic flux through its faces is physically accurate?',
    choices: [
      'Flux is negative on the face where \\vec{B} enters (opposite outward n̂), positive where \\vec{B} exits, and their sum is 0.',
      'Flux is positive on every face pierced by field lines because flux is an unsigned count of lines.',
      'Flux is zero on every individual face because ∮ \\vec{B}·d\\vec{A} = 0.',
      'Flux sign depends on whether the cube is made of copper or plastic.',
    ],
    correctIndex: 0,
    explanation:
      'By EK 13.1.A.1.i–ii, area vectors on a closed surface point outward, and the sign of flux comes from \\vec{B}·\\vec{A}. Entering field lines yield negative flux, exiting lines yield positive flux, and together they sum to zero.',
  },
  {
    id: 'q-double-radius-tilt',
    ekRef: 'EK 13.1.A.1 · 2.C',
    prompt:
      'Loop A (radius R, θ_A = 0°) and Loop B (radius 2R, θ_B = 60°) sit in the same uniform magnetic field B. How does Φ_B compare to Φ_A?',
    choices: [
      'Φ_B = 2 Φ_A  (area quadruples to 4A, while cos 60° = ½ cuts projected area in half).',
      'Φ_B = Φ_A  (doubling radius cancels the 60° tilt).',
      'Φ_B = 4 Φ_A  (flux depends only on total area πr²).',
      'Φ_B = √3 Φ_A  (because sin 60° = √3/2).',
    ],
    correctIndex: 0,
    explanation:
      'Area scales quadratically with radius (A_B = π(2R)² = 4 A_A). Multiplying by cos 60° = 0.5 gives Φ_B = B(4 A_A)(0.5) = 2 B A_A = 2 Φ_A.',
  },
];
