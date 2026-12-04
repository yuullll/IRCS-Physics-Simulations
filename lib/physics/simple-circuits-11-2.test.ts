import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CED_CIRCUIT_SYMBOLS,
  DEFAULT_CIRCUITS112_PARAMS,
  buildSkill2CComparison,
  buildSkill3BClaims,
  buildSkill3CJustifications,
  computeCircuits112State,
  evaluateArrangement,
  evaluateLoopStates,
  evaluateMultiLoop,
  evaluateSymbolLab,
  type CedSymbolId,
} from './simple-circuits-11-2';

test('Mode 1 (EK 11.2.A.2.i-iii): Closed, Open, and Short-Bypass circuit physics', () => {
  const closed = evaluateLoopStates({
    ...DEFAULT_CIRCUITS112_PARAMS,
    emfV: 9.0,
    bulb1Ohm: 6.0,
    bulb2Ohm: 6.0,
    loopState: 'closed',
  });
  // R_eq = 0.5 + 6 + 6 = 12.5 Ω => I = 9 / 12.5 = 0.72 A
  assert.ok(Math.abs(closed.batteryCurrentA - 0.72) < 1e-4);
  assert.ok(Math.abs(closed.vBulb1V - closed.vBulb2V) < 1e-4);
  assert.equal(closed.iShortPathA, 0);

  const open = evaluateLoopStates({
    ...DEFAULT_CIRCUITS112_PARAMS,
    emfV: 9.0,
    loopState: 'open_switch',
  });
  assert.equal(open.batteryCurrentA, 0);
  assert.equal(open.vBulb1V, 0);
  assert.equal(open.vBulb2V, 0);
  assert.equal(open.vSwitchGapV, 9.0);

  const shortB2 = evaluateLoopStates({
    ...DEFAULT_CIRCUITS112_PARAMS,
    emfV: 9.0,
    bulb1Ohm: 6.0,
    bulb2Ohm: 6.0,
    loopState: 'short_b2',
  });
  // EK 11.2.A.2.iii: zero potential difference across shorted B2; B1 gets higher current
  assert.equal(shortB2.vBulb2V, 0);
  assert.equal(shortB2.iBulb2A, 0);
  assert.ok(shortB2.batteryCurrentA > closed.batteryCurrentA);
  assert.ok(shortB2.pBulb1W > closed.pBulb1W);
  assert.equal(shortB2.iShortPathA, shortB2.batteryCurrentA);
});

test('Mode 2 (EK 11.2.A.3): Multi-loop current conservation & shared element response to S2', () => {
  const closed = evaluateMultiLoop({
    ...DEFAULT_CIRCUITS112_PARAMS,
    multiEmfV: 12.0,
    sharedR1Ohm: 4.0,
    sharedRcOhm: 6.0,
    sharedR2Ohm: 6.0,
    switchS2Closed: true,
  });
  // R_par = 3 Ω, R_eq = 7 Ω, I_main = 12/7 A, I_c = I_2 = 6/7 A
  assert.ok(Math.abs(closed.rEqOhm - 7.0) < 1e-6);
  assert.ok(Math.abs(closed.iMainA - (closed.iSharedCenterA + closed.iRightBranchA)) < 1e-4);
  assert.equal(closed.activeLoopCount, 3);
  const rcEntry = closed.elementLoopMembership.find((el) => el.id === 'rc');
  assert.ok(rcEntry && rcEntry.loops.length === 2, 'Shared element Rc must belong to 2 loops');

  const openS2 = evaluateMultiLoop({
    ...DEFAULT_CIRCUITS112_PARAMS,
    multiEmfV: 12.0,
    sharedR1Ohm: 4.0,
    sharedRcOhm: 6.0,
    sharedR2Ohm: 6.0,
    switchS2Closed: false,
  });
  assert.equal(openS2.iRightBranchA, 0);
  assert.equal(openS2.activeLoopCount, 1);
  // Opening S2 lowers I_main (R1 dims) and raises I_c (shared Rc brightens!)
  assert.ok(openS2.iMainA < closed.iMainA);
  assert.ok(openS2.iSharedCenterA > closed.iSharedCenterA);
});

