import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POTENTIAL_33_PARAMS,
  G_ACCEL_33,
  G_UNIVERSAL,
  PAIR_MASS_UNIT_KG,
  PotentialCurveId,
  buildChartSeries33,
  evaluatePotential33,
  evaluatePotentialCurve33,
  findTurningPoints33,
  getEquilibriumPoints33,
  stepParticleInWell33,
} from './potential-energy-3-3';

test('3.3.A.5: Analytical F_x = -dU/dx matches central finite difference across all 4 U(x) curves', () => {
  const curves: PotentialCurveId[] = ['double_well', 'harmonic', 'barrier_well', 'gaussian_hill'];
  const xs = [-2.3, -1.1, -0.2, 0.7, 1.8, 2.4];
  const eps = 1e-5;

  for (const curveId of curves) {
    for (const x of xs) {
      const exact = evaluatePotentialCurve33(curveId, x, 1.9, 2.5);
      const uPlus = evaluatePotentialCurve33(curveId, x + eps, 1.9, 2.5).uJ;
      const uMinus = evaluatePotentialCurve33(curveId, x - eps, 1.9, 2.5).uJ;
      const numericalForce = -(uPlus - uMinus) / (2 * eps);

      assert.ok(
        Math.abs(exact.forceXN - numericalForce) < 1e-5,
        `${curveId} at x=${x}: exact F_x=${exact.forceXN} vs numerical=${numericalForce}`,
      );
    }
  }
});

test('3.3.A.6: Equilibrium points classify local minima as stable (restoring) and local maxima as unstable (runaway)', () => {
  const doubleWellEq = getEquilibriumPoints33('double_well', 2.0, 0);
  assert.equal(doubleWellEq.length, 3);
  assert.equal(doubleWellEq[0].xM, -2.0);
  assert.equal(doubleWellEq[0].kind, 'stable');
  assert.equal(doubleWellEq[1].xM, 0.0);
  assert.equal(doubleWellEq[1].kind, 'unstable');
  assert.equal(doubleWellEq[2].xM, 2.0);
  assert.equal(doubleWellEq[2].kind, 'stable');

  // Small +dx nudge from stable equilibrium x=+2 produces negative (restoring) force
  const fRightOfStable = evaluatePotentialCurve33('double_well', 2.0 + 0.1, 2.0, 0).forceXN;
  assert.ok(fRightOfStable < 0, 'Force to the right of stable minimum must point left (restoring)');

  // Small +dx nudge from unstable equilibrium x=0 produces positive (runaway) force
  const fRightOfUnstable = evaluatePotentialCurve33('double_well', 0.0 + 0.1, 2.0, 0).forceXN;
  assert.ok(fRightOfUnstable > 0, 'Force to the right of unstable maximum must point right (away)');
});

test('3.3.A.3 & 3.3.A.7.i/iii: Shifting reference zero y_ref changes U_g but keeps Delta U_g = mg Delta y invariant; U_s is symmetric >= 0', () => {
  const evFloor = evaluatePotential33({
    ...DEFAULT_POTENTIAL_33_PARAMS,
    mode: 'spring_gravity_ref',
    refMassKg: 3.0,
    springK: 60.0,
    heightStartM: 1.0,
    heightCurrentM: 3.5,
    refZeroYM: 0.0,
    springDeltaXM: 0.6,
    systemIncludesFields: true,
  });

  const evCeiling = evaluatePotential33({
    ...DEFAULT_POTENTIAL_33_PARAMS,
    mode: 'spring_gravity_ref',
    refMassKg: 3.0,
    springK: 60.0,
    heightStartM: 1.0,
    heightCurrentM: 3.5,
    refZeroYM: 5.0,
    springDeltaXM: -0.6,
    systemIncludesFields: true,
  });

  // U_g changes sign when datum moves above block
  assert.ok(evFloor.springRef.ugCurrentJ > 0);
  assert.ok(evCeiling.springRef.ugCurrentJ < 0);

  // Delta U_g = mg Delta y is strictly invariant
  const expectedDeltaUg = 3.0 * G_ACCEL_33 * (3.5 - 1.0);
  assert.ok(Math.abs(evFloor.springRef.deltaUgJ - expectedDeltaUg) < 1e-9);
  assert.ok(Math.abs(evCeiling.springRef.deltaUgJ - expectedDeltaUg) < 1e-9);

  // Spring U_s = 1/2 k (Delta x)^2 is identical for stretch (+0.6) and compression (-0.6)
  assert.ok(Math.abs(evFloor.springRef.usJ - 0.5 * 60 * 0.36) < 1e-9);
  assert.ok(Math.abs(evFloor.springRef.usJ - evCeiling.springRef.usJ) < 1e-9);

  // 3.3.A.1: Single-object system has zero potential energy
  const evSingle = evaluatePotential33({
    ...DEFAULT_POTENTIAL_33_PARAMS,
    mode: 'spring_gravity_ref',
    systemIncludesFields: false,
  });
  assert.equal(evSingle.springRef.effectiveSystemUJ, 0);
  assert.equal(evSingle.springRef.systemHasPotentialEnergy, false);
});

