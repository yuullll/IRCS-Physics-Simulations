import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TORQUE_53_PARAMS,
  SKILL_3C_CLAIMS,
  TOPIC_53_QUICK_CHECKS,
  buildSkill1ADiagramTable,
  buildSkill2BPathway,
  buildSkill2CComparisons,
  evaluateBalanceChallenge,
  evaluateCrossProduct3D,
  evaluateForceDiagram,
  evaluateLeverArm,
  evaluateTorque53,
  vec3Cross,
  vec3Dot,
  type Torque53Params,
} from './torque-5-3';

test('Method 1 (r * F_perp) equals Method 2 (r_perp * F) equals r * F * sin(theta)', () => {
  const params: Torque53Params = {
    ...DEFAULT_TORQUE_53_PARAMS,
    mode: 'lever_arm',
    wrenchRadiusM: 1.6,
    wrenchForceN: 50,
    wrenchAngleDeg: 30,
  };
  const la = evaluateLeverArm(params);

  // Expected: r = 1.6, F = 50, sin(30°) = 0.5 => F_perp = 25 N, r_perp = 0.8 m, tau = 40 N·m
  assert.ok(Math.abs(la.fPerpSignedN - 25) < 1e-6);
  assert.ok(Math.abs(la.leverArmM - 0.8) < 1e-6);
  assert.ok(Math.abs(la.torqueZNm - 40) < 1e-6);
  assert.ok(Math.abs(la.torqueFromFPerpNm - la.torqueFromLeverArmNm) < 1e-6);
  assert.equal(la.directionLabel, 'CCW (+k̂ Out)');

  // Check geometric foot of perpendicular is strictly perpendicular to F and has distance r_perp
  const footDist = Math.hypot(la.footOfPerp.x, la.footOfPerp.y);
  assert.ok(Math.abs(footDist - la.leverArmM) < 1e-6);
  const footDotF = la.footOfPerp.x * la.forceVec.x + la.footOfPerp.y * la.forceVec.y;
  assert.ok(Math.abs(footDotF) < 1e-6);
});

test('Radial force (theta = 0 deg or 180 deg) produces exactly zero torque (EK 5.3.A.1–2)', () => {
  for (const angleDeg of [0, 180, -180]) {
    const la = evaluateLeverArm({
      ...DEFAULT_TORQUE_53_PARAMS,
      wrenchRadiusM: 2.2,
      wrenchForceN: 100,
      wrenchAngleDeg: angleDeg,
    });
    assert.ok(Math.abs(la.torqueZNm) < 1e-6);
    assert.ok(Math.abs(la.leverArmM) < 1e-6);
    assert.ok(Math.abs(la.fPerpMagN) < 1e-6);
    assert.equal(la.isZeroTorque, true);
    assert.equal(la.directionShort, 'Zero');
  }
});

test('Negative angle produces clockwise (-k̂) torque with equal magnitude', () => {
  const ccw = evaluateLeverArm({
    ...DEFAULT_TORQUE_53_PARAMS,
    wrenchRadiusM: 1.5,
    wrenchForceN: 40,
    wrenchAngleDeg: 60,
  });
  const cw = evaluateLeverArm({
    ...DEFAULT_TORQUE_53_PARAMS,
    wrenchRadiusM: 1.5,
    wrenchForceN: 40,
    wrenchAngleDeg: -60,
  });
  assert.ok(Math.abs(ccw.torqueZNm + cw.torqueZNm) < 1e-6);
  assert.equal(cw.directionLabel, 'CW (-k̂ In)');
});

test('Rigid Force Diagram detects pure couple (ΣF = 0, Στ ≠ 0) and pivot independence of a couple', () => {
  const coupleForces: Torque53Params['beamForces'] = [
    { id: 'F1', label: 'F₁', color: '#38bdf8', positionM: 0.5, magnitudeN: 40, angleDeg: 90 },
    { id: 'F2', label: 'F₂', color: '#34d399', positionM: 3.5, magnitudeN: 40, angleDeg: -90 },
    { id: 'F3', label: 'F₃', color: '#fb7185', positionM: 2.0, magnitudeN: 0, angleDeg: -90 },
  ];

  const atCenter = evaluateForceDiagram({
    ...DEFAULT_TORQUE_53_PARAMS,
    mode: 'force_diagram',
    pivotPositionM: 2.0,
    beamForces: coupleForces,
  });
  const atLeft = evaluateForceDiagram({
    ...DEFAULT_TORQUE_53_PARAMS,
    mode: 'force_diagram',
    pivotPositionM: 0.0,
    beamForces: coupleForces,
  });

  // Net force is 0, net torque is -40 * 3.0 = -120 N·m (CW) about ANY pivot
  assert.ok(atCenter.netForceMagN < 1e-6);
  assert.equal(atCenter.isPureCouple, true);
  assert.ok(Math.abs(atCenter.netTorqueZNm - -120) < 1e-6);
  assert.ok(Math.abs(atLeft.netTorqueZNm - -120) < 1e-6);
  // Individual torques DO change with pivot choice (EK 5.3.B.2)
  assert.notEqual(atCenter.forces[0].torqueZNm, atLeft.forces[0].torqueZNm);
});

