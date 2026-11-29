export const K_COULOMB_92 = 8.9875517923e9; // N*m^2/C^2
export const EPSILON_0_92 = 8.8541878128e-12; // C^2/(N*m^2)
const MICRO = 1e-6;

export type Potential92Mode =
  | 'scalar_superposition'
  | 'continuous_integral'
  | 'gradient_e_from_v'
  | 'line_integral_path';

export type SuperpositionPreset92 = 'single' | 'dipole' | 'twin' | 'quadrupole';

export type ContinuousDist92 =
  | 'ring_axis'
  | 'arc_center'
  | 'rod_bisector'
  | 'rod_collinear'
  | 'infinite_line';

export type GradientProfile92 = 'battery_plates' | 'gaussian_hill' | 'dipole_wave';
export type PathShape92 = 'direct' | 'step_iso' | 'curved_detour';
export type ChartMetric92 = 'primary' | 'secondary' | 'derivative';

export interface Potential92Params {
  mode: Potential92Mode;

  // Mode 1: Scalar Superposition & Isolines (9.2.A.1, 9.2.A.2.i-ii, 9.2.B.3)
  supPreset: SuperpositionPreset92;
  supQ1MicroC: number;
  supQ2MicroC: number;
  supHalfSepM: number; // half-separation a for dipole/twin/quadrupole
  supProbeXM: number;
  supProbeYM: number;
  supTestQMicroC: number; // test charge q0 to show U_E = q0 * V

  // Mode 2: Continuous Distribution Integration (9.2.A.2 & Boundary Statement)
  contDist: ContinuousDist92;
  contQMicroC: number; // total Q (or lambda in uC/m for infinite_line)
  contGeomSizeM: number; // radius R (ring/arc) or length L (rod) or ref r0 (infinite line)
  contArcDeg: number; // arc angular span in degrees (30..360)
  contProbeDistM: number; // z (ring), y (bisector), d (collinear), or r (infinite line)
  contSegmentsN: number; // Riemann sum segments N (4..40)

  // Mode 3: Gradient E_x = -dV/dx & Battery Uniform Field (9.2.A.4, 9.2.B.1, 9.2.B.3)
  gradProfile: GradientProfile92;
  gradVPeakKV: number; // peak potential or battery EMF in kV (0.5..12 kV)
  gradSpanM: number; // plate spacing or characteristic width in m
  gradProbeXM: number; // probe x in [-span/2, +span/2]
  gradTestQMicroC: number; // signed test charge q0

  // Mode 4: Line Integral ΔV = -∫ E·dr & Path Independence (9.2.A.3, 9.2.A.4, 9.2.B.2)
  pathFieldKind: 'uniform_battery' | 'radial_point';
  pathBatteryKV: number; // battery voltage ΔV across plates (kV) or source scale
  pathSourceQMicroC: number; // point charge Q for radial field
  pathShape: PathShape92;
  pathProgress: number; // 0..1 along path A -> B
  pathTestQMicroC: number;

  // Visual overlays
  showSurfaceOrCurves: boolean;
  showIsolines: boolean;
  showFieldVectors: boolean;
  showVoltagePlinth: boolean;
}

export const DEFAULT_POTENTIAL92_PARAMS: Potential92Params = {
  mode: 'scalar_superposition',

  supPreset: 'dipole',
  supQ1MicroC: 4.0,
  supQ2MicroC: -4.0,
  supHalfSepM: 1.2,
  supProbeXM: 0.25,
  supProbeYM: 0.95,
  supTestQMicroC: 2.0,

  contDist: 'ring_axis',
  contQMicroC: 6.0,
  contGeomSizeM: 1.2,
  contArcDeg: 180,
  contProbeDistM: 1.4,
  contSegmentsN: 16,

  gradProfile: 'battery_plates',
  gradVPeakKV: 6.0,
  gradSpanM: 3.0,
  gradProbeXM: 0.3,
  gradTestQMicroC: 2.0,

  pathFieldKind: 'uniform_battery',
  pathBatteryKV: 8.0,
  pathSourceQMicroC: 5.0,
  pathShape: 'step_iso',
  pathProgress: 0.65,
  pathTestQMicroC: 2.0,

  showSurfaceOrCurves: true,
  showIsolines: true,
  showFieldVectors: true,
  showVoltagePlinth: true,
};

