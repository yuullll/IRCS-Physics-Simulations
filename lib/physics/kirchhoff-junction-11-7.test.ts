import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_JUNCTION_117_PARAMS,
  computeAmmeterLab,
  computeCoupledNetwork,
  computeKirchhoffJunction117,
  computeMultiBranchNode,
  computeParallelDivider,
  generateDefaultAmmeterTrials,
} from './kirchhoff-junction-11-7';

test('Mode 1 (EK 11.7.A.1–2): Parallel current divider satisfies ΣI_in = ΣI_out and ΔQ_in = ΔQ_out', () => {
  const res = computeParallelDivider({
    ...DEFAULT_JUNCTION_117_PARAMS,
    emf1V: 12,
    r1Ohm: 4,
    r2Ohm: 6,
    r3Ohm: 12,
    windowSeconds: 5,
  });

  // I1 = 3 A, I2 = 2 A, I3 = 1 A -> I_tot = 6 A
  assert.ok(Math.abs(res.i1A - 3.0) < 1e-9);
  assert.ok(Math.abs(res.i2A - 2.0) < 1e-9);
  assert.ok(Math.abs(res.i3A - 1.0) < 1e-9);
  assert.ok(Math.abs(res.iTotalA - 6.0) < 1e-9);
  assert.ok(Math.abs(res.rEqOhm - 2.0) < 1e-9);
  assert.equal(res.residualA, 0);
  assert.equal(res.chargeRateNetCPerS, 0);
  // Over 5 s: 30 C in = 15 C + 10 C + 5 C out
  assert.ok(Math.abs(res.deltaQInC - 30.0) < 1e-9);
  assert.ok(Math.abs(res.deltaQOutC - 30.0) < 1e-9);
  assert.ok(res.share1Pct > res.share2Pct && res.share2Pct > res.share3Pct);
});

test('Mode 2 (Skill 2.B): 5-way junction node solves unknown I_x magnitude and flips direction correctly', () => {
  // Known in = 4.5 + 2.0 = 6.5 A; known out = 3.5 + 1.2 = 4.7 A -> I_x = 1.8 A exiting
  const outCase = computeMultiBranchNode({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'multi_branch_node',
    branch1A: 4.5,
    branch1Dir: 'in',
    branch2A: 2.0,
    branch2Dir: 'in',
    branch3A: 3.5,
    branch3Dir: 'out',
    branch4A: 1.2,
    branch4Dir: 'out',
  });
  assert.equal(outCase.unknownDir, 'out');
  assert.ok(Math.abs(outCase.unknownMagnitudeA - 1.8) < 1e-9);
  assert.ok(Math.abs(outCase.totalSumInA - 6.5) < 1e-9);
  assert.ok(Math.abs(outCase.totalSumOutA - 6.5) < 1e-9);
  assert.equal(outCase.residualA, 0);

  // Flip branch 2 to out -> known in = 4.5 A, known out = 6.7 A -> I_x = 2.2 A entering
  const inCase = computeMultiBranchNode({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'multi_branch_node',
    branch1A: 4.5,
    branch1Dir: 'in',
    branch2A: 2.0,
    branch2Dir: 'out',
    branch3A: 3.5,
    branch3Dir: 'out',
    branch4A: 1.2,
    branch4Dir: 'out',
  });
  assert.equal(inCase.unknownDir, 'in');
  assert.ok(Math.abs(inCase.unknownMagnitudeA - 2.2) < 1e-9);
  assert.ok(Math.abs(inCase.totalSumInA - 6.7) < 1e-9);
  assert.ok(Math.abs(inCase.totalSumOutA - 6.7) < 1e-9);
  assert.equal(inCase.residualA, 0);
});

