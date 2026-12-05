/**
 * AP Physics C: Electricity & Magnetism — Topic 11.7: Kirchhoff's Junction Rule
 *
 * Pure, deterministic physics engine covering:
 * - LO 11.7.A: Describe a circuit or elements of a circuit by applying Kirchhoff's junction rule.
 * - EK 11.7.A.1: Kirchhoff's junction rule is a consequence of the conservation of electric charge.
 * - EK 11.7.A.2: Total charge entering a junction per unit time equals total charge exiting per unit time:
 *                Σ I_in = Σ I_out
 * - Suggested Skills: 1.B (quantitative graphs + plotted data), 2.B (calculate unknown with units),
 *                     3.A (experimental procedures), 3.B (apply law/model to make a claim).
 */

export type Junction117Mode =
  | 'parallel_divider'
  | 'multi_branch_node'
  | 'coupled_network'
  | 'ammeter_lab';

export type Junction117SkillTab = '1.B' | '2.B' | '3.A' | '3.B';

export type BranchFlowDir = 'in' | 'out';

export type AmmeterPlacement = 'series_valid' | 'parallel_short';

export interface KnownBranchSpec {
  id: string;
  label: string;
  currentA: number; // magnitude >= 0
  dir: BranchFlowDir;
  accentHex: string;
}

export interface RecordedJunctionTrial {
  id: number;
  emfV: number;
  r1Ohm: number;
  r2Ohm: number;
  switch2Closed: boolean;
  iTotalA: number;
  i1A: number;
  i2A: number;
  sumBranchA: number;
  residualA: number;
}

export interface KirchhoffJunction117Params {
  mode: Junction117Mode;
  // Mode 1 & Mode 4 source and resistances
  emf1V: number;
  r1Ohm: number;
  r2Ohm: number;
  r3Ohm: number;
  // Mode 1 charge observation window Δt (seconds)
  windowSeconds: number;
  // Mode 2: 5-way junction node (4 known branches + 1 unknown I_x)
  branch1A: number;
  branch1Dir: BranchFlowDir;
  branch2A: number;
  branch2Dir: BranchFlowDir;
  branch3A: number;
  branch3Dir: BranchFlowDir;
  branch4A: number;
  branch4Dir: BranchFlowDir;
  // Mode 3: Coupled two-battery network
  emf2V: number;
  // Mode 4: Ammeter placement & switch
  switch2Closed: boolean;
  ammeterPlacement: AmmeterPlacement;
  // Visual toggles
  showFluxConduits: boolean;
  showChargePackets: boolean;
  isPlaying: boolean;
}

export const DEFAULT_JUNCTION_117_PARAMS: KirchhoffJunction117Params = {
  mode: 'parallel_divider',
  emf1V: 12.0,
  r1Ohm: 4.0,
  r2Ohm: 6.0,
  r3Ohm: 12.0,
  windowSeconds: 5.0,
  branch1A: 4.5,
  branch1Dir: 'in',
  branch2A: 2.0,
  branch2Dir: 'in',
  branch3A: 3.5,
  branch3Dir: 'out',
  branch4A: 1.2,
  branch4Dir: 'out',
  emf2V: 4.0,
  switch2Closed: true,
  ammeterPlacement: 'series_valid',
  showFluxConduits: true,
  showChargePackets: true,
  isPlaying: true,
};

export interface ParallelDividerResult {
  emfV: number;
  r1Ohm: number;
  r2Ohm: number;
  r3Ohm: number;
  rEqOhm: number;
  i1A: number;
  i2A: number;
  i3A: number;
  iTotalA: number;
  sumInA: number;
  sumOutA: number;
  residualA: number;
  chargeRateNetCPerS: number;
  windowSeconds: number;
  deltaQInC: number;
  deltaQ1C: number;
  deltaQ2C: number;
  deltaQ3C: number;
  deltaQOutC: number;
  share1Pct: number;
  share2Pct: number;
  share3Pct: number;
  chargeCurve: Array<{ tS: number; qInC: number; q1C: number; q2C: number; q3C: number }>;
}

export interface NodeBranchSolved {
  id: string;
  label: string;
  magnitudeA: number;
  dir: BranchFlowDir;
  signedIntoNodeA: number;
  isUnknown: boolean;
  accentHex: string;
  angleDeg: number;
}

export interface MultiBranchNodeResult {
  branches: NodeBranchSolved[];
  unknownMagnitudeA: number;
  unknownDir: BranchFlowDir;
  unknownSignedOutA: number; // positive = exiting, negative = entering
  sumInKnownA: number;
  sumOutKnownA: number;
  totalSumInA: number;
  totalSumOutA: number;
  residualA: number;
  unknownSummary: string;
}

