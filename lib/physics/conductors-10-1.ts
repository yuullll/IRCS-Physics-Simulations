/**
 * Pure physics engine for AP Physics C: Electricity & Magnetism
 * Topic 10.1: Electrostatics with Conductors (LO 10.1.A, EK 10.1.A.1–10.1.A.7)
 * Suggested Skills: 1.A, 2.C, 3.B, 3.C
 *
 * Units:
 *  - Charge Q, q: microcoulombs (μC = 10^-6 C)
 *  - Distance r, R, a, b: meters (m)
 *  - Electric Potential V: kilovolts (kV = 10^3 V)
 *  - Electric Field E: kV/m (= 10^3 N/C)
 *  - Surface Charge Density σ: μC/m² (= 10^-6 C/m²)
 *
 * Exact SI-consistent constants:
 *  k_e = 1 / (4π ε₀) = 8.9875517923 kV·m / μC
 *  ε₀  = 8.8541878128 × 10^-3 μC / (kV·m)
 *  Check: σ / ε₀ = (Q / (4π R²)) / ε₀ = Q / (4π ε₀ R²) = k_e Q / R²  [kV/m]
 */

export const KE_KV_M_PER_UC = 8.9875517923;
export const EPS0_UC_PER_KV_M = 1 / (4 * Math.PI * KE_KV_M_PER_UC); // 0.0088541878 μC/(kV·m)

export type Conductors101Mode =
  | 'equilibrium_relaxation'
  | 'curvature_density'
  | 'external_polarization'
  | 'faraday_shielding';

export type CurvatureSubMode = 'pear_conductor' | 'connected_spheres';
export type PolarGeometry = 'sphere' | 'slab';

export interface Conductors101Params {
  mode: Conductors101Mode;

  // Mode 1: Surface Equilibrium & Relaxation (10.1.A.1–5)
  eqChargeMicroC: number; // -10 to +10 μC
  eqRadiusM: number; // 0.45 to 1.15 m
  eqRelaxationPct: number; // 0 to 100% (time-lapse of ~10^-18 s relaxation)
  eqProbeRM: number; // 0.0 to 2.2 m
  eqCutaway: boolean;

  // Mode 2: Curvature Density & Connected Spheres (10.1.A.3.ii–iii, 10.1.A.5, 2.C)
  curvSubMode: CurvatureSubMode;
  curvTotalQMicroC: number; // -12 to +12 μC (nonzero preferred)
  curvSharpness: number; // 1.5 to 5.0 (R_blunt / R_tip ratio for pear)
  curvR1M: number; // 0.25 to 0.90 m (Sphere 1)
  curvR2M: number; // 0.25 to 0.90 m (Sphere 2)
  curvWireConnected: boolean; // toggle connecting wire between spheres

  // Mode 3: Polarization in External Field (10.1.A.5, 10.1.A.6)
  polarGeometry: PolarGeometry;
  polarExtFieldKVPerM: number; // -12 to +12 kV/m
  polarNetQMicroC: number; // -6 to +6 μC
  polarRadiusM: number; // 0.55 to 1.00 m
  polarShowDecomp: boolean; // show E_ext + E_ind = 0 vector cancellation inside

  // Mode 4: Faraday Cage & Hollow Shell Shielding (10.1.A.4, 10.1.A.7)
  shieldInnerRM: number; // 0.48 to 0.75 m
  shieldOuterRM: number; // 0.92 to 1.20 m
  shieldCavityQMicroC: number; // -6 to +6 μC
  shieldShellQMicroC: number; // -6 to +6 μC
  shieldExtFieldKVPerM: number; // 0 to 12 kV/m
  shieldProbeRM: number; // 0.15 to 2.15 m

  // Shared 3D Visual Overlays
  showFieldVectors: boolean;
  showEquipotentials: boolean;
  showChargeCarriers: boolean;
  showGaussianShell: boolean;
}

export const DEFAULT_CONDUCTORS101_PARAMS: Conductors101Params = {
  mode: 'equilibrium_relaxation',

  eqChargeMicroC: 6.0,
  eqRadiusM: 0.85,
  eqRelaxationPct: 100,
  eqProbeRM: 1.25,
  eqCutaway: true,

  curvSubMode: 'pear_conductor',
  curvTotalQMicroC: 8.0,
  curvSharpness: 3.4,
  curvR1M: 0.35,
  curvR2M: 0.75,
  curvWireConnected: true,

  polarGeometry: 'sphere',
  polarExtFieldKVPerM: 8.0,
  polarNetQMicroC: 0.0,
  polarRadiusM: 0.78,
  polarShowDecomp: true,

  shieldInnerRM: 0.58,
  shieldOuterRM: 1.05,
  shieldCavityQMicroC: 3.0,
  shieldShellQMicroC: 2.0,
  shieldExtFieldKVPerM: 8.0,
  shieldProbeRM: 0.82,

  showFieldVectors: true,
  showEquipotentials: true,
  showChargeCarriers: true,
  showGaussianShell: false,
};

export interface ProfileSample101 {
  xM: number; // radial r (m) or axial position
  eMagKVPerM: number; // |E| or signed E_r
  eSignedKVPerM: number;
  vKV: number;
  region: 'interior' | 'metal' | 'cavity' | 'exterior';
}

export interface EquilibriumResult {
  chargeMicroC: number;
  radiusM: number;
  relaxationFrac: number; // 0..1
  isEquilibrium: boolean;
  carrierDescription: string;
  surfaceAreaM2: number;
  surfaceSigmaMicroCPerM2: number;
  surfaceFieldKVPerM: number; // E(R+) = σ / ε₀
  surfacePotentialKV: number; // V_0 = k Q / R
  interiorChargeMicroC: number; // 0 at equilibrium, decays during relaxation time-lapse
  surfaceChargeMicroC: number;
  probeRM: number;
  probeRegion: 'interior' | 'surface' | 'exterior';
  probeEKVPerM: number;
  probeVKV: number;
  probeQEncMicroC: number;
  profile: ProfileSample101[];
}

