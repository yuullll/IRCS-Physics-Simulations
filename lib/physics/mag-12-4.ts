/**
 * AP Physics C: Electricity & Magnetism — Unit 12, Topic 12.4
 * Ampère’s Law (CED Pages 93–94)
 *
 * Pure deterministic physics engine (zero React / Three.js dependencies):
 *  - LO 12.4.A & EK 12.4.A.1: ∮ B⃗ · dℓ⃗ = μ₀ I_enc
 *  - EK 12.4.A.1.i: Long straight wire B_wire = μ₀ I / (2π r) + arbitrary loop invariance proof
 *  - Boundary #1: Cylindrical conductors with uniform J, radial J(r) = α r, & coaxial cable shielding
 *  - EK 12.4.A.1.ii–iii: Long ideal solenoid B_sol = μ₀ n I inside, B ≈ 0 outside
 *  - Boundary #1: Infinite conductive slab of thickness 2d (B = μ₀ J |y| inside, μ₀ J d outside)
 *  - EK 12.4.A.3: Principle of superposition (two/three parallel wires + wire-in-solenoid)
 *  - EK 12.4.A.4 & Boundary #2: Ampère–Maxwell law ∮ B⃗ · dℓ⃗ = μ₀ I + μ₀ ε₀ dΦ_E/dt (qualitative changing-E focus)
 *  - Suggested AP Skills: 1.A, 2.A, 2.B, 3.B
 */

export const MU_0 = 4 * Math.PI * 1e-7; // T·m/A
export const EPSILON_0 = 8.854187817e-12; // F/m

export type Mag124Mode =
  | 'wire_cylinder'
  | 'solenoid_slab'
  | 'superposition'
  | 'maxwell_addition';

export type CylinderGeometryId =
  | 'thin_wire'
  | 'solid_uniform'
  | 'solid_nonuniform'
  | 'coaxial_cable';

export type AmperianLoopShape = 'concentric' | 'shifted' | 'square' | 'outside';

export type SolenoidSlabGeometryId = 'solenoid' | 'slab';

export type SuperpositionPresetId = 'two_wires' | 'three_wires' | 'wire_solenoid';

export type MaxwellChargeState = 'charging' | 'steady' | 'discharging';
export type MaxwellSurfaceChoice = 'flat_wire' | 'bulging_gap';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Mag124Params {
  mode: Mag124Mode;
  isPlaying: boolean;

  // Mode 1: Wire & Cylindrical Conductors
  cylinderGeometry: CylinderGeometryId;
  loopShape: AmperianLoopShape;
  currentA: number; // -20 to +20 A (excluding 0 if desired, 0 supported cleanly)
  cylinderRadiusCm: number; // 2 to 10 cm (outer radius R)
  loopRadiusCm: number; // 0.6 to 16 cm (Amperian loop radius r)
  coaxReturnRatio: number; // -1.5 to +1.0 (outer return current = ratio * I)

  // Mode 2: Long Solenoid & Conductive Slab
  solenoidSlabGeometry: SolenoidSlabGeometryId;
  solenoidCurrentA: number; // -15 to +15 A
  solenoidTurnDensity: number; // turns per meter (n = N/L), 200 to 2500 m⁻¹
  solenoidRadiusCm: number; // 3 to 8 cm
  rectLoopWidthCm: number; // 4 to 14 cm (w)
  rectLoopTopCm: number; // 1.5 to 12 cm (y_top; > R_sol puts outer leg outside solenoid; for slab, half-height y_loop)
  slabCurrentDensityKA: number; // -15 to +15 kA/m² (J)
  slabHalfThicknessCm: number; // 2 to 7 cm (d)

  // Mode 3: Multi-Conductor Superposition
  superpositionPreset: SuperpositionPresetId;
  wire1CurrentA: number; // -15 to +15 A
  wire2CurrentA: number; // -15 to +15 A
  wire3CurrentA: number; // -15 to +15 A
  wireSpacingCm: number; // 3 to 9 cm (half-spacing a)
  probeXCm: number; // -12 to +12 cm
  probeYCm: number; // -10 to +10 cm
  supLoopCenterXCm: number; // -8 to +8 cm
  supLoopRadiusCm: number; // 2 to 13 cm

  // Mode 4: Ampère–Maxwell Law (Qualitative Boundary #2)
  maxwellState: MaxwellChargeState;
  maxwellSurface: MaxwellSurfaceChoice;
  maxwellRateLevel: number; // 1 to 5 (conceptual charging rate)
  maxwellLoopRadiusCm: number; // 2 to 10 cm (plate radius fixed at 6 cm)

  // Visual toggles
  showFieldVectors: boolean;
  showLoopSamples: boolean;
  showSymmetricProfile: boolean;
}

export const DEFAULT_MAG124_PARAMS: Mag124Params = {
  mode: 'wire_cylinder',
  isPlaying: true,

  cylinderGeometry: 'solid_uniform',
  loopShape: 'concentric',
  currentA: 10,
  cylinderRadiusCm: 5.0,
  loopRadiusCm: 7.5,
  coaxReturnRatio: -1.0,

  solenoidSlabGeometry: 'solenoid',
  solenoidCurrentA: 6.0,
  solenoidTurnDensity: 1000,
  solenoidRadiusCm: 4.5,
  rectLoopWidthCm: 8.0,
  rectLoopTopCm: 7.5,
  slabCurrentDensityKA: 8.0,
  slabHalfThicknessCm: 4.0,

  superpositionPreset: 'two_wires',
  wire1CurrentA: 10,
  wire2CurrentA: -10,
  wire3CurrentA: 6,
  wireSpacingCm: 5.0,
  probeXCm: 0.0,
  probeYCm: 4.0,
  supLoopCenterXCm: -5.0,
  supLoopRadiusCm: 3.8,

  maxwellState: 'charging',
  maxwellSurface: 'bulging_gap',
  maxwellRateLevel: 3,
  maxwellLoopRadiusCm: 7.5,

  showFieldVectors: true,
  showLoopSamples: true,
  showSymmetricProfile: true,
};

export interface LoopSamplePoint {
  xCm: number;
  yCm: number;
  dlHatX: number;
  dlHatY: number;
  bMicroTX: number;
  bMicroTY: number;
  bDotDlUnitMicroT: number; // B⃗ · dℓ̂ in μT
}

export interface ProfilePoint {
  coordCm: number; // r (cm) or y (cm)
  bMicroT: number; // |B| or signed B in μT
  iEncA: number;
}

export interface WireCylinderResult {
  geometry: CylinderGeometryId;
  loopShape: AmperianLoopShape;
  rMeters: number;
  rOuterMeters: number;
  coaxR1Cm: number;
  coaxR2Cm: number;
  coaxR3Cm: number;
  regionLabel: string;
  isSymmetricPath: boolean;
  iEnclosedExactA: number;
  mu0IEncMicroTm: number; // μ₀ I_enc in μT·m
  circulationNumericMicroTm: number; // ∮ B⃗ · dℓ⃗ via 360-pt quadrature in μT·m
  circulationErrorPct: number;
  bAtLoopMicroT: number; // signed azimuthal B_φ at radius r (concentric) or mean B along path
  bMinAlongLoopMicroT: number;
  bMaxAlongLoopMicroT: number;
  bSurfaceMicroT: number; // peak B at r = R
  currentDensityAtR_kAm2: number; // J(r) in kA/m²
  loopSamples: LoopSamplePoint[]; // 24 visual arrows around loop
  profileCurve: ProfilePoint[]; // 0 to 16 cm
}

