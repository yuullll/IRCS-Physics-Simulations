import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ORBITS66_PARAMS,
  SKILL_2A_QUESTIONS,
  SKILL_3C_CLAIMS,
  buildSkill2ADerivation,
  buildSkill3CEvidence,
  computeOrbits66State,
  solveKeplerEccentricAnomaly,
} from './orbits-6-6';

test('EK 6.6.A.1 & 6.6.A.3: Circular orbit obeys K = -½ U, E_total = ½ U = -K, and negligible central recoil', () => {
  const res = computeOrbits66State({
    ...DEFAULT_ORBITS66_PARAMS,
    mode: 'circular_orbit_energy',
    centralBody: 'earth',
    satelliteMassKg: 1000,
    circRadiusInR0: 2.0,
  });

  assert.ok(Math.abs(res.circular.ratioKtoNegU - 0.5) < 1e-12);
  assert.ok(Math.abs(res.circular.ratioEtoU - 0.5) < 1e-12);
  assert.ok(Math.abs(res.circular.eTotalGJ + res.circular.kGJ) < 1e-12);
  assert.ok(res.circular.eTotalGJ < 0);
  assert.ok(res.circular.massRatioMtoM < 1e-20);
  assert.ok(
    Math.abs(res.circular.escapeSpeedAtRKmS / res.circular.speedKmS - Math.SQRT2) <
      1e-12,
  );
});

test('EK 6.6.A.2.ii: Elliptical orbit strictly conserves L and E while K and U swap between periapsis and apoapsis', () => {
  const res = computeOrbits66State({
    ...DEFAULT_ORBITS66_PARAMS,
    mode: 'elliptical_conservation',
    ellipPeriapsisInR0: 1.5,
    ellipEccentricity: 0.5, // r_a / r_p = (1.5)/(0.5) = 3
  });

  assert.ok(res.elliptical.lConservationDiff < 1e-6);
  assert.ok(res.elliptical.eConservationDiffGJ < 1e-10);
  assert.ok(Math.abs(res.elliptical.speedRatioVpToVa - 3.0) < 1e-12);
  assert.ok(res.elliptical.kPeriGJ > res.elliptical.kApoGJ * 8.9);
  assert.ok(res.elliptical.uPeriGJ < res.elliptical.uApoGJ);

  // Kepler equation solver accuracy check
  const E = solveKeplerEccentricAnomaly(1.2, 0.5);
  assert.ok(Math.abs(E - 0.5 * Math.sin(E) - 1.2) < 1e-10);
});

test('EK 6.6.A.4: Escape velocity gives E_total = 0 and v_∞ = 0, while higher speed yields positive E and v_∞ > 0', () => {
  const exactEsc = computeOrbits66State({
    ...DEFAULT_ORBITS66_PARAMS,
    mode: 'escape_trajectory',
    launchRadiusInR0: 1.5,
    launchSpeedRatioToCirc: Math.SQRT2,
  });
  assert.equal(exactEsc.escape.conicType, 'parabolic_escape');
  assert.equal(exactEsc.escape.isExactEscape, true);
  assert.equal(exactEsc.escape.eTotalGJ, 0);
  assert.equal(exactEsc.escape.vInfinityKmS, 0);

  const hyper = computeOrbits66State({
    ...DEFAULT_ORBITS66_PARAMS,
    mode: 'escape_trajectory',
    launchRadiusInR0: 1.5,
    launchSpeedRatioToCirc: 2.0,
  });
  assert.equal(hyper.escape.conicType, 'hyperbolic_escape');
  assert.ok(hyper.escape.eTotalGJ > 0);
  // v_inf = sqrt((2 v_c)^2 - 2 v_c^2) = sqrt(2) v_c
  assert.ok(
    Math.abs(hyper.escape.vInfinityKmS - Math.SQRT2 * hyper.escape.vCircKmS) <
      1e-9,
  );
});

test('Hohmann transfer requires positive Δv burns & raises E_total while lowering final circular orbital speed', () => {
  const res = computeOrbits66State({
    ...DEFAULT_ORBITS66_PARAMS,
    mode: 'hohmann_transfer',
    transferR1InR0: 1.5,
    transferR2InR0: 4.5,
  });

  assert.ok(res.transfer.deltaV1KmS > 0);
  assert.ok(res.transfer.deltaV2KmS > 0);
  assert.ok(res.transfer.workTotalNeededGJ > 0);
  assert.ok(res.transfer.eCirc2GJ > res.transfer.eCirc1GJ);
  assert.ok(res.transfer.vCirc2KmS < res.transfer.vCirc1KmS);

  // Verify CED 6.6 suggested skills coverage
  for (const mode of [
    'circular_orbit_energy',
    'elliptical_conservation',
    'escape_trajectory',
    'hohmann_transfer',
  ] as const) {
    const p = { ...DEFAULT_ORBITS66_PARAMS, mode };
    const r = computeOrbits66State(p);
    assert.equal(buildSkill2ADerivation(p, r).steps.length, 3);
    assert.equal(buildSkill3CEvidence(p, r).length, 4);
  }
  assert.equal(SKILL_2A_QUESTIONS.length, 5);
  assert.equal(SKILL_3C_CLAIMS.length, 6);
});