export function clamp92(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export interface PointSource92 {
  id: string;
  label: string;
  qMicroC: number;
  x: number;
  y: number;
}

export interface SuperpositionState92 {
  sources: PointSource92[];
  probeX: number;
  probeY: number;
  vComponentsKV: Array<{ label: string; vKV: number; rM: number }>;
  vTotalKV: number;
  exKVPerM: number;
  eyKVPerM: number;
  eMagKVPerM: number;
  uTestMj: number; // U_E = q0 * V in mJ (uC * kV = mJ!)
  uPerQCheckKV: number; // U_E / q0 = V
  isolineTangentX: number; // unit tangent perpendicular to E
  isolineTangentY: number;
  eDotTangent: number; // strictly 0 (EK 9.2.B.3.iv)
}

export interface ContinuousElement92 {
  x: number;
  y: number;
  z: number;
  dqMicroC: number;
  rM: number;
  dvKV: number;
}

export interface ContinuousIntegralState92 {
  dist: ContinuousDist92;
  distLabel: string;
  symbolicFormula: string;
  vExactKV: number;
  vRiemannKV: number;
  percentError: number;
  probePos: { x: number; y: number; z: number };
  elements: ContinuousElement92[];
  eAlongAxisKVPerM: number;
  note: string;
}

export interface GradientState92 {
  profile: GradientProfile92;
  probeXM: number;
  halfSpanM: number;
  vAtProbeKV: number;
  dVdXKVPerM: number;
  exKVPerM: number; // exact -dV/dx
  fxMN: number; // force on q0 in mN (uC * kV/m = mN!)
  uTestMj: number;
  vLeftKV: number;
  vRightKV: number;
  deltaVPlatesKV: number;
  isolineXs: number[]; // x positions of evenly spaced equipotentials
}

export interface PathSample92 {
  s: number;
  x: number;
  y: number;
  vKV: number;
  exKVPerM: number;
  eyKVPerM: number;
  cumDeltaVKV: number;
}

export interface LineIntegralState92 {
  fieldKind: 'uniform_battery' | 'radial_point';
  pathShape: PathShape92;
  pointA: { x: number; y: number; vKV: number };
  pointB: { x: number; y: number; vKV: number };
  currentPos: { x: number; y: number; vKV: number };
  currentE: { ex: number; ey: number };
  currentTangent: { tx: number; ty: number };
  eDotT: number; // E · t_hat (kV/m)
  deltaVExactKV: number; // V_B - V_A
  deltaVDirectKV: number;
  deltaVStepKV: number;
  deltaVDetourKV: number;
  cumDeltaVCurrentKV: number; // -∫_A^P E·dr
  deltaUCurrentMj: number; // q0 * cumDeltaVCurrent
  deltaUFullMj: number; // q0 * (V_B - V_A)
  pathLengthM: number;
  samples: PathSample92[];
}

export interface Potential92Evaluation {
  mode: Potential92Mode;
  superposition: SuperpositionState92;
  continuous: ContinuousIntegralState92;
  gradient: GradientState92;
  pathIntegral: LineIntegralState92;
  headlineInsight: string;
}

export interface PlottedPoint92 {
  id: number;
  mode: Potential92Mode;
  xLabel: string;
  xVal: number;
  yVal: number;
  summary: string;
}

export interface ChartPoint92 {
  x: number;
  y1: number;
  y2?: number;
}

export interface ChartSeries92 {
  title: string;
  xLabel: string;
  yLabel: string;
  series1Label: string;
  series2Label?: string;
  points: ChartPoint92[];
  cursorX: number;
  cursorY1: number;
  yMin: number;
  yMax: number;
  plottedDots: Array<{ x: number; y: number; id: number }>;
}

export interface DerivationStep92 {
  step: number;
  title: string;
  expression: string;
  explanation: string;
}

export interface CalcDrill92 {
  id: string;
  mode: Potential92Mode;
  prompt: string;
  options: [string, string, string];
  correctIndex: number;
  solution: string;
}

export interface ClaimCard92 {
  id: string;
  ekCode: string;
  statement: string;
  verdict: 'TRUE' | 'FALSE';
  justification: string;
  preset: Partial<Potential92Params>;
}

// =========================================================================
// CORE PHYSICS HELPERS (kV, m, μC, mJ, mN — exact SI unit consistency!)
// Note: k * (1 μC) / (1 m) = 8.98755 kV!
//       (1 μC) * (1 kV) = 1 mJ!
//       (1 μC) * (1 kV/m) = 1 mN!
// =========================================================================

export function pointPotentialKV(qMicroC: number, rM: number): number {
  const safeR = Math.max(0.18, rM);
  return (K_COULOMB_92 * (qMicroC * MICRO)) / safeR / 1000;
}

export function buildSuperpositionSources92(p: Potential92Params): PointSource92[] {
  const a = clamp92(p.supHalfSepM, 0.5, 2.0);
  if (p.supPreset === 'single') {
    return [{ id: 'q1', label: 'q₁', qMicroC: p.supQ1MicroC, x: 0, y: 0 }];
  }
  if (p.supPreset === 'quadrupole') {
    const q = Math.abs(p.supQ1MicroC) < 0.2 ? 4.0 : p.supQ1MicroC;
    const s = a * 0.85;
    return [
      { id: 'q1', label: 'q₁', qMicroC: q, x: -s, y: s },
      { id: 'q2', label: 'q₂', qMicroC: -q, x: s, y: s },
      { id: 'q3', label: 'q₃', qMicroC: q, x: s, y: -s },
      { id: 'q4', label: 'q₄', qMicroC: -q, x: -s, y: -s },
    ];
  }
  // dipole or twin
  return [
    { id: 'q1', label: 'q₁', qMicroC: p.supQ1MicroC, x: -a, y: 0 },
    { id: 'q2', label: 'q₂', qMicroC: p.supQ2MicroC, x: a, y: 0 },
  ];
}

export function evaluateSuperpositionFieldAt(
  sources: PointSource92[],
  x: number,
  y: number,
  softening = 0.22,
): { vKV: number; exKVPerM: number; eyKVPerM: number } {
  let vKV = 0;
  let ex = 0;
  let ey = 0;
  const kMicroToKV = (K_COULOMB_92 * MICRO) / 1000; // 8.98755 kV*m/uC
  for (const s of sources) {
    const dx = x - s.x;
    const dy = y - s.y;
    const r2 = dx * dx + dy * dy;
    const rEff = Math.sqrt(r2 + softening * softening * 0.15);
    const r = Math.max(softening, Math.sqrt(r2));
    vKV += (kMicroToKV * s.qMicroC) / r;
    const r3 = rEff * rEff * rEff;
    ex += (kMicroToKV * s.qMicroC * dx) / r3;
    ey += (kMicroToKV * s.qMicroC * dy) / r3;
  }
  return { vKV, exKVPerM: ex, eyKVPerM: ey };
}

export function evaluateSuperposition92(p: Potential92Params): SuperpositionState92 {
  const sources = buildSuperpositionSources92(p);
  const px = clamp92(p.supProbeXM, -2.6, 2.6);
  const py = clamp92(p.supProbeYM, -2.0, 2.0);
  const kMicroToKV = (K_COULOMB_92 * MICRO) / 1000;

  let vTotalKV = 0;
  let exKVPerM = 0;
  let eyKVPerM = 0;
  const vComponentsKV: Array<{ label: string; vKV: number; rM: number }> = [];

  for (const s of sources) {
    const dx = px - s.x;
    const dy = py - s.y;
    const r = Math.max(0.24, Math.hypot(dx, dy));
    const vComp = (kMicroToKV * s.qMicroC) / r;
    vTotalKV += vComp;
    exKVPerM += (kMicroToKV * s.qMicroC * dx) / (r * r * r);
    eyKVPerM += (kMicroToKV * s.qMicroC * dy) / (r * r * r);
    vComponentsKV.push({ label: s.label, vKV: vComp, rM: r });
  }

  const eMagKVPerM = Math.hypot(exKVPerM, eyKVPerM);
  const isolineTangentX = eMagKVPerM > 1e-6 ? -eyKVPerM / eMagKVPerM : 1;
  const isolineTangentY = eMagKVPerM > 1e-6 ? exKVPerM / eMagKVPerM : 0;
  const eDotTangent = exKVPerM * isolineTangentX + eyKVPerM * isolineTangentY;

  const uTestMj = p.supTestQMicroC * vTotalKV; // uC * kV = mJ
  const uPerQCheckKV = Math.abs(p.supTestQMicroC) > 1e-5 ? uTestMj / p.supTestQMicroC : vTotalKV;

  return {
    sources,
    probeX: px,
    probeY: py,
    vComponentsKV,
    vTotalKV,
    exKVPerM,
    eyKVPerM,
    eMagKVPerM,
    uTestMj,
    uPerQCheckKV,
    isolineTangentX,
    isolineTangentY,
    eDotTangent,
  };
}

// =========================================================================
// MODE 2: CONTINUOUS DISTRIBUTIONS (ALL 5 CED BOUNDARY STATEMENT CASES!)
// =========================================================================

export function evaluateContinuous92(p: Potential92Params): ContinuousIntegralState92 {
  const N = Math.round(clamp92(p.contSegmentsN, 4, 40));
  const Q = p.contQMicroC;
  const size = clamp92(p.contGeomSizeM, 0.5, 2.4);
  const dist = clamp92(p.contProbeDistM, 0.35, 3.2);
  const kMicroToKV = (K_COULOMB_92 * MICRO) / 1000;
  const elements: ContinuousElement92[] = [];

  if (p.contDist === 'ring_axis') {
    const R = size;
    const z = dist;
    const vExactKV = (kMicroToKV * Q) / Math.hypot(z, R);
    const eAlongAxisKVPerM = (kMicroToKV * Q * z) / Math.pow(z * z + R * R, 1.5);
    const dq = Q / N;
    let vRiemannKV = 0;
    for (let i = 0; i < N; i++) {
      const phi = (2 * Math.PI * (i + 0.5)) / N;
      const ex = 0;
      const ey = R * Math.cos(phi);
      const ez = R * Math.sin(phi);
      const rM = Math.hypot(z - ex, ey, ez);
      const dv = (kMicroToKV * dq) / rM;
      vRiemannKV += dv;
      elements.push({ x: ex, y: ey, z: ez, dqMicroC: dq, rM, dvKV: dv });
    }
    const percentError = Math.abs(vExactKV) > 1e-6 ? (Math.abs(vRiemannKV - vExactKV) / Math.abs(vExactKV)) * 100 : 0;
    return {
      dist: p.contDist,
      distLabel: 'Thin Charged Ring (Axis)',
      symbolicFormula: 'V(z) = kQ / √(z² + R²)',
      vExactKV,
      vRiemannKV,
      percentError,
      probePos: { x: z, y: 0, z: 0 },
      elements,
      eAlongAxisKVPerM,
      note: 'Every ring element dq sits at identical distance r = √(z² + R²) from the axis probe, so ∫dq/r = Q/√(z² + R²) exactly even for finite N.',
    };
  }

  if (p.contDist === 'arc_center') {
    const R = size;
    const thetaDeg = clamp92(p.contArcDeg, 30, 360);
    const thetaRad = (thetaDeg * Math.PI) / 180;
    const vExactKV = (kMicroToKV * Q) / R;
    // E magnitude at center along symmetry bisector = (2 k Q / (R^2 theta)) sin(theta/2)
    const eMag =
      thetaRad > 1e-3 ? ((2 * kMicroToKV * Q) / (R * R * thetaRad)) * Math.sin(thetaRad / 2) : (kMicroToKV * Q) / (R * R);
    const dq = Q / N;
    let vRiemannKV = 0;
    for (let i = 0; i < N; i++) {
      const phi = -thetaRad / 2 + ((i + 0.5) * thetaRad) / N;
      const ex = R * Math.cos(phi);
      const ey = R * Math.sin(phi);
      const rM = Math.hypot(ex, ey);
      const dv = (kMicroToKV * dq) / rM;
      vRiemannKV += dv;
      elements.push({ x: ex, y: ey, z: 0, dqMicroC: dq, rM, dvKV: dv });
    }
    const percentError = Math.abs(vExactKV) > 1e-6 ? (Math.abs(vRiemannKV - vExactKV) / Math.abs(vExactKV)) * 100 : 0;
    return {
      dist: p.contDist,
      distLabel: `Charged Arc (${thetaDeg.toFixed(0)}° at Center)`,
      symbolicFormula: 'V(0) = kQ / R',
      vExactKV,
      vRiemannKV,
      percentError,
      probePos: { x: 0, y: 0, z: 0 },
      elements,
      eAlongAxisKVPerM: -eMag,
      note: `Because electric potential is a scalar, V(0) = kQ/R depends only on total Q and radius R—never on arc angle θ (${thetaDeg.toFixed(0)}°)!`,
    };
  }

  if (p.contDist === 'rod_bisector') {
    const L = size * 1.4;
    const y = dist;
    const halfL = L / 2;
    const hyp = Math.hypot(y, halfL);
    const vExactKV = ((kMicroToKV * Q) / L) * Math.log((hyp + halfL) / (hyp - halfL));
    const eAlongAxisKVPerM = (kMicroToKV * Q) / (y * hyp);
    const dq = Q / N;
    let vRiemannKV = 0;
    for (let i = 0; i < N; i++) {
      const ex = -halfL + ((i + 0.5) * L) / N;
      const rM = Math.hypot(ex, y);
      const dv = (kMicroToKV * dq) / rM;
      vRiemannKV += dv;
      elements.push({ x: ex, y: 0, z: 0, dqMicroC: dq, rM, dvKV: dv });
    }
    const percentError = Math.abs(vExactKV) > 1e-6 ? (Math.abs(vRiemannKV - vExactKV) / Math.abs(vExactKV)) * 100 : 0;
    return {
      dist: p.contDist,
      distLabel: 'Finite Rod (Perpendicular Bisector)',
      symbolicFormula: 'V(y) = (kQ/L) ln[(√(y²+(L/2)²) + L/2) / (√(y²+(L/2)²) − L/2)]',
      vExactKV,
      vRiemannKV,
      percentError,
      probePos: { x: 0, y, z: 0 },
      elements,
      eAlongAxisKVPerM,
      note: `Increasing N (${N} segments) drives the midpoint Riemann sum closer to the exact hyperbolic-logarithm integral (${percentError.toFixed(2)}% error).`,
    };
  }

  if (p.contDist === 'rod_collinear') {
    const L = size * 1.3;
    const d = Math.max(0.35, dist);
    const vExactKV = ((kMicroToKV * Q) / L) * Math.log((d + L) / d);
    const eAlongAxisKVPerM = (kMicroToKV * Q) / (d * (d + L));
    const dq = Q / N;
    let vRiemannKV = 0;
    for (let i = 0; i < N; i++) {
      // Rod extends from x = -L to x = 0; probe sits at x = +d
      const ex = -L + ((i + 0.5) * L) / N;
      const rM = d - ex;
      const dv = (kMicroToKV * dq) / rM;
      vRiemannKV += dv;
      elements.push({ x: ex, y: 0, z: 0, dqMicroC: dq, rM, dvKV: dv });
    }
    const percentError = Math.abs(vExactKV) > 1e-6 ? (Math.abs(vRiemannKV - vExactKV) / Math.abs(vExactKV)) * 100 : 0;
    return {
      dist: p.contDist,
      distLabel: 'Finite Rod (Collinear Point)',
      symbolicFormula: 'V(d) = (kQ/L) ln((d + L) / d)',
      vExactKV,
      vRiemannKV,
      percentError,
      probePos: { x: d, y: 0, z: 0 },
      elements,
      eAlongAxisKVPerM,
      note: `Near-end elements contribute much larger dq/r terms than far-end elements; as d ≫ L, ln(1 + L/d) → L/d recovering V → kQ/d.`,
    };
  }

  // infinite_line: ΔV(r) = -(λ / 2πε₀) ln(r / r₀) = -2 k λ ln(r / r₀)
  const r0 = clamp92(size, 0.5, 2.4);
  const r = clamp92(dist, 0.35, 3.2);
  const lambdaMicroCPerM = Q;
  const vExactKV = -2 * kMicroToKV * lambdaMicroCPerM * Math.log(r / r0);
  const eAlongAxisKVPerM = (2 * kMicroToKV * lambdaMicroCPerM) / r;
  // Numerical radial integral -∫_{r0}^r E(u) du with N steps
  let vRiemannKV = 0;
  const dr = (r - r0) / N;
  for (let i = 0; i < N; i++) {
    const uMid = r0 + (i + 0.5) * dr;
    const eMid = (2 * kMicroToKV * lambdaMicroCPerM) / Math.max(0.05, uMid);
    vRiemannKV += -eMid * dr;
  }
  // Visual elements along the vertical wire for 3D rendering
  const visCount = Math.min(24, Math.max(10, N));
  for (let i = 0; i < visCount; i++) {
    const ez = -2.0 + (4.0 * (i + 0.5)) / visCount;
    const rM = Math.hypot(r, ez);
    elements.push({ x: 0, y: ez, z: 0, dqMicroC: lambdaMicroCPerM * (4.0 / visCount), rM, dvKV: 0 });
  }
  const percentError = Math.abs(vExactKV) > 1e-6 ? (Math.abs(vRiemannKV - vExactKV) / Math.abs(vExactKV)) * 100 : 0;
  return {
    dist: p.contDist,
    distLabel: 'Infinite Line / Cylinder (Ref r₀)',
    symbolicFormula: 'ΔV = V(r) − V(r₀) = −(λ / 2πε₀) ln(r / r₀)',
    vExactKV,
    vRiemannKV,
    percentError,
    probePos: { x: r, y: 0, z: 0 },
    elements,
    eAlongAxisKVPerM,
    note: `Because an infinite line diverges at ∞, potential is referenced to r₀ = ${r0.toFixed(2)} m via ΔV = −∫ E·dr = −(λ/2πε₀) ln(r/r₀).`,
  };
}

// =========================================================================
// MODE 3: GRADIENT E_x = -dV/dx & BATTERY UNIFORM FIELD (9.2.A.4, 9.2.B.1)
// =========================================================================

export function evaluateGradientPotentialAt(
  profile: GradientProfile92,
  vPeakKV: number,
  spanM: number,
  x: number,
): { vKV: number; dVdXKVPerM: number } {
  const half = Math.max(0.5, spanM * 0.5);
  if (profile === 'battery_plates') {
    // Left plate (-half) at +VPeak, Right plate (+half) at 0 V
    const frac = (x + half) / (2 * half);
    const vKV = vPeakKV * (1 - frac);
    const dVdXKVPerM = -vPeakKV / (2 * half);
    return { vKV, dVdXKVPerM };
  }
  if (profile === 'gaussian_hill') {
    const sigma = spanM * 0.24;
    const s2 = sigma * sigma;
    const gauss = Math.exp(-(x * x) / (2 * s2));
    const vKV = vPeakKV * gauss;
    const dVdXKVPerM = vPeakKV * gauss * (-x / s2);
    return { vKV, dVdXKVPerM };
  }
  // dipole_wave: V(x) = -VPeak * (x / (0.36*span)) * exp(-x^2 / (2*(0.28*span)^2)) * e^0.5
  const sigma = spanM * 0.28;
  const s2 = sigma * sigma;
  const norm = Math.sqrt(Math.E) / sigma; // ensures peak = +-VPeak at x = +-sigma
  const gauss = Math.exp(-(x * x) / (2 * s2));
  const vKV = -vPeakKV * norm * x * gauss;
  const dVdXKVPerM = -vPeakKV * norm * gauss * (1 - (x * x) / s2);
  return { vKV, dVdXKVPerM };
}

export function evaluateGradient92(p: Potential92Params): GradientState92 {
  const span = clamp92(p.gradSpanM, 1.6, 4.4);
  const half = span * 0.5;
  const x = clamp92(p.gradProbeXM, -half * 0.92, half * 0.92);
  const { vKV, dVdXKVPerM } = evaluateGradientPotentialAt(p.gradProfile, p.gradVPeakKV, span, x);
  const exKVPerM = -dVdXKVPerM;
  const fxMN = p.gradTestQMicroC * exKVPerM;
  const uTestMj = p.gradTestQMicroC * vKV;
  const vLeftKV = evaluateGradientPotentialAt(p.gradProfile, p.gradVPeakKV, span, -half).vKV;
  const vRightKV = evaluateGradientPotentialAt(p.gradProfile, p.gradVPeakKV, span, half).vKV;

  // Compute x locations of evenly spaced equipotential curtains (by scanning fine samples)
  const isolineXs: number[] = [];
  if (p.gradProfile === 'battery_plates') {
    for (let i = 1; i <= 5; i++) {
      isolineXs.push(-half + (span * i) / 6);
    }
  } else {
    const levels = p.gradProfile === 'gaussian_hill'
      ? [0.2, 0.4, 0.6, 0.8].map(f => f * p.gradVPeakKV)
      : [-0.7, -0.35, 0, 0.35, 0.7].map(f => f * p.gradVPeakKV);
    const steps = 120;
    for (const lvl of levels) {
      let prevX = -half;
      let prevV = evaluateGradientPotentialAt(p.gradProfile, p.gradVPeakKV, span, prevX).vKV - lvl;
      for (let i = 1; i <= steps; i++) {
        const curX = -half + (span * i) / steps;
        const curV = evaluateGradientPotentialAt(p.gradProfile, p.gradVPeakKV, span, curX).vKV - lvl;
        if (prevV === 0 || (prevV < 0 && curV >= 0) || (prevV > 0 && curV <= 0)) {
          const t = Math.abs(curV - prevV) > 1e-9 ? -prevV / (curV - prevV) : 0.5;
          isolineXs.push(prevX + t * (curX - prevX));
        }
        prevX = curX;
        prevV = curV;
      }
    }
  }

  return {
    profile: p.gradProfile,
    probeXM: x,
    halfSpanM: half,
    vAtProbeKV: vKV,
    dVdXKVPerM,
    exKVPerM,
    fxMN,
    uTestMj,
    vLeftKV,
    vRightKV,
    deltaVPlatesKV: vLeftKV - vRightKV,
    isolineXs,
  };
}

// =========================================================================
// MODE 4: LINE INTEGRAL ΔV = -∫ E·dr & PATH INDEPENDENCE (9.2.A.3, 9.2.B.2)
// =========================================================================

function evalPathFieldAt(
  p: Potential92Params,
  x: number,
  y: number,
): { vKV: number; exKVPerM: number; eyKVPerM: number } {
  if (p.pathFieldKind === 'uniform_battery') {
    // Plates at x = -1.6 m (+V_batt) and x = +1.6 m (0 V), uniform E_x = +V_batt / 3.2
    const d = 3.2;
    const ex = p.pathBatteryKV / d;
    const vKV = p.pathBatteryKV * (1 - (x + 1.6) / d);
    return { vKV, exKVPerM: ex, eyKVPerM: 0 };
  }
  // Radial point charge at (-1.85, 0)
  const sx = -1.85;
  const sy = 0;
  const dx = x - sx;
  const dy = y - sy;
  const r = Math.max(0.35, Math.hypot(dx, dy));
  const kMicroToKV = (K_COULOMB_92 * MICRO) / 1000;
  const vKV = (kMicroToKV * p.pathSourceQMicroC) / r;
  const ex = (kMicroToKV * p.pathSourceQMicroC * dx) / (r * r * r);
  const ey = (kMicroToKV * p.pathSourceQMicroC * dy) / (r * r * r);
  return { vKV, exKVPerM: ex, eyKVPerM: ey };
}

function samplePathCoord(
  shape: PathShape92,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  s: number,
): { x: number; y: number } {
  const u = clamp92(s, 0, 1);
  if (shape === 'direct') {
    return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u };
  }
  if (shape === 'step_iso') {
    // Leg 1 (0..0.48): vertical along equipotential x = ax from ay -> by
    // Leg 2 (0.48..1): horizontal parallel to E from (ax, by) -> (bx, by)
    if (u <= 0.48) {
      const f = u / 0.48;
      return { x: ax, y: ay + (by - ay) * f };
    }
    const f = (u - 0.48) / 0.52;
    return { x: ax + (bx - ax) * f, y: by };
  }
  // curved_detour: smooth high-amplitude detour arc
  const xLin = ax + (bx - ax) * u;
  const yLin = ay + (by - ay) * u;
  const bulgeY = Math.sin(Math.PI * u) * 0.85;
  const bulgeX = Math.sin(2 * Math.PI * u) * 0.35;
  return { x: xLin + bulgeX, y: yLin + bulgeY };
}

