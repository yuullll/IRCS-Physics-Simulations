import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CURRENT111_PARAMS,
  ELEMENTARY_CHARGE_C,
  buildSkill2ADerivation,
  buildSkill2DChallenges,
  buildSkill3BClaims,
  computeCurrent111State,
  evaluateChargeRate,
  evaluateMicroscopicDrift,
  evaluateNonuniformDensity,
  evaluateScalarJunctionStep,
} from './electric-current-11-1';

test('Mode 1 (EK 11.1.A.1–2): E = ρJ, I = nqv_dA consistency and thermal motion at zero EMF', () => {
  const res = evaluateMicroscopicDrift({
    ...DEFAULT_CURRENT111_PARAMS,
    materialId: 'copper',
    emfV: 2.0,
    wireLengthM: 2.0,
    wireRadiusMm: 1.0,
    carrierSign: 'electrons',
  });

  // E = 2.0 / 2.0 = 1.0 V/m
  assert.ok(Math.abs(res.electricFieldVPerM - 1.0) < 1e-6);
  // E = ρJ exact
  assert.ok(
    Math.abs(res.electricFieldVPerM - res.material.resistivityOhmM * res.currentDensityAPerM2) < 1e-6,
  );
  // I = n q v_d A exact (with electron q = -e and v_d < 0 so I > 0)
  const reconstructedI =
    res.material.carrierDensityM3 *
    (-ELEMENTARY_CHARGE_C) *
    res.driftVelocityMps *
    res.crossSectionAreaM2;
  assert.ok(Math.abs(reconstructedI - res.currentA) < 1e-6);
  assert.ok(res.driftVelocityMps < 0, 'Electrons must drift opposite to +x conventional current');

  // Zero EMF (EK 11.1.A.1.iii): I = 0 and v_d = 0, but thermal speed remains > 0
  const zero = evaluateMicroscopicDrift({
    ...DEFAULT_CURRENT111_PARAMS,
    emfV: 0,
  });
  assert.equal(zero.isZeroCurrent, true);
  assert.equal(zero.currentA, 0);
  assert.equal(zero.driftVelocityMps, 0);
  assert.ok(zero.thermalSpeedMps > 1e4, 'Individual carriers keep nonzero thermal speed at I = 0');
});

test('Mode 2 (EK 11.1.A.1): I(t) = dq/dt matches numerical derivative across all waveforms', () => {
  const waveforms = ['steady_dc', 'rc_decay', 'quadratic_ramp', 'ac_pulse'] as const;
  for (const wf of waveforms) {
    const t0 = 2.0;
    const eps = 1e-4;
    const base = evaluateChargeRate({
      ...DEFAULT_CURRENT111_PARAMS,
      waveformId: wf,
      waveformAmp: 5.0,
      waveformTauS: 1.5,
      probeTimeS: t0,
    });
    const plus = evaluateChargeRate({
      ...DEFAULT_CURRENT111_PARAMS,
      waveformId: wf,
      waveformAmp: 5.0,
      waveformTauS: 1.5,
      probeTimeS: t0 + eps,
    });
    const minus = evaluateChargeRate({
      ...DEFAULT_CURRENT111_PARAMS,
      waveformId: wf,
      waveformAmp: 5.0,
      waveformTauS: 1.5,
      probeTimeS: t0 - eps,
    });
    const numericDqDt = (plus.qAtProbeC - minus.qAtProbeC) / (2 * eps);
    assert.ok(
      Math.abs(numericDqDt - base.iAtProbeA) < 1e-3,
      `dq/dt mismatch for ${wf}: numeric=${numericDqDt} vs analytic=${base.iAtProbeA}`,
    );
  }
});

