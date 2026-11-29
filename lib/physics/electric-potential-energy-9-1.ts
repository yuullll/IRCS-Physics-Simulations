export const K_COULOMB_91 = 8.9875517923e9; // N*m^2/C^2
export const EPSILON_0_91 = 8.8541878128e-12; // C^2/(N*m^2)
const MICRO = 1e-6;

export type PotentialEnergy91Mode =
  | 'work_from_inf'
  | 'two_charge_well'
  | 'multi_pair_sum'
  | 'axis_landscape';

export type PairGeometry91 = 'triangle' | 'line' | 'square';
export type AssemblyOrder91 = 'forward' | 'reverse';
export type ChartMetric91 = 'primary' | 'secondary' | 'breakdown';

export interface PotentialEnergy91Params {
  mode: PotentialEnergy91Mode;

  // Mode 1: Work from Infinity (EK 9.1.A.1 & 9.1.A.2)
  infQ1MicroC: number;
  infQ2MicroC: number;
  infTargetRM: number; // current separation r (m)
  infStartRM: number; // reference far point for finite-path comparison (m)

  // Mode 2: Two-Charge Potential Landscape & Release (EK 9.1.A.2)
  wellQ1MicroC: number;
  wellQ2MicroC: number;
  wellR0M: number; // initial release separation r_0 (m)
  wellCurrentRM: number; // live separation r(t) (m)
  wellMassG: number; // mass of mobile q2 in grams

  // Mode 3: Multi-Charge Pairwise Sum (EK 9.1.A.3)
  pairGeometry: PairGeometry91;
  pairSpacingM: number;
  pairQ1MicroC: number;
  pairQ2MicroC: number;
  pairQ3MicroC: number;
  pairQ4MicroC: number;
  assemblyStep: number; // 1..3 (or 1..4 for square)
  assemblyOrder: AssemblyOrder91;

  // Mode 4: 3-Charge Axis Landscape (EK 9.1.A.2 & 9.1.A.3)
  axisQ1MicroC: number;
  axisQ2MicroC: number;
  axisQ3MicroC: number;
  axisHalfSpanM: number; // source charges at -a and +a
  axisProbeXM: number; // probe q3 position x in [-0.72a, +0.72a]

  // Visual overlays
  showEnergyPillars: boolean;
  showForceVectors: boolean;
  showEnergyCurves: boolean;
  showRefGuides: boolean;
}

export const DEFAULT_POTENTIAL91_PARAMS: PotentialEnergy91Params = {
  mode: 'work_from_inf',

  infQ1MicroC: 4.0,
  infQ2MicroC: 3.0,
  infTargetRM: 1.4,
  infStartRM: 6.0,

  wellQ1MicroC: 4.0,
  wellQ2MicroC: 3.0,
  wellR0M: 1.0,
  wellCurrentRM: 1.0,
  wellMassG: 2.0,

  pairGeometry: 'triangle',
  pairSpacingM: 1.4,
  pairQ1MicroC: 4.0,
  pairQ2MicroC: -3.0,
  pairQ3MicroC: 2.0,
  pairQ4MicroC: -2.0,
  assemblyStep: 3,
  assemblyOrder: 'forward',

  axisQ1MicroC: 4.0,
  axisQ2MicroC: 4.0,
  axisQ3MicroC: 2.0,
  axisHalfSpanM: 1.4,
  axisProbeXM: 0.35,

  showEnergyPillars: true,
  showForceVectors: true,
  showEnergyCurves: true,
  showRefGuides: true,
};

export interface WorkFromInfState91 {
  q1MicroC: number;
  q2MicroC: number;
  rM: number;
  rStartM: number;
  uExactMj: number; // k q1 q2 / r in mJ (from infinity)
  wExtExactMj: number; // equals uExactMj (EK 9.1.A.1)
  wFieldExactMj: number; // equals -uExactMj
  wExtFromStartMj: number; // finite integral from rStartM to rM
  fElectricN: number; // signed radial (+ outward repulsive, - inward attractive)
  fExternalN: number; // -fElectricN to move quasi-statically
  uTimesRMjM: number; // U_E * r = k q1 q2 invariant (mJ*m)
  regime: 'repulsive' | 'attractive' | 'neutral';
}

export interface TwoChargeWellState91 {
  q1MicroC: number;
  q2MicroC: number;
  r0M: number;
  rCurrentM: number;
  massKg: number;
  uInitialMj: number;
  uCurrentMj: number;
  kineticMj: number;
  totalEnergyMj: number;
  speedMs: number;
  fElectricN: number;
  escapeOrBindMj: number; // |U_E(r0)|
  asymptoticSpeedMs: number; // speed as r -> inf when repulsive
  regime: 'repulsive' | 'attractive' | 'neutral';
}

export interface ChargeNode91 {
  index: number; // 1..4
  label: string;
  qMicroC: number;
  x: number;
  y: number;
  active: boolean;
  stepAdded: number;
}

export interface PairInteraction91 {
  id: string;
  i: number;
  j: number;
  label: string;
  distanceM: number;
  uMj: number;
  active: boolean;
}

export interface AssemblyStepWork91 {
  step: number;
  chargeLabel: string;
  qMicroC: number;
  deltaWMj: number;
  cumulativeUMj: number;
  pairTermsText: string;
}

export interface MultiPairSumState91 {
  geometry: PairGeometry91;
  chargeCount: number;
  pairCount: number;
  activeStep: number;
  order: AssemblyOrder91;
  nodes: ChargeNode91[];
  pairs: PairInteraction91[];
  stepWorks: AssemblyStepWork91[];
  uActiveSystemMj: number;
  uFullSystemMj: number;
  uForwardCheckMj: number;
  uReverseCheckMj: number;
  positivePairSumMj: number;
  negativePairSumMj: number;
  regime: 'repulsive' | 'attractive' | 'neutral';
}

export interface AxisLandscapeState91 {
  q1MicroC: number;
  q2MicroC: number;
  q3MicroC: number;
  halfSpanM: number;
  probeXM: number;
  r13M: number;
  r23M: number;
  u12Mj: number;
  u13Mj: number;
  u23Mj: number;
  uProbeInteractionMj: number; // U13 + U23
  uTotalSystemMj: number; // U12 + U13 + U23
  fNetXN: number; // exact electrostatic force on q3 along x
  dUdXMjPerM: number; // exact dU/dx = -F_x * 1000
  regime: 'repulsive' | 'attractive' | 'neutral';
}