test('Mode 3 (EK 11.7.A.2): Coupled two-battery circuit obeys ΣI_in = ΣI_out across I_3 reversal threshold', () => {
  // With ε1=12, R1=4, R2=6, R3=6 -> reversal threshold ε2 = 12 * 6 / (4 + 6) = 7.2 V
  const below = computeCoupledNetwork({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'coupled_network',
    emf1V: 12,
    emf2V: 4,
    r1Ohm: 4,
    r2Ohm: 6,
    r3Ohm: 6,
  });
  assert.ok(Math.abs(below.emf2ReversalV - 7.2) < 1e-9);
  assert.ok(below.i3UpA < 0, 'Below 7.2 V, I3 should exit Node A');
  assert.equal(below.i3DirAtNodeA, 'out');
  assert.equal(below.residualNodeAA, 0);
  assert.equal(below.residualNodeBA, 0);

  const atThreshold = computeCoupledNetwork({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'coupled_network',
    emf1V: 12,
    emf2V: 7.2,
    r1Ohm: 4,
    r2Ohm: 6,
    r3Ohm: 6,
  });
  assert.ok(Math.abs(atThreshold.i3UpA) < 1e-9);
  assert.equal(atThreshold.residualNodeAA, 0);

  const above = computeCoupledNetwork({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'coupled_network',
    emf1V: 12,
    emf2V: 12,
    r1Ohm: 4,
    r2Ohm: 6,
    r3Ohm: 6,
  });
  assert.ok(above.i3UpA > 0, 'Above 7.2 V, I3 should enter Node A');
  assert.equal(above.i3DirAtNodeA, 'in');
  assert.equal(above.residualNodeAA, 0);
});

test('Mode 4 (Skill 3.A & 1.B): Series ammeters verify ΣI_in = ΣI_out; parallel placement triggers short fault', () => {
  const validClosed = computeAmmeterLab({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'ammeter_lab',
    emf1V: 12,
    r1Ohm: 4,
    r2Ohm: 6,
    switch2Closed: true,
    ammeterPlacement: 'series_valid',
  });
  assert.equal(validClosed.isShortFault, false);
  assert.ok(Math.abs(validClosed.i1A - 3.0) < 1e-9);
  assert.ok(Math.abs(validClosed.i2A - 2.0) < 1e-9);
  assert.ok(Math.abs(validClosed.iTotalA - 5.0) < 1e-9);
  assert.equal(validClosed.residualA, 0);

  const validOpen = computeAmmeterLab({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'ammeter_lab',
    emf1V: 12,
    r1Ohm: 4,
    r2Ohm: 6,
    switch2Closed: false,
    ammeterPlacement: 'series_valid',
  });
  assert.equal(validOpen.i2A, 0);
  assert.ok(Math.abs(validOpen.iTotalA - validOpen.i1A) < 1e-9);

  const fault = computeAmmeterLab({
    ...DEFAULT_JUNCTION_117_PARAMS,
    mode: 'ammeter_lab',
    emf1V: 12,
    r1Ohm: 4,
    r2Ohm: 6,
    switch2Closed: true,
    ammeterPlacement: 'parallel_short',
  });
  assert.equal(fault.isShortFault, true);
  assert.ok(fault.iBypassShortA > 10, 'Parallel ammeter should carry large short-circuit bypass current');
  assert.ok(fault.faultWarning !== null);
  assert.equal(fault.residualA, 0);

  const trials = generateDefaultAmmeterTrials(12, 4);
  assert.equal(trials.length, 5);
  for (const t of trials) {
    assert.ok(Math.abs(t.iTotalA - t.sumBranchA) < 1e-9);
  }
});

test('Aggregator computes all 4 modes and exact Topic 11.7 Suggested Skills (1.B, 2.B, 3.A, 3.B)', () => {
  const modes = ['parallel_divider', 'multi_branch_node', 'coupled_network', 'ammeter_lab'] as const;
  for (const mode of modes) {
    const res = computeKirchhoffJunction117({ ...DEFAULT_JUNCTION_117_PARAMS, mode });
    assert.equal(res.mode, mode);
    assert.ok(res.skill2B.steps.length === 3);
    assert.ok(res.skill3A.steps.length === 4);
    assert.ok(res.skill3B.length === 4);
    assert.ok(res.insightBanner.length > 20);
  }
});
