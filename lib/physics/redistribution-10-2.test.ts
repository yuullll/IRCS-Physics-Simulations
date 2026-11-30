import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REDISTRIBUTION_102_PARAMS,
  DERIVATION_PATHWAYS_102,
  LAW_CHALLENGES_102,
  evaluateConcentricGrounding,
  evaluateContactEquipotential,
  evaluateGroundingInduction,
  evaluateRedistribution102,
  evaluateSequentialSpheres,
  type Redistribution102Mode,
} from './redistribution-10-2';

test('Mode 1 (10.2.A.1): Two contacted spheres conserve charge, equalize potential, and flip attraction to repulsion', () => {
  const res = evaluateContactEquipotential({
    ...DEFAULT_REDISTRIBUTION_102_PARAMS,
    r1M: 0.4,
    r2M: 0.8,
    q1InitMicroC: 9.0,
    q2InitMicroC: -3.0,
    contactProgressPct: 100,
  });

  // Total charge = +6.0 μC, R1/(R1+R2) = 1/3 => Q1f = +2.0 μC, Q2f = +4.0 μC
  assert.ok(Math.abs(res.q1FinalMicroC - 2.0) < 1e-9);
  assert.ok(Math.abs(res.q2FinalMicroC - 4.0) < 1e-9);
  assert.ok(Math.abs(res.q1FinalMicroC + res.q2FinalMicroC - res.qTotMicroC) < 1e-9);

  // Equipotential at equilibrium: V1_current === V2_current === V_final
  assert.ok(Math.abs(res.v1CurrentKV - res.v2CurrentKV) < 1e-9);
  assert.ok(Math.abs(res.v1CurrentKV - res.vFinalKV) < 1e-9);

  // Smaller sphere has 2x surface electric field: E1/E2 = R2/R1 = 2.0
  assert.ok(Math.abs(res.e1FinalKVPerM / res.e2FinalKVPerM - 2.0) < 1e-9);

  // Electrons move from lower-V (Sphere 2) to higher-V (Sphere 1)
  assert.equal(res.electronFlowDirection, '2_to_1');

  // Force flips from attractive (opposite signs) to repulsive (same positive sign)
  assert.equal(res.interactionInit, 'attractive');
  assert.equal(res.interactionFinal, 'repulsive');
  assert.ok(res.forceInitN < 0);
  assert.ok(res.forceFinalN > 0);

  // Electrostatic energy strictly decreases during redistribution between unequal potentials
  assert.ok(res.energyDissipatedMJ > 0);
  assert.ok(res.uFinalMJ < res.uInitMJ);
});

test('Mode 1 (Progress 0% vs 50% vs 100%): Smooth monotonic convergence with invariant total charge', () => {
  const p0 = evaluateContactEquipotential({ ...DEFAULT_REDISTRIBUTION_102_PARAMS, contactProgressPct: 0 });
  const p50 = evaluateContactEquipotential({ ...DEFAULT_REDISTRIBUTION_102_PARAMS, contactProgressPct: 50 });
  const p100 = evaluateContactEquipotential({ ...DEFAULT_REDISTRIBUTION_102_PARAMS, contactProgressPct: 100 });

  assert.equal(p0.q1CurrentMicroC, 9.0);
  assert.equal(p0.q2CurrentMicroC, -3.0);
  assert.ok(Math.abs(p50.q1CurrentMicroC + p50.q2CurrentMicroC - 6.0) < 1e-9);
  assert.ok(Math.abs(p50.v1CurrentKV - p50.v2CurrentKV) < Math.abs(p0.v1CurrentKV - p0.v2CurrentKV));
  assert.ok(Math.abs(p100.v1CurrentKV - p100.v2CurrentKV) < 1e-9);
});

test('Mode 2 (Sequential Touch): Identical spheres A(+12), B(0), C(0) yield exact AP fractions 6, 3, 3 then 4.5, 3, 4.5', () => {
  const res = evaluateSequentialSpheres({
    ...DEFAULT_REDISTRIBUTION_102_PARAMS,
    seqR1M: 0.5,
    seqR2M: 0.5,
    seqR3M: 0.5,
    seqQ1InitMicroC: 12,
    seqQ2InitMicroC: 0,
    seqQ3InitMicroC: 0,
    seqStep: 3,
  });

  // Step 1 (A↔B): 6, 6, 0
  assert.equal(res.history[1].qA, 6);
  assert.equal(res.history[1].qB, 6);
  assert.equal(res.history[1].qC, 0);

  // Step 2 (B↔C): 6, 3, 3
  assert.equal(res.history[2].qA, 6);
  assert.equal(res.history[2].qB, 3);
  assert.equal(res.history[2].qC, 3);

  // Step 3 (A↔C): 4.5, 3, 4.5
  assert.equal(res.history[3].qA, 4.5);
  assert.equal(res.history[3].qB, 3);
  assert.equal(res.history[3].qC, 4.5);

  // Conservation of total charge across all steps
  for (const snap of res.history) {
    assert.ok(Math.abs(snap.qA + snap.qB + snap.qC - 12) < 1e-9);
  }
});

