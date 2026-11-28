import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONSERVATION_34_PARAMS,
  G_ACCEL_34,
  buildChartSeries34,
  evaluateCoasterAtProgress34,
  evaluateConservation34,
  evaluatePendulumPeg34,
  evaluateSpringLauncher34,
  evaluateSystemBoundary34,
} from './conservation-energy-3-4';

test('3.4.C.2: Frictionless roller coaster strictly conserves E_mech = K + U_g at all track positions', () => {
  const base = {
    ...DEFAULT_CONSERVATION_34_PARAMS,
    mode: 'coaster_track' as const,
    coasterMassKg: 2.5,
    coasterStartHeightM: 4.5,
    coasterInitSpeedMs: 2.0,
    coasterMuK: 0.0,
  };
  const start = evaluateCoasterAtProgress34(base, 0.0);
  const expectedE = 2.5 * G_ACCEL_34 * 4.5 + 0.5 * 2.5 * 4.0;
  assert.ok(Math.abs(start.mechJ - expectedE) < 1e-6);

  for (const prog of [0.15, 0.35, 0.62, 0.85, 1.0]) {
    const pt = evaluateCoasterAtProgress34(base, prog);
    assert.ok(Math.abs(pt.mechJ - expectedE) < 1e-6, `E_mech drifted at p=${prog}`);
    assert.equal(pt.thermalJ, 0);
  }
});

test('3.4.C.1 & Boundary Statement: Rough coaster dissipates E_mech into E_th while K + U_g + E_th stays constant', () => {
  const rough = {
    ...DEFAULT_CONSERVATION_34_PARAMS,
    mode: 'coaster_track' as const,
    coasterMassKg: 2.0,
    coasterStartHeightM: 4.5,
    coasterInitSpeedMs: 3.0,
    coasterMuK: 0.12,
  };
  const p0 = evaluateCoasterAtProgress34(rough, 0.0);
  const pMid = evaluateCoasterAtProgress34(rough, 0.6);

  assert.ok(pMid.thermalJ > 0, 'Thermal dissipation must be positive when mu_k > 0');
  assert.ok(pMid.mechJ < p0.mechJ, 'Mechanical energy must decrease with friction');
  assert.ok(
    Math.abs(pMid.totalJ - p0.totalJ) < 1e-6,
    `Total energy K + U_g + E_th must remain constant: ${pMid.totalJ} vs ${p0.totalJ}`,
  );
});

test('3.4.A.2 & 3.4.B.1-2: Ideal spring launcher converts 1/2 k x^2 completely into mgh_max independent of ramp angle', () => {
  const steep = evaluateSpringLauncher34({
    ...DEFAULT_CONSERVATION_34_PARAMS,
    mode: 'spring_launcher',
    launcherMassKg: 1.5,
    launcherK: 180,
    launcherCompressM: 0.8,
    launcherRampDeg: 45,
    launcherMuK: 0.0,
    launcherProgress: 1.0,
  });

  const gentle = evaluateSpringLauncher34({
    ...DEFAULT_CONSERVATION_34_PARAMS,
    mode: 'spring_launcher',
    launcherMassKg: 1.5,
    launcherK: 180,
    launcherCompressM: 0.8,
    launcherRampDeg: 20,
    launcherMuK: 0.0,
    launcherProgress: 1.0,
  });

  const expectedUs = 0.5 * 180 * 0.64;
  const expectedH = expectedUs / (1.5 * G_ACCEL_34);

  assert.ok(Math.abs(steep.actualMaxHeightM - expectedH) < 1e-6);
  assert.ok(Math.abs(gentle.actualMaxHeightM - expectedH) < 1e-6);
  assert.ok(Math.abs(steep.totalJ - expectedUs) < 1e-6);
});

