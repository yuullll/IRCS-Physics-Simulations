import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROLLING65_PARAMS,
  GRAVITY_G,
  SKILL_2A_QUESTIONS,
  SKILL_2D_QUESTIONS,
  SKILL_3A_QUESTIONS,
  SKILL_3B_CLAIMS,
  buildSkill2ADerivation,
  buildSkill2DPredictions,
  computeRolling65State,
} from './rolling-6-5';

test('LO 6.5.A & 6.5.B: Pure rolling obeys K_tot = K_trans + K_rot, v_cm = r ω, v_contact = 0, and zero dissipation', () => {
  const res = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'pure_rolling_kinematics',
    pureShape: 'solid_cylinder',
    pureMassKg: 4.0,
    pureRadiusM: 0.5,
    pureVCmMs: 6.0,
    pureDeltaThetaRad: 4.0,
  });

  // Solid cylinder c = 0.5 -> ω = 12 rad/s, Δx = 2.0 m, K_trans = 72 J, K_rot = 36 J, K_tot = 108 J
  assert.ok(Math.abs(res.pure.omegaRadS - 12.0) < 1e-12);
  assert.ok(Math.abs(res.pure.deltaXCmM - 2.0) < 1e-12);
  assert.ok(Math.abs(res.pure.vTopMs - 12.0) < 1e-12);
  assert.equal(res.pure.vContactMs, 0);
  assert.ok(Math.abs(res.pure.kTransJ - 72.0) < 1e-12);
  assert.ok(Math.abs(res.pure.kRotJ - 36.0) < 1e-12);
  assert.ok(Math.abs(res.pure.kTotJ - 108.0) < 1e-12);
  assert.equal(res.pure.frictionWorkDissipatedJ, 0);
});

test('Incline race: Solid Sphere beats Thin Hoop with zero energy loss, and low μ_s triggers slipping dissipation', () => {
  const noSlip = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'incline_race_energy',
    raceShapeA: 'solid_sphere',
    raceShapeB: 'thin_hoop',
    rampAngleDeg: 30,
    rampHeightM: 2.0,
    rampMassKg: 2.0,
    rampMuStatic: 0.6,
  });

  assert.equal(noSlip.race.racerA.isSlipping, false);
  assert.equal(noSlip.race.racerB.isSlipping, false);
  assert.ok(noSlip.race.racerA.aCmMs2 > noSlip.race.racerB.aCmMs2);
  assert.ok(noSlip.race.racerA.timeToBottomS < noSlip.race.racerB.timeToBottomS);
  assert.ok(noSlip.race.racerA.energyDissipatedJ < 1e-10);
  assert.ok(noSlip.race.racerB.energyDissipatedJ < 1e-10);
  // Verify exact sphere acceleration: (5/7) g sin(30°)
  assert.ok(
    Math.abs(noSlip.race.racerA.aCmMs2 - (5 / 7) * GRAVITY_G * 0.5) < 1e-12,
  );

  // Too slippery for hoop (μ_min = 0.5 * tan 30° ≈ 0.289) -> hoop slips and loses energy!
  const hoopSlips = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'incline_race_energy',
    raceShapeA: 'solid_sphere',
    raceShapeB: 'thin_hoop',
    rampAngleDeg: 30,
    rampHeightM: 2.0,
    rampMuStatic: 0.2,
    rampMuKinetic: 0.15,
  });
  assert.equal(hoopSlips.race.racerA.isSlipping, false); // sphere needs only (2/7)tan30 ≈ 0.165
  assert.equal(hoopSlips.race.racerB.isSlipping, true);
  assert.ok(hoopSlips.race.racerB.aCmMinusRAlpha > 0);
  assert.ok(hoopSlips.race.racerB.energyDissipatedJ > 0.5);
});