export interface CoupledNetworkResult {
  emf1V: number;
  emf2V: number;
  r1Ohm: number;
  r2Ohm: number;
  r3Ohm: number;
  vNodeAV: number;
  i1UpA: number; // positive = entering Node A from left
  i2DownA: number; // positive = exiting Node A down center
  i3UpA: number; // positive = entering Node A from right
  i1DirAtNodeA: BranchFlowDir;
  i2DirAtNodeA: BranchFlowDir;
  i3DirAtNodeA: BranchFlowDir;
  sumInNodeAA: number;
  sumOutNodeAA: number;
  residualNodeAA: number;
  sumInNodeBA: number;
  sumOutNodeBA: number;
  residualNodeBA: number;
  emf2ReversalV: number;
  i3RegimeLabel: string;
  sweepPoints: Array<{ emf2V: number; i1A: number; i2A: number; i3A: number }>;
}

export interface AmmeterLabResult {
  emfV: number;
  r1Ohm: number;
  r2Ohm: number;
  switch2Closed: boolean;
  ammeterPlacement: AmmeterPlacement;
  isShortFault: boolean;
  iTotalA: number;
  i1A: number;
  i2A: number;
  iBypassShortA: number;
  sumBranchA: number;
  residualA: number;
  faultWarning: string | null;
  currentTrial: Omit<RecordedJunctionTrial, 'id'>;
}

export interface CalculationStep2B {
  stepNumber: number;
  title: string;
  expression: string;
  note: string;
}

export interface Skill2BCalculation {
  headline: string;
  knownsLine: string;
  steps: CalculationStep2B[];
  finalAnswerLabel: string;
  finalAnswerValue: string;
}

export interface Skill3AProcedure {
  scientificQuestion: string;
  apparatusSummary: string;
  steps: Array<{ num: number; action: string; detail: string }>;
  graphInstruction: string;
  errorAnalysis: string;
}

export interface Skill3BClaim {
  id: string;
  ekCode: string;
  claim: string;
  verdict: 'Supported' | 'Refuted';
  justification: string;
  presetActionLabel: string;
  presetPatch: Partial<KirchhoffJunction117Params>;
}

