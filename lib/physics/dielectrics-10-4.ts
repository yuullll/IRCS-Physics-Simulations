// Pure SI-consistent physics engine for AP Physics C: E&M — Topic 10.4: Dielectrics
// Follows College Board AP Physics C: E&M CED Topic 10.4 (LO 10.4.A, EKs 10.4.A.1–10.4.A.5)

export const EPSILON_0 = 8.8541878128e-12; // F/m

export type Dielectrics104Mode =
  | 'dipole_polarization'
  | 'isolated_vs_battery'
  | 'partial_slab'
  | 'unknown_kappa_lab';

export type ConnectionMode = 'isolated' | 'battery';
export type SlabKind = 'dielectric' | 'conductor';
export type LabMethod = 'capacitance_slope' | 'isolated_voltmeter';

export interface DielectricMaterialPreset {
  id: string;
  name: string;
  kappa: number;
  tintHex: string;
  accentHex: string;
  note: string;
}

export const DIELECTRIC_MATERIALS: DielectricMaterialPreset[] = [
  {
    id: 'vacuum',
    name: 'Vacuum / Air',
    kappa: 1.0,
    tintHex: '#38bdf8',
    accentHex: '#7dd3fc',
    note: 'No bound dipoles; ε = ε₀ and E_ind = 0.',
  },
  {
    id: 'teflon',
    name: 'Teflon (PTFE)',
    kappa: 2.1,
    tintHex: '#2dd4bf',
    accentHex: '#5eead4',
    note: 'Nonpolar polymer with modest induced dipole polarization.',
  },
  {
    id: 'paper',
    name: 'Waxed Paper',
    kappa: 3.7,
    tintHex: '#fbbf24',
    accentHex: '#fcd34d',
    note: 'Classic rolled-capacitor insulator; cuts isolated E to 27%.',
  },
  {
    id: 'glass',
    name: 'Pyrex Glass',
    kappa: 5.0,
    tintHex: '#60a5fa',
    accentHex: '#93c5fd',
    note: 'Strong ionic & dipolar polarization; 5× vacuum capacitance.',
  },
  {
    id: 'mica',
    name: 'Mica Sheet',
    kappa: 7.0,
    tintHex: '#a78bfa',
    accentHex: '#c4b5fd',
    note: 'High-stability mineral dielectric with high breakdown strength.',
  },
  {
    id: 'ceramic',
    name: 'Ceramic (TiO₂)',
    kappa: 10.0,
    tintHex: '#f472b6',
    accentHex: '#f9a8d4',
    note: 'Strong bound dipole alignment; reduces isolated E by 10×.',
  },
];

export interface MysterySample {
  id: 'sampleA' | 'sampleB' | 'sampleC' | 'sampleD';
  label: string;
  trueKappa: number;
  materialName: string;
  tintHex: string;
}

export const MYSTERY_SAMPLES: MysterySample[] = [
  {
    id: 'sampleA',
    label: 'Sample A (Opaque White)',
    trueKappa: 2.25,
    materialName: 'Polyethylene',
    tintHex: '#cbd5e1',
  },
  {
    id: 'sampleB',
    label: 'Sample B (Amber Film)',
    trueKappa: 3.55,
    materialName: 'Mylar Polyester',
    tintHex: '#f59e0b',
  },
  {
    id: 'sampleC',
    label: 'Sample C (Clear Plate)',
    trueKappa: 4.9,
    materialName: 'Borosilicate Glass',
    tintHex: '#38bdf8',
  },
  {
    id: 'sampleD',
    label: 'Sample D (Violet Wafer)',
    trueKappa: 6.8,
    materialName: 'Ruby Mica',
    tintHex: '#a855f7',
  },
];

export interface Dielectrics104Config {
  mode: Dielectrics104Mode;
  connectionMode: ConnectionMode;
  slabKind: SlabKind;
  areaCm2: number; // 50..400 cm^2
  separationMm: number; // 2.0..10.0 mm
  sourceVoltageV: number; // 2.0..30.0 V
  kappa: number; // 1.0..10.0
  insertionPct: number; // 0..100 %
  labSampleId: MysterySample['id'];
  labMethod: LabMethod;
  showFieldVectors: boolean;
  showDipoles: boolean;
  showBoundCharges: boolean;
}