export interface RectLoopSegmentBudget {
  id: number;
  label: string;
  orientation: string;
  bDotDlFormula: string;
  contributionMicroTm: number;
}

export interface SolenoidSlabResult {
  geometry: SolenoidSlabGeometryId;
  iEnclosedA: number;
  mu0IEncMicroTm: number;
  circulationTotalMicroTm: number;
  bInsideMicroT: number; // B_sol (for solenoid) or B(y_loop) (for slab)
  bOutsideMicroT: number; // 0 for ideal solenoid; μ₀ J d for slab
  bAtTopLegMicroT: number;
  enclosedTurns: number; // n * w for solenoid when top leg outside, else 0
  topLegOutside: boolean;
  segments: RectLoopSegmentBudget[];
  profileCurve: ProfilePoint[];
}

export interface SuperpositionConductor {
  id: string;
  label: string;
  xCm: number;
  yCm: number;
  currentA: number;
  isEnclosed: boolean;
  bContribMicroT: Vec3;
}

export interface SuperpositionResult {
  preset: SuperpositionPresetId;
  conductors: SuperpositionConductor[];
  probeXCm: number;
  probeYCm: number;
  bNetMicroT: Vec3;
  bNetMagMicroT: number;
  bAngleDeg: number;
  iEnclosedA: number;
  mu0IEncMicroTm: number;
  circulationNumericMicroTm: number;
  circulationErrorPct: number;
  bMinAlongLoopMicroT: number;
  bMaxAlongLoopMicroT: number;
  loopSamples: LoopSamplePoint[];
  wireSolenoidAxialMicroT: number;
  wireSolenoidAzimuthalMicroT: number;
}

export interface MaxwellAdditionResult {
  state: MaxwellChargeState;
  surface: MaxwellSurfaceChoice;
  plateRadiusCm: number;
  loopRadiusCm: number;
  isInsideGap: boolean;
  conductionCurrentA: number; // I_enc piercing chosen surface
  displacementCurrentA: number; // ε₀ dΦ_E/dt piercing chosen surface
  totalSourceCurrentA: number; // I_enc + I_disp (identical on S₁ and S₂!)
  dPhiEDtVms: number; // dΦ_E/dt in V·m/s (for conceptual indicator)
  eFieldTrend: 'increasing' | 'constant' | 'decreasing';
  bInducedQualitativeDir: 'CCW (+φ)' | 'Zero (static E⃗)' | 'CW (−φ)';
  bInducedMicroT: number;
  surfaceNarrative: string;
}

export interface Mag124State {
  mode: Mag124Mode;
  wireCylinder: WireCylinderResult;
  solenoidSlab: SolenoidSlabResult;
  superposition: SuperpositionResult;
  maxwell: MaxwellAdditionResult;
  activeEkBadge: string;
  activeInsight: string;
}

export function cleanZero(v: number): number {
  return Math.abs(v) < 1e-12 ? 0 : v;
}

/**
 * Exact enclosed current I_enc(r) for any cylindrically symmetric conductor centered at origin.
 */
export function computeCylinderEnclosedCurrent(
  geometry: CylinderGeometryId,
  rCm: number,
  Rcm: number,
  I: number,
  coaxReturnRatio: number
): {
  iEncA: number;
  regionLabel: string;
  jAtR_kAm2: number;
  coaxR1Cm: number;
  coaxR2Cm: number;
  coaxR3Cm: number;
} {
  const r = Math.max(0, rCm);
  const R = Math.max(0.5, Rcm);
  const coaxR1Cm = 0.45 * R;
  const coaxR2Cm = 0.78 * R;
  const coaxR3Cm = R;

  if (geometry === 'thin_wire') {
    return {
      iEncA: r > 0 ? I : 0,
      regionLabel: 'Outside thin straight wire (r > 0)',
      jAtR_kAm2: 0,
      coaxR1Cm,
      coaxR2Cm,
      coaxR3Cm,
    };
  }

  if (geometry === 'solid_uniform') {
    const areaM2 = Math.PI * (R * 0.01) ** 2;
    const jKAm2 = I / areaM2 / 1000;
    if (r <= R) {
      const frac = (r / R) ** 2;
      return {
        iEncA: cleanZero(I * frac),
        regionLabel: `Inside solid cylinder (r ≤ R): I_enc = I(r/R)² = ${(frac * 100).toFixed(0)}% I`,
        jAtR_kAm2: cleanZero(jKAm2),
        coaxR1Cm,
        coaxR2Cm,
        coaxR3Cm,
      };
    }
    return {
      iEncA: cleanZero(I),
      regionLabel: 'Outside solid cylinder (r > R): I_enc = I (100%)',
      jAtR_kAm2: 0,
      coaxR1Cm,
      coaxR2Cm,
      coaxR3Cm,
    };
  }

  if (geometry === 'solid_nonuniform') {
    // J(r) = α r, α = 3 I / (2π R³), so I_enc(r) = ∫_0^r α r' (2π r' dr') = I (r/R)³
    const RM = R * 0.01;
    const rM = r * 0.01;
    const alpha = (3 * I) / (2 * Math.PI * RM ** 3);
    if (r <= R) {
      const frac = (r / R) ** 3;
      return {
        iEncA: cleanZero(I * frac),
        regionLabel: `Inside nonuniform cylinder J(r)=αr (r ≤ R): I_enc = I(r/R)³ = ${(frac * 100).toFixed(0)}% I`,
        jAtR_kAm2: cleanZero((alpha * rM) / 1000),
        coaxR1Cm,
        coaxR2Cm,
        coaxR3Cm,
      };
    }
    return {
      iEncA: cleanZero(I),
      regionLabel: 'Outside nonuniform cylinder (r > R): I_enc = I (100%)',
      jAtR_kAm2: 0,
      coaxR1Cm,
      coaxR2Cm,
      coaxR3Cm,
    };
  }

  // Coaxial cable: inner core (0..R1) carries +I, outer shell (R2..R3) carries coaxReturnRatio * I
  const iOuter = coaxReturnRatio * I;
  const r1M = coaxR1Cm * 0.01;
  const r2M = coaxR2Cm * 0.01;
  const r3M = coaxR3Cm * 0.01;

  if (r <= coaxR1Cm) {
    const frac = (r / coaxR1Cm) ** 2;
    const jCore = I / (Math.PI * r1M ** 2) / 1000;
    return {
      iEncA: cleanZero(I * frac),
      regionLabel: 'Region I (Inside inner core r ≤ R₁): B ∝ r',
      jAtR_kAm2: cleanZero(jCore),
      coaxR1Cm,
      coaxR2Cm,
      coaxR3Cm,
    };
  }
  if (r <= coaxR2Cm) {
    return {
      iEncA: cleanZero(I),
      regionLabel: 'Region II (Insulating gap R₁ < r ≤ R₂): I_enc = +I, B ∝ 1/r',
      jAtR_kAm2: 0,
      coaxR1Cm,
      coaxR2Cm,
      coaxR3Cm,
    };
  }
  if (r <= coaxR3Cm) {
    const shellFrac = (r * r - coaxR2Cm * coaxR2Cm) / (coaxR3Cm * coaxR3Cm - coaxR2Cm * coaxR2Cm);
    const jShell = iOuter / (Math.PI * (r3M ** 2 - r2M ** 2)) / 1000;
    return {
      iEncA: cleanZero(I + iOuter * shellFrac),
      regionLabel: 'Region III (Inside outer return shield R₂ < r ≤ R₃): partial cancellation',
      jAtR_kAm2: cleanZero(jShell),
      coaxR1Cm,
      coaxR2Cm,
      coaxR3Cm,
    };
  }
  const netI = cleanZero(I + iOuter);
  return {
    iEncA: netI,
    regionLabel:
      Math.abs(netI) < 1e-6
        ? 'Region IV (Outside coaxial shield r > R₃): I_enc = +I − I = 0 → B = 0 (shielded!)'
        : `Region IV (Outside shield r > R₃): I_enc = ${netI.toFixed(1)} A`,
    jAtR_kAm2: 0,
    coaxR1Cm,
    coaxR2Cm,
    coaxR3Cm,
  };
}

