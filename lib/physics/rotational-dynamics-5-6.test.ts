import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROTDYN56_PARAMS,
  GRAVITY_MPS2,
  buildSkill1BGraph,
  buildSkill2ADerivation,
  buildSkill2DScenarios,
  buildSkill3AProcedures,
  buildSkill3CClaims,
  computeRotDyn56State,
  evaluateMassivePulleyAtwood,
  evaluatePivotedRod,
  evaluateRollingIncline,
  evaluateTorqueInertiaLab,
} from './rotational-dynamics-5-6';

test('Mode 1 (EK 5.6.A.1–2): α = Στ / I scales directly with Στ and inversely with I', () => {
  const base = evaluateTorqueInertiaLab({
    ...DEFAULT_ROTDYN56_PARAMS,
    rotorShape: 'solid_disk',
    rotorMassKg: 4.0,
    rotorRadiusM: 1.0, // I = 0.5 * 4 * 1^2 = 2.0 kg·m²
    appliedForceN: 16.0,
    appliedRadiusM: 1.0, // τ_app = 16 N·m
    frictionTorqueNm: 4.0, // Στ = 12 N·m
    initialOmegaRadS: 0,
  });

  assert.ok(Math.abs(base.inertiaKgM2 - 2.0) < 1e-6);
  assert.ok(Math.abs(base.netTorqueNm - 12.0) < 1e-6);
  assert.ok(Math.abs(base.alphaRadS2 - 6.0) < 1e-6);
  assert.equal(base.isChangingOmega, true);

  // Double I via thin hoop (I = MR² = 4.0) => α halves to 3.0 rad/s²
  const hoop = evaluateTorqueInertiaLab({
    ...DEFAULT_ROTDYN56_PARAMS,
    rotorShape: 'thin_hoop',
    rotorMassKg: 4.0,
    rotorRadiusM: 1.0,
    appliedForceN: 16.0,
    appliedRadiusM: 1.0,
    frictionTorqueNm: 4.0,
    initialOmegaRadS: 0,
  });
  assert.ok(Math.abs(hoop.inertiaKgM2 - 4.0) < 1e-6);
  assert.ok(Math.abs(hoop.alphaRadS2 - 3.0) < 1e-6);
});

test('Mode 1 (EK 5.6.A.2): Braking torque opposes ω > 0 and produces negative α in same direction as Στ', () => {
  const braking = evaluateTorqueInertiaLab({
    ...DEFAULT_ROTDYN56_PARAMS,
    rotorShape: 'solid_disk',
    rotorMassKg: 4.0,
    rotorRadiusM: 1.0, // I = 2.0
    appliedForceN: 2.0,
    appliedRadiusM: 1.0,
    frictionTorqueNm: 10.0,
    initialOmegaRadS: 4.0,
  });
  // Applied = +2, friction opposes +ω so -10 => Στ = -8 => α = -4 rad/s²
  assert.ok(Math.abs(braking.netTorqueNm - -8.0) < 1e-6);
  assert.ok(Math.abs(braking.alphaRadS2 - -4.0) < 1e-6);
});

test('Mode 2 (EK 5.6.A.3): Massive Pulley Atwood yields T2 > T1 and exact a = (m2-m1)g / (m1+m2+I/R²)', () => {
  const massive = evaluateMassivePulleyAtwood({
    ...DEFAULT_ROTDYN56_PARAMS,
    pulleyShape: 'solid_disk',
    pulleyMassKg: 4.0, // I/R² = 0.5 * 4 = 2 kg
    pulleyRadiusM: 0.5,
    mass1Kg: 2.0,
    mass2Kg: 5.0,
  });
  // a = (5-2)*9.8 / (2+5+2) = 3*9.8 / 9 = 9.8 / 3 ≈ 3.2667
  const expectedA = ((5 - 2) * GRAVITY_MPS2) / (2 + 5 + 2);
  assert.ok(Math.abs(massive.linearAccelMps2 - expectedA) < 1e-3);
  assert.ok(massive.tension2N > massive.tension1N, 'Heavier descending side must have larger tension T2 > T1');
  // Verify Newton's 2nd law on pulley: (T1 - T2)R = I * α
  const lhsTorque = (massive.tension1N - massive.tension2N) * 0.5;
  const rhsIAlpha = massive.pulleyInertiaKgM2 * massive.pulleyAlphaRadS2;
  assert.ok(Math.abs(lhsTorque - rhsIAlpha) < 1e-2);

  // Verify ideal massless pulley has T1 === T2
  const ideal = evaluateMassivePulleyAtwood({
    ...DEFAULT_ROTDYN56_PARAMS,
    pulleyShape: 'massless',
    pulleyMassKg: 4.0,
    mass1Kg: 2.0,
    mass2Kg: 5.0,
  });
  assert.ok(Math.abs(ideal.tension2N - ideal.tension1N) < 1e-3);
});