export interface PotentialEnergy91Evaluation {
  mode: PotentialEnergy91Mode;
  workInf: WorkFromInfState91;
  well: TwoChargeWellState91;
  multiPair: MultiPairSumState91;
  axis: AxisLandscapeState91;
  headlineInsight: string;
}

export interface PotentialEnergy91Trial {
  id: number;
  mode: PotentialEnergy91Mode;
  label: string;
  rOrX: number;
  uMj: number;
  invariantVal: number;
  note: string;
}

export interface ChartPoint91 {
  x: number;
  y1: number;
  y2?: number;
  y3?: number;
}

export interface ChartSeries91 {
  title: string;
  xLabel: string;
  yLabel: string;
  series1Label: string;
  series2Label?: string;
  series3Label?: string;
  points: ChartPoint91[];
  cursorX: number;
  cursorY1: number;
  yMin: number;
  yMax: number;
  shadeStartX?: number;
  shadeEndX?: number;
}

export interface ComparisonRow91 {
  quantity: string;
  scenarioA: string;
  scenarioB: string;
  relation: string;
}

export interface DrillItem91 {
  id: string;
  mode: PotentialEnergy91Mode;
  prompt: string;
  options: [string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface ClaimCard91 {
  id: string;
  ekCode: string;
  statement: string;
  verdict: 'TRUE' | 'FALSE';
  justification: string;
  preset: Partial<PotentialEnergy91Params>;
}

export function clamp91(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** Exact pairwise electric potential energy U_E = k q1 q2 / r in millijoules (mJ). */
export function pairEnergyMj(q1MicroC: number, q2MicroC: number, rM: number): number {
  const safeR = Math.max(0.08, rM);
  const uJoules = (K_COULOMB_91 * (q1MicroC * MICRO) * (q2MicroC * MICRO)) / safeR;
  return uJoules * 1000;
}

/** Exact radial Coulomb force F_E = k q1 q2 / r^2 in newtons (N). */
export function coulombForceN(q1MicroC: number, q2MicroC: number, rM: number): number {
  const safeR = Math.max(0.08, rM);
  return (K_COULOMB_91 * (q1MicroC * MICRO) * (q2MicroC * MICRO)) / (safeR * safeR);
}

function classifyRegime(uMj: number): 'repulsive' | 'attractive' | 'neutral' {
  if (Math.abs(uMj) < 0.05) return 'neutral';
  return uMj > 0 ? 'repulsive' : 'attractive';
}

/** Numerical Riemann check of W_ext = integral_{rStart}^{rTarget} (-F_E(r)) dr in mJ. */
export function integrateExternalWorkMj(
  q1MicroC: number,
  q2MicroC: number,
  rStartM: number,
  rTargetM: number,
  steps = 200,
): number {
  const dr = (rTargetM - rStartM) / steps;
  let sumJ = 0;
  for (let i = 0; i < steps; i++) {
    const rMid = rStartM + (i + 0.5) * dr;
    const fExt = -coulombForceN(q1MicroC, q2MicroC, rMid);
    sumJ += fExt * dr;
  }
  return sumJ * 1000;
}

export function evaluateWorkFromInf91(params: PotentialEnergy91Params): WorkFromInfState91 {
  const q1 = params.infQ1MicroC;
  const q2 = params.infQ2MicroC;
  const r = clamp91(params.infTargetRM, 0.4, 4.0);
  const rStart = clamp91(Math.max(r + 0.2, params.infStartRM), 1.0, 10.0);

  const uExactMj = pairEnergyMj(q1, q2, r);
  const uStartMj = pairEnergyMj(q1, q2, rStart);
  const wExtFromStartMj = uExactMj - uStartMj;
  const fElectricN = coulombForceN(q1, q2, r);
  const fExternalN = -fElectricN;
  const uTimesRMjM = K_COULOMB_91 * (q1 * MICRO) * (q2 * MICRO) * 1000;

  return {
    q1MicroC: q1,
    q2MicroC: q2,
    rM: r,
    rStartM: rStart,
    uExactMj,
    wExtExactMj: uExactMj,
    wFieldExactMj: -uExactMj,
    wExtFromStartMj,
    fElectricN,
    fExternalN,
    uTimesRMjM,
    regime: classifyRegime(uExactMj),
  };
}

export function evaluateTwoChargeWell91(params: PotentialEnergy91Params): TwoChargeWellState91 {
  const q1 = params.wellQ1MicroC;
  const q2 = params.wellQ2MicroC;
  const r0 = clamp91(params.wellR0M, 0.5, 3.2);
  const rCurr = clamp91(params.wellCurrentRM, 0.38, 4.4);
  const massKg = clamp91(params.wellMassG, 0.5, 20) * 1e-3;

  const uInitialMj = pairEnergyMj(q1, q2, r0);
  const uCurrentMj = pairEnergyMj(q1, q2, rCurr);
  const kineticMj = Math.max(0, uInitialMj - uCurrentMj);
  const totalEnergyMj = uInitialMj;
  const speedMs = Math.sqrt(Math.max(0, (2 * (kineticMj / 1000)) / massKg));
  const fElectricN = coulombForceN(q1, q2, rCurr);
  const escapeOrBindMj = Math.abs(uInitialMj);
  const asymptoticSpeedMs =
    uInitialMj > 0 ? Math.sqrt((2 * (uInitialMj / 1000)) / massKg) : 0;

  return {
    q1MicroC: q1,
    q2MicroC: q2,
    r0M: r0,
    rCurrentM: rCurr,
    massKg,
    uInitialMj,
    uCurrentMj,
    kineticMj,
    totalEnergyMj,
    speedMs,
    fElectricN,
    escapeOrBindMj,
    asymptoticSpeedMs,
    regime: classifyRegime(uCurrentMj),
  };
}

function buildGeometryCoords(
  geometry: PairGeometry91,
  spacing: number,
): Array<{ index: number; label: string; x: number; y: number }> {
  if (geometry === 'triangle') {
    const h = (Math.sqrt(3) / 2) * spacing;
    return [
      { index: 1, label: 'q₁', x: -spacing / 2, y: -h / 3 },
      { index: 2, label: 'q₂', x: spacing / 2, y: -h / 3 },
      { index: 3, label: 'q₃', x: 0, y: (2 * h) / 3 },
    ];
  }
  if (geometry === 'line') {
    return [
      { index: 1, label: 'q₁', x: -spacing, y: 0 },
      { index: 2, label: 'q₂', x: 0, y: 0 },
      { index: 3, label: 'q₃', x: spacing, y: 0 },
    ];
  }
  const half = spacing / 2;
  return [
    { index: 1, label: 'q₁', x: -half, y: -half },
    { index: 2, label: 'q₂', x: half, y: -half },
    { index: 3, label: 'q₃', x: half, y: half },
    { index: 4, label: 'q₄', x: -half, y: half },
  ];
}

function computeOrderStepWorks(
  rawNodes: Array<{ index: number; label: string; qMicroC: number; x: number; y: number }>,
  order: AssemblyOrder91,
): AssemblyStepWork91[] {
  const ordered = order === 'forward' ? [...rawNodes] : [...rawNodes].reverse();
  const placed: typeof rawNodes = [];
  let cumulative = 0;
  const steps: AssemblyStepWork91[] = [];

  ordered.forEach((node, idx) => {
    let deltaW = 0;
    const terms: string[] = [];
    for (const prev of placed) {
      const dist = Math.hypot(node.x - prev.x, node.y - prev.y);
      const uPair = pairEnergyMj(node.qMicroC, prev.qMicroC, dist);
      deltaW += uPair;
      const lo = Math.min(node.index, prev.index);
      const hi = Math.max(node.index, prev.index);
      terms.push(`U_${lo}${hi}`);
    }
    cumulative += deltaW;
    placed.push(node);
    steps.push({
      step: idx + 1,
      chargeLabel: node.label,
      qMicroC: node.qMicroC,
      deltaWMj: deltaW,
      cumulativeUMj: cumulative,
      pairTermsText: terms.length === 0 ? '0 (empty space)' : terms.join(' + '),
    });
  });

  return steps;
}

export function evaluateMultiPairSum91(params: PotentialEnergy91Params): MultiPairSumState91 {
  const spacing = clamp91(params.pairSpacingM, 0.6, 2.4);
  const coords = buildGeometryCoords(params.pairGeometry, spacing);
  const qList = [
    params.pairQ1MicroC,
    params.pairQ2MicroC,
    params.pairQ3MicroC,
    params.pairQ4MicroC,
  ];
  const chargeCount = coords.length;
  const activeStep = clamp91(Math.round(params.assemblyStep), 1, chargeCount);

  const rawNodes = coords.map((c, idx) => ({
    ...c,
    qMicroC: qList[idx],
  }));

  const stepOrderIndices =
    params.assemblyOrder === 'forward'
      ? rawNodes.map(n => n.index)
      : [...rawNodes].reverse().map(n => n.index);

  const nodes: ChargeNode91[] = rawNodes.map(n => {
    const stepAdded = stepOrderIndices.indexOf(n.index) + 1;
    return {
      ...n,
      stepAdded,
      active: stepAdded <= activeStep,
    };
  });

  const pairs: PairInteraction91[] = [];
  let uFull = 0;
  let uActive = 0;
  let posSum = 0;
  let negSum = 0;

  for (let a = 0; a < nodes.length; a++) {
    for (let b = a + 1; b < nodes.length; b++) {
      const na = nodes[a];
      const nb = nodes[b];
      const dist = Math.hypot(na.x - nb.x, na.y - nb.y);
      const uMj = pairEnergyMj(na.qMicroC, nb.qMicroC, dist);
      const active = na.active && nb.active;
      uFull += uMj;
      if (active) {
        uActive += uMj;
        if (uMj > 0) posSum += uMj;
        else if (uMj < 0) negSum += uMj;
      }
      pairs.push({
        id: `${na.index}-${nb.index}`,
        i: na.index,
        j: nb.index,
        label: `U_${na.index}${nb.index}`,
        distanceM: dist,
        uMj,
        active,
      });
    }
  }

  const forwardSteps = computeOrderStepWorks(rawNodes, 'forward');
  const reverseSteps = computeOrderStepWorks(rawNodes, 'reverse');
  const stepWorks = params.assemblyOrder === 'forward' ? forwardSteps : reverseSteps;

  return {
    geometry: params.pairGeometry,
    chargeCount,
    pairCount: pairs.length,
    activeStep,
    order: params.assemblyOrder,
    nodes,
    pairs,
    stepWorks,
    uActiveSystemMj: uActive,
    uFullSystemMj: uFull,
    uForwardCheckMj: forwardSteps[forwardSteps.length - 1]?.cumulativeUMj ?? 0,
    uReverseCheckMj: reverseSteps[reverseSteps.length - 1]?.cumulativeUMj ?? 0,
    positivePairSumMj: posSum,
    negativePairSumMj: negSum,
    regime: classifyRegime(uActive),
  };
}

export function evaluateAxisLandscape91(params: PotentialEnergy91Params): AxisLandscapeState91 {
  const q1 = params.axisQ1MicroC;
  const q2 = params.axisQ2MicroC;
  const q3 = params.axisQ3MicroC;
  const a = clamp91(params.axisHalfSpanM, 0.9, 2.0);
  const maxX = a * 0.72;
  const x = clamp91(params.axisProbeXM, -maxX, maxX);

  const r13 = Math.max(0.22, x + a);
  const r23 = Math.max(0.22, a - x);
  const u12Mj = pairEnergyMj(q1, q2, 2 * a);
  const u13Mj = pairEnergyMj(q1, q3, r13);
  const u23Mj = pairEnergyMj(q2, q3, r23);
  const uProbeInteractionMj = u13Mj + u23Mj;
  const uTotalSystemMj = u12Mj + uProbeInteractionMj;

  // Force on q3 along +x: q1 at -a pushes +x if q1*q3 > 0; q2 at +a pushes -x if q2*q3 > 0
  const f13x = coulombForceN(q1, q3, r13);
  const f23x = -coulombForceN(q2, q3, r23);
  const fNetXN = f13x + f23x;
  // Exact derivative dU/dx = -F_net (converted to mJ/m)
  const dUdXMjPerM = -fNetXN * 1000;

  return {
    q1MicroC: q1,
    q2MicroC: q2,
    q3MicroC: q3,
    halfSpanM: a,
    probeXM: x,
    r13M: r13,
    r23M: r23,
    u12Mj,
    u13Mj,
    u23Mj,
    uProbeInteractionMj,
    uTotalSystemMj,
    fNetXN,
    dUdXMjPerM,
    regime: classifyRegime(uTotalSystemMj),
  };
}

export function evaluatePotentialEnergy91(
  params: PotentialEnergy91Params,
): PotentialEnergy91Evaluation {
  const workInf = evaluateWorkFromInf91(params);
  const well = evaluateTwoChargeWell91(params);
  const multiPair = evaluateMultiPairSum91(params);
  const axis = evaluateAxisLandscape91(params);

  let headlineInsight = '';
  if (params.mode === 'work_from_inf') {
    const signPhrase =
      workInf.regime === 'repulsive'
        ? 'positive external work pushing against repulsion → U_E > 0'
        : workInf.regime === 'attractive'
          ? 'negative external work holding back attraction → U_E < 0'
          : 'zero external work because one charge is neutral';
    headlineInsight = `EK 9.1.A.1–2: Moving q₂ from ∞ to r = ${workInf.rM.toFixed(2)} m requires W_ext = ${workInf.wExtExactMj.toFixed(1)} mJ (${signPhrase}).`;
  } else if (params.mode === 'two_charge_well') {
    headlineInsight =
      well.regime === 'repulsive'
        ? `EK 9.1.A.2: Repulsive system (U_E > 0) converts stored U_E into K = ${well.kineticMj.toFixed(1)} mJ as r grows while E_tot = ${well.totalEnergyMj.toFixed(1)} mJ stays constant.`
        : well.regime === 'attractive'
          ? `EK 9.1.A.2: Opposite charges sit in a negative well (U_E = ${well.uCurrentMj.toFixed(1)} mJ < 0); releasing q₂ deepens U_E while gaining K = ${well.kineticMj.toFixed(1)} mJ.`
          : `EK 9.1.A.2: With zero product q₁q₂ = 0, electric potential energy U_E = 0 mJ everywhere.`;
  } else if (params.mode === 'multi_pair_sum') {
    headlineInsight = `EK 9.1.A.3: Total U_sys = ${multiPair.uActiveSystemMj.toFixed(1)} mJ sums all ${multiPair.pairs.filter(p => p.active).length} active pairs (full ${multiPair.pairCount}-pair sum = ${multiPair.uFullSystemMj.toFixed(1)} mJ, independent of assembly order).`;
  } else {
    headlineInsight = `EK 9.1.A.2–3: At x = ${axis.probeXM >= 0 ? '+' : ''}${axis.probeXM.toFixed(2)} m, U_sys = U₁₂ + U₁₃ + U₂₃ = ${axis.uTotalSystemMj.toFixed(1)} mJ and F_x = −dU/dx = ${axis.fNetXN >= 0 ? '+' : ''}${(axis.fNetXN * 1000).toFixed(1)} mN.`;
  }

  return {
    mode: params.mode,
    workInf,
    well,
    multiPair,
    axis,
    headlineInsight,
  };
}

export function buildChartSeries91(
  params: PotentialEnergy91Params,
  evaluation: PotentialEnergy91Evaluation,
  metric: ChartMetric91,
): ChartSeries91 {
  const N = 48;

  if (params.mode === 'work_from_inf') {
    const W = evaluation.workInf;
    if (metric === 'primary') {
      const pts: ChartPoint91[] = [];
      let yMin = 0;
      let yMax = 0;
      for (let i = 0; i <= N; i++) {
        const r = 0.4 + (3.6 * i) / N;
        const u = pairEnergyMj(W.q1MicroC, W.q2MicroC, r);
        const uOpp = -u;
        yMin = Math.min(yMin, u, uOpp);
        yMax = Math.max(yMax, u, uOpp);
        pts.push({ x: r, y1: u, y2: uOpp });
      }
      const span = Math.max(25, Math.max(Math.abs(yMin), Math.abs(yMax)) * 1.12);
      return {
        title: 'Electric Potential Energy U_E(r) = k q₁q₂ / r',
        xLabel: 'Separation r (m)',
        yLabel: 'Energy (mJ)',
        series1Label: 'U_E(r) = W_ext',
        series2Label: 'Opposite-sign ref',
        points: pts,
        cursorX: W.rM,
        cursorY1: W.uExactMj,
        yMin: -span,
        yMax: span,
      };
    }
    if (metric === 'secondary') {
      const pts: ChartPoint91[] = [];
      let yMin = 0;
      let yMax = 0;
      for (let i = 0; i <= N; i++) {
        const r = 0.4 + (3.6 * i) / N;
        const fExtMn = -coulombForceN(W.q1MicroC, W.q2MicroC, r) * 1000;
        const fElecMn = -fExtMn;
        yMin = Math.min(yMin, fExtMn, fElecMn);
        yMax = Math.max(yMax, fExtMn, fElecMn);
        pts.push({ x: r, y1: fExtMn, y2: fElecMn });
      }
      const span = Math.max(20, Math.max(Math.abs(yMin), Math.abs(yMax)) * 1.1);
      return {
        title: 'External Force F_ext(r) vs Electric Force F_E(r)',
        xLabel: 'Separation r (m)',
        yLabel: 'Force (mN)',
        series1Label: 'F_ext(r) (area = W)',
        series2Label: 'F_E(r) = kq₁q₂/r²',
        points: pts,
        cursorX: W.rM,
        cursorY1: W.fExternalN * 1000,
        yMin: -span,
        yMax: span,
        shadeStartX: W.rM,
        shadeEndX: 4.0,
      };
    }
    // breakdown: U_E(r) vs 1/r linear proportionality
    const pts: ChartPoint91[] = [];
    let yMin = 0;
    let yMax = 0;
    for (let i = 0; i <= N; i++) {
      const invR = 0.25 + (2.25 * i) / N;
      const u = pairEnergyMj(W.q1MicroC, W.q2MicroC, 1 / invR);
      yMin = Math.min(yMin, u);
      yMax = Math.max(yMax, u);
      pts.push({ x: invR, y1: u });
    }
    const span = Math.max(25, Math.max(Math.abs(yMin), Math.abs(yMax)) * 1.12);
    return {
      title: 'Linearized U_E vs 1/r (Slope = k q₁q₂)',
      xLabel: 'Inverse Distance 1/r (m⁻¹)',
      yLabel: 'U_E (mJ)',
      series1Label: 'U_E = (k q₁q₂)·(1/r)',
      points: pts,
      cursorX: clamp91(1 / W.rM, 0.25, 2.5),
      cursorY1: W.uExactMj,
      yMin: -span,
      yMax: span,
    };
  }

  if (params.mode === 'two_charge_well') {
    const L = evaluation.well;
    const pts: ChartPoint91[] = [];
    let yMin = 0;
    let yMax = 0;
    for (let i = 0; i <= N; i++) {
      const r = 0.4 + (3.8 * i) / N;
      const u = pairEnergyMj(L.q1MicroC, L.q2MicroC, r);
      const k = Math.max(0, L.uInitialMj - u);
      const e = L.totalEnergyMj;
      if (metric === 'primary') {
        pts.push({ x: r, y1: u, y2: e });
        yMin = Math.min(yMin, u, e);
        yMax = Math.max(yMax, u, e);
      } else if (metric === 'secondary') {
        pts.push({ x: r, y1: k, y2: u, y3: e });
        yMin = Math.min(yMin, u, k, e);
        yMax = Math.max(yMax, u, k, e);
      } else {
        const fMn = coulombForceN(L.q1MicroC, L.q2MicroC, r) * 1000;
        pts.push({ x: r, y1: fMn });
        yMin = Math.min(yMin, fMn);
        yMax = Math.max(yMax, fMn);
      }
    }
    const span = Math.max(25, Math.max(Math.abs(yMin), Math.abs(yMax)) * 1.12);
    if (metric === 'primary') {
      return {
        title: 'Potential Curve U_E(r) & Constant E_tot Line',
        xLabel: 'Separation r (m)',
        yLabel: 'Energy (mJ)',
        series1Label: 'U_E(r) = kq₁q₂/r',
        series2Label: 'Total E = U₀',
        points: pts,
        cursorX: L.rCurrentM,
        cursorY1: L.uCurrentMj,
        yMin: -span,
        yMax: span,
      };
    }
    if (metric === 'secondary') {
      return {
        title: 'Energy Exchange K(r) + U_E(r) = E_tot',
        xLabel: 'Separation r (m)',
        yLabel: 'Energy (mJ)',
        series1Label: 'Kinetic K(r)',
        series2Label: 'Potential U_E(r)',
        series3Label: 'Total E_tot',
        points: pts,
        cursorX: L.rCurrentM,
        cursorY1: L.kineticMj,
        yMin: -span,
        yMax: span,
      };
    }
    return {
      title: 'Radial Electric Force F_E(r) = −dU_E/dr',
      xLabel: 'Separation r (m)',
      yLabel: 'Force (mN)',
      series1Label: 'F_E(r) ∝ 1/r²',
      points: pts,
      cursorX: L.rCurrentM,
      cursorY1: L.fElectricN * 1000,
      yMin: -span,
      yMax: span,
    };
  }

  if (params.mode === 'multi_pair_sum') {
    const M = evaluation.multiPair;
    if (metric === 'primary') {
      // U_sys as a function of lattice spacing L
      const pts: ChartPoint91[] = [];
      let yMin = 0;
      let yMax = 0;
      for (let i = 0; i <= N; i++) {
        const Lval = 0.6 + (1.8 * i) / N;
        const scale = params.pairSpacingM / Lval;
        const uTot = M.uFullSystemMj * scale;
        const uPos = M.positivePairSumMj * scale;
        const uNeg = M.negativePairSumMj * scale;
        pts.push({ x: Lval, y1: uTot, y2: uPos, y3: uNeg });
        yMin = Math.min(yMin, uTot, uPos, uNeg);
        yMax = Math.max(yMax, uTot, uPos, uNeg);
      }
      const span = Math.max(20, Math.max(Math.abs(yMin), Math.abs(yMax)) * 1.15);
      return {
        title: 'System Energy U_sys vs Lattice Spacing L',
        xLabel: 'Lattice Spacing L (m)',
        yLabel: 'Energy (mJ)',
        series1Label: 'Net U_sys(L)',
        series2Label: 'Repulsive pairs (+)',
        series3Label: 'Attractive pairs (−)',
        points: pts,
        cursorX: params.pairSpacingM,
        cursorY1: M.uFullSystemMj,
        yMin: -span,
        yMax: span,
      };
    }
    // Step-by-step cumulative assembly graph (Forward vs Reverse order!)
    const rawNodes = M.nodes.map(n => ({
      index: n.index,
      label: n.label,
      qMicroC: n.qMicroC,
      x: n.x,
      y: n.y,
    }));
    const fwd = computeOrderStepWorks(rawNodes, 'forward');
    const rev = computeOrderStepWorks(rawNodes, 'reverse');
    const pts: ChartPoint91[] = fwd.map((f, idx) => ({
      x: idx + 1,
      y1: metric === 'secondary' ? f.cumulativeUMj : f.deltaWMj,
      y2: metric === 'secondary' ? (rev[idx]?.cumulativeUMj ?? 0) : (rev[idx]?.deltaWMj ?? 0),
    }));
    const vals = pts.flatMap(p => [p.y1, p.y2 ?? 0, 0]);
    const span = Math.max(20, Math.max(...vals.map(v => Math.abs(v))) * 1.18);
    const activeIdx = clamp91(M.activeStep - 1, 0, pts.length - 1);
    return {
      title:
        metric === 'secondary'
          ? 'Cumulative U_sys by Assembly Step (Order Check)'
          : 'Marginal Work ΔW_k Added at Each Step',
      xLabel: 'Assembly Step k (Charges Placed)',
      yLabel: 'Energy (mJ)',
      series1Label: 'Forward (q₁→qₙ)',
      series2Label: 'Reverse (qₙ→q₁)',
      points: pts,
      cursorX: M.activeStep,
      cursorY1: pts[activeIdx]?.y1 ?? 0,
      yMin: -span,
      yMax: span,
    };
  }

  // Mode 4: 3-Charge Axis Landscape
  const A = evaluation.axis;
  const maxX = A.halfSpanM * 0.72;
  const pts: ChartPoint91[] = [];
  let yMin = 0;
  let yMax = 0;
  for (let i = 0; i <= N; i++) {
    const x = -maxX + (2 * maxX * i) / N;
    const r13 = Math.max(0.22, x + A.halfSpanM);
    const r23 = Math.max(0.22, A.halfSpanM - x);
    const u13 = pairEnergyMj(A.q1MicroC, A.q3MicroC, r13);
    const u23 = pairEnergyMj(A.q2MicroC, A.q3MicroC, r23);
    const uTot = A.u12Mj + u13 + u23;
    if (metric === 'primary') {
      pts.push({ x, y1: uTot, y2: u13 + u23 });
      yMin = Math.min(yMin, uTot, u13 + u23);
      yMax = Math.max(yMax, uTot, u13 + u23);
    } else if (metric === 'secondary') {
      const fMn = (coulombForceN(A.q1MicroC, A.q3MicroC, r13) - coulombForceN(A.q2MicroC, A.q3MicroC, r23)) * 1000;
      pts.push({ x, y1: fMn });
      yMin = Math.min(yMin, fMn);
      yMax = Math.max(yMax, fMn);
    } else {
      pts.push({ x, y1: u13, y2: u23, y3: A.u12Mj });
      yMin = Math.min(yMin, u13, u23, A.u12Mj);
      yMax = Math.max(yMax, u13, u23, A.u12Mj);
    }
  }
  const span = Math.max(25, Math.max(Math.abs(yMin), Math.abs(yMax)) * 1.12);

  if (metric === 'primary') {
    return {
      title: 'System Potential Energy U_E(x) Along Axis',
      xLabel: 'Probe Position x (m)',
      yLabel: 'Energy (mJ)',
      series1Label: 'Total U_sys(x)',
      series2Label: 'Probe U₁₃+U₂₃',
      points: pts,
      cursorX: A.probeXM,
      cursorY1: A.uTotalSystemMj,
      yMin: -span,
      yMax: span,
    };
  }
  if (metric === 'secondary') {
    return {
      title: 'Net Force F_x(x) = −dU_E/dx on Probe q₃',
      xLabel: 'Probe Position x (m)',
      yLabel: 'Force (mN)',
      series1Label: 'Net Force F_x(x)',
      points: pts,
      cursorX: A.probeXM,
      cursorY1: A.fNetXN * 1000,
      yMin: -span,
      yMax: span,
    };
  }
  return {
    title: 'Pairwise Terms U₁₃(x), U₂₃(x), & Constant U₁₂',
    xLabel: 'Probe Position x (m)',
    yLabel: 'Energy (mJ)',
    series1Label: 'Pair U₁₃(x)',
    series2Label: 'Pair U₂₃(x)',
    series3Label: 'Fixed U₁₂',
    points: pts,
    cursorX: A.probeXM,
    cursorY1: A.u13Mj,
    yMin: -span,
    yMax: span,
  };
}

export function buildComparisonRows91(
  params: PotentialEnergy91Params,
  evaluation: PotentialEnergy91Evaluation,
): { headerA: string; headerB: string; rows: ComparisonRow91[] } {
  if (params.mode === 'work_from_inf') {
    const W = evaluation.workInf;
    const uHalfR = pairEnergyMj(W.q1MicroC, W.q2MicroC, W.rM * 0.5);
    const fHalfR = coulombForceN(W.q1MicroC, W.q2MicroC, W.rM * 0.5);
    return {
      headerA: `At r = ${W.rM.toFixed(2)} m`,
      headerB: `At r/2 = ${(W.rM * 0.5).toFixed(2)} m`,
      rows: [
        {
          quantity: 'Potential U_E',
          scenarioA: `${W.uExactMj.toFixed(1)} mJ`,
          scenarioB: `${uHalfR.toFixed(1)} mJ`,
          relation: '2.0× (∝ 1/r)',
        },
        {
          quantity: 'External W_ext',
          scenarioA: `${W.wExtExactMj.toFixed(1)} mJ`,
          scenarioB: `${uHalfR.toFixed(1)} mJ`,
          relation: 'W_ext = U_E',
        },
        {
          quantity: 'Force |F_E|',
          scenarioA: `${(Math.abs(W.fElectricN) * 1000).toFixed(1)} mN`,
          scenarioB: `${(Math.abs(fHalfR) * 1000).toFixed(1)} mN`,
          relation: '4.0× (∝ 1/r²)',
        },
        {
          quantity: 'Product U_E·r',
          scenarioA: `${W.uTimesRMjM.toFixed(1)} mJ·m`,
          scenarioB: `${W.uTimesRMjM.toFixed(1)} mJ·m`,
          relation: 'Invariant',
        },
      ],
    };
  }

  if (params.mode === 'two_charge_well') {
    const L = evaluation.well;
    const uOppInit = -L.uInitialMj;
    const uDoubleR = pairEnergyMj(L.q1MicroC, L.q2MicroC, L.r0M * 2);
    return {
      headerA: `Current (${L.regime})`,
      headerB: 'Opposite Sign (−q₂)',
      rows: [
        {
          quantity: 'Initial U_E(r₀)',
          scenarioA: `${L.uInitialMj.toFixed(1)} mJ`,
          scenarioB: `${uOppInit.toFixed(1)} mJ`,
          relation: 'Sign flips',
        },
        {
          quantity: 'At 2r₀',
          scenarioA: `${uDoubleR.toFixed(1)} mJ`,
          scenarioB: `${(-uDoubleR).toFixed(1)} mJ`,
          relation: '½ magnitude',
        },
        {
          quantity: 'Natural Motion',
          scenarioA: L.regime === 'repulsive' ? 'Flies apart' : L.regime === 'attractive' ? 'Falls inward' : 'At rest',
          scenarioB: L.regime === 'repulsive' ? 'Falls inward' : L.regime === 'attractive' ? 'Flies apart' : 'At rest',
          relation: 'U_E decreases',
        },
        {
          quantity: 'As r → ∞',
          scenarioA: 'U_E → 0 mJ',
          scenarioB: 'U_E → 0 mJ',
          relation: 'Same zero ref',
        },
      ],
    };
  }

  if (params.mode === 'multi_pair_sum') {
    const M = evaluation.multiPair;
    return {
      headerA: 'Forward (q₁→qₙ)',
      headerB: 'Reverse (qₙ→q₁)',
      rows: [
        {
          quantity: 'Step 1 Work',
          scenarioA: '0.0 mJ',
          scenarioB: '0.0 mJ',
          relation: '1st charge free',
        },
        {
          quantity: 'Active Pairs',
          scenarioA: `${M.pairCount} pairs`,
          scenarioB: `${M.pairCount} pairs`,
          relation: 'N(N−1)/2',
        },
        {
          quantity: 'Total U_sys',
          scenarioA: `${M.uForwardCheckMj.toFixed(1)} mJ`,
          scenarioB: `${M.uReverseCheckMj.toFixed(1)} mJ`,
          relation: 'Order invariant',
        },
        {
          quantity: 'Spacing 2L',
          scenarioA: `${(M.uFullSystemMj / 2).toFixed(1)} mJ`,
          scenarioB: `${(M.uFullSystemMj / 2).toFixed(1)} mJ`,
          relation: '0.5× (∝ 1/L)',
        },
      ],
    };
  }

  const A = evaluation.axis;
  const uCenter =
    A.u12Mj +
    pairEnergyMj(A.q1MicroC, A.q3MicroC, A.halfSpanM) +
    pairEnergyMj(A.q2MicroC, A.q3MicroC, A.halfSpanM);
  const fCenterMn =
    (coulombForceN(A.q1MicroC, A.q3MicroC, A.halfSpanM) -
      coulombForceN(A.q2MicroC, A.q3MicroC, A.halfSpanM)) *
    1000;
  return {
    headerA: `Center (x = 0)`,
    headerB: `Now (x = ${A.probeXM >= 0 ? '+' : ''}${A.probeXM.toFixed(2)} m)`,
    rows: [
      {
        quantity: 'Total U_sys',
        scenarioA: `${uCenter.toFixed(1)} mJ`,
        scenarioB: `${A.uTotalSystemMj.toFixed(1)} mJ`,
        relation: A.uTotalSystemMj > uCenter ? 'Higher U_E' : A.uTotalSystemMj < uCenter ? 'Lower U_E' : 'Equal',
      },
      {
        quantity: 'Probe U₁₃+U₂₃',
        scenarioA: `${(uCenter - A.u12Mj).toFixed(1)} mJ`,
        scenarioB: `${A.uProbeInteractionMj.toFixed(1)} mJ`,
        relation: 'Varies with x',
      },
      {
        quantity: 'Fixed Pair U₁₂',
        scenarioA: `${A.u12Mj.toFixed(1)} mJ`,
        scenarioB: `${A.u12Mj.toFixed(1)} mJ`,
        relation: 'Constant',
      },
      {
        quantity: 'Net Force F_x',
        scenarioA: `${fCenterMn.toFixed(1)} mN`,
        scenarioB: `${(A.fNetXN * 1000).toFixed(1)} mN`,
        relation: 'F_x = −dU/dx',
      },
    ],
  };
}

export const SKILL_1C_DRILLS_91: DrillItem91[] = [
  {
    id: '1c-inf',
    mode: 'work_from_inf',
    prompt:
      'For two opposite point charges (+q₁ and −q₂), how does the qualitative sketch of U_E(r) vs. separation r behave?',
    options: [
      'Entirely negative below the r-axis, rising hyperbolically toward 0 as r → ∞',
      'Positive and decreasing linearly to zero at a finite distance r₀',
      'Negative for small r, crossing zero to become positive at large r',
    ],
    correctIndex: 0,
    explanation:
      'Since q₁q₂ < 0, U_E(r) = kq₁q₂/r is strictly negative for all finite r and approaches the horizontal asymptote U_E = 0 from below as r → ∞.',
  },
  {
    id: '1c-well',
    mode: 'two_charge_well',
    prompt:
      'When two like charges (+q₁, +q₂) are released from rest at r₀, how do K(r) and U_E(r) behave on an Energy vs. r sketch?',
    options: [
      'U_E(r) drops hyperbolically toward 0 while K(r) rises toward E_tot = U_E(r₀), keeping K + U_E constant',
      'Both U_E(r) and K(r) decrease together as 1/r',
      'K(r) stays constant while U_E(r) drops linearly',
    ],
    correctIndex: 0,
    explanation:
      'By conservation of energy for the isolated two-charge system, U_E(r) + K(r) = U_E(r₀). As r → ∞, U_E → 0 and K approaches the horizontal asymptote U_E(r₀).',
  },
  {
    id: '1c-pair',
    mode: 'multi_pair_sum',
    prompt:
      'How does the total potential energy U_sys(L) of a rigid charge triangle change on a sketch as side length L increases?',
    options: [
      'Its magnitude scales as 1/L toward zero while keeping the same sign determined by Σ q_i q_j',
      'It increases proportionally to L² because the triangle area grows',
      'It stays flat because the charges do not change',
    ],
    correctIndex: 0,
    explanation:
      'Every pair distance is proportional to L, so U_sys(L) = (k/L) Σ (q_i q_j / c_ij) scales strictly as 1/L toward zero.',
  },
  {
    id: '1c-axis',
    mode: 'axis_landscape',
    prompt:
      'For two identical positive charges (+Q at −a and +Q at +a) with a positive probe +q between them, what feature appears at x = 0 on U_E(x)?',
    options: [
      'A smooth positive local minimum (U-shaped valley) where slope dU/dx = 0 and U_E(0) > 0',
      'A sharp peak (local maximum) where U_E(0) = 0',
      'A straight horizontal line with zero curvature everywhere',
    ],
    correctIndex: 0,
    explanation:
      'Both U₁₃ and U₂₃ diverge to +∞ near ±a and sum to a positive minimum at x = 0 where the opposing repulsive forces cancel (dU/dx = −F_x = 0).',
  },
];

export const SKILL_2C_DRILLS_91: DrillItem91[] = [
  {
    id: '2c-inf',
    mode: 'work_from_inf',
    prompt:
      'Comparing separation r vs. r/2 for the same pair of charges, how do |U_E| and |F_E| compare?',
    options: [
      '|U_E| doubles (2×) because U_E ∝ 1/r, whereas |F_E| quadruples (4×) because F_E ∝ 1/r²',
      'Both |U_E| and |F_E| double (2×)',
      '|U_E| quadruples (4×) while |F_E| doubles (2×)',
    ],
    correctIndex: 0,
    explanation:
      'Potential energy depends inversely on the first power of r (EK 9.1.A.2), while Coulomb force depends inversely on r².',
  },
  {
    id: '2c-well',
    mode: 'two_charge_well',
    prompt:
      'System A has (+q, +q) at distance d; System B has (+q, −q) at distance d. Which system has greater (more positive) potential energy?',
    options: [
      'System A (+kq²/d > 0) has higher potential energy than System B (−kq²/d < 0)',
      'Both have equal potential energy because distance and charge magnitudes match',
      'System B has higher potential energy because opposite charges attract strongly',
    ],
    correctIndex: 0,
    explanation:
      'Electric potential energy is a signed scalar: +kq²/d > 0 > −kq²/d. Moving +q and −q from ∞ requires negative external work.',
  },
  {
    id: '2c-pair',
    mode: 'multi_pair_sum',
    prompt:
      'Compare assembling 3 charges in order (q₁ → q₂ → q₃) versus reverse order (q₃ → q₂ → q₁). How do the total external works compare?',
    options: [
      'They are identical because the electrostatic force is conservative and sums the exact same 3 pairs',
      'Placing the largest charge last always requires more total work',
      'Reverse order gives the negative of the forward-order work',
    ],
    correctIndex: 0,
    explanation:
      'By EK 9.1.A.3, U_sys = U₁₂ + U₁₃ + U₂₃ depends solely on the final configuration of pairs, never on the assembly sequence.',
  },
  {
    id: '2c-axis',
    mode: 'axis_landscape',
    prompt:
      'Compare a positive probe +q₃ at the midpoint between (+Q, +Q) versus between (+Q, −Q). How do the probe interaction energies U₁₃ + U₂₃ compare?',
    options: [
      'Positive (+2kQq/a) between (+Q, +Q), versus exactly 0 between (+Q, −Q)',
      'Zero at the midpoint in both configurations',
      'Negative in both configurations because the probe is trapped',
    ],
    correctIndex: 0,
    explanation:
      'Potential energy is a scalar sum: between (+Q, −Q), U₁₃ = +kQq/a and U₂₃ = −kQq/a cancel to zero at the midpoint, even though the electric force is nonzero!',
  },
];

export const SKILL_3B_CLAIMS_91: ClaimCard91[] = [
  {
    id: 'claim-1-opposite-sign',
    ekCode: 'EK 9.1.A.1–2',
    statement:
      '“Bringing a negative charge from ∞ near a positive charge requires positive external work, so U_E is positive.”',
    verdict: 'FALSE',
    justification:
      'Opposite charges attract, so the external agent must pull outward (opposite to inward displacement) to bring q₂ in slowly. Thus W_ext = U_E = kq₁q₂/r < 0.',
    preset: { mode: 'work_from_inf', infQ1MicroC: 4.0, infQ2MicroC: -3.0, infTargetRM: 1.2 },
  },
  {
    id: 'claim-2-first-charge-free',
    ekCode: 'EK 9.1.A.1 & 9.1.A.3',
    statement:
      '“Bringing the very first point charge q₁ from ∞ into empty space requires zero external work.”',
    verdict: 'TRUE',
    justification:
      'With no other charges present, the electric force on q₁ is zero everywhere along its path, so W₁ = 0. Work only appears starting with the second charge.',
    preset: { mode: 'multi_pair_sum', pairGeometry: 'triangle', assemblyStep: 1, assemblyOrder: 'forward' },
  },
  {
    id: 'claim-3-order-independence',
    ekCode: 'EK 9.1.A.3',
    statement:
      '“Assembling a 4-charge square requires summing 6 unique pairwise terms, and yields the same total U_sys regardless of placement order.”',
    verdict: 'TRUE',
    justification:
      'A 4-charge system has N(N−1)/2 = 6 pairs (4 edges of length L and 2 diagonals of length √2·L). Each assembly order accumulates the exact same 6 terms.',
    preset: { mode: 'multi_pair_sum', pairGeometry: 'square', assemblyStep: 4, assemblyOrder: 'reverse' },
  },
  {
    id: 'claim-4-half-distance',
    ekCode: 'EK 9.1.A.2',
    statement:
      '“Halving the distance between two positive charges quadruples their electric potential energy U_E.”',
    verdict: 'FALSE',
    justification:
      'Coulomb force scales as 1/r² (quadrupling), whereas electric potential energy U_E = kq₁q₂/r scales as 1/r, so halving r exactly doubles U_E.',
    preset: { mode: 'work_from_inf', infQ1MicroC: 4.0, infQ2MicroC: 3.0, infTargetRM: 0.7 },
  },
  {
    id: 'claim-5-dipole-zero-u',
    ekCode: 'EK 9.1.A.2–3',
    statement:
      '“A probe charge placed midway between +Q and −Q has zero probe interaction energy (U₁₃ + U₂₃ = 0), yet still experiences a nonzero electric force.”',
    verdict: 'TRUE',
    justification:
      'At x = 0, U₁₃ + U₂₃ = 0, but the slope dU_E/dx is nonzero (U_E is rising toward +Q and falling toward −Q), so F_x = −dU_E/dx ≠ 0!',
    preset: { mode: 'axis_landscape', axisQ1MicroC: 4.0, axisQ2MicroC: -4.0, axisQ3MicroC: 2.0, axisProbeXM: 0.0 },
  },
];

export const SKILL_3C_DRILLS_91: DrillItem91[] = [
  {
    id: '3c-inf',
    mode: 'work_from_inf',
    prompt:
      'A student logs three trials at r = 0.8 m, 1.6 m, and 3.2 m for fixed charges. Which quantitative evidence best justifies U_E = kq₁q₂/r?',
    options: [
      'The product U_E · r remains constant across all three trials while U_E halves each time r doubles',
      'The ratio U_E / r remains constant across all three trials',
      'The product U_E · r² remains constant across all three trials',
    ],
    correctIndex: 0,
    explanation:
      'Since U_E = kq₁q₂/r, multiplying measured U_E by r recovers the constant kq₁q₂, confirming inverse-first-power scaling rather than 1/r².',
  },
  {
    id: '3c-well',
    mode: 'two_charge_well',
    prompt:
      'Two charges are released from rest and their separation increases. What experimental evidence justifies that the charges have the SAME sign?',
    options: [
      'U_E decreases from a positive initial value toward zero while kinetic energy K rises by the exact amount −ΔU_E',
      'U_E becomes more negative as r increases while kinetic energy decreases',
      'Both U_E and K remain equal to zero throughout the motion',
    ],
    correctIndex: 0,
    explanation:
      'Like charges repel, moving to larger r where positive U_E = kq₁q₂/r drops toward zero and transfers energy into kinetic energy K = −ΔU_E > 0.',
  },
  {
    id: '3c-pair',
    mode: 'multi_pair_sum',
    prompt:
      'In a 3-charge triangle (+4 μC, −3 μC, +2 μC), a student claims U_sys must be positive because two charges are positive. What evidence refutes this?',
    options: [
      'Summing all 3 pairs shows the two negative pairs (U₁₂ + U₂₃) outweigh the single positive pair U₁₃, making U_sys < 0',
      'Any system containing even one negative charge automatically has U_sys < 0',
      'Only adjacent pairs count, so U₁₃ is excluded from the sum',
    ],
    correctIndex: 0,
    explanation:
      'You must evaluate the full pairwise sum Σ q_i q_j / r_ij: here q₁q₂ + q₂q₃ + q₁q₃ = −12 − 6 + 8 = −10 (μC)² < 0, proving U_sys < 0.',
  },
  {
    id: '3c-axis',
    mode: 'axis_landscape',
    prompt:
      'Using the U_E(x) graph between +Q and +Q, what graphical evidence justifies that a +q₃ probe released at x = +0.5 m accelerates leftward?',
    options: [
      'The slope dU_E/dx is positive at x = +0.5 m, and F_x = −dU_E/dx therefore points in the −x direction',
      'The value U_E(+0.5 m) is positive, and positive energy always pushes leftward',
      'The constant pair U₁₂ changes sign whenever x > 0',
    ],
    correctIndex: 0,
    explanation:
      'Force is determined by the negative spatial gradient (−dU_E/dx), not the sign of U_E itself; an upward slope to the right yields a leftward restoring force.',
  },
];