export interface CurvatureResult {
  subMode: CurvatureSubMode;
  totalQMicroC: number;
  // Pear conductor metrics (left blunt end vs right sharp tip)
  bluntRadiusM: number;
  tipRadiusM: number;
  curvatureRatio: number; // R_blunt / R_tip
  bluntSigmaMicroCPerM2: number;
  tipSigmaMicroCPerM2: number;
  bluntEKVPerM: number;
  tipEKVPerM: number;
  pearPotentialKV: number; // Equipotential: V_tip === V_blunt
  sigmaRatioTipToBlunt: number;
  fieldRatioTipToBlunt: number;
  // Connected spheres metrics (Sphere 1 vs Sphere 2)
  r1M: number;
  r2M: number;
  wireConnected: boolean;
  q1MicroC: number;
  q2MicroC: number;
  v1KV: number;
  v2KV: number;
  sigma1MicroCPerM2: number;
  sigma2MicroCPerM2: number;
  e1KVPerM: number;
  e2KVPerM: number;
  ratioQ1ToQ2: number;
  ratioSigma1ToSigma2: number;
  ratioE1ToE2: number;
  ratioV1ToV2: number;
  // Angular profile for 1.A chart (0° = right tip, 180° = left blunt end)
  angularSamples: Array<{
    angleDeg: number;
    sigmaMicroCPerM2: number;
    ePerpKVPerM: number;
    vKV: number;
  }>;
}

export interface PolarizationResult {
  geometry: PolarGeometry;
  eExtKVPerM: number;
  eIndInsideKVPerM: number; // strictly -eExtKVPerM
  eNetInsideKVPerM: number; // strictly 0 inside conductor
  netQMicroC: number;
  radiusM: number;
  conductorPotentialKV: number;
  maxInducedSigmaMicroCPerM2: number; // 3 ε₀ |E_ext| for sphere, ε₀ |E_ext| for slab
  netInducedChargeMicroC: number; // strictly 0
  leftFaceSigmaMicroCPerM2: number; // at θ = 180° (-x face)
  rightFaceSigmaMicroCPerM2: number; // at θ = 0° (+x face)
  eLeftOuterKVPerM: number; // |σ_left| / ε₀
  eRightOuterKVPerM: number; // |σ_right| / ε₀
  axialProfile: ProfileSample101[];
}

export interface FaradayShieldResult {
  innerRM: number;
  outerRM: number;
  cavityQMicroC: number;
  shellNetQMicroC: number;
  qInnerWallMicroC: number; // strictly -cavityQMicroC
  qOuterWallMicroC: number; // strictly shellNetQMicroC + cavityQMicroC
  sigmaInnerMicroCPerM2: number;
  sigmaOuterAvgMicroCPerM2: number;
  extFieldKVPerM: number;
  cavityFieldFromExternalKVPerM: number; // strictly 0 (shielded!)
  metalWallFieldKVPerM: number; // strictly 0 (10.1.A.4)
  shellPotentialKV: number; // V(a <= r <= b) = k * qOuter / b
  probeRM: number;
  probeRegion: 'cavity' | 'metal' | 'exterior';
  probeQEncMicroC: number;
  probeEKVPerM: number;
  probeVKV: number;
  shieldingFactorPct: number; // 100% for ideal closed conductor
  profile: ProfileSample101[];
}

export interface ComparisonRow101 {
  quantity: string;
  symbol: string;
  locALabel: string;
  locAValue: string;
  locBLabel: string;
  locBValue: string;
  relation: string;
  lawNote: string;
}

export interface LawChallenge101 {
  id: string;
  prompt: string;
  principleTag: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
  presetPatch: Partial<Conductors101Params>;
}

export interface ClaimCard101 {
  id: string;
  ekTag: string;
  statement: string;
  verdict: 'TRUE' | 'FALSE';
  evidence: string;
  presetPatch: Partial<Conductors101Params>;
}

export interface Conductors101Evaluation {
  equilibrium: EquilibriumResult;
  curvature: CurvatureResult;
  polarization: PolarizationResult;
  shielding: FaradayShieldResult;
  // Active-mode top KPI readouts
  kpiInteriorEKVPerM: number;
  kpiSurfaceEKVPerM: number;
  kpiPotentialKV: number;
  kpiSurfaceSigma: number;
  // Skill 2.C comparison matrix tailored to active mode
  comparisonHeading: string;
  comparisonRows: ComparisonRow101[];
  // Contextual 1-line insight
  insight: string;
}