export interface KirchhoffJunction117Result {
  mode: Junction117Mode;
  parallel: ParallelDividerResult;
  multiBranch: MultiBranchNodeResult;
  coupled: CoupledNetworkResult;
  ammeterLab: AmmeterLabResult;
  // Unified top-level telemetry
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  thirdLabel: string;
  thirdValue: string;
  statusLabel: string;
  insightBanner: string;
  // Exact Topic 11.7 Suggested Skills (1.B, 2.B, 3.A, 3.B)
  skill2B: Skill2BCalculation;
  skill3A: Skill3AProcedure;
  skill3B: Skill3BClaim[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function zeroClean(v: number): number {
  return Math.abs(v) < 1e-9 ? 0 : v;
}

export function formatSignedA(v: number, digits = 2): string {
  const c = zeroClean(v);
  if (c === 0) return `0.${'0'.repeat(digits)} A`;
  return `${c > 0 ? '+' : '−'}${Math.abs(c).toFixed(digits)} A`;
}

/**
 * Mode 1: Parallel 3-Branch Current Divider & Charge-Conservation Counter
 */
export function computeParallelDivider(
  params: KirchhoffJunction117Params,
): ParallelDividerResult {
  const emfV = clamp(params.emf1V, 1, 24);
  const r1Ohm = clamp(params.r1Ohm, 1, 24);
  const r2Ohm = clamp(params.r2Ohm, 1, 24);
  const r3Ohm = clamp(params.r3Ohm, 1, 24);
  const windowSeconds = clamp(params.windowSeconds, 1, 12);

  const i1A = emfV / r1Ohm;
  const i2A = emfV / r2Ohm;
  const i3A = emfV / r3Ohm;
  const iTotalA = i1A + i2A + i3A;
  const rEqOhm = 1 / (1 / r1Ohm + 1 / r2Ohm + 1 / r3Ohm);

  const sumInA = iTotalA;
  const sumOutA = i1A + i2A + i3A;
  const residualA = zeroClean(sumInA - sumOutA);

  const deltaQInC = iTotalA * windowSeconds;
  const deltaQ1C = i1A * windowSeconds;
  const deltaQ2C = i2A * windowSeconds;
  const deltaQ3C = i3A * windowSeconds;
  const deltaQOutC = deltaQ1C + deltaQ2C + deltaQ3C;

  const share1Pct = (i1A / iTotalA) * 100;
  const share2Pct = (i2A / iTotalA) * 100;
  const share3Pct = (i3A / iTotalA) * 100;

  const chargeCurve: ParallelDividerResult['chargeCurve'] = [];
  for (let i = 0; i <= 10; i++) {
    const tS = (windowSeconds * i) / 10;
    chargeCurve.push({
      tS,
      qInC: iTotalA * tS,
      q1C: i1A * tS,
      q2C: i2A * tS,
      q3C: i3A * tS,
    });
  }

  return {
    emfV,
    r1Ohm,
    r2Ohm,
    r3Ohm,
    rEqOhm,
    i1A,
    i2A,
    i3A,
    iTotalA,
    sumInA,
    sumOutA,
    residualA,
    chargeRateNetCPerS: residualA,
    windowSeconds,
    deltaQInC,
    deltaQ1C,
    deltaQ2C,
    deltaQ3C,
    deltaQOutC,
    share1Pct,
    share2Pct,
    share3Pct,
    chargeCurve,
  };
}

/**
 * Mode 2: 5-Way Multi-Branch Node Solver (4 known branches + 1 unknown I_x)
 */
export function computeMultiBranchNode(
  params: KirchhoffJunction117Params,
): MultiBranchNodeResult {
  const knownSpecs: Array<{
    id: string;
    label: string;
    mag: number;
    dir: BranchFlowDir;
    accentHex: string;
    angleDeg: number;
  }> = [
    { id: 'b1', label: 'I₁', mag: clamp(params.branch1A, 0, 10), dir: params.branch1Dir, accentHex: '#38bdf8', angleDeg: 180 },
    { id: 'b2', label: 'I₂', mag: clamp(params.branch2A, 0, 10), dir: params.branch2Dir, accentHex: '#fbbf24', angleDeg: 112 },
    { id: 'b3', label: 'I₃', mag: clamp(params.branch3A, 0, 10), dir: params.branch3Dir, accentHex: '#fb7185', angleDeg: 38 },
    { id: 'b4', label: 'I₄', mag: clamp(params.branch4A, 0, 10), dir: params.branch4Dir, accentHex: '#a78bfa', angleDeg: -115 },
  ];

  let sumInKnownA = 0;
  let sumOutKnownA = 0;
  for (const b of knownSpecs) {
    if (b.dir === 'in') sumInKnownA += b.mag;
    else sumOutKnownA += b.mag;
  }

  // Conservation of charge: Σ I_in = Σ I_out
  // If unknown exits: sumInKnownA = sumOutKnownA + I_x_out  =>  I_x_out = sumInKnownA - sumOutKnownA
  const unknownSignedOutA = zeroClean(sumInKnownA - sumOutKnownA);
  const unknownDir: BranchFlowDir = unknownSignedOutA >= 0 ? 'out' : 'in';
  const unknownMagnitudeA = Math.abs(unknownSignedOutA);

  const totalSumInA = sumInKnownA + (unknownDir === 'in' ? unknownMagnitudeA : 0);
  const totalSumOutA = sumOutKnownA + (unknownDir === 'out' ? unknownMagnitudeA : 0);
  const residualA = zeroClean(totalSumInA - totalSumOutA);

  const branches: NodeBranchSolved[] = [
    ...knownSpecs.map((b) => ({
      id: b.id,
      label: b.label,
      magnitudeA: b.mag,
      dir: b.dir,
      signedIntoNodeA: b.dir === 'in' ? b.mag : -b.mag,
      isUnknown: false,
      accentHex: b.accentHex,
      angleDeg: b.angleDeg,
    })),
    {
      id: 'bx',
      label: 'Iₓ',
      magnitudeA: unknownMagnitudeA,
      dir: unknownDir,
      signedIntoNodeA: unknownDir === 'in' ? unknownMagnitudeA : -unknownMagnitudeA,
      isUnknown: true,
      accentHex: '#34d399',
      angleDeg: -38,
    },
  ];

  const unknownSummary =
    unknownMagnitudeA < 1e-4
      ? '0.00 A (Balanced)'
      : `${unknownMagnitudeA.toFixed(2)} A (${unknownDir === 'out' ? 'Exiting' : 'Entering'})`;

  return {
    branches,
    unknownMagnitudeA,
    unknownDir,
    unknownSignedOutA,
    sumInKnownA,
    sumOutKnownA,
    totalSumInA,
    totalSumOutA,
    residualA,
    unknownSummary,
  };
}

/**
 * Mode 3: Coupled Two-Battery Circuit with Junction Reversal
 */
export function computeCoupledNetwork(
  params: KirchhoffJunction117Params,
): CoupledNetworkResult {
  const emf1V = clamp(params.emf1V, 1, 24);
  const emf2V = clamp(params.emf2V, 0, 24);
  const r1Ohm = clamp(params.r1Ohm, 1, 20);
  const r2Ohm = clamp(params.r2Ohm, 1, 20);
  const r3Ohm = clamp(params.r3Ohm, 1, 20);

  const gTotal = 1 / r1Ohm + 1 / r2Ohm + 1 / r3Ohm;
  const vNodeAV = (emf1V / r1Ohm + emf2V / r3Ohm) / gTotal;

  const i1UpA = zeroClean((emf1V - vNodeAV) / r1Ohm);
  const i2DownA = zeroClean(vNodeAV / r2Ohm);
  const i3UpA = zeroClean((emf2V - vNodeAV) / r3Ohm);

  const i1DirAtNodeA: BranchFlowDir = i1UpA >= 0 ? 'in' : 'out';
  const i2DirAtNodeA: BranchFlowDir = i2DownA >= 0 ? 'out' : 'in';
  const i3DirAtNodeA: BranchFlowDir = i3UpA >= 0 ? 'in' : 'out';

  const contribsNodeA = [
    { val: Math.abs(i1UpA), dir: i1DirAtNodeA },
    { val: Math.abs(i2DownA), dir: i2DirAtNodeA },
    { val: Math.abs(i3UpA), dir: i3DirAtNodeA },
  ];

  const sumInNodeAA = contribsNodeA.filter((c) => c.dir === 'in').reduce((s, c) => s + c.val, 0);
  const sumOutNodeAA = contribsNodeA.filter((c) => c.dir === 'out').reduce((s, c) => s + c.val, 0);
  const residualNodeAA = zeroClean(sumInNodeAA - sumOutNodeAA);

  // At Bottom Node B, every branch direction is exact opposite of Node A
  const sumInNodeBA = sumOutNodeAA;
  const sumOutNodeBA = sumInNodeAA;
  const residualNodeBA = zeroClean(sumInNodeBA - sumOutNodeBA);

  // Exact ε2 threshold where I3 = 0 (i.e. V_A = ε2 = ε1 * R2 / (R1 + R2))
  const emf2ReversalV = (emf1V * r2Ohm) / (r1Ohm + r2Ohm);

  const i3RegimeLabel =
    Math.abs(i3UpA) < 0.02
      ? 'I₃ = 0 A (Threshold)'
      : i3UpA > 0
        ? 'I₃ Enters Node A'
        : 'I₃ Exits Node A';

  const sweepPoints: CoupledNetworkResult['sweepPoints'] = [];
  for (let v2 = 0; v2 <= 24; v2 += 2) {
    const vA = (emf1V / r1Ohm + v2 / r3Ohm) / gTotal;
    sweepPoints.push({
      emf2V: v2,
      i1A: (emf1V - vA) / r1Ohm,
      i2A: vA / r2Ohm,
      i3A: (v2 - vA) / r3Ohm,
    });
  }

  return {
    emf1V,
    emf2V,
    r1Ohm,
    r2Ohm,
    r3Ohm,
    vNodeAV,
    i1UpA,
    i2DownA,
    i3UpA,
    i1DirAtNodeA,
    i2DirAtNodeA,
    i3DirAtNodeA,
    sumInNodeAA,
    sumOutNodeAA,
    residualNodeAA,
    sumInNodeBA,
    sumOutNodeBA,
    residualNodeBA,
    emf2ReversalV,
    i3RegimeLabel,
    sweepPoints,
  };
}

/**
 * Mode 4: Ammeter Placement & Quantitative Experimental Verification Lab
 */
export function computeAmmeterLab(params: KirchhoffJunction117Params): AmmeterLabResult {
  const emfV = clamp(params.emf1V, 2, 24);
  const r1Ohm = clamp(params.r1Ohm, 1, 24);
  const r2Ohm = clamp(params.r2Ohm, 1, 24);
  const switch2Closed = params.switch2Closed;
  const ammeterPlacement = params.ammeterPlacement;
  const isShortFault = ammeterPlacement === 'parallel_short';

  if (!isShortFault) {
    const i1A = emfV / r1Ohm;
    const i2A = switch2Closed ? emfV / r2Ohm : 0;
    const iTotalA = i1A + i2A;
    const sumBranchA = i1A + i2A;
    const residualA = zeroClean(iTotalA - sumBranchA);

    return {
      emfV,
      r1Ohm,
      r2Ohm,
      switch2Closed,
      ammeterPlacement,
      isShortFault: false,
      iTotalA,
      i1A,
      i2A,
      iBypassShortA: 0,
      sumBranchA,
      residualA,
      faultWarning: null,
      currentTrial: {
        emfV,
        r1Ohm,
        r2Ohm,
        switch2Closed,
        iTotalA,
        i1A,
        i2A,
        sumBranchA,
        residualA,
      },
    };
  }

  // Miswired ammeter in parallel across R2 (low internal resistance r_A = 0.25 Ω + source r_src = 0.5 Ω)
  const rSrc = 0.5;
  const rAmmeter = 0.25;
  const gParallel = 1 / r1Ohm + (switch2Closed ? 1 / r2Ohm : 0) + 1 / rAmmeter;
  const rPar = 1 / gParallel;
  const iTotalA = emfV / (rSrc + rPar);
  const vBus = iTotalA * rPar;
  const i1A = vBus / r1Ohm;
  const i2A = switch2Closed ? vBus / r2Ohm : 0;
  const iBypassShortA = vBus / rAmmeter;
  const sumBranchA = i1A + i2A + iBypassShortA;
  const residualA = zeroClean(iTotalA - sumBranchA);

  return {
    emfV,
    r1Ohm,
    r2Ohm,
    switch2Closed,
    ammeterPlacement,
    isShortFault: true,
    iTotalA,
    i1A,
    i2A,
    iBypassShortA,
    sumBranchA,
    residualA,
    faultWarning: `Short-circuit fault! Wiring low-resistance Ammeter A₂ in parallel across R₂ diverts ${iBypassShortA.toFixed(2)} A through the meter and collapses V_bus to ${vBus.toFixed(2)} V. Wire ammeters strictly in SERIES!`,
    currentTrial: {
      emfV,
      r1Ohm,
      r2Ohm,
      switch2Closed,
      iTotalA,
      i1A,
      i2A,
      sumBranchA,
      residualA,
    },
  };
}

/** Generate 5 clean quantitative experimental trials across R₂ values for Skill 1.B / 3.A */
export function generateDefaultAmmeterTrials(
  emfV = 12.0,
  r1Ohm = 4.0,
): RecordedJunctionTrial[] {
  const r2Series = [24.0, 12.0, 6.0, 4.0, 2.4];
  return r2Series.map((r2, idx) => {
    const i1A = emfV / r1Ohm;
    const i2A = emfV / r2;
    const iTotalA = i1A + i2A;
    return {
      id: idx + 1,
      emfV,
      r1Ohm,
      r2Ohm: r2,
      switch2Closed: true,
      iTotalA,
      i1A,
      i2A,
      sumBranchA: i1A + i2A,
      residualA: 0,
    };
  });
}

function buildSkill2B(
  params: KirchhoffJunction117Params,
  parallel: ParallelDividerResult,
  multiBranch: MultiBranchNodeResult,
  coupled: CoupledNetworkResult,
  ammeterLab: AmmeterLabResult,
): Skill2BCalculation {
  if (params.mode === 'parallel_divider') {
    return {
      headline: 'Calculate Trunk Current & Charge Transfer (Junction A)',
      knownsLine: `ε = ${parallel.emfV.toFixed(1)} V · R₁ = ${parallel.r1Ohm.toFixed(1)} Ω · R₂ = ${parallel.r2Ohm.toFixed(1)} Ω · R₃ = ${parallel.r3Ohm.toFixed(1)} Ω`,
      steps: [
        {
          stepNumber: 1,
          title: 'Compute Each Branch Current (Ohm’s Law)',
          expression: `I₁ = ${parallel.i1A.toFixed(2)} A, I₂ = ${parallel.i2A.toFixed(2)} A, I₃ = ${parallel.i3A.toFixed(2)} A`,
          note: `Parallel branches share ΔV = ${parallel.emfV.toFixed(1)} V, so I_k = ε / R_k.`,
        },
        {
          stepNumber: 2,
          title: 'Apply Kirchhoff’s Junction Rule (Σ I_in = Σ I_out)',
          expression: `I_tot = I₁ + I₂ + I₃ = ${parallel.i1A.toFixed(2)} + ${parallel.i2A.toFixed(2)} + ${parallel.i3A.toFixed(2)} A`,
          note: `Total inbound rate equals total outbound rate: ${parallel.sumInA.toFixed(2)} A = ${parallel.sumOutA.toFixed(2)} A.`,
        },
        {
          stepNumber: 3,
          title: `Verify Charge Conservation over Δt = ${parallel.windowSeconds.toFixed(1)} s`,
          expression: `ΔQ_in = I_tot·Δt = ${parallel.deltaQInC.toFixed(1)} C = ΔQ₁ + ΔQ₂ + ΔQ₃`,
          note: `${parallel.deltaQ1C.toFixed(1)} C + ${parallel.deltaQ2C.toFixed(1)} C + ${parallel.deltaQ3C.toFixed(1)} C = ${parallel.deltaQOutC.toFixed(1)} C.`,
        },
      ],
      finalAnswerLabel: 'Verified Trunk Current',
      finalAnswerValue: `I_tot = ${parallel.iTotalA.toFixed(2)} A (ΔQ = ${parallel.deltaQInC.toFixed(1)} C)`,
    };
  }

  if (params.mode === 'multi_branch_node') {
    const inList = multiBranch.branches
      .filter((b) => !b.isUnknown && b.dir === 'in')
      .map((b) => `${b.label}(${b.magnitudeA.toFixed(1)}A)`)
      .join(' + ') || '0 A';
    const outList = multiBranch.branches
      .filter((b) => !b.isUnknown && b.dir === 'out')
      .map((b) => `${b.label}(${b.magnitudeA.toFixed(1)}A)`)
      .join(' + ') || '0 A';

    return {
      headline: 'Solve Unknown 5th Branch Current Iₓ (Magnitude & Direction)',
      knownsLine: `Known In: ${multiBranch.sumInKnownA.toFixed(2)} A · Known Out: ${multiBranch.sumOutKnownA.toFixed(2)} A`,
      steps: [
        {
          stepNumber: 1,
          title: 'Sum Known Inbound Currents',
          expression: `Σ I_in,known = ${inList} = ${multiBranch.sumInKnownA.toFixed(2)} A`,
          note: 'Group every branch arrow pointing into Node J.',
        },
        {
          stepNumber: 2,
          title: 'Sum Known Outbound Currents',
          expression: `Σ I_out,known = ${outList} = ${multiBranch.sumOutKnownA.toFixed(2)} A`,
          note: 'Group every branch arrow pointing out of Node J.',
        },
        {
          stepNumber: 3,
          title: 'Enforce Σ I_in = Σ I_out for Unknown Iₓ',
          expression: `Iₓ = Σ I_in,known − Σ I_out,known = ${formatSignedA(multiBranch.unknownSignedOutA)}`,
          note:
            multiBranch.unknownSignedOutA >= 0
              ? `Positive difference means ${multiBranch.unknownMagnitudeA.toFixed(2)} A must EXIT Node J.`
              : `Negative difference means ${multiBranch.unknownMagnitudeA.toFixed(2)} A must ENTER Node J.`,
        },
      ],
      finalAnswerLabel: 'Unknown Branch Iₓ',
      finalAnswerValue: multiBranch.unknownSummary,
    };
  }

  if (params.mode === 'coupled_network') {
    return {
      headline: 'Calculate Coupled Branch Currents at Junction A',
      knownsLine: `ε₁ = ${coupled.emf1V.toFixed(1)} V · ε₂ = ${coupled.emf2V.toFixed(1)} V · R₁ = ${coupled.r1Ohm.toFixed(1)} Ω · R₂ = ${coupled.r2Ohm.toFixed(1)} Ω · R₃ = ${coupled.r3Ohm.toFixed(1)} Ω`,
      steps: [
        {
          stepNumber: 1,
          title: 'Write Junction Rule in Terms of V_A',
          expression: `(ε₁ − V_A)/R₁ + (ε₂ − V_A)/R₃ = V_A/R₂`,
          note: 'Enforcing Σ I_in = Σ I_out at Top Junction A determines node voltage V_A uniquely.',
        },
        {
          stepNumber: 2,
          title: 'Solve Node Potential V_A',
          expression: `V_A = ${coupled.vNodeAV.toFixed(2)} V`,
          note: `Reversal threshold where I₃ = 0 occurs at ε₂ = ${coupled.emf2ReversalV.toFixed(2)} V.`,
        },
        {
          stepNumber: 3,
          title: 'Evaluate Branch Currents & Verify Σ I_in = Σ I_out',
          expression: `I₁ = ${coupled.i1UpA.toFixed(2)} A, I₂ = ${coupled.i2DownA.toFixed(2)} A, I₃ = ${formatSignedA(coupled.i3UpA)}`,
          note: `At Node A: Σ I_in = ${coupled.sumInNodeAA.toFixed(2)} A = Σ I_out = ${coupled.sumOutNodeAA.toFixed(2)} A.`,
        },
      ],
      finalAnswerLabel: 'Junction A Balance',
      finalAnswerValue: `Σ I_in = Σ I_out = ${coupled.sumInNodeAA.toFixed(2)} A`,
    };
  }

  return {
    headline: 'Verify Measured Ammeter Sum Against Trunk Current',
    knownsLine: `ε = ${ammeterLab.emfV.toFixed(1)} V · R₁ = ${ammeterLab.r1Ohm.toFixed(1)} Ω · R₂ = ${ammeterLab.r2Ohm.toFixed(1)} Ω (${ammeterLab.switch2Closed ? 'S₂ Closed' : 'S₂ Open'})`,
    steps: [
      {
        stepNumber: 1,
        title: 'Read Series Branch Ammeters A₁ & A₂',
        expression: `I₁ = ${ammeterLab.i1A.toFixed(2)} A,  I₂ = ${ammeterLab.i2A.toFixed(2)} A`,
        note: ammeterLab.switch2Closed
          ? 'Both parallel branches conduct charge from Junction A to Junction B.'
          : 'Switch S₂ is open, so I₂ = 0 A and all trunk current flows through R₁.',
      },
      {
        stepNumber: 2,
        title: 'Sum Outgoing Branch Currents',
        expression: ammeterLab.isShortFault
          ? `I₁ + I₂ + I_short = ${ammeterLab.sumBranchA.toFixed(2)} A`
          : `I₁ + I₂ = ${ammeterLab.sumBranchA.toFixed(2)} A`,
        note: ammeterLab.isShortFault
          ? 'Parallel ammeter creates a bypass short branch carrying most of the surge!'
          : 'Compare this sum directly with trunk ammeter A₀ reading.',
      },
      {
        stepNumber: 3,
        title: 'Check Conservation Residual',
        expression: `I_tot − Σ I_branches = ${ammeterLab.residualA.toFixed(3)} A`,
        note: 'Exact zero residual confirms conservation of electric charge at the junction.',
      },
    ],
    finalAnswerLabel: 'Experimental Check',
    finalAnswerValue: `I_tot = ${ammeterLab.iTotalA.toFixed(2)} A · Δ = 0.00 A`,
  };
}

function buildSkill3A(params: KirchhoffJunction117Params): Skill3AProcedure {
  const modeHint =
    params.mode === 'ammeter_lab'
      ? 'You are live in the Ammeter Lab! Vary R₂ or toggle Switch S₂ and click "Record Trial" to plot quantitative data on the 1.B graph.'
      : 'Click "Open Ammeter Lab" below to test valid series vs. invalid parallel ammeter wiring and record real multi-trial data.';

  return {
    scientificQuestion:
      'How can you experimentally verify that Σ I_in = Σ I_out at a circuit junction as branch resistance changes?',
    apparatusSummary:
      'DC power supply (ε), fixed resistor R₁, variable rheostat R₂, switch S₂, and three low-resistance ammeters (A₀ in trunk, A₁ in branch 1, A₂ in branch 2).',
    steps: [
      {
        num: 1,
        action: 'Wire Ammeters Strictly in Series',
        detail:
          'Insert A₀ in series with the battery trunk before Junction A, A₁ in series with R₁, and A₂ in series with R₂. Never wire an ammeter in parallel across a resistor (its near-zero resistance shorts the branch).',
      },
      {
        num: 2,
        action: 'Vary Independent Variable R₂ Across ≥ 5 Trials',
        detail:
          'Keep ε and R₁ fixed. Step R₂ across 5 distinct resistances (e.g. 24 Ω → 2.4 Ω) and test opening switch S₂ to include the I₂ = 0 A boundary trial.',
      },
      {
        num: 3,
        action: 'Record Simultaneous Ammeter Readings',
        detail:
          'For each setting, measure I_tot (from A₀), I₁ (from A₁), and I₂ (from A₂), then compute Σ I_out = I₁ + I₂.',
      },
      {
        num: 4,
        action: 'Plot (I₁ + I₂) vs. I_tot for Linear Slope Analysis',
        detail:
          'A straight line through the origin with slope = 1.00 ± δ confirms Σ I_in = Σ I_out independent of branch resistance.',
      },
    ],
    graphInstruction: modeHint,
    errorAnalysis:
      'Non-ideal ammeter internal resistance slightly reduces total circuit current, yet Σ I_in = Σ I_out still holds strictly because charge cannot accumulate inside a junction.',
  };
}

function buildSkill3B(): Skill3BClaim[] {
  return [
    {
      id: 'claim-charge-cons',
      ekCode: 'EK 11.7.A.1',
      claim:
        '“Because electric charge is conserved and cannot pile up inside a steady-state wire junction, total current entering a node must equal total current leaving it.”',
      verdict: 'Supported',
      justification:
        'EK 11.7.A.1–2: Current is charge per unit time (I = dq/dt). In steady state dQ_node/dt = 0, so Σ I_in = Σ I_out follows directly from conservation of electric charge.',
      presetActionLabel: 'Load Divider Lab',
      presetPatch: { mode: 'parallel_divider', emf1V: 12, r1Ohm: 4, r2Ohm: 6, r3Ohm: 12 },
    },
    {
      id: 'claim-equal-split',
      ekCode: 'EK 11.7.A.2',
      claim:
        '“When current reaches a 3-way parallel junction, it always splits equally (one-third into each branch) regardless of branch resistance.”',
      verdict: 'Refuted',
      justification:
        'Junction rule requires I_tot = I₁ + I₂ + I₃, NOT equal division! Because parallel branches share ΔV, current splits inversely with resistance (I_k = ΔV / R_k): smaller R takes a larger share.',
      presetActionLabel: 'Compare 4Ω / 6Ω / 12Ω',
      presetPatch: { mode: 'parallel_divider', emf1V: 12, r1Ohm: 4, r2Ohm: 6, r3Ohm: 12 },
    },
    {
      id: 'claim-reversal',
      ekCode: 'EK 11.7.A.2',
      claim:
        '“In a two-battery network, if raising ε₂ reverses the direction of branch current I₃, Kirchhoff’s junction rule temporarily breaks down at the node.”',
      verdict: 'Refuted',
      justification:
        'Reversing I₃ merely moves I₃ from the Σ I_out side to the Σ I_in side of the junction equation. At every value of ε₂—including the zero-crossing—Σ I_in = Σ I_out holds identically.',
      presetActionLabel: 'Test Reversal Lab',
      presetPatch: { mode: 'coupled_network', emf1V: 12, emf2V: 10, r1Ohm: 4, r2Ohm: 6, r3Ohm: 6 },
    },
    {
      id: 'claim-ammeter-parallel',
      ekCode: 'Skill 3.A',
      claim:
        '“To measure branch current I₂ cleanly without breaking the circuit, connect a low-resistance ammeter in parallel across resistor R₂.”',
      verdict: 'Refuted',
      justification:
        'An ideal ammeter has near-zero resistance. Wiring it in parallel across R₂ creates a short-circuit bypass path that diverts almost all current through the meter; ammeters must be wired in SERIES.',
      presetActionLabel: 'Test Parallel Fault',
      presetPatch: { mode: 'ammeter_lab', ammeterPlacement: 'parallel_short', switch2Closed: true },
    },
  ];
}

/** Master aggregator computing all 4 modes + exact Topic 11.7 Suggested Skills */
export function computeKirchhoffJunction117(
  params: KirchhoffJunction117Params,
): KirchhoffJunction117Result {
  const parallel = computeParallelDivider(params);
  const multiBranch = computeMultiBranchNode(params);
  const coupled = computeCoupledNetwork(params);
  const ammeterLab = computeAmmeterLab(params);

  let primaryLabel = 'Σ I_in (Trunk)';
  let primaryValue = `${parallel.sumInA.toFixed(2)} A`;
  let secondaryLabel = 'Σ I_out (Branches)';
  let secondaryValue = `${parallel.sumOutA.toFixed(2)} A`;
  let thirdLabel = 'Net dQ/dt';
  let thirdValue = `${parallel.residualA.toFixed(2)} C/s`;
  let statusLabel = `ΔQ = ${parallel.deltaQInC.toFixed(1)} C`;
  let insightBanner = `EK 11.7.A.1–2: Over ${parallel.windowSeconds.toFixed(1)} s, ${parallel.deltaQInC.toFixed(1)} C enters Junction A and splits inversely with resistance (${parallel.deltaQ1C.toFixed(1)} + ${parallel.deltaQ2C.toFixed(1)} + ${parallel.deltaQ3C.toFixed(1)} = ${parallel.deltaQOutC.toFixed(1)} C).`;

  if (params.mode === 'multi_branch_node') {
    primaryLabel = 'Σ I_in Total';
    primaryValue = `${multiBranch.totalSumInA.toFixed(2)} A`;
    secondaryLabel = 'Σ I_out Total';
    secondaryValue = `${multiBranch.totalSumOutA.toFixed(2)} A`;
    thirdLabel = 'Solved Iₓ';
    thirdValue = `${multiBranch.unknownMagnitudeA.toFixed(2)} A`;
    statusLabel =
      multiBranch.unknownMagnitudeA < 1e-4
        ? 'Iₓ = 0 (Balanced)'
        : multiBranch.unknownDir === 'out'
          ? 'Iₓ Exiting Node'
          : 'Iₓ Entering Node';
    insightBanner = `EK 11.7.A.2: Known branches send ${multiBranch.sumInKnownA.toFixed(2)} A in and ${multiBranch.sumOutKnownA.toFixed(2)} A out, so conservation of charge forces unknown branch Iₓ = ${multiBranch.unknownSummary}.`;
  } else if (params.mode === 'coupled_network') {
    primaryLabel = 'Node A Σ I_in';
    primaryValue = `${coupled.sumInNodeAA.toFixed(2)} A`;
    secondaryLabel = 'Node A Σ I_out';
    secondaryValue = `${coupled.sumOutNodeAA.toFixed(2)} A`;
    thirdLabel = 'Branch I₃';
    thirdValue = formatSignedA(coupled.i3UpA);
    statusLabel = coupled.i3RegimeLabel;
    insightBanner = `EK 11.7.A.2: Sweeping ε₂ across ${coupled.emf2ReversalV.toFixed(1)} V flips I₃ from exiting to entering Node A, while Σ I_in = Σ I_out = ${coupled.sumInNodeAA.toFixed(2)} A remains exact at both junctions.`;
  } else if (params.mode === 'ammeter_lab') {
    primaryLabel = 'Trunk A₀ (I_tot)';
    primaryValue = `${ammeterLab.iTotalA.toFixed(2)} A`;
    secondaryLabel = ammeterLab.isShortFault ? 'Short A₂ Surge' : 'A₁ + A₂ Sum';
    secondaryValue = ammeterLab.isShortFault
      ? `${ammeterLab.iBypassShortA.toFixed(2)} A`
      : `${ammeterLab.sumBranchA.toFixed(2)} A`;
    thirdLabel = 'Junction Δ';
    thirdValue = `${ammeterLab.residualA.toFixed(2)} A`;
    statusLabel = ammeterLab.isShortFault
      ? 'Parallel Fault!'
      : ammeterLab.switch2Closed
        ? 'Series Valid'
        : 'S₂ Open (I₂=0)';
    insightBanner = ammeterLab.isShortFault
      ? (ammeterLab.faultWarning ?? 'Parallel ammeter short fault!')
      : `Skill 3.A: Series ammeters measure I_tot = ${ammeterLab.iTotalA.toFixed(2)} A and I₁ + I₂ = ${ammeterLab.i1A.toFixed(2)} + ${ammeterLab.i2A.toFixed(2)} = ${ammeterLab.sumBranchA.toFixed(2)} A. Vary R₂ and record trials to plot slope = 1.00.`;
  }

  return {
    mode: params.mode,
    parallel,
    multiBranch,
    coupled,
    ammeterLab,
    primaryLabel,
    primaryValue,
    secondaryLabel,
    secondaryValue,
    thirdLabel,
    thirdValue,
    statusLabel,
    insightBanner,
    skill2B: buildSkill2B(params, parallel, multiBranch, coupled, ammeterLab),
    skill3A: buildSkill3A(params),
    skill3B: buildSkill3B(),
  };
}
