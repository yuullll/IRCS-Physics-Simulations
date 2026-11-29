import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POWER35_PARAMS,
  buildCalcSteps35,
  buildChartSeries35,
  buildComparisonRows35,
  calculusDriveStateAtTime35,
  evaluatePower35,
  type Power35Mode,
} from './power-3-5';

test('3.5.A.2 & 3.5.A.3: Winch lift race does identical work mgh while halving time doubles average power', () => {
  const ev = evaluatePower35({
    ...DEFAULT_POWER35_PARAMS,
    mode: 'winch_hoist',
    winchKinematics: 'constant_speed',
    winchHeightM: 10,
    winchMassAKg: 20,
    winchMassBKg: 20,
    winchTimeAS: 8,
    winchTimeBS: 4,
    winchElapsedS: 2,
  });

  assert.ok(Math.abs(ev.winch.motorA.workTotalJ - ev.winch.motorB.workTotalJ) < 1e-6);
  assert.ok(Math.abs(ev.winch.workRatioBOverA - 1) < 1e-6);
  assert.ok(Math.abs(ev.winch.powerRatioBOverA - 2) < 1e-6);
  assert.ok(Math.abs(ev.winch.motorA.pInstW - ev.winch.motorA.pAvgW) < 1e-6);

  // Constant acceleration lift: peak instantaneous power at top equals strictly 2 * P_avg
  const evAcc = evaluatePower35({
    ...DEFAULT_POWER35_PARAMS,
    mode: 'winch_hoist',
    winchKinematics: 'constant_accel',
    winchHeightM: 8,
    winchMassAKg: 15,
    winchTimeAS: 4,
    winchElapsedS: 2,
  });
  assert.ok(
    Math.abs(evAcc.winch.motorA.pPeakW - 2 * evAcc.winch.motorA.pAvgW) < 1e-5,
    `Expected pPeak = 2*pAvg, got ${evAcc.winch.motorA.pPeakW} vs ${evAcc.winch.motorA.pAvgW}`,
  );
});

test('3.5.A.5: Angled tractor satisfies P_inst = F*v*cos(theta) across positive, zero (90 deg), and negative regimes', () => {
  const pos = evaluatePower35({
    ...DEFAULT_POWER35_PARAMS,
    mode: 'angled_tractor',
    tractorForceN: 100,
    tractorSpeedMs: 4,
    tractorAngleDeg: 60,
  });
  assert.equal(pos.tractor.regime, 'positive');
  assert.ok(Math.abs(pos.tractor.pInstW - 200) < 1e-5);

  const perp = evaluatePower35({
    ...DEFAULT_POWER35_PARAMS,
    mode: 'angled_tractor',
    tractorForceN: 200,
    tractorSpeedMs: 8,
    tractorAngleDeg: 90,
  });
  assert.equal(perp.tractor.regime, 'zero');
  assert.equal(perp.tractor.pInstW, 0);
  assert.equal(perp.tractor.fParallelN, 0);

  const neg = evaluatePower35({
    ...DEFAULT_POWER35_PARAMS,
    mode: 'angled_tractor',
    tractorForceN: 100,
    tractorSpeedMs: 4,
    tractorAngleDeg: 120,
  });
  assert.equal(neg.tractor.regime, 'negative');
  assert.ok(Math.abs(neg.tractor.pInstW - -200) < 1e-5);
});

test('3.5.A.4: Calculus drive matches numerical derivative P_inst = dW/dt across all 3 thrust profiles', () => {
  const profiles = ['const_force', 'const_power', 'sine_pulse'] as const;
  const eps = 1e-4;

  for (const profile of profiles) {
    const t = 2.7;
    const before = calculusDriveStateAtTime35(profile, 4, 30, 6, t - eps);
    const mid = calculusDriveStateAtTime35(profile, 4, 30, 6, t);
    const after = calculusDriveStateAtTime35(profile, 4, 30, 6, t + eps);

    const numericalDWdt = (after.workJ - before.workJ) / (2 * eps);
    assert.ok(
      Math.abs(numericalDWdt - mid.pInstW) < 1e-2,
      `Profile ${profile}: dW/dt=${numericalDWdt} vs P_inst=${mid.pInstW}`,
    );
  }

  // Constant force from rest: P_inst(T) = 2 * P_avg
  const evConstF = evaluatePower35({
    ...DEFAULT_POWER35_PARAMS,
    mode: 'calculus_drive',
    driveProfile: 'const_force',
    driveTotalTimeS: 6,
    driveTimeProbeS: 6,
  });
  assert.ok(Math.abs(evConstF.drive.ratioInstToAvg - 2) < 1e-5);
});

test('3.5.A.1 & 3.5.A.5: Hill cruise splits power cleanly and scales aerodynamic drag power cubically (2^3 = 8x)', () => {
  const ev = evaluatePower35({
    ...DEFAULT_POWER35_PARAMS,
    mode: 'hill_cruise',
    hillMassKg: 1200,
    hillGradeDeg: 10,
    hillSpeedMs: 15,
    hillDragCoeff: 0.4,
    hillRollMu: 0.02,
    hillAccelMs2: 0.5,
  });
  const sumW = ev.hill.pGravW + ev.hill.pRollW + ev.hill.pDragW + ev.hill.pAccelW;
  assert.ok(Math.abs(sumW - ev.hill.pEngineTotalW) < 1e-5);

  const dragRatio = ev.hill.pDragDoubleSpeedKw / (ev.hill.pDragW / 1000);
  assert.ok(Math.abs(dragRatio - 8) < 1e-5, `Expected 8x drag power, got ${dragRatio}`);
});

test('All 4 Topic 3.5 modes build finite 1.A charts, 2.B calculations, and 2.C comparisons', () => {
  const modes: Power35Mode[] = ['winch_hoist', 'angled_tractor', 'calculus_drive', 'hill_cruise'];
  for (const mode of modes) {
    const p = { ...DEFAULT_POWER35_PARAMS, mode };
    const ev = evaluatePower35(p);
    assert.ok(ev.keyInsight.length > 20);

    for (const metric of ['power', 'work', 'sweep'] as const) {
      const series = buildChartSeries35(p, metric);
      assert.ok(series.points.length > 20);
      assert.ok(Number.isFinite(series.yMin) && Number.isFinite(series.yMax));
      assert.ok(series.yMax > series.yMin);
      for (const pt of series.points) {
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y1));
      }
    }

    const steps = buildCalcSteps35(p, ev);
    assert.equal(steps.length, 3);
    const cmp = buildComparisonRows35(p, ev);
    assert.equal(cmp.rows.length, 4);
  }
});
