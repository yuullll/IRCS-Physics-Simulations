// Pure physics & AP Physics C: Mechanics CED Topic 6.1 calculations
// Topic 6.1: Rotational Kinetic Energy (Unit 6: Energy and Momentum of Rotating Systems, CED p. 111)
// LO 6.1.A, EK 6.1.A.1 (K_rot = 1/2 I ω²), EK 6.1.A.1.i (fixed-axis equivalence),
// EK 6.1.A.1.ii (K_total = K_trans + K_rot), EK 6.1.A.2 (stationary CM with moving points),
// EK 6.1.A.3 (scalar quantity).
// Suggested Skills: 1.C, 2.C, 3.B, 3.C

export type RotKe61Mode =
  | 'cm_at_rest_elements'
  | 'fixed_axis_equiv'
  | 'rolling_energy_split'
  | 'scalar_comparison';

export type RotKe61SkillTab = '1C' | '2C' | '3B' | '3C';

export type RotorBodyShapeId = 'solid_disk' | 'thin_hoop' | 'thin_rod' | 'dumbbell_collars';
export type FixedAxisSetupId = 'point_orbit' | 'offset_disk_pivot' | 'contact_pivot_roll';
export type RollingBodyShapeId = 'solid_sphere' | 'solid_cylinder' | 'hollow_sphere' | 'thin_hoop';
export type RollingConstraintId = 'pure_rolling' | 'pure_sliding' | 'pure_spinning' | 'custom_slip';

export interface RotKe61Params {
  mode: RotKe61Mode;
  isPlaying: boolean;

  // Mode 1: Stationary CM & Moving Mass Elements (EK 6.1.A.1, 6.1.A.2, 6.1.A.3)
  rotorShape: RotorBodyShapeId;
  rotorMassKg: number;
  rotorRadiusM: number;
  collarOffsetM: number;
  rotorOmegaRadS: number; // signed (-10 to +10 rad/s) to prove scalar invariance

  // Mode 2: Fixed-Axis Equivalence Lab (EK 6.1.A.1.i)
  fixedAxisSetup: FixedAxisSetupId;
  orbitMassKg: number;
  orbitRadiusM: number;
  orbitOmegaRadS: number; // signed

  // Mode 3: Rolling Rigid Body Energy Split (EK 6.1.A.1.ii)
  rollingShape: RollingBodyShapeId;
  rollingConstraint: RollingConstraintId;
  rollingMassKg: number;
  rollingRadiusM: number;
  rollingVcmMps: number;
  rollingCustomOmegaRadS: number;

  // Mode 4: Dual-Rotor Scalar & Scenario Comparison (EK 6.1.A.3 & Skill 2.C)
  rotorAShape: RotorBodyShapeId;
  rotorAMassKg: number;
  rotorARadiusM: number;
  rotorAOmegaRadS: number;
  rotorBShape: RotorBodyShapeId;
  rotorBMassKg: number;
  rotorBRadiusM: number;
  rotorBOmegaRadS: number;

  // Visual guides
  showVelocityVectors: boolean;
  showEnergyRings: boolean;
  showAxisGuides: boolean;
}

export const DEFAULT_ROTKE61_PARAMS: RotKe61Params = {
  mode: 'cm_at_rest_elements',
  isPlaying: true,

  // Mode 1 default: Solid disk spinning CCW with stationary CM
  rotorShape: 'solid_disk',
  rotorMassKg: 4.0,
  rotorRadiusM: 1.0,
  collarOffsetM: 0.75,
  rotorOmegaRadS: 4.0,

  // Mode 2 default: Tethered point mass proving 1/2 I ω² === 1/2 m v²
  fixedAxisSetup: 'point_orbit',
  orbitMassKg: 3.0,
  orbitRadiusM: 1.2,
  orbitOmegaRadS: 3.5,

  // Mode 3 default: Solid cylinder pure rolling (1/3 rotational, 2/3 translational)
  rollingShape: 'solid_cylinder',
  rollingConstraint: 'pure_rolling',
  rollingMassKg: 4.0,
  rollingRadiusM: 0.5,
  rollingVcmMps: 4.0,
  rollingCustomOmegaRadS: 8.0,

  // Mode 4 default: Opposite-spin equal-inertia pair proving scalar addition (EK 6.1.A.3)
  rotorAShape: 'solid_disk',
  rotorAMassKg: 4.0,
  rotorARadiusM: 1.0,
  rotorAOmegaRadS: 4.0,
  rotorBShape: 'thin_hoop',
  rotorBMassKg: 4.0,
  rotorBRadiusM: 1.0,
  rotorBOmegaRadS: -4.0,

  showVelocityVectors: true,
  showEnergyRings: true,
  showAxisGuides: true,
};

export interface MassElementSample {
  id: string;
  label: string;
  radiusM: number;
  massKg: number;
  linearSpeedMps: number;
  elementKeJ: number;
  fractionOfTotalPct: number;
}

export interface StationaryCmResult {
  shapeLabel: string;
  inertiaFormula: string;
  shapeFactorC: number;
  inertiaKgM2: number;
  omegaRadS: number;
  omegaAbsRadS: number;
  vCmMps: number; // Strictly 0 (EK 6.1.A.2)
  kTransCmJ: number; // Strictly 0
  kRotJ: number;
  kTotalJ: number;
  rimSpeedMps: number;
  midSpeedMps: number;
  elementSamples: MassElementSample[];
  sumDiscreteElementsJ: number;
  spinSenseLabel: string;
  curveKvsOmega: Array<{ omega: number; kRot: number }>;
  curveKvsI: Array<{ inertia: number; kRot: number; kRotDoubleOmega: number }>;
}

export interface FixedAxisEquivResult {
  setupLabel: string;
  axisFormula: string;
  inertiaAboutAxisKgM2: number;
  inertiaCmKgM2: number;
  parallelAxisShiftKgM2: number;
  omegaRadS: number;
  vCmMps: number;
  kRotAboutAxisJ: number; // 1/2 I_axis ω²
  kTransCmJ: number; // 1/2 m v_cm²
  kRotAboutCmJ: number; // 1/2 I_cm ω²
  kSumCmPlusTransJ: number; // K_trans + K_rot,cm
  kTotalJ: number;
  equivalenceDeltaJ: number; // |K_rot,axis - (K_trans + K_rot,cm)| === 0
  isPointMassPureEquiv: boolean; // True when I_cm = 0 so K_rot,axis === K_trans
  curveKvsRadius: Array<{ r: number; kRotAxis: number; kTransCm: number }>;
}

export interface RollingShapeComparisonRow {
  id: RollingBodyShapeId;
  label: string;
  cFactor: number;
  cFraction: string;
  kTransJ: number;
  kRotJ: number;
  kTotalJ: number;
  rotSharePct: number;
  transSharePct: number;
}

export interface RollingEnergySplitResult {
  shapeLabel: string;
  shapeFactorC: number;
  shapeFraction: string;
  constraintLabel: string;
  inertiaCmKgM2: number;
  vCmMps: number;
  omegaRadS: number;
  rimSpeedMps: number;
  topPointSpeedMps: number;
  bottomPointSpeedMps: number;
  kTransJ: number;
  kRotJ: number;
  kTotalJ: number;
  rotSharePct: number;
  transSharePct: number;
  isPureRolling: boolean;
  shapeComparison: RollingShapeComparisonRow[];
  curveEnergyVsV: Array<{ v: number; kTrans: number; kRot: number; kTotal: number }>;
}