/**
 * Exact azimuthal magnetic field vector B⃗(x, y) in Tesla produced by a z-directed
 * cylindrically symmetric current distribution centered at (0, 0).
 */
export function evaluateCylinderBFieldT(
  xCm: number,
  yCm: number,
  geometry: CylinderGeometryId,
  Rcm: number,
  I: number,
  coaxReturnRatio: number
): { bxT: number; byT: number; bPhiT: number } {
  const rCm = Math.hypot(xCm, yCm);
  if (rCm < 1e-5) return { bxT: 0, byT: 0, bPhiT: 0 };
  const { iEncA } = computeCylinderEnclosedCurrent(geometry, rCm, Rcm, I, coaxReturnRatio);
  const rM = rCm * 0.01;
  const bPhiT = (MU_0 * iEncA) / (2 * Math.PI * rM);
  // Azimuthal unit vector φ̂ = (-y/r, x/r) for +z current (CCW by RHR)
  const phiHatX = -yCm / rCm;
  const phiHatY = xCm / rCm;
  return {
    bxT: cleanZero(bPhiT * phiHatX),
    byT: cleanZero(bPhiT * phiHatY),
    bPhiT: cleanZero(bPhiT),
  };
}

/**
 * Generates closed Amperian path segments (midpoint + dℓ vector in meters) for
 * arbitrary shape / centering verification of ∮ B⃗ · dℓ⃗ = μ₀ I_enc.
 */
function generateAmperianLoopSegments(
  shape: AmperianLoopShape,
  rCm: number,
  numSegments: number
): { xCm: number; yCm: number; dlXM: number; dlYM: number }[] {
  const segs: { xCm: number; yCm: number; dlXM: number; dlYM: number }[] = [];

  if (shape === 'square') {
    // Square of half-side a = rCm centered at origin, traversed CCW
    const a = rCm;
    const perSide = Math.max(4, Math.floor(numSegments / 4));
    const dsCm = (2 * a) / perSide;
    const dsM = dsCm * 0.01;
    // Bottom edge: (-a -> +a, -a), dℓ = (+ds, 0)
    for (let i = 0; i < perSide; i++) {
      segs.push({ xCm: -a + (i + 0.5) * dsCm, yCm: -a, dlXM: dsM, dlYM: 0 });
    }
    // Right edge: (+a, -a -> +a), dℓ = (0, +ds)
    for (let i = 0; i < perSide; i++) {
      segs.push({ xCm: a, yCm: -a + (i + 0.5) * dsCm, dlXM: 0, dlYM: dsM });
    }
    // Top edge: (+a -> -a, +a), dℓ = (-ds, 0)
    for (let i = 0; i < perSide; i++) {
      segs.push({ xCm: a - (i + 0.5) * dsCm, yCm: a, dlXM: -dsM, dlYM: 0 });
    }
    // Left edge: (-a, +a -> -a), dℓ = (0, -ds)
    for (let i = 0; i < perSide; i++) {
      segs.push({ xCm: -a, yCm: a - (i + 0.5) * dsCm, dlXM: 0, dlYM: -dsM });
    }
    return segs;
  }

  let cxCm = 0;
  let radiusCm = rCm;
  if (shape === 'shifted') {
    cxCm = 0.45 * rCm;
    radiusCm = rCm;
  } else if (shape === 'outside') {
    cxCm = 1.45 * rCm;
    radiusCm = 0.55 * rCm;
  }

  const dTheta = (2 * Math.PI) / numSegments;
  const radiusM = radiusCm * 0.01;
  for (let i = 0; i < numSegments; i++) {
    const theta = (i + 0.5) * dTheta;
    const xCm = cxCm + radiusCm * Math.cos(theta);
    const yCm = radiusCm * Math.sin(theta);
    const dlXM = -radiusM * Math.sin(theta) * dTheta;
    const dlYM = radiusM * Math.cos(theta) * dTheta;
    segs.push({ xCm, yCm, dlXM, dlYM });
  }
  return segs;
}