test('3D cross product satisfies orthogonality (τ·r = 0, τ·F = 0), magnitude |r||F|sin(θ), and anticommutativity', () => {
  const baseParams: Torque53Params = {
    ...DEFAULT_TORQUE_53_PARAMS,
    mode: 'cross_product_3d',
    vecR: { x: 2.0, y: -1.0, z: 0.5 },
    vecF: { x: 1.5, y: 3.0, z: -2.0 },
    swapCrossOrder: false,
  };

  const rCrossF = evaluateCrossProduct3D(baseParams);
  const fCrossR = evaluateCrossProduct3D({ ...baseParams, swapCrossOrder: true });

  // Orthogonality (EK 5.3.B.2.ii)
  assert.ok(Math.abs(rCrossF.dotCrossA) < 1e-6);
  assert.ok(Math.abs(rCrossF.dotCrossB) < 1e-6);
  assert.ok(Math.abs(vec3Dot(rCrossF.cross, baseParams.vecR)) < 1e-6);
  assert.ok(Math.abs(vec3Dot(rCrossF.cross, baseParams.vecF)) < 1e-6);

  // Magnitude identity |r x F| = |r| |F| sin(theta) (EK 5.3.B.2.i)
  const expectedMag = rCrossF.magA * rCrossF.magB * Math.sin(rCrossF.thetaRad);
  assert.ok(Math.abs(rCrossF.crossMag - expectedMag) < 1e-6);

  // Anticommutativity: F x r = -(r x F)
  assert.ok(Math.abs(rCrossF.cross.x + fCrossR.cross.x) < 1e-6);
  assert.ok(Math.abs(rCrossF.cross.y + fCrossR.cross.y) < 1e-6);
  assert.ok(Math.abs(rCrossF.cross.z + fCrossR.cross.z) < 1e-6);

  // Standard basis check: i x j = k
  const basis = vec3Cross({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
  assert.deepEqual(basis, { x: 0, y: 0, z: 1 });
});

test('Balance Challenge equilibrium solver yields exact zero net torque when applied', () => {
  const initial = evaluateBalanceChallenge({
    ...DEFAULT_TORQUE_53_PARAMS,
    mode: 'balance_challenge',
    beamMassKg: 4.0,
    balancePivotM: 1.5,
    load1MassKg: 6.0,
    load1PosM: 0.4,
    counterForceN: 10,
    counterPosM: 3.2,
    counterAngleDeg: -90,
  });

  assert.notEqual(initial.requiredCounterForceN, null);
  const solved = evaluateBalanceChallenge({
    ...DEFAULT_TORQUE_53_PARAMS,
    mode: 'balance_challenge',
    beamMassKg: 4.0,
    balancePivotM: 1.5,
    load1MassKg: 6.0,
    load1PosM: 0.4,
    counterForceN: initial.requiredCounterForceN!,
    counterPosM: 3.2,
    counterAngleDeg: -90,
  });

  assert.equal(solved.isBalanced, true);
  assert.ok(Math.abs(solved.netTorqueZNm) < 1e-6);
  assert.equal(solved.tiltAngleDeg, 0);
});

test('All 4 CED Suggested Skill builders (1.A, 2.B, 2.C, 3.C) produce complete pedagogical data across all modes', () => {
  const modes: Torque53Params['mode'][] = [
    'lever_arm',
    'force_diagram',
    'cross_product_3d',
    'balance_challenge',
  ];

  for (const mode of modes) {
    const ev = evaluateTorque53({ ...DEFAULT_TORQUE_53_PARAMS, mode });
    const rows1A = buildSkill1ADiagramTable(ev);
    const steps2B = buildSkill2BPathway(ev);
    const comp2C = buildSkill2CComparisons(ev);

    assert.ok(rows1A.length >= 2, `1.A rows missing in ${mode}`);
    assert.equal(steps2B.length, 3, `2.B steps must have 3 steps in ${mode}`);
    assert.ok(comp2C.length >= 3, `2.C comparisons missing in ${mode}`);
  }

  assert.equal(SKILL_3C_CLAIMS.length, 4);
  assert.equal(TOPIC_53_QUICK_CHECKS.length, 3);
});