export interface RotorUnitMetrics {
  shapeLabel: string;
  inertiaFormula: string;
  inertiaKgM2: number;
  massKg: number;
  radiusM: number;
  omegaRadS: number;
  rimSpeedMps: number;
  kRotJ: number;
  spinSense: 'CCW (+)' | 'CW (−)' | 'At Rest';
}

export interface ScalarComparisonResult {
  rotorA: RotorUnitMetrics;
  rotorB: RotorUnitMetrics;
  totalSystemKeJ: number; // Strictly K_A + K_B (scalar sum, EK 6.1.A.3)
  ratioAtoB: number | null;
  differenceAminusBJ: number;
  oppositeSpinDirections: boolean;
  sameSpeedOppositeSign: boolean;
  comparisonVerdict: string;
  curveAvsB: Array<{ omega: number; kA: number; kB: number }>;
}

export interface RotKe61Result {
  cmLab: StationaryCmResult;
  fixedAxis: FixedAxisEquivResult;
  rolling: RollingEnergySplitResult;
  comparison: ScalarComparisonResult;
  activeInertiaKgM2: number;
  activeOmegaRadS: number;
  activeKRotJ: number;
  activeKTransJ: number;
  activeKTotalJ: number;
  activeStateLabel: string;
}

export function cleanZero(v: number, eps = 0.005): number {
  return Math.abs(v) < eps ? 0 : v;
}

export function getRotorInertia(
  shape: RotorBodyShapeId,
  massKg: number,
  radiusM: number,
  collarOffsetM = 0.75,
): { inertiaKgM2: number; shapeFactorC: number; label: string; formula: string } {
  const M = Math.max(0.5, massKg);
  const R = Math.max(0.25, radiusM);
  switch (shape) {
    case 'solid_disk':
      return {
        inertiaKgM2: 0.5 * M * R * R,
        shapeFactorC: 0.5,
        label: 'Solid Disk',
        formula: 'I = ½MR²',
      };
    case 'thin_hoop':
      return {
        inertiaKgM2: M * R * R,
        shapeFactorC: 1.0,
        label: 'Thin Hoop',
        formula: 'I = MR²',
      };
    case 'thin_rod': {
      // Rod of total length L = 2R pivoted at center of mass: I = (1/12) M (2R)² = (1/3) M R²
      const L = 2 * R;
      return {
        inertiaKgM2: (1 / 12) * M * L * L,
        shapeFactorC: 1 / 3,
        label: 'Uniform Rod (CM)',
        formula: 'I = (1/12)ML² = ⅓MR²',
      };
    }
    case 'dumbbell_collars': {
      const rC = Math.min(R, Math.max(0.2, collarOffsetM));
      // Two equal collars of mass M/2 each at ±rC on a negligible-mass spoke bar
      const I = 2 * (M / 2) * rC * rC;
      return {
        inertiaKgM2: I,
        shapeFactorC: (rC * rC) / (R * R),
        label: 'Two-Mass Dumbbell',
        formula: 'I = 2(½M)r² = Mr²',
      };
    }
  }
}

export function getRollingBodyShapeInfo(shape: RollingBodyShapeId): {
  c: number;
  fraction: string;
  label: string;
} {
  switch (shape) {
    case 'solid_sphere':
      return { c: 0.4, fraction: '2/5', label: 'Solid Sphere' };
    case 'solid_cylinder':
      return { c: 0.5, fraction: '1/2', label: 'Solid Cylinder' };
    case 'hollow_sphere':
      return { c: 2 / 3, fraction: '2/3', label: 'Hollow Sphere' };
    case 'thin_hoop':
      return { c: 1.0, fraction: '1', label: 'Thin Hoop' };
  }
}

