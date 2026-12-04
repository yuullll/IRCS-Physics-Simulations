// Pure physics & AP Physics C: Electricity & Magnetism CED Topic 11.2 calculations
// Topic 11.2: Simple Circuits
// LO 11.2.A (Describe the behavior of a circuit)
// EK 11.2.A.1 (Electrical loops & circuit elements)
// EK 11.2.A.2 (Closed, open, and short circuits — ΔV = 0 across short)
// EK 11.2.A.3 (Single circuit element belonging to multiple loops)
// EK 11.2.A.4 (Circuit schematics, physical arrangement, 8 CED symbols & variable diagonal arrow)
// Boundary Statement: All schematics drawn using conventional current.

export type Circuits112Mode =
  | 'loop_states'
  | 'multi_loop_shared'
  | 'arrangement_compare'
  | 'schematic_symbols';

export type Circuits112SkillTab = '1A' | '2C' | '3B' | '3C';

export type LoopStateId = 'closed' | 'open_switch' | 'short_b2' | 'short_battery';

export type HighlightedLoopId = 'all' | 'loop1' | 'loop2' | 'outer';

export type ArrangementId = 'series' | 'parallel' | 'series_parallel' | 'meter_lab';

export type MeterWiringId = 'correct' | 'ammeter_parallel' | 'voltmeter_series';

export type CedSymbolId =
  | 'battery'
  | 'bulb'
  | 'switch'
  | 'capacitor'
  | 'resistor'
  | 'ammeter'
  | 'voltmeter'
  | 'inductor';

export interface CedSymbolMeta {
  id: CedSymbolId;
  name: string;
  role: string;
  physicalBehavior: string;
  supportsVariable: boolean;
  variableName: string;
  unit: string;
  minVal: number;
  maxVal: number;
  defaultVal: number;
}

export const CED_CIRCUIT_SYMBOLS: Record<CedSymbolId, CedSymbolMeta> = {
  battery: {
    id: 'battery',
    name: 'Battery',
    role: 'Potential Difference (emf ℰ)',
    physicalBehavior: 'Maintains electric potential difference between + (long bar) and − (short thick bar) terminals.',
    supportsVariable: true,
    variableName: 'Variable Power Supply (ℰ)',
    unit: 'V',
    minVal: 1.5,
    maxVal: 12.0,
    defaultVal: 9.0,
  },
  bulb: {
    id: 'bulb',
    name: 'Bulb',
    role: 'Resistive Filament Load',
    physicalBehavior: 'Converts electrical energy into light and thermal energy; glow brightness tracks power P = I²R.',
    supportsVariable: false,
    variableName: 'Bulb Filament',
    unit: 'Ω',
    minVal: 4.0,
    maxVal: 12.0,
    defaultVal: 6.0,
  },
  switch: {
    id: 'switch',
    name: 'Switch',
    role: 'Loop Continuity Control',
    physicalBehavior: 'Closes a conductive loop to allow charge flow, or opens it to break the path (I = 0).',
    supportsVariable: false,
    variableName: 'SPST Switch',
    unit: '',
    minVal: 0,
    maxVal: 1,
    defaultVal: 1,
  },
  capacitor: {
    id: 'capacitor',
    name: 'Capacitor',
    role: 'Electric Field Energy Storage',
    physicalBehavior: 'Stores separated charge ±Q on parallel plates; blocks steady DC once fully charged (I → 0).',
    supportsVariable: true,
    variableName: 'Variable Capacitor (C)',
    unit: 'μF',
    minVal: 10,
    maxVal: 100,
    defaultVal: 40,
  },
  resistor: {
    id: 'resistor',
    name: 'Resistor',
    role: 'Current-Limiting Element',
    physicalBehavior: 'Opposes charge flow proportionally to resistance R, producing potential drop ΔV = IR.',
    supportsVariable: true,
    variableName: 'Variable Resistor / Rheostat (R)',
    unit: 'Ω',
    minVal: 2,
    maxVal: 24,
    defaultVal: 6,
  },
  ammeter: {
    id: 'ammeter',
    name: 'Ammeter',
    role: 'Series Current Meter (A)',
    physicalBehavior: 'Wired IN SERIES with a branch; ideal ammeter has R_A ≈ 0 so it adds negligible resistance.',
    supportsVariable: false,
    variableName: 'Ideal Ammeter',
    unit: 'A',
    minVal: 0,
    maxVal: 10,
    defaultVal: 1,
  },
  voltmeter: {
    id: 'voltmeter',
    name: 'Voltmeter',
    role: 'Parallel Potential Meter (V)',
    physicalBehavior: 'Wired IN PARALLEL across an element; ideal voltmeter has R_V → ∞ so it draws negligible current.',
    supportsVariable: false,
    variableName: 'Ideal Voltmeter',
    unit: 'V',
    minVal: 0,
    maxVal: 12,
    defaultVal: 9,
  },
  inductor: {
    id: 'inductor',
    name: 'Inductor',
    role: 'Magnetic Field Energy Storage',
    physicalBehavior: 'Coiled conductor that opposes rapid changes in current; acts as a low-resistance wire in steady DC.',
    supportsVariable: true,
    variableName: 'Variable Inductor (L)',
    unit: 'mH',
    minVal: 10,
    maxVal: 120,
    defaultVal: 50,
  },
};

export interface Circuits112Params {
  mode: Circuits112Mode;
  isPlaying: boolean;

  // Mode 1: Closed, Open & Short Circuits (EK 11.2.A.2.i-iii)
  emfV: number; // 3 to 12 V
  bulb1Ohm: number; // 2 to 12 Ω
  bulb2Ohm: number; // 2 to 12 Ω
  loopState: LoopStateId;

  // Mode 2: Multi-Loop & Shared Elements (EK 11.2.A.3)
  multiEmfV: number; // 6 to 18 V
  sharedR1Ohm: number; // Top rail bulb R1 (2 to 12 Ω)
  sharedRcOhm: number; // Center shared bulb Rc (2 to 12 Ω)
  sharedR2Ohm: number; // Right branch bulb R2 (2 to 12 Ω)
  switchS2Closed: boolean;
  highlightedLoop: HighlightedLoopId;

  // Mode 3: Physical Arrangement & Meter Placement (EK 11.2.A.4.i)
  arrangement: ArrangementId;
  arrEmfV: number; // 6 to 12 V
  arrBulbOhm: number; // Identical bulb R (3 to 12 Ω)
  unscrewBulb2: boolean;
  meterWiring: MeterWiringId;

  // Mode 4: CED Schematic Symbols & Variable Elements (EK 11.2.A.4.ii)
  selectedSymbol: CedSymbolId;
  isVariableElement: boolean;
  variableDialNorm: number; // 0.0 to 1.0 (maps to minVal..maxVal)
  symbolSwitchClosed: boolean;

