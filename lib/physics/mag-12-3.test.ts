import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MAG123_PARAMS,
  DERIVATIONS_123,
  MU0,
  SKILL_123_QUESTIONS,
  computeMag123State,
} from './mag-12-3';

test('EK 12.3.A.1–2 & Boundary #1: Straight wire bisector Riemann sum converges to exact Biot-Savart and dB is purely tangential', () => {
  const st = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'straight_bisector',
    currentA: 10,
    wireLengthM: 2.0,
    bisectorDistAM: 0.25,
    riemannSegments: 40,
  });
  const halfL = 1.0;
  const a = 0.25;
  const expectedT = ((MU0 * 10) / (2 * Math.PI * a)) * (halfL / Math.sqrt(halfL * halfL + a * a));
  assert.ok(Math.abs(st.straight.bExactMicroT - expectedT * 1e6) < 1e-9);
  assert.ok(st.straight.riemannErrorPct < 0.2);

  // Tangential orthogonality check (EK 12.3.A.2): dB · dℓ === 0 and dB · r === 0
  assert.ok(Math.abs(st.straight.dotDbDl) < 1e-18);
  assert.ok(Math.abs(st.straight.dotDbR) < 1e-18);
  assert.equal(st.straight.sampleDbMicroT.x, 0);
  assert.equal(st.straight.sampleDbMicroT.y, 0);
});

test('EK 12.3.A.3 & Boundary #3: Circular loop center equals μ₀I/(2R), quarter-arc equals μ₀I/(8R), radial leads contribute 0', () => {
  const fullLoop = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'circular_arc_center',
    arcGeometry: 'single_arc',
    currentA: 12,
    arcRadius1M: 0.2,
    arcAngleDeg: 360,
  });
  const expectedLoopMicroT = ((MU0 * 12) / (2 * 0.2)) * 1e6;
  assert.ok(Math.abs(fullLoop.arc.bNetMicroT - expectedLoopMicroT) < 1e-9);
  assert.equal(fullLoop.arc.bStraightLeadsMicroT, 0);

  const quarter = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'circular_arc_center',
    arcGeometry: 'single_arc',
    currentA: 12,
    arcRadius1M: 0.2,
    arcAngleDeg: 90,
  });
  assert.ok(Math.abs(quarter.arc.bNetMicroT - expectedLoopMicroT * 0.25) < 1e-9);

  // Concentric hairpin: B = (mu0 I theta / 4pi)(1/R1 - 1/R2)
  const hairpin = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'circular_arc_center',
    arcGeometry: 'concentric_hairpin',
    currentA: 10,
    arcRadius1M: 0.2,
    arcRadius2M: 0.4,
    arcAngleDeg: 180,
  });
  const expHairpin = ((MU0 * 10 * Math.PI) / (4 * Math.PI)) * (1 / 0.2 - 1 / 0.4) * 1e6;
  assert.ok(Math.abs(hairpin.arc.bNetMicroT - expHairpin) < 1e-9);
});

test('Boundary #2: Circular loop central axis matches μ₀ N I R² / [2(R²+x²)^(3/2)], Riemann matches exact, and twin radial dB cancels identically', () => {
  const ax = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'loop_axial_field',
    currentA: 8,
    loopRadiusM: 0.3,
    axialPosXM: 0.4,
    loopTurnsN: 3,
    riemannSegments: 32,
  });
  const expT = (MU0 * 3 * 8 * 0.09) / (2 * Math.pow(0.09 + 0.16, 1.5));
  assert.ok(Math.abs(ax.axial.bExactAxialMicroT - expT * 1e6) < 1e-9);
  assert.ok(ax.axial.riemannErrorPct < 1e-9); // Symmetry makes uniform-angle Riemann sum exact on axis!
  assert.ok(Math.abs(ax.axial.twinRadialSumMicroT) < 1e-12);

  // At x = 0 reduces to center-of-loop formula
  const atCenter = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'loop_axial_field',
    axialPosXM: 0,
  });
  assert.ok(Math.abs(atCenter.axial.bExactAxialMicroT - atCenter.axial.bCenterMicroT) < 1e-9);
});

test('LO 12.3.B: Semicircular wire force integral equals straight diameter I(2R)B; parallel wires obey μ₀ I₁ I₂ / (2π d)', () => {
  const semi = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'wire_force_integral',
    forceScenario: 'semicircle_in_b',
    currentA: 10,
    extFieldBT: 0.5,
    forceWireLengthM: 0.8, // 2R = 0.8 m
    riemannSegments: 48,
  });
  // Exact: I * (2R) * B = 10 * 0.8 * 0.5 = 4.0 N
  assert.ok(Math.abs(semi.wireForce.fNetExactN - 4.0) < 1e-9);
  assert.ok(semi.wireForce.riemannErrorPct < 0.1);
  assert.equal(semi.wireForce.straightEquivalentN, semi.wireForce.fNetExactN);
  assert.equal(semi.wireForce.closedLoopNetForceN, 0);

  // Parallel wires: F/L = mu0 * I1 * I2 / (2pi d)
  const par = computeMag123State({
    ...DEFAULT_MAG123_PARAMS,
    mode: 'wire_force_integral',
    forceScenario: 'parallel_wires',
    currentA: 5,
    secondCurrentA: 10,
    parallelDistDM: 0.1,
    parallelSameDir: true,
  });
  const expFPerL = (MU0 * 5 * 10) / (2 * Math.PI * 0.1); // 1e-4 N/m
  assert.ok(Math.abs(par.wireForce.forcePerLengthNM - expFPerL) < 1e-12);
  assert.equal(par.wireForce.interactionType, 'attract');

  assert.equal(Object.keys(DERIVATIONS_123).length, 4);
  assert.equal(SKILL_123_QUESTIONS.length, 6);
});
