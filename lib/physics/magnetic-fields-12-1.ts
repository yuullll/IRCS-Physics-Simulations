export type Mag121Mode =
  | 'dipole_gauss'
  | 'two_dipoles_earth'
  | 'materials_domains'
  | 'permeability_lab';

export type Mag121SkillTab = '1.A' | '2.C' | '3.B' | '3.C';

export type GaussianSurfacePreset =
  | 'whole_magnet'
  | 'north_pole_only'
  | 'external_space';

export type TwoDipoleSubMode = 'two_magnets' | 'earth_dipole';

export type SecondMagnetOrientation = 'attract_ns' | 'repel_nn' | 'repel_ss';

export type MagneticMaterialClass =
  | 'ferromagnetic'
  | 'paramagnetic'
  | 'diamagnetic'
  | 'vacuum';

export type MagneticMaterialId =
  | 'ferromagnetic_iron'
  | 'ferromagnetic_nickel'
  | 'ferromagnetic_cobalt'
  | 'paramagnetic_aluminum'
  | 'paramagnetic_titanium'
  | 'diamagnetic_bismuth'
  | 'diamagnetic_copper'
  | 'diamagnetic_water'
  | 'vacuum';

export const MU_0 = 4 * Math.PI * 1e-7; // Vacuum permeability: 4π × 10⁻⁷ T·m/A (12.1.C.2)
export const EARTH_B_EQUATOR_UT = 31.0; // Typical Earth equatorial field ~31 μT
export const EARTH_DIPOLE_TILT_DEG = 11.5;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface MagneticMaterialSpec {
  id: MagneticMaterialId;
  name: string;
  symbol: string;
  materialClass: MagneticMaterialClass;
  chi300: number; // Weak-field susceptibility at 300 K (for para/dia) or reference
  muRPeak: number; // Reference relative permeability at 300 K, easy axis, low field
  saturationB_T: number; // Saturation magnetization contribution μ0 M_sat in Tesla (for ferromagnets)
  hSatMT: number; // Characteristic external B0 saturation scale in mT
  remanenceFraction: number; // Fraction of domain alignment retained when B_ext -> 0
  curieTempK: number | null; // Curie temperature for ferromagnets (K)
  anisotropyStrength: number; // Fractional drop along hard axis (90 deg)
  summary: string;
  examplesText: string;
  accentHex: string;
}

export const MAGNETIC_MATERIALS: Record<MagneticMaterialId, MagneticMaterialSpec> = {
  ferromagnetic_iron: {
    id: 'ferromagnetic_iron',
    name: 'Iron (Ferromagnetic)',
    symbol: 'Fe',
    materialClass: 'ferromagnetic',
    chi300: 499,
    muRPeak: 500,
    saturationB_T: 2.15,
    hSatMT: 18,
    remanenceFraction: 0.68,
    curieTempK: 1043,
    anisotropyStrength: 0.45,
    summary:
      'Magnetic domains align strongly with an external field and stay permanently magnetized after the field is removed.',
    examplesText: 'Iron, nickel, cobalt',
    accentHex: '#f59e0b',
  },
  ferromagnetic_nickel: {
    id: 'ferromagnetic_nickel',
    name: 'Nickel (Ferromagnetic)',
    symbol: 'Ni',
    materialClass: 'ferromagnetic',
    chi300: 199,
    muRPeak: 200,
    saturationB_T: 0.61,
    hSatMT: 14,
    remanenceFraction: 0.52,
    curieTempK: 627,
    anisotropyStrength: 0.4,
    summary:
      'Ferromagnetic transition metal with a lower Curie temperature (627 K) where thermal energy destroys domain alignment.',
    examplesText: 'Iron, nickel, cobalt',
    accentHex: '#fb923c',
  },
  ferromagnetic_cobalt: {
    id: 'ferromagnetic_cobalt',
    name: 'Cobalt (Ferromagnetic)',
    symbol: 'Co',
    materialClass: 'ferromagnetic',
    chi300: 249,
    muRPeak: 250,
    saturationB_T: 1.79,
    hSatMT: 22,
    remanenceFraction: 0.62,
    curieTempK: 1388,
    anisotropyStrength: 0.58,
    summary:
      'Strong uniaxial crystal anisotropy and high Curie temperature (1388 K), widely used in permanent magnet alloys.',
    examplesText: 'Iron, nickel, cobalt',
    accentHex: '#f97316',
  },
  paramagnetic_aluminum: {
    id: 'paramagnetic_aluminum',
    name: 'Aluminum (Paramagnetic)',
    symbol: 'Al',
    materialClass: 'paramagnetic',
    chi300: 2.2e-5,
    muRPeak: 1.000022,
    saturationB_T: 0,
    hSatMT: 50,
    remanenceFraction: 0,
    curieTempK: null,
    anisotropyStrength: 0.02,
    summary:
      'Atomic dipoles align weakly with an external magnetic field, but thermal motion randomizes them once the field is removed.',
    examplesText: 'Aluminum, titanium, magnesium',
    accentHex: '#38bdf8',
  },
  paramagnetic_titanium: {
    id: 'paramagnetic_titanium',
    name: 'Titanium (Paramagnetic)',
    symbol: 'Ti',
    materialClass: 'paramagnetic',
    chi300: 1.8e-4,
    muRPeak: 1.00018,
    saturationB_T: 0,
    hSatMT: 50,
    remanenceFraction: 0,
    curieTempK: null,
    anisotropyStrength: 0.05,
    summary:
      'Stronger paramagnet than aluminum; dipoles weakly align with B_ext (μ > μ₀) and lose all alignment when B_ext = 0.',
    examplesText: 'Aluminum, titanium, magnesium',
    accentHex: '#22d3ee',
  },
  diamagnetic_bismuth: {
    id: 'diamagnetic_bismuth',
    name: 'Bismuth (Diamagnetic)',
    symbol: 'Bi',
    materialClass: 'diamagnetic',
    chi300: -1.66e-4,
    muRPeak: 0.999834,
    saturationB_T: 0,
    hSatMT: 50,
    remanenceFraction: 0,
    curieTempK: null,
    anisotropyStrength: 0.22,
    summary:
      'Strongest non-superconducting diamagnet; induced electronic dipole moments point opposite the external field (μ < μ₀).',
    examplesText: 'All materials (e.g., bismuth, copper, water)',
    accentHex: '#a78bfa',
  },
  diamagnetic_copper: {
    id: 'diamagnetic_copper',
    name: 'Copper (Diamagnetic)',
    symbol: 'Cu',
    materialClass: 'diamagnetic',
    chi300: -9.6e-6,
    muRPeak: 0.9999904,
    saturationB_T: 0,
    hSatMT: 50,
    remanenceFraction: 0,
    curieTempK: null,
    anisotropyStrength: 0.03,
    summary:
      'Electronic structure creates a weak dipole alignment opposite B_ext, slightly reducing the field inside the material.',
    examplesText: 'All materials (e.g., bismuth, copper, water)',
    accentHex: '#c084fc',
  },
  diamagnetic_water: {
    id: 'diamagnetic_water',
    name: 'Water (Diamagnetic)',
    symbol: 'H₂O',
    materialClass: 'diamagnetic',
    chi300: -9.0e-6,
    muRPeak: 0.999991,
    saturationB_T: 0,
    hSatMT: 50,
    remanenceFraction: 0,
    curieTempK: null,
    anisotropyStrength: 0,
    summary:
      'Demonstrates that all materials possess diamagnetism: induced molecular dipoles oppose the external magnetic field.',
    examplesText: 'All materials (e.g., bismuth, copper, water)',
    accentHex: '#818cf8',
  },
  vacuum: {
    id: 'vacuum',
    name: 'Free Space (Vacuum)',
    symbol: 'μ₀',
    materialClass: 'vacuum',
    chi300: 0,
    muRPeak: 1.0,
    saturationB_T: 0,
    hSatMT: 50,
    remanenceFraction: 0,
    curieTempK: null,
    anisotropyStrength: 0,
    summary:
      'Reference medium with constant vacuum permeability μ₀ = 4π × 10⁻⁷ T·m/A and zero material magnetization.',
    examplesText: 'Empty space (vacuum)',
    accentHex: '#94a3b8',
  },
};