  // Visual overlays
  showConventionalFlow: boolean;
  showPotentialLabels: boolean;
}

export const DEFAULT_CIRCUITS112_PARAMS: Circuits112Params = {
  mode: 'loop_states',
  isPlaying: true,

  emfV: 9.0,
  bulb1Ohm: 6.0,
  bulb2Ohm: 6.0,
  loopState: 'closed',

  multiEmfV: 12.0,
  sharedR1Ohm: 4.0,
  sharedRcOhm: 6.0,
  sharedR2Ohm: 6.0,
  switchS2Closed: true,
  highlightedLoop: 'all',

  arrangement: 'series',
  arrEmfV: 12.0,
  arrBulbOhm: 6.0,
  unscrewBulb2: false,
  meterWiring: 'correct',

  selectedSymbol: 'resistor',
  isVariableElement: true,
  variableDialNorm: 0.45,
  symbolSwitchClosed: true,

  showConventionalFlow: true,
  showPotentialLabels: true,
};

export interface LoopStatesResult {
  rInternalOhm: number;
  rEqOhm: number;
  batteryCurrentA: number;
  iBulb1A: number;
  iBulb2A: number;
  iShortPathA: number;
  vBulb1V: number;
  vBulb2V: number;
  vSwitchGapV: number;
  vTerminalV: number;
  pBulb1W: number;
  pBulb2W: number;
  b1Glow: number; // 0..1 visual glow intensity
  b2Glow: number; // 0..1 visual glow intensity
  isShortAlert: boolean;
  stateHeadline: string;
  ekTag: string;
}

export interface MultiLoopResult {
  rEqOhm: number;
  iMainA: number; // Through Battery & R1
  iSharedCenterA: number; // Through Shared Rc
  iRightBranchA: number; // Through S2 & R2
  vNodeV: number; // Potential at top junction above Rc
  vR1V: number;
  vRcV: number;
  vR2V: number;
  pR1W: number;
  pRcW: number;
  pR2W: number;
  glowR1: number;
  glowRc: number;
  glowR2: number;
  activeLoopCount: number;
  elementLoopMembership: Array<{
    id: string;
    label: string;
    loops: string[];
    currentA: number;
    deltaVV: number;
  }>;
}

export interface ArrangementResult {
  arrangementLabel: string;
  rEqOhm: number;
  batteryCurrentA: number;
  iB1A: number;
  iB2A: number;
  iB3A: number;
  vB1V: number;
  vB2V: number;
  vB3V: number;
  pB1W: number;
  pB2W: number;
  pB3W: number;
  glowB1: number;
  glowB2: number;
  glowB3: number;
  ammeterReadingA: number;
  voltmeterReadingV: number;
  faultWarning: string | null;
  // Reference baseline for series vs parallel comparison
  seriesRefCurrentA: number;
  parallelRefCurrentA: number;
  seriesRefPowerEachW: number;
  parallelRefPowerEachW: number;
}

export interface SymbolLabResult {
  symbol: CedSymbolMeta;
  effectiveVariableActive: boolean;
  liveParameterValue: number;
  liveParameterDisplay: string;
  testLoopCurrentA: number;
  testBulbGlow: number;
  testElementDropV: number;
  testStateNote: string;
}

export interface Circuits112Result {
  loopStates: LoopStatesResult;
  multiLoop: MultiLoopResult;
  arrangement: ArrangementResult;
  symbolLab: SymbolLabResult;
  activeCurrentA: number;
  activeVoltageV: number;
  activeThirdLabel: string;
  activeThirdValue: string;
  activeStateLabel: string;
}

export function cleanZero(v: number, eps = 0.0005): number {
  return Math.abs(v) < eps ? 0 : v;
}

function powerToGlow(watts: number, refWatts = 12): number {
  if (watts <= 0.01) return 0;
  return Math.min(1, Math.pow(watts / refWatts, 0.55));
}

// ============================================================================
// MODE 1: CLOSED, OPEN & SHORT CIRCUITS (EK 11.2.A.1 & 11.2.A.2.i-iii)
// ============================================================================
export function evaluateLoopStates(p: Circuits112Params): LoopStatesResult {
  const emf = Math.max(1.5, p.emfV);
  const rInt = 0.5;
  const r1 = Math.max(1, p.bulb1Ohm);
  const r2 = Math.max(1, p.bulb2Ohm);

  if (p.loopState === 'open_switch') {
    return {
      rInternalOhm: rInt,
      rEqOhm: Infinity,
      batteryCurrentA: 0,
      iBulb1A: 0,
      iBulb2A: 0,
      iShortPathA: 0,
      vBulb1V: 0,
      vBulb2V: 0,
      vSwitchGapV: emf,
      vTerminalV: emf,
      pBulb1W: 0,
      pBulb2W: 0,
      b1Glow: 0,
      b2Glow: 0,
      isShortAlert: false,
      stateHeadline: 'Open Circuit (I = 0 A)',
      ekTag: 'EK 11.2.A.2.ii',
    };
  }

  if (p.loopState === 'short_b2') {
    // Ideal bypass wire across Bulb B2 => ΔV_B2 = 0.00 V (EK 11.2.A.2.iii)
    const rEq = rInt + r1;
    const iBat = emf / rEq;
    const vB1 = iBat * r1;
    const p1 = iBat * iBat * r1;
    return {
      rInternalOhm: rInt,
      rEqOhm: rEq,
      batteryCurrentA: cleanZero(iBat),
      iBulb1A: cleanZero(iBat),
      iBulb2A: 0,
      iShortPathA: cleanZero(iBat),
      vBulb1V: cleanZero(vB1),
      vBulb2V: 0,
      vSwitchGapV: 0,
      vTerminalV: cleanZero(vB1),
      pBulb1W: cleanZero(p1),
      pBulb2W: 0,
      b1Glow: powerToGlow(p1, 14),
      b2Glow: 0,
      isShortAlert: true,
      stateHeadline: 'Short Across B₂ (ΔV₂ = 0 V)',
      ekTag: 'EK 11.2.A.2.iii',
    };
  }

  if (p.loopState === 'short_battery') {
    // Direct short across battery terminals => ΔV_term = 0 across external short, huge surge!
    const iBat = emf / rInt;
    return {
      rInternalOhm: rInt,
      rEqOhm: rInt,
      batteryCurrentA: cleanZero(iBat),
      iBulb1A: 0,
      iBulb2A: 0,
      iShortPathA: cleanZero(iBat),
      vBulb1V: 0,
      vBulb2V: 0,
      vSwitchGapV: 0,
      vTerminalV: 0,
      pBulb1W: 0,
      pBulb2W: 0,
      b1Glow: 0,
      b2Glow: 0,
      isShortAlert: true,
      stateHeadline: 'Full Short Circuit (ΔV = 0 V)',
      ekTag: 'EK 11.2.A.2.iii',
    };
  }

  // Default: closed circuit
  const rEq = rInt + r1 + r2;
  const iBat = emf / rEq;
  const vB1 = iBat * r1;
  const vB2 = iBat * r2;
  const p1 = iBat * iBat * r1;
  const p2 = iBat * iBat * r2;
  return {
    rInternalOhm: rInt,
    rEqOhm: rEq,
    batteryCurrentA: cleanZero(iBat),
    iBulb1A: cleanZero(iBat),
    iBulb2A: cleanZero(iBat),
    iShortPathA: 0,
    vBulb1V: cleanZero(vB1),
    vBulb2V: cleanZero(vB2),
    vSwitchGapV: 0,
    vTerminalV: cleanZero(vB1 + vB2),
    pBulb1W: cleanZero(p1),
    pBulb2W: cleanZero(p2),
    b1Glow: powerToGlow(p1, 14),
    b2Glow: powerToGlow(p2, 14),
    isShortAlert: false,
    stateHeadline: 'Closed Loop (Charges Flow)',
    ekTag: 'EK 11.2.A.2.i',
  };
}