export function clamp101(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function evaluateEquilibriumMode(p: Conductors101Params): EquilibriumResult {
  const Q = p.eqChargeMicroC;
  const R = clamp101(p.eqRadiusM, 0.35, 1.4);
  const relax = clamp101(p.eqRelaxationPct, 0, 100) / 100;
  const isEquilibrium = relax >= 0.995;

  // During slow-motion time-lapse (relax < 1), interior fraction (1 - relax)^1.8 is still migrating outward
  const interiorFrac = isEquilibrium ? 0 : Math.pow(1 - relax, 1.8);
  const interiorQ = isEquilibrium || Math.abs(Q * interiorFrac) < 1e-12 ? 0 : Q * interiorFrac;
  const surfaceQ = Q - interiorQ;

  const surfaceArea = 4 * Math.PI * R * R;
  const sigma = surfaceQ / surfaceArea;
  // At r = R+, total enclosed charge is always Q (surfaceQ + interiorQ)
  const eSurf = (KE_KV_M_PER_UC * Math.abs(Q)) / (R * R);
  const vSurf = (KE_KV_M_PER_UC * Q) / R;

  // Helper for E(r) and V(r) at arbitrary radius r
  const evalAtR = (r: number): { e: number; v: number; qEnc: number; region: 'interior' | 'surface' | 'exterior' } => {
    if (r < R - 0.015) {
      // Uniformly distributed remaining transient interior charge inside sphere of radius R
      const qEncRaw = interiorQ * Math.pow(r / R, 3);
      const qEnc = Math.abs(qEncRaw) < 1e-12 ? 0 : qEncRaw;
      const eRaw = r < 1e-4 ? 0 : (KE_KV_M_PER_UC * qEnc) / (r * r);
      const e = Math.abs(eRaw) < 1e-12 ? 0 : eRaw;
      // Potential inside a uniformly charged interior component + constant shell surface component
      const vInteriorExtra = (KE_KV_M_PER_UC * interiorQ / (2 * R)) * (1 - (r * r) / (R * R));
      const v = vSurf + vInteriorExtra;
      return { e, v, qEnc, region: 'interior' };
    }
    if (Math.abs(r - R) <= 0.015) {
      return { e: (KE_KV_M_PER_UC * Q) / (R * R), v: vSurf, qEnc: Q, region: 'surface' };
    }
    const e = (KE_KV_M_PER_UC * Q) / (r * r);
    const v = (KE_KV_M_PER_UC * Q) / r;
    return { e, v, qEnc: Q, region: 'exterior' };
  };

  const probe = evalAtR(clamp101(p.eqProbeRM, 0, 2.4));

  const profile: ProfileSample101[] = [];
  const N = 48;
  const rMax = 2.4;
  for (let i = 0; i <= N; i++) {
    const r = (i / N) * rMax;
    const sample = evalAtR(r);
    profile.push({
      xM: r,
      eMagKVPerM: Math.abs(sample.e),
      eSignedKVPerM: sample.e,
      vKV: sample.v,
      region: sample.region === 'interior' ? 'interior' : 'exterior',
    });
  }

  let carrierDescription = 'Neutral ideal conductor (balanced protons and free electrons)';
  if (Q < -0.05) {
    carrierDescription = isEquilibrium
      ? 'Negative net charge: excess free electrons reside exclusively on the outer surface (10.1.A.2.i).'
      : 'Transient migration: mutual repulsion pushes excess electrons radially to the surface (~10⁻¹⁸ s in real metals).';
  } else if (Q > 0.05) {
    carrierDescription = isEquilibrium
      ? 'Positive net charge: electron-deficient surface modeled as positive charge carriers on the outer boundary (10.1.A.2.ii).'
      : 'Transient migration: electrons shift inward, leaving a positive electron deficiency on the outer surface.';
  }

  return {
    chargeMicroC: Q,
    radiusM: R,
    relaxationFrac: relax,
    isEquilibrium,
    carrierDescription,
    surfaceAreaM2: surfaceArea,
    surfaceSigmaMicroCPerM2: sigma,
    surfaceFieldKVPerM: eSurf,
    surfacePotentialKV: vSurf,
    interiorChargeMicroC: interiorQ,
    surfaceChargeMicroC: surfaceQ,
    probeRM: clamp101(p.eqProbeRM, 0, 2.4),
    probeRegion: probe.region,
    probeEKVPerM: probe.e,
    probeVKV: probe.v,
    probeQEncMicroC: probe.qEnc,
    profile,
  };
}

export function evaluateCurvatureMode(p: Conductors101Params): CurvatureResult {
  const Q = p.curvTotalQMicroC;
  const sharpness = clamp101(p.curvSharpness, 1.2, 5.5);

  // Pear conductor modeled as an equipotential asymmetric conductor with blunt end R_blunt = 0.72 m
  // and sharp tip R_tip = R_blunt / sharpness.
  // Surface charge density scales inversely with local radius of curvature: σ(θ) ∝ 1 / R_local(θ)
  const rBlunt = 0.72;
  const rTip = rBlunt / sharpness;
  const rEff = Math.sqrt(rBlunt * rTip);
  const pearV = (KE_KV_M_PER_UC * Q) / rEff;

  // Approximate surface area of pear conductor for physically consistent average σ
  const avgArea = 4 * Math.PI * rEff * rEff * 1.12;
  const avgSigma = Q / avgArea;
  // Normalize angular distribution w(θ) so weighted average equals 1 and w(0°)/w(180°) = sharpness
  const weightAtAngle = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    // cos(0) = +1 at sharp tip, cos(180) = -1 at blunt end
    const t = 0.5 * (1 + Math.cos(rad)); // 1 at tip, 0 at blunt
    // Smooth power curve emphasizing concentration near sharp point
    return 1 + (sharpness - 1) * Math.pow(t, 1.85);
  };
  let weightSum = 0;
  const numAng = 36;
  for (let i = 0; i <= numAng; i++) {
    weightSum += weightAtAngle((i / numAng) * 180);
  }
  const meanWeight = weightSum / (numAng + 1);

  const bluntSigma = avgSigma * (weightAtAngle(180) / meanWeight);
  const tipSigma = avgSigma * (weightAtAngle(0) / meanWeight);
  const bluntE = Math.abs(bluntSigma) / EPS0_UC_PER_KV_M;
  const tipE = Math.abs(tipSigma) / EPS0_UC_PER_KV_M;

  // Connected spheres: R1 and R2 sharing Q_tot
  const r1 = clamp101(p.curvR1M, 0.2, 1.1);
  const r2 = clamp101(p.curvR2M, 0.2, 1.1);
  let q1: number;
  let q2: number;
  if (p.curvWireConnected) {
    // Equipotential: k q1 / R1 = k q2 / R2 => q1 / q2 = R1 / R2
    q1 = Q * (r1 / (r1 + r2));
    q2 = Q * (r2 / (r1 + r2));
  } else {
    // Disconnected equal split for contrast (NOT equipotential unless R1 = R2!)
    q1 = Q * 0.5;
    q2 = Q * 0.5;
  }

  const v1 = (KE_KV_M_PER_UC * q1) / r1;
  const v2 = (KE_KV_M_PER_UC * q2) / r2;
  const sigma1 = q1 / (4 * Math.PI * r1 * r1);
  const sigma2 = q2 / (4 * Math.PI * r2 * r2);
  const e1 = Math.abs(sigma1) / EPS0_UC_PER_KV_M; // exact k|q1|/r1²
  const e2 = Math.abs(sigma2) / EPS0_UC_PER_KV_M; // exact k|q2|/r2²

  const angularSamples: CurvatureResult['angularSamples'] = [];
  for (let i = 0; i <= 24; i++) {
    const angleDeg = (i / 24) * 180;
    const s = avgSigma * (weightAtAngle(angleDeg) / meanWeight);
    angularSamples.push({
      angleDeg,
      sigmaMicroCPerM2: s,
      ePerpKVPerM: Math.abs(s) / EPS0_UC_PER_KV_M,
      vKV: pearV,
    });
  }

  return {
    subMode: p.curvSubMode,
    totalQMicroC: Q,
    bluntRadiusM: rBlunt,
    tipRadiusM: rTip,
    curvatureRatio: sharpness,
    bluntSigmaMicroCPerM2: bluntSigma,
    tipSigmaMicroCPerM2: tipSigma,
    bluntEKVPerM: bluntE,
    tipEKVPerM: tipE,
    pearPotentialKV: pearV,
    sigmaRatioTipToBlunt: Math.abs(bluntSigma) > 1e-9 ? Math.abs(tipSigma / bluntSigma) : sharpness,
    fieldRatioTipToBlunt: bluntE > 1e-9 ? tipE / bluntE : sharpness,
    r1M: r1,
    r2M: r2,
    wireConnected: p.curvWireConnected,
    q1MicroC: q1,
    q2MicroC: q2,
    v1KV: v1,
    v2KV: v2,
    sigma1MicroCPerM2: sigma1,
    sigma2MicroCPerM2: sigma2,
    e1KVPerM: e1,
    e2KVPerM: e2,
    ratioQ1ToQ2: Math.abs(q2) > 1e-9 ? q1 / q2 : r1 / r2,
    ratioSigma1ToSigma2: Math.abs(sigma2) > 1e-9 ? sigma1 / sigma2 : r2 / r1,
    ratioE1ToE2: e2 > 1e-9 ? e1 / e2 : r2 / r1,
    ratioV1ToV2: Math.abs(v2) > 1e-9 ? v1 / v2 : 1,
    angularSamples,
  };
}