export interface Mag121Params {
  mode: Mag121Mode;
  // Mode 1: Dipole & Gauss's Law
  dipoleMomentAm2: number; // 0.5 to 5.0 A·m²
  brokenPieces: 1 | 2 | 4;
  probeRadiusM: number; // 0.09 to 0.36 m
  probeAngleDeg: number; // 0 to 360 deg
  showFieldLines: boolean;
  showVectorMap: boolean;
  showGaussSurface: boolean;
  gaussPreset: GaussianSurfacePreset;
  // Mode 2: Two Dipoles & Earth
  twoDipoleSubMode: TwoDipoleSubMode;
  secondMagnetOrientation: SecondMagnetOrientation;
  magnetSeparationM: number; // 0.18 to 0.44 m
  earthLatitudeDeg: number; // -90 to +90 deg
  // Mode 3: Materials & Atomic Dipoles
  materialId: MagneticMaterialId;
  externalFieldMT: number; // -50 to +50 mT
  fieldRemoved: boolean;
  remanenceSign: -1 | 0 | 1;
  showElectronOrbits: boolean;
  // Mode 4: Magnetic Permeability Lab
  permMaterialId: MagneticMaterialId;
  appliedB0MT: number; // 1 to 120 mT
  temperatureK: number; // 100 to 1400 K
  orientationDeg: number; // 0 to 90 deg
}

export const DEFAULT_MAG_121_PARAMS: Mag121Params = {
  mode: 'dipole_gauss',
  dipoleMomentAm2: 2.4,
  brokenPieces: 1,
  probeRadiusM: 0.18,
  probeAngleDeg: 30,
  showFieldLines: true,
  showVectorMap: true,
  showGaussSurface: true,
  gaussPreset: 'north_pole_only',
  twoDipoleSubMode: 'two_magnets',
  secondMagnetOrientation: 'attract_ns',
  magnetSeparationM: 0.28,
  earthLatitudeDeg: 40,
  materialId: 'ferromagnetic_iron',
  externalFieldMT: 28,
  fieldRemoved: false,
  remanenceSign: 1,
  showElectronOrbits: true,
  permMaterialId: 'ferromagnetic_iron',
  appliedB0MT: 18,
  temperatureK: 300,
  orientationDeg: 0,
};

export interface BarMagnetPiece {
  id: number;
  centerX: number; // meters
  lengthM: number;
  radiusM: number;
  dipoleMomentAm2: number; // signed (+x means N at +x, S at -x)
  northX: number;
  southX: number;
}

export interface GaussSurfaceBox {
  centerX: number;
  centerY: number;
  centerZ: number;
  halfX: number;
  halfY: number;
  halfZ: number;
  label: string;
}

export interface GaussFluxAudit {
  preset: GaussianSurfacePreset;
  box: GaussSurfaceBox;
  fluxOutMicroWb: number; // positive outward flux
  fluxInMicroWb: number; // negative inward flux
  fluxNetMicroWb: number; // net flux (theoretically 0)
  internalCutFaceFluxMicroWb: number; // flux entering via magnet interior when cutting North pole
  relativeResidual: number; // |net| / max(out, 1e-9)
  explanation: string;
}

export interface FieldProbeReading {
  xM: number;
  yM: number;
  rM: number;
  angleDeg: number;
  bxMT: number;
  byMT: number;
  bMagMT: number;
  fieldDirDeg: number; // Compass needle alignment angle in degrees
  axialRefMT: number; // |B| at same radius along axis (0 deg)
  equatorialRefMT: number; // |B| at same radius along equator (90 deg)
  doubleRadiusRefMT: number; // |B| at 2r along same angle
  axialToEqRatio: number;
  falloffRatio2r: number; // B(2r)/B(r), approaches 0.125 (1/8) in far field
}

export interface TwoMagnetsResult {
  pieces: BarMagnetPiece[];
  interaction: 'attract' | 'repel';
  facingPolesLabel: string;
  forceNewtons: number; // magnitude in N
  signedForceOnRightN: number; // negative = pulls left (attract), positive = pushes right (repel)
  midpointBMT: Vec3;
  midpointBMagMT: number;
  hasNullPointAtMidpoint: boolean;
}

export interface EarthDipoleResult {
  latitudeDeg: number;
  geomagLatitudeDeg: number;
  bTotalUT: number;
  bHorizontalUT: number; // Always directed toward Magnetic South (near Geographic North)
  bVerticalUT: number; // Positive = downward into Earth (Northern Hemisphere)
  inclinationDipDeg: number; // Angle below horizontal
  compassHeadingLabel: string;
  hemisphereLabel: string;
}

export interface DomainArrowSample {
  id: number;
  gx: number;
  gy: number;
  gz: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  alignedWithField: boolean;
}

export interface MaterialDomainResult {
  spec: MagneticMaterialSpec;
  appliedFieldMT: number; // 0 when fieldRemoved is true
  netAlignmentFraction: number; // -1 to +1 along +x
  isPermanentlyMagnetized: boolean;
  magnetizationIndex: number; // signed conceptual magnetization indicator (-1 to +1)
  bInsideMT: number;
  muREffective: number;
  behaviorHeadline: string;
  behaviorDetail: string;
  domains: DomainArrowSample[];
}

export interface PermeabilityResult {
  spec: MagneticMaterialSpec;
  mu0: number;
  appliedB0MT: number;
  hFieldAm: number;
  bInsideMT: number;
  magnetizationContributionMT: number;
  muR: number;
  muAbsolute: number; // T·m/A
  ratioToMu0: number;
  isAboveCurie: boolean;
  saturationFraction: number; // 0 to 1
  thermalFactor: number;
  orientationFactor: number;
  bVsB0Curve: Array<{ b0MT: number; bInsideMT: number; muR: number }>;
  muRVsTempCurve: Array<{ tempK: number; muR: number }>;
}

export interface RadialFalloffPoint {
  rM: number;
  bAxialMT: number;
  bEquatorialMT: number;
}

export interface Mag121Result {
  pieces: BarMagnetPiece[];
  probe: FieldProbeReading;
  gauss: GaussFluxAudit;
  radialCurve: RadialFalloffPoint[];
  twoMagnets: TwoMagnetsResult;
  earth: EarthDipoleResult;
  material: MaterialDomainResult;
  permeability: PermeabilityResult;
  activeEkTag: string;
  activeSummary: string;
}

// ============================================================================
// EXACT DIVERGENCE-FREE BAR MAGNET SOLVER (COAXIAL CURRENT-LOOP SOLENOID MODEL)
// Because B = ∇ × A for every closed polygonal current loop, ∇ · B = 0
// identically everywhere in R³, both outside AND inside the magnet!
// ============================================================================

const RING_SEGMENTS = 16;
const RING_COS = Array.from({ length: RING_SEGMENTS }, (_, i) =>
  Math.cos((2 * Math.PI * i) / RING_SEGMENTS),
);
const RING_SIN = Array.from({ length: RING_SEGMENTS }, (_, i) =>
  Math.sin((2 * Math.PI * i) / RING_SEGMENTS),
);