// ============================================================================
// MODE 2: MULTI-LOOP & SHARED ELEMENTS (EK 11.2.A.3)
// ============================================================================
export function evaluateMultiLoop(p: Circuits112Params): MultiLoopResult {
  const emf = Math.max(3, p.multiEmfV);
  const r1 = Math.max(1, p.sharedR1Ohm);
  const rc = Math.max(1, p.sharedRcOhm);
  const r2 = Math.max(1, p.sharedR2Ohm);

  let rEq: number;
  let iMain: number;
  let iCenter: number;
  let iRight: number;
  let vNode: number;

  if (p.switchS2Closed) {
    const rPar = (rc * r2) / (rc + r2);
    rEq = r1 + rPar;
    iMain = emf / rEq;
    vNode = emf - iMain * r1;
    iCenter = vNode / rc;
    iRight = vNode / r2;
  } else {
    rEq = r1 + rc;
    iMain = emf / rEq;
    iCenter = iMain;
    iRight = 0;
    vNode = iCenter * rc;
  }

  const vR1 = iMain * r1;
  const vRc = iCenter * rc;
  const vR2 = iRight * r2;
  const pR1 = iMain * iMain * r1;
  const pRc = iCenter * iCenter * rc;
  const pR2 = iRight * iRight * r2;

  return {
    rEqOhm: rEq,
    iMainA: cleanZero(iMain),
    iSharedCenterA: cleanZero(iCenter),
    iRightBranchA: cleanZero(iRight),
    vNodeV: cleanZero(vNode),
    vR1V: cleanZero(vR1),
    vRcV: cleanZero(vRc),
    vR2V: cleanZero(vR2),
    pR1W: cleanZero(pR1),
    pRcW: cleanZero(pRc),
    pR2W: cleanZero(pR2),
    glowR1: powerToGlow(pR1, 18),
    glowRc: powerToGlow(pRc, 14),
    glowR2: powerToGlow(pR2, 14),
    activeLoopCount: p.switchS2Closed ? 3 : 1,
    elementLoopMembership: [
      {
        id: 'battery',
        label: 'Battery (ℰ)',
        loops: p.switchS2Closed ? ['Loop 1', 'Outer'] : ['Loop 1'],
        currentA: cleanZero(iMain),
        deltaVV: emf,
      },
      {
        id: 'r1',
        label: 'Bulb R₁ (Top)',
        loops: p.switchS2Closed ? ['Loop 1', 'Outer'] : ['Loop 1'],
        currentA: cleanZero(iMain),
        deltaVV: cleanZero(vR1),
      },
      {
        id: 'rc',
        label: 'Shared Bulb R_c',
        loops: p.switchS2Closed ? ['Loop 1', 'Loop 2'] : ['Loop 1'],
        currentA: cleanZero(iCenter),
        deltaVV: cleanZero(vRc),
      },
      {
        id: 'r2',
        label: 'Bulb R₂ (Right)',
        loops: p.switchS2Closed ? ['Loop 2', 'Outer'] : ['Open (S₂)'],
        currentA: cleanZero(iRight),
        deltaVV: cleanZero(vR2),
      },
    ],
  };
}

