import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROTKE61_PARAMS,
  buildSkill1CSketch,
  buildSkill2CScenarios,
  buildSkill3BApplication,
  buildSkill3CClaims,
  computeRotKe61State,
  evaluateFixedAxisEquivalence,
  evaluateRollingEnergySplit,
  evaluateScalarComparison,
  evaluateStationaryCmLab,
  type RotKe61Params,
} from './rotational-kinetic-energy-6-1';

test('EK 6.1.A.1 & 6.1.A.2: Stationary CM rigid body has K_rot = 1/2 I ω² equal to sum of constituent element kinetic energies', () => {
  const shapes: Array<RotKe61Params['rotorShape']> = [
    'solid_disk',
    'thin_hoop',
    'thin_rod',
    'dumbbell_collars',
  ];

  for (const rotorShape of shapes) {
    const res = evaluateStationaryCmLab({
      ...DEFAULT_ROTKE61_PARAMS,
      rotorShape,
      rotorMassKg: 6.0,
      rotorRadiusM: 1.2,
      collarOffsetM: 0.9,
      rotorOmegaRadS: 5.0,
    });
    assert.equal(res.vCmMps, 0);
    assert.equal(res.kTransCmJ, 0);
    assert.ok(res.kRotJ > 0);
    assert.ok(
      Math.abs(res.sumDiscreteElementsJ - res.kRotJ) < 1e-6,
      `Discrete sum mismatch for ${rotorShape}: ${res.sumDiscreteElementsJ} vs ${res.kRotJ}`,
    );
  }
});

test('EK 6.1.A.3: Rotational kinetic energy is a non-negative scalar invariant under sign flip of ω', () => {
  const ccw = evaluateStationaryCmLab({
    ...DEFAULT_ROTKE61_PARAMS,
    rotorShape: 'solid_disk',
    rotorMassKg: 4.0,
    rotorRadiusM: 1.0,
    rotorOmegaRadS: 6.0,
  });
  const cw = evaluateStationaryCmLab({
    ...DEFAULT_ROTKE61_PARAMS,
    rotorShape: 'solid_disk',
    rotorMassKg: 4.0,
    rotorRadiusM: 1.0,
    rotorOmegaRadS: -6.0,
  });
  assert.equal(ccw.kRotJ, 36.0);
  assert.equal(cw.kRotJ, 36.0);
  assert.equal(ccw.kRotJ, cw.kRotJ);

  // Two identical rotors spinning in opposite directions add their scalar energies
  const cmp = evaluateScalarComparison({
    ...DEFAULT_ROTKE61_PARAMS,
    rotorAShape: 'solid_disk',
    rotorAMassKg: 4.0,
    rotorARadiusM: 1.0,
    rotorAOmegaRadS: 4.0,
    rotorBShape: 'solid_disk',
    rotorBMassKg: 4.0,
    rotorBRadiusM: 1.0,
    rotorBOmegaRadS: -4.0,
  });
  assert.equal(cmp.oppositeSpinDirections, true);
  assert.equal(cmp.rotorA.kRotJ, 16.0);
  assert.equal(cmp.rotorB.kRotJ, 16.0);
  assert.equal(cmp.totalSystemKeJ, 32.0);
});