test('Mode 3 (10.2.A.2–3): Charging by induction produces exact Q_ind = -(R/d) Q_ext, V_ground = 0, and wrong-order drains to 0', () => {
  const base = {
    ...DEFAULT_REDISTRIBUTION_102_PARAMS,
    mode: 'grounding_induction' as const,
    indSubMode: 'charging_by_induction' as const,
    indConductorRM: 0.6,
    indSourceQMicroC: 9.0,
    indDistanceM: 1.8,
  };

  // Stage 1: Polarized but neutral, V_cond = V_ext > 0
  const s1 = evaluateGroundingInduction({ ...base, indStage: 1 });
  assert.equal(s1.conductorNetQMicroC, 0);
  assert.ok(s1.vConductorTotalKV > 0);
  assert.equal(s1.vGroundKV, 0);

  // Stage 2: Ground closed => V_cond = 0, Q_ind = -(0.6/1.8)*9 = -3.0 μC, electrons rise from ground
  const s2 = evaluateGroundingInduction({ ...base, indStage: 2 });
  assert.equal(s2.vConductorTotalKV, 0);
  assert.ok(Math.abs(s2.conductorNetQMicroC - -3.0) < 1e-9);
  assert.equal(s2.electronFlowGround, 'from_ground');

  // Stage 4 (Correct order): Permanent -3.0 μC at negative potential
  const s4Ok = evaluateGroundingInduction({ ...base, indStage: 4, indWrongOrder: false });
  assert.ok(Math.abs(s4Ok.conductorNetQMicroC - -3.0) < 1e-9);
  assert.ok(s4Ok.vConductorTotalKV < 0);

  // Stage 4 (Wrong order): Source removed before disconnecting ground => drains to 0
  const s4Bad = evaluateGroundingInduction({ ...base, indStage: 4, indWrongOrder: true });
  assert.equal(s4Bad.conductorNetQMicroC, 0);
  assert.equal(s4Bad.vConductorTotalKV, 0);
});

test('Mode 3 (Isolated Grounding 10.2.A.2): Ground drains isolated charged conductor to V = 0 and Q = 0', () => {
  const res = evaluateGroundingInduction({
    ...DEFAULT_REDISTRIBUTION_102_PARAMS,
    mode: 'grounding_induction',
    indSubMode: 'isolated_grounding',
    indSourceQMicroC: -6.0,
    indStage: 2,
  });
  assert.equal(res.vConductorTotalKV, 0);
  assert.equal(res.conductorNetQMicroC, 0);
  assert.equal(res.vGroundKV, 0);
  assert.equal(res.electronFlowGround, 'to_ground');
});

test('Mode 4 (Concentric Grounding 10.2.A.1–3): Wire pushes 100% to outer shell; Ground Outer zeros V_b; Ground Inner induces q_a = -(a/b) Q_b', () => {
  const base = {
    ...DEFAULT_REDISTRIBUTION_102_PARAMS,
    mode: 'concentric_grounding' as const,
    concInnerRM: 0.4,
    concOuterRM: 0.8,
    concQInnerInitMicroC: 6.0,
    concQOuterInitMicroC: -2.0,
  };

  // Wire inner <-> outer: all +4 μC moves to outer wall, q_a = 0, V_a === V_b
  const wired = evaluateConcentricGrounding({ ...base, concSwitchState: 'wire_inner_outer' });
  assert.equal(wired.qInnerFinalMicroC, 0);
  assert.equal(wired.qShellOuterWallMicroC, 4.0);
  assert.ok(Math.abs(wired.vInnerKV - wired.vOuterKV) < 1e-9);

  // Ground outer shell: V_b = 0, q_outer_wall = 0, q_inner_wall = -6.0 μC
  const gOut = evaluateConcentricGrounding({ ...base, concSwitchState: 'ground_outer' });
  assert.equal(gOut.vOuterKV, 0);
  assert.equal(gOut.qShellOuterWallMicroC, 0);
  assert.equal(gOut.qShellInnerWallMicroC, -6.0);
  assert.equal(gOut.eOutsideShellKVPerM, 0);

  // Ground inner sphere: V_a = 0, q_a = -(0.4/0.8)*(-2.0) = +1.0 μC!
  const gIn = evaluateConcentricGrounding({ ...base, concSwitchState: 'ground_inner' });
  assert.equal(gIn.vInnerKV, 0);
  assert.ok(Math.abs(gIn.qInnerFinalMicroC - 1.0) < 1e-9);
  assert.ok(Math.abs(gIn.qShellInnerWallMicroC - -1.0) < 1e-9);
  assert.ok(Math.abs(gIn.qShellOuterWallMicroC - -1.0) < 1e-9);
});

test('Unified evaluation & AP Skills 2.A / 3.B produce finite, complete results across all 4 modes', () => {
  const modes: Redistribution102Mode[] = [
    'contact_equipotential',
    'sequential_spheres',
    'grounding_induction',
    'concentric_grounding',
  ];
  for (const mode of modes) {
    const ev = evaluateRedistribution102({ ...DEFAULT_REDISTRIBUTION_102_PARAMS, mode });
    assert.ok(ev.comparisonRows.length >= 3);
    assert.ok(ev.activeDerivation.steps.length >= 3);
    assert.ok(ev.insightSummary.length > 20);
  }
  assert.equal(DERIVATION_PATHWAYS_102.length, 4);
  assert.equal(LAW_CHALLENGES_102.length, 4);
});