// ============================================================================
// MODE 3: PHYSICAL ARRANGEMENT & METER PLACEMENT (EK 11.2.A.4.i & 11.2.A.1)
// ============================================================================
export function evaluateArrangement(p: Circuits112Params): ArrangementResult {
  const emf = Math.max(3, p.arrEmfV);
  const rb = Math.max(2, p.arrBulbOhm);

  const seriesRefCurrentA = emf / (2 * rb);
  const parallelRefCurrentA = (2 * emf) / rb;
  const seriesRefPowerEachW = seriesRefCurrentA * seriesRefCurrentA * rb;
  const parallelRefPowerEachW = (emf * emf) / rb;

  if (p.arrangement === 'series') {
    if (p.unscrewBulb2) {
      return {
        arrangementLabel: 'Series (B₂ Unscrewed → Open)',
        rEqOhm: Infinity,
        batteryCurrentA: 0,
        iB1A: 0,
        iB2A: 0,
        iB3A: 0,
        vB1V: 0,
        vB2V: emf,
        vB3V: 0,
        pB1W: 0,
        pB2W: 0,
        pB3W: 0,
        glowB1: 0,
        glowB2: 0,
        glowB3: 0,
        ammeterReadingA: 0,
        voltmeterReadingV: 0,
        faultWarning: 'Unscrewing B₂ opens the single series loop: B₁ also goes dark!',
        seriesRefCurrentA,
        parallelRefCurrentA,
        seriesRefPowerEachW,
        parallelRefPowerEachW,
      };
    }
    const i = emf / (2 * rb);
    const vEach = emf / 2;
    const pEach = i * i * rb;
    return {
      arrangementLabel: 'Series (Single Loop)',
      rEqOhm: 2 * rb,
      batteryCurrentA: cleanZero(i),
      iB1A: cleanZero(i),
      iB2A: cleanZero(i),
      iB3A: 0,
      vB1V: cleanZero(vEach),
      vB2V: cleanZero(vEach),
      vB3V: 0,
      pB1W: cleanZero(pEach),
      pB2W: cleanZero(pEach),
      pB3W: 0,
      glowB1: powerToGlow(pEach, 24),
      glowB2: powerToGlow(pEach, 24),
      glowB3: 0,
      ammeterReadingA: cleanZero(i),
      voltmeterReadingV: cleanZero(vEach),
      faultWarning: null,
      seriesRefCurrentA,
      parallelRefCurrentA,
      seriesRefPowerEachW,
      parallelRefPowerEachW,
    };
  }

  if (p.arrangement === 'parallel') {
    const iB1 = emf / rb;
    const iB2 = p.unscrewBulb2 ? 0 : emf / rb;
    const iBat = iB1 + iB2;
    const pB1 = iB1 * iB1 * rb;
    const pB2 = iB2 * iB2 * rb;
    return {
      arrangementLabel: p.unscrewBulb2 ? 'Parallel (B₂ Open, B₁ Unchanged!)' : 'Parallel (Two Independent Loops)',
      rEqOhm: p.unscrewBulb2 ? rb : rb / 2,
      batteryCurrentA: cleanZero(iBat),
      iB1A: cleanZero(iB1),
      iB2A: cleanZero(iB2),
      iB3A: 0,
      vB1V: cleanZero(emf),
      vB2V: cleanZero(emf),
      vB3V: 0,
      pB1W: cleanZero(pB1),
      pB2W: cleanZero(pB2),
      pB3W: 0,
      glowB1: powerToGlow(pB1, 24),
      glowB2: powerToGlow(pB2, 24),
      glowB3: 0,
      ammeterReadingA: cleanZero(iBat),
      voltmeterReadingV: cleanZero(emf),
      faultWarning: p.unscrewBulb2
        ? 'B₁ remains at full brightness because its closed loop is independent of B₂!'
        : null,
      seriesRefCurrentA,
      parallelRefCurrentA,
      seriesRefPowerEachW,
      parallelRefPowerEachW,
    };
  }

  if (p.arrangement === 'series_parallel') {
    // B1 in series with (B2 || B3)
    if (p.unscrewBulb2) {
      // Removing B2 leaves B1 in series with B3
      const i = emf / (2 * rb);
      const v = emf / 2;
      const pEach = i * i * rb;
      return {
        arrangementLabel: 'Combo (B₂ Open → B₁ & B₃ Series)',
        rEqOhm: 2 * rb,
        batteryCurrentA: cleanZero(i),
        iB1A: cleanZero(i),
        iB2A: 0,
        iB3A: cleanZero(i),
        vB1V: cleanZero(v),
        vB2V: cleanZero(v),
        vB3V: cleanZero(v),
        pB1W: cleanZero(pEach),
        pB2W: 0,
        pB3W: cleanZero(pEach),
        glowB1: powerToGlow(pEach, 24),
        glowB2: 0,
        glowB3: powerToGlow(pEach, 24),
        ammeterReadingA: cleanZero(i),
        voltmeterReadingV: cleanZero(v),
        faultWarning: 'Opening B₂ raises total R: B₁ dims while B₃ brightens!',
        seriesRefCurrentA,
        parallelRefCurrentA,
        seriesRefPowerEachW,
        parallelRefPowerEachW,
      };
    }
    const rEq = rb + rb / 2; // 1.5 R
    const iBat = emf / rEq;
    const iB1 = iBat;
    const iB2 = iBat / 2;
    const iB3 = iBat / 2;
    const vB1 = iB1 * rb;
    const vPar = emf - vB1;
    const pB1 = iB1 * iB1 * rb;
    const pB2 = iB2 * iB2 * rb;
    return {
      arrangementLabel: 'Series–Parallel (B₁ + B₂∥B₃)',
      rEqOhm: rEq,
      batteryCurrentA: cleanZero(iBat),
      iB1A: cleanZero(iB1),
      iB2A: cleanZero(iB2),
      iB3A: cleanZero(iB3),
      vB1V: cleanZero(vB1),
      vB2V: cleanZero(vPar),
      vB3V: cleanZero(vPar),
      pB1W: cleanZero(pB1),
      pB2W: cleanZero(pB2),
      pB3W: cleanZero(pB2),
      glowB1: powerToGlow(pB1, 24),
      glowB2: powerToGlow(pB2, 24),
      glowB3: powerToGlow(pB2, 24),
      ammeterReadingA: cleanZero(iBat),
      voltmeterReadingV: cleanZero(vPar),
      faultWarning: null,
      seriesRefCurrentA,
      parallelRefCurrentA,
      seriesRefPowerEachW,
      parallelRefPowerEachW,
    };
  }

  // meter_lab: Single bulb B1 + Ammeter (R_A = 0.05 Ω) + Voltmeter (R_V = 1e6 Ω)
  const rInt = 0.5;
  if (p.meterWiring === 'ammeter_parallel') {
    // Ammeter miswired in parallel across B1 shorts out B1!
    const rA = 0.05;
    const rPar = (rb * rA) / (rb + rA);
    const iBat = emf / (rInt + rPar);
    const vDrop = iBat * rPar;
    const iB1 = vDrop / rb;
    const iMeter = vDrop / rA;
    const pB1 = iB1 * iB1 * rb;
    return {
      arrangementLabel: 'FAULT: Ammeter in Parallel (Short!)',
      rEqOhm: rInt + rPar,
      batteryCurrentA: cleanZero(iBat),
      iB1A: cleanZero(iB1),
      iB2A: 0,
      iB3A: 0,
      vB1V: cleanZero(vDrop),
      vB2V: 0,
      vB3V: 0,
      pB1W: cleanZero(pB1),
      pB2W: 0,
      pB3W: 0,
      glowB1: powerToGlow(pB1, 24),
      glowB2: 0,
      glowB3: 0,
      ammeterReadingA: cleanZero(iMeter),
      voltmeterReadingV: cleanZero(vDrop),
      faultWarning: 'Low-R ammeter in parallel shorts Bulb B₁: huge surge current, ΔV ≈ 0 V, bulb dark!',
      seriesRefCurrentA,
      parallelRefCurrentA,
      seriesRefPowerEachW,
      parallelRefPowerEachW,
    };
  }

  if (p.meterWiring === 'voltmeter_series') {
    // Voltmeter miswired in series with B1 acts as an open circuit!
    const rV = 1e6;
    const iBat = emf / (rInt + rb + rV);
    const vB1 = iBat * rb;
    const vMeter = iBat * rV;
    return {
      arrangementLabel: 'FAULT: Voltmeter in Series (Open!)',
      rEqOhm: rInt + rb + rV,
      batteryCurrentA: 0,
      iB1A: 0,
      iB2A: 0,
      iB3A: 0,
      vB1V: cleanZero(vB1),
      vB2V: 0,
      vB3V: 0,
      pB1W: 0,
      pB2W: 0,
      pB3W: 0,
      glowB1: 0,
      glowB2: 0,
      glowB3: 0,
      ammeterReadingA: 0,
      voltmeterReadingV: cleanZero(vMeter),
      faultWarning: 'High-R voltmeter in series blocks current (I ≈ 0 A) and reads full ℰ!',
      seriesRefCurrentA,
      parallelRefCurrentA,
      seriesRefPowerEachW,
      parallelRefPowerEachW,
    };
  }

  // Correct meter wiring: Ammeter in series, Voltmeter in parallel across B1
  const iBat = emf / (rInt + rb);
  const vB1 = iBat * rb;
  const pB1 = iBat * iBat * rb;
  return {
    arrangementLabel: 'Correct Meters (A Series, V Parallel)',
    rEqOhm: rInt + rb,
    batteryCurrentA: cleanZero(iBat),
    iB1A: cleanZero(iBat),
    iB2A: 0,
    iB3A: 0,
    vB1V: cleanZero(vB1),
    vB2V: 0,
    vB3V: 0,
    pB1W: cleanZero(pB1),
    pB2W: 0,
    pB3W: 0,
    glowB1: powerToGlow(pB1, 24),
    glowB2: 0,
    glowB3: 0,
    ammeterReadingA: cleanZero(iBat),
    voltmeterReadingV: cleanZero(vB1),
    faultWarning: null,
    seriesRefCurrentA,
    parallelRefCurrentA,
    seriesRefPowerEachW,
    parallelRefPowerEachW,
  };
}