/**
 * Evaluates B (in Tesla) at point (px, py, pz) from a single circular current loop
 * in the y-z plane centered at (x0, 0, 0) with radius `a` and signed dipole moment `mRing`.
 */
export function evaluateRingLoopB(
  px: number,
  py: number,
  pz: number,
  x0: number,
  radiusM: number,
  mRingAm2: number,
  softeningM = 0.004,
): Vec3 {
  if (Math.abs(mRingAm2) < 1e-12) return { x: 0, y: 0, z: 0 };
  const area = Math.PI * radiusM * radiusM;
  const currentA = mRingAm2 / area;
  const coeff = (MU_0 * currentA) / (4 * Math.PI);
  const eps2 = softeningM * softeningM;

  let bx = 0;
  let by = 0;
  let bz = 0;

  for (let i = 0; i < RING_SEGMENTS; i++) {
    const next = (i + 1) % RING_SEGMENTS;
    const y1 = radiusM * RING_COS[i];
    const z1 = radiusM * RING_SIN[i];
    const y2 = radiusM * RING_COS[next];
    const z2 = radiusM * RING_SIN[next];

    // Right-hand rule for +x dipole moment: current flows from +y toward +z
    const dly = y2 - y1;
    const dlz = z2 - z1;

    const my = 0.5 * (y1 + y2);
    const mz = 0.5 * (z1 + z2);

    const rx = px - x0;
    const ry = py - my;
    const rz = pz - mz;

    const r2 = rx * rx + ry * ry + rz * rz + eps2;
    const invR3 = 1 / (r2 * Math.sqrt(r2));

    // dl = (0, dly, dlz); dl × r = (dly*rz - dlz*ry, dlz*rx, -dly*rx)
    bx += (dly * rz - dlz * ry) * invR3;
    by += dlz * rx * invR3;
    bz += -dly * rx * invR3;
  }

  return {
    x: coeff * bx,
    y: coeff * by,
    z: coeff * bz,
  };
}

/**
 * Evaluates B (in Tesla) at (px, py, pz) produced by a collection of bar magnet pieces.
 * Each piece is modeled as a stack of coaxial current loops so ∇ · B = 0 everywhere,
 * with external field N -> S and internal field S -> N forming continuous closed loops.
 */
export function evaluateBarMagnetsB(
  px: number,
  py: number,
  pz: number,
  pieces: BarMagnetPiece[],
): Vec3 {
  let bx = 0;
  let by = 0;
  let bz = 0;

  for (const piece of pieces) {
    const ringCount = piece.lengthM >= 0.08 ? 8 : piece.lengthM >= 0.04 ? 6 : 4;
    const mPerRing = piece.dipoleMomentAm2 / ringCount;
    const startX = piece.centerX - piece.lengthM / 2;
    for (let k = 0; k < ringCount; k++) {
      const frac = (k + 0.5) / ringCount;
      const xRing = startX + frac * piece.lengthM;
      const bRing = evaluateRingLoopB(px, py, pz, xRing, piece.radiusM, mPerRing, 0.0045);
      bx += bRing.x;
      by += bRing.y;
      bz += bRing.z;
    }
  }

  return { x: bx, y: by, z: bz };
}

export function buildBrokenBarMagnetPieces(
  totalDipoleMomentAm2: number,
  brokenPieces: 1 | 2 | 4,
): BarMagnetPiece[] {
  const totalBaseLength = 0.14; // 14 cm bar magnet
  const radiusM = 0.018; // 1.8 cm radius
  const pieceLength = totalBaseLength / brokenPieces;
  const pieceMoment = totalDipoleMomentAm2 / brokenPieces;
  const gapM = brokenPieces === 1 ? 0 : brokenPieces === 2 ? 0.042 : 0.026;
  const totalSpan = brokenPieces * pieceLength + (brokenPieces - 1) * gapM;
  const leftEdge = -totalSpan / 2;

  const pieces: BarMagnetPiece[] = [];
  for (let i = 0; i < brokenPieces; i++) {
    const centerX = leftEdge + pieceLength / 2 + i * (pieceLength + gapM);
    pieces.push({
      id: i + 1,
      centerX,
      lengthM: pieceLength,
      radiusM,
      dipoleMomentAm2: pieceMoment,
      southX: centerX - pieceLength / 2,
      northX: centerX + pieceLength / 2,
    });
  }
  return pieces;
}

export function buildGaussBox(
  preset: GaussianSurfacePreset,
  pieces: BarMagnetPiece[],
): GaussSurfaceBox {
  const rightmost = pieces[pieces.length - 1];
  if (preset === 'whole_magnet') {
    const minX = pieces[0].southX;
    const maxX = rightmost.northX;
    const span = maxX - minX;
    return {
      centerX: 0.5 * (minX + maxX),
      centerY: 0,
      centerZ: 0,
      halfX: span / 2 + 0.04,
      halfY: 0.055,
      halfZ: 0.055,
      label: 'Whole Magnet Box',
    };
  }
  if (preset === 'north_pole_only') {
    // Cuts cleanly across the middle of the rightmost magnet piece, enclosing ONLY its North end
    const cutX = rightmost.centerX;
    const endX = rightmost.northX + 0.042;
    return {
      centerX: 0.5 * (cutX + endX),
      centerY: 0,
      centerZ: 0,
      halfX: 0.5 * (endX - cutX),
      halfY: 0.048,
      halfZ: 0.048,
      label: 'North Pole Only Box',
    };
  }
  // External empty space above the magnet
  return {
    centerX: 0.03,
    centerY: 0.115,
    centerZ: 0,
    halfX: 0.042,
    halfY: 0.042,
    halfZ: 0.042,
    label: 'External Space Box',
  };
}

/**
 * Computes discrete surface flux integral ∮ B · dA across all 6 faces of a closed Gaussian box.
 * Uses fine quadrature so internal S->N flux on cut faces is captured accurately,
 * demonstrating Gauss's Law for Magnetism: Φ_out + Φ_in = 0.
 */