export function evaluateStationaryCmLab(p: RotKe61Params): StationaryCmResult {
  const M = Math.max(0.5, p.rotorMassKg);
  const R = Math.max(0.3, p.rotorRadiusM);
  const { inertiaKgM2, shapeFactorC, label, formula } = getRotorInertia(
    p.rotorShape,
    M,
    R,
    p.collarOffsetM,
  );
  const omega = cleanZero(p.rotorOmegaRadS, 0.01);
  const omegaAbs = Math.abs(omega);
  const kRotJ = 0.5 * inertiaKgM2 * omega * omega;

  // Build representative discrete mass elements whose sum Σ(1/2 m_i v_i²) illustrates EK 6.1.A.2
  let elementSamples: MassElementSample[] = [];
  if (p.rotorShape === 'dumbbell_collars') {
    const rC = Math.min(R, Math.max(0.2, p.collarOffsetM));
    const mEach = M / 2;
    const vEach = rC * omegaAbs;
    const keEach = 0.5 * mEach * vEach * vEach;
    elementSamples = [
      {
        id: 'cm',
        label: 'Center of Mass (r = 0)',
        radiusM: 0,
        massKg: 0,
        linearSpeedMps: 0,
        elementKeJ: 0,
        fractionOfTotalPct: 0,
      },
      {
        id: 'left-collar',
        label: 'Mass 1 (−r)',
        radiusM: rC,
        massKg: mEach,
        linearSpeedMps: vEach,
        elementKeJ: keEach,
        fractionOfTotalPct: kRotJ > 1e-6 ? (keEach / kRotJ) * 100 : 50,
      },
      {
        id: 'right-collar',
        label: 'Mass 2 (+r)',
        radiusM: rC,
        massKg: mEach,
        linearSpeedMps: vEach,
        elementKeJ: keEach,
        fractionOfTotalPct: kRotJ > 1e-6 ? (keEach / kRotJ) * 100 : 50,
      },
    ];
  } else if (p.rotorShape === 'thin_hoop') {
    const nSeg = 4;
    const mEach = M / nSeg;
    const vRim = R * omegaAbs;
    const keEach = 0.5 * mEach * vRim * vRim;
    elementSamples = [
      {
        id: 'cm',
        label: 'Center of Mass (r = 0)',
        radiusM: 0,
        massKg: 0,
        linearSpeedMps: 0,
        elementKeJ: 0,
        fractionOfTotalPct: 0,
      },
      {
        id: 'rim-quad',
        label: `4 Rim Arcs (r = ${R.toFixed(2)} m)`,
        radiusM: R,
        massKg: M,
        linearSpeedMps: vRim,
        elementKeJ: nSeg * keEach,
        fractionOfTotalPct: kRotJ > 1e-6 ? 100 : 0,
      },
    ];
  } else if (p.rotorShape === 'solid_disk') {
    // Exact 3-annulus partition of a uniform solid disk into equal-radius shells:
    // Shell j from r0 to r1 has mass m_j = M*(r1² - r0²)/R² and exact I_j = 0.5*m_j*(r0² + r1²),
    // so r_rms,j = sqrt((r0² + r1²)/2) matches the exact continuum kinetic energy with zero error!
    const bands = [
      { id: 'inner', label: 'Inner Zone (0–⅓R)', f0: 0, f1: 1 / 3 },
      { id: 'mid', label: 'Mid Ring (⅓R–⅔R)', f0: 1 / 3, f1: 2 / 3 },
      { id: 'outer', label: 'Outer Ring (⅔R–R)', f0: 2 / 3, f1: 1 },
    ];
    elementSamples = bands.map((b) => {
      const mBand = M * (b.f1 * b.f1 - b.f0 * b.f0);
      const rRms = R * Math.sqrt(0.5 * (b.f0 * b.f0 + b.f1 * b.f1));
      const vRms = rRms * omegaAbs;
      const keBand = 0.5 * mBand * vRms * vRms;
      return {
        id: b.id,
        label: b.label,
        radiusM: rRms,
        massKg: mBand,
        linearSpeedMps: vRms,
        elementKeJ: keBand,
        fractionOfTotalPct: kRotJ > 1e-6 ? (keBand / kRotJ) * 100 : 0,
      };
    });
  } else {
    // Thin rod split into 3 symmetric paired zones from 0..R (matching exact I = 1/3 M R²)
    const bands = [
      { id: 'inner', label: 'Inner Segments (0–⅓R)', f0: 0, f1: 1 / 3 },
      { id: 'mid', label: 'Mid Segments (⅓R–⅔R)', f0: 1 / 3, f1: 2 / 3 },
      { id: 'outer', label: 'Tip Segments (⅔R–R)', f0: 2 / 3, f1: 1 },
    ];
    elementSamples = bands.map((b) => {
      const mBand = M * (b.f1 - b.f0);
      // ∫_{f0 R}^{f1 R} r² dr / ((f1-f0)R) = R² (f1² + f0*f1 + f0²)/3
      const rRms = R * Math.sqrt((b.f1 * b.f1 + b.f0 * b.f1 + b.f0 * b.f0) / 3);
      const vRms = rRms * omegaAbs;
      const keBand = 0.5 * mBand * vRms * vRms;
      return {
        id: b.id,
        label: b.label,
        radiusM: rRms,
        massKg: mBand,
        linearSpeedMps: vRms,
        elementKeJ: keBand,
        fractionOfTotalPct: kRotJ > 1e-6 ? (keBand / kRotJ) * 100 : 0,
      };
    });
  }

  const sumDiscreteElementsJ = elementSamples.reduce((acc, el) => acc + el.elementKeJ, 0);

  const curveKvsOmega: Array<{ omega: number; kRot: number }> = [];
  for (let w = -10; w <= 10; w += 1) {
    curveKvsOmega.push({ omega: w, kRot: 0.5 * inertiaKgM2 * w * w });
  }

  const curveKvsI: Array<{ inertia: number; kRot: number; kRotDoubleOmega: number }> = [];
  const maxI = Math.max(10, inertiaKgM2 * 1.6);
  for (let i = 0; i <= 16; i++) {
    const Ival = (i / 16) * maxI;
    curveKvsI.push({
      inertia: Ival,
      kRot: 0.5 * Ival * omega * omega,
      kRotDoubleOmega: 0.5 * Ival * (2 * omega) * (2 * omega),
    });
  }

  const spinSenseLabel =
    omega > 0 ? 'CCW (+ω) · K > 0' : omega < 0 ? 'CW (−ω) · K > 0' : 'At Rest (K = 0)';

  return {
    shapeLabel: label,
    inertiaFormula: formula,
    shapeFactorC,
    inertiaKgM2,
    omegaRadS: omega,
    omegaAbsRadS: omegaAbs,
    vCmMps: 0,
    kTransCmJ: 0,
    kRotJ,
    kTotalJ: kRotJ,
    rimSpeedMps: R * omegaAbs,
    midSpeedMps: 0.5 * R * omegaAbs,
    elementSamples,
    sumDiscreteElementsJ,
    spinSenseLabel,
    curveKvsOmega,
    curveKvsI,
  };
}

export function evaluateFixedAxisEquivalence(p: RotKe61Params): FixedAxisEquivResult {
  const m = Math.max(0.5, p.orbitMassKg);
  const r = Math.max(0.3, p.orbitRadiusM);
  const omega = cleanZero(p.orbitOmegaRadS, 0.01);
  const vCmMps = r * Math.abs(omega);

  let setupLabel = 'Orbiting Point Mass (Fixed Axis)';
  let axisFormula = 'I_axis = m r²  ⇒  ½ I ω² = ½ m v²';
  let inertiaCmKgM2 = 0;
  let isPointMassPureEquiv = true;

  if (p.fixedAxisSetup === 'offset_disk_pivot') {
    // Solid disk of radius a = 0.5*r pivoted at distance r from CM (fixed hinge)
    const diskR = Math.max(0.25, r * 0.45);
    inertiaCmKgM2 = 0.5 * m * diskR * diskR;
    setupLabel = 'Rim-Pivoted Solid Disk (Fixed Hinge)';
    axisFormula = 'I_P = I_cm + m d²  ⇒  ½ I_P ω² = ½ m v_cm² + ½ I_cm ω²';
    isPointMassPureEquiv = false;
  } else if (p.fixedAxisSetup === 'contact_pivot_roll') {
    // Solid cylinder rolling without slipping viewed about instantaneous contact axis P (d = R)
    inertiaCmKgM2 = 0.5 * m * r * r;
    setupLabel = 'Rolling Cylinder (Instantaneous Axis P)';
    axisFormula = 'I_P = ½mR² + mR² = (3/2)mR²  ⇒  ½ I_P ω² = K_total';
    isPointMassPureEquiv = false;
  }

  const parallelAxisShiftKgM2 = m * r * r;
  const inertiaAboutAxisKgM2 = inertiaCmKgM2 + parallelAxisShiftKgM2;

  const kRotAboutAxisJ = 0.5 * inertiaAboutAxisKgM2 * omega * omega;
  const kTransCmJ = 0.5 * m * vCmMps * vCmMps;
  const kRotAboutCmJ = 0.5 * inertiaCmKgM2 * omega * omega;
  const kSumCmPlusTransJ = kTransCmJ + kRotAboutCmJ;
  const equivalenceDeltaJ = cleanZero(Math.abs(kRotAboutAxisJ - kSumCmPlusTransJ), 1e-9);

  const curveKvsRadius: Array<{ r: number; kRotAxis: number; kTransCm: number }> = [];
  for (let i = 0; i <= 16; i++) {
    const rVal = 0.2 + (i / 16) * 2.0;
    const iCm =
      p.fixedAxisSetup === 'point_orbit'
        ? 0
        : p.fixedAxisSetup === 'offset_disk_pivot'
        ? 0.5 * m * (0.45 * rVal) * (0.45 * rVal)
        : 0.5 * m * rVal * rVal;
    const iAxis = iCm + m * rVal * rVal;
    curveKvsRadius.push({
      r: rVal,
      kRotAxis: 0.5 * iAxis * omega * omega,
      kTransCm: 0.5 * m * (rVal * omega) * (rVal * omega),
    });
  }

  return {
    setupLabel,
    axisFormula,
    inertiaAboutAxisKgM2,
    inertiaCmKgM2,
    parallelAxisShiftKgM2,
    omegaRadS: omega,
    vCmMps,
    kRotAboutAxisJ,
    kTransCmJ,
    kRotAboutCmJ,
    kSumCmPlusTransJ,
    kTotalJ: kRotAboutAxisJ,
    equivalenceDeltaJ,
    isPointMassPureEquiv,
    curveKvsRadius,
  };
}