// ============================================================================
// MODE 4: CED SCHEMATIC SYMBOLS & VARIABLE ELEMENTS (EK 11.2.A.4.ii)
// ============================================================================
export function evaluateSymbolLab(p: Circuits112Params): SymbolLabResult {
  const sym = CED_CIRCUIT_SYMBOLS[p.selectedSymbol];
  const effectiveVariableActive = sym.supportsVariable && p.isVariableElement;
  const t = Math.max(0, Math.min(1, p.variableDialNorm));
  const liveVal = effectiveVariableActive
    ? sym.minVal + t * (sym.maxVal - sym.minVal)
    : sym.defaultVal;

  const baseEmf = 9.0;
  const baseBulbR = 6.0;

  if (p.selectedSymbol === 'switch') {
    const i = p.symbolSwitchClosed ? baseEmf / baseBulbR : 0;
    const pW = i * i * baseBulbR;
    return {
      symbol: sym,
      effectiveVariableActive: false,
      liveParameterValue: p.symbolSwitchClosed ? 1 : 0,
      liveParameterDisplay: p.symbolSwitchClosed ? 'CLOSED' : 'OPEN',
      testLoopCurrentA: cleanZero(i),
      testBulbGlow: powerToGlow(pW, 14),
      testElementDropV: p.symbolSwitchClosed ? 0 : baseEmf,
      testStateNote: p.symbolSwitchClosed
        ? 'Closed switch completes loop: conventional current flows + → −.'
        : 'Open switch breaks loop: I = 0 A and full ℰ appears across open gap.',
    };
  }

  if (p.selectedSymbol === 'resistor') {
    const rVar = liveVal;
    const i = baseEmf / (rVar + baseBulbR);
    const pBulb = i * i * baseBulbR;
    return {
      symbol: sym,
      effectiveVariableActive,
      liveParameterValue: rVar,
      liveParameterDisplay: `${rVar.toFixed(1)} Ω`,
      testLoopCurrentA: cleanZero(i),
      testBulbGlow: powerToGlow(pBulb, 12),
      testElementDropV: cleanZero(i * rVar),
      testStateNote: effectiveVariableActive
        ? 'Diagonal arrow marks a variable resistor (rheostat): sliding R tunes loop current I.'
        : 'Fixed resistor limits steady conventional current I = ℰ / (R + R_bulb).',
    };
  }

  if (p.selectedSymbol === 'battery') {
    const emfVar = liveVal;
    const i = emfVar / baseBulbR;
    const pBulb = i * i * baseBulbR;
    return {
      symbol: sym,
      effectiveVariableActive,
      liveParameterValue: emfVar,
      liveParameterDisplay: `${emfVar.toFixed(1)} V`,
      testLoopCurrentA: cleanZero(i),
      testBulbGlow: powerToGlow(pBulb, 18),
      testElementDropV: cleanZero(emfVar),
      testStateNote: effectiveVariableActive
        ? 'Diagonal arrow marks a variable emf source: adjusting ℰ scales I linearly.'
        : 'Long thin line is positive (+); conventional current exits the + terminal.',
    };
  }

  if (p.selectedSymbol === 'capacitor') {
    const cMicroF = liveVal;
    // Steady-state DC open once charged: Q = C * V
    const qMicroC = cMicroF * baseEmf;
    return {
      symbol: sym,
      effectiveVariableActive,
      liveParameterValue: cMicroF,
      liveParameterDisplay: `${cMicroF.toFixed(0)} μF`,
      testLoopCurrentA: 0,
      testBulbGlow: 0,
      testElementDropV: baseEmf,
      testStateNote: `Charged capacitor holds Q = ${qMicroC.toFixed(0)} μC at ΔV = ${baseEmf.toFixed(1)} V (steady DC I = 0 A).`,
    };
  }

  if (p.selectedSymbol === 'inductor') {
    const lMilliH = liveVal;
    const i = baseEmf / baseBulbR;
    const uMilliJ = 0.5 * lMilliH * i * i;
    return {
      symbol: sym,
      effectiveVariableActive,
      liveParameterValue: lMilliH,
      liveParameterDisplay: `${lMilliH.toFixed(0)} mH`,
      testLoopCurrentA: cleanZero(i),
      testBulbGlow: powerToGlow(i * i * baseBulbR, 14),
      testElementDropV: 0,
      testStateNote: `Steady DC inductor acts as a wire (ΔV_L = 0 V), storing U_L = ${uMilliJ.toFixed(1)} mJ magnetically.`,
    };
  }

  if (p.selectedSymbol === 'ammeter') {
    const i = baseEmf / baseBulbR;
    return {
      symbol: sym,
      effectiveVariableActive: false,
      liveParameterValue: i,
      liveParameterDisplay: `${i.toFixed(2)} A`,
      testLoopCurrentA: cleanZero(i),
      testBulbGlow: powerToGlow(i * i * baseBulbR, 14),
      testElementDropV: 0,
      testStateNote: 'Ideal ammeter (circle with A) sits in series with ΔV_A ≈ 0 V.',
    };
  }

  if (p.selectedSymbol === 'voltmeter') {
    const i = baseEmf / baseBulbR;
    return {
      symbol: sym,
      effectiveVariableActive: false,
      liveParameterValue: baseEmf,
      liveParameterDisplay: `${baseEmf.toFixed(1)} V`,
      testLoopCurrentA: cleanZero(i),
      testBulbGlow: powerToGlow(i * i * baseBulbR, 14),
      testElementDropV: baseEmf,
      testStateNote: 'Ideal voltmeter (circle with V) connects in parallel with I_V ≈ 0 A.',
    };
  }

  // bulb
  const i = baseEmf / baseBulbR;
  const pBulb = i * i * baseBulbR;
  return {
    symbol: sym,
    effectiveVariableActive: false,
    liveParameterValue: baseBulbR,
    liveParameterDisplay: `${baseBulbR.toFixed(1)} Ω`,
    testLoopCurrentA: cleanZero(i),
    testBulbGlow: powerToGlow(pBulb, 14),
    testElementDropV: baseEmf,
    testStateNote: `Incandescent bulb dissipates P = I²R = ${pBulb.toFixed(1)} W in closed loop.`,
  };
}

