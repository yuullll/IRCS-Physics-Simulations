import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MAG122_PARAMS,
  DERIVATIONS_122,
  ELEMENTARY_E,
  EXPERIMENTS_122,
  MU0_OVER_4PI,
  PROTON_MASS,
  SKILL_122_QUESTIONS,
  computeMag122State,
} from './mag-12-2';

test('LO 12.2.A: Moving charge B-field is perpendicular to v and r, scales as v/r², peaks at φ = 90°, and vanishes on axis', () => {
  const perp = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'moving_charge_field',
    sourceChargeMicroC: 5.0,
    sourceSpeedKmS: 400,
    probeDistM: 0.2,
    probeAngleDeg: 90,
  });
  // Expected: 1e-7 * (5e-6 * 4e5) / 0.04 = 5e-6 T = 5.0 µT along +z
  assert.ok(Math.abs(perp.movingCharge.bMagMicroT - 5.0) < 1e-9);
  assert.ok(perp.movingCharge.bVecT.z > 0);
  assert.ok(Math.abs(perp.movingCharge.dotBV) < 1e-18);
  assert.ok(Math.abs(perp.movingCharge.dotBR) < 1e-18);

  // Doubling distance quarters B
  const far = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'moving_charge_field',
    sourceChargeMicroC: 5.0,
    sourceSpeedKmS: 400,
    probeDistM: 0.4,
    probeAngleDeg: 90,
  });
  assert.ok(Math.abs(far.movingCharge.bMagMicroT - 1.25) < 1e-9);

  // On velocity axis (phi = 0° or 180°): B = 0
  const axis = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'moving_charge_field',
    probeAngleDeg: 0,
  });
  assert.ok(axis.movingCharge.bMagMicroT < 1e-12);

  // Negative charge reverses B direction (-z)
  const neg = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'moving_charge_field',
    sourceChargeMicroC: -5.0,
    probeAngleDeg: 90,
  });
  assert.ok(neg.movingCharge.bVecT.z < 0);
});

test('EK 12.2.B.1: Lorentz force does zero work; alpha has 2× proton radius & period; opposite charges curve oppositely', () => {
  const orb = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'lorentz_orbit',
    particleA: 'proton',
    particleB: 'alpha',
    orbitSpeed10e5MS: 20,
    orbitFieldT: 0.2,
    orbitPitchDeg: 90,
    bFieldDirection: 'into',
  });
  const expectedRp = (PROTON_MASS * 20e5) / (ELEMENTARY_E * 0.2);
  assert.ok(orb.orbit.primary.radiusM !== null);
  assert.ok(Math.abs(orb.orbit.primary.radiusM - expectedRp) < 1e-9);
  assert.equal(orb.orbit.primary.magneticPowerW, 0);
  // Alpha (m=4mp, q=2e) -> m/q = 2 * (mp/e) -> exact 2x radius and 2x period!
  assert.ok(orb.orbit.radiusRatioBtoA && Math.abs(orb.orbit.radiusRatioBtoA - 2.0) < 1e-9);
  assert.ok(orb.orbit.periodRatioBtoA && Math.abs(orb.orbit.periodRatioBtoA - 2.0) < 1e-9);

  // Proton vs H- ion curve in opposite senses with identical radius
  const opp = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'lorentz_orbit',
    particleA: 'proton',
    particleB: 'neg_hydride',
    orbitPitchDeg: 90,
  });
  assert.notEqual(opp.orbit.primary.rotationSense, opp.orbit.secondary.rotationSense);
  assert.ok(opp.orbit.radiusRatioBtoA && Math.abs(opp.orbit.radiusRatioBtoA - 1.0) < 1e-9);
});

test('EK 12.2.B.2: Crossed E & B velocity selector passes v = E/B straight through for BOTH +q and −q', () => {
  const posPass = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'crossed_eb_selector',
    selectorEFieldKVm: 200,
    selectorBFieldT: 0.1,
    selectorLaunchSpeed10e5MS: 20, // 2.0e6 m/s === E/B
    selectorChargeSign: 1,
  });
  const negPass = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'crossed_eb_selector',
    selectorEFieldKVm: 200,
    selectorBFieldT: 0.1,
    selectorLaunchSpeed10e5MS: 20,
    selectorChargeSign: -1,
  });

  assert.equal(posPass.crossedEB.passesSlit, true);
  assert.equal(posPass.crossedEB.deflectionVerdict, 'straight');
  assert.ok(Math.abs(posPass.crossedEB.fNetYN) < 1e-24);

  assert.equal(negPass.crossedEB.passesSlit, true);
  assert.equal(negPass.crossedEB.deflectionVerdict, 'straight');
  assert.ok(Math.abs(negPass.crossedEB.fNetYN) < 1e-24);

  // Faster than E/B deflects toward F_B (+y for +q)
  const fast = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'crossed_eb_selector',
    selectorEFieldKVm: 200,
    selectorBFieldT: 0.1,
    selectorLaunchSpeed10e5MS: 32,
    selectorChargeSign: 1,
  });
  assert.equal(fast.crossedEB.deflectionVerdict, 'up');
  assert.equal(fast.crossedEB.passesSlit, false);
});

test('EK 12.2.B.3: Hall voltage ΔV_H = ± I B_⊥ / (n |q| t) flips sign between n-type and p-type, is width-invariant, and vanishes when B ∥ I', () => {
  const nSi = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'hall_effect',
    hallMaterial: 'n_silicon',
    hallCurrentA: 2.0,
    hallBFieldT: 0.8,
    hallFieldAngleDeg: 90,
    hallWidthMm: 10,
    hallThicknessMm: 1.0,
  });
  const pSi = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'hall_effect',
    hallMaterial: 'p_silicon',
    hallCurrentA: 2.0,
    hallBFieldT: 0.8,
    hallFieldAngleDeg: 90,
    hallWidthMm: 10,
    hallThicknessMm: 1.0,
  });
  const wideNSi = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'hall_effect',
    hallMaterial: 'n_silicon',
    hallCurrentA: 2.0,
    hallBFieldT: 0.8,
    hallFieldAngleDeg: 90,
    hallWidthMm: 20, // double width!
    hallThicknessMm: 1.0,
  });
  const parallelB = computeMag122State({
    ...DEFAULT_MAG122_PARAMS,
    mode: 'hall_effect',
    hallMaterial: 'n_silicon',
    hallFieldAngleDeg: 0,
  });

  const expectedMag = (2.0 * 0.8) / (2.0e21 * ELEMENTARY_E * 1e-3);
  assert.ok(nSi.hall.deltaVHallVolts < 0);
  assert.ok(pSi.hall.deltaVHallVolts > 0);
  assert.ok(Math.abs(Math.abs(nSi.hall.deltaVHallVolts) - expectedMag) < 1e-12);
  assert.ok(Math.abs(nSi.hall.deltaVHallVolts + pSi.hall.deltaVHallVolts) < 1e-12);
  // Width cancels!
  assert.ok(Math.abs(wideNSi.hall.deltaVHallVolts - nSi.hall.deltaVHallVolts) < 1e-12);
  // Parallel B -> zero Hall voltage!
  assert.ok(Math.abs(parallelB.hall.deltaVHallVolts) < 1e-15);

  // Sanity check constants & pedagogy banks
  assert.equal(MU0_OVER_4PI, 1e-7);
  assert.equal(Object.keys(DERIVATIONS_122).length, 4);
  assert.equal(Object.keys(EXPERIMENTS_122).length, 2);
  assert.equal(SKILL_122_QUESTIONS.length, 6);
});