function integratePathDeltaV(
  p: Potential92Params,
  shape: PathShape92,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  steps = 80,
): { totalDeltaV: number; totalLen: number; samples: PathSample92[] } {
  const samples: PathSample92[] = [];
  let cumDeltaV = 0;
  let totalLen = 0;
  let prev = samplePathCoord(shape, ax, ay, bx, by, 0);
  const f0 = evalPathFieldAt(p, prev.x, prev.y);
  samples.push({
    s: 0,
    x: prev.x,
    y: prev.y,
    vKV: f0.vKV,
    exKVPerM: f0.exKVPerM,
    eyKVPerM: f0.eyKVPerM,
    cumDeltaVKV: 0,
  });

  for (let i = 1; i <= steps; i++) {
    const s = i / steps;
    const cur = samplePathCoord(shape, ax, ay, bx, by, s);
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const midX = (cur.x + prev.x) * 0.5;
    const midY = (cur.y + prev.y) * 0.5;
    const fMid = evalPathFieldAt(p, midX, midY);
    cumDeltaV += -(fMid.exKVPerM * dx + fMid.eyKVPerM * dy);
    totalLen += Math.hypot(dx, dy);
    const fCur = evalPathFieldAt(p, cur.x, cur.y);
    samples.push({
      s,
      x: cur.x,
      y: cur.y,
      vKV: fCur.vKV,
      exKVPerM: fCur.exKVPerM,
      eyKVPerM: fCur.eyKVPerM,
      cumDeltaVKV: cumDeltaV,
    });
    prev = cur;
  }
  return { totalDeltaV: cumDeltaV, totalLen, samples };
}