export function computeWireCylinder(params: Mag124Params): WireCylinderResult {
  const { cylinderGeometry, currentA, cylinderRadiusCm, loopRadiusCm, coaxReturnRatio } = params;
  // Non-concentric loop shapes are demonstrated on the thin straight wire where exact enclosed current is unambiguous
  const effectiveShape: AmperianLoopShape =
    cylinderGeometry === 'thin_wire' ? params.loopShape : 'concentric';

  const encInfo = computeCylinderEnclosedCurrent(
    cylinderGeometry,
    loopRadiusCm,
    cylinderRadiusCm,
    currentA,
    coaxReturnRatio
  );

  const iEnclosedExactA =
    effectiveShape === 'outside' ? 0 : encInfo.iEncA;

  const mu0IEncMicroTm = cleanZero(MU_0 * iEnclosedExactA * 1e6);

  // High-resolution numerical line integral around chosen Amperian path
  const N = 400;
  const segs = generateAmperianLoopSegments(effectiveShape, loopRadiusCm, N);
  let circulationTm = 0;
  let bMinT = Number.POSITIVE_INFINITY;
  let bMaxT = 0;

  for (const s of segs) {
    const { bxT, byT } = evaluateCylinderBFieldT(
      s.xCm,
      s.yCm,
      cylinderGeometry,
      cylinderRadiusCm,
      currentA,
      coaxReturnRatio
    );
    circulationTm += bxT * s.dlXM + byT * s.dlYM;
    const bMag = Math.hypot(bxT, byT);
    if (bMag < bMinT) bMinT = bMag;
    if (bMag > bMaxT) bMaxT = bMag;
  }

  const circulationNumericMicroTm = cleanZero(circulationTm * 1e6);
  const denom = Math.max(Math.abs(mu0IEncMicroTm), 1e-6);
  const circulationErrorPct =
    Math.abs(mu0IEncMicroTm) < 1e-9
      ? Math.abs(circulationNumericMicroTm) < 1e-4
        ? 0
        : Math.abs(circulationNumericMicroTm)
      : (Math.abs(circulationNumericMicroTm - mu0IEncMicroTm) / denom) * 100;

  // 24 visual sample points around the Amperian loop
  const visualSegs = generateAmperianLoopSegments(effectiveShape, loopRadiusCm, 24);
  const loopSamples: LoopSamplePoint[] = visualSegs.map((s) => {
    const dlLen = Math.hypot(s.dlXM, s.dlYM) || 1;
    const dlHatX = s.dlXM / dlLen;
    const dlHatY = s.dlYM / dlLen;
    const { bxT, byT } = evaluateCylinderBFieldT(
      s.xCm,
      s.yCm,
      cylinderGeometry,
      cylinderRadiusCm,
      currentA,
      coaxReturnRatio
    );
    const bxU = cleanZero(bxT * 1e6);
    const byU = cleanZero(byT * 1e6);
    return {
      xCm: s.xCm,
      yCm: s.yCm,
      dlHatX: cleanZero(dlHatX),
      dlHatY: cleanZero(dlHatY),
      bMicroTX: bxU,
      bMicroTY: byU,
      bDotDlUnitMicroT: cleanZero(bxU * dlHatX + byU * dlHatY),
    };
  });

  const concentricB = evaluateCylinderBFieldT(
    loopRadiusCm,
    0,
    cylinderGeometry,
    cylinderRadiusCm,
    currentA,
    coaxReturnRatio
  );
  const bAtLoopMicroT = cleanZero(concentricB.bPhiT * 1e6);

  const surfaceB = evaluateCylinderBFieldT(
    cylinderGeometry === 'coaxial_cable' ? encInfo.coaxR1Cm : cylinderRadiusCm,
    0,
    cylinderGeometry,
    cylinderRadiusCm,
    currentA,
    coaxReturnRatio
  );
  const bSurfaceMicroT = cleanZero(Math.abs(surfaceB.bPhiT * 1e6));

  // Profile curve from r = 0.25 cm to 16 cm (64 points)
  const profileCurve: ProfilePoint[] = [];
  for (let i = 0; i <= 64; i++) {
    const rProbe = Math.max(0.25, (i / 64) * 16);
    const enc = computeCylinderEnclosedCurrent(
      cylinderGeometry,
      rProbe,
      cylinderRadiusCm,
      currentA,
      coaxReturnRatio
    );
    const bVal = (MU_0 * enc.iEncA) / (2 * Math.PI * (rProbe * 0.01));
    profileCurve.push({
      coordCm: Number(rProbe.toFixed(2)),
      bMicroT: cleanZero(Math.abs(bVal * 1e6)),
      iEncA: enc.iEncA,
    });
  }

  const regionLabel =
    effectiveShape === 'shifted'
      ? 'Off-center circle enclosing wire: |B⃗| varies along loop, yet ∮ B⃗·dℓ⃗ ≡ μ₀I!'
      : effectiveShape === 'square'
      ? 'Square Amperian loop enclosing wire: B⃗ not constant, yet ∮ B⃗·dℓ⃗ ≡ μ₀I!'
      : effectiveShape === 'outside'
      ? 'External loop (I_enc = 0): B⃗ ≠ 0 everywhere on path, yet ∮ B⃗·dℓ⃗ = 0!'
      : encInfo.regionLabel;

  return {
    geometry: cylinderGeometry,
    loopShape: effectiveShape,
    rMeters: loopRadiusCm * 0.01,
    rOuterMeters: cylinderRadiusCm * 0.01,
    coaxR1Cm: encInfo.coaxR1Cm,
    coaxR2Cm: encInfo.coaxR2Cm,
    coaxR3Cm: encInfo.coaxR3Cm,
    regionLabel,
    isSymmetricPath: effectiveShape === 'concentric',
    iEnclosedExactA,
    mu0IEncMicroTm,
    circulationNumericMicroTm,
    circulationErrorPct,
    bAtLoopMicroT,
    bMinAlongLoopMicroT: cleanZero((Number.isFinite(bMinT) ? bMinT : 0) * 1e6),
    bMaxAlongLoopMicroT: cleanZero(bMaxT * 1e6),
    bSurfaceMicroT,
    currentDensityAtR_kAm2: encInfo.jAtR_kAm2,
    loopSamples,
    profileCurve,
  };
}

export function computeSolenoidSlab(params: Mag124Params): SolenoidSlabResult {
  const {
    solenoidSlabGeometry,
    solenoidCurrentA,
    solenoidTurnDensity,
    solenoidRadiusCm,
    rectLoopWidthCm,
    rectLoopTopCm,
    slabCurrentDensityKA,
    slabHalfThicknessCm,
  } = params;

  const wM = rectLoopWidthCm * 0.01;

  if (solenoidSlabGeometry === 'solenoid') {
    const bSolT = MU_0 * solenoidTurnDensity * solenoidCurrentA;
    const bSolMicroT = cleanZero(bSolT * 1e6);
    const topLegOutside = rectLoopTopCm > solenoidRadiusCm;
    const enclosedTurns = topLegOutside ? solenoidTurnDensity * wM : 0;
    const iEnclosedA = cleanZero(enclosedTurns * solenoidCurrentA);
    const mu0IEncMicroTm = cleanZero(MU_0 * iEnclosedA * 1e6);

    // Rectangular loop: bottom leg at y = 0 (inside, +x), right vertical (+y), top leg at y = rectLoopTopCm (-x), left vertical (-y)
    const seg1 = cleanZero(bSolMicroT * wM);
    const seg3 = topLegOutside ? 0 : cleanZero(-bSolMicroT * wM);
    const circulationTotalMicroTm = cleanZero(seg1 + seg3);

    const segments: RectLoopSegmentBudget[] = [
      {
        id: 1,
        label: 'Leg 1 (Inside axis, +x)',
        orientation: 'B⃗ ∥ dℓ⃗ (inside)',
        bDotDlFormula: 'B_sol · w',
        contributionMicroTm: seg1,
      },
      {
        id: 2,
        label: 'Leg 2 (Right vertical)',
        orientation: 'B⃗ ⊥ dℓ⃗',
        bDotDlFormula: '0 (cos 90° = 0)',
        contributionMicroTm: 0,
      },
      {
        id: 3,
        label: topLegOutside ? 'Leg 3 (Outside solenoid, −x)' : 'Leg 3 (Inside solenoid, −x)',
        orientation: topLegOutside ? 'B_out ≈ 0 (ideal long solenoid)' : 'B⃗ antiparallel to dℓ⃗',
        bDotDlFormula: topLegOutside ? '0 (negligible external B)' : '−B_sol · w',
        contributionMicroTm: seg3,
      },
      {
        id: 4,
        label: 'Leg 4 (Left vertical)',
        orientation: 'B⃗ ⊥ dℓ⃗',
        bDotDlFormula: '0 (cos 90° = 0)',
        contributionMicroTm: 0,
      },
    ];

    // Profile curve: B vs radial distance y from solenoid axis (0 to 12 cm)
    const profileCurve: ProfilePoint[] = [];
    for (let i = 0; i <= 48; i++) {
      const yCm = (i / 48) * 12;
      const inside = yCm <= solenoidRadiusCm;
      profileCurve.push({
        coordCm: Number(yCm.toFixed(2)),
        bMicroT: inside ? Math.abs(bSolMicroT) : 0,
        iEncA: inside ? 0 : iEnclosedA,
      });
    }

    return {
      geometry: 'solenoid',
      iEnclosedA,
      mu0IEncMicroTm,
      circulationTotalMicroTm,
      bInsideMicroT: bSolMicroT,
      bOutsideMicroT: 0,
      bAtTopLegMicroT: topLegOutside ? 0 : bSolMicroT,
      enclosedTurns: cleanZero(enclosedTurns),
      topLegOutside,
      segments,
      profileCurve,
    };
  }

  // Infinite Conductive Slab: uniform current density J along +z, half-thickness d (-d <= y <= +d)
  // Symmetric rectangular Amperian loop of width w spanning [-y_loop, +y_loop]
  const J = slabCurrentDensityKA * 1000; // A/m²
  const dM = slabHalfThicknessCm * 0.01;
  const yLoopM = rectLoopTopCm * 0.01;
  const topLegOutside = rectLoopTopCm > slabHalfThicknessCm;
  const effHalfHeightM = Math.min(yLoopM, dM);
  const iEnclosedA = cleanZero(J * wM * (2 * effHalfHeightM));
  const mu0IEncMicroTm = cleanZero(MU_0 * iEnclosedA * 1e6);

  // B(y) = μ₀ J min(|y|, d) — points +x for y < 0, -x for y > 0 when J > 0
  const bAtLoopT = MU_0 * J * effHalfHeightM;
  const bMaxT = MU_0 * J * dM;
  const bAtLoopMicroT = cleanZero(bAtLoopT * 1e6);
  const bMaxMicroT = cleanZero(bMaxT * 1e6);

  // CCW rectangular loop: bottom leg (+x, parallel to B at -y) gives +B w; top leg (-x, parallel to B at +y) gives +B w
  const legContrib = cleanZero(bAtLoopMicroT * wM);
  const circulationTotalMicroTm = cleanZero(2 * legContrib);

  const segments: RectLoopSegmentBudget[] = [
    {
      id: 1,
      label: `Bottom leg (y = −${rectLoopTopCm.toFixed(1)} cm, +x)`,
      orientation: 'B⃗ ∥ dℓ⃗',
      bDotDlFormula: '+B(y) · w',
      contributionMicroTm: legContrib,
    },
    {
      id: 2,
      label: 'Right vertical leg',
      orientation: 'B⃗ ⊥ dℓ⃗',
      bDotDlFormula: '0',
      contributionMicroTm: 0,
    },
    {
      id: 3,
      label: `Top leg (y = +${rectLoopTopCm.toFixed(1)} cm, −x)`,
      orientation: 'B⃗ ∥ dℓ⃗ (flipped B & dℓ)',
      bDotDlFormula: '+B(y) · w',
      contributionMicroTm: legContrib,
    },
    {
      id: 4,
      label: 'Left vertical leg',
      orientation: 'B⃗ ⊥ dℓ⃗',
      bDotDlFormula: '0',
      contributionMicroTm: 0,
    },
  ];

  // Signed profile B_x(y) from y = -12 to +12 cm (we store |B| or signed magnitude for plotting)
  const profileCurve: ProfilePoint[] = [];
  for (let i = 0; i <= 48; i++) {
    const yCm = -12 + (i / 48) * 24;
    const yM = yCm * 0.01;
    const clampedY = Math.max(-dM, Math.min(dM, yM));
    // B_x(y) = -μ₀ J clampedY (so +x below midplane, -x above midplane when J > 0)
    const bxMicroT = cleanZero(-MU_0 * J * clampedY * 1e6);
    profileCurve.push({
      coordCm: Number(yCm.toFixed(2)),
      bMicroT: bxMicroT,
      iEncA: cleanZero(J * wM * 2 * Math.min(Math.abs(yM), dM)),
    });
  }

  return {
    geometry: 'slab',
    iEnclosedA,
    mu0IEncMicroTm,
    circulationTotalMicroTm,
    bInsideMicroT: bAtLoopMicroT,
    bOutsideMicroT: bMaxMicroT,
    bAtTopLegMicroT: bAtLoopMicroT,
    enclosedTurns: 0,
    topLegOutside,
    segments,
    profileCurve,
  };
}