export function computeCircuits112State(p: Circuits112Params): Circuits112Result {
  const loopStates = evaluateLoopStates(p);
  const multiLoop = evaluateMultiLoop(p);
  const arrangement = evaluateArrangement(p);
  const symbolLab = evaluateSymbolLab(p);

  if (p.mode === 'loop_states') {
    return {
      loopStates,
      multiLoop,
      arrangement,
      symbolLab,
      activeCurrentA: loopStates.batteryCurrentA,
      activeVoltageV: loopStates.vBulb2V,
      activeThirdLabel: 'Bulb B₁ / B₂',
      activeThirdValue: `${loopStates.pBulb1W.toFixed(1)}W / ${loopStates.pBulb2W.toFixed(1)}W`,
      activeStateLabel: loopStates.stateHeadline,
    };
  }

  if (p.mode === 'multi_loop_shared') {
    return {
      loopStates,
      multiLoop,
      arrangement,
      symbolLab,
      activeCurrentA: multiLoop.iMainA,
      activeVoltageV: multiLoop.vNodeV,
      activeThirdLabel: 'Shared I_c / I₂',
      activeThirdValue: `${multiLoop.iSharedCenterA.toFixed(2)} / ${multiLoop.iRightBranchA.toFixed(2)} A`,
      activeStateLabel: `${multiLoop.activeLoopCount} Active Loop${multiLoop.activeLoopCount > 1 ? 's' : ''}`,
    };
  }

  if (p.mode === 'arrangement_compare') {
    return {
      loopStates,
      multiLoop,
      arrangement,
      symbolLab,
      activeCurrentA: arrangement.batteryCurrentA,
      activeVoltageV: arrangement.voltmeterReadingV,
      activeThirdLabel: 'Total R_eq',
      activeThirdValue: Number.isFinite(arrangement.rEqOhm)
        ? arrangement.rEqOhm > 1e4
          ? '∞ (Open)'
          : `${arrangement.rEqOhm.toFixed(2)} Ω`
        : '∞ (Open)',
      activeStateLabel: arrangement.arrangementLabel,
    };
  }

  return {
    loopStates,
    multiLoop,
    arrangement,
    symbolLab,
    activeCurrentA: symbolLab.testLoopCurrentA,
    activeVoltageV: symbolLab.testElementDropV,
    activeThirdLabel: 'Element Setting',
    activeThirdValue: symbolLab.liveParameterDisplay,
    activeStateLabel: symbolLab.effectiveVariableActive
      ? `${symbolLab.symbol.name} (Variable ↗)`
      : `${symbolLab.symbol.name} (Standard)`,
  };
}

// ============================================================================
// AP PHYSICS C: E&M — TOPIC 11.2 SUGGESTED SKILLS BUILDERS (1.A, 2.C, 3.B, 3.C)
// ============================================================================

export interface Skill2CScenarioRow {
  id: string;
  label: string;
  currentA: number;
  voltageV: number;
  powerOrMetric: string;
  highlightNote: string;
  preset: Partial<Circuits112Params>;
}

export interface Skill2CComparison {
  title: string;
  ekTag: string;
  summary: string;
  rows: Skill2CScenarioRow[];
}