export function evaluateRollingEnergySplit(p: RotKe61Params): RollingEnergySplitResult {
  const { c, fraction, label } = getRollingBodyShapeInfo(p.rollingShape);
  const M = Math.max(0.5, p.rollingMassKg);
  const R = Math.max(0.25, p.rollingRadiusM);
  const inertiaCmKgM2 = c * M * R * R;

  let vCmMps = Math.max(0, p.rollingVcmMps);
  let omegaRadS = vCmMps / R;
  let constraintLabel = 'Pure Rolling (v_cm = Rω)';

  if (p.rollingConstraint === 'pure_sliding') {
    omegaRadS = 0;
    constraintLabel = 'Pure Sliding (ω = 0)';
  } else if (p.rollingConstraint === 'pure_spinning') {
    vCmMps = 0;
    omegaRadS = Math.abs(p.rollingCustomOmegaRadS);
    constraintLabel = 'Spinning in Place (v_cm = 0)';
  } else if (p.rollingConstraint === 'custom_slip') {
    omegaRadS = Math.abs(p.rollingCustomOmegaRadS);
    constraintLabel =
      Math.abs(vCmMps - R * omegaRadS) < 0.08
        ? 'Pure Rolling (v_cm ≈ Rω)'
        : 'Rolling with Slipping (v_cm ≠ Rω)';
  }

  const rimSpeedMps = R * omegaRadS;
  const kTransJ = 0.5 * M * vCmMps * vCmMps;
  const kRotJ = 0.5 * inertiaCmKgM2 * omegaRadS * omegaRadS;
  const kTotalJ = kTransJ + kRotJ;

  const rotSharePct = kTotalJ > 1e-6 ? (kRotJ / kTotalJ) * 100 : 0;
  const transSharePct = kTotalJ > 1e-6 ? (kTransJ / kTotalJ) * 100 : 0;
  const isPureRolling = vCmMps > 0.02 && Math.abs(vCmMps - rimSpeedMps) < 0.08;

  const allShapes: RollingBodyShapeId[] = [
    'solid_sphere',
    'solid_cylinder',
    'hollow_sphere',
    'thin_hoop',
  ];
  const shapeComparison: RollingShapeComparisonRow[] = allShapes.map((sid) => {
    const info = getRollingBodyShapeInfo(sid);
    const I = info.c * M * R * R;
    const kt = 0.5 * M * vCmMps * vCmMps;
    const kr = 0.5 * I * omegaRadS * omegaRadS;
    const tot = kt + kr;
    return {
      id: sid,
      label: info.label,
      cFactor: info.c,
      cFraction: info.fraction,
      kTransJ: kt,
      kRotJ: kr,
      kTotalJ: tot,
      rotSharePct: tot > 1e-6 ? (kr / tot) * 100 : 0,
      transSharePct: tot > 1e-6 ? (kt / tot) * 100 : 0,
    };
  });

  const curveEnergyVsV: Array<{ v: number; kTrans: number; kRot: number; kTotal: number }> = [];
  for (let i = 0; i <= 16; i++) {
    const v = (i / 16) * 8.0;
    const w = p.rollingConstraint === 'pure_sliding' ? 0 : v / R;
    const kt = 0.5 * M * v * v;
    const kr = 0.5 * inertiaCmKgM2 * w * w;
    curveEnergyVsV.push({ v, kTrans: kt, kRot: kr, kTotal: kt + kr });
  }

  return {
    shapeLabel: label,
    shapeFactorC: c,
    shapeFraction: fraction,
    constraintLabel,
    inertiaCmKgM2,
    vCmMps,
    omegaRadS,
    rimSpeedMps,
    topPointSpeedMps: vCmMps + rimSpeedMps,
    bottomPointSpeedMps: Math.abs(vCmMps - rimSpeedMps),
    kTransJ,
    kRotJ,
    kTotalJ,
    rotSharePct,
    transSharePct,
    isPureRolling,
    shapeComparison,
    curveEnergyVsV,
  };
}

function buildRotorUnit(
  shape: RotorBodyShapeId,
  massKg: number,
  radiusM: number,
  omegaRadS: number,
): RotorUnitMetrics {
  const { inertiaKgM2, label, formula } = getRotorInertia(shape, massKg, radiusM, radiusM * 0.75);
  const omega = cleanZero(omegaRadS, 0.01);
  const kRotJ = 0.5 * inertiaKgM2 * omega * omega;
  const spinSense: 'CCW (+)' | 'CW (−)' | 'At Rest' =
    omega > 0 ? 'CCW (+)' : omega < 0 ? 'CW (−)' : 'At Rest';
  return {
    shapeLabel: label,
    inertiaFormula: formula,
    inertiaKgM2,
    massKg,
    radiusM,
    omegaRadS: omega,
    rimSpeedMps: radiusM * Math.abs(omega),
    kRotJ,
    spinSense,
  };
}

export function evaluateScalarComparison(p: RotKe61Params): ScalarComparisonResult {
  const rotorA = buildRotorUnit(
    p.rotorAShape,
    p.rotorAMassKg,
    p.rotorARadiusM,
    p.rotorAOmegaRadS,
  );
  const rotorB = buildRotorUnit(
    p.rotorBShape,
    p.rotorBMassKg,
    p.rotorBRadiusM,
    p.rotorBOmegaRadS,
  );

  const totalSystemKeJ = rotorA.kRotJ + rotorB.kRotJ;
  const ratioAtoB = rotorB.kRotJ > 1e-6 ? rotorA.kRotJ / rotorB.kRotJ : null;
  const differenceAminusBJ = cleanZero(rotorA.kRotJ - rotorB.kRotJ, 0.01);
  const oppositeSpinDirections = rotorA.omegaRadS * rotorB.omegaRadS < -0.01;
  const sameSpeedOppositeSign =
    oppositeSpinDirections && Math.abs(Math.abs(rotorA.omegaRadS) - Math.abs(rotorB.omegaRadS)) < 0.05;

  let comparisonVerdict = 'K_A = K_B (Equal Scalar Energies)';
  if (Math.abs(differenceAminusBJ) > 0.05) {
    comparisonVerdict =
      differenceAminusBJ > 0
        ? `K_A > K_B (${ratioAtoB ? `${ratioAtoB.toFixed(2)}×` : 'higher'})`
        : `K_B > K_A (${rotorA.kRotJ > 1e-6 ? `${(rotorB.kRotJ / rotorA.kRotJ).toFixed(2)}×` : 'higher'})`;
  } else if (oppositeSpinDirections) {
    comparisonVerdict = 'K_A = K_B Despite Opposite Spins!';
  }

  const curveAvsB: Array<{ omega: number; kA: number; kB: number }> = [];
  for (let w = -8; w <= 8; w += 1) {
    curveAvsB.push({
      omega: w,
      kA: 0.5 * rotorA.inertiaKgM2 * w * w,
      kB: 0.5 * rotorB.inertiaKgM2 * w * w,
    });
  }

  return {
    rotorA,
    rotorB,
    totalSystemKeJ,
    ratioAtoB,
    differenceAminusBJ,
    oppositeSpinDirections,
    sameSpeedOppositeSign,
    comparisonVerdict,
    curveAvsB,
  };
}