export function evaluateLineIntegral92(p: Potential92Params): LineIntegralState92 {
  const ax = -1.05;
  const ay = -0.65;
  const bx = 1.05;
  const by = 0.65;

  const fA = evalPathFieldAt(p, ax, ay);
  const fB = evalPathFieldAt(p, bx, by);
  const deltaVExactKV = fB.vKV - fA.vKV;

  const direct = integratePathDeltaV(p, 'direct', ax, ay, bx, by, 80);
  const stepIso = integratePathDeltaV(p, 'step_iso', ax, ay, bx, by, 80);
  const detour = integratePathDeltaV(p, 'curved_detour', ax, ay, bx, by, 80);

  const active =
    p.pathShape === 'direct' ? direct : p.pathShape === 'step_iso' ? stepIso : detour;

  const prog = clamp92(p.pathProgress, 0, 1);
  const idx = Math.min(active.samples.length - 1, Math.round(prog * (active.samples.length - 1)));
  const curSample = active.samples[idx];
  const prevIdx = Math.max(0, idx - 1);
  const nextIdx = Math.min(active.samples.length - 1, idx + 1);
  const txRaw = active.samples[nextIdx].x - active.samples[prevIdx].x;
  const tyRaw = active.samples[nextIdx].y - active.samples[prevIdx].y;
  const tLen = Math.hypot(txRaw, tyRaw) || 1;
  const tx = txRaw / tLen;
  const ty = tyRaw / tLen;
  const eDotT = curSample.exKVPerM * tx + curSample.eyKVPerM * ty;

  return {
    fieldKind: p.pathFieldKind,
    pathShape: p.pathShape,
    pointA: { x: ax, y: ay, vKV: fA.vKV },
    pointB: { x: bx, y: by, vKV: fB.vKV },
    currentPos: { x: curSample.x, y: curSample.y, vKV: curSample.vKV },
    currentE: { ex: curSample.exKVPerM, ey: curSample.eyKVPerM },
    currentTangent: { tx, ty },
    eDotT,
    deltaVExactKV,
    deltaVDirectKV: direct.totalDeltaV,
    deltaVStepKV: stepIso.totalDeltaV,
    deltaVDetourKV: detour.totalDeltaV,
    cumDeltaVCurrentKV: curSample.cumDeltaVKV,
    deltaUCurrentMj: p.pathTestQMicroC * curSample.cumDeltaVKV,
    deltaUFullMj: p.pathTestQMicroC * deltaVExactKV,
    pathLengthM: active.totalLen,
    samples: active.samples,
  };
}

