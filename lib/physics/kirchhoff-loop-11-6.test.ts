import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEnergyConservation,
  computeKirchhoffLoop116State,
  computeMultiLoop,
  computeOpposingEmfs,
  computeSingleLoop,
  DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
} from './kirchhoff-loop-11-6';

test('Mode 1 (EK 11.6.A.2): Single-loop V(s) elevation obeys ΣΔV = 0 and V_term = ε - Ir', () => {
  const res = computeSingleLoop({
    ...DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
    emf1V: 12,
    internalR1Ohm: 1,
    r1Ohm: 3,
    r2Ohm: 5,
    r3Ohm: 3,
    probePosition: 0.0,
  });

  // R_total = 1 + 3 + 5 + 3 = 12 Ω -> I = 1.0 A
  assert.ok(Math.abs(res.currentA - 1.0) < 1e-9);
  assert.ok(Math.abs(res.terminalVoltageV - 11.0) < 1e-9);
  assert.ok(Math.abs(res.vDropR1 - 3.0) < 1e-9);
  assert.ok(Math.abs(res.vDropR2 - 5.0) < 1e-9);
  assert.ok(Math.abs(res.vDropR3 - 3.0) < 1e-9);
  assert.equal(res.walk.sumDeltaV, 0);
  // Start and end potential of closed loop match
  const firstPt = res.walk.profile[0];
  const lastPt = res.walk.profile[res.walk.profile.length - 1];
  assert.ok(Math.abs(firstPt.v - lastPt.v) < 1e-9);
});

test('Mode 2 (EK 11.6.A.2.i): Opposing EMFs obey ΣΔV = 0 for both CW and CCW traversals and charge weaker cell', () => {
  const cw = computeOpposingEmfs({
    ...DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
    mode: 'opposing_emfs',
    emfArrangement: 'opposing',
    traversalDir: 'cw',
    emf1V: 16,
    emf2V: 4,
    internalR1Ohm: 1,
    internalR2Ohm: 1,
    r1Ohm: 2,
    r2Ohm: 2,
  });

  // Net EMF = 12 V, R_tot = 6 Ω -> I_cw = 2.0 A
  assert.ok(Math.abs(cw.currentCwA - 2.0) < 1e-9);
  assert.equal(cw.battery1State, 'Discharging');
  assert.equal(cw.battery2State, 'Charging');
  // Discharging cell: 16 - 2*1 = 14 V; Charging cell: 4 + 2*1 = 6 V (> ε2!)
  assert.ok(Math.abs(cw.vTerm1V - 14.0) < 1e-9);
  assert.ok(Math.abs(cw.vTerm2V - 6.0) < 1e-9);
  assert.equal(cw.walk.sumDeltaV, 0);

  const ccw = computeOpposingEmfs({
    ...DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
    mode: 'opposing_emfs',
    emfArrangement: 'opposing',
    traversalDir: 'ccw',
    emf1V: 16,
    emf2V: 4,
    internalR1Ohm: 1,
    internalR2Ohm: 1,
    r1Ohm: 2,
    r2Ohm: 2,
  });

  // Reversing traversal leaves current unchanged and ΣΔV = 0 identically
  assert.ok(Math.abs(ccw.currentCwA - cw.currentCwA) < 1e-9);
  assert.equal(ccw.walk.sumDeltaV, 0);
  // First nonzero battery sign in CW (+ε1) vs reversed in CCW (-ε1)
  const cwE1 = cw.walk.steps.find((s) => s.id === 'e1');
  const ccwE1 = ccw.walk.steps.find((s) => s.id === 'e1');
  assert.ok(cwE1 && ccwE1);
  assert.ok(Math.abs(cwE1.deltaV + ccwE1.deltaV) < 1e-9);
});

test('Mode 3 (EK 11.6.A.2.i): Coupled two-loop circuit obeys ΣΔV = 0 on Left, Right, and Outer loops + KCL', () => {
  for (const activeLoop of ['left', 'right', 'outer'] as const) {
    const res = computeMultiLoop({
      ...DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
      mode: 'multi_loop_selector',
      activeLoop,
      emf1V: 14,
      emf2V: 8,
      r1Ohm: 2,
      r2Ohm: 4,
      r3Ohm: 4,
    });

    assert.equal(res.kclResidualA, 0);
    assert.equal(res.leftLoopSumV, 0);
    assert.equal(res.rightLoopSumV, 0);
    assert.equal(res.outerLoopSumV, 0);
    assert.equal(res.walk.sumDeltaV, 0);
    assert.ok(Math.abs(res.i1LeftUpA + res.i3RightUpA - res.i2CenterDownA) < 1e-9);
  }
});

test('Mode 4 (EK 11.6.A.1): Energy conservation ΔU_E = qΔV sums to 0 and ΔV is invariant under ground shift', () => {
  const refZero = computeEnergyConservation({
    ...DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
    mode: 'energy_conservation',
    emf1V: 12,
    r1Ohm: 4,
    r2Ohm: 2,
    testChargeC: 3.0,
    groundRefV: 0,
  });
  const refShift = computeEnergyConservation({
    ...DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
    mode: 'energy_conservation',
    emf1V: 12,
    r1Ohm: 4,
    r2Ohm: 2,
    testChargeC: 3.0,
    groundRefV: -5,
  });

  assert.ok(Math.abs(refZero.uGainBatteryJ - 36.0) < 1e-9);
  assert.ok(Math.abs(refZero.uLossR1J + 24.0) < 1e-9);
  assert.ok(Math.abs(refZero.uLossR2J + 12.0) < 1e-9);
  assert.equal(refZero.netRoundTripUJ, 0);
  assert.equal(refShift.netRoundTripUJ, 0);

  // Every element ΔV is unchanged by ground shift, while node potentials shift by -5 V
  assert.ok(Math.abs(refShift.walk.profile[0].v - (refZero.walk.profile[0].v - 5)) < 1e-9);
  const r1Zero = refZero.walk.steps.find((s) => s.id === 'r1');
  const r1Shift = refShift.walk.steps.find((s) => s.id === 'r1');
  assert.ok(r1Zero && r1Shift);
  assert.ok(Math.abs(r1Zero.deltaV - r1Shift.deltaV) < 1e-9);
});

test('Aggregator computes all 4 modes and exact Topic 11.6 Suggested Skills (1.C, 2.A, 2.C, 3.B)', () => {
  for (const mode of [
    'single_loop_elevation',
    'opposing_emfs',
    'multi_loop_selector',
    'energy_conservation',
  ] as const) {
    const state = computeKirchhoffLoop116State({
      ...DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
      mode,
    });
    assert.ok(state.activeWalk.steps.length >= 5);
    assert.equal(state.activeWalk.sumDeltaV, 0);
    assert.equal(state.skill2ASteps.length, 3);
    assert.equal(state.skill2CRows.length, 4);
    assert.equal(state.skill3BClaims.length, 4);
  }
});