test('3.3.A.7.ii–iii: Universal gravity U_g = -GMm/r matches mgh near surface and has exact (h/R)*100% error', () => {
  const evNear = evaluatePotential33({
    ...DEFAULT_POTENTIAL_33_PARAMS,
    mode: 'universal_gravity',
    altitudeRatio: 0.01,
  });
  assert.ok(evNear.universal.uSurfaceMJ < 0);
  assert.ok(evNear.universal.uCurrentMJ > evNear.universal.uSurfaceMJ);
  assert.ok(Math.abs(evNear.universal.percentError - 1.0) < 1e-6);
  assert.equal(evNear.universal.nearSurfaceAccurate, true);

  const evHigh = evaluatePotential33({
    ...DEFAULT_POTENTIAL_33_PARAMS,
    mode: 'universal_gravity',
    altitudeRatio: 1.0, // r = 2R
  });
  // At r = 2R, U_exact(2R) = 1/2 U(R), so Delta U_exact = 0.5 * mgh -> mgh overestimates by 100%
  assert.ok(Math.abs(evHigh.universal.percentError - 100.0) < 1e-6);
  assert.equal(evHigh.universal.nearSurfaceAccurate, false);
});

test('3.3.A.8: 3-body system total potential energy equals exact scalar sum of the 3 unique pairs', () => {
  const ev = evaluatePotential33({
    ...DEFAULT_POTENTIAL_33_PARAMS,
    mode: 'multi_body_pairs',
    pairM1: 4.0,
    pairM2: 6.0,
    pairM3: 5.0,
    pairBaseM: 6.0,
    pairApexXM: 0.0,
    pairApexYM: 4.0, // r13 = r23 = sqrt(3^2 + 4^2) = 5.0 m exact!
  });

  assert.ok(Math.abs(ev.pairs.r12M - 6.0) < 1e-9);
  assert.ok(Math.abs(ev.pairs.r13M - 5.0) < 1e-9);
  assert.ok(Math.abs(ev.pairs.r23M - 5.0) < 1e-9);

  const expectedU12 = -(G_UNIVERSAL * 4 * 6 * PAIR_MASS_UNIT_KG * PAIR_MASS_UNIT_KG) / 6.0;
  const expectedU13 = -(G_UNIVERSAL * 4 * 5 * PAIR_MASS_UNIT_KG * PAIR_MASS_UNIT_KG) / 5.0;
  const expectedU23 = -(G_UNIVERSAL * 6 * 5 * PAIR_MASS_UNIT_KG * PAIR_MASS_UNIT_KG) / 5.0;
  const expectedTotal = expectedU12 + expectedU13 + expectedU23;

  assert.ok(Math.abs(ev.pairs.u12J - expectedU12) < 1e-9);
  assert.ok(Math.abs(ev.pairs.u13J - expectedU13) < 1e-9);
  assert.ok(Math.abs(ev.pairs.u23J - expectedU23) < 1e-9);
  assert.ok(Math.abs(ev.pairs.uTotalJ - expectedTotal) < 1e-9);
  assert.equal(ev.pairs.pairCount, 3);
});

test('Symplectic Velocity-Verlet dynamics in 1D potential well strictly conserve mechanical energy E = K + U', () => {
  let state = {
    ...DEFAULT_POTENTIAL_33_PARAMS,
    mode: 'energy_well' as const,
    curveId: 'double_well' as const,
    wellScale: 1.5,
    particleMassKg: 1.2,
    particleXM: 1.3,
    particleVxMs: 1.6,
  };
  const initialE = evaluatePotential33(state).well.mechEnergyJ;

  for (let i = 0; i < 120; i++) {
    const next = stepParticleInWell33(state, 0.016);
    state = { ...state, particleXM: next.xM, particleVxMs: next.vxMs, mechEnergyJ: next.mechEnergyJ };
  }

  assert.ok(
    Math.abs(state.mechEnergyJ - initialE) < 0.03,
    `Energy drift too large: initial=${initialE}, final=${state.mechEnergyJ}`,
  );

  // Turning points exist for bounded double-well oscillation
  const tps = findTurningPoints33('double_well', 1.5, 0, initialE);
  assert.ok(tps.length >= 2, `Expected >= 2 turning points, got ${tps.length}`);
});

test('All 4 modes produce finite SVG chart series across primary, secondary, and energy tabs', () => {
  const modes = ['energy_well', 'spring_gravity_ref', 'universal_gravity', 'multi_body_pairs'] as const;
  const subs = ['primary', 'secondary', 'energy'] as const;

  for (const mode of modes) {
    for (const sub of subs) {
      const series = buildChartSeries33({ ...DEFAULT_POTENTIAL_33_PARAMS, mode }, sub);
      assert.ok(series.points.length >= 40);
      assert.ok(Number.isFinite(series.currentPoint.x));
      assert.ok(Number.isFinite(series.currentPoint.y));
      assert.ok(series.yMax > series.yMin);
      for (const pt of series.points) {
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
      }
    }
  }
});