export function evaluatePotential92(p: Potential92Params): Potential92Evaluation {
  const superposition = evaluateSuperposition92(p);
  const continuous = evaluateContinuous92(p);
  const gradient = evaluateGradient92(p);
  const pathIntegral = evaluateLineIntegral92(p);

  let headlineInsight = '';
  if (p.mode === 'scalar_superposition') {
    const s = superposition;
    headlineInsight = `EK 9.2.A.2 & 9.2.B.3: Scalar sum V = ${s.vTotalKV >= 0 ? '+' : ''}${s.vTotalKV.toFixed(1)} kV (U_E = q₀V = ${s.uTestMj >= 0 ? '+' : ''}${s.uTestMj.toFixed(1)} mJ); E = ${s.eMagKVPerM.toFixed(1)} kV/m points perpendicular to the isoline toward lower V.`;
  } else if (p.mode === 'continuous_integral') {
    const c = continuous;
    headlineInsight = `EK 9.2.A.2 (${c.distLabel}): Exact V = ${c.vExactKV >= 0 ? '+' : ''}${c.vExactKV.toFixed(2)} kV vs. ${p.contSegmentsN}-segment Riemann sum ${c.vRiemannKV >= 0 ? '+' : ''}${c.vRiemannKV.toFixed(2)} kV (${c.percentError.toFixed(2)}% err).`;
  } else if (p.mode === 'gradient_e_from_v') {
    const g = gradient;
    headlineInsight = `EK 9.2.B.1: Slope dV/dx = ${g.dVdXKVPerM >= 0 ? '+' : ''}${g.dVdXKVPerM.toFixed(2)} kV/m gives E_x = −dV/dx = ${g.exKVPerM >= 0 ? '+' : ''}${g.exKVPerM.toFixed(2)} kV/m (points downhill toward decreasing V).`;
  } else {
    const l = pathIntegral;
    headlineInsight = `EK 9.2.A.3 & 9.2.B.2: Path integral −∫E·dr = ${l.deltaVExactKV >= 0 ? '+' : ''}${l.deltaVExactKV.toFixed(2)} kV is identical for Direct, Step, and Detour paths (ΔU_E = q₀ΔV = ${l.deltaUFullMj >= 0 ? '+' : ''}${l.deltaUFullMj.toFixed(1)} mJ).`;
  }

  return {
    mode: p.mode,
    superposition,
    continuous,
    gradient,
    pathIntegral,
    headlineInsight,
  };
}

// =========================================================================
// SKILL 1.B: QUANTITATIVE GRAPH BUILDER WITH SCALES, UNITS & PLOTTED POINTS
// =========================================================================