export function computeRotKe61State(p: RotKe61Params): RotKe61Result {
  const cmLab = evaluateStationaryCmLab(p);
  const fixedAxis = evaluateFixedAxisEquivalence(p);
  const rolling = evaluateRollingEnergySplit(p);
  const comparison = evaluateScalarComparison(p);

  if (p.mode === 'cm_at_rest_elements') {
    return {
      cmLab,
      fixedAxis,
      rolling,
      comparison,
      activeInertiaKgM2: cmLab.inertiaKgM2,
      activeOmegaRadS: cmLab.omegaRadS,
      activeKRotJ: cmLab.kRotJ,
      activeKTransJ: 0,
      activeKTotalJ: cmLab.kTotalJ,
      activeStateLabel: cmLab.spinSenseLabel,
    };
  }
  if (p.mode === 'fixed_axis_equiv') {
    return {
      cmLab,
      fixedAxis,
      rolling,
      comparison,
      activeInertiaKgM2: fixedAxis.inertiaAboutAxisKgM2,
      activeOmegaRadS: fixedAxis.omegaRadS,
      activeKRotJ: fixedAxis.kRotAboutAxisJ,
      activeKTransJ: fixedAxis.kTransCmJ,
      activeKTotalJ: fixedAxis.kTotalJ,
      activeStateLabel: fixedAxis.isPointMassPureEquiv
        ? '½Iω² ≡ ½mv² Exact'
        : '½I_Pω² ≡ K_tr + K_cm',
    };
  }
  if (p.mode === 'rolling_energy_split') {
    return {
      cmLab,
      fixedAxis,
      rolling,
      comparison,
      activeInertiaKgM2: rolling.inertiaCmKgM2,
      activeOmegaRadS: rolling.omegaRadS,
      activeKRotJ: rolling.kRotJ,
      activeKTransJ: rolling.kTransJ,
      activeKTotalJ: rolling.kTotalJ,
      activeStateLabel: rolling.constraintLabel,
    };
  }
  return {
    cmLab,
    fixedAxis,
    rolling,
    comparison,
    activeInertiaKgM2: comparison.rotorA.inertiaKgM2 + comparison.rotorB.inertiaKgM2,
    activeOmegaRadS: comparison.rotorA.omegaRadS,
    activeKRotJ: comparison.totalSystemKeJ,
    activeKTransJ: 0,
    activeKTotalJ: comparison.totalSystemKeJ,
    activeStateLabel: comparison.comparisonVerdict,
  };
}

// ============================================================================
// AP PHYSICS C: MECHANICS — TOPIC 6.1 SUGGESTED SKILLS BUILDERS
// Exact CED p. 111 Skills: 1.C, 2.C, 3.B, 3.C
// ============================================================================

export interface Skill1CSketchSpec {
  title: string;
  subtitle: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  points: Array<{ x: number; y: number }>;
  secondaryPoints?: Array<{ x: number; y: number }>;
  secondaryLabel?: string;
  tertiaryPoints?: Array<{ x: number; y: number }>;
  tertiaryLabel?: string;
  currentMarker?: { x: number; y: number; label: string };
  keyFeatures: string[];
}