export function evaluatePolarizationMode(p: Conductors101Params): PolarizationResult {
  const eExt = p.polarExtFieldKVPerM;
  const Q = p.polarNetQMicroC;
  const R = clamp101(p.polarRadiusM, 0.45, 1.15);

  // Inside any ideal conductor in equilibrium: E_ind = -E_ext so E_net = 0
  const eIndInside = -eExt;
  const eNetInside = 0;

  // Exact analytical induced surface charge density:
  // Conducting sphere in uniform E_ext: σ_ind(θ) = 3 ε₀ E_ext cos(θ)
  // Wide conducting slab perpendicular to E_ext: σ_ind = ± ε₀ E_ext
  const geomFactor = p.polarGeometry === 'sphere' ? 3.0 : 1.0;
  const maxInducedSigma = geomFactor * EPS0_UC_PER_KV_M * Math.abs(eExt);
  const uniformSigma = Q / (4 * Math.PI * R * R);

  // At +x (θ = 0°): σ_right = uniformSigma + geomFactor * ε₀ * E_ext
  // At -x (θ = 180°): σ_left  = uniformSigma - geomFactor * ε₀ * E_ext
  const rightSigma = uniformSigma + geomFactor * EPS0_UC_PER_KV_M * eExt;
  const leftSigma = uniformSigma - geomFactor * EPS0_UC_PER_KV_M * eExt;

  const eRightOuter = Math.abs(rightSigma) / EPS0_UC_PER_KV_M;
  const eLeftOuter = Math.abs(leftSigma) / EPS0_UC_PER_KV_M;
  const conductorV = (KE_KV_M_PER_UC * Q) / R; // center at x=0 has V_ext = 0

  // Axial profile along x from -2.2 m to +2.2 m
  const axialProfile: ProfileSample101[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const x = -2.2 + (i / N) * 4.4;
    const absX = Math.abs(x);
    if (absX < R) {
      axialProfile.push({
        xM: x,
        eMagKVPerM: 0,
        eSignedKVPerM: 0,
        vKV: conductorV,
        region: 'interior',
      });
    } else {
      let eX: number;
      let vX: number;
      if (p.polarGeometry === 'sphere') {
        // Exact grounded/charged conducting sphere in uniform E_ext along +x:
        // V(x) = -E_ext * x * (1 - R^3 / |x|^3) + k Q / |x|
        // E_x(x) = E_ext * (1 + 2 R^3 / |x|^3) + k Q * sign(x) / x^2
        const r3 = R * R * R;
        const x3 = absX * absX * absX;
        eX = eExt * (1 + (2 * r3) / x3) + (KE_KV_M_PER_UC * Q * Math.sign(x)) / (absX * absX);
        vX = -eExt * x * (1 - r3 / x3) + (KE_KV_M_PER_UC * Q) / absX;
      } else {
        // Infinite conducting slab of half-thickness R: V = const inside, outside E_x = E_ext ± σ_net/2ε₀
        const shift = x > 0 ? x - R : x + R;
        const eNetShift = (KE_KV_M_PER_UC * Q * Math.sign(x)) / (R * R) * 0.5;
        eX = eExt + eNetShift;
        vX = conductorV - eX * shift;
      }
      axialProfile.push({
        xM: x,
        eMagKVPerM: Math.abs(eX),
        eSignedKVPerM: eX,
        vKV: vX,
        region: 'exterior',
      });
    }
  }

  return {
    geometry: p.polarGeometry,
    eExtKVPerM: eExt,
    eIndInsideKVPerM: eIndInside,
    eNetInsideKVPerM: eNetInside,
    netQMicroC: Q,
    radiusM: R,
    conductorPotentialKV: conductorV,
    maxInducedSigmaMicroCPerM2: maxInducedSigma,
    netInducedChargeMicroC: 0,
    leftFaceSigmaMicroCPerM2: leftSigma,
    rightFaceSigmaMicroCPerM2: rightSigma,
    eLeftOuterKVPerM: eLeftOuter,
    eRightOuterKVPerM: eRightOuter,
    axialProfile,
  };
}

export function evaluateFaradayShieldMode(p: Conductors101Params): FaradayShieldResult {
  const a = clamp101(p.shieldInnerRM, 0.4, 0.8);
  const b = clamp101(Math.max(p.shieldOuterRM, a + 0.22), 0.72, 1.3);
  const qCav = p.shieldCavityQMicroC;
  const qShell = p.shieldShellQMicroC;
  const eExt = clamp101(p.shieldExtFieldKVPerM, 0, 14);

  // Gauss's Law inside the conducting shell wall (a < r < b): E = 0 => q_enc = qCav + qInner = 0
  const qInner = -qCav;
  // Conservation of charge on conducting shell: qInner + qOuter = qShell
  const qOuter = qShell + qCav;

  const sigmaInner = qInner / (4 * Math.PI * a * a);
  const sigmaOuterAvg = qOuter / (4 * Math.PI * b * b);

  // Potential of conducting shell (V(∞) = 0 reference, radial component):
  // V(b) = k * qOuter / b, constant across metal wall a <= r <= b
  const vShell = (KE_KV_M_PER_UC * qOuter) / b;

  const evalRadial = (r: number): { e: number; v: number; qEnc: number; region: 'cavity' | 'metal' | 'exterior' } => {
    const safeR = Math.max(0.14, r);
    if (r < a) {
      // Cavity region: external field is 100% shielded! Only qCav contributes.
      const e = (KE_KV_M_PER_UC * qCav) / (safeR * safeR);
      const v = vShell + KE_KV_M_PER_UC * qCav * (1 / safeR - 1 / a);
      return { e, v, qEnc: qCav, region: 'cavity' };
    }
    if (r <= b) {
      // Conducting metal wall: strictly E = 0, q_enc = qCav + qInner = 0, V = vShell
      return { e: 0, v: vShell, qEnc: 0, region: 'metal' };
    }
    // Exterior r > b: radial monopole field from qOuter + external field along +x
    const eMono = (KE_KV_M_PER_UC * qOuter) / (safeR * safeR);
    // Along +x axis outside spherical shell: E_total = E_mono + E_ext*(1 + 2 b^3/r^3)
    const ePolar = eExt * (1 + (2 * b * b * b) / (safeR * safeR * safeR));
    const e = eMono + ePolar;
    const v = (KE_KV_M_PER_UC * qOuter) / safeR;
    return { e, v, qEnc: qOuter, region: 'exterior' };
  };

  const probeRM = clamp101(p.shieldProbeRM, 0.16, 2.2);
  const probe = evalRadial(probeRM);

  const profile: ProfileSample101[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const r = 0.16 + (i / N) * 2.04;
    const s = evalRadial(r);
    profile.push({
      xM: r,
      eMagKVPerM: Math.abs(s.e),
      eSignedKVPerM: s.e,
      vKV: s.v,
      region: s.region,
    });
  }

  return {
    innerRM: a,
    outerRM: b,
    cavityQMicroC: qCav,
    shellNetQMicroC: qShell,
    qInnerWallMicroC: qInner,
    qOuterWallMicroC: qOuter,
    sigmaInnerMicroCPerM2: sigmaInner,
    sigmaOuterAvgMicroCPerM2: sigmaOuterAvg,
    extFieldKVPerM: eExt,
    cavityFieldFromExternalKVPerM: 0,
    metalWallFieldKVPerM: 0,
    shellPotentialKV: vShell,
    probeRM,
    probeRegion: probe.region,
    probeQEncMicroC: probe.qEnc,
    probeEKVPerM: probe.e,
    probeVKV: probe.v,
    shieldingFactorPct: 100,
    profile,
  };
}