export function buildChartSeries92(
  p: Potential92Params,
  ev: Potential92Evaluation,
  metric: ChartMetric92,
  plottedPoints: PlottedPoint92[],
): ChartSeries92 {
  const pts: ChartPoint92[] = [];
  const matchingDots = plottedPoints
    .filter(pt => pt.mode === p.mode)
    .map(pt => ({ x: pt.xVal, y: pt.yVal, id: pt.id }));

  if (p.mode === 'scalar_superposition') {
    const sources = ev.superposition.sources;
    const ySlice = p.supProbeYM;
    for (let i = 0; i <= 52; i++) {
      const x = -2.5 + (5.0 * i) / 52;
      const f = evaluateSuperpositionFieldAt(sources, x, ySlice, 0.34);
      if (metric === 'primary') {
        pts.push({ x, y1: clamp92(f.vKV, -120, 120) });
      } else if (metric === 'secondary') {
        pts.push({ x, y1: clamp92(f.exKVPerM, -120, 120), y2: clamp92(f.eyKVPerM, -120, 120) });
      } else {
        pts.push({ x, y1: clamp92(p.supTestQMicroC * f.vKV, -240, 240) });
      }
    }
    const vals = pts.flatMap(pt => (pt.y2 !== undefined ? [pt.y1, pt.y2] : [pt.y1]));
    const maxAbs = Math.max(15, ...vals.map(v => Math.abs(v)));
    return {
      title:
        metric === 'primary'
          ? `Electric Potential V(x) at y = ${ySlice.toFixed(2)} m`
          : metric === 'secondary'
          ? `Field Components E_x, E_y at y = ${ySlice.toFixed(2)} m`
          : `Test Charge Energy U_E(x) = q₀V(x)`,
      xLabel: 'Position x (m)',
      yLabel: metric === 'primary' ? 'V (kV)' : metric === 'secondary' ? 'E (kV/m)' : 'U_E (mJ)',
      series1Label: metric === 'primary' ? 'V(x)' : metric === 'secondary' ? 'E_x(x)' : 'U_E(x)',
      series2Label: metric === 'secondary' ? 'E_y(x)' : undefined,
      points: pts,
      cursorX: ev.superposition.probeX,
      cursorY1:
        metric === 'primary'
          ? clamp92(ev.superposition.vTotalKV, -maxAbs, maxAbs)
          : metric === 'secondary'
          ? clamp92(ev.superposition.exKVPerM, -maxAbs, maxAbs)
          : clamp92(ev.superposition.uTestMj, -maxAbs, maxAbs),
      yMin: -maxAbs,
      yMax: maxAbs,
      plottedDots: metric === 'primary' ? matchingDots : [],
    };
  }

  if (p.mode === 'continuous_integral') {
    for (let i = 0; i <= 48; i++) {
      const dist = 0.35 + (2.85 * i) / 48;
      const sampleEval = evaluateContinuous92({ ...p, contProbeDistM: dist });
      if (metric === 'primary') {
        pts.push({ x: dist, y1: sampleEval.vExactKV, y2: sampleEval.vRiemannKV });
      } else if (metric === 'secondary') {
        pts.push({ x: dist, y1: sampleEval.eAlongAxisKVPerM });
      } else {
        // Point-charge comparison kQ/r vs actual continuous V(r)
        const vPoint = pointPotentialKV(p.contQMicroC, dist);
        pts.push({ x: dist, y1: sampleEval.vExactKV, y2: vPoint });
      }
    }
    const vals = pts.flatMap(pt => (pt.y2 !== undefined ? [pt.y1, pt.y2] : [pt.y1]));
    const minV = Math.min(0, ...vals);
    const maxV = Math.max(10, ...vals);
    const pad = Math.max(5, (maxV - minV) * 0.12);
    return {
      title:
        metric === 'primary'
          ? `${ev.continuous.distLabel}: Exact vs Riemann V`
          : metric === 'secondary'
          ? `Electric Field E = −dV/dr Along Probe Axis`
          : `Continuous Distribution V vs Point Charge kQ/r`,
      xLabel: p.contDist === 'ring_axis' ? 'Axis Distance z (m)' : 'Probe Distance r (m)',
      yLabel: metric === 'secondary' ? 'E (kV/m)' : 'V (kV)',
      series1Label: metric === 'secondary' ? 'E(r)' : 'Exact Integral V',
      series2Label: metric === 'primary' ? `Riemann (N=${p.contSegmentsN})` : metric === 'derivative' ? 'Point kQ/r' : undefined,
      points: pts,
      cursorX: p.contProbeDistM,
      cursorY1: metric === 'secondary' ? ev.continuous.eAlongAxisKVPerM : ev.continuous.vExactKV,
      yMin: minV - pad,
      yMax: maxV + pad,
      plottedDots: metric === 'primary' ? matchingDots : [],
    };
  }

  if (p.mode === 'gradient_e_from_v') {
    const half = ev.gradient.halfSpanM;
    for (let i = 0; i <= 56; i++) {
      const x = -half + (2 * half * i) / 56;
      const g = evaluateGradientPotentialAt(p.gradProfile, p.gradVPeakKV, p.gradSpanM, x);
      if (metric === 'primary') {
        pts.push({ x, y1: g.vKV });
      } else if (metric === 'secondary') {
        pts.push({ x, y1: -g.dVdXKVPerM, y2: g.dVdXKVPerM });
      } else {
        pts.push({ x, y1: p.gradTestQMicroC * -g.dVdXKVPerM });
      }
    }
    const vals = pts.flatMap(pt => (pt.y2 !== undefined ? [pt.y1, pt.y2] : [pt.y1]));
    const minV = Math.min(0, ...vals);
    const maxV = Math.max(4, ...vals);
    const pad = Math.max(1.5, (maxV - minV) * 0.14);
    return {
      title:
        metric === 'primary'
          ? `Electric Potential Profile V(x)`
          : metric === 'secondary'
          ? `Electric Field E_x = −dV/dx vs Slope dV/dx`
          : `Electrostatic Force F_x = q₀E_x on Probe`,
      xLabel: 'Position x (m)',
      yLabel: metric === 'primary' ? 'V (kV)' : metric === 'secondary' ? 'kV/m' : 'F_x (mN)',
      series1Label: metric === 'primary' ? 'V(x)' : metric === 'secondary' ? 'E_x = −dV/dx' : 'F_x(x)',
      series2Label: metric === 'secondary' ? 'Slope dV/dx' : undefined,
      points: pts,
      cursorX: ev.gradient.probeXM,
      cursorY1:
        metric === 'primary'
          ? ev.gradient.vAtProbeKV
          : metric === 'secondary'
          ? ev.gradient.exKVPerM
          : ev.gradient.fxMN,
      yMin: minV - pad,
      yMax: maxV + pad,
      plottedDots: metric === 'primary' ? matchingDots : [],
    };
  }

  // Mode 4: line_integral_path
  const samples = ev.pathIntegral.samples;
  for (const s of samples) {
    if (metric === 'primary') {
      pts.push({ x: s.s * 100, y1: s.cumDeltaVKV, y2: s.vKV - ev.pathIntegral.pointA.vKV });
    } else if (metric === 'secondary') {
      pts.push({ x: s.s * 100, y1: s.vKV });
    } else {
      pts.push({ x: s.s * 100, y1: p.pathTestQMicroC * s.cumDeltaVKV });
    }
  }
  const vals = pts.flatMap(pt => (pt.y2 !== undefined ? [pt.y1, pt.y2] : [pt.y1]));
  const minV = Math.min(0, ...vals);
  const maxV = Math.max(2, ...vals);
  const pad = Math.max(1.2, (maxV - minV) * 0.14);
  return {
    title:
      metric === 'primary'
        ? `Cumulative Line Integral −∫ E·dr Along Path`
        : metric === 'secondary'
        ? `Local Potential V(s) Along Path A → B`
        : `Potential Energy Change ΔU_E = q₀ΔV Along Path`,
    xLabel: 'Path Progress s (%)',
    yLabel: metric === 'derivative' ? 'ΔU_E (mJ)' : 'V / ΔV (kV)',
    series1Label: metric === 'primary' ? '−∫ E·dr' : metric === 'secondary' ? 'V(s)' : 'ΔU_E(s)',
    series2Label: metric === 'primary' ? 'Exact V(s)−V_A' : undefined,
    points: pts,
    cursorX: p.pathProgress * 100,
    cursorY1:
      metric === 'primary'
        ? ev.pathIntegral.cumDeltaVCurrentKV
        : metric === 'secondary'
        ? ev.pathIntegral.currentPos.vKV
        : ev.pathIntegral.deltaUCurrentMj,
    yMin: minV - pad,
    yMax: maxV + pad,
    plottedDots: metric === 'primary' ? matchingDots : [],
  };
}

// =========================================================================
// SKILL 2.A: SYMBOLIC DERIVATION PATHWAYS (ALL MODES & BOUNDARY CASES)
// =========================================================================

