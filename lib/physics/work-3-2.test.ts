import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WORK_32_PARAMS,
  WORK32_GRAVITY,
  evaluateConservativePaths32,
  evaluateDotProduct32,
  evaluatePerpendicularWork32,
  evaluateVariableForce32,
  evaluateWork32,
  buildWorkChartData32,
  buildWorkTableRows32,
} from './work-3-2';

test('Mode 1 (Dot Product): W = Fd cos(theta) handles positive, zero (90°), and negative (180°) work and ΔK = ΣW_i', () => {
  // Positive work without friction
  const pos = evaluateDotProduct32({
    ...DEFAULT_WORK_32_PARAMS,
    massKg: 2.0,
    appliedForceN: 20.0,
    forceAngleDeg: 60,
    displacementM: 5.0,
    initialSpeedMs: 0,
    muK: 0,
    trackProgress: 1,
  });
  assert.ok(Math.abs(pos.workAppliedTotalJ - 50.0) < 1e-6);
  assert.ok(Math.abs(pos.deltaKJ - 50.0) < 1e-6);
  assert.ok(Math.abs(pos.kFinalJ - 50.0) < 1e-6);
  assert.equal(pos.workSignLabel, 'Positive (+W)');

  // Zero work at 90 deg
  const zero = evaluateDotProduct32({
    ...DEFAULT_WORK_32_PARAMS,
    appliedForceN: 15.0,
    forceAngleDeg: 90,
    displacementM: 6.0,
    initialSpeedMs: 4.0,
    muK: 0,
    trackProgress: 1,
  });
  assert.ok(Math.abs(zero.workAppliedTotalJ) < 1e-6);
  assert.ok(Math.abs(zero.deltaKJ) < 1e-6);
  assert.equal(zero.workSignLabel, 'Zero (0 J)');

  // Negative braking work with friction stops sled accurately before d if K hits 0
  const brake = evaluateDotProduct32({
    ...DEFAULT_WORK_32_PARAMS,
    massKg: 2.0,
    appliedForceN: 10.0,
    forceAngleDeg: 180,
    displacementM: 10.0,
    initialSpeedMs: 4.0, // K_i = 16 J
    muK: 0.0,
    trackProgress: 1,
  });
  // Stops at d = 16 / 10 = 1.6 m
  assert.equal(brake.stoppedEarly, true);
  assert.ok(Math.abs(brake.effectiveDistM - 1.6) < 1e-6);
  assert.ok(Math.abs(brake.kFinalJ) < 1e-6);
  assert.ok(Math.abs(brake.workNetTotalJ - -16.0) < 1e-6);
  assert.equal(brake.workSignLabel, 'Negative (−W)');
});

test('Mode 2 (Variable Force): exact integrals match calculus formulas and midpoint Riemann sum converges', () => {
  // Spring: W = -0.5 * k * (b^2 - a^2)
  const spring = evaluateVariableForce32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'variable_force',
    forceProfile: 'spring',
    profileScale: 10,
    startXM: 0,
    endXM: 4,
    riemannSlices: 20,
  });
  assert.ok(Math.abs(spring.exactWorkTotalJ - -80.0) < 1e-6);
  // Midpoint rule is exact for linear functions!
  assert.ok(spring.riemannErrorJ < 1e-6);

  // Quadratic: F(x) = 0.45 * scale * x^2 -> integral from 0 to 3 is 0.45 * 10 * 27 / 3 = 40.5 J
  const quadCoarse = evaluateVariableForce32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'variable_force',
    forceProfile: 'quadratic',
    profileScale: 10,
    startXM: 0,
    endXM: 3,
    riemannSlices: 4,
  });
  const quadFine = evaluateVariableForce32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'variable_force',
    forceProfile: 'quadratic',
    profileScale: 10,
    startXM: 0,
    endXM: 3,
    riemannSlices: 40,
  });
  assert.ok(Math.abs(quadFine.exactWorkTotalJ - 40.5) < 1e-6);
  assert.ok(quadFine.riemannErrorJ < quadCoarse.riemannErrorJ);
  assert.ok(quadFine.riemannErrorJ < 0.05);

  // Deformable system vs rigid object check (3.2.A.4.i-ii)
  const deform = evaluateVariableForce32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'variable_force',
    forceProfile: 'spring',
    profileScale: 10,
    startXM: 0,
    endXM: 4,
    deformableSystem: true,
  });
  assert.ok(Math.abs(deform.comDispM - 2.0) < 1e-6);
  assert.ok(deform.deltaUInternalJ > 0);
});