export function computeGaussianBoxFlux(
  pieces: BarMagnetPiece[],
  preset: GaussianSurfacePreset,
): GaussFluxAudit {
  const box = buildGaussBox(preset, pieces);
  const gridN = 10; // 10×10 = 100 quadrature points per face (600 total)

  let fluxOutWb = 0;
  let fluxInWb = 0;
  let internalCutFaceFluxWb = 0;

  const integrateFace = (
    axis: 'x' | 'y' | 'z',
    sign: 1 | -1,
    isCutFaceCandidate: boolean,
  ) => {
    const uSpan = axis === 'x' ? 2 * box.halfY : 2 * box.halfX;
    const vSpan = axis === 'z' ? 2 * box.halfY : 2 * box.halfZ;
    const du = uSpan / gridN;
    const dv = vSpan / gridN;
    const dA = du * dv;

    for (let iu = 0; iu < gridN; iu++) {
      const u = -uSpan / 2 + (iu + 0.5) * du;
      for (let iv = 0; iv < gridN; iv++) {
        const v = -vSpan / 2 + (iv + 0.5) * dv;
        let px = box.centerX;
        let py = box.centerY;
        let pz = box.centerZ;
        if (axis === 'x') {
          px = box.centerX + sign * box.halfX;
          py = box.centerY + u;
          pz = box.centerZ + v;
        } else if (axis === 'y') {
          px = box.centerX + u;
          py = box.centerY + sign * box.halfY;
          pz = box.centerZ + v;
        } else {
          px = box.centerX + u;
          py = box.centerY + v;
          pz = box.centerZ + sign * box.halfZ;
        }

        const B = evaluateBarMagnetsB(px, py, pz, pieces);
        const bDotN = axis === 'x' ? B.x * sign : axis === 'y' ? B.y * sign : B.z * sign;
        const dPhi = bDotN * dA;
        if (dPhi >= 0) {
          fluxOutWb += dPhi;
        } else {
          fluxInWb += dPhi;
        }
        if (isCutFaceCandidate) {
          internalCutFaceFluxWb += dPhi;
        }
      }
    }
  };

  integrateFace('x', 1, false);
  integrateFace('x', -1, preset === 'north_pole_only');
  integrateFace('y', 1, false);
  integrateFace('y', -1, false);
  integrateFace('z', 1, false);
  integrateFace('z', -1, false);

  const rawNetWb = fluxOutWb + fluxInWb;
  const fluxOutMicroWb = fluxOutWb * 1e6;
  const fluxInMicroWb = fluxInWb * 1e6;
  const fluxNetMicroWb = rawNetWb * 1e6;
  const relativeResidual =
    fluxOutMicroWb > 1e-6 ? Math.abs(fluxNetMicroWb) / fluxOutMicroWb : 0;

  let explanation = '';
  if (preset === 'north_pole_only') {
    explanation =
      'Even around ONLY the North pole, every field line exiting externally through the North end re-enters the box through the magnet interior (S → N), so Φ_out + Φ_in = 0.';
  } else if (preset === 'whole_magnet') {
    explanation =
      'Field lines leaving the North end loop around and re-enter the South end; equal outward and inward flux cross the closed box, giving ∮ B · dA = 0.';
  } else {
    explanation =
      'Every field line entering one side of the empty-space box must exit another side with no magnetic monopoles inside, giving ∮ B · dA = 0.';
  }

  return {
    preset,
    box,
    fluxOutMicroWb,
    fluxInMicroWb,
    fluxNetMicroWb,
    internalCutFaceFluxMicroWb: internalCutFaceFluxWb * 1e6,
    relativeResidual,
    explanation,
  };
}

/**
 * Traces a closed magnetic field line starting from a seed point inside a magnet piece
 * (along the magnet interior from S -> N, exiting N, looping around externally to S,
 * and closing the loop back to the starting point).
 */
export function traceClosedFieldLoop(
  pieces: BarMagnetPiece[],
  seedX: number,
  seedY: number,
  seedZ: number,
  stepM = 0.008,
  maxSteps = 220,
): Vec3[] {
  const pts: Vec3[] = [{ x: seedX, y: seedY, z: seedZ }];
  let x = seedX;
  let y = seedY;
  let z = seedZ;

  for (let s = 0; s < maxSteps; s++) {
    // RK2 midpoint integration along normalized B
    const b1 = evaluateBarMagnetsB(x, y, z, pieces);
    const m1 = Math.hypot(b1.x, b1.y, b1.z);
    if (m1 < 1e-11) break;
    const mx = x + 0.5 * stepM * (b1.x / m1);
    const my = y + 0.5 * stepM * (b1.y / m1);
    const mz = z + 0.5 * stepM * (b1.z / m1);

    const b2 = evaluateBarMagnetsB(mx, my, mz, pieces);
    const m2 = Math.hypot(b2.x, b2.y, b2.z);
    if (m2 < 1e-11) break;

    x += stepM * (b2.x / m2);
    y += stepM * (b2.y / m2);
    z += stepM * (b2.z / m2);

    if (Math.hypot(x, y, z) > 0.52) break;
    pts.push({ x, y, z });

    if (s > 16) {
      const distToStart = Math.hypot(x - seedX, y - seedY, z - seedZ);
      if (distToStart < stepM * 1.45) {
        pts.push({ x: seedX, y: seedY, z: seedZ });
        break;
      }
    }
  }
  return pts;
}

export function computeProbeReading(
  pieces: BarMagnetPiece[],
  probeRadiusM: number,
  probeAngleDeg: number,
): FieldProbeReading {
  const rad = (probeAngleDeg * Math.PI) / 180;
  const xM = probeRadiusM * Math.cos(rad);
  const yM = probeRadiusM * Math.sin(rad);

  const bHere = evaluateBarMagnetsB(xM, yM, 0, pieces);
  const bxMT = bHere.x * 1e3;
  const byMT = bHere.y * 1e3;
  const bMagMT = Math.hypot(bxMT, byMT);
  const fieldDirDeg = (Math.atan2(byMT, bxMT) * 180) / Math.PI;

  const bAxial = evaluateBarMagnetsB(probeRadiusM, 0, 0, pieces);
  const bEq = evaluateBarMagnetsB(0, probeRadiusM, 0, pieces);
  const b2r = evaluateBarMagnetsB(2 * xM, 2 * yM, 0, pieces);

  const axialRefMT = Math.hypot(bAxial.x, bAxial.y, bAxial.z) * 1e3;
  const equatorialRefMT = Math.hypot(bEq.x, bEq.y, bEq.z) * 1e3;
  const doubleRadiusRefMT = Math.hypot(b2r.x, b2r.y, b2r.z) * 1e3;

  return {
    xM,
    yM,
    rM: probeRadiusM,
    angleDeg: probeAngleDeg,
    bxMT,
    byMT,
    bMagMT,
    fieldDirDeg,
    axialRefMT,
    equatorialRefMT,
    doubleRadiusRefMT,
    axialToEqRatio: equatorialRefMT > 1e-9 ? axialRefMT / equatorialRefMT : 2,
    falloffRatio2r: bMagMT > 1e-9 ? doubleRadiusRefMT / bMagMT : 0.125,
  };
}

export function computeRadialFalloffCurve(
  pieces: BarMagnetPiece[],
): RadialFalloffPoint[] {
  const radii = [0.1, 0.12, 0.14, 0.16, 0.18, 0.21, 0.24, 0.28, 0.32, 0.36];
  return radii.map((rM) => {
    const ba = evaluateBarMagnetsB(rM, 0, 0, pieces);
    const be = evaluateBarMagnetsB(0, rM, 0, pieces);
    return {
      rM,
      bAxialMT: Math.hypot(ba.x, ba.y, ba.z) * 1e3,
      bEquatorialMT: Math.hypot(be.x, be.y, be.z) * 1e3,
    };
  });
}

// ============================================================================
// MODE 2: TWO BAR MAGNETS (ATTRACT / REPEL) & EARTH'S MAGNETIC DIPOLE
// ============================================================================