export const LAW_CHALLENGES_101: LawChallenge101[] = [
  {
    id: 'law-connected-spheres',
    principleTag: '10.1.A.3.ii–iii · Equipotential Spheres',
    prompt:
      'Two conducting spheres of radii R₁ = R and R₂ = 2R are connected by a long thin wire and given positive net charge +Q. How do their surface electric fields E₁ and E₂ compare?',
    options: [
      'E₁ = 2 E₂ (smaller sphere has twice the surface field)',
      'E₁ = E₂ (connected spheres must have identical fields)',
      'E₁ = ½ E₂ (larger sphere holds twice the charge so twice the field)',
    ],
    correctIndex: 0,
    explanation:
      'Connected conductors form one equipotential: V₁ = V₂ ⇒ kq₁/R = kq₂/(2R) ⇒ q₂ = 2q₁. Yet E = kq/R² = V/R, so E₁/E₂ = R₂/R₁ = 2. Higher curvature concentrates σ and E!',
    presetPatch: {
      mode: 'curvature_density',
      curvSubMode: 'connected_spheres',
      curvR1M: 0.35,
      curvR2M: 0.7,
      curvTotalQMicroC: 9.0,
      curvWireConnected: true,
    },
  },
  {
    id: 'law-interior-potential',
    principleTag: '10.1.A.3.ii & 10.1.A.4 · E = 0 vs. V',
    prompt:
      'A solid conducting sphere of radius R carries +6.0 μC in electrostatic equilibrium. Inside the metal at r = R/2, what are the electric field E and electric potential V (with V(∞) = 0)?',
    options: [
      'E = 0 and V = 0',
      'E = 0 and V = kQ / R (same constant potential as the surface)',
      'E = kQ / (2R²) and V = kQ / (R/2)',
    ],
    correctIndex: 1,
    explanation:
      'Because E = −dV/dr = 0 everywhere inside the conductor, ΔV = 0 from the surface to the center. Thus V(r ≤ R) stays constant at V(R) = kQ/R ≠ 0!',
    presetPatch: {
      mode: 'equilibrium_relaxation',
      eqChargeMicroC: 6.0,
      eqRadiusM: 0.85,
      eqRelaxationPct: 100,
      eqProbeRM: 0.42,
    },
  },
  {
    id: 'law-polarized-conductor',
    principleTag: '10.1.A.6 · Polarization & Equipotential',
    prompt:
      'A neutral solid conducting sphere is placed in a uniform rightward external field E_ext = +8 kV/m. Which statement correctly describes the induced field E_ind inside the sphere?',
    options: [
      'E_ind = 0 because the sphere has zero net charge',
      'E_ind points rightward to reinforce E_ext inside the metal',
      'E_ind = −8 kV/m leftward, canceling E_ext so E_net = 0 inside',
    ],
    correctIndex: 2,
    explanation:
      'Free electrons shift leftward against E_ext, creating −σ on the left and +σ on the right. This produces E_ind = −E_ext inside so E_net = 0 and the sphere remains an equipotential.',
    presetPatch: {
      mode: 'external_polarization',
      polarGeometry: 'sphere',
      polarExtFieldKVPerM: 8.0,
      polarNetQMicroC: 0.0,
      polarShowDecomp: true,
    },
  },
  {
    id: 'law-faraday-cavity',
    principleTag: '10.1.A.4 & 10.1.A.7 · Hollow Shell Gauss’s Law',
    prompt:
      'A point charge q_cav = +3.0 μC is placed at the center of a hollow conducting shell carrying net charge Q_shell = +2.0 μC. What charges reside on the inner and outer surfaces of the shell?',
    options: [
      'q_inner = 0 μC and q_outer = +2.0 μC',
      'q_inner = −3.0 μC and q_outer = +5.0 μC',
      'q_inner = −2.0 μC and q_outer = +4.0 μC',
    ],
    correctIndex: 1,
    explanation:
      'A Gaussian sphere inside the metal wall (a < r < b) has E = 0, so q_enc = q_cav + q_inner = 0 ⇒ q_inner = −3.0 μC. Charge conservation gives q_outer = Q_shell − q_inner = +5.0 μC.',
    presetPatch: {
      mode: 'faraday_shielding',
      shieldCavityQMicroC: 3.0,
      shieldShellQMicroC: 2.0,
      shieldExtFieldKVPerM: 0.0,
      shieldProbeRM: 0.82,
    },
  },
];