export function buildDerivationSteps92(
  p: Potential92Params,
  ev: Potential92Evaluation,
): { title: string; ekCode: string; steps: DerivationStep92[] } {
  if (p.mode === 'scalar_superposition') {
    return {
      title: 'Scalar Superposition of Point Charges',
      ekCode: 'EK 9.2.A.1 & 9.2.A.2.i–ii',
      steps: [
        {
          step: 1,
          title: 'Define Electric Potential from Energy',
          expression: 'V(P) = U_E / q₀ = W_ext(∞ → P) / q₀',
          explanation: 'Dividing two-charge potential energy U_E = k q q₀ / r by test charge q₀ removes q₀ and leaves a scalar property of space.',
        },
        {
          step: 2,
          title: 'Single Point Charge Potential',
          expression: 'V_i = (1 / 4πε₀) · (q_i / r_i)',
          explanation: 'Each source charge q_i at distance r_i = √((x − x_i)² + (y − y_i)²) contributes a signed scalar potential.',
        },
        {
          step: 3,
          title: 'Sum Algebraically (No Vector Components!)',
          expression: `V_net = Σ k q_i / r_i = ${ev.superposition.vTotalKV >= 0 ? '+' : ''}${ev.superposition.vTotalKV.toFixed(2)} kV`,
          explanation: 'Unlike electric field vectors, potentials add directly as signed numbers—opposing charges can cancel to V = 0 even where E ≠ 0.',
        },
      ],
    };
  }

  if (p.mode === 'continuous_integral') {
    if (p.contDist === 'ring_axis') {
      return {
        title: 'Thin Ring Along Central Axis',
        ekCode: 'EK 9.2.A.2 · Boundary Statement',
        steps: [
          {
            step: 1,
            title: 'Differential Element Potential',
            expression: 'dV = (1 / 4πε₀) · (dq / r)',
            explanation: 'Every small arc element dq along the ring of radius R lies at distance r = √(z² + R²) from the axial point P.',
          },
          {
            step: 2,
            title: 'Factor Out Constant Distance r',
            expression: 'V(z) = (1 / 4πε₀ √(z² + R²)) ∫ dq',
            explanation: 'Because r does not vary around the ring, 1/√(z² + R²) pulls cleanly outside the integral.',
          },
          {
            step: 3,
            title: 'Integrate Over Total Charge Q',
            expression: `V(z) = kQ / √(z² + R²) = ${ev.continuous.vExactKV.toFixed(2)} kV`,
            explanation: 'At z = 0, V = kQ/R (nonzero even though E_z = 0!); for z ≫ R, V → kQ/z.',
          },
        ],
      };
    }
    if (p.contDist === 'arc_center') {
      return {
        title: 'Circular Arc at Center of Curvature',
        ekCode: 'EK 9.2.A.2 · Boundary Statement',
        steps: [
          {
            step: 1,
            title: 'Express Charge Element dq',
            expression: 'dq = λ R dθ,  where λ = Q / (R θ_tot)',
            explanation: 'Every segment along the arc lies at the exact same radius r = R from the center.',
          },
          {
            step: 2,
            title: 'Integrate Scalar dV = k dq / R',
            expression: 'V(0) = (k / R) ∫₀^{θ_tot} λ R dθ = k λ θ_tot',
            explanation: 'Unlike electric field E (which loses components to cancellation), scalar dV has no cosθ factor.',
          },
          {
            step: 3,
            title: 'Substitute λ θ_tot = Q / R',
            expression: `V(0) = kQ / R = ${ev.continuous.vExactKV.toFixed(2)} kV`,
            explanation: 'For fixed total charge Q and radius R, the center potential is completely independent of the subtended angle!',
          },
        ],
      };
    }
    if (p.contDist === 'rod_bisector') {
      return {
        title: 'Finite Rod on Perpendicular Bisector',
        ekCode: 'EK 9.2.A.2 · Boundary Statement',
        steps: [
          {
            step: 1,
            title: 'Set Linear Density & Element Distance',
            expression: 'dq = (Q / L) dx,   r = √(x² + y²)',
            explanation: 'Place the rod along x ∈ [−L/2, +L/2] and the probe at (0, y).',
          },
          {
            step: 2,
            title: 'Integrate Symmetrically Over x',
            expression: 'V(y) = (kQ / L) ∫_{-L/2}^{+L/2} dx / √(x² + y²)',
            explanation: 'Using the standard antiderivative ln(x + √(x² + y²)) evaluated from −L/2 to +L/2.',
          },
          {
            step: 3,
            title: 'Closed-Form Potential',
            expression: `V(y) = (kQ/L) ln[(√(y²+(L/2)²)+L/2)/(√(y²+(L/2)²)−L/2)] = ${ev.continuous.vExactKV.toFixed(2)} kV`,
            explanation: 'Logarithmic scaling smoothly transitions to kQ/y when y ≫ L.',
          },
        ],
      };
    }
    if (p.contDist === 'rod_collinear') {
      return {
        title: 'Finite Rod at Collinear Point',
        ekCode: 'EK 9.2.A.2 · Boundary Statement',
        steps: [
          {
            step: 1,
            title: 'Set Coordinate Along the Rod',
            expression: 'dq = (Q / L) dx,   r = x ∈ [d, d + L]',
            explanation: 'Measure distance x directly from the probe point P to each charge slice along the rod.',
          },
          {
            step: 2,
            title: 'Evaluate 1/x Integral',
            expression: 'V(d) = (kQ / L) ∫_d^{d+L} (1 / x) dx',
            explanation: 'The antiderivative of 1/x is ln(x), evaluated between the near end d and far end d + L.',
          },
          {
            step: 3,
            title: 'Closed-Form Collinear Potential',
            expression: `V(d) = (kQ / L) ln((d + L) / d) = ${ev.continuous.vExactKV.toFixed(2)} kV`,
            explanation: 'Verify with E = −dV/dd = kQ / [d(d + L)], matching Topic 8.4!',
          },
        ],
      };
    }
    return {
      title: 'Infinite Uniform Wire / Cylinder',
      ekCode: 'EK 9.2.A.2 & 9.2.B.2 · Boundary Statement',
      steps: [
        {
          step: 1,
          title: 'Start from Gauss’s Law Field',
          expression: 'E(r) = λ / (2πε₀ r) r̂',
          explanation: 'Because the wire is infinite, setting V(∞) = 0 diverges; instead choose a finite reference radius r₀.',
        },
        {
          step: 2,
          title: 'Integrate ΔV = −∫ E · dr from r₀ to r',
          expression: 'V(r) − V(r₀) = −∫_{r₀}^r [λ / (2πε₀ u)] du',
          explanation: 'Evaluate the radial line integral of 1/u from r₀ to r.',
        },
        {
          step: 3,
          title: 'Logarithmic Potential Difference',
          expression: `ΔV = −(λ / 2πε₀) ln(r / r₀) = ${ev.continuous.vExactKV >= 0 ? '+' : ''}${ev.continuous.vExactKV.toFixed(2)} kV`,
          explanation: 'For λ > 0, moving outward (r > r₀) lowers potential (ΔV < 0) because E points outward.',
        },
      ],
    };
  }

  if (p.mode === 'gradient_e_from_v') {
    return {
      title: 'Deriving Electric Field from Potential Gradient',
      ekCode: 'EK 9.2.B.1 & 9.2.A.4',
      steps: [
        {
          step: 1,
          title: 'Work-Energy Relation for Infinitesimal Shift dx',
          expression: 'dU_E = −F_x dx = −q₀ E_x dx',
          explanation: 'Conservative electrostatic work dW_E = F_x dx lowers potential energy by dU_E = −dW_E.',
        },
        {
          step: 2,
          title: 'Divide Both Sides by Test Charge q₀',
          expression: 'dV = dU_E / q₀ = −E_x dx  ⇒  E_x = −dV / dx',
          explanation: 'The electric field component is the negative slope of V(x)—pointing strictly downhill toward lower V.',
        },
        {
          step: 3,
          title: 'Evaluate at Live Probe Position',
          expression: `E_x = −(${ev.gradient.dVdXKVPerM >= 0 ? '+' : ''}${ev.gradient.dVdXKVPerM.toFixed(2)}) = ${ev.gradient.exKVPerM >= 0 ? '+' : ''}${ev.gradient.exKVPerM.toFixed(2)} kV/m`,
          explanation: 'Tighter equipotential spacing means a steeper |dV/dx| and a stronger electric field magnitude.',
        },
      ],
    };
  }

  return {
    title: 'Path Integral & Path Independence of ΔV',
    ekCode: 'EK 9.2.A.3 & 9.2.B.2',
    steps: [
      {
        step: 1,
        title: 'Integrate −E · dr Along Any Path A → B',
        expression: 'ΔV = V_B − V_A = −∫_A^B E · dr',
        explanation: 'Only the displacement component parallel to E changes potential; motion along an isoline has E · dr = 0.',
      },
      {
        step: 2,
        title: 'Conservative Field Path Independence',
        expression: `Direct (${ev.pathIntegral.deltaVDirectKV.toFixed(2)}) = Step (${ev.pathIntegral.deltaVStepKV.toFixed(2)}) = Detour (${ev.pathIntegral.deltaVDetourKV.toFixed(2)} kV)`,
        explanation: 'All three paths between A and B yield the exact same ΔV = V_B − V_A regardless of path length.',
      },
      {
        step: 3,
        title: 'Potential Energy Change for Test Charge q₀',
        expression: `ΔU_E = q₀ ΔV = (${p.pathTestQMicroC.toFixed(1)} μC)(${ev.pathIntegral.deltaVExactKV.toFixed(2)} kV) = ${ev.pathIntegral.deltaUFullMj.toFixed(1)} mJ`,
        explanation: 'Moving +q₀ toward lower potential decreases U_E (field does positive work); moving −q₀ toward lower V increases U_E.',
      },
    ],
  };
}