export function buildSkill1CSketch(
  p: RotKe61Params,
  res: RotKe61Result,
  variant: 'primary' | 'secondary',
): Skill1CSketchSpec {
  if (p.mode === 'cm_at_rest_elements') {
    const c = res.cmLab;
    if (variant === 'primary') {
      const maxK = Math.max(25, ...c.curveKvsOmega.map((pt) => pt.kRot));
      return {
        title: 'Qualitative Model: K_rot vs. Signed ω',
        subtitle: 'Symmetric upward parabola through (0, 0) — K_rot ≥ 0 for both +ω and −ω (EK 6.1.A.1 & 6.1.A.3).',
        xLabel: 'Signed Angular Velocity ω (rad/s)',
        yLabel: 'K_rot (J)',
        xMin: -10,
        xMax: 10,
        yMin: 0,
        yMax: maxK * 1.08,
        points: c.curveKvsOmega.map((pt) => ({ x: pt.omega, y: pt.kRot })),
        currentMarker: {
          x: c.omegaRadS,
          y: c.kRotJ,
          label: `(${c.omegaRadS.toFixed(1)}, ${c.kRotJ.toFixed(1)} J)`,
        },
        keyFeatures: [
          'Symmetric about ω = 0: flipping CCW (+ω) to CW (−ω) preserves K_rot (scalar!).',
          'Concave-up quadratic curvature: doubling |ω| quadruples K_rot (4×).',
          'Minimum K_rot = 0 occurs strictly at ω = 0; K_rot is never negative.',
        ],
      };
    }
    const maxK = Math.max(
      25,
      ...c.curveKvsI.map((pt) => Math.max(pt.kRot, pt.kRotDoubleOmega)),
    );
    const maxI = c.curveKvsI[c.curveKvsI.length - 1]?.inertia ?? 10;
    return {
      title: 'Qualitative Model: K_rot vs. Rotational Inertia I',
      subtitle: 'Straight line through the origin with slope ½ω² — dashed line shows 2ω (4× slope).',
      xLabel: 'Rotational Inertia I (kg·m²)',
      yLabel: 'K_rot (J)',
      xMin: 0,
      xMax: maxI,
      yMin: 0,
      yMax: maxK * 1.08,
      points: c.curveKvsI.map((pt) => ({ x: pt.inertia, y: pt.kRot })),
      secondaryPoints: c.curveKvsI.map((pt) => ({ x: pt.inertia, y: pt.kRotDoubleOmega })),
      secondaryLabel: 'At 2ω (4× slope)',
      currentMarker: {
        x: c.inertiaKgM2,
        y: c.kRotJ,
        label: `I=${c.inertiaKgM2.toFixed(2)}`,
      },
      keyFeatures: [
        'Linear proportionality through (0, 0): doubling I at fixed ω doubles K_rot.',
        'Slope equals ½ω², increasing quadratically with angular speed.',
      ],
    };
  }

  if (p.mode === 'fixed_axis_equiv') {
    const f = res.fixedAxis;
    const maxK = Math.max(20, ...f.curveKvsRadius.map((pt) => pt.kRotAxis));
    return {
      title: 'Fixed-Axis K_rot(r) vs. Translational ½m(rω)²',
      subtitle: f.isPointMassPureEquiv
        ? 'Curves coincide identically: ½(mr²)ω² ≡ ½mv² for a point mass about a fixed axis (EK 6.1.A.1.i).'
        : 'Solid curve ½I_Pω² exceeds ½mv_cm² by the spin term ½I_cmω² (parallel axis theorem).',
      xLabel: 'Axis Distance r (m)',
      yLabel: 'Energy (J)',
      xMin: 0.2,
      xMax: 2.2,
      yMin: 0,
      yMax: maxK * 1.1,
      points: f.curveKvsRadius.map((pt) => ({ x: pt.r, y: pt.kRotAxis })),
      secondaryPoints: f.curveKvsRadius.map((pt) => ({ x: pt.r, y: pt.kTransCm })),
      secondaryLabel: '½ m v_cm²',
      currentMarker: {
        x: p.orbitRadiusM,
        y: f.kRotAboutAxisJ,
        label: `K=${f.kRotAboutAxisJ.toFixed(1)} J`,
      },
      keyFeatures: [
        'Both energies scale quadratically with r at fixed ω because I ∝ r² and v = rω.',
        f.isPointMassPureEquiv
          ? 'Exact overlap confirms rotational and translational views describe the SAME kinetic energy.'
          : 'Gap between curves equals ½I_cmω², proving ½I_Pω² = ½mv_cm² + ½I_cmω².',
      ],
    };
  }

  if (p.mode === 'rolling_energy_split') {
    const r = res.rolling;
    const maxK = Math.max(30, ...r.curveEnergyVsV.map((pt) => pt.kTotal));
    return {
      title: 'Rolling Energy Partition vs. CM Speed v_cm',
      subtitle: 'K_total = K_trans + K_rot (EK 6.1.A.1.ii): all three curves are parabolas with fixed ratio c : 1.',
      xLabel: 'Center-of-Mass Speed v_cm (m/s)',
      yLabel: 'Kinetic Energy (J)',
      xMin: 0,
      xMax: 8,
      yMin: 0,
      yMax: maxK * 1.08,
      points: r.curveEnergyVsV.map((pt) => ({ x: pt.v, y: pt.kTotal })),
      secondaryPoints: r.curveEnergyVsV.map((pt) => ({ x: pt.v, y: pt.kTrans })),
      secondaryLabel: 'K_trans (½Mv²)',
      tertiaryPoints: r.curveEnergyVsV.map((pt) => ({ x: pt.v, y: pt.kRot })),
      tertiaryLabel: 'K_rot (½Iω²)',
      currentMarker: {
        x: Math.min(8, r.vCmMps),
        y: r.kTotalJ,
        label: `K_tot=${r.kTotalJ.toFixed(1)} J`,
      },
      keyFeatures: [
        `For ${r.shapeLabel} (c = ${r.shapeFraction}), K_rot stays a constant ${r.rotSharePct.toFixed(1)}% of K_total in pure rolling.`,
        'Total kinetic energy parabola sits strictly above K_trans whenever ω ≠ 0.',
      ],
    };
  }

  const cmp = res.comparison;
  const maxK = Math.max(
    25,
    ...cmp.curveAvsB.map((pt) => Math.max(pt.kA, pt.kB)),
  );
  return {
    title: 'Dual-Rotor Comparison: K_A(ω) vs. K_B(ω)',
    subtitle: 'Compare parabola steepness (set by I_A vs. I_B) across positive and negative angular velocities.',
    xLabel: 'Signed Angular Velocity ω (rad/s)',
    yLabel: 'K_rot (J)',
    xMin: -8,
    xMax: 8,
    yMin: 0,
    yMax: maxK * 1.08,
    points: cmp.curveAvsB.map((pt) => ({ x: pt.omega, y: pt.kA })),
    secondaryPoints: cmp.curveAvsB.map((pt) => ({ x: pt.omega, y: pt.kB })),
    secondaryLabel: `Rotor B (${cmp.rotorB.shapeLabel})`,
    currentMarker: {
      x: Math.max(-8, Math.min(8, cmp.rotorA.omegaRadS)),
      y: cmp.rotorA.kRotJ,
      label: `A:${cmp.rotorA.kRotJ.toFixed(1)} J`,
    },
    keyFeatures: [
      `Rotor A parabola curvature ∝ I_A = ${cmp.rotorA.inertiaKgM2.toFixed(2)} vs. Rotor B ∝ I_B = ${cmp.rotorB.inertiaKgM2.toFixed(2)} kg·m².`,
      'Both curves remain ≥ 0 everywhere; combined energy K_sys = K_A + K_B is purely additive.',
    ],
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
  presetParams: Partial<RotKe61Params>;
}

export function buildSkill2CScenarios(): Skill2CScenario[] {
  return [
    {
      id: '2c-disk-vs-hoop-same-omega',
      ekRef: 'EK 6.1.A.1',
      question:
        'A solid disk (I = ½MR²) and a thin hoop (I = MR²) of identical mass M and radius R spin at the same |ω| (even in opposite directions). How does K_hoop compare to K_disk?',
      relation: 'K_hoop / K_disk = I_hoop / I_disk',
      options: [
        { id: '0.5x', label: 'K_hoop = ½ K_disk' },
        { id: '1x', label: 'K_hoop = K_disk' },
        { id: '2x', label: 'K_hoop = 2 K_disk' },
        { id: '4x', label: 'K_hoop = 4 K_disk' },
      ],
      correctOptionId: '2x',
      explanation:
        'All hoop mass sits at maximum radius R (faster linear speed v = Rω), giving I_hoop = 2 I_disk and thus K_hoop = 2 K_disk regardless of spin direction.',
      presetParams: {
        mode: 'scalar_comparison',
        rotorAShape: 'solid_disk',
        rotorAMassKg: 4.0,
        rotorARadiusM: 1.0,
        rotorAOmegaRadS: 4.0,
        rotorBShape: 'thin_hoop',
        rotorBMassKg: 4.0,
        rotorBRadiusM: 1.0,
        rotorBOmegaRadS: -4.0,
      },
    },
    {
      id: '2c-double-omega-vs-double-I',
      ekRef: 'EK 6.1.A.1',
      question:
        'Rotor A has inertia I and spins at 2ω. Rotor B has inertia 2I and spins at ω. Compare their rotational kinetic energies K_A and K_B.',
      relation: 'K_A = ½I(2ω)²  vs.  K_B = ½(2I)ω²',
      options: [
        { id: 'A=2B', label: 'K_A = 2 K_B' },
        { id: 'A=B', label: 'K_A = K_B' },
        { id: 'A=4B', label: 'K_A = 4 K_B' },
        { id: 'B=2A', label: 'K_B = 2 K_A' },
      ],
      correctOptionId: 'A=2B',
      explanation:
        'K_rot scales quadratically with ω (4×) but only linearly with I (2×): K_A = 4(½Iω²) while K_B = 2(½Iω²), so K_A = 2 K_B.',
      presetParams: {
        mode: 'scalar_comparison',
        rotorAShape: 'solid_disk',
        rotorAMassKg: 4.0,
        rotorARadiusM: 1.0,
        rotorAOmegaRadS: 6.0,
        rotorBShape: 'thin_hoop',
        rotorBMassKg: 4.0,
        rotorBRadiusM: 1.0,
        rotorBOmegaRadS: 3.0,
      },
    },
    {
      id: '2c-rolling-hoop-vs-sphere',
      ekRef: 'EK 6.1.A.1.ii',
      question:
        'A solid sphere (c = 2/5) and a thin hoop (c = 1) of equal mass M roll without slipping at the same center-of-mass speed v_cm. Which has greater total kinetic energy K_total?',
      relation: 'K_total = ½Mv_cm²(1 + c)',
      options: [
        { id: 'same', label: 'Equal K_total' },
        { id: 'sphere', label: 'Solid Sphere (greater)' },
        { id: 'hoop', label: 'Thin Hoop (10/7× greater)' },
        { id: 'dependsR', label: 'Depends on radius R' },
      ],
      correctOptionId: 'hoop',
      explanation:
        'Both have identical K_trans = ½Mv_cm², but K_rot = c·K_trans is larger for the hoop (c = 1 ⇒ K_tot = Mv_cm²) than the sphere (c = 2/5 ⇒ K_tot = 0.7 Mv_cm²), giving 1 / 0.7 = 10/7×.',
      presetParams: {
        mode: 'rolling_energy_split',
        rollingShape: 'thin_hoop',
        rollingConstraint: 'pure_rolling',
        rollingMassKg: 4.0,
        rollingRadiusM: 0.5,
        rollingVcmMps: 4.0,
      },
    },
    {
      id: '2c-inner-vs-outer-element',
      ekRef: 'EK 6.1.A.2',
      question:
        'On a rigid wheel spinning with a stationary CM, two equal-mass paint dots sit at r₁ = 0.5R and r₂ = R. How does the kinetic energy of the outer dot compare to the inner dot?',
      relation: 'ΔK = ½m(rω)² ∝ r²',
      options: [
        { id: '1x', label: '1× (Same ω)' },
        { id: '2x', label: '2× (Twice the speed)' },
        { id: '4x', label: '4× (Quadruple energy)' },
        { id: '0x', label: 'Both zero (v_cm = 0)' },
      ],
      correctOptionId: '4x',
      explanation:
        'Both dots share the same ω, so v₂ = 2v₁; because linear kinetic energy scales with v², the outer dot carries 2² = 4× as much kinetic energy.',
      presetParams: {
        mode: 'cm_at_rest_elements',
        rotorShape: 'solid_disk',
        rotorMassKg: 4.0,
        rotorRadiusM: 1.0,
        rotorOmegaRadS: 5.0,
      },
    },
  ];
}

export interface Skill3BStep {
  stepNumber: number;
  title: string;
  lawApplied: string;
  claimStatement: string;
  liveNumeric: string;
}

export interface Skill3BApplication {
  title: string;
  objectiveTag: string;
  steps: Skill3BStep[];
  finalLaw: string;
  finalClaim: string;
}

export function buildSkill3BApplication(p: RotKe61Params, res: RotKe61Result): Skill3BApplication {
  if (p.mode === 'cm_at_rest_elements') {
    const c = res.cmLab;
    return {
      title: 'Applying K_rot = ½Iω² to a Stationary-CM Rigid Body',
      objectiveTag: 'EK 6.1.A.1 & 6.1.A.2',
      steps: [
        {
          stepNumber: 1,
          title: 'Connect Microscopic Linear Speeds to ω',
          lawApplied: 'v_i = r_i |ω|  ⇒  K_i = ½ m_i v_i² = ½ m_i r_i² ω²',
          claimStatement:
            'Although the center of mass has v_cm = 0, every point at r_i > 0 moves with nonzero linear speed and carries positive kinetic energy.',
          liveNumeric: `Rim v = ${c.rimSpeedMps.toFixed(2)} m/s,  Mid v = ${c.midSpeedMps.toFixed(2)} m/s,  v_cm = 0.00 m/s`,
        },
        {
          stepNumber: 2,
          title: 'Factor Out Common ω² Across Rigid System',
          lawApplied: 'K_rot = Σ(½ m_i r_i² ω²) = ½ (Σ m_i r_i²) ω² = ½ I ω²',
          claimStatement:
            'Because all points in a rigid body share identical ω, summing individual point energies yields ½Iω² exactly.',
          liveNumeric: `Σ ΔK_i = ${c.sumDiscreteElementsJ.toFixed(2)} J  ≡  ½(${c.inertiaKgM2.toFixed(2)})(${c.omegaRadS.toFixed(1)})² = ${c.kRotJ.toFixed(2)} J`,
        },
        {
          stepNumber: 3,
          title: 'Apply Scalar Property of Energy',
          lawApplied: 'K_rot(−ω) = ½ I (−ω)² = +½ I ω² ≥ 0',
          claimStatement:
            'Reversing rotation direction changes the sign of ω, never the value or sign of K_rot.',
          liveNumeric: `ω = ${c.omegaRadS >= 0 ? '+' : ''}${c.omegaRadS.toFixed(1)} rad/s  ⇒  K_rot = +${c.kRotJ.toFixed(2)} J`,
        },
      ],
      finalLaw: 'K_rot = ½ I ω² = Σ ½ m_i v_i²  (Scalar ≥ 0)',
      finalClaim: `Stationary CM (${c.vCmMps.toFixed(1)} m/s) stores K_rot = ${c.kRotJ.toFixed(2)} J purely in constituent particle motion.`,
    };
  }

  if (p.mode === 'fixed_axis_equiv') {
    const f = res.fixedAxis;
    return {
      title: 'Fixed-Axis Rotational & Translational Equivalence',
      objectiveTag: 'EK 6.1.A.1.i',
      steps: [
        {
          stepNumber: 1,
          title: 'Compute Inertia About Fixed Axis',
          lawApplied: f.isPointMassPureEquiv ? 'I_axis = m r²' : 'I_P = I_cm + m d² (Parallel Axis)',
          claimStatement:
            'Measuring rotational inertia directly about the fixed rotation axis encodes the orbital motion of the center of mass.',
          liveNumeric: `I_axis = ${f.inertiaAboutAxisKgM2.toFixed(2)} kg·m²  (I_cm = ${f.inertiaCmKgM2.toFixed(2)}, mr² = ${f.parallelAxisShiftKgM2.toFixed(2)})`,
        },
        {
          stepNumber: 2,
          title: 'Substitute Kinematic Relation v_cm = r|ω|',
          lawApplied: f.isPointMassPureEquiv
            ? 'K_rot = ½(mr²)ω² = ½m(rω)² = ½mv² = K_trans'
            : 'K_rot,P = ½(I_cm + md²)ω² = ½I_cmω² + ½m(dω)²',
          claimStatement: f.isPointMassPureEquiv
            ? 'For an orbiting point mass, rotational kinetic energy about the fixed axis IS its translational kinetic energy — never add them twice!'
            : 'Evaluating ½I_Pω² about the fixed/instantaneous axis reproduces K_rot,cm + K_trans automatically.',
          liveNumeric: `½I_axis ω² = ${f.kRotAboutAxisJ.toFixed(2)} J  |  K_tr + K_cm = ${f.kSumCmPlusTransJ.toFixed(2)} J`,
        },
      ],
      finalLaw: f.axisFormula,
      finalClaim: `Exact match (Δ = ${f.equivalenceDeltaJ.toFixed(4)} J): Total K = ${f.kTotalJ.toFixed(2)} J.`,
    };
  }

  if (p.mode === 'rolling_energy_split') {
    const r = res.rolling;
    return {
      title: 'Decomposing Total Kinetic Energy of a Rigid System',
      objectiveTag: 'EK 6.1.A.1.ii',
      steps: [
        {
          stepNumber: 1,
          title: 'Translational Kinetic Energy of CM',
          lawApplied: 'K_trans = ½ M v_cm²',
          claimStatement:
            'Tracks the kinetic energy the entire mass M would have if moving together at the center-of-mass velocity.',
          liveNumeric: `K_trans = ½(${p.rollingMassKg.toFixed(1)})(${r.vCmMps.toFixed(2)})² = ${r.kTransJ.toFixed(2)} J (${r.transSharePct.toFixed(1)}%)`,
        },
        {
          stepNumber: 2,
          title: 'Rotational Kinetic Energy About CM',
          lawApplied: `K_rot = ½ I_cm ω²  with  I_cm = (${r.shapeFraction})MR²`,
          claimStatement:
            'Adds the kinetic energy of internal rotation relative to the translating center of mass.',
          liveNumeric: `K_rot = ½(${r.inertiaCmKgM2.toFixed(2)})(${r.omegaRadS.toFixed(2)})² = ${r.kRotJ.toFixed(2)} J (${r.rotSharePct.toFixed(1)}%)`,
        },
        {
          stepNumber: 3,
          title: 'Sum Scalar Contributions for Total K',
          lawApplied: r.isPureRolling
            ? 'K_total = K_trans + K_rot = ½Mv_cm²(1 + c)'
            : 'K_total = ½Mv_cm² + ½I_cmω²',
          claimStatement:
            'For pure rolling, mass distribution factor c uniquely sets the rotational fraction c / (1 + c), independent of M, R, or speed.',
          liveNumeric: `K_total = ${r.kTransJ.toFixed(2)} + ${r.kRotJ.toFixed(2)} = ${r.kTotalJ.toFixed(2)} J`,
        },
      ],
      finalLaw: 'K_total = ½ M v_cm² + ½ I_cm ω²',
      finalClaim: `${r.shapeLabel}: ${r.transSharePct.toFixed(1)}% translational + ${r.rotSharePct.toFixed(1)}% rotational = ${r.kTotalJ.toFixed(2)} J.`,
    };
  }

  const cmp = res.comparison;
  return {
    title: 'Scalar Energy Addition Across Multi-Body Rotating Systems',
    objectiveTag: 'EK 6.1.A.3',
    steps: [
      {
        stepNumber: 1,
        title: 'Evaluate Each Component Scalar Energy',
        lawApplied: 'K_A = ½ I_A ω_A² ≥ 0,   K_B = ½ I_B ω_B² ≥ 0',
        claimStatement:
          'Squaring angular velocity guarantees both component energies are strictly non-negative scalars.',
        liveNumeric: `K_A = ${cmp.rotorA.kRotJ.toFixed(2)} J (${cmp.rotorA.spinSense})  |  K_B = ${cmp.rotorB.kRotJ.toFixed(2)} J (${cmp.rotorB.spinSense})`,
      },
      {
        stepNumber: 2,
        title: 'Add Scalar Energies Without Cancellation',
        lawApplied: 'K_sys = K_A + K_B  (never K_A − K_B!)',
        claimStatement:
          'Even when two rotors spin in opposite directions (ω_A > 0, ω_B < 0), their kinetic energies ALWAYS add rather than cancel.',
        liveNumeric: `K_sys = ${cmp.rotorA.kRotJ.toFixed(2)} + ${cmp.rotorB.kRotJ.toFixed(2)} = ${cmp.totalSystemKeJ.toFixed(2)} J`,
      },
    ],
    finalLaw: 'K_sys = Σ ½ I_k ω_k² ≥ 0',
    finalClaim: `${cmp.comparisonVerdict} — Combined scalar K_sys = ${cmp.totalSystemKeJ.toFixed(2)} J.`,
  };
}

export interface Skill3CClaimItem {
  id: string;
  ekRef: string;
  claim: string;
  verdict: 'supported' | 'refuted';
  evidenceReasoning: string;
  presetLabel: string;
  presetParams: Partial<RotKe61Params>;
}

export function buildSkill3CClaims(): Skill3CClaimItem[] {
  return [
    {
      id: '3c-stationary-cm-zero-ke',
      ekRef: 'EK 6.1.A.2',
      claim:
        '“Because a mounted flywheel’s center of mass remains completely at rest (v_cm = 0), its total kinetic energy must be zero.”',
      verdict: 'refuted',
      evidenceReasoning:
        'Refuted! By EK 6.1.A.2, individual mass points away from the axle move at linear speeds v_i = r_i|ω| > 0, giving nonzero total kinetic energy K_rot = Σ(½m_i v_i²) = ½Iω² > 0.',
      presetLabel: 'Test Stationary CM',
      presetParams: {
        mode: 'cm_at_rest_elements',
        rotorShape: 'solid_disk',
        rotorMassKg: 4.0,
        rotorRadiusM: 1.0,
        rotorOmegaRadS: 5.0,
      },
    },
    {
      id: '3c-opposite-spin-cancellation',
      ekRef: 'EK 6.1.A.3',
      claim:
        '“Two identical solid disks spinning at +4 rad/s (CCW) and −4 rad/s (CW) form a two-disk system with zero total rotational kinetic energy.”',
      verdict: 'refuted',
      evidenceReasoning:
        'Refuted! By EK 6.1.A.3, rotational kinetic energy is a non-negative scalar: K_A = ½I(+4)² and K_B = ½I(−4)² are both positive, so K_sys = K_A + K_B = 2K_A > 0.',
      presetLabel: 'Test Opposite Spins',
      presetParams: {
        mode: 'scalar_comparison',
        rotorAShape: 'solid_disk',
        rotorAMassKg: 4.0,
        rotorARadiusM: 1.0,
        rotorAOmegaRadS: 4.0,
        rotorBShape: 'solid_disk',
        rotorBMassKg: 4.0,
        rotorBRadiusM: 1.0,
        rotorBOmegaRadS: -4.0,
      },
    },
    {
      id: '3c-double-count-point-mass',
      ekRef: 'EK 6.1.A.1.i',
      claim:
        '“For a small mass m orbiting a fixed post at radius r and speed v = rω, its total kinetic energy is ½mv² + ½(mr²)ω² = mv².”',
      verdict: 'refuted',
      evidenceReasoning:
        'Refuted! By EK 6.1.A.1.i, ½(mr²)ω² is mathematically equivalent to ½mv² — they are two descriptions of the exact same energy, so adding them double-counts K_total = ½mv².',
      presetLabel: 'Test Orbiting Mass',
      presetParams: {
        mode: 'fixed_axis_equiv',
        fixedAxisSetup: 'point_orbit',
        orbitMassKg: 3.0,
        orbitRadiusM: 1.2,
        orbitOmegaRadS: 4.0,
      },
    },
    {
      id: '3c-hoop-fifty-fifty-split',
      ekRef: 'EK 6.1.A.1.ii',
      claim:
        '“A thin hoop (I_cm = MR²) rolling without slipping splits its total kinetic energy exactly 50% translational and 50% rotational at every speed.”',
      verdict: 'supported',
      evidenceReasoning:
        'Supported! With ω = v_cm/R, K_rot = ½(MR²)(v_cm/R)² = ½Mv_cm² = K_trans, so K_rot / K_total = 1/(1+1) = 50.0% regardless of M, R, or speed.',
      presetLabel: 'Test Rolling Hoop',
      presetParams: {
        mode: 'rolling_energy_split',
        rollingShape: 'thin_hoop',
        rollingConstraint: 'pure_rolling',
        rollingMassKg: 4.0,
        rollingRadiusM: 0.5,
        rollingVcmMps: 4.0,
      },
    },
  ];
}
