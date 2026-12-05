/**
 * Pure physics engine for AP Physics C: Electricity & Magnetism
 * Topic 11.6: Kirchhoff's Loop Rule
 *
 * Strictly aligned to AP Physics C: E&M CED Course Framework V.1 (p. 75):
 * - LO 11.6.A: Describe a circuit or elements of a circuit by applying Kirchhoff's loop rule.
 * - EK 11.6.A.1: Energy changes represented via charges moving through potential differences: ΔU_E = qΔV.
 * - EK 11.6.A.2: Kirchhoff's loop rule is a consequence of conservation of energy.
 *   - EK 11.6.A.2.i: Sum of potential differences across all elements in a single closed loop equals zero: ΣΔV = 0.
 *   - EK 11.6.A.2.ii: Values of electric potential represented by a graph of V vs. position within a loop.
 * - Suggested Skills: 1.C, 2.A, 2.C, 3.B.
 */

export type KirchhoffLoop116Mode =
  | 'single_loop_elevation'
  | 'opposing_emfs'
  | 'multi_loop_selector'
  | 'energy_conservation';

export type TraversalDirection = 'cw' | 'ccw';
export type EmfArrangement = 'opposing' | 'aiding';
export type MultiLoopChoice = 'left' | 'right' | 'outer';

export interface KirchhoffLoop116Params {
  mode: KirchhoffLoop116Mode;
  isPlaying: boolean;
  showPotentialRibbon: boolean;
  showChargeFlow: boolean;
  /** Normalized probe position around the active closed loop [0, 1] */
  probePosition: number;

  // Mode 1: Single-loop potential elevation (real battery + R1, R2, R3)
  emf1V: number;
  internalR1Ohm: number;
  r1Ohm: number;
  r2Ohm: number;
  r3Ohm: number;

  // Mode 2: Two-battery opposing / aiding loop + CW/CCW traversal
  emf2V: number;
  internalR2Ohm: number;
  emfArrangement: EmfArrangement;
  traversalDir: TraversalDirection;

  // Mode 3: Coupled two-loop circuit (left ε1/R1, center R2, right ε2/R3)
  activeLoop: MultiLoopChoice;

  // Mode 4: Energy conservation ΔU_E = qΔV & ground-reference shift
  testChargeC: number;
  groundRefV: number;
}

export const DEFAULT_KIRCHHOFF_LOOP_116_PARAMS: KirchhoffLoop116Params = {
  mode: 'single_loop_elevation',
  isPlaying: true,
  showPotentialRibbon: true,
  showChargeFlow: true,
  probePosition: 0.36,

  emf1V: 12,
  internalR1Ohm: 1.0,
  r1Ohm: 3.0,
  r2Ohm: 5.0,
  r3Ohm: 3.0,

  emf2V: 6,
  internalR2Ohm: 1.0,
  emfArrangement: 'opposing',
  traversalDir: 'cw',

  activeLoop: 'left',

  testChargeC: 2.0,
  groundRefV: 0.0,
};

export interface LoopElementStep {
  id: string;
  label: string;
  kind: 'wire' | 'battery' | 'internal_r' | 'resistor';
  sStart: number;
  sEnd: number;
  vStart: number;
  vEnd: number;
  deltaV: number;
  deltaUJ: number;
  symbolicTerm: string;
  accentHex: string;
}

export interface PotentialProfilePoint {
  s: number;
  v: number;
  label?: string;
}

export interface LoopWalkResult {
  steps: LoopElementStep[];
  profile: PotentialProfilePoint[];
  sumDeltaV: number;
  sumDeltaUJ: number;
  vMin: number;
  vMax: number;
  probeV: number;
  probeDeltaVFromStart: number;
  probeDeltaUFromStartJ: number;
  probeActiveLabel: string;
  loopEquationText: string;
}

export interface SingleLoopResult {
  currentA: number;
  totalResistanceOhm: number;
  terminalVoltageV: number;
  vDropR1: number;
  vDropR2: number;
  vDropR3: number;
  vDropInt: number;
  walk: LoopWalkResult;
}

export interface OpposingEmfResult {
  currentCwA: number;
  currentMagnitudeA: number;
  currentFlowLabel: string;
  totalResistanceOhm: number;
  vTerm1V: number;
  vTerm2V: number;
  battery1State: 'Discharging' | 'Charging' | 'Idle';
  battery2State: 'Discharging' | 'Charging' | 'Idle';
  walk: LoopWalkResult;
}

export interface MultiLoopResult {
  vTopJunctionV: number;
  i1LeftUpA: number;
  i2CenterDownA: number;
  i3RightUpA: number;
  kclResidualA: number;
  leftLoopSumV: number;
  rightLoopSumV: number;
  outerLoopSumV: number;
  activeLoopLabel: string;
  walk: LoopWalkResult;
}

export interface EnergyConservationResult {
  currentA: number;
  vRefV: number;
  qC: number;
  uGainBatteryJ: number;
  uLossR1J: number;
  uLossR2J: number;
  netRoundTripUJ: number;
  uStartJ: number;
  uAtProbeJ: number;
  walk: LoopWalkResult;
}

export interface Skill2AStep {
  stepNumber: number;
  title: string;
  expression: string;
  detail: string;
}

export interface Skill2CRow {
  label: string;
  valueA: string;
  valueB: string;
  comparison: string;
}

export interface Skill3BClaim {
  id: string;
  ekCode: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
  actionLabel: string;
  presetPatch: Partial<KirchhoffLoop116Params>;
}