test('Mode 3 (EK 11.2.A.4.i): Series vs Parallel 4x power ratio and meter wiring faults', () => {
  const ser = evaluateArrangement({
    ...DEFAULT_CIRCUITS112_PARAMS,
    arrangement: 'series',
    arrEmfV: 12.0,
    arrBulbOhm: 6.0,
    unscrewBulb2: false,
  });
  const par = evaluateArrangement({
    ...DEFAULT_CIRCUITS112_PARAMS,
    arrangement: 'parallel',
    arrEmfV: 12.0,
    arrBulbOhm: 6.0,
    unscrewBulb2: false,
  });
  assert.ok(Math.abs(par.batteryCurrentA / ser.batteryCurrentA - 4.0) < 1e-4);
  assert.ok(Math.abs(par.pB1W / ser.pB1W - 4.0) < 1e-4);

  // Unscrewing B2 in series turns B1 off, whereas in parallel B1 is unchanged
  const serOpen = evaluateArrangement({
    ...DEFAULT_CIRCUITS112_PARAMS,
    arrangement: 'series',
    arrEmfV: 12.0,
    arrBulbOhm: 6.0,
    unscrewBulb2: true,
  });
  const parOpen = evaluateArrangement({
    ...DEFAULT_CIRCUITS112_PARAMS,
    arrangement: 'parallel',
    arrEmfV: 12.0,
    arrBulbOhm: 6.0,
    unscrewBulb2: true,
  });
  assert.equal(serOpen.iB1A, 0);
  assert.ok(Math.abs(parOpen.iB1A - par.iB1A) < 1e-4);

  // Meter wiring faults
  const vSeries = evaluateArrangement({
    ...DEFAULT_CIRCUITS112_PARAMS,
    arrangement: 'meter_lab',
    meterWiring: 'voltmeter_series',
  });
  assert.equal(vSeries.batteryCurrentA, 0);
  assert.ok(vSeries.voltmeterReadingV > 11.9);

  const aParallel = evaluateArrangement({
    ...DEFAULT_CIRCUITS112_PARAMS,
    arrangement: 'meter_lab',
    meterWiring: 'ammeter_parallel',
  });
  assert.ok(aParallel.ammeterReadingA > 15);
  assert.ok(aParallel.vB1V < 1.5);
});

test('Mode 4 (EK 11.2.A.4.ii): All 8 official CED symbols & variable diagonal arrow behavior', () => {
  const expectedSymbols: CedSymbolId[] = [
    'battery',
    'bulb',
    'switch',
    'capacitor',
    'resistor',
    'ammeter',
    'voltmeter',
    'inductor',
  ];
  assert.equal(Object.keys(CED_CIRCUIT_SYMBOLS).length, 8);
  for (const sym of expectedSymbols) {
    const res = evaluateSymbolLab({
      ...DEFAULT_CIRCUITS112_PARAMS,
      mode: 'schematic_symbols',
      selectedSymbol: sym,
      isVariableElement: true,
      variableDialNorm: 0.5,
    });
    assert.equal(res.symbol.id, sym);
    assert.ok(res.liveParameterDisplay.length > 0);
  }

  // Variable resistor lowers current as dial increases
  const lowR = evaluateSymbolLab({
    ...DEFAULT_CIRCUITS112_PARAMS,
    selectedSymbol: 'resistor',
    isVariableElement: true,
    variableDialNorm: 0.0,
  });
  const highR = evaluateSymbolLab({
    ...DEFAULT_CIRCUITS112_PARAMS,
    selectedSymbol: 'resistor',
    isVariableElement: true,
    variableDialNorm: 1.0,
  });
  assert.ok(lowR.testLoopCurrentA > highR.testLoopCurrentA);
});

test('All 4 AP Physics C Topic 11.2 Suggested Skills (1.A, 2.C, 3.B, 3.C) produce valid data', () => {
  const state = computeCircuits112State(DEFAULT_CIRCUITS112_PARAMS);
  assert.ok(state.activeCurrentA > 0);

  const cmp = buildSkill2CComparison(DEFAULT_CIRCUITS112_PARAMS);
  assert.ok(cmp.rows.length >= 2);

  const claims = buildSkill3BClaims();
  assert.equal(claims.length, 4);
  assert.ok(claims.some((c) => c.isSupported) && claims.some((c) => !c.isSupported));

  const justifications = buildSkill3CJustifications();
  assert.equal(justifications.length, 4);
  for (const j of justifications) {
    assert.ok(j.options.some((o) => o.id === j.correctOptionId));
  }
});