test('LO 6.5.C Bowling Ball Slip: exact v_f = 5/7 v₀, μ_k independence of v_f and heat lost, backspin reversal, and overspin forward friction', () => {
  const muLow = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'bowling_ball_slip',
    slipShape: 'solid_sphere',
    slipMassKg: 4.0,
    slipRadiusM: 0.25,
    slipV0Ms: 7.0,
    slipOmega0RadS: 0.0,
    slipMuKinetic: 0.2,
  });
  const muHigh = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'bowling_ball_slip',
    slipShape: 'solid_sphere',
    slipMassKg: 4.0,
    slipRadiusM: 0.25,
    slipV0Ms: 7.0,
    slipOmega0RadS: 0.0,
    slipMuKinetic: 0.4,
  });

  // Solid sphere c = 2/5, v0 = 7 -> v_f = 5.0 m/s, |ΔE| = (2/7) K0 = (2/7)*98 = 28 J
  assert.equal(muLow.slip.regime, 'forward_skid');
  assert.equal(muLow.slip.frictionDirection, -1);
  assert.ok(Math.abs(muLow.slip.vFinalMs - 5.0) < 1e-12);
  assert.ok(Math.abs(muLow.slip.energyDissipatedJ - 28.0) < 1e-12);

  // Doubling μ_k halves t_roll and x_slip while keeping v_f and energyDissipatedJ IDENTICAL!
  assert.ok(Math.abs(muHigh.slip.tRollS - muLow.slip.tRollS / 2) < 1e-12);
  assert.ok(Math.abs(muHigh.slip.xSlipM - muLow.slip.xSlipM / 2) < 1e-12);
  assert.ok(Math.abs(muHigh.slip.vFinalMs - muLow.slip.vFinalMs) < 1e-12);
  assert.ok(Math.abs(muHigh.slip.energyDissipatedJ - muLow.slip.energyDissipatedJ) < 1e-12);

  // Strong backspin causes reversal (v_f < 0)
  const backspin = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'bowling_ball_slip',
    slipShape: 'solid_sphere',
    slipRadiusM: 0.25,
    slipV0Ms: 3.0,
    slipOmega0RadS: -40.0,
  });
  assert.equal(backspin.slip.reversesDirection, true);
  assert.ok(backspin.slip.vFinalMs < 0);

  // Overspin peelout -> forward kinetic friction (+1) accelerates CM!
  const overspin = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'bowling_ball_slip',
    slipShape: 'solid_cylinder',
    slipRadiusM: 0.25,
    slipV0Ms: 3.0,
    slipOmega0RadS: 36.0,
  });
  assert.equal(overspin.slip.regime, 'overspin_peelout');
  assert.equal(overspin.slip.frictionDirection, 1);
  assert.ok(overspin.slip.vFinalMs > 3.0);
});

test('Skill 3.A Unknown Shape Lab recovers exact c from v_f² vs. h slope and all skill banks are populated', () => {
  const lab = computeRolling65State({
    ...DEFAULT_ROLLING65_PARAMS,
    mode: 'unknown_shape_lab',
    mysteryId: 'specimen_alpha',
  });
  assert.ok(Math.abs(lab.unknownLab.inferredFactorC - 0.4) < 1e-12);
  assert.equal(lab.unknownLab.trials.length, 6);

  for (const mode of [
    'pure_rolling_kinematics',
    'incline_race_energy',
    'bowling_ball_slip',
    'unknown_shape_lab',
  ] as const) {
    const p = { ...DEFAULT_ROLLING65_PARAMS, mode };
    const r = computeRolling65State(p);
    assert.equal(buildSkill2ADerivation(p, r).steps.length, 3);
    assert.equal(buildSkill2DPredictions(p).length, 3);
  }

  assert.equal(SKILL_2A_QUESTIONS.length, 4);
  assert.equal(SKILL_2D_QUESTIONS.length, 3);
  assert.equal(SKILL_3A_QUESTIONS.length, 2);
  assert.equal(SKILL_3B_CLAIMS.length, 6);
});