export function computeTwoMagnets(
  dipoleMomentAm2: number,
  separationM: number,
  orientation: SecondMagnetOrientation,
): TwoMagnetsResult {
  const lengthM = 0.11;
  const radiusM = 0.017;
  const halfSep = separationM / 2;

  let m1 = dipoleMomentAm2;
  let m2 = dipoleMomentAm2;
  let interaction: 'attract' | 'repel' = 'attract';
  let facingPolesLabel = 'N ↔ S (Opposite Poles)';

  if (orientation === 'attract_ns') {
    // Left magnet: S--N (+x), Right magnet: S--N (+x) => facing N & S
    m1 = dipoleMomentAm2;
    m2 = dipoleMomentAm2;
    interaction = 'attract';
    facingPolesLabel = 'N ↔ S (Opposite Poles)';
  } else if (orientation === 'repel_nn') {
    // Left magnet: S--N (+x), Right magnet: N--S (-x) => facing N & N
    m1 = dipoleMomentAm2;
    m2 = -dipoleMomentAm2;
    interaction = 'repel';
    facingPolesLabel = 'N ↔ N (Like Poles)';
  } else {
    // Left magnet: N--S (-x), Right magnet: S--N (+x) => facing S & S
    m1 = -dipoleMomentAm2;
    m2 = dipoleMomentAm2;
    interaction = 'repel';
    facingPolesLabel = 'S ↔ S (Like Poles)';
  }

  const pieces: BarMagnetPiece[] = [
    {
      id: 1,
      centerX: -halfSep,
      lengthM,
      radiusM,
      dipoleMomentAm2: m1,
      northX: m1 >= 0 ? -halfSep + lengthM / 2 : -halfSep - lengthM / 2,
      southX: m1 >= 0 ? -halfSep - lengthM / 2 : -halfSep + lengthM / 2,
    },
    {
      id: 2,
      centerX: halfSep,
      lengthM,
      radiusM,
      dipoleMomentAm2: m2,
      northX: m2 >= 0 ? halfSep + lengthM / 2 : halfSep - lengthM / 2,
      southX: m2 >= 0 ? halfSep - lengthM / 2 : halfSep + lengthM / 2,
    },
  ];

  // Axial dipole-dipole force magnitude: F = (3 μ0 m1 m2) / (2π d⁴)
  const forceMagN =
    (3 * MU_0 * Math.abs(m1) * Math.abs(m2)) / (2 * Math.PI * Math.pow(separationM, 4));
  const signedForceOnRightN = interaction === 'attract' ? -forceMagN : forceMagN;

  const midB = evaluateBarMagnetsB(0, 0, 0, pieces);
  const midpointBMT: Vec3 = {
    x: midB.x * 1e3,
    y: midB.y * 1e3,
    z: midB.z * 1e3,
  };
  const midpointBMagMT = Math.hypot(midpointBMT.x, midpointBMT.y, midpointBMT.z);

  return {
    pieces,
    interaction,
    facingPolesLabel,
    forceNewtons: forceMagN,
    signedForceOnRightN,
    midpointBMT,
    midpointBMagMT,
    hasNullPointAtMidpoint: interaction === 'repel',
  };
}

export function computeEarthDipole(latitudeDeg: number): EarthDipoleResult {
  const clampedLat = Math.max(-90, Math.min(90, latitudeDeg));
  const rad = (clampedLat * Math.PI) / 180;
  const sinLat = Math.sin(rad);
  const cosLat = Math.cos(rad);

  const bHorizontalUT = EARTH_B_EQUATOR_UT * cosLat;
  const bVerticalUT = 2 * EARTH_B_EQUATOR_UT * sinLat;
  const bTotalUT = EARTH_B_EQUATOR_UT * Math.sqrt(1 + 3 * sinLat * sinLat);
  const inclinationDipDeg = (Math.atan2(bVerticalUT, Math.max(1e-6, bHorizontalUT)) * 180) / Math.PI;

  const hemisphereLabel =
    clampedLat > 5
      ? 'Northern Hemisphere (B dips INTO Earth)'
      : clampedLat < -5
      ? 'Southern Hemisphere (B points OUT OF Earth)'
      : 'Magnetic Equator (B parallel to surface)';

  const compassHeadingLabel =
    Math.abs(clampedLat) > 85
      ? clampedLat > 0
        ? 'Compass N dips straight down into Magnetic South (near Geographic North)'
        : 'Compass N points straight up from Magnetic North (near Geographic South)'
      : 'Compass N aligns northward toward Earth’s internal Magnetic South pole';

  return {
    latitudeDeg: clampedLat,
    geomagLatitudeDeg: clampedLat,
    bTotalUT,
    bHorizontalUT,
    bVerticalUT,
    inclinationDipDeg,
    compassHeadingLabel,
    hemisphereLabel,
  };
}

// ============================================================================
// MODE 3: ATOMIC DIPOLES & MAGNETIC MATERIALS (FERRO / PARA / DIA / VACUUM)
// ============================================================================