test('3.4.A.1, 3.4.B.3-4 & 3.4.C.3: System boundary selection satisfies Delta E_sys = W_ext identically while predicting the same speed', () => {
  const shared = {
    ...DEFAULT_CONSERVATION_34_PARAMS,
    mode: 'system_boundary' as const,
    boundaryMassKg: 3.0,
    boundaryRampHeightM: 3.0,
    boundaryRampDeg: 35,
    boundaryMuK: 0.15,
    boundaryExtForceN: 0.0,
    boundaryProgress: 0.8,
  };

  const single = evaluateSystemBoundary34({ ...shared, boundaryChoice: 'block_only' });
  const earth = evaluateSystemBoundary34({ ...shared, boundaryChoice: 'block_earth' });
  const closed = evaluateSystemBoundary34({ ...shared, boundaryChoice: 'block_earth_ramp' });

  // Single object has NO PE (3.4.A.1) and ΔE_sys = W_ext = ΔK
  assert.equal(single.systemHasPotentialEnergy, false);
  assert.ok(Math.abs(single.systemDeltaEJ - single.externalWorkCrossingBoundaryJ) < 1e-6);

  // Block+Earth loses mechanical energy equal to negative friction work
  assert.equal(earth.systemHasPotentialEnergy, true);
  assert.ok(earth.systemDeltaEJ < 0);
  assert.ok(Math.abs(earth.systemDeltaEJ - earth.externalWorkCrossingBoundaryJ) < 1e-6);

  // Block+Earth+Ramp with F_ext=0 has W_ext=0 and ΔE_sys=0 (3.4.B.3)
  assert.equal(closed.systemTotalConserved, true);
  assert.ok(Math.abs(closed.systemDeltaEJ) < 1e-6);

  // All 3 system choices predict the EXACT same physical block speed!
  assert.ok(Math.abs(single.speedMs - earth.speedMs) < 1e-9);
  assert.ok(Math.abs(earth.speedMs - closed.speedMs) < 1e-9);
});

test('3.4.C.2: Stationary peg pendulum reaches identical peak vertical height at a steeper right angle when undamped', () => {
  // Release from 60 deg with peg at d = 0.5 L -> h = L(1 - cos 60) = 0.5 L -> on r = 0.5 L, peak angle must be 90 deg!
  const pegAtRightPeak = evaluatePendulumPeg34({
    ...DEFAULT_CONSERVATION_34_PARAMS,
    mode: 'pendulum_peg',
    pendLengthM: 2.4,
    pendInitAngleDeg: 60,
    pendPegDepthRatio: 0.5,
    pendDamping: 0.0,
    pendPhaseRad: Math.PI,
  });

  assert.equal(pegAtRightPeak.pegEngaged, true);
  assert.ok(Math.abs(pegAtRightPeak.bobHeightAboveLowestM - 1.2) < 1e-6);
  assert.ok(Math.abs(pegAtRightPeak.rightSidePeakAngleDeg - 90.0) < 1e-5);
  assert.ok(Math.abs(pegAtRightPeak.mechJ - pegAtRightPeak.totalJ) < 1e-6);

  // With damping > 0, thermal+sound > 0 and max height decreases while total E stays conserved
  const damped = evaluatePendulumPeg34({
    ...DEFAULT_CONSERVATION_34_PARAMS,
    mode: 'pendulum_peg',
    pendDamping: 0.12,
    pendPhaseRad: Math.PI * 2,
  });
  assert.ok(damped.thermalSoundJ > 0);
  assert.ok(damped.currentMaxHeightM < damped.initialHeightM);
  assert.ok(Math.abs(damped.mechJ + damped.thermalSoundJ - damped.totalJ) < 1e-6);
});

test('All 4 Topic 3.4 modes evaluate cleanly and build finite 1.B chart series', () => {
  const modes = ['coaster_track', 'spring_launcher', 'system_boundary', 'pendulum_peg'] as const;
  const subs = ['energy', 'speed', 'loss'] as const;

  for (const mode of modes) {
    const ev = evaluateConservation34({ ...DEFAULT_CONSERVATION_34_PARAMS, mode });
    assert.ok(ev.headlineInsight.length > 20);
    for (const sub of subs) {
      const series = buildChartSeries34({ ...DEFAULT_CONSERVATION_34_PARAMS, mode }, sub);
      assert.ok(series.points.length >= 35);
      assert.ok(Number.isFinite(series.currentPoint.x) && Number.isFinite(series.currentPoint.y));
      assert.ok(series.yMax > series.yMin);
      for (const pt of series.points) {
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
      }
    }
  }
});