export function buildSkill2CComparison(p: Circuits112Params): Skill2CComparison {
  if (p.mode === 'loop_states') {
    const closed = evaluateLoopStates({ ...p, loopState: 'closed' });
    const open = evaluateLoopStates({ ...p, loopState: 'open_switch' });
    const shortB2 = evaluateLoopStates({ ...p, loopState: 'short_b2' });
    return {
      title: 'Compare Closed, Open & Short-Bypass States',
      ekTag: 'EK 11.2.A.2.i–iii',
      summary: 'Notice how shorting B₂ drops ΔV₂ to 0 V while boosting main current and B₁ brightness.',
      rows: [
        {
          id: 'cmp-closed',
          label: 'Closed Loop',
          currentA: closed.batteryCurrentA,
          voltageV: closed.vBulb2V,
          powerOrMetric: `B₁ ${closed.pBulb1W.toFixed(1)}W · B₂ ${closed.pBulb2W.toFixed(1)}W`,
          highlightNote: 'Normal flow through both bulbs',
          preset: { mode: 'loop_states', loopState: 'closed' },
        },
        {
          id: 'cmp-open',
          label: 'Open Switch',
          currentA: open.batteryCurrentA,
          voltageV: open.vBulb2V,
          powerOrMetric: 'B₁ 0.0W · B₂ 0.0W',
          highlightNote: 'Broken path → I = 0 A everywhere',
          preset: { mode: 'loop_states', loopState: 'open_switch' },
        },
        {
          id: 'cmp-short-b2',
          label: 'Short Across B₂',
          currentA: shortB2.batteryCurrentA,
          voltageV: shortB2.vBulb2V,
          powerOrMetric: `B₁ ${shortB2.pBulb1W.toFixed(1)}W · B₂ 0.0W`,
          highlightNote: 'ΔV₂ = 0 V, B₁ flares brighter!',
          preset: { mode: 'loop_states', loopState: 'short_b2' },
        },
      ],
    };
  }

  if (p.mode === 'multi_loop_shared') {
    const bothClosed = evaluateMultiLoop({ ...p, switchS2Closed: true });
    const s2Open = evaluateMultiLoop({ ...p, switchS2Closed: false });
    return {
      title: 'Compare Shared-Element Currents: S₂ Closed vs. Open',
      ekTag: 'EK 11.2.A.3',
      summary: 'Opening S₂ removes Loop 2 & Outer Loop — reducing I_main through R₁ while increasing I_c through shared R_c!',
      rows: [
        {
          id: 'cmp-s2-closed',
          label: 'S₂ Closed (3 Loops)',
          currentA: bothClosed.iMainA,
          voltageV: bothClosed.vNodeV,
          powerOrMetric: `I_c=${bothClosed.iSharedCenterA.toFixed(2)}A · I₂=${bothClosed.iRightBranchA.toFixed(2)}A`,
          highlightNote: 'R_c shared by Loop 1 & Loop 2',
          preset: { mode: 'multi_loop_shared', switchS2Closed: true, highlightedLoop: 'all' },
        },
        {
          id: 'cmp-s2-open',
          label: 'S₂ Open (1 Loop)',
          currentA: s2Open.iMainA,
          voltageV: s2Open.vNodeV,
          powerOrMetric: `I_c=${s2Open.iSharedCenterA.toFixed(2)}A · I₂=0.00A`,
          highlightNote: 'R_c gets brighter; R₁ dims!',
          preset: { mode: 'multi_loop_shared', switchS2Closed: false, highlightedLoop: 'loop1' },
        },
      ],
    };
  }

  if (p.mode === 'arrangement_compare') {
    const ser = evaluateArrangement({ ...p, arrangement: 'series', unscrewBulb2: false });
    const par = evaluateArrangement({ ...p, arrangement: 'parallel', unscrewBulb2: false });
    const combo = evaluateArrangement({ ...p, arrangement: 'series_parallel', unscrewBulb2: false });
    return {
      title: 'Same Bulbs, Different Physical Arrangements',
      ekTag: 'EK 11.2.A.4.i',
      summary: 'Identical bulbs draw 4× more total current and glow 4× brighter each in parallel than in series!',
      rows: [
        {
          id: 'cmp-series',
          label: 'Series (B₁—B₂)',
          currentA: ser.batteryCurrentA,
          voltageV: ser.vB1V,
          powerOrMetric: `${ser.pB1W.toFixed(1)} W each`,
          highlightNote: 'Shared voltage ℰ/2; dependent path',
          preset: { mode: 'arrangement_compare', arrangement: 'series', unscrewBulb2: false },
        },
        {
          id: 'cmp-parallel',
          label: 'Parallel (B₁∥B₂)',
          currentA: par.batteryCurrentA,
          voltageV: par.vB1V,
          powerOrMetric: `${par.pB1W.toFixed(1)} W each`,
          highlightNote: 'Full ℰ each; 4× brighter!',
          preset: { mode: 'arrangement_compare', arrangement: 'parallel', unscrewBulb2: false },
        },
        {
          id: 'cmp-combo',
          label: 'Combo (B₁ + B₂∥B₃)',
          currentA: combo.batteryCurrentA,
          voltageV: combo.vB1V,
          powerOrMetric: `B₁ ${combo.pB1W.toFixed(1)}W · B₂ ${combo.pB2W.toFixed(1)}W`,
          highlightNote: 'B₁ carries full main current',
          preset: { mode: 'arrangement_compare', arrangement: 'series_parallel', unscrewBulb2: false },
        },
      ],
    };
  }

  // Mode 4: Compare Low vs High Variable Resistor setting
  const rLow = evaluateSymbolLab({
    ...p,
    selectedSymbol: 'resistor',
    isVariableElement: true,
    variableDialNorm: 0.0,
  });
  const rHigh = evaluateSymbolLab({
    ...p,
    selectedSymbol: 'resistor',
    isVariableElement: true,
    variableDialNorm: 1.0,
  });
  const swOpen = evaluateSymbolLab({
    ...p,
    selectedSymbol: 'switch',
    symbolSwitchClosed: false,
  });
  return {
    title: 'Compare Variable Element & Switch Schematic States',
    ekTag: 'EK 11.2.A.4.ii',
    summary: 'A diagonal arrow through a symbol denotes a tunable element that directly alters loop current.',
    rows: [
      {
        id: 'cmp-var-low',
        label: 'Variable R (Min)',
        currentA: rLow.testLoopCurrentA,
        voltageV: rLow.testElementDropV,
        powerOrMetric: rLow.liveParameterDisplay,
        highlightNote: 'Max conventional current & glow',
        preset: {
          mode: 'schematic_symbols',
          selectedSymbol: 'resistor',
          isVariableElement: true,
          variableDialNorm: 0.0,
        },
      },
      {
        id: 'cmp-var-high',
        label: 'Variable R (Max)',
        currentA: rHigh.testLoopCurrentA,
        voltageV: rHigh.testElementDropV,
        powerOrMetric: rHigh.liveParameterDisplay,
        highlightNote: 'Strong current limiting',
        preset: {
          mode: 'schematic_symbols',
          selectedSymbol: 'resistor',
          isVariableElement: true,
          variableDialNorm: 1.0,
        },
      },
      {
        id: 'cmp-sw-open',
        label: 'Switch Open',
        currentA: swOpen.testLoopCurrentA,
        voltageV: swOpen.testElementDropV,
        powerOrMetric: 'OPEN',
        highlightNote: 'No closed loop → I = 0 A',
        preset: {
          mode: 'schematic_symbols',
          selectedSymbol: 'switch',
          symbolSwitchClosed: false,
        },
      },
    ],
  };
}

export interface Skill3BClaim {
  id: string;
  ekTag: string;
  statement: string;
  isSupported: boolean;
  lawJustification: string;
  presetLabel: string;
  preset: Partial<Circuits112Params>;
}