test('Mode 3 (EK 5.6.A.3): Rolling incline obeys a = g sin θ / (1 + c) independent of M, R and detects slipping', () => {
  const sphere = evaluateRollingIncline({
    ...DEFAULT_ROTDYN56_PARAMS,
    rollingShape: 'solid_sphere',
    rollingMassKg: 6.0,
    rollingRadiusM: 0.4,
    inclineAngleDeg: 30,
    staticMuS: 0.5,
  });
  const expectedSphereA = (GRAVITY_MPS2 * Math.sin(Math.PI / 6)) / 1.4;
  assert.equal(sphere.isSlipping, false);
  assert.ok(Math.abs(sphere.linearAccelMps2 - expectedSphereA) < 1e-3);
  assert.ok(Math.abs(sphere.alphaRadS2 * 0.4 - sphere.linearAccelMps2) < 1e-3);

  const hoop = evaluateRollingIncline({
    ...DEFAULT_ROTDYN56_PARAMS,
    rollingShape: 'thin_hoop',
    rollingMassKg: 2.0,
    rollingRadiusM: 0.7,
    inclineAngleDeg: 30,
    staticMuS: 0.5,
  });
  assert.ok(sphere.linearAccelMps2 > hoop.linearAccelMps2);

  // Low friction causes slipping (hoop requires μ_s >= 0.5 tan 30° ≈ 0.289)
  const slipperyHoop = evaluateRollingIncline({
    ...DEFAULT_ROTDYN56_PARAMS,
    rollingShape: 'thin_hoop',
    inclineAngleDeg: 30,
    staticMuS: 0.1,
  });
  assert.equal(slipperyHoop.isSlipping, true);
  assert.ok(slipperyHoop.linearAccelMps2 > slipperyHoop.alphaRadS2 * DEFAULT_ROTDYN56_PARAMS.rollingRadiusM);
});

test('Mode 4 (EK 5.6.A.3): Horizontal uniform hinged rod gives a_tip = 1.5g and Hy = 0.25 Mg', () => {
  const rod = evaluatePivotedRod({
    ...DEFAULT_ROTDYN56_PARAMS,
    rodMassKg: 4.0,
    rodLengthM: 2.0,
    tipMassKg: 0.0,
    releaseAngleDeg: 0,
  });
  // α = 3g / (2L) = 1.5 * 9.8 / 2 = 7.35 rad/s², a_tip = L*α = 1.5g
  assert.ok(Math.abs(rod.tipAccelInGs - 1.5) < 1e-3);
  assert.equal(rod.exceedsFreeFallG, true);
  // H_y = Mg - M(a_cm) = Mg - M(0.75g) = 0.25 Mg = 0.25 * 4 * 9.8 = 9.8 N
  assert.ok(Math.abs(rod.hingeReactionY_N - 0.25 * 4.0 * GRAVITY_MPS2) < 1e-2);
  assert.ok(Math.abs(rod.hingeReactionX_N) < 1e-3);
});

test('All 5 AP Physics C Topic 5.6 Suggested Skills (1.B, 2.A, 2.D, 3.A, 3.C) build valid data across modes', () => {
  const modes = [
    'torque_inertia_lab',
    'massive_pulley_atwood',
    'rolling_incline',
    'pivoted_falling_rod',
  ] as const;

  for (const mode of modes) {
    const p = { ...DEFAULT_ROTDYN56_PARAMS, mode };
    const res = computeRotDyn56State(p);
    const g1 = buildSkill1BGraph(p, res, 'primary');
    const g2 = buildSkill1BGraph(p, res, 'linearized');
    const s2a = buildSkill2ADerivation(p, res);
    assert.ok(g1.points.length >= 5);
    assert.ok(g2.points.length >= 5);
    assert.ok(s2a.steps.length === 3);
  }

  assert.equal(buildSkill2DScenarios().length, 4);
  assert.equal(buildSkill3AProcedures().length, 2);
  assert.equal(buildSkill3CClaims().length, 4);
});