export interface KirchhoffLoop116Result {
  singleLoop: SingleLoopResult;
  opposing: OpposingEmfResult;
  multiLoop: MultiLoopResult;
  energy: EnergyConservationResult;
  activeWalk: LoopWalkResult;
  activePrimaryLabel: string;
  activePrimaryValue: string;
  activeSecondaryLabel: string;
  activeSecondaryValue: string;
  activeThirdLabel: string;
  activeThirdValue: string;
  activeStatusLabel: string;
  insightText: string;
  skill2ATitle: string;
  skill2ASteps: Skill2AStep[];
  skill2AFinalResult: string;
  skill2CTitle: string;
  skill2CColA: string;
  skill2CColB: string;
  skill2CRows: Skill2CRow[];
  skill3BClaims: Skill3BClaim[];
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatSignedV(v: number, digits = 2): string {
  const clean = Math.abs(v) < 1e-9 ? 0 : v;
  const sign = clean > 0 ? '+' : clean < 0 ? '−' : '';
  return `${sign}${Math.abs(clean).toFixed(digits)} V`;
}

export function formatSignedJ(u: number, digits = 2): string {
  const clean = Math.abs(u) < 1e-9 ? 0 : u;
  const sign = clean > 0 ? '+' : clean < 0 ? '−' : '';
  return `${sign}${Math.abs(clean).toFixed(digits)} J`;
}

/**
 * Helper to turn an ordered sequence of element potential transitions into
 * a piecewise-linear V(s) loop profile for s in [0, 1] and evaluate probe state.
 */
function buildLoopWalk(
  startV: number,
  qC: number,
  probeS: number,
  rawSegments: Array<{
    id: string;
    label: string;
    kind: LoopElementStep['kind'];
    deltaV: number;
    symbolicTerm: string;
    accentHex: string;
    weight: number;
  }>,
  loopEquationText: string,
): LoopWalkResult {
  const totalWeight = rawSegments.reduce((acc, seg) => acc + seg.weight, 0) || 1;
  const steps: LoopElementStep[] = [];
  const profile: PotentialProfilePoint[] = [{ s: 0, v: startV, label: 'Start' }];

  let cursorS = 0;
  let cursorV = startV;
  let sumDeltaV = 0;
  let vMin = startV;
  let vMax = startV;

  for (const seg of rawSegments) {
    const sStart = cursorS;
    const sEnd = clamp(cursorS + seg.weight / totalWeight, 0, 1);
    const vStart = cursorV;
    const vEnd = cursorV + seg.deltaV;
    sumDeltaV += seg.deltaV;
    vMin = Math.min(vMin, vStart, vEnd);
    vMax = Math.max(vMax, vStart, vEnd);

    steps.push({
      id: seg.id,
      label: seg.label,
      kind: seg.kind,
      sStart,
      sEnd,
      vStart,
      vEnd,
      deltaV: seg.deltaV,
      deltaUJ: qC * seg.deltaV,
      symbolicTerm: seg.symbolicTerm,
      accentHex: seg.accentHex,
    });

    profile.push({
      s: sEnd,
      v: vEnd,
      label: seg.kind !== 'wire' ? seg.label : undefined,
    });

    cursorS = sEnd;
    cursorV = vEnd;
  }

  // Ensure last point hits s = 1 cleanly
  if (profile.length > 0) {
    profile[profile.length - 1].s = 1;
  }

  // Interpolate probe potential at probeS in [0, 1]
  const sClamped = clamp(probeS, 0, 1);
  let probeV = startV;
  let probeActiveLabel = steps[0]?.label ?? 'Start';
  for (const st of steps) {
    if (sClamped >= st.sStart - 1e-9 && sClamped <= st.sEnd + 1e-9) {
      const span = Math.max(1e-6, st.sEnd - st.sStart);
      const frac = clamp((sClamped - st.sStart) / span, 0, 1);
      probeV = st.vStart + frac * (st.vEnd - st.vStart);
      probeActiveLabel = st.label;
      break;
    }
  }

  const probeDeltaVFromStart = probeV - startV;
  const probeDeltaUFromStartJ = qC * probeDeltaVFromStart;

  return {
    steps,
    profile,
    sumDeltaV: Math.abs(sumDeltaV) < 1e-10 ? 0 : sumDeltaV,
    sumDeltaUJ: Math.abs(qC * sumDeltaV) < 1e-10 ? 0 : qC * sumDeltaV,
    vMin,
    vMax,
    probeV,
    probeDeltaVFromStart,
    probeDeltaUFromStartJ,
    probeActiveLabel,
    loopEquationText,
  };
}

/**
 * Mode 1: Single-loop real battery + 3 series resistors (V vs. position elevation)
 */
export function computeSingleLoop(params: KirchhoffLoop116Params): SingleLoopResult {
  const emf = clamp(params.emf1V, 1, 24);
  const rInt = clamp(params.internalR1Ohm, 0, 5);
  const r1 = clamp(params.r1Ohm, 0.5, 20);
  const r2 = clamp(params.r2Ohm, 0.5, 20);
  const r3 = clamp(params.r3Ohm, 0.5, 20);
  const totalResistanceOhm = rInt + r1 + r2 + r3;
  const currentA = emf / totalResistanceOhm;

  const vDropInt = currentA * rInt;
  const vDropR1 = currentA * r1;
  const vDropR2 = currentA * r2;
  const vDropR3 = currentA * r3;
  const terminalVoltageV = emf - vDropInt;

  const q = clamp(params.testChargeC, 0.5, 10);
  const v0 = clamp(params.groundRefV, -10, 10);

  const rawSegments: Array<{
    id: string;
    label: string;
    kind: LoopElementStep['kind'];
    deltaV: number;
    symbolicTerm: string;
    accentHex: string;
    weight: number;
  }> = [
    { id: 'w0', label: 'Wire (Neg)', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.7 },
    { id: 'emf', label: 'EMF ε', kind: 'battery', deltaV: +emf, symbolicTerm: '+ε', accentHex: '#fbbf24', weight: 1.0 },
  ];

  if (rInt > 0.001) {
    rawSegments.push({
      id: 'rint',
      label: 'Internal r',
      kind: 'internal_r',
      deltaV: -vDropInt,
      symbolicTerm: '−Ir',
      accentHex: '#f97316',
      weight: 0.7,
    });
  }

  rawSegments.push(
    { id: 'w1', label: 'Top Wire A', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
    { id: 'r1', label: 'Resistor R₁', kind: 'resistor', deltaV: -vDropR1, symbolicTerm: '−IR₁', accentHex: '#fb7185', weight: 1.1 },
    { id: 'w2', label: 'Node B Wire', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
    { id: 'r2', label: 'Resistor R₂', kind: 'resistor', deltaV: -vDropR2, symbolicTerm: '−IR₂', accentHex: '#a78bfa', weight: 1.1 },
    { id: 'w3', label: 'Node C Wire', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
    { id: 'r3', label: 'Resistor R₃', kind: 'resistor', deltaV: -vDropR3, symbolicTerm: '−IR₃', accentHex: '#34d399', weight: 1.1 },
    { id: 'w4', label: 'Return Wire', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
  );

  const eqText =
    rInt > 0.001
      ? `+ε − Ir − IR₁ − IR₂ − IR₃ = 0`
      : `+ε − IR₁ − IR₂ − IR₃ = 0`;

  const walk = buildLoopWalk(v0, q, params.probePosition, rawSegments, eqText);

  return {
    currentA,
    totalResistanceOhm,
    terminalVoltageV,
    vDropR1,
    vDropR2,
    vDropR3,
    vDropInt,
    walk,
  };
}

/**
 * Mode 2: Two-battery opposing / aiding EMFs with selectable CW vs. CCW traversal direction
 */
export function computeOpposingEmfs(params: KirchhoffLoop116Params): OpposingEmfResult {
  const e1 = clamp(params.emf1V, 1, 24);
  const e2 = clamp(params.emf2V, 1, 24);
  const rInt1 = clamp(params.internalR1Ohm, 0, 5);
  const rInt2 = clamp(params.internalR2Ohm, 0, 5);
  const r1 = clamp(params.r1Ohm, 0.5, 20);
  const r2 = clamp(params.r2Ohm, 0.5, 20);
  const totalResistanceOhm = rInt1 + rInt2 + r1 + r2;

  const netEmfCw = params.emfArrangement === 'opposing' ? e1 - e2 : e1 + e2;
  const currentCwA = netEmfCw / totalResistanceOhm;
  const currentMagnitudeA = Math.abs(currentCwA);

  const currentFlowLabel =
    currentMagnitudeA < 1e-4
      ? 'Zero Current (Balanced)'
      : currentCwA > 0
        ? 'Clockwise (I > 0)'
        : 'Counter-Clockwise (I < 0)';

  // Terminal voltages: V_term = ε - I_out * r
  // Battery 1 pushes CW -> I_out1 = currentCwA
  // Battery 2 pushes CCW if opposing (I_out2 = -currentCwA), or CW if aiding (I_out2 = +currentCwA)
  const iOut1 = currentCwA;
  const iOut2 = params.emfArrangement === 'opposing' ? -currentCwA : currentCwA;
  const vTerm1V = e1 - iOut1 * rInt1;
  const vTerm2V = e2 - iOut2 * rInt2;

  const classify = (iOut: number): 'Discharging' | 'Charging' | 'Idle' => {
    if (Math.abs(iOut) < 1e-4) return 'Idle';
    return iOut > 0 ? 'Discharging' : 'Charging';
  };

  const battery1State = classify(iOut1);
  const battery2State = classify(iOut2);

  const q = clamp(params.testChargeC, 0.5, 10);
  const isCw = params.traversalDir === 'cw';

  // Physical CW steps starting at bottom-left wire (0 V)
  const cwSegments = [
    { id: 'w0', label: 'Bottom-Left Wire', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.7 },
    { id: 'e1', label: 'Battery ε₁', kind: 'battery' as const, deltaV: +e1, symbolicTerm: '+ε₁', accentHex: '#fbbf24', weight: 1.0 },
    { id: 'ri1', label: 'Internal r₁', kind: 'internal_r' as const, deltaV: -currentCwA * rInt1, symbolicTerm: '−Ir₁', accentHex: '#f97316', weight: 0.7 },
    { id: 'w1', label: 'Top-Left Wire', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
    { id: 'r1', label: 'Top Resistor R₁', kind: 'resistor' as const, deltaV: -currentCwA * r1, symbolicTerm: '−IR₁', accentHex: '#fb7185', weight: 1.1 },
    { id: 'w2', label: 'Top-Right Wire', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
    {
      id: 'e2',
      label: params.emfArrangement === 'opposing' ? 'Opposing ε₂' : 'Aiding ε₂',
      kind: 'battery' as const,
      deltaV: params.emfArrangement === 'opposing' ? -e2 : +e2,
      symbolicTerm: params.emfArrangement === 'opposing' ? '−ε₂' : '+ε₂',
      accentHex: '#38bdf8',
      weight: 1.0,
    },
    { id: 'ri2', label: 'Internal r₂', kind: 'internal_r' as const, deltaV: -currentCwA * rInt2, symbolicTerm: '−Ir₂', accentHex: '#f97316', weight: 0.7 },
    { id: 'w3', label: 'Bottom-Right Wire', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
    { id: 'r2', label: 'Bottom Resistor R₂', kind: 'resistor' as const, deltaV: -currentCwA * r2, symbolicTerm: '−IR₂', accentHex: '#a78bfa', weight: 1.1 },
    { id: 'w4', label: 'Return Wire', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.7 },
  ];

  // If traversing CCW, reverse segment order and negate every ΔV and sign!
  const activeSegments = isCw
    ? cwSegments
    : [...cwSegments].reverse().map((seg) => ({
        ...seg,
        deltaV: -seg.deltaV,
        symbolicTerm:
          seg.symbolicTerm === '0'
            ? '0'
            : seg.symbolicTerm.startsWith('+')
              ? `−${seg.symbolicTerm.slice(1)}`
              : `+${seg.symbolicTerm.slice(1)}`,
      }));

  const eqText = isCw
    ? params.emfArrangement === 'opposing'
      ? `CW Walk: +ε₁ − Ir₁ − IR₁ − ε₂ − Ir₂ − IR₂ = 0`
      : `CW Walk: +ε₁ − Ir₁ − IR₁ + ε₂ − Ir₂ − IR₂ = 0`
    : params.emfArrangement === 'opposing'
      ? `CCW Walk: +IR₂ + Ir₂ + ε₂ + IR₁ + Ir₁ − ε₁ = 0`
      : `CCW Walk: +IR₂ + Ir₂ − ε₂ + IR₁ + Ir₁ − ε₁ = 0`;

  const walk = buildLoopWalk(0, q, params.probePosition, activeSegments, eqText);

  return {
    currentCwA,
    currentMagnitudeA,
    currentFlowLabel,
    totalResistanceOhm,
    vTerm1V,
    vTerm2V,
    battery1State,
    battery2State,
    walk,
  };
}

/**
 * Mode 3: Coupled two-loop network (Left Loop 1, Right Loop 2, Outer Loop 3)
 * Left branch: ε1 (up) + R1 | Center shared branch: R2 | Right branch: ε2 (up) + R3
 */
export function computeMultiLoop(params: KirchhoffLoop116Params): MultiLoopResult {
  const e1 = clamp(params.emf1V, 1, 24);
  const e2 = clamp(params.emf2V, 1, 24);
  const r1 = clamp(params.r1Ohm, 0.5, 20);
  const r2 = clamp(params.r2Ohm, 0.5, 20);
  const r3 = clamp(params.r3Ohm, 0.5, 20);

  // Nodal analysis at top center node (bottom wire = 0 V):
  const gTotal = 1 / r1 + 1 / r2 + 1 / r3;
  const vTopJunctionV = (e1 / r1 + e2 / r3) / gTotal;

  // Branch currents:
  const i1LeftUpA = (e1 - vTopJunctionV) / r1; // Up through ε1 & R1 into top junction
  const i2CenterDownA = vTopJunctionV / r2; // Down through center R2
  const i3RightUpA = (e2 - vTopJunctionV) / r3; // Up through ε2 & R3 into top junction
  const kclResidualA = i1LeftUpA + i3RightUpA - i2CenterDownA;

  // Verify all three closed loops:
  const leftLoopSumV = +e1 - i1LeftUpA * r1 - i2CenterDownA * r2;
  const rightLoopSumV = +i2CenterDownA * r2 + i3RightUpA * r3 - e2;
  const outerLoopSumV = +e1 - i1LeftUpA * r1 + i3RightUpA * r3 - e2;

  const q = clamp(params.testChargeC, 0.5, 10);

  let rawSegments: Array<{
    id: string;
    label: string;
    kind: LoopElementStep['kind'];
    deltaV: number;
    symbolicTerm: string;
    accentHex: string;
    weight: number;
  }>;
  let activeLoopLabel = 'Left Loop (1)';
  let eqText = 'Loop 1 (CW): +ε₁ − I₁R₁ − I₂R₂ = 0';

  if (params.activeLoop === 'left') {
    activeLoopLabel = 'Left Loop (1)';
    eqText = 'Loop 1 (CW): +ε₁ − I₁R₁ − I₂R₂ = 0';
    rawSegments = [
      { id: 'w0', label: 'Bottom-Left Ground', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
      { id: 'e1', label: 'Left Battery ε₁', kind: 'battery', deltaV: +e1, symbolicTerm: '+ε₁', accentHex: '#fbbf24', weight: 1.1 },
      { id: 'w1', label: 'Left Top Corner', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
      { id: 'r1', label: 'Left Resistor R₁', kind: 'resistor', deltaV: -i1LeftUpA * r1, symbolicTerm: '−I₁R₁', accentHex: '#fb7185', weight: 1.2 },
      { id: 'w2', label: 'Top Junction A', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
      { id: 'r2', label: 'Shared Center R₂', kind: 'resistor', deltaV: -i2CenterDownA * r2, symbolicTerm: '−I₂R₂', accentHex: '#a78bfa', weight: 1.2 },
      { id: 'w3', label: 'Bottom Junction B', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
    ];
  } else if (params.activeLoop === 'right') {
    activeLoopLabel = 'Right Loop (2)';
    eqText = 'Loop 2 (CW): +I₂R₂ + I₃R₃ − ε₂ = 0';
    rawSegments = [
      { id: 'w0', label: 'Bottom Junction B', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
      { id: 'r2', label: 'Shared Center R₂ (Up)', kind: 'resistor', deltaV: +i2CenterDownA * r2, symbolicTerm: '+I₂R₂', accentHex: '#a78bfa', weight: 1.2 },
      { id: 'w1', label: 'Top Junction A', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
      { id: 'r3', label: 'Right Resistor R₃', kind: 'resistor', deltaV: +i3RightUpA * r3, symbolicTerm: '+I₃R₃', accentHex: '#34d399', weight: 1.2 },
      { id: 'w2', label: 'Right Top Corner', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
      { id: 'e2', label: 'Right Battery ε₂ (Down)', kind: 'battery', deltaV: -e2, symbolicTerm: '−ε₂', accentHex: '#38bdf8', weight: 1.1 },
      { id: 'w3', label: 'Bottom-Right Ground', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
    ];
  } else {
    activeLoopLabel = 'Outer Loop (1+2)';
    eqText = 'Outer Loop (CW): +ε₁ − I₁R₁ + I₃R₃ − ε₂ = 0';
    rawSegments = [
      { id: 'w0', label: 'Bottom-Left Ground', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.8 },
      { id: 'e1', label: 'Left Battery ε₁', kind: 'battery', deltaV: +e1, symbolicTerm: '+ε₁', accentHex: '#fbbf24', weight: 1.0 },
      { id: 'w1', label: 'Left Top Wire', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.7 },
      { id: 'r1', label: 'Left Resistor R₁', kind: 'resistor', deltaV: -i1LeftUpA * r1, symbolicTerm: '−I₁R₁', accentHex: '#fb7185', weight: 1.0 },
      { id: 'w2', label: 'Top Junction A', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.7 },
      { id: 'r3', label: 'Right Resistor R₃', kind: 'resistor', deltaV: +i3RightUpA * r3, symbolicTerm: '+I₃R₃', accentHex: '#34d399', weight: 1.0 },
      { id: 'w3', label: 'Right Top Wire', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.7 },
      { id: 'e2', label: 'Right Battery ε₂ (Down)', kind: 'battery', deltaV: -e2, symbolicTerm: '−ε₂', accentHex: '#38bdf8', weight: 1.0 },
      { id: 'w4', label: 'Bottom Ground Return', kind: 'wire', deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
    ];
  }

  const walk = buildLoopWalk(0, q, params.probePosition, rawSegments, eqText);

  return {
    vTopJunctionV,
    i1LeftUpA,
    i2CenterDownA,
    i3RightUpA,
    kclResidualA: Math.abs(kclResidualA) < 1e-12 ? 0 : kclResidualA,
    leftLoopSumV: Math.abs(leftLoopSumV) < 1e-12 ? 0 : leftLoopSumV,
    rightLoopSumV: Math.abs(rightLoopSumV) < 1e-12 ? 0 : rightLoopSumV,
    outerLoopSumV: Math.abs(outerLoopSumV) < 1e-12 ? 0 : outerLoopSumV,
    activeLoopLabel,
    walk,
  };
}

/**
 * Mode 4: Energy Conservation ΔU_E = qΔV & Ground Reference Invariance
 */
export function computeEnergyConservation(params: KirchhoffLoop116Params): EnergyConservationResult {
  const emf = clamp(params.emf1V, 1, 24);
  const r1 = clamp(params.r1Ohm, 0.5, 20);
  const r2 = clamp(params.r2Ohm, 0.5, 20);
  const qC = clamp(params.testChargeC, 0.5, 10);
  const vRefV = clamp(params.groundRefV, -10, 10);

  const currentA = emf / (r1 + r2);
  const dvR1 = -currentA * r1;
  const dvR2 = -currentA * r2;

  const uGainBatteryJ = qC * emf;
  const uLossR1J = qC * dvR1;
  const uLossR2J = qC * dvR2;
  const netRoundTripUJ = uGainBatteryJ + uLossR1J + uLossR2J;

  const rawSegments = [
    { id: 'w0', label: `Ref Node (${vRefV.toFixed(1)} V)`, kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 0.9 },
    { id: 'emf', label: 'Battery ε (Chem → Elec)', kind: 'battery' as const, deltaV: +emf, symbolicTerm: '+qε', accentHex: '#fbbf24', weight: 1.2 },
    { id: 'w1', label: 'High-U Rail', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 1.0 },
    { id: 'r1', label: 'Resistor R₁ (Elec → Heat)', kind: 'resistor' as const, deltaV: dvR1, symbolicTerm: '−qIR₁', accentHex: '#fb7185', weight: 1.2 },
    { id: 'w2', label: 'Mid-U Rail', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 1.0 },
    { id: 'r2', label: 'Resistor R₂ (Elec → Heat)', kind: 'resistor' as const, deltaV: dvR2, symbolicTerm: '−qIR₂', accentHex: '#a78bfa', weight: 1.2 },
    { id: 'w3', label: 'Return to Ref Node', kind: 'wire' as const, deltaV: 0, symbolicTerm: '0', accentHex: '#38bdf8', weight: 1.0 },
  ];

  const walk = buildLoopWalk(
    vRefV,
    qC,
    params.probePosition,
    rawSegments,
    'ΣΔU_E = qΣΔV = q(+ε − IR₁ − IR₂) = 0',
  );

  return {
    currentA,
    vRefV,
    qC,
    uGainBatteryJ,
    uLossR1J,
    uLossR2J,
    netRoundTripUJ: Math.abs(netRoundTripUJ) < 1e-10 ? 0 : netRoundTripUJ,
    uStartJ: qC * vRefV,
    uAtProbeJ: qC * walk.probeV,
    walk,
  };
}

/**
 * Master aggregator computing all 4 apparatuses + exact 4 AP Topic 11.6 Suggested Skills
 * (1.C, 2.A, 2.C, 3.B)
 */
export function computeKirchhoffLoop116State(params: KirchhoffLoop116Params): KirchhoffLoop116Result {
  const singleLoop = computeSingleLoop(params);
  const opposing = computeOpposingEmfs(params);
  const multiLoop = computeMultiLoop(params);
  const energy = computeEnergyConservation(params);

  let activeWalk: LoopWalkResult;
  let activePrimaryLabel = 'Loop Sum ΣΔV';
  let activePrimaryValue = '0.00 V';
  let activeSecondaryLabel = 'Loop Current I';
  let activeSecondaryValue = '0.00 A';
  let activeThirdLabel = 'Probe V(s)';
  let activeThirdValue = '0.00 V';
  let activeStatusLabel = 'Energy Conserved';
  let insightText = '';

  let skill2ATitle = '';
  let skill2ASteps: Skill2AStep[] = [];
  let skill2AFinalResult = '';

  let skill2CTitle = '';
  let skill2CColA = '';
  let skill2CColB = '';
  let skill2CRows: Skill2CRow[] = [];

  if (params.mode === 'single_loop_elevation') {
    activeWalk = singleLoop.walk;
    activePrimaryLabel = 'Loop Sum ΣΔV';
    activePrimaryValue = `${singleLoop.walk.sumDeltaV.toFixed(2)} V`;
    activeSecondaryLabel = 'Loop Current I';
    activeSecondaryValue = `${singleLoop.currentA.toFixed(2)} A`;
    activeThirdLabel = 'V_term = ε − Ir';
    activeThirdValue = `${singleLoop.terminalVoltageV.toFixed(2)} V`;
    activeStatusLabel = `Probe @ ${singleLoop.walk.probeV.toFixed(2)} V`;
    insightText = `EK 11.6.A.2: Rising +${params.emf1V.toFixed(1)} V across the ideal EMF and dropping ${formatSignedV(-singleLoop.vDropInt - singleLoop.vDropR1 - singleLoop.vDropR2 - singleLoop.vDropR3)} across internal & external resistors returns the test charge to its starting potential (ΣΔV = 0).`;

    skill2ATitle = 'Derive Current I & Terminal Potential V_term via ΣΔV = 0';
    skill2ASteps = [
      {
        stepNumber: 1,
        title: 'Apply Kirchhoff Loop Rule (CW)',
        expression: 'ΣΔV = +ε − Ir − IR₁ − IR₂ − IR₃ = 0',
        detail: `Start at the negative terminal and traverse clockwise in the direction of conventional current.`,
      },
      {
        stepNumber: 2,
        title: 'Factor Current I',
        expression: 'ε = I (r + R₁ + R₂ + R₃)',
        detail: `Total loop resistance R_eq = ${singleLoop.totalResistanceOhm.toFixed(1)} Ω.`,
      },
      {
        stepNumber: 3,
        title: 'Solve for I & V_term',
        expression: 'I = ε / (r + R₁ + R₂ + R₃),   V_term = ε − Ir',
        detail: `I = ${params.emf1V.toFixed(1)} / ${singleLoop.totalResistanceOhm.toFixed(1)} = ${singleLoop.currentA.toFixed(2)} A; V_term = ${singleLoop.terminalVoltageV.toFixed(2)} V.`,
      },
    ];
    skill2AFinalResult = `I = ${singleLoop.currentA.toFixed(2)} A · ΣΔV = 0.00 V`;

    skill2CTitle = 'Compare Potential & Drops Across Loop Locations';
    skill2CColA = 'Resistor R₁';
    skill2CColB = 'Resistor R₂';
    skill2CRows = [
      {
        label: 'Resistance',
        valueA: `${params.r1Ohm.toFixed(1)} Ω`,
        valueB: `${params.r2Ohm.toFixed(1)} Ω`,
        comparison: params.r1Ohm > params.r2Ohm ? 'R₁ > R₂' : params.r1Ohm < params.r2Ohm ? 'R₂ > R₁' : 'Equal',
      },
      {
        label: 'Current I',
        valueA: `${singleLoop.currentA.toFixed(2)} A`,
        valueB: `${singleLoop.currentA.toFixed(2)} A`,
        comparison: 'Identical (single series loop)',
      },
      {
        label: 'Potential Drop |ΔV|',
        valueA: `${singleLoop.vDropR1.toFixed(2)} V`,
        valueB: `${singleLoop.vDropR2.toFixed(2)} V`,
        comparison: 'Proportional to R (|ΔV| = IR)',
      },
      {
        label: 'Charge Energy |ΔU_E|',
        valueA: `${(params.testChargeC * singleLoop.vDropR1).toFixed(2)} J`,
        valueB: `${(params.testChargeC * singleLoop.vDropR2).toFixed(2)} J`,
        comparison: `For q = ${params.testChargeC.toFixed(1)} C (ΔU = qΔV)`,
      },
    ];
  } else if (params.mode === 'opposing_emfs') {
    activeWalk = opposing.walk;
    activePrimaryLabel = 'Loop Sum ΣΔV';
    activePrimaryValue = `${opposing.walk.sumDeltaV.toFixed(2)} V`;
    activeSecondaryLabel = 'Current |I|';
    activeSecondaryValue = `${opposing.currentMagnitudeA.toFixed(2)} A`;
    activeThirdLabel = 'Walk Dir';
    activeThirdValue = params.traversalDir === 'cw' ? 'Clockwise' : 'Counter-CW';
    activeStatusLabel = opposing.currentFlowLabel;
    insightText = `EK 11.6.A.2.i: Reversing your loop traversal (${params.traversalDir.toUpperCase()}) flips the sign of every ΔV term, yet ΣΔV = 0 holds identically. Here ε₁ is ${opposing.battery1State.toLowerCase()} (V_term = ${opposing.vTerm1V.toFixed(2)} V) and ε₂ is ${opposing.battery2State.toLowerCase()} (V_term = ${opposing.vTerm2V.toFixed(2)} V).`;

    skill2ATitle = `Derive Net Current with ${params.emfArrangement === 'opposing' ? 'Opposing' : 'Aiding'} EMFs (${params.traversalDir.toUpperCase()})`;
    skill2ASteps = [
      {
        stepNumber: 1,
        title: `Write ${params.traversalDir.toUpperCase()} Loop Equation`,
        expression: opposing.walk.loopEquationText.replace(/^(CW|CCW) Walk:\s*/, ''),
        detail: `Moving − → + through a battery gives +ε; + → − gives −ε; with I through R gives −IR; against I gives +IR.`,
      },
      {
        stepNumber: 2,
        title: 'Isolate Current I',
        expression:
          params.emfArrangement === 'opposing'
            ? 'I = (ε₁ − ε₂) / (r₁ + r₂ + R₁ + R₂)'
            : 'I = (ε₁ + ε₂) / (r₁ + r₂ + R₁ + R₂)',
        detail: `Net EMF = ${(params.emfArrangement === 'opposing' ? params.emf1V - params.emf2V : params.emf1V + params.emf2V).toFixed(1)} V over R_tot = ${opposing.totalResistanceOhm.toFixed(1)} Ω.`,
      },
      {
        stepNumber: 3,
        title: 'Compare Terminal Voltages',
        expression: 'V_term,discharging = ε − |I|r,   V_term,charging = ε + |I|r',
        detail: `Battery 1: ${opposing.vTerm1V.toFixed(2)} V (${opposing.battery1State}); Battery 2: ${opposing.vTerm2V.toFixed(2)} V (${opposing.battery2State}).`,
      },
    ];
    skill2AFinalResult = `I_cw = ${opposing.currentCwA.toFixed(2)} A · ΣΔV = 0.00 V`;

    skill2CTitle = 'Compare Battery 1 vs. Battery 2 & Traversal Direction';
    skill2CColA = 'Battery ε₁';
    skill2CColB = 'Battery ε₂';
    skill2CRows = [
      {
        label: 'Ideal EMF ε',
        valueA: `${params.emf1V.toFixed(1)} V`,
        valueB: `${params.emf2V.toFixed(1)} V`,
        comparison: params.emf1V > params.emf2V ? 'ε₁ dominates' : params.emf1V < params.emf2V ? 'ε₂ dominates' : 'Equal EMFs',
      },
      {
        label: 'Operating Role',
        valueA: opposing.battery1State,
        valueB: opposing.battery2State,
        comparison: params.emfArrangement === 'opposing' ? 'Stronger charges weaker' : 'Both supply energy',
      },
      {
        label: 'Terminal Voltage',
        valueA: `${opposing.vTerm1V.toFixed(2)} V`,
        valueB: `${opposing.vTerm2V.toFixed(2)} V`,
        comparison: 'Charging cell has V_term > ε',
      },
      {
        label: 'CW vs. CCW Sum',
        valueA: '0.00 V (CW)',
        valueB: '0.00 V (CCW)',
        comparison: 'Independent of traversal direction',
      },
    ];
  } else if (params.mode === 'multi_loop_selector') {
    activeWalk = multiLoop.walk;
    activePrimaryLabel = 'Active Loop ΣΔV';
    activePrimaryValue = `${multiLoop.walk.sumDeltaV.toFixed(2)} V`;
    activeSecondaryLabel = 'Top Node V_A';
    activeSecondaryValue = `${multiLoop.vTopJunctionV.toFixed(2)} V`;
    activeThirdLabel = 'Center I₂';
    activeThirdValue = `${multiLoop.i2CenterDownA.toFixed(2)} A`;
    activeStatusLabel = multiLoop.activeLoopLabel;
    insightText = `EK 11.6.A.2.i: Every closed path in a multi-loop network obeys ΣΔV = 0 simultaneously — Left Loop (${multiLoop.leftLoopSumV.toFixed(2)} V), Right Loop (${multiLoop.rightLoopSumV.toFixed(2)} V), and Outer Loop (${multiLoop.outerLoopSumV.toFixed(2)} V).`;

    skill2ATitle = 'Derive Coupled Loop Equations & Outer Loop Redundancy';
    skill2ASteps = [
      {
        stepNumber: 1,
        title: 'Left Loop (Loop 1, CW)',
        expression: '+ε₁ − I₁R₁ − I₂R₂ = 0',
        detail: `+${params.emf1V.toFixed(1)} − (${multiLoop.i1LeftUpA.toFixed(2)})(${params.r1Ohm.toFixed(1)}) − (${multiLoop.i2CenterDownA.toFixed(2)})(${params.r2Ohm.toFixed(1)}) = 0.00 V`,
      },
      {
        stepNumber: 2,
        title: 'Right Loop (Loop 2, CW)',
        expression: '+I₂R₂ + I₃R₃ − ε₂ = 0',
        detail: `+(${multiLoop.i2CenterDownA.toFixed(2)})(${params.r2Ohm.toFixed(1)}) + (${multiLoop.i3RightUpA.toFixed(2)})(${params.r3Ohm.toFixed(1)}) − ${params.emf2V.toFixed(1)} = 0.00 V`,
      },
      {
        stepNumber: 3,
        title: 'Add Loop 1 + Loop 2 → Outer Loop',
        expression: '+ε₁ − I₁R₁ + I₃R₃ − ε₂ = 0',
        detail: `The shared center drop ±I₂R₂ cancels algebraically! Only 2 loops are independent (combined with I₁ + I₃ = I₂).`,
      },
    ];
    skill2AFinalResult = `I₁=${multiLoop.i1LeftUpA.toFixed(2)}A · I₂=${multiLoop.i2CenterDownA.toFixed(2)}A · I₃=${multiLoop.i3RightUpA.toFixed(2)}A`;

    skill2CTitle = 'Compare All Three Closed Loops & Branch Currents';
    skill2CColA = 'Left Branch (1)';
    skill2CColB = 'Right Branch (3)';
    skill2CRows = [
      {
        label: 'Branch Current',
        valueA: `${multiLoop.i1LeftUpA.toFixed(2)} A`,
        valueB: `${multiLoop.i3RightUpA.toFixed(2)} A`,
        comparison: `Sum I₁ + I₃ = I₂ = ${multiLoop.i2CenterDownA.toFixed(2)} A`,
      },
      {
        label: 'Resistor Drop I·R',
        valueA: `${(multiLoop.i1LeftUpA * params.r1Ohm).toFixed(2)} V`,
        valueB: `${(multiLoop.i3RightUpA * params.r3Ohm).toFixed(2)} V`,
        comparison: `Node V_A = ${multiLoop.vTopJunctionV.toFixed(2)} V`,
      },
      {
        label: 'Loop 1 vs Loop 2 ΣΔV',
        valueA: `${multiLoop.leftLoopSumV.toFixed(2)} V`,
        valueB: `${multiLoop.rightLoopSumV.toFixed(2)} V`,
        comparison: 'Both identically zero',
      },
      {
        label: 'Outer Perimeter ΣΔV',
        valueA: `${multiLoop.outerLoopSumV.toFixed(2)} V`,
        valueB: 'Loop 1 + Loop 2',
        comparison: 'Linear combination of inner loops',
      },
    ];
  } else {
    activeWalk = energy.walk;
    activePrimaryLabel = 'Round-Trip ΣΔU_E';
    activePrimaryValue = `${energy.netRoundTripUJ.toFixed(2)} J`;
    activeSecondaryLabel = 'Battery +qε';
    activeSecondaryValue = `+${energy.uGainBatteryJ.toFixed(2)} J`;
    activeThirdLabel = 'Ref Ground V₀';
    activeThirdValue = `${energy.vRefV.toFixed(1)} V`;
    activeStatusLabel = `U(s) = ${energy.uAtProbeJ.toFixed(1)} J`;
    insightText = `EK 11.6.A.1–2: Moving q = ${energy.qC.toFixed(1)} C around the loop gains +${energy.uGainBatteryJ.toFixed(1)} J in the battery and transfers ${formatSignedJ(energy.uLossR1J + energy.uLossR2J)} to thermal energy in R₁ & R₂ (ΣΔU_E = 0). Shifting V_ref changes node potentials but leaves every ΔV unchanged!`;

    skill2ATitle = 'Derive Kirchhoff Loop Rule from Conservation of Energy';
    skill2ASteps = [
      {
        stepNumber: 1,
        title: 'Electric Potential Energy Change (EK 11.6.A.1)',
        expression: 'ΔU_E,k = q · ΔV_k',
        detail: `Each circuit element changes a test charge q = ${energy.qC.toFixed(1)} C's electric potential energy by qΔV_k.`,
      },
      {
        stepNumber: 2,
        title: 'Conservative Field Around Closed Loop',
        expression: 'ΣΔU_E = ΔU_batt + ΔU_R1 + ΔU_R2 = 0',
        detail: `${formatSignedJ(energy.uGainBatteryJ)} ${formatSignedJ(energy.uLossR1J)} ${formatSignedJ(energy.uLossR2J)} = 0.00 J.`,
      },
      {
        stepNumber: 3,
        title: 'Divide Out Nonzero Test Charge q',
        expression: 'q · ΣΔV = 0   ⇒   ΣΔV = 0',
        detail: `Electric potential V is single-valued at every point; shifting V_ref to ${energy.vRefV.toFixed(1)} V leaves all ΔV invariant.`,
      },
    ];
    skill2AFinalResult = `ΣΔU_E = 0.00 J  ⇔  ΣΔV = 0.00 V`;

    skill2CTitle = 'Compare V_ref = 0 V vs. Shifted Ground Reference';
    skill2CColA = 'Standard (0 V Ref)';
    skill2CColB = `Shifted (${energy.vRefV.toFixed(1)} V Ref)`;
    skill2CRows = [
      {
        label: 'Start Node V₀',
        valueA: '0.00 V',
        valueB: `${energy.vRefV.toFixed(2)} V`,
        comparison: `Shifted by ${formatSignedV(energy.vRefV)}`,
      },
      {
        label: 'High Rail V_high',
        valueA: `${params.emf1V.toFixed(2)} V`,
        valueB: `${(energy.vRefV + params.emf1V).toFixed(2)} V`,
        comparison: `Shifted by ${formatSignedV(energy.vRefV)}`,
      },
      {
        label: 'ΔV across R₁',
        valueA: `${(-energy.currentA * params.r1Ohm).toFixed(2)} V`,
        valueB: `${(-energy.currentA * params.r1Ohm).toFixed(2)} V`,
        comparison: 'Invariant (Unchanged!)',
      },
      {
        label: 'Loop Sum ΣΔU_E',
        valueA: '0.00 J',
        valueB: '0.00 J',
        comparison: 'Energy conserved for any V_ref',
      },
    ];
  }

  const skill3BClaims: Skill3BClaim[] = [
    {
      id: 'claim-energy-basis',
      ekCode: 'EK 11.6.A.1 & 11.6.A.2',
      statement:
        'Kirchhoff’s loop rule (ΣΔV = 0) follows directly from conservation of energy: a charge q completing a closed loop returns to the same electric potential, so ΣΔU_E = qΣΔV = 0.',
      isTrue: true,
      explanation:
        'Correct! Because electrostatic potential energy per unit charge is single-valued at every point in a steady-state circuit, energy gained from batteries equals energy dissipated in resistors around any closed loop.',
      actionLabel: 'Load Energy Lab',
      presetPatch: { mode: 'energy_conservation', testChargeC: 2.0, emf1V: 12, r1Ohm: 4, r2Ohm: 2 },
    },
    {
      id: 'claim-reverse-walk',
      ekCode: 'EK 11.6.A.2.i',
      statement:
        'If you traverse a closed circuit loop counter-clockwise (opposite the conventional current), ΣΔV becomes negative instead of zero.',
      isTrue: false,
      explanation:
        'False! Reversing the traversal direction multiplies every individual ΔV term by −1 (+ε becomes −ε and −IR becomes +IR), so the algebraic sum is −(0) = 0.',
      actionLabel: 'Test CCW Walk',
      presetPatch: { mode: 'opposing_emfs', emfArrangement: 'opposing', traversalDir: 'ccw', emf1V: 12, emf2V: 6 },
    },
    {
      id: 'claim-charging-battery',
      ekCode: 'EK 11.6.A.2.i',
      statement:
        'In a loop with two opposing real batteries (ε₁ > ε₂), current is driven backward through ε₂, making its terminal voltage V_term,2 greater than ε₂.',
      isTrue: true,
      explanation:
        'Correct! When current enters the positive terminal of battery ε₂, traversing from − to + adds both the EMF (+ε₂) and the internal resistance rise (+Ir₂), giving V_term,2 = ε₂ + Ir₂ > ε₂.',
      actionLabel: 'Load Opposing EMFs',
      presetPatch: { mode: 'opposing_emfs', emfArrangement: 'opposing', traversalDir: 'cw', emf1V: 15, emf2V: 5, internalR2Ohm: 1.5 },
    },
    {
      id: 'claim-outer-loop',
      ekCode: 'EK 11.6.A.2.i–ii',
      statement:
        'In a two-loop circuit, Kirchhoff’s loop rule applies only to the two smallest inner loops and fails on the outer perimeter loop.',
      isTrue: false,
      explanation:
        'False! ΣΔV = 0 holds for EVERY closed path in a circuit, including the outer perimeter loop (whose equation is simply the sum of the two inner loop equations with the shared branch canceling out).',
      actionLabel: 'Trace Outer Loop',
      presetPatch: { mode: 'multi_loop_selector', activeLoop: 'outer', emf1V: 12, emf2V: 6 },
    },
  ];

  return {
    singleLoop,
    opposing,
    multiLoop,
    energy,
    activeWalk,
    activePrimaryLabel,
    activePrimaryValue,
    activeSecondaryLabel,
    activeSecondaryValue,
    activeThirdLabel,
    activeThirdValue,
    activeStatusLabel,
    insightText,
    skill2ATitle,
    skill2ASteps,
    skill2AFinalResult,
    skill2CTitle,
    skill2CColA,
    skill2CColB,
    skill2CRows,
    skill3BClaims,
  };
}