function deterministicHash(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function computeMaterialDomains(
  materialId: MagneticMaterialId,
  externalFieldMT: number,
  fieldRemoved: boolean,
  remanenceSign: -1 | 0 | 1,
): MaterialDomainResult {
  const spec = MAGNETIC_MATERIALS[materialId];
  const appliedFieldMT = fieldRemoved ? 0 : externalFieldMT;
  const absB = Math.abs(appliedFieldMT);
  const fieldDirSign = appliedFieldMT === 0 ? 0 : appliedFieldMT > 0 ? 1 : -1;

  let netAlignmentFraction = 0;
  let isPermanentlyMagnetized = false;
  let muREffective = 1.0;
  let bInsideMT = appliedFieldMT;
  let behaviorHeadline = '';
  let behaviorDetail = '';

  if (spec.materialClass === 'vacuum') {
    netAlignmentFraction = 0;
    muREffective = 1.0;
    bInsideMT = appliedFieldMT;
    behaviorHeadline = 'Free Space: No Material Dipoles (μ = μ₀)';
    behaviorDetail =
      'Without matter present, the magnetic field equals the applied field B_ext with constant vacuum permeability μ₀ = 4π × 10⁻⁷ T·m/A.';
  } else if (spec.materialClass === 'ferromagnetic') {
    if (fieldRemoved) {
      if (remanenceSign !== 0) {
        netAlignmentFraction = remanenceSign * spec.remanenceFraction;
        isPermanentlyMagnetized = true;
        bInsideMT = remanenceSign * spec.saturationB_T * 1e3 * spec.remanenceFraction * 0.25;
        muREffective = spec.muRPeak;
        behaviorHeadline = 'Permanent Magnetization Retained (B_ext = 0)';
        behaviorDetail = `${spec.name} magnetic domains remain aligned (${Math.round(
          spec.remanenceFraction * 100,
        )}% remanence) even after the external field is removed (EK 12.1.B.3.i).`;
      } else {
        netAlignmentFraction = 0;
        isPermanentlyMagnetized = false;
        bInsideMT = 0;
        muREffective = spec.muRPeak;
        behaviorHeadline = 'Demagnetized Domains (Random Orientation)';
        behaviorDetail =
          'Magnetic domains are randomly oriented so net magnetization is zero. Apply an external field to align the domains.';
      }
    } else if (absB < 0.2) {
      netAlignmentFraction = remanenceSign * spec.remanenceFraction;
      isPermanentlyMagnetized = remanenceSign !== 0;
      bInsideMT = remanenceSign * spec.saturationB_T * 1e3 * spec.remanenceFraction * 0.25;
      muREffective = spec.muRPeak;
      behaviorHeadline = isPermanentlyMagnetized
        ? 'Remanent Domain Alignment Persists'
        : 'Zero Applied Field (Unmagnetized)';
      behaviorDetail = isPermanentlyMagnetized
        ? 'Previous field exposure locked magnetic domains into alignment.'
        : 'Increase B_ext to align ferromagnetic domains.';
    } else {
      const satFrac = Math.tanh(absB / spec.hSatMT);
      netAlignmentFraction = fieldDirSign * (0.28 + 0.70 * satFrac);
      isPermanentlyMagnetized = true;
      const bContribMT = fieldDirSign * spec.saturationB_T * 1e3 * satFrac;
      bInsideMT = appliedFieldMT + bContribMT;
      muREffective = Math.abs(bInsideMT / appliedFieldMT);
      behaviorHeadline = 'Strong Domain Alignment with B_ext (μ ≫ μ₀)';
      behaviorDetail = `External field causes ${spec.symbol} magnetic domains to grow and align strongly with B_ext, magnifying the internal field.`;
    }
  } else if (spec.materialClass === 'paramagnetic') {
    if (fieldRemoved || absB < 0.2) {
      netAlignmentFraction = 0;
      isPermanentlyMagnetized = false;
      muREffective = 1 + spec.chi300;
      bInsideMT = 0;
      behaviorHeadline = 'Zero Remanence — Dipoles Randomize (B_ext = 0)';
      behaviorDetail = `${spec.name} dipoles do NOT stay aligned after the external field is removed (EK 12.1.B.3.ii). Thermal motion restores zero net magnetization.`;
    } else {
      // Visually scaled subtle alignment (up to ~0.34) representing weak positive alignment
      const weakAlign = 0.08 + 0.26 * Math.min(1, absB / 50);
      netAlignmentFraction = fieldDirSign * weakAlign;
      isPermanentlyMagnetized = false;
      muREffective = 1 + spec.chi300;
      bInsideMT = appliedFieldMT * muREffective;
      behaviorHeadline = 'Weak Alignment WITH B_ext (μ slightly > μ₀)';
      behaviorDetail = `${spec.symbol} atomic dipoles align weakly with B_ext (χ = +${spec.chi300.toExponential(
        1,
      )}), producing a slight enhancement that vanishes once B_ext is removed.`;
    }
  } else {
    // Diamagnetic
    if (fieldRemoved || absB < 0.2) {
      netAlignmentFraction = 0;
      isPermanentlyMagnetized = false;
      muREffective = 1 + spec.chi300;
      bInsideMT = 0;
      behaviorHeadline = 'Zero Induced Dipoles When B_ext = 0';
      behaviorDetail =
        'Diamagnetic dipole moments exist only in response to an applied external field. All materials have this diamagnetic property (EK 12.1.B.3.iii).';
    } else {
      // Induced dipoles oppose external field!
      const oppAlign = 0.14 + 0.34 * Math.min(1, absB / 50);
      netAlignmentFraction = -fieldDirSign * oppAlign;
      isPermanentlyMagnetized = false;
      muREffective = 1 + spec.chi300;
      bInsideMT = appliedFieldMT * muREffective;
      behaviorHeadline = 'Weak Alignment OPPOSITE B_ext (μ slightly < μ₀)';
      behaviorDetail = `${spec.symbol} electronic structure induces dipole moments OPPOSITE B_ext (χ = ${spec.chi300.toExponential(
        1,
      )}), slightly reducing internal B and causing weak repulsion.`;
    }
  }

  // Generate 4 × 3 × 2 = 24 deterministic microscopic domain/atomic dipole samples
  const domains: DomainArrowSample[] = [];
  let idx = 0;
  for (let ix = 0; ix < 4; ix++) {
    for (let iy = 0; iy < 3; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        idx += 1;
        const r1 = deterministicHash(idx * 3.17);
        const r2 = deterministicHash(idx * 7.43 + 1.9);
        const thetaRand = r1 * Math.PI * 2;
        const phiRand = (r2 - 0.5) * Math.PI * 0.85;
        const rx = Math.cos(phiRand) * Math.cos(thetaRand);
        const ry = Math.sin(phiRand);
        const rz = Math.cos(phiRand) * Math.sin(thetaRand);

        const targetSign = netAlignmentFraction >= 0 ? 1 : -1;
        const strength = Math.min(1, Math.abs(netAlignmentFraction));

        // Blend random thermal vector toward ±x alignment
        const bx = rx * (1 - strength) + targetSign * strength * 1.45;
        const by = ry * (1 - strength * 0.88);
        const bz = rz * (1 - strength * 0.88);
        const mag = Math.hypot(bx, by, bz) || 1;

        domains.push({
          id: idx,
          gx: (ix - 1.5) * 0.06,
          gy: (iy - 1.0) * 0.052,
          gz: (iz - 0.5) * 0.056,
          dirX: bx / mag,
          dirY: by / mag,
          dirZ: bz / mag,
          alignedWithField:
            appliedFieldMT !== 0
              ? (bx / mag) * (appliedFieldMT > 0 ? 1 : -1) > 0.2
              : Math.abs(netAlignmentFraction) > 0.3 && (bx / mag) * targetSign > 0.2,
        });
      }
    }
  }

  return {
    spec,
    appliedFieldMT,
    netAlignmentFraction,
    isPermanentlyMagnetized,
    magnetizationIndex: netAlignmentFraction,
    bInsideMT,
    muREffective,
    behaviorHeadline,
    behaviorDetail,
    domains,
  };
}

// ============================================================================
// MODE 4: MAGNETIC PERMEABILITY μ(B_0, T, θ) LABORATORY (12.1.C.1–3)
// ============================================================================

export function evaluatePermeabilityPoint(
  spec: MagneticMaterialSpec,
  appliedB0MT: number,
  temperatureK: number,
  orientationDeg: number,
): {
  bInsideMT: number;
  muR: number;
  isAboveCurie: boolean;
  saturationFraction: number;
  thermalFactor: number;
  orientationFactor: number;
} {
  const b0 = Math.max(0.5, appliedB0MT);
  const thetaRad = (orientationDeg * Math.PI) / 180;
  const cos2 = Math.cos(thetaRad) * Math.cos(thetaRad);
  const orientationFactor = 1 - spec.anisotropyStrength * (1 - cos2);

  if (spec.materialClass === 'vacuum') {
    return {
      bInsideMT: b0,
      muR: 1.0,
      isAboveCurie: false,
      saturationFraction: 0,
      thermalFactor: 1.0,
      orientationFactor: 1.0,
    };
  }

  if (spec.materialClass === 'ferromagnetic' && spec.curieTempK !== null) {
    const isAboveCurie = temperatureK >= spec.curieTempK;
    if (isAboveCurie) {
      // Above Curie temperature: collapses to weak Curie-Weiss paramagnetic state!
      const deltaT = Math.max(8, temperatureK - spec.curieTempK + 8);
      const chiCW = 0.08 / (deltaT / 50); // drops rapidly toward ~1.00x
      const muR = 1 + chiCW * orientationFactor;
      return {
        bInsideMT: b0 * muR,
        muR,
        isAboveCurie: true,
        saturationFraction: 0,
        thermalFactor: 0,
        orientationFactor,
      };
    }

    // Below Curie temperature: mean-field thermal order + nonlinear saturation
    const tRatio = temperatureK / spec.curieTempK;
    const thermalFactor = Math.sqrt(Math.max(0, 1 - tRatio * tRatio));
    const satMaxMT = spec.saturationB_T * 1e3 * thermalFactor;
    const effectiveDrive = (b0 / spec.hSatMT) * orientationFactor;
    const saturationFraction = Math.tanh(effectiveDrive);
    const bContribMT = satMaxMT * saturationFraction;
    const bInsideMT = b0 + bContribMT;
    const muR = bInsideMT / b0;

    return {
      bInsideMT,
      muR,
      isAboveCurie: false,
      saturationFraction,
      thermalFactor,
      orientationFactor,
    };
  }

  if (spec.materialClass === 'paramagnetic') {
    // Curie's Law: χ(T) = χ_300 * (300 / T)
    const thermalFactor = 300 / Math.max(50, temperatureK);
    const chi = spec.chi300 * thermalFactor * orientationFactor;
    const muR = 1 + chi;
    return {
      bInsideMT: b0 * muR,
      muR,
      isAboveCurie: false,
      saturationFraction: 0,
      thermalFactor,
      orientationFactor,
    };
  }

  // Diamagnetic: weakly negative susceptibility, nearly T-independent, slight crystalline anisotropy
  const chi = spec.chi300 * orientationFactor;
  const muR = 1 + chi;
  return {
    bInsideMT: b0 * muR,
    muR,
    isAboveCurie: false,
    saturationFraction: 0,
    thermalFactor: 1.0,
    orientationFactor,
  };
}