function wireBAtPointMicroT(
  pxCm: number,
  pyCm: number,
  wxCm: number,
  wyCm: number,
  currentA: number
): Vec3 {
  const dxCm = pxCm - wxCm;
  const dyCm = pyCm - wyCm;
  const rCm = Math.hypot(dxCm, dyCm);
  if (rCm < 0.25) return { x: 0, y: 0, z: 0 };
  const rM = rCm * 0.01;
  const bPhiMicroT = ((MU_0 * currentA) / (2 * Math.PI * rM)) * 1e6;
  return {
    x: cleanZero(bPhiMicroT * (-dyCm / rCm)),
    y: cleanZero(bPhiMicroT * (dxCm / rCm)),
    z: 0,
  };
}

export function computeSuperposition(params: Mag124Params): SuperpositionResult {
  const {
    superpositionPreset,
    wire1CurrentA,
    wire2CurrentA,
    wire3CurrentA,
    wireSpacingCm,
    probeXCm,
    probeYCm,
    supLoopCenterXCm,
    supLoopRadiusCm,
    solenoidTurnDensity,
  } = params;

  if (superpositionPreset === 'wire_solenoid') {
    // Solenoid along +x with current wire1CurrentA, straight wire along +x axis with current wire2CurrentA
    // Probe is at radial distance r = max(0.8, |probeYCm|) in the yz-plane
    const rCm = Math.max(0.8, Math.hypot(probeXCm * 0.25, probeYCm));
    const bSolMicroT = cleanZero(MU_0 * solenoidTurnDensity * wire1CurrentA * 1e6);
    const bWireMicroT = cleanZero(((MU_0 * wire2CurrentA) / (2 * Math.PI * (rCm * 0.01))) * 1e6);
    const bNetVec: Vec3 = { x: bSolMicroT, y: 0, z: bWireMicroT };
    const bNetMagMicroT = cleanZero(Math.hypot(bSolMicroT, bWireMicroT));
    const bAngleDeg = cleanZero((Math.atan2(bWireMicroT, bSolMicroT) * 180) / Math.PI);

    const conductors: SuperpositionConductor[] = [
      {
        id: 'solenoid',
        label: 'Long Solenoid (B_x)',
        xCm: 0,
        yCm: 0,
        currentA: wire1CurrentA,
        isEnclosed: true,
        bContribMicroT: { x: bSolMicroT, y: 0, z: 0 },
      },
      {
        id: 'axis-wire',
        label: 'Axial Wire (B_φ)',
        xCm: 0,
        yCm: 0,
        currentA: wire2CurrentA,
        isEnclosed: true,
        bContribMicroT: { x: 0, y: 0, z: bWireMicroT },
      },
    ];

    const mu0IEncMicroTm = cleanZero(MU_0 * wire2CurrentA * 1e6);
    return {
      preset: 'wire_solenoid',
      conductors,
      probeXCm,
      probeYCm: rCm,
      bNetMicroT: bNetVec,
      bNetMagMicroT,
      bAngleDeg,
      iEnclosedA: wire2CurrentA,
      mu0IEncMicroTm,
      circulationNumericMicroTm: mu0IEncMicroTm,
      circulationErrorPct: 0,
      bMinAlongLoopMicroT: Math.abs(bWireMicroT),
      bMaxAlongLoopMicroT: Math.abs(bWireMicroT),
      loopSamples: [],
      wireSolenoidAxialMicroT: bSolMicroT,
      wireSolenoidAzimuthalMicroT: bWireMicroT,
    };
  }

  const a = wireSpacingCm;
  const rawWires =
    superpositionPreset === 'two_wires'
      ? [
          { id: 'w1', label: 'Wire 1', xCm: -a, yCm: 0, currentA: wire1CurrentA },
          { id: 'w2', label: 'Wire 2', xCm: a, yCm: 0, currentA: wire2CurrentA },
        ]
      : [
          { id: 'w1', label: 'Wire 1', xCm: -a, yCm: -0.45 * a, currentA: wire1CurrentA },
          { id: 'w2', label: 'Wire 2', xCm: a, yCm: -0.45 * a, currentA: wire2CurrentA },
          { id: 'w3', label: 'Wire 3', xCm: 0, yCm: 0.85 * a, currentA: wire3CurrentA },
        ];

  let netX = 0;
  let netY = 0;
  let iEnclosedA = 0;

  const conductors: SuperpositionConductor[] = rawWires.map((w) => {
    const distFromLoopCenter = Math.hypot(w.xCm - supLoopCenterXCm, w.yCm);
    const isEnclosed = distFromLoopCenter < supLoopRadiusCm - 0.08;
    if (isEnclosed) iEnclosedA += w.currentA;
    const bContrib = wireBAtPointMicroT(probeXCm, probeYCm, w.xCm, w.yCm, w.currentA);
    netX += bContrib.x;
    netY += bContrib.y;
    return {
      ...w,
      isEnclosed,
      bContribMicroT: bContrib,
    };
  });

  iEnclosedA = cleanZero(iEnclosedA);
  const bNetMicroT: Vec3 = { x: cleanZero(netX), y: cleanZero(netY), z: 0 };
  const bNetMagMicroT = cleanZero(Math.hypot(netX, netY));
  const bAngleDeg = cleanZero((Math.atan2(netY, netX) * 180) / Math.PI);

  // Numerical circulation around circular Amperian loop centered at (supLoopCenterXCm, 0)
  const N = 360;
  const dTheta = (2 * Math.PI) / N;
  const radiusM = supLoopRadiusCm * 0.01;
  let circMicroTm = 0;
  let bMinMicroT = Number.POSITIVE_INFINITY;
  let bMaxMicroT = 0;

  for (let i = 0; i < N; i++) {
    const th = (i + 0.5) * dTheta;
    const lx = supLoopCenterXCm + supLoopRadiusCm * Math.cos(th);
    const ly = supLoopRadiusCm * Math.sin(th);
    const dlxM = -radiusM * Math.sin(th) * dTheta;
    const dlyM = radiusM * Math.cos(th) * dTheta;
    let bx = 0;
    let by = 0;
    for (const w of rawWires) {
      const c = wireBAtPointMicroT(lx, ly, w.xCm, w.yCm, w.currentA);
      bx += c.x;
      by += c.y;
    }
    circMicroTm += bx * dlxM + by * dlyM;
    const bMag = Math.hypot(bx, by);
    if (bMag < bMinMicroT) bMinMicroT = bMag;
    if (bMag > bMaxMicroT) bMaxMicroT = bMag;
  }

  const loopSamples: LoopSamplePoint[] = [];
  for (let i = 0; i < 24; i++) {
    const th = (i / 24) * 2 * Math.PI;
    const lx = supLoopCenterXCm + supLoopRadiusCm * Math.cos(th);
    const ly = supLoopRadiusCm * Math.sin(th);
    const dlHatX = -Math.sin(th);
    const dlHatY = Math.cos(th);
    let bx = 0;
    let by = 0;
    for (const w of rawWires) {
      const c = wireBAtPointMicroT(lx, ly, w.xCm, w.yCm, w.currentA);
      bx += c.x;
      by += c.y;
    }
    loopSamples.push({
      xCm: lx,
      yCm: ly,
      dlHatX: cleanZero(dlHatX),
      dlHatY: cleanZero(dlHatY),
      bMicroTX: cleanZero(bx),
      bMicroTY: cleanZero(by),
      bDotDlUnitMicroT: cleanZero(bx * dlHatX + by * dlHatY),
    });
  }

  const mu0IEncMicroTm = cleanZero(MU_0 * iEnclosedA * 1e6);
  const circulationNumericMicroTm = cleanZero(circMicroTm);
  const denom = Math.max(Math.abs(mu0IEncMicroTm), 1e-6);
  const circulationErrorPct =
    Math.abs(mu0IEncMicroTm) < 1e-9
      ? Math.abs(circulationNumericMicroTm) < 0.05
        ? 0
        : Math.abs(circulationNumericMicroTm)
      : (Math.abs(circulationNumericMicroTm - mu0IEncMicroTm) / denom) * 100;

  return {
    preset: superpositionPreset,
    conductors,
    probeXCm,
    probeYCm,
    bNetMicroT,
    bNetMagMicroT,
    bAngleDeg,
    iEnclosedA,
    mu0IEncMicroTm,
    circulationNumericMicroTm,
    circulationErrorPct,
    bMinAlongLoopMicroT: cleanZero(Number.isFinite(bMinMicroT) ? bMinMicroT : 0),
    bMaxAlongLoopMicroT: cleanZero(bMaxMicroT),
    loopSamples,
    wireSolenoidAxialMicroT: 0,
    wireSolenoidAzimuthalMicroT: 0,
  };
}