export const DEFAULT_DIELECTRICS_104_CONFIG: Dielectrics104Config = {
  mode: 'dipole_polarization',
  connectionMode: 'isolated',
  slabKind: 'dielectric',
  areaCm2: 200,
  separationMm: 4.0,
  sourceVoltageV: 12.0,
  kappa: 5.0,
  insertionPct: 100,
  labSampleId: 'sampleC',
  labMethod: 'capacitance_slope',
  showFieldVectors: true,
  showDipoles: true,
  showBoundCharges: true,
};

export interface Dielectrics104Metrics {
  areaM2: number;
  plateSideM: number;
  separationM: number;
  effectiveKappa: number;
  insertionFraction: number;
  permittivityFPerM: number; // ε = κ ε₀

  // Vacuum baseline (f = 0, κ = 1)
  C0_F: number;
  C0_pF: number;
  Q0_C: number;
  Q0_nC: number;
  V0_V: number;
  E0_VPerM: number;
  E0_kVPerM: number;
  U0_J: number;
  U0_nJ: number;

  // Current live state (accounts for insertionFraction, connectionMode, slabKind)
  C_F: number;
  C_pF: number;
  Q_C: number;
  Q_nC: number;
  V_V: number;
  E_net_VPerM: number;
  E_net_kVPerM: number;
  E_insideSlab_VPerM: number;
  E_freeSlab_VPerM: number;
  E_induced_VPerM: number;
  U_J: number;
  U_nJ: number;
  deltaU_nJ: number;
  batteryWork_nJ: number;
  deltaQ_nC: number;

  // Surface charge densities & polarization
  sigmaFreePlate_nCPerM2: number;
  sigmaBoundSlab_nCPerM2: number;
  dipoleAlignmentFactor: number; // 0..1 visual alignment strength
  pullForce_uN: number; // electrostatic pull-in force in μN (0 when f=0 or f=1 or κ=1)

  // Dimensionless ratios relative to vacuum baseline
  ratioC: number;
  ratioQ: number;
  ratioV: number;
  ratioE: number;
  ratioU: number;

  // Conductor contrast reference thickness fraction (when slabKind === 'conductor')
  conductorThicknessFraction: number;
}

export interface ScalingRow {
  quantity: string;
  symbol: string;
  isolatedFormula: string;
  isolatedFactor: number;
  isolatedTrend: 'up' | 'down' | 'const';
  batteryFormula: string;
  batteryFactor: number;
  batteryTrend: 'up' | 'down' | 'const';
}

export interface GraphCurvePoint {
  x: number;
  y1: number;
  y2?: number;
}

export interface CalculationStep {
  step: number;
  label: string;
  equation: string;
  substitution: string;
  result: string;
}

export interface LabTrialPoint {
  id: string;
  insertionFraction: number;
  capacitance_pF: number;
  voltage_V: number;
  invVoltage_perV: number;
}

export interface LabLinearFit {
  count: number;
  slope: number;
  intercept: number;
  estimatedKappa: number | null;
  rSquared: number | null;
}

export interface LabProcedureStep {
  id: string;
  title: string;
  detail: string;
  essentialFor: LabMethod | 'both';
}