export const CLAIM_CARDS_101: ClaimCard101[] = [
  {
    id: 'claim-10-1-negative-surface',
    ekTag: '10.1.A.2.i–ii · Carrier Sign & Surface',
    statement:
      'In a positively charged solid metal conductor in equilibrium, excess protons migrate outward to sit on the outer surface.',
    verdict: 'FALSE',
    evidence:
      'Protons remain bound in the metal lattice. Free electrons move inward toward the bulk, leaving the outer surface deficient in electrons—which we model as positive surface charge (10.1.A.2.ii).',
    presetPatch: {
      mode: 'equilibrium_relaxation',
      eqChargeMicroC: 6.0,
      eqRelaxationPct: 100,
      eqProbeRM: 0.4,
    },
  },
  {
    id: 'claim-10-1-sharp-tip-potential',
    ekTag: '10.1.A.3.ii–iii · Sharp Points vs. Potential',
    statement:
      'Because surface charge density σ is much higher at the sharp tip of a pear-shaped conductor than at its blunt end, the sharp tip must be at a higher electric potential V.',
    verdict: 'FALSE',
    evidence:
      'Every point on a conductor in electrostatic equilibrium has the EXACT same electric potential (V_tip = V_blunt). If V differed, free electrons would flow along the surface until ΔV = 0!',
    presetPatch: {
      mode: 'curvature_density',
      curvSubMode: 'pear_conductor',
      curvTotalQMicroC: 8.0,
      curvSharpness: 4.2,
    },
  },
  {
    id: 'claim-10-1-perp-field',
    ekTag: '10.1.A.5 · Perpendicular Surface Field',
    statement:
      'At electrostatic equilibrium, the electric field just outside any conductor surface cannot have a nonzero component tangent to the surface.',
    verdict: 'TRUE',
    evidence:
      'A tangential field E∥ ≠ 0 would exert force F∥ = qE∥ on free surface electrons and drive surface currents, violating electrostatic equilibrium. Therefore E is strictly perpendicular to the surface.',
    presetPatch: {
      mode: 'external_polarization',
      polarGeometry: 'sphere',
      polarExtFieldKVPerM: 9.0,
      polarNetQMicroC: 0.0,
    },
  },
  {
    id: 'claim-10-1-faraday-external',
    ekTag: '10.1.A.7 · Faraday Electrostatic Shielding',
    statement:
      'If a hollow uncharged conducting shell contains no interior charge, turning on a strong external electric field E_ext still produces zero electric field everywhere inside the empty cavity.',
    verdict: 'TRUE',
    evidence:
      'Free electrons on the outer surface redistribute to cancel E_ext completely inside the closed conducting boundary, making both the metal wall and the enclosed cavity field-free (E = 0).',
    presetPatch: {
      mode: 'faraday_shielding',
      shieldCavityQMicroC: 0.0,
      shieldShellQMicroC: 0.0,
      shieldExtFieldKVPerM: 12.0,
      shieldProbeRM: 0.3,
    },
  },
  {
    id: 'claim-10-1-cavity-not-shielded-outward',
    ekTag: '10.1.A.4 & 10.1.A.7 · Interior Charge Leaks Outward',
    statement:
      'Placing a positive charge +q inside an ungrounded neutral hollow conducting shell produces zero electric field outside the shell because conductors block all electric fields.',
    verdict: 'FALSE',
    evidence:
      'Electrostatic shielding blocks EXTERNAL fields from entering the cavity, not internal charges from signaling outward! By charge conservation, q_inner = −q forces q_outer = +q on the outer surface, creating E_out = kq/r².',
    presetPatch: {
      mode: 'faraday_shielding',
      shieldCavityQMicroC: 4.0,
      shieldShellQMicroC: 0.0,
      shieldExtFieldKVPerM: 0.0,
      shieldProbeRM: 1.55,
    },
  },
];