export function computeMaxwellAddition(params: Mag124Params): MaxwellAdditionResult {
  const plateRadiusCm = 6.0;
  const loopRadiusCm = params.maxwellLoopRadiusCm;
  const isInsideGap = loopRadiusCm < plateRadiusCm;

  // Conceptual scaling: 2 A per rate level
  const signedI =
    params.maxwellState === 'steady'
      ? 0
      : (params.maxwellState === 'charging' ? 1 : -1) * params.maxwellRateLevel * 2.0;

  const areaFrac = isInsideGap ? (loopRadiusCm / plateRadiusCm) ** 2 : 1.0;

  let conductionCurrentA = 0;
  let displacementCurrentA = 0;

  if (params.maxwellSurface === 'flat_wire') {
    conductionCurrentA = signedI;
    displacementCurrentA = 0;
  } else {
    conductionCurrentA = 0;
    displacementCurrentA = cleanZero(signedI * areaFrac);
  }

  // Note: If loopRadius < plateRadius on flat_wire, the wire still sits at r = 0 so it still pierces flat_wire.
  // For the gap field B(r) inside the capacitor plates, only the flux inside r contributes:
  // B(r) = μ₀ I_disp(r) / (2π r) = μ₀ I r / (2π R_cap²) for r < R_cap, and μ₀ I / (2π r) for r ≥ R_cap.
  const totalSourceCurrentA = cleanZero(conductionCurrentA + displacementCurrentA);
  const dPhiEDtVms = cleanZero(displacementCurrentA / EPSILON_0);

  const gapEffectiveI = cleanZero(signedI * areaFrac);
  const bInducedMicroT = cleanZero(
    ((MU_0 * gapEffectiveI) / (2 * Math.PI * (loopRadiusCm * 0.01))) * 1e6
  );

  const eFieldTrend =
    params.maxwellState === 'charging'
      ? 'increasing'
      : params.maxwellState === 'discharging'
      ? 'decreasing'
      : 'constant';

  const bInducedQualitativeDir =
    params.maxwellState === 'charging'
      ? 'CCW (+φ)'
      : params.maxwellState === 'discharging'
      ? 'CW (−φ)'
      : 'Zero (static E⃗)';

  const surfaceNarrative =
    params.maxwellState === 'steady'
      ? 'Capacitor is fully charged: E⃗ between the plates is large but STATIC (dΦ_E/dt = 0) and I = 0 → NO magnetic field is created.'
      : params.maxwellSurface === 'flat_wire'
      ? 'Flat surface S₁ cuts the feed wire (I_enc ≠ 0, dΦ_E/dt = 0): conduction current generates the circular B⃗ loop around the wire.'
      : 'Bulging surface S₂ passes through the empty capacitor gap (I_enc = 0, dΦ_E/dt ≠ 0): the CHANGING electric field generates the exact same circular B⃗ loop!';

  return {
    state: params.maxwellState,
    surface: params.maxwellSurface,
    plateRadiusCm,
    loopRadiusCm,
    isInsideGap,
    conductionCurrentA,
    displacementCurrentA,
    totalSourceCurrentA,
    dPhiEDtVms,
    eFieldTrend,
    bInducedQualitativeDir,
    bInducedMicroT,
    surfaceNarrative,
  };
}