test('Mode 3 (EK 11.1.A.2–3): Cylindrical flux integrals I_tot = ∫ J(r)·dA match exact factors', () => {
  const j0 = 2.0; // MA/m² = A/mm²
  const R = 2.0; // mm
  const uniformRef = j0 * Math.PI * R * R;

  const uniform = evaluateNonuniformDensity({
    ...DEFAULT_CURRENT111_PARAMS,
    densityProfile: 'uniform',
    j0MAm2: j0,
    densityRadiusMm: R,
    planeTiltDeg: 0,
  });
  assert.ok(Math.abs(uniform.totalCurrentA - uniformRef) < 1e-4);

  const linear = evaluateNonuniformDensity({
    ...DEFAULT_CURRENT111_PARAMS,
    densityProfile: 'linear_skin',
    j0MAm2: j0,
    densityRadiusMm: R,
    planeTiltDeg: 0,
  });
  assert.ok(Math.abs(linear.totalCurrentA - (2 / 3) * uniformRef) < 1e-4);

  const parabolic = evaluateNonuniformDensity({
    ...DEFAULT_CURRENT111_PARAMS,
    densityProfile: 'parabolic_core',
    j0MAm2: j0,
    densityRadiusMm: R,
    planeTiltDeg: 0,
  });
  assert.ok(Math.abs(parabolic.totalCurrentA - 0.5 * uniformRef) < 1e-4);

  const tilted = evaluateNonuniformDensity({
    ...DEFAULT_CURRENT111_PARAMS,
    densityProfile: 'uniform',
    j0MAm2: j0,
    densityRadiusMm: R,
    planeTiltDeg: 60,
  });
  assert.ok(Math.abs(tilted.totalCurrentA - 0.5 * uniformRef) < 1e-4);

  const hollow = evaluateNonuniformDensity({
    ...DEFAULT_CURRENT111_PARAMS,
    densityProfile: 'hollow_shell',
    j0MAm2: j0,
    densityRadiusMm: R,
    innerRadiusFrac: 0.5,
    planeTiltDeg: 0,
  });
  assert.ok(Math.abs(hollow.totalCurrentA - 0.75 * uniformRef) < 1e-4);
});

test('Mode 4 (EK 11.1.A.4): Scalar junction sum is angle-invariant and series step scales v_d as (R1/R2)²', () => {
  const j90 = evaluateScalarJunctionStep({
    ...DEFAULT_CURRENT111_PARAMS,
    junctionI1A: 3.0,
    junctionI2A: 4.0,
    junctionAngleDeg: 90,
    stepRadius1Mm: 2.0,
    stepRadius2Mm: 1.0,
  });
  const j140 = evaluateScalarJunctionStep({
    ...DEFAULT_CURRENT111_PARAMS,
    junctionI1A: 3.0,
    junctionI2A: 4.0,
    junctionAngleDeg: 140,
  });

  // Scalar sum stays 7.0 A regardless of angle!
  assert.equal(j90.scalarSumA, 7.0);
  assert.equal(j140.scalarSumA, 7.0);
  // Wrong vector sum at 90 deg is 5.0 A
  assert.ok(Math.abs(j90.wrongVectorSumA - 5.0) < 1e-6);
  // Halving radius quadruples J, v_d, and E
  assert.ok(Math.abs(j90.vdRatioVd2ToVd1 - 4.0) < 1e-6);
  assert.ok(Math.abs(j90.jRatioJ2ToJ1 - 4.0) < 1e-6);
});

test('All 4 AP Physics C Topic 11.1 Suggested Skills (1.A, 2.A, 2.D, 3.B) build valid structured data', () => {
  const modes = [
    'microscopic_drift',
    'charge_rate_dqdt',
    'nonuniform_density',
    'scalar_junction_step',
  ] as const;

  for (const mode of modes) {
    const p = { ...DEFAULT_CURRENT111_PARAMS, mode };
    const st = computeCurrent111State(p);
    const d2a = buildSkill2ADerivation(p, st);
    assert.equal(d2a.steps.length, 3);
    assert.ok(d2a.finalEquation.length > 0);
  }

  const challenges = buildSkill2DChallenges();
  assert.equal(challenges.length, 4);
  for (const c of challenges) {
    assert.ok(c.options.some((o) => o.id === c.correctOptionId));
  }

  const claims = buildSkill3BClaims();
  assert.equal(claims.length, 4);
  assert.ok(claims.some((c) => c.isSupported));
  assert.ok(claims.some((c) => !c.isSupported));
});