export function buildSkill3BClaims(): Skill3BClaim[] {
  return [
    {
      id: 'claim-short-delta-v',
      ekTag: 'EK 11.2.A.2.iii',
      statement:
        '“Closing a low-resistance bypass wire directly across Bulb B₂ creates a short circuit in which charge flows around B₂ with zero potential difference across B₂, turning B₂ off while making B₁ brighter.”',
      isSupported: true,
      lawJustification:
        'Supported by EK 11.2.A.2.iii: A short circuit lets charge flow with ΔV = 0 across the shorted branch. Because B₂ has ΔV₂ = 0, no current passes through B₂, total loop resistance drops, and B₁ receives more current.',
      presetLabel: 'Test Short B₂',
      preset: { mode: 'loop_states', loopState: 'short_b2' },
    },
    {
      id: 'claim-single-loop-only',
      ekTag: 'EK 11.2.A.3',
      statement:
        '“In a multi-branch circuit, each resistor or battery can belong to at most one electrical loop at a time.”',
      isSupported: false,
      lawJustification:
        'Refuted by EK 11.2.A.3: A single circuit element may be part of multiple electrical loops simultaneously (for example, shared Bulb R_c belongs to both Loop 1 and Loop 2, and the battery belongs to Loop 1 and the Outer Loop).',
      presetLabel: 'Inspect Multi-Loop',
      preset: { mode: 'multi_loop_shared', switchS2Closed: true, highlightedLoop: 'all' },
    },
    {
      id: 'claim-arrangement-same-power',
      ekTag: 'EK 11.2.A.4.i',
      statement:
        '“Connecting two identical bulbs to the same battery in parallel produces the exact same brightness and battery current as connecting them in series because the same parts are used.”',
      isSupported: false,
      lawJustification:
        'Refuted by EK 11.2.A.4.i: Circuit properties depend strongly on the physical arrangement of elements. Parallel wiring gives each bulb full ℰ (4× the power per bulb and 4× the total battery current compared to series).',
      presetLabel: 'Load Parallel',
      preset: { mode: 'arrangement_compare', arrangement: 'parallel', unscrewBulb2: false },
    },
    {
      id: 'claim-variable-symbol-arrow',
      ekTag: 'EK 11.2.A.4.ii',
      statement:
        '“On an AP Physics C circuit schematic, a diagonal strikethrough arrow drawn across a standard resistor or capacitor symbol indicates a variable element, and current arrows represent conventional positive-charge flow.”',
      isSupported: true,
      lawJustification:
        'Supported by EK 11.2.A.4.ii & Topic 11.2 Boundary Statement: Variable elements are indicated by a diagonal strikethrough arrow across the standard symbol, and schematics use conventional current unless otherwise specified.',
      presetLabel: 'Inspect Symbol',
      preset: { mode: 'schematic_symbols', selectedSymbol: 'resistor', isVariableElement: true },
    },
  ];
}

export interface Skill3CJustification {
  id: string;
  ekTag: string;
  observation: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  evidenceExplanation: string;
  presetLabel: string;
  preset: Partial<Circuits112Params>;
}

export function buildSkill3CJustifications(): Skill3CJustification[] {
  return [
    {
      id: 'just-unscrew-parallel',
      ekTag: 'EK 11.2.A.2.i & 11.2.A.4.i',
      observation:
        'Two identical bulbs B₁ and B₂ are wired in parallel to a 12 V battery. When B₂ is unscrewed, B₁ stays at the exact same brightness. Which evidence best justifies this?',
      options: [
        {
          id: 'indep-loop',
          label: 'B₁ remains in its own closed loop across the full 12 V battery.',
        },
        {
          id: 'more-current',
          label: 'All of B₂’s current redirects into B₁, doubling its brightness.',
        },
        {
          id: 'open-all',
          label: 'Unscrewing any bulb always opens the entire circuit.',
        },
      ],
      correctOptionId: 'indep-loop',
      evidenceExplanation:
        'In a parallel arrangement, each bulb forms an independent closed loop across the battery terminals (ΔV₁ = 12 V unchanged), so I₁ = ℰ/R remains constant while total battery current drops by half.',
      presetLabel: 'Load Parallel Open',
      preset: { mode: 'arrangement_compare', arrangement: 'parallel', unscrewBulb2: true },
    },
    {
      id: 'just-voltmeter-series',
      ekTag: 'EK 11.2.A.1 & 11.2.A.2.ii',
      observation:
        'A student accidentally wires an ideal voltmeter in series with a lightbulb and a 12 V battery. The bulb stays dark while the voltmeter reads 12.0 V. Why?',
      options: [
        {
          id: 'short-path',
          label: 'The voltmeter has zero resistance and shorts out the bulb.',
        },
        {
          id: 'high-r-open',
          label: 'A voltmeter has extremely high resistance, effectively creating an open circuit (I ≈ 0) with full ℰ across its leads.',
        },
        {
          id: 'wrong-polarity',
          label: 'Conventional current cannot pass through a meter labeled V.',
        },
      ],
      correctOptionId: 'high-r-open',
      evidenceExplanation:
        'Voltmeters are built with huge internal resistance (R_V → ∞) for parallel measurement. Placing one in series acts like an open circuit: I ≈ 0 A so the bulb gets 0 W and the full 12 V drops across the voltmeter.',
      presetLabel: 'Test Voltmeter Fault',
      preset: { mode: 'arrangement_compare', arrangement: 'meter_lab', meterWiring: 'voltmeter_series' },
    },
    {
      id: 'just-open-s2-multiloop',
      ekTag: 'EK 11.2.A.3',
      observation:
        'In the 2-loop ladder circuit (R₁ on top rail, shared R_c in center, S₂ & R₂ on right), opening switch S₂ causes shared Bulb R_c to glow BRIGHTER while R₁ dims. What justifies this?',
      options: [
        {
          id: 'loop-r-increases',
          label: 'Opening S₂ increases total R_eq (lowering I through R₁ and its voltage drop), leaving a larger ΔV across shared R_c.',
        },
        {
          id: 'battery-emf-rises',
          label: 'Opening S₂ raises the battery emf ℰ above 12 V.',
        },
        {
          id: 'rc-isolated',
          label: 'Opening S₂ disconnects R_c from every closed electrical loop.',
        },
      ],
      correctOptionId: 'loop-r-increases',
      evidenceExplanation:
        'Shared bulb R_c stays in closed Loop 1! Removing the parallel R₂ branch raises R_eq, which reduces I_main and ΔV_R1, so the junction potential V_node = ℰ − I_main R₁ rises and drives more current through R_c.',
      presetLabel: 'Test S₂ Open',
      preset: { mode: 'multi_loop_shared', switchS2Closed: false, highlightedLoop: 'loop1' },
    },
    {
      id: 'just-ammeter-parallel',
      ekTag: 'EK 11.2.A.2.iii & 11.2.A.1',
      observation:
        'Wiring an ideal ammeter in parallel across Bulb B₁ causes the bulb to go dark and the ammeter reading to spike dangerously high. Which principle justifies this?',
      options: [
        {
          id: 'ammeter-short',
          label: 'An ammeter has near-zero resistance, creating a short-circuit bypass (ΔV ≈ 0) around B₁.',
        },
        {
          id: 'ammeter-open',
          label: 'An ammeter blocks charge flow in parallel branches.',
        },
        {
          id: 'capacitor-block',
          label: 'The ammeter stores static charge like a capacitor.',
        },
      ],
      correctOptionId: 'ammeter-short',
      evidenceExplanation:
        'Because an ideal ammeter has R_A ≈ 0 Ω for series placement, wiring it in parallel creates a short circuit across the bulb (EK 11.2.A.2.iii): ΔV_B1 ≈ 0 V and nearly all surge current diverts through the ammeter.',
      presetLabel: 'Test Ammeter Fault',
      preset: { mode: 'arrangement_compare', arrangement: 'meter_lab', meterWiring: 'ammeter_parallel' },
    },
  ];
}