export function computeMag124State(params: Mag124Params): Mag124State {
  const wireCylinder = computeWireCylinder(params);
  const solenoidSlab = computeSolenoidSlab(params);
  const superposition = computeSuperposition(params);
  const maxwell = computeMaxwellAddition(params);

  let activeEkBadge = '12.4.A.1';
  let activeInsight = '';

  if (params.mode === 'wire_cylinder') {
    if (wireCylinder.geometry === 'thin_wire') {
      activeEkBadge = wireCylinder.isSymmetricPath ? '12.4.A.1.i' : '12.4.A.2';
      activeInsight = wireCylinder.isSymmetricPath
        ? `Symmetric circular loop of radius r = ${params.loopRadiusCm.toFixed(1)} cm around a long wire yields B = μ₀I/(2πr) = ${Math.abs(wireCylinder.bAtLoopMicroT).toFixed(2)} μT with ∮ B⃗·dℓ⃗ = ${wireCylinder.circulationNumericMicroTm.toFixed(3)} μT·m = μ₀I_enc.`
        : `Ampère’s law holds for ANY closed loop (error ${wireCylinder.circulationErrorPct.toFixed(2)}%), even when |B⃗| varies from ${wireCylinder.bMinAlongLoopMicroT.toFixed(1)} to ${wireCylinder.bMaxAlongLoopMicroT.toFixed(1)} μT — symmetry is only needed to pull B outside the integral!`;
    } else {
      activeEkBadge = 'Boundary #1 · Cylinder';
      activeInsight = `${wireCylinder.regionLabel} — enclosed current I_enc = ${wireCylinder.iEnclosedExactA.toFixed(2)} A produces |B(r)| = ${Math.abs(wireCylinder.bAtLoopMicroT).toFixed(2)} μT.`;
    }
  } else if (params.mode === 'solenoid_slab') {
    if (solenoidSlab.geometry === 'solenoid') {
      activeEkBadge = '12.4.A.1.ii–iii';
      activeInsight = solenoidSlab.topLegOutside
        ? `Ideal long solenoid (B_out ≈ 0): rectangular loop encloses N_enc = n·w = ${solenoidSlab.enclosedTurns.toFixed(1)} turns → B_sol = μ₀nI = ${Math.abs(solenoidSlab.bInsideMicroT).toFixed(1)} μT (independent of radius!).`
        : `Both horizontal legs sit inside the solenoid (I_enc = 0): Leg 1 (+Bw) cancels Leg 3 (−Bw), proving B_sol is strictly uniform across the interior cross-section!`;
    } else {
      activeEkBadge = 'Boundary #1 · Slab';
      activeInsight = solenoidSlab.topLegOutside
        ? `Outside the conductive slab (|y| > d = ${params.slabHalfThicknessCm.toFixed(1)} cm): loop encloses full slab thickness 2d → uniform field |B| = μ₀Jd = ${Math.abs(solenoidSlab.bOutsideMicroT).toFixed(2)} μT independent of distance y!`
        : `Inside the conductive slab (|y| ≤ d): symmetric rectangular loop gives 2Bw = μ₀J(2|y|w) → |B(y)| = μ₀J|y| = ${Math.abs(solenoidSlab.bInsideMicroT).toFixed(2)} μT (grows linearly from 0 at the midplane).`;
    }
  } else if (params.mode === 'superposition') {
    activeEkBadge = '12.4.A.3';
    activeInsight =
      superposition.preset === 'wire_solenoid'
        ? `Orthogonal vector superposition inside a wire-threaded solenoid: B_sol = ${superposition.wireSolenoidAxialMicroT.toFixed(1)} μT (x̂) ⊥ B_wire = ${superposition.wireSolenoidAzimuthalMicroT.toFixed(1)} μT (φ̂) → |B_net| = ${superposition.bNetMagMicroT.toFixed(1)} μT.`
        : `Vector superposition at probe (${params.probeXCm.toFixed(1)}, ${params.probeYCm.toFixed(1)}) cm gives |B_net| = ${superposition.bNetMagMicroT.toFixed(2)} μT. External wires distort local B⃗ on the loop yet add exactly 0 to ∮ B⃗·dℓ⃗ = μ₀(${superposition.iEnclosedA.toFixed(1)} A).`;
  } else {
    activeEkBadge = '12.4.A.4 · Qualitative';
    activeInsight = maxwell.surfaceNarrative;
  }

  return {
    mode: params.mode,
    wireCylinder,
    solenoidSlab,
    superposition,
    maxwell,
    activeEkBadge,
    activeInsight,
  };
}

// ============================================================================
// SKILL 2.A — Symbolic Derivations (AP CED Topic 12.4)
// ============================================================================

export interface DerivationStep124 {
  step: string;
  formula: string;
  note: string;
}

export interface DerivationItem124 {
  id: string;
  title: string;
  ekRef: string;
  targetFormula: string;
  steps: DerivationStep124[];
}

export const DERIVATIONS_124: DerivationItem124[] = [
  {
    id: 'straight_wire',
    title: 'Long Straight Wire (B_wire)',
    ekRef: 'EK 12.4.A.1.i',
    targetFormula: 'B_wire = μ₀ I / (2π r)',
    steps: [
      {
        step: '1. Choose symmetric loop',
        formula: 'Circle of radius r centered on wire',
        note: 'By cylindrical symmetry, |B⃗| is constant and tangent (B⃗ ∥ dℓ⃗) at every point on the circle.',
      },
      {
        step: '2. Evaluate line integral',
        formula: '∮ B⃗ · dℓ⃗ = B ∮ dℓ = B (2π r)',
        note: 'Constant B pulls outside the closed path integral, leaving circumference 2πr.',
      },
      {
        step: '3. Apply Ampère’s law',
        formula: 'B (2π r) = μ₀ I_enc = μ₀ I',
        note: 'Entire wire current I pierces the circular Amperian loop.',
      },
      {
        step: '4. Solve for B_wire',
        formula: 'B_wire = μ₀ I / (2π r)',
        note: 'Magnitude drops inversely with radial distance r and circulates by the right-hand rule.',
      },
    ],
  },
  {
    id: 'cylinder_j',
    title: 'Solid Cylinder — Uniform & Radial J(r)',
    ekRef: 'Boundary #1',
    targetFormula: 'B_unif = μ₀Ir/(2πR²) · B_lin = μ₀Ir²/(2πR³)',
    steps: [
      {
        step: '1. Symmetry (r < R)',
        formula: '∮ B⃗ · dℓ⃗ = B(r) · 2π r',
        note: 'Concentric interior Amperian circle of radius r < R still has B⃗ tangent and constant in magnitude.',
      },
      {
        step: '2. Uniform density J = I/(πR²)',
        formula: 'I_enc = J (π r²) = I (r / R)²',
        note: 'Enclosed current scales with cross-sectional area ratio (r/R)².',
      },
      {
        step: '3. Nonuniform J(r) = α r',
        formula: 'I_enc = ∫₀ʳ (α r′)(2π r′ dr′) = (2π α / 3) r³ = I (r/R)³',
        note: 'Integrate cylindrical rings dA = 2π r′ dr′; normalize using I = (2π α / 3) R³.',
      },
      {
        step: '4. Divide by 2π r',
        formula: 'Uniform: B = μ₀Ir/(2πR²) · Linear J: B = μ₀Ir²/(2πR³)',
        note: 'For r ≥ R outside either cylinder, I_enc = I so both smoothly match B = μ₀I/(2πr).',
      },
    ],
  },
  {
    id: 'long_solenoid',
    title: 'Long Ideal Solenoid (B_sol)',
    ekRef: 'EK 12.4.A.1.ii–iii',
    targetFormula: 'B_sol = μ₀ n I',
    steps: [
      {
        step: '1. Choose rectangular loop',
        formula: 'Width w parallel to axis: Leg 1 inside, Leg 3 outside',
        note: 'Ideal very long solenoid has uniform axial B⃗ inside and negligible B_out ≈ 0 outside.',
      },
      {
        step: '2. Evaluate all 4 legs',
        formula: '∮ B⃗·dℓ⃗ = B_sol·w + 0 + 0 + 0 = B_sol·w',
        note: 'Vertical legs have B⃗ ⊥ dℓ⃗ (0); external leg has B_out ≈ 0 (0).',
      },
      {
        step: '3. Count enclosed current',
        formula: 'I_enc = N_enc I = (n w) I',
        note: 'With turn density n = N/L, length w encloses nw coil wires piercing the rectangle.',
      },
      {
        step: '4. Cancel loop width w',
        formula: 'B_sol · w = μ₀ (n w) I  ⇒  B_sol = μ₀ n I',
        note: 'Field is independent of solenoid radius R and radial position inside the coil.',
      },
    ],
  },
  {
    id: 'conductive_slab',
    title: 'Infinite Conductive Slab (Thickness 2d)',
    ekRef: 'Boundary #1',
    targetFormula: 'B(y) = μ₀ J |y| (|y|≤d) · B = μ₀ J d (|y|≥d)',
    steps: [
      {
        step: '1. Midplane symmetry',
        formula: 'B(0) = 0; B(+y) = −B(−y)',
        note: 'Above and below y = 0, horizontal B⃗ vectors point in opposite directions with equal magnitude.',
      },
      {
        step: '2. Symmetric rectangle [−y, +y]',
        formula: '∮ B⃗·dℓ⃗ = B·w + 0 + B·w + 0 = 2 B w',
        note: 'Top and bottom legs both run parallel to local B⃗; vertical legs are perpendicular to B⃗.',
      },
      {
        step: '3. Enclosed current',
        formula: 'I_enc = J · w · 2 min(|y|, d)',
        note: 'Inside (|y| ≤ d) enclosed height is 2|y|; outside (|y| > d) it saturates at slab thickness 2d.',
      },
      {
        step: '4. Divide by 2w',
        formula: 'B = μ₀ J |y| inside · B = μ₀ J d (uniform) outside',
        note: 'Analogous to Gauss’s law for an infinite slab of charge: linear inside, uniform outside!',
      },
    ],
  },
];