test('EK 6.1.A.1.i: Fixed-axis rotational KE equals translational KE for orbiting point mass and equals K_trans + K_rot,cm via parallel axis theorem', () => {
  const pointRes = evaluateFixedAxisEquivalence({
    ...DEFAULT_ROTKE61_PARAMS,
    fixedAxisSetup: 'point_orbit',
    orbitMassKg: 3.0,
    orbitRadiusM: 2.0,
    orbitOmegaRadS: 5.0,
  });
  // I = m r² = 12, v = 10 m/s => 1/2 I ω² = 150 J === 1/2 m v² = 150 J
  assert.equal(pointRes.inertiaAboutAxisKgM2, 12.0);
  assert.equal(pointRes.kRotAboutAxisJ, 150.0);
  assert.equal(pointRes.kTransCmJ, 150.0);
  assert.equal(pointRes.equivalenceDeltaJ, 0);
  assert.equal(pointRes.isPointMassPureEquiv, true);

  // Rolling cylinder about instantaneous contact axis P: I_P = (3/2)MR²
  const contactRes = evaluateFixedAxisEquivalence({
    ...DEFAULT_ROTKE61_PARAMS,
    fixedAxisSetup: 'contact_pivot_roll',
    orbitMassKg: 4.0,
    orbitRadiusM: 0.5,
    orbitOmegaRadS: 6.0,
  });
  // I_cm = 0.5*4*0.25 = 0.5, mR² = 1.0 => I_P = 1.5, K_axis = 0.5*1.5*36 = 27 J
  // K_trans = 0.5*4*(3)² = 18 J, K_rot,cm = 0.5*0.5*36 = 9 J => Sum = 27 J
  assert.ok(Math.abs(contactRes.kRotAboutAxisJ - 27.0) < 1e-9);
  assert.ok(Math.abs(contactRes.kSumCmPlusTransJ - 27.0) < 1e-9);
  assert.equal(contactRes.equivalenceDeltaJ, 0);
});

test('EK 6.1.A.1.ii: Pure rolling bodies split K_total = K_trans + K_rot in exact c/(1+c) ratios', () => {
  const expectedRotPct: Record<RotKe61Params['rollingShape'], number> = {
    solid_sphere: (0.4 / 1.4) * 100,
    solid_cylinder: (0.5 / 1.5) * 100,
    hollow_sphere: ((2 / 3) / (5 / 3)) * 100,
    thin_hoop: 50.0,
  };

  for (const [shape, expectedPct] of Object.entries(expectedRotPct) as Array<
    [RotKe61Params['rollingShape'], number]
  >) {
    const res = evaluateRollingEnergySplit({
      ...DEFAULT_ROTKE61_PARAMS,
      rollingShape: shape,
      rollingConstraint: 'pure_rolling',
      rollingMassKg: 5.0,
      rollingRadiusM: 0.6,
      rollingVcmMps: 4.0,
    });
    assert.ok(Math.abs(res.kTransJ + res.kRotJ - res.kTotalJ) < 1e-9);
    assert.ok(
      Math.abs(res.rotSharePct - expectedPct) < 1e-6,
      `Expected ${expectedPct}% for ${shape}, got ${res.rotSharePct}%`,
    );
    assert.equal(res.isPureRolling, true);
  }

  // Pure sliding has K_rot = 0; pure spinning has K_trans = 0
  const sliding = evaluateRollingEnergySplit({
    ...DEFAULT_ROTKE61_PARAMS,
    rollingConstraint: 'pure_sliding',
    rollingVcmMps: 5.0,
  });
  assert.equal(sliding.kRotJ, 0);
  assert.ok(sliding.kTransJ > 0);

  const spinning = evaluateRollingEnergySplit({
    ...DEFAULT_ROTKE61_PARAMS,
    rollingConstraint: 'pure_spinning',
    rollingCustomOmegaRadS: 6.0,
  });
  assert.equal(spinning.kTransJ, 0);
  assert.ok(spinning.kRotJ > 0);
});

test('Skill builders (1.C, 2.C, 3.B, 3.C) produce valid data across all 4 modes', () => {
  const modes: RotKe61Params['mode'][] = [
    'cm_at_rest_elements',
    'fixed_axis_equiv',
    'rolling_energy_split',
    'scalar_comparison',
  ];

  for (const mode of modes) {
    const p: RotKe61Params = { ...DEFAULT_ROTKE61_PARAMS, mode };
    const state = computeRotKe61State(p);
    const s1c = buildSkill1CSketch(p, state, 'primary');
    const s3b = buildSkill3BApplication(p, state);
    assert.ok(s1c.points.length >= 10);
    assert.ok(s1c.keyFeatures.length >= 2);
    assert.ok(s3b.steps.length >= 2);
    assert.ok(state.activeKTotalJ >= 0);
  }

  const s2c = buildSkill2CScenarios();
  const s3c = buildSkill3CClaims();
  assert.equal(s2c.length, 4);
  assert.equal(s3c.length, 4);
  for (const sc of s2c) {
    assert.ok(sc.options.some((o) => o.id === sc.correctOptionId));
  }
});