export interface ClaimScenario104 {
  id: string;
  ekTag: string;
  title: string;
  prompt: string;
  preset: Partial<Dielectrics104Config>;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const CONDUCTOR_THICKNESS_FRACTION = 0.65;

export function getMysterySample(id: MysterySample['id']): MysterySample {
  return MYSTERY_SAMPLES.find((s) => s.id === id) ?? MYSTERY_SAMPLES[2];
}

export function getEffectiveKappa(config: Dielectrics104Config): number {
  if (config.mode === 'unknown_kappa_lab') {
    return getMysterySample(config.labSampleId).trueKappa;
  }
  return Math.max(1, Math.min(10, config.kappa));
}

export function computeDielectrics104Metrics(
  config: Dielectrics104Config
): Dielectrics104Metrics {
  const areaM2 = Math.max(1e-4, config.areaCm2 * 1e-4);
  const plateSideM = Math.sqrt(areaM2);
  const separationM = Math.max(1e-3, config.separationMm * 1e-3);
  const V0_V = Math.max(0.5, config.sourceVoltageV);
  const effectiveKappa = getEffectiveKappa(config);
  const insertionFraction = Math.max(0, Math.min(1, config.insertionPct / 100));

  const C0_F = (EPSILON_0 * areaM2) / separationM;
  const Q0_C = C0_F * V0_V;
  const E0_VPerM = V0_V / separationM;
  const U0_J = 0.5 * C0_F * V0_V * V0_V;

  const isConductorMode =
    config.mode === 'dipole_polarization' && config.slabKind === 'conductor';

  const effectiveConnection: ConnectionMode =
    config.mode === 'dipole_polarization'
      ? 'isolated'
      : config.mode === 'unknown_kappa_lab'
        ? config.labMethod === 'isolated_voltmeter'
          ? 'isolated'
          : 'battery'
        : config.connectionMode;

  let C_F: number;
  let Q_C: number;
  let V_V: number;
  let E_net_VPerM: number;
  let E_insideSlab_VPerM: number;
  let E_freeSlab_VPerM: number;
  let E_induced_VPerM: number;
  let U_J: number;
  let pullForce_N = 0;

  if (isConductorMode) {
    // Neutral conducting slab of thickness t_c = 0.65 * d inserted in an isolated capacitor
    // Free charges migrate to slab surfaces: E_inside = 0, E_ind = E_0, gap shrinks to d - t_c.
    const tFrac = CONDUCTOR_THICKNESS_FRACTION * insertionFraction;
    const ratioConductor = 1 / Math.max(0.1, 1 - tFrac);
    C_F = C0_F * ratioConductor;
    Q_C = Q0_C;
    V_V = Q_C / C_F;
    E_net_VPerM = E0_VPerM; // field in the air gap remains E_0
    E_insideSlab_VPerM = insertionFraction > 0.05 ? 0 : E0_VPerM;
    E_freeSlab_VPerM = E0_VPerM;
    E_induced_VPerM = insertionFraction > 0.05 ? E0_VPerM : 0;
    U_J = (Q_C * Q_C) / (2 * C_F);
    pullForce_N = 0;
  } else {
    const ratioC = 1 + (effectiveKappa - 1) * insertionFraction;
    C_F = C0_F * ratioC;
    const dCdx = (C0_F * (effectiveKappa - 1)) / plateSideM;

    if (effectiveConnection === 'isolated') {
      Q_C = Q0_C;
      V_V = Q_C / C_F;
      E_net_VPerM = V_V / separationM;
      E_insideSlab_VPerM = E_net_VPerM;
      E_freeSlab_VPerM = effectiveKappa * E_net_VPerM;
      E_induced_VPerM =
        insertionFraction > 0.001
          ? Math.max(0, (effectiveKappa - 1) * E_net_VPerM)
          : 0;
      U_J = (Q_C * Q_C) / (2 * C_F);
      if (
        insertionFraction > 0.001 &&
        insertionFraction < 0.999 &&
        effectiveKappa > 1.001
      ) {
        pullForce_N = ((Q_C * Q_C) / (2 * C_F * C_F)) * dCdx;
      }
    } else {
      // Battery-connected: ΔV = V0 constant
      V_V = V0_V;
      Q_C = C_F * V_V;
      E_net_VPerM = V_V / separationM; // E = ΔV/d remains E0
      E_insideSlab_VPerM = E_net_VPerM;
      E_freeSlab_VPerM = effectiveKappa * E_net_VPerM;
      E_induced_VPerM =
        insertionFraction > 0.001
          ? Math.max(0, (effectiveKappa - 1) * E_net_VPerM)
          : 0;
      U_J = 0.5 * C_F * V_V * V_V;
      if (
        insertionFraction > 0.001 &&
        insertionFraction < 0.999 &&
        effectiveKappa > 1.001
      ) {
        pullForce_N = 0.5 * V_V * V_V * dCdx;
      }
    }
  }

  const deltaQ_C = Q_C - Q0_C;
  const batteryWork_J =
    effectiveConnection === 'battery' ? deltaQ_C * V0_V : 0;
  const permittivityFPerM = isConductorMode
    ? Number.POSITIVE_INFINITY
    : effectiveKappa * EPSILON_0;

  const sigmaFreePlate = isConductorMode
    ? Q_C / areaM2
    : insertionFraction > 0.001
      ? effectiveKappa * EPSILON_0 * E_net_VPerM
      : Q_C / areaM2;

  const sigmaBoundSlab = isConductorMode
    ? EPSILON_0 * E_induced_VPerM
    : EPSILON_0 * E_induced_VPerM;

  // Smooth dipole alignment factor: 0 at κ=1, rises monotonically toward ~0.95 at κ=10
  const dipoleAlignmentFactor = isConductorMode
    ? 1
    : effectiveKappa <= 1.001
      ? 0
      : Math.min(0.97, ((effectiveKappa - 1) / (effectiveKappa + 0.75)) * 1.12);

  const ratioC = C_F / C0_F;
  const ratioQ = Q_C / Q0_C;
  const ratioV = V_V / V0_V;
  const ratioE = isConductorMode ? 0 : E_insideSlab_VPerM / E0_VPerM;
  const ratioU = U_J / U0_J;

  return {
    areaM2,
    plateSideM,
    separationM,
    effectiveKappa,
    insertionFraction,
    permittivityFPerM,

    C0_F,
    C0_pF: C0_F * 1e12,
    Q0_C,
    Q0_nC: Q0_C * 1e9,
    V0_V,
    E0_VPerM,
    E0_kVPerM: E0_VPerM * 1e-3,
    U0_J,
    U0_nJ: U0_J * 1e9,

    C_F,
    C_pF: C_F * 1e12,
    Q_C,
    Q_nC: Q_C * 1e9,
    V_V,
    E_net_VPerM,
    E_net_kVPerM: E_net_VPerM * 1e-3,
    E_insideSlab_VPerM,
    E_freeSlab_VPerM,
    E_induced_VPerM,
    U_J,
    U_nJ: U_J * 1e9,
    deltaU_nJ: (U_J - U0_J) * 1e9,
    batteryWork_nJ: batteryWork_J * 1e9,
    deltaQ_nC: deltaQ_C * 1e9,

    sigmaFreePlate_nCPerM2: sigmaFreePlate * 1e9,
    sigmaBoundSlab_nCPerM2: sigmaBoundSlab * 1e9,
    dipoleAlignmentFactor,
    pullForce_uN: pullForce_N * 1e6,

    ratioC,
    ratioQ,
    ratioV,
    ratioE,
    ratioU,
    conductorThicknessFraction: CONDUCTOR_THICKNESS_FRACTION,
  };
}

/**
 * Generates side-by-side scaling factors for AP Skill 2.D (Functional Dependence)
 * comparing Isolated (Q = const) vs. Battery-Connected (ΔV = const).
 */
export function buildScalingComparison(
  kappa: number,
  insertionFraction: number
): ScalingRow[] {
  const k = Math.max(1, kappa);
  const f = Math.max(0, Math.min(1, insertionFraction));
  const r = 1 + (k - 1) * f;
  const full = f >= 0.99;

  return [
    {
      quantity: 'Capacitance',
      symbol: 'C',
      isolatedFormula: full ? 'κ C₀' : 'C₀[1+(κ−1)f]',
      isolatedFactor: r,
      isolatedTrend: r > 1.005 ? 'up' : 'const',
      batteryFormula: full ? 'κ C₀' : 'C₀[1+(κ−1)f]',
      batteryFactor: r,
      batteryTrend: r > 1.005 ? 'up' : 'const',
    },
    {
      quantity: 'Free Charge',
      symbol: 'Q',
      isolatedFormula: 'Q₀ (const)',
      isolatedFactor: 1,
      isolatedTrend: 'const',
      batteryFormula: full ? 'κ Q₀' : 'r Q₀',
      batteryFactor: r,
      batteryTrend: r > 1.005 ? 'up' : 'const',
    },
    {
      quantity: 'Potential Diff.',
      symbol: 'ΔV',
      isolatedFormula: full ? 'ΔV₀ / κ' : 'ΔV₀ / r',
      isolatedFactor: 1 / r,
      isolatedTrend: r > 1.005 ? 'down' : 'const',
      batteryFormula: 'ΔV₀ (const)',
      batteryFactor: 1,
      batteryTrend: 'const',
    },
    {
      quantity: 'Electric Field',
      symbol: 'E',
      isolatedFormula: full ? 'E₀ / κ' : 'E₀ / r',
      isolatedFactor: 1 / r,
      isolatedTrend: r > 1.005 ? 'down' : 'const',
      batteryFormula: 'E₀ (const)',
      batteryFactor: 1,
      batteryTrend: 'const',
    },
    {
      quantity: 'Stored Energy',
      symbol: 'U_C',
      isolatedFormula: full ? 'U₀ / κ' : 'U₀ / r',
      isolatedFactor: 1 / r,
      isolatedTrend: r > 1.005 ? 'down' : 'const',
      batteryFormula: full ? 'κ U₀' : 'r U₀',
      batteryFactor: r,
      batteryTrend: r > 1.005 ? 'up' : 'const',
    },
  ];
}

/**
 * Generates quantitative curve datasets for AP Skill 1.B plotting.
 */
export function buildKappaSweepCurves(config: Dielectrics104Config): {
  capacitanceVsKappa: GraphCurvePoint[];
  fieldVsKappa: GraphCurvePoint[]; // y1 = Isolated E (kV/m), y2 = Battery E (kV/m)
  energyVsKappa: GraphCurvePoint[]; // y1 = Isolated U (nJ), y2 = Battery U (nJ)
} {
  const base = computeDielectrics104Metrics({ ...config, kappa: 1, insertionPct: 100 });
  const capacitanceVsKappa: GraphCurvePoint[] = [];
  const fieldVsKappa: GraphCurvePoint[] = [];
  const energyVsKappa: GraphCurvePoint[] = [];

  for (let i = 0; i <= 36; i++) {
    const k = 1 + (9 * i) / 36;
    capacitanceVsKappa.push({ x: k, y1: base.C0_pF * k });
    fieldVsKappa.push({
      x: k,
      y1: base.E0_kVPerM / k,
      y2: base.E0_kVPerM,
    });
    energyVsKappa.push({
      x: k,
      y1: base.U0_nJ / k,
      y2: base.U0_nJ * k,
    });
  }

  return { capacitanceVsKappa, fieldVsKappa, energyVsKappa };
}

export function buildInsertionSweepCurves(config: Dielectrics104Config): {
  capacitanceVsF: GraphCurvePoint[];
  energyVsF: GraphCurvePoint[]; // y1 = Isolated U (nJ), y2 = Battery U (nJ)
  forceVsF: GraphCurvePoint[]; // y1 = Isolated F (μN), y2 = Battery F (μN)
} {
  const capacitanceVsF: GraphCurvePoint[] = [];
  const energyVsF: GraphCurvePoint[] = [];
  const forceVsF: GraphCurvePoint[] = [];
  const k = getEffectiveKappa(config);

  for (let i = 0; i <= 40; i++) {
    const f = i / 40;
    const iso = computeDielectrics104Metrics({
      ...config,
      mode: 'partial_slab',
      connectionMode: 'isolated',
      kappa: k,
      insertionPct: f * 100,
    });
    const bat = computeDielectrics104Metrics({
      ...config,
      mode: 'partial_slab',
      connectionMode: 'battery',
      kappa: k,
      insertionPct: f * 100,
    });
    const isoForce =
      k > 1.001
        ? ((iso.U0_J * (k - 1)) / (iso.plateSideM * Math.pow(1 + (k - 1) * f, 2))) * 1e6
        : 0;
    const batForce =
      k > 1.001 ? ((bat.U0_J * (k - 1)) / bat.plateSideM) * 1e6 : 0;

    capacitanceVsF.push({ x: f, y1: iso.C_pF });
    energyVsF.push({ x: f, y1: iso.U_nJ, y2: bat.U_nJ });
    forceVsF.push({ x: f, y1: isoForce, y2: batForce });
  }

  return { capacitanceVsF, energyVsF, forceVsF };
}

/**
 * Generates step-by-step worked numerical pathway for AP Skill 2.B.
 */
export function buildCalculationPathway(
  config: Dielectrics104Config,
  metrics: Dielectrics104Metrics
): CalculationStep[] {
  const isConductor =
    config.mode === 'dipole_polarization' && config.slabKind === 'conductor';

  if (isConductor) {
    const tMm = config.separationMm * metrics.conductorThicknessFraction * metrics.insertionFraction;
    const dEffMm = Math.max(0.1, config.separationMm - tMm);
    return [
      {
        step: 1,
        label: 'Vacuum Capacitance C₀',
        equation: 'C₀ = ε₀ A / d',
        substitution: `(8.85×10⁻¹²)(${config.areaCm2}×10⁻⁴) / (${config.separationMm.toFixed(1)}×10⁻³)`,
        result: `${metrics.C0_pF.toFixed(2)} pF`,
      },
      {
        step: 2,
        label: 'Conductor Interior Field (10.4.A.1)',
        equation: 'E_inside = E₀ − E_ind = 0',
        substitution: `${metrics.E0_kVPerM.toFixed(2)} − ${metrics.E0_kVPerM.toFixed(2)} kV/m`,
        result: '0.00 kV/m (complete cancellation)',
      },
      {
        step: 3,
        label: 'Effective Air Gap & New Capacitance',
        equation: 'C = ε₀ A / (d − t)',
        substitution: `d_eff = ${config.separationMm.toFixed(1)} − ${tMm.toFixed(2)} = ${dEffMm.toFixed(2)} mm`,
        result: `${metrics.C_pF.toFixed(2)} pF (${metrics.ratioC.toFixed(2)}× C₀)`,
      },
      {
        step: 4,
        label: 'Isolated Potential Difference',
        equation: 'ΔV = Q₀ / C',
        substitution: `${metrics.Q0_nC.toFixed(3)} nC / ${metrics.C_pF.toFixed(2)} pF`,
        result: `${metrics.V_V.toFixed(2)} V`,
      },
    ];
  }

  const k = metrics.effectiveKappa;
  const f = metrics.insertionFraction;
  const isIsolated =
    config.mode === 'dipole_polarization' ||
    (config.mode !== 'unknown_kappa_lab' && config.connectionMode === 'isolated') ||
    (config.mode === 'unknown_kappa_lab' && config.labMethod === 'isolated_voltmeter');

  const epsScientific = (metrics.permittivityFPerM * 1e12).toFixed(2);

  return [
    {
      step: 1,
      label: 'Electric Permittivity (10.4.A.2)',
      equation: 'ε = κ ε₀',
      substitution: `${k.toFixed(2)} × 8.854 pF/m`,
      result: `${epsScientific} pF/m`,
    },
    {
      step: 2,
      label: 'Capacitance With Dielectric (10.4.A.5)',
      equation: f >= 0.999 ? 'C = κ C₀' : 'C = C₀ [1 + (κ − 1)f]',
      substitution:
        f >= 0.999
          ? `${k.toFixed(2)} × ${metrics.C0_pF.toFixed(2)} pF`
          : `${metrics.C0_pF.toFixed(2)} × [1 + (${(k - 1).toFixed(2)})(${f.toFixed(2)})]`,
      result: `${metrics.C_pF.toFixed(2)} pF`,
    },
    {
      step: 3,
      label: isIsolated
        ? 'Isolated Electric Field (10.4.A.4)'
        : 'Battery-Held Field & Charge (10.4.A.5)',
      equation: isIsolated ? 'E = E₀ / (C/C₀)' : 'Q = C ΔV₀,  E = ΔV₀ / d',
      substitution: isIsolated
        ? `${metrics.E0_kVPerM.toFixed(2)} kV/m / ${metrics.ratioC.toFixed(2)}`
        : `${metrics.C_pF.toFixed(2)} pF × ${metrics.V0_V.toFixed(1)} V`,
      result: isIsolated
        ? `${metrics.E_net_kVPerM.toFixed(2)} kV/m (ΔV = ${metrics.V_V.toFixed(2)} V)`
        : `${metrics.Q_nC.toFixed(3)} nC (E = ${metrics.E_net_kVPerM.toFixed(2)} kV/m)`,
    },
    {
      step: 4,
      label: 'Opposing Polarization Field (10.4.A.3)',
      equation: 'E_ind = E_free − E_net = (κ − 1)E_net',
      substitution: `(${(k - 1).toFixed(2)}) × ${metrics.E_net_kVPerM.toFixed(2)} kV/m`,
      result: `${(metrics.E_induced_VPerM * 1e-3).toFixed(2)} kV/m (opposes E₀)`,
    },
  ];
}

/**
 * Deterministic experimental measurement generator for Mode 4 (AP Skills 3.A, 1.B, 2.B).
 * Uses a small deterministic ±0.8% instrumentation ripple so students experience authentic data fitting.
 */
export function takeLabMeasurement(
  config: Dielectrics104Config,
  insertionFraction: number
): LabTrialPoint {
  const f = Math.max(0, Math.min(1, Number(insertionFraction.toFixed(2))));
  const sample = getMysterySample(config.labSampleId);
  const seed = sample.trueKappa * 37.3 + f * 91.7 + config.areaCm2 * 0.13;
  const ripple = Math.sin(seed) * 0.008; // ±0.8% realistic meter ripple

  const isoMetrics = computeDielectrics104Metrics({
    ...config,
    mode: 'unknown_kappa_lab',
    labMethod: 'isolated_voltmeter',
    insertionPct: f * 100,
  });

  const capNoise = f === 0 ? 1 : 1 + ripple;
  const voltNoise = f === 0 ? 1 : 1 - ripple;

  const capacitance_pF = Number((isoMetrics.C_pF * capNoise).toFixed(2));
  const voltage_V = Number((isoMetrics.V_V * voltNoise).toFixed(3));
  const invVoltage_perV = Number((1 / Math.max(0.01, voltage_V)).toFixed(4));

  return {
    id: `${config.labSampleId}-${Math.round(f * 100)}`,
    insertionFraction: f,
    capacitance_pF,
    voltage_V,
    invVoltage_perV,
  };
}

/**
 * Ordinary least squares fit for Mode 4 unknown κ determination:
 * - capacitance_slope: C(f) = C₀ + C₀(κ−1)f  =>  κ = 1 + slope / C₀
 * - isolated_voltmeter: 1/ΔV(f) = (1/V₀) + (1/V₀)(κ−1)f  =>  κ = 1 + slope * V₀
 */
export function computeLabLinearFit(
  trials: LabTrialPoint[],
  method: LabMethod,
  C0_pF: number,
  V0_V: number
): LabLinearFit {
  const count = trials.length;
  if (count < 2) {
    return { count, slope: 0, intercept: 0, estimatedKappa: null, rSquared: null };
  }

  const xs = trials.map((t) => t.insertionFraction);
  const ys = trials.map((t) =>
    method === 'capacitance_slope' ? t.capacitance_pF : t.invVoltage_perV
  );

  const meanX = xs.reduce((a, b) => a + b, 0) / count;
  const meanY = ys.reduce((a, b) => a + b, 0) / count;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < count; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  if (sxx < 1e-8) {
    return { count, slope: 0, intercept: meanY, estimatedKappa: null, rSquared: null };
  }

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  for (let i = 0; i < count; i++) {
    const pred = intercept + slope * xs[i];
    const diff = ys[i] - pred;
    ssRes += diff * diff;
  }
  const rSquared = syy > 1e-12 ? Math.max(0, 1 - ssRes / syy) : 1;

  const estimatedKappa =
    method === 'capacitance_slope'
      ? 1 + slope / Math.max(0.01, C0_pF)
      : 1 + slope * Math.max(0.1, V0_V);

  return {
    count,
    slope,
    intercept,
    estimatedKappa: Number(estimatedKappa.toFixed(2)),
    rSquared: Number(rSquared.toFixed(4)),
  };
}

export const LAB_PROCEDURE_STEPS: LabProcedureStep[] = [
  {
    id: 'step-zero',
    title: 'Measure Vacuum Baseline (f = 0)',
    detail:
      'Keep the dielectric slab completely outside the plates and record baseline C₀ (or initial isolated ΔV₀) while holding plate area A and separation d constant.',
    essentialFor: 'both',
  },
  {
    id: 'step-isolate',
    title: 'Open Switch to Isolate Plates (Q = const)',
    detail:
      'Disconnect the battery before inserting the slab so free charge Q₀ stays fixed; connect a high-impedance electrometer voltmeter that draws negligible current.',
    essentialFor: 'isolated_voltmeter',
  },
  {
    id: 'step-depths',
    title: 'Vary Insertion Fraction f = x / L Across ≥ 4 Trials',
    detail:
      'Slide the slab to distinct depths (e.g., 0%, 25%, 50%, 75%, 100%) using a millimeter scale while keeping slab thickness flush with the gap d.',
    essentialFor: 'both',
  },
  {
    id: 'step-linearize',
    title: 'Linearize & Extract κ From Slope (1.B & 2.B)',
    detail:
      'Plot C vs. f (slope m = C₀(κ − 1) ⇒ κ = 1 + m/C₀) or plot 1/ΔV vs. f (slope m = (κ − 1)/V₀ ⇒ κ = 1 + m V₀) to reduce single-point random error.',
    essentialFor: 'both',
  },
];

export const CLAIM_SCENARIOS_104: ClaimScenario104[] = [
  {
    id: 'claim-dipole-vs-conductor',
    ekTag: '10.4.A.1 & 10.4.A.3',
    title: 'Why Does a Dielectric Leave a Nonzero Field Inside?',
    prompt:
      'An isolated parallel-plate capacitor has field E₀. A dielectric slab (κ = 5) is inserted to fill the gap. Which claim accurately explains the interior electric field?',
    preset: {
      mode: 'dipole_polarization',
      slabKind: 'dielectric',
      kappa: 5.0,
      insertionPct: 100,
    },
    options: [
      'Free electrons flow across the dielectric until E_net = 0 inside.',
      'Bound dipoles align to create an opposing field E_ind < E₀, reducing E_net to E₀/5.',
      'Polarized dipoles reinforce E₀, increasing E_net to 5 E₀.',
      'Dielectrics block electric field lines only when connected to a battery.',
    ],
    correctIndex: 1,
    explanation:
      'In a dielectric (10.4.A.1), charges are bound to molecules rather than free to conduct. Their alignment produces an opposing field E_ind = E₀(1 − 1/κ) (10.4.A.3), lowering the isolated net field to E = E₀/κ = E₀/5 (10.4.A.4).',
  },
  {
    id: 'claim-isolated-energy',
    ekTag: '10.4.A.4 & 10.4.A.5',
    title: 'Isolated Capacitor: What Happens to U_C and ΔV?',
    prompt:
      'A capacitor is charged to ΔV₀, disconnected from the battery, and then filled with a ceramic dielectric (κ = 10). How do C, ΔV, and U_C change?',
    preset: {
      mode: 'isolated_vs_battery',
      connectionMode: 'isolated',
      kappa: 10.0,
      insertionPct: 100,
    },
    options: [
      'C increases by 10×, ΔV drops to ΔV₀/10, and U_C drops to U₀/10.',
      'C increases by 10×, ΔV stays ΔV₀, and U_C increases by 10×.',
      'C stays constant, ΔV drops to ΔV₀/10, and Q drops to Q₀/10.',
      'C increases by 10×, ΔV drops to ΔV₀/10, and U_C stays constant.',
    ],
    correctIndex: 0,
    explanation:
      'With the battery disconnected, Q = Q₀ is fixed. Inserting κ = 10 raises C = κC₀ (10.4.A.5), so ΔV = Q₀/C = ΔV₀/10 and U_C = Q₀²/(2C) = U₀/10; the lost electric energy went into mechanical work pulling the slab into the fringing field.',
  },
  {
    id: 'claim-battery-field',
    ekTag: '10.4.A.5',
    title: 'Battery Connected: Does the Electric Field Decrease?',
    prompt:
      'While a parallel-plate capacitor remains connected to an ideal 12 V battery, a Pyrex glass slab (κ = 5) is slid completely between the plates. What happens to E and Q?',
    preset: {
      mode: 'isolated_vs_battery',
      connectionMode: 'battery',
      kappa: 5.0,
      insertionPct: 100,
    },
    options: [
      'E drops to E₀/5 and Q stays Q₀.',
      'E remains E₀ = ΔV/d while Q increases to 5 Q₀.',
      'E increases to 5 E₀ and Q increases to 5 Q₀.',
      'Both E and Q remain unchanged because ΔV is fixed.',
    ],
    correctIndex: 1,
    explanation:
      'Because the battery fixes ΔV = V₀ and plate spacing d is fixed, E = ΔV/d = E₀ stays unchanged. Extra free charge ΔQ = (κ − 1)Q₀ flows onto the plates so Q = κQ₀ = 5Q₀, compensating the opposing bound dipole field.',
  },
  {
    id: 'claim-partial-pull',
    ekTag: '10.4.A.5 & 2.D',
    title: 'Half-Inserted Dielectric Slab Capacitance',
    prompt:
      'A dielectric with κ = 5 is inserted halfway (f = 0.50) between the plates of a vacuum capacitor C₀. What is the new capacitance C?',
    preset: {
      mode: 'partial_slab',
      connectionMode: 'battery',
      kappa: 5.0,
      insertionPct: 50,
    },
    options: [
      'C = 2.5 C₀',
      'C = 3.0 C₀',
      'C = 5.0 C₀',
      'C = 1.67 C₀',
    ],
    correctIndex: 1,
    explanation:
      'A partially inserted slab acts as two capacitors in parallel (each area A/2): C = C_vac + C_diel = (1/2)C₀ + (1/2)(κC₀) = C₀[1 + (5 − 1)(0.50)] = 3.0 C₀.',
  },
];