export function computePermeabilityLab(
  materialId: MagneticMaterialId,
  appliedB0MT: number,
  temperatureK: number,
  orientationDeg: number,
): PermeabilityResult {
  const spec = MAGNETIC_MATERIALS[materialId];
  const point = evaluatePermeabilityPoint(spec, appliedB0MT, temperatureK, orientationDeg);
  const hFieldAm = (appliedB0MT * 1e-3) / MU_0;
  const muAbsolute = point.muR * MU_0;

  const b0Samples = [2, 5, 10, 18, 30, 45, 65, 90, 120];
  const bVsB0Curve = b0Samples.map((b0MT) => {
    const p = evaluatePermeabilityPoint(spec, b0MT, temperatureK, orientationDeg);
    return { b0MT, bInsideMT: p.bInsideMT, muR: p.muR };
  });

  const tempSamples = [100, 200, 300, 450, 600, 750, 900, 1050, 1200, 1400];
  const muRVsTempCurve = tempSamples.map((tempK) => {
    const p = evaluatePermeabilityPoint(spec, appliedB0MT, tempK, orientationDeg);
    return { tempK, muR: p.muR };
  });

  return {
    spec,
    mu0: MU_0,
    appliedB0MT,
    hFieldAm,
    bInsideMT: point.bInsideMT,
    magnetizationContributionMT: point.bInsideMT - appliedB0MT,
    muR: point.muR,
    muAbsolute,
    ratioToMu0: point.muR,
    isAboveCurie: point.isAboveCurie,
    saturationFraction: point.saturationFraction,
    thermalFactor: point.thermalFactor,
    orientationFactor: point.orientationFactor,
    bVsB0Curve,
    muRVsTempCurve,
  };
}

// ============================================================================
// MASTER SOLVER ENTRYPOINT
// ============================================================================

export function computeMag121(params: Mag121Params): Mag121Result {
  const pieces = buildBrokenBarMagnetPieces(params.dipoleMomentAm2, params.brokenPieces);
  const probe = computeProbeReading(pieces, params.probeRadiusM, params.probeAngleDeg);
  const gauss = computeGaussianBoxFlux(pieces, params.gaussPreset);
  const radialCurve = computeRadialFalloffCurve(pieces);
  const twoMagnets = computeTwoMagnets(
    params.dipoleMomentAm2,
    params.magnetSeparationM,
    params.secondMagnetOrientation,
  );
  const earth = computeEarthDipole(params.earthLatitudeDeg);
  const material = computeMaterialDomains(
    params.materialId,
    params.externalFieldMT,
    params.fieldRemoved,
    params.remanenceSign,
  );
  const permeability = computePermeabilityLab(
    params.permMaterialId,
    params.appliedB0MT,
    params.temperatureK,
    params.orientationDeg,
  );

  let activeEkTag = 'EK 12.1.A.3 · Gauss’s Law for Magnetism';
  let activeSummary = gauss.explanation;

  if (params.mode === 'dipole_gauss') {
    if (params.brokenPieces > 1) {
      activeEkTag = 'EK 12.1.B.1.ii · No Isolated Magnetic Poles';
      activeSummary = `Breaking the bar magnet into ${params.brokenPieces} pieces creates ${params.brokenPieces} complete N–S dipoles—never an isolated North or South monopole.`;
    } else if (params.showGaussSurface) {
      activeEkTag = 'EK 12.1.A.3.i · ∮ B · dA = 0 (Maxwell’s 2nd Equation)';
      activeSummary = gauss.explanation;
    } else {
      activeEkTag = 'EK 12.1.B.1.iv & 12.1.B.2 · Dipole Falloff & Compass Alignment';
      activeSummary = `At r = ${(params.probeRadiusM * 100).toFixed(0)} cm, the compass aligns with B (${probe.fieldDirDeg.toFixed(0)}°), and doubling distance cuts |B| by ~${(1 / Math.max(0.01, probe.falloffRatio2r)).toFixed(1)}× (~1/r³).`;
    }
  } else if (params.mode === 'two_dipoles_earth') {
    if (params.twoDipoleSubMode === 'two_magnets') {
      activeEkTag = 'EK 12.1.B.1.iii · Like Poles Repel, Opposite Poles Attract';
      activeSummary =
        twoMagnets.interaction === 'attract'
          ? `Facing poles ${twoMagnets.facingPolesLabel} attract with F = ${twoMagnets.forceNewtons.toFixed(2)} N; field lines link continuously across the gap.`
          : `Facing poles ${twoMagnets.facingPolesLabel} repel with F = ${twoMagnets.forceNewtons.toFixed(2)} N; opposing fields cancel to zero at the midpoint.`;
    } else {
      activeEkTag = 'EK 12.1.B.4 · Earth’s Magnetic Dipole';
      activeSummary = `At ${Math.abs(earth.latitudeDeg).toFixed(0)}°${earth.latitudeDeg >= 0 ? 'N' : 'S'}, Earth’s dipole points the compass N-pole toward Geographic North (near Earth’s internal Magnetic South) with ${earth.inclinationDipDeg.toFixed(1)}° dip.`;
    }
  } else if (params.mode === 'materials_domains') {
    activeEkTag = `EK 12.1.B.3 · ${material.spec.materialClass.toUpperCase()} Behavior`;
    activeSummary = material.behaviorDetail;
  } else {
    activeEkTag = 'EK 12.1.C.1–3 · Non-Constant Magnetic Permeability μ';
    activeSummary =
      permeability.spec.materialClass === 'vacuum'
        ? 'Free space has constant permeability μ₀ = 4π × 10⁻⁷ T·m/A regardless of field strength, temperature, or orientation.'
        : permeability.isAboveCurie
        ? `Above Curie temperature (${permeability.spec.curieTempK} K), ${permeability.spec.symbol} loses ferromagnetic domain order and μ_r collapses to ${permeability.muR.toFixed(3)}.`
        : `${permeability.spec.symbol} permeability μ = ${permeability.muR.toFixed(
            permeability.muR > 2 ? 1 : 6,
          )} μ₀ is NOT constant: it varies with field strength B₀, temperature T, and crystal orientation θ.`;
  }

  return {
    pieces,
    probe,
    gauss,
    radialCurve,
    twoMagnets,
    earth,
    material,
    permeability,
    activeEkTag,
    activeSummary,
  };
}

// ============================================================================
// AP CED SUGGESTED SKILLS DATA (3.B LAW-TO-CLAIM & 3.C JUSTIFY / REFUTE)
// ============================================================================

export interface Skill3BScenario {
  id: string;
  ekCode: string;
  prompt: string;
  lawLabel: string;
  options: Array<{ id: string; label: string; isCorrect: boolean; explanation: string }>;
  benchPreset: Partial<Mag121Params>;
}