test('Mode 3 (Conservative vs Nonconservative Paths): gravity is path-independent & 0 on closed loop; friction is path-dependent & < 0 on loop', () => {
  const openEval = evaluateConservativePaths32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'conservative_paths',
    pathMassKg: 2.0,
    pathHorizontalM: 6.0,
    pathHeightM: 3.0,
    pathMuK: 0.25,
    closedLoop: false,
  });
  const expectedWg = -2.0 * WORK32_GRAVITY * 3.0;
  assert.ok(Math.abs(openEval.paths.direct.workGravityJ - expectedWg) < 1e-6);
  assert.ok(Math.abs(openEval.paths.stepped.workGravityJ - expectedWg) < 1e-6);
  assert.ok(Math.abs(openEval.paths.detour.workGravityJ - expectedWg) < 1e-6);

  // Nonconservative friction strictly grows with longer horizontal path
  assert.ok(
    openEval.paths.detour.thermalLossJ > openEval.paths.direct.thermalLossJ,
    'Detour path must dissipate more thermal energy than direct incline',
  );
  assert.ok(
    openEval.paths.stepped.thermalLossJ > openEval.paths.direct.thermalLossJ,
    'Terrace switchback path must dissipate more thermal energy than direct incline',
  );

  // Closed loop A -> B -> A
  const loopEval = evaluateConservativePaths32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'conservative_paths',
    pathMassKg: 2.0,
    pathHorizontalM: 6.0,
    pathHeightM: 3.0,
    pathMuK: 0.25,
    closedLoop: true,
  });
  assert.equal(loopEval.paths.direct.workGravityJ, 0);
  assert.equal(loopEval.paths.stepped.workGravityJ, 0);
  assert.equal(loopEval.paths.detour.workGravityJ, 0);
  assert.ok(loopEval.paths.detour.workFrictionJ < -50);
});

test('Mode 4 (Perpendicular Force): F_perp does 0 J work while changing direction; F_parallel changes K exactly by F_parallel * s', () => {
  const uniformCirc = evaluatePerpendicularWork32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'perpendicular_work',
    circMassKg: 2.0,
    circRadiusM: 2.0,
    circInitSpeedMs: 5.0,
    tangentialForceN: 0,
    circTimeS: 2.0,
  });
  assert.equal(uniformCirc.workPerpJ, 0);
  assert.equal(uniformCirc.workParallelJ, 0);
  assert.ok(Math.abs(uniformCirc.deltaKJ) < 1e-6);
  assert.ok(uniformCirc.centripetalForceN > 20);
  assert.ok(uniformCirc.arcLengthM > 9.9);

  // With tangential force
  const accelCirc = evaluatePerpendicularWork32({
    ...DEFAULT_WORK_32_PARAMS,
    mode: 'perpendicular_work',
    circMassKg: 2.0,
    circRadiusM: 2.5,
    circInitSpeedMs: 4.0,
    tangentialForceN: 4.0, // a_t = 2 m/s^2
    circTimeS: 2.0, // v = 8 m/s, s = 4*2 + 0.5*2*4 = 12 m -> W = 4*12 = 48 J, ΔK = 64 - 16 = 48 J
  });
  assert.equal(accelCirc.workPerpJ, 0);
  assert.ok(Math.abs(accelCirc.workParallelJ - 48.0) < 1e-6);
  assert.ok(Math.abs(accelCirc.deltaKJ - 48.0) < 1e-6);
});

test('Chart & 1.A Table generators produce valid finite datasets across all modes', () => {
  const modes = ['dot_product', 'variable_force', 'conservative_paths', 'perpendicular_work'] as const;
  for (const mode of modes) {
    const p = { ...DEFAULT_WORK_32_PARAMS, mode };
    const ev = evaluateWork32(p);
    const rows = buildWorkTableRows32(p, ev);
    assert.ok(rows.length >= 4);
    for (const kind of ['primary', 'secondary', 'tertiary'] as const) {
      const chart = buildWorkChartData32(p, ev, kind);
      assert.ok(chart.curveA.length >= 2);
      assert.ok(Number.isFinite(chart.currentPoint.x) && Number.isFinite(chart.currentPoint.y));
    }
  }
});