// =========================================================================
// SKILL 2.B: QUANTITATIVE CALCULATION DRILLS
// =========================================================================

export const SKILL_2B_DRILLS_92: CalcDrill92[] = [
  {
    id: '2b-sup',
    mode: 'scalar_superposition',
    prompt:
      'Two point charges +4.0 μC and −2.0 μC sit 2.0 m apart. What is the electric potential V at the exact midpoint (1.0 m from each)?',
    options: [
      '+18.0 kV (k(+4.0 − 2.0) μC / 1.0 m)',
      '+54.0 kV (magnitudes add regardless of sign)',
      '0.0 kV (potentials always cancel between opposite signs)',
    ],
    correctIndex: 0,
    solution:
      'By EK 9.2.A.2.ii, V = k(q₁/r₁ + q₂/r₂) = (8.99×10⁹)(+4.0 − 2.0)×10⁻⁶ / 1.0 = +18.0 kV.',
  },
  {
    id: '2b-cont',
    mode: 'continuous_integral',
    prompt:
      'A thin semicircular arc of radius R = 0.50 m carries total charge Q = +3.0 μC. What is the electric potential at its center of curvature?',
    options: [
      '+53.9 kV (V = kQ / R = 8.99×10⁹ · 3.0×10⁻⁶ / 0.50)',
      '+34.3 kV (reduced by a 2/π factor like electric field)',
      '0.0 kV (left and right halves cancel out)',
    ],
    correctIndex: 0,
    solution:
      'Every element dq is at distance r = R, so scalar integration gives V = ∫ k dq / R = kQ/R = +53.9 kV (no sinθ/cosθ reduction!).',
  },
  {
    id: '2b-grad',
    mode: 'gradient_e_from_v',
    prompt:
      'A 12 V battery maintains uniform potential drop across parallel plates separated by d = 0.04 m. What is the electric field magnitude between the plates?',
    options: [
      '300 V/m pointing from the +12 V plate to the 0 V plate',
      '0.48 V/m pointing from the 0 V plate to the +12 V plate',
      '300 V/m pointing parallel to the equipotential plates',
    ],
    correctIndex: 0,
    solution:
      'By EK 9.2.B.1, |E| = |−dV/dx| = ΔV / d = 12 V / 0.04 m = 300 V/m directed toward decreasing potential.',
  },
  {
    id: '2b-path',
    mode: 'line_integral_path',
    prompt:
      'A test charge q₀ = −2.0 μC moves from point A (V_A = +5.0 kV) to point B (V_B = +1.0 kV) along a curved detour. What is ΔU_E?',
    options: [
      '+8.0 mJ (ΔU_E = q₀ ΔV = (−2.0 μC)(−4.0 kV) = +8.0 mJ)',
      '−8.0 mJ (moving to lower V always lowers U_E)',
      'Cannot be found without knowing the length of the curved detour',
    ],
    correctIndex: 0,
    solution:
      'By EK 9.2.A.3 & 9.2.B.2, ΔV = V_B − V_A = −4.0 kV is path-independent, so ΔU_E = q₀ΔV = (−2.0 μC)(−4.0 kV) = +8.0 mJ.',
  },
];

// =========================================================================
// SKILL 3.B: AP PHYSICS C CLAIMS & "TEST IN 3D LAB" VERIFICATION CARDS
// =========================================================================

export const SKILL_3B_CLAIMS_92: ClaimCard92[] = [
  {
    id: 'claim-92-1',
    ekCode: 'EK 9.2.A.2.ii & 9.2.B.3',
    statement:
      'At a point where V = 0 (such as the midpoint of a +Q, −Q dipole), the electric field E must also be zero.',
    verdict: 'FALSE',
    justification:
      'V = 0 is a scalar cancellation (+kQ/a − kQ/a = 0), while the slope −dV/dx is steep and nonzero! Both charges push E in the same direction toward −Q.',
    preset: {
      mode: 'scalar_superposition',
      supPreset: 'dipole',
      supQ1MicroC: 4.0,
      supQ2MicroC: -4.0,
      supProbeXM: 0.0,
      supProbeYM: 0.0,
    },
  },
  {
    id: 'claim-92-2',
    ekCode: 'EK 9.2.A.2 · Boundary Statement',
    statement:
      'Bending a uniformly charged rod of fixed charge Q and radius R from a 90° arc into a 180° semicircle changes the electric potential at its center.',
    verdict: 'FALSE',
    justification:
      'Every element dq stays at distance R from the center, so V(0) = (k/R)∫dq = kQ/R stays completely invariant while E(0) decreases.',
    preset: {
      mode: 'continuous_integral',
      contDist: 'arc_center',
      contQMicroC: 6.0,
      contGeomSizeM: 1.3,
      contArcDeg: 180,
    },
  },
  {
    id: 'claim-92-3',
    ekCode: 'EK 9.2.B.1 & 9.2.B.3.iii',
    statement:
      'At the crest of a smooth positive potential hill V(x), V is maximum while E_x = −dV/dx is zero.',
    verdict: 'TRUE',
    justification:
      'Electric field depends on the spatial derivative −dV/dx, not the value of V itself. At a smooth local extremum, dV/dx = 0 so E_x = 0.',
    preset: {
      mode: 'gradient_e_from_v',
      gradProfile: 'gaussian_hill',
      gradVPeakKV: 8.0,
      gradProbeXM: 0.0,
    },
  },
  {
    id: 'claim-92-4',
    ekCode: 'EK 9.2.B.3.ii & 9.2.B.3.iv',
    statement:
      'Moving a charge along an equipotential isoline requires zero net work against the electric field because E has no component along an isoline.',
    verdict: 'TRUE',
    justification:
      'Isolines are everywhere perpendicular to E (E · dr = 0 along an isoline), so ΔV = −∫ E·dr = 0 and ΔU_E = qΔV = 0.',
    preset: {
      mode: 'line_integral_path',
      pathFieldKind: 'uniform_battery',
      pathShape: 'step_iso',
      pathProgress: 0.45,
    },
  },
  {
    id: 'claim-92-5',
    ekCode: 'EK 9.2.A.3 & 9.2.B.2',
    statement:
      'Taking a longer curved detour between points A and B in an electrostatic field increases |ΔV| = |−∫ E·dr| compared to a straight path.',
    verdict: 'FALSE',
    justification:
      'Electrostatic fields are conservative: −∫_A^B E·dr = V_B − V_A depends solely on the endpoints A and B, never on the path shape or length.',
    preset: {
      mode: 'line_integral_path',
      pathFieldKind: 'uniform_battery',
      pathShape: 'curved_detour',
      pathProgress: 1.0,
    },
  },
];