export const SKILL_3B_SCENARIOS: Skill3BScenario[] = [
  {
    id: '3b-gauss-north',
    ekCode: '12.1.A.3.i',
    prompt:
      'A closed Gaussian box surrounds ONLY the North end of a bar magnet (cutting through the middle of the steel bar). What is the net magnetic flux ∮ B · dA through the box?',
    lawLabel: "Gauss's Law for Magnetism (∮ B · dA = 0)",
    options: [
      {
        id: 'pos',
        label: 'Positive, because North poles act like positive magnetic charges.',
        isCorrect: false,
        explanation:
          'Incorrect: magnetic monopoles do not exist. Field lines do not originate at the North end—they pass continuously through the magnet interior from S to N.',
      },
      {
        id: 'zero',
        label: 'Exactly zero, because internal S → N field lines enter the cut face.',
        isCorrect: true,
        explanation:
          'Correct! By Maxwell’s 2nd equation (∮ B · dA = 0), every field line exiting externally through the North end re-enters inside the magnet, giving Φ_out + Φ_in = 0.',
      },
      {
        id: 'neg',
        label: 'Negative, because external field lines return toward the South pole.',
        isCorrect: false,
        explanation:
          'Incorrect: external flux exits the North end (positive) while internal flux enters the cut face (equal negative), summing to zero.',
      },
    ],
    benchPreset: {
      mode: 'dipole_gauss',
      brokenPieces: 1,
      showGaussSurface: true,
      gaussPreset: 'north_pole_only',
    },
  },
  {
    id: '3b-break-magnet',
    ekCode: '12.1.B.1.ii',
    prompt:
      'A magnetized iron bar (S—N) is snapped cleanly in half at its midpoint. What magnetic poles exist on the two resulting pieces?',
    lawLabel: 'Dipole Nature of Matter (No Monopoles)',
    options: [
      {
        id: 'mono',
        label: 'One isolated South piece and one isolated North piece.',
        isCorrect: false,
        explanation:
          'Incorrect: EK 12.1.B.1.ii states no magnetic north pole is ever found in isolation from a south pole.',
      },
      {
        id: 'dipoles',
        label: 'Both halves become complete N–S magnetic dipoles.',
        isCorrect: true,
        explanation:
          'Correct! Aligned atomic magnetic dipoles remain oriented throughout both halves, creating a new North face on the left piece and South face on the right piece.',
      },
    ],
    benchPreset: {
      mode: 'dipole_gauss',
      brokenPieces: 2,
      showGaussSurface: false,
    },
  },
  {
    id: '3b-earth-compass',
    ekCode: '12.1.B.2 & 12.1.B.4',
    prompt:
      'The North-seeking end of a magnetic compass points toward Earth’s Geographic North Pole. Which magnetic pole of Earth’s internal dipole lies near Geographic North?',
    lawLabel: 'Compass Alignment & Opposite-Pole Attraction',
    options: [
      {
        id: 'mag-south',
        label: 'A Magnetic South pole lies near Earth’s Geographic North.',
        isCorrect: true,
        explanation:
          'Correct! Opposite poles attract (and external field lines enter a Magnetic South pole), so Earth’s field points northward outside Earth and enters near Geographic North.',
      },
      {
        id: 'mag-north',
        label: 'A Magnetic North pole lies near Earth’s Geographic North.',
        isCorrect: false,
        explanation:
          'Incorrect: like poles repel. If a Magnetic North pole were near Geographic North, a compass’s North tip would be repelled southward.',
      },
    ],
    benchPreset: {
      mode: 'two_dipoles_earth',
      twoDipoleSubMode: 'earth_dipole',
      earthLatitudeDeg: 45,
    },
  },
  {
    id: '3b-permeability-nonconst',
    ekCode: '12.1.C.3',
    prompt:
      'An iron core in an external field B₀ = 10 mT is heated past 1100 K (above its Curie temperature T_C = 1043 K) and driven by a stronger field. How does its magnetic permeability μ behave?',
    lawLabel: 'Material Permeability Depends on T, θ, and B_ext',
    options: [
      {
        id: 'const',
        label: 'μ stays constant because permeability is a fixed material constant like μ₀.',
        isCorrect: false,
        explanation:
          'Incorrect: only free-space vacuum permeability μ₀ is constant. EK 12.1.C.3 explicitly states matter’s permeability is NOT constant.',
      },
      {
        id: 'varies',
        label: 'μ drops sharply above T_C and decreases as domains saturate at high B₀.',
        isCorrect: true,
        explanation:
          'Correct! Thermal agitation above T_C breaks domain alignment (μ → μ₀), and magnetic saturation lowers μ = B/H at large external fields.',
      },
    ],
    benchPreset: {
      mode: 'permeability_lab',
      permMaterialId: 'ferromagnetic_iron',
      temperatureK: 1120,
      appliedB0MT: 55,
      orientationDeg: 0,
    },
  },
];

export interface Skill3CClaimCard {
  id: string;
  ekCode: string;
  studentClaim: string;
  verdict: 'support' | 'refute';
  evidenceSummary: string;
  benchPreset: Partial<Mag121Params>;
}

export const SKILL_3C_CLAIMS: Skill3CClaimCard[] = [
  {
    id: '3c-paramagnetic-trap',
    ekCode: '12.1.B.3.ii',
    studentClaim:
      '“Because aluminum is paramagnetic and its dipoles align with a strong external magnet, an aluminum rod will remain a permanent bar magnet after the external magnet is taken away.”',
    verdict: 'refute',
    evidenceSummary:
      'Refuted by EK 12.1.B.3.ii: Paramagnetic materials (Al, Ti, Mg) interact weakly with B_ext and DO NOT retain dipole alignment once the external field is removed. Only ferromagnetic materials (Fe, Ni, Co) retain permanent magnetization.',
    benchPreset: {
      mode: 'materials_domains',
      materialId: 'paramagnetic_aluminum',
      externalFieldMT: 35,
      fieldRemoved: true,
      remanenceSign: 1,
    },
  },
  {
    id: '3c-universal-diamagnetism',
    ekCode: '12.1.B.3.iii',
    studentClaim:
      '“Diamagnetism occurs in ALL materials—its electronic structure produces a weak dipole alignment opposite the external magnetic field.”',
    verdict: 'support',
    evidenceSummary:
      'Supported by EK 12.1.B.3.iii: Every material has an electronic response that opposes an applied magnetic field (μ < μ₀ in pure diamagnets like bismuth, copper, and water). In ferro/paramagnets, stronger parallel spin alignment simply masks it.',
    benchPreset: {
      mode: 'materials_domains',
      materialId: 'diamagnetic_bismuth',
      externalFieldMT: 35,
      fieldRemoved: false,
      remanenceSign: 0,
    },
  },
  {
    id: '3c-dipole-falloff',
    ekCode: '12.1.B.1.iv',
    studentClaim:
      '“Moving a compass from r = 12 cm to r = 24 cm along a bar magnet’s axis cuts the magnetic field strength in half, just like a 1/r field.”',
    verdict: 'refute',
    evidenceSummary:
      'Refuted by dipole field geometry (EK 12.1.B.1.iv): A magnetic dipole falls off much faster than 1/r or 1/r²—in the far field B ∝ 1/r³, so doubling r reduces |B| by roughly a factor of 8 (≈ 12.5% of its original strength).',
    benchPreset: {
      mode: 'dipole_gauss',
      brokenPieces: 1,
      probeRadiusM: 0.24,
      probeAngleDeg: 0,
      showGaussSurface: false,
    },
  },
  {
    id: '3c-closed-loops-inside',
    ekCode: '12.1.A.3.ii',
    studentClaim:
      '“Magnetic field lines start on a bar magnet’s North pole and end on its South pole, so inside the magnet the field points from North to South.”',
    verdict: 'refute',
    evidenceSummary:
      'Refuted by EK 12.1.A.3: Magnetic field lines never start or end—they form closed loops. Outside the magnet B points North → South, while INSIDE the magnet B continues South → North to close every loop.',
    benchPreset: {
      mode: 'dipole_gauss',
      brokenPieces: 1,
      showFieldLines: true,
      showGaussSurface: true,
      gaussPreset: 'north_pole_only',
    },
  },
];