// ============================================================================
// SKILL 3.B — Claim-Making Conceptual Checks (AP CED Topic 12.4)
// ============================================================================

export interface Skill3BQuestion124 {
  id: string;
  ekRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const SKILL_3B_QUESTIONS_124: Skill3BQuestion124[] = [
  {
    id: 'q-loop-shape',
    ekRef: 'EK 12.4.A.1–2',
    prompt:
      'A circular Amperian loop centered on a long straight wire carrying current I is deformed into an off-center square that still encloses the wire. What happens to ∮ B⃗ · dℓ⃗?',
    choices: [
      'It stays strictly equal to μ₀ I, though Ampère’s law can no longer isolate B algebraically.',
      'It increases because the perimeter of the square is larger than 2πr.',
      'It decreases because B⃗ is no longer parallel to dℓ⃗ at the corners.',
      'It becomes zero because the path is no longer symmetric.',
    ],
    correctIndex: 0,
    explanation:
      'Ampère’s law ∮ B⃗·dℓ⃗ = μ₀ I_enc is an exact topological law for ANY closed loop. Symmetry is only required to pull |B| out of the integral; the value of the integral itself depends solely on I_enc.',
  },
  {
    id: 'q-external-wire',
    ekRef: 'EK 12.4.A.2–3',
    prompt:
      'Wire 1 (+I) lies inside an Amperian loop while Wire 2 (−I) lies outside it. Which claim is correct?',
    choices: [
      'Wire 2 contributes to the local magnetic field B⃗ at points on the loop, but contributes 0 to ∮ B⃗ · dℓ⃗.',
      'Wire 2 contributes −μ₀I to ∮ B⃗ · dℓ⃗ so the circulation vanishes.',
      'Wire 2 produces zero magnetic field anywhere on the Amperian loop.',
      'Because ∮ B⃗ · dℓ⃗ = μ₀I, the magnetic field must be uniform everywhere on the loop.',
    ],
    correctIndex: 0,
    explanation:
      'By superposition (12.4.A.3), B⃗ at every point is B⃗₁ + B⃗₂. However, the closed line integral of an external wire’s field around a loop that does not enclose it is identically zero, so ∮ B⃗_net · dℓ⃗ = μ₀ I₁.',
  },
  {
    id: 'q-solenoid-radius',
    ekRef: 'EK 12.4.A.1.ii–iii',
    prompt:
      'Two very long solenoids carry the same current I and have the same turn density n = N/L, but Solenoid B has twice the radius of Solenoid A. How does B_inside compare?',
    choices: [
      'B_B = B_A because B_sol = μ₀ n I is independent of solenoid radius.',
      'B_B = 2 B_A because twice the wire length is used per turn.',
      'B_B = ½ B_A because the magnetic flux spreads over a wider core.',
      'B_B = ¼ B_A because the cross-sectional area quadruples.',
    ],
    correctIndex: 0,
    explanation:
      'Applying Ampère’s law to a rectangular loop of axial width w gives B_sol w = μ₀ (nw) I ⇒ B_sol = μ₀ n I. Neither the solenoid radius nor radial position inside enters the result.',
  },
  {
    id: 'q-coax-shield',
    ekRef: 'Boundary #1 · Coaxial',
    prompt:
      'A coaxial cable carries +I uniformly in its solid inner core (radius R₁) and −I uniformly in its outer cylindrical return shell (R₂ < r < R₃). Where is B = 0 (excluding r = 0)?',
    choices: [
      'Everywhere outside the outer shell (r ≥ R₃), because I_enc = +I − I = 0.',
      'Inside the insulating gap (R₁ < r < R₂), because no current flows in the insulator.',
      'Only at r = R₂ on the inner surface of the outer shell.',
      'Nowhere, because magnetic fields cannot be shielded by currents.',
    ],
    correctIndex: 0,
    explanation:
      'For any concentric loop with r ≥ R₃, the total enclosed current is I_enc = +I + (−I) = 0. By cylindrical symmetry, B(2πr) = 0 ⇒ B = 0 everywhere outside the cable.',
  },
  {
    id: 'q-maxwell-boundary',
    ekRef: 'EK 12.4.A.4 · Boundary #2',
    prompt:
      'A parallel-plate capacitor is connected to a DC battery through a resistor. When is a circular magnetic field present in the empty air gap between the plates?',
    choices: [
      'Only while the capacitor is actively charging or discharging (when E⃗ is changing in time).',
      'Only after the capacitor reaches steady state and E⃗ is at its maximum static value.',
      'Never, because no free charges cross the air gap (I_cond = 0).',
      'At all times as long as the plates hold nonzero opposite charges ±Q.',
    ],
    correctIndex: 0,
    explanation:
      'Maxwell’s addition to Ampère’s law (12.4.A.4) states that a CHANGING electric field (dΦ_E/dt ≠ 0) generates a magnetic field. Once the capacitor is fully charged, E⃗ is static (dΦ_E/dt = 0) and B = 0.',
  },
];