export function evaluateConductors101(params: Conductors101Params): Conductors101Evaluation {
  const equilibrium = evaluateEquilibriumMode(params);
  const curvature = evaluateCurvatureMode(params);
  const polarization = evaluatePolarizationMode(params);
  const shielding = evaluateFaradayShieldMode(params);

  let kpiInteriorEKVPerM = 0;
  let kpiSurfaceEKVPerM = 0;
  let kpiPotentialKV = 0;
  let kpiSurfaceSigma = 0;
  let comparisonHeading = '';
  let comparisonRows: ComparisonRow101[] = [];
  let insight = '';

  if (params.mode === 'equilibrium_relaxation') {
    kpiInteriorEKVPerM = equilibrium.isEquilibrium
      ? 0
      : Math.abs(
          (KE_KV_M_PER_UC * equilibrium.interiorChargeMicroC) /
            (equilibrium.radiusM * equilibrium.radiusM),
        );
    kpiSurfaceEKVPerM = equilibrium.surfaceFieldKVPerM;
    kpiPotentialKV = equilibrium.surfacePotentialKV;
    kpiSurfaceSigma = equilibrium.surfaceSigmaMicroCPerM2;

    comparisonHeading = 'Interior (r = 0.5R) vs. Just Outside Surface (r = R⁺)';
    const rHalf = equilibrium.radiusM * 0.5;
    const qEncHalf = equilibrium.interiorChargeMicroC * 0.125;
    const eHalf = (KE_KV_M_PER_UC * qEncHalf) / (rHalf * rHalf);
    const vHalf =
      equilibrium.surfacePotentialKV +
      ((KE_KV_M_PER_UC * equilibrium.interiorChargeMicroC) / (2 * equilibrium.radiusM)) * 0.75;

    comparisonRows = [
      {
        quantity: 'Electric Field |E|',
        symbol: '|E|',
        locALabel: 'Interior (r = 0.5R)',
        locAValue: `${Math.abs(eHalf).toFixed(2)} kV/m`,
        locBLabel: 'Surface (r = R⁺)',
        locBValue: `${equilibrium.surfaceFieldKVPerM.toFixed(2)} kV/m`,
        relation: equilibrium.isEquilibrium ? 'E_in = 0 < E_surf' : 'Relaxing → 0',
        lawNote: '10.1.A.4: E = 0 inside; E(R⁺) = σ/ε₀ ⊥ surface',
      },
      {
        quantity: 'Electric Potential V',
        symbol: 'V',
        locALabel: 'Interior (r = 0.5R)',
        locAValue: `${vHalf >= 0 ? '+' : ''}${vHalf.toFixed(1)} kV`,
        locBLabel: 'Surface (r = R)',
        locBValue: `${equilibrium.surfacePotentialKV >= 0 ? '+' : ''}${equilibrium.surfacePotentialKV.toFixed(1)} kV`,
        relation: equilibrium.isEquilibrium ? 'V_in = V_surf' : 'Equalizing',
        lawNote: '10.1.A.3.ii: Entire conductor is one equipotential',
      },
      {
        quantity: 'Enclosed Charge q_enc',
        symbol: 'q_enc',
        locALabel: 'Interior (r < R)',
        locAValue: `${qEncHalf.toFixed(2)} μC`,
        locBLabel: 'Just Outside (r > R)',
        locBValue: `${equilibrium.chargeMicroC.toFixed(2)} μC`,
        relation: equilibrium.isEquilibrium ? '100% on Surface' : `${(equilibrium.relaxationFrac * 100).toFixed(0)}% Settled`,
        lawNote: '10.1.A.2: Mutual repulsion drives all excess charge to surface',
      },
    ];

    insight = equilibrium.isEquilibrium
      ? `Equilibrium reached (~10⁻¹⁸ s in real metals): E_in = 0 kV/m, V = ${equilibrium.surfacePotentialKV >= 0 ? '+' : ''}${equilibrium.surfacePotentialKV.toFixed(1)} kV everywhere inside/on the conductor, and E(R⁺) = σ/ε₀ = ${equilibrium.surfaceFieldKVPerM.toFixed(1)} kV/m ⊥ surface.`
      : `Time-lapse (${params.eqRelaxationPct.toFixed(0)}%): mutual repulsion drives ${(equilibrium.relaxationFrac * 100).toFixed(0)}% of excess charge outward toward the surface until interior E vanishes.`;
  } else if (params.mode === 'curvature_density') {
    kpiInteriorEKVPerM = 0;
    if (params.curvSubMode === 'pear_conductor') {
      kpiSurfaceEKVPerM = curvature.tipEKVPerM;
      kpiPotentialKV = curvature.pearPotentialKV;
      kpiSurfaceSigma = curvature.tipSigmaMicroCPerM2;
      comparisonHeading = 'Sharp Tip (Small R) vs. Blunt End (Large R) — Same Equipotential';
      comparisonRows = [
        {
          quantity: 'Electric Potential V',
          symbol: 'V',
          locALabel: 'Sharp Tip',
          locAValue: `${curvature.pearPotentialKV >= 0 ? '+' : ''}${curvature.pearPotentialKV.toFixed(1)} kV`,
          locBLabel: 'Blunt End',
          locBValue: `${curvature.pearPotentialKV >= 0 ? '+' : ''}${curvature.pearPotentialKV.toFixed(1)} kV`,
          relation: 'V_tip = V_blunt (1.00×)',
          lawNote: '10.1.A.3.ii: Continuous conductor is an equipotential surface',
        },
        {
          quantity: 'Surface Density |σ|',
          symbol: '|σ|',
          locALabel: 'Sharp Tip',
          locAValue: `${Math.abs(curvature.tipSigmaMicroCPerM2).toFixed(2)} μC/m²`,
          locBLabel: 'Blunt End',
          locBValue: `${Math.abs(curvature.bluntSigmaMicroCPerM2).toFixed(2)} μC/m²`,
          relation: `Tip/Blunt = ${curvature.sigmaRatioTipToBlunt.toFixed(2)}×`,
          lawNote: '10.1.A.3.iii: Charge crowds where radius of curvature R is smallest',
        },
        {
          quantity: 'Normal Field E⊥',
          symbol: 'E⊥',
          locALabel: 'Sharp Tip',
          locAValue: `${curvature.tipEKVPerM.toFixed(1)} kV/m`,
          locBLabel: 'Blunt End',
          locBValue: `${curvature.bluntEKVPerM.toFixed(1)} kV/m`,
          relation: `Tip/Blunt = ${curvature.fieldRatioTipToBlunt.toFixed(2)}×`,
          lawNote: '10.1.A.5: E⊥ = |σ|/ε₀ perpendicular to surface (lightning rod effect)',
        },
      ];
      insight = `Sharp tip (R_blunt/R_tip = ${curvature.curvatureRatio.toFixed(1)}×) concentrates charge density ${curvature.sigmaRatioTipToBlunt.toFixed(1)}× higher than the blunt end while keeping V = ${curvature.pearPotentialKV >= 0 ? '+' : ''}${curvature.pearPotentialKV.toFixed(1)} kV identical across the entire surface.`;
    } else {
      kpiSurfaceEKVPerM = Math.max(curvature.e1KVPerM, curvature.e2KVPerM);
      kpiPotentialKV = curvature.v1KV;
      kpiSurfaceSigma = curvature.sigma1MicroCPerM2;
      comparisonHeading = `Sphere 1 (R₁=${curvature.r1M.toFixed(2)}m) vs. Sphere 2 (R₂=${curvature.r2M.toFixed(2)}m)`;
      comparisonRows = [
        {
          quantity: 'Potential V',
          symbol: 'V',
          locALabel: 'Sphere 1',
          locAValue: `${curvature.v1KV >= 0 ? '+' : ''}${curvature.v1KV.toFixed(1)} kV`,
          locBLabel: 'Sphere 2',
          locBValue: `${curvature.v2KV >= 0 ? '+' : ''}${curvature.v2KV.toFixed(1)} kV`,
          relation: `V₁/V₂ = ${curvature.ratioV1ToV2.toFixed(2)}×`,
          lawNote: curvature.wireConnected ? 'Connected wire enforces V₁ = V₂' : 'Isolated: V₁ ≠ V₂ unless R₁ = R₂',
        },
        {
          quantity: 'Stored Charge q',
          symbol: 'q',
          locALabel: 'Sphere 1',
          locAValue: `${curvature.q1MicroC >= 0 ? '+' : ''}${curvature.q1MicroC.toFixed(2)} μC`,
          locBLabel: 'Sphere 2',
          locBValue: `${curvature.q2MicroC >= 0 ? '+' : ''}${curvature.q2MicroC.toFixed(2)} μC`,
          relation: `q₁/q₂ = ${curvature.ratioQ1ToQ2.toFixed(2)}×`,
          lawNote: curvature.wireConnected ? 'q ∝ R (larger sphere holds more total charge!)' : 'Equal split (wire disconnected)',
        },
        {
          quantity: 'Surface Density |σ|',
          symbol: '|σ|',
          locALabel: 'Sphere 1',
          locAValue: `${Math.abs(curvature.sigma1MicroCPerM2).toFixed(2)} μC/m²`,
          locBLabel: 'Sphere 2',
          locBValue: `${Math.abs(curvature.sigma2MicroCPerM2).toFixed(2)} μC/m²`,
          relation: `σ₁/σ₂ = ${Math.abs(curvature.ratioSigma1ToSigma2).toFixed(2)}×`,
          lawNote: curvature.wireConnected ? 'σ ∝ 1/R (smaller sphere is denser!)' : 'σ ∝ 1/R² when q₁ = q₂',
        },
        {
          quantity: 'Surface Field E⊥',
          symbol: 'E⊥',
          locALabel: 'Sphere 1',
          locAValue: `${curvature.e1KVPerM.toFixed(1)} kV/m`,
          locBLabel: 'Sphere 2',
          locBValue: `${curvature.e2KVPerM.toFixed(1)} kV/m`,
          relation: `E₁/E₂ = ${curvature.ratioE1ToE2.toFixed(2)}×`,
          lawNote: 'E⊥ = |σ|/ε₀ = |V|/R',
        },
      ];
      insight = curvature.wireConnected
        ? `Connected spheres share V₁ = V₂ = ${curvature.v1KV >= 0 ? '+' : ''}${curvature.v1KV.toFixed(1)} kV: the larger sphere holds more charge (q ∝ R), while the smaller sphere has higher σ and E (∝ 1/R).`
        : `Wire disconnected: spheres carry equal charge (${curvature.q1MicroC.toFixed(1)} μC each) so their potentials differ (V₁ = ${curvature.v1KV.toFixed(1)} kV vs. V₂ = ${curvature.v2KV.toFixed(1)} kV). Connect wire to equalize V!`;
    }
  } else if (params.mode === 'external_polarization') {
    kpiInteriorEKVPerM = 0;
    kpiSurfaceEKVPerM = Math.max(polarization.eLeftOuterKVPerM, polarization.eRightOuterKVPerM);
    kpiPotentialKV = polarization.conductorPotentialKV;
    kpiSurfaceSigma = polarization.rightFaceSigmaMicroCPerM2;

    comparisonHeading = 'Left Face (−x) vs. Interior vs. Right Face (+x)';
    comparisonRows = [
      {
        quantity: 'Interior Field',
        symbol: 'E_in',
        locALabel: 'E_ext (applied)',
        locAValue: `${polarization.eExtKVPerM >= 0 ? '+' : ''}${polarization.eExtKVPerM.toFixed(1)} kV/m`,
        locBLabel: 'E_ind (induced)',
        locBValue: `${polarization.eIndInsideKVPerM >= 0 ? '+' : ''}${polarization.eIndInsideKVPerM.toFixed(1)} kV/m`,
        relation: 'E_net = 0.00 kV/m',
        lawNote: '10.1.A.6: Free electrons shift until E_ind = −E_ext inside',
      },
      {
        quantity: 'Face Density σ',
        symbol: 'σ',
        locALabel: 'Left Face (−x)',
        locAValue: `${polarization.leftFaceSigmaMicroCPerM2 >= 0 ? '+' : ''}${polarization.leftFaceSigmaMicroCPerM2.toFixed(3)} μC/m²`,
        locBLabel: 'Right Face (+x)',
        locBValue: `${polarization.rightFaceSigmaMicroCPerM2 >= 0 ? '+' : ''}${polarization.rightFaceSigmaMicroCPerM2.toFixed(3)} μC/m²`,
        relation: `Q_net = ${polarization.netQMicroC >= 0 ? '+' : ''}${polarization.netQMicroC.toFixed(1)} μC`,
        lawNote: 'Polarization separates −σ and +σ while conserving net charge',
      },
      {
        quantity: 'Outer Normal Field',
        symbol: 'E⊥',
        locALabel: 'Left Outer',
        locAValue: `${polarization.eLeftOuterKVPerM.toFixed(1)} kV/m`,
        locBLabel: 'Right Outer',
        locBValue: `${polarization.eRightOuterKVPerM.toFixed(1)} kV/m`,
        relation: 'Strictly ⊥ Surface',
        lawNote:
          params.polarGeometry === 'sphere'
            ? 'For a sphere, peak induced surface field reaches 3|E_ext|'
            : 'For a flat slab, induced surface field equals |E_ext|',
      },
    ];
    insight = `External field E_ext = ${polarization.eExtKVPerM >= 0 ? '+' : ''}${polarization.eExtKVPerM.toFixed(1)} kV/m polarizes the conductor so E_ind = ${polarization.eIndInsideKVPerM >= 0 ? '+' : ''}${polarization.eIndInsideKVPerM.toFixed(1)} kV/m cancels E_ext inside (E_net = 0) and keeps the body an equipotential.`;
  } else {
    kpiInteriorEKVPerM = 0; // inside metal wall
    kpiSurfaceEKVPerM = Math.abs(shielding.sigmaOuterAvgMicroCPerM2) / EPS0_UC_PER_KV_M + shielding.extFieldKVPerM;
    kpiPotentialKV = shielding.shellPotentialKV;
    kpiSurfaceSigma = shielding.sigmaOuterAvgMicroCPerM2;

    comparisonHeading = 'Inner Cavity Wall (r = a) vs. Metal Bulk vs. Outer Surface (r = b)';
    comparisonRows = [
      {
        quantity: 'Induced Charge',
        symbol: 'q',
        locALabel: 'Inner Wall (r = a)',
        locAValue: `${shielding.qInnerWallMicroC >= 0 ? '+' : ''}${shielding.qInnerWallMicroC.toFixed(2)} μC`,
        locBLabel: 'Outer Wall (r = b)',
        locBValue: `${shielding.qOuterWallMicroC >= 0 ? '+' : ''}${shielding.qOuterWallMicroC.toFixed(2)} μC`,
        relation: `Sum = ${shielding.shellNetQMicroC >= 0 ? '+' : ''}${shielding.shellNetQMicroC.toFixed(1)} μC`,
        lawNote: 'q_inner = −q_cav (Gauss’s law); q_outer = Q_shell + q_cav',
      },
      {
        quantity: 'External Field E_ext',
        symbol: 'E_ext',
        locALabel: 'Outside Shell',
        locAValue: `${shielding.extFieldKVPerM.toFixed(1)} kV/m`,
        locBLabel: 'Inside Cavity',
        locBValue: `0.00 kV/m`,
        relation: '100% Shielded',
        lawNote: '10.1.A.7: Closed conducting shell blocks all external electric fields',
      },
      {
        quantity: 'Metal Wall Field',
        symbol: 'E_metal',
        locALabel: 'Inside Wall (a<r<b)',
        locAValue: '0.00 kV/m',
        locBLabel: 'Probe (r=' + shielding.probeRM.toFixed(2) + 'm)',
        locBValue: `${Math.abs(shielding.probeEKVPerM).toFixed(1)} kV/m`,
        relation: `Region: ${shielding.probeRegion.toUpperCase()}`,
        lawNote: '10.1.A.4: Zero electric field everywhere inside conducting metal',
      },
    ];
    insight =
      Math.abs(shielding.cavityQMicroC) < 0.05
        ? `Faraday shield active: despite E_ext = ${shielding.extFieldKVPerM.toFixed(1)} kV/m outside, induced outer charges create E = 0 everywhere inside both the metal wall and the hollow cavity (10.1.A.7).`
        : `Cavity charge q_cav = ${shielding.cavityQMicroC >= 0 ? '+' : ''}${shielding.cavityQMicroC.toFixed(1)} μC induces q_inner = ${shielding.qInnerWallMicroC >= 0 ? '+' : ''}${shielding.qInnerWallMicroC.toFixed(1)} μC on the inner wall (keeping E_metal = 0) and pushes q_outer = ${shielding.qOuterWallMicroC >= 0 ? '+' : ''}${shielding.qOuterWallMicroC.toFixed(1)} μC onto the outer surface.`;
  }

  return {
    equilibrium,
    curvature,
    polarization,
    shielding,
    kpiInteriorEKVPerM,
    kpiSurfaceEKVPerM,
    kpiPotentialKV,
    kpiSurfaceSigma,
    comparisonHeading,
    comparisonRows,
    insight,
  };
}
