import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INERTIA54_PARAMS,
  buildSkill1BGraph,
  buildSkill2ADerivation,
  buildSkill2CComparison,
  buildSkill3AExperiment,
  buildSkill3BClaims,
  computeCoaxialRings,
  computeDiscreteSystem,
  computeInertia54State,
  computeParallelAxis,
  computeRodIntegral,
} from './rotational-inertia-5-4';

test('EK 5.4.A.2-3: discrete rigid system computes sum(m_i r_i^2) and quadruples when radii double', () => {
  const base = computeDiscreteSystem({
    ...DEFAULT_INERTIA54_PARAMS,
    masses: [
      { id: 'm1', label: 'm1', color: '#38bdf8', massKg: 1.5, radiusM: 0.5, angleDeg: 0 },
      { id: 'm2', label: 'm2', color: '#34d399', massKg: 2.0, radiusM: 0.8, angleDeg: 120 },
      { id: 'm3', label: 'm3', color: '#fbbf24', massKg: 2.5, radiusM: 0.6, angleDeg: 240 },
    ],
  });
  const expected = 1.5 * 0.25 + 2.0 * 0.64 + 2.5 * 0.36;
  assert.ok(Math.abs(base.totalInertiaKgM2 - expected) < 1e-9);

  const doubled = computeDiscreteSystem({
    ...DEFAULT_INERTIA54_PARAMS,
    masses: [
      { id: 'm1', label: 'm1', color: '#38bdf8', massKg: 1.5, radiusM: 1.0, angleDeg: 0 },
      { id: 'm2', label: 'm2', color: '#34d399', massKg: 2.0, radiusM: 1.6, angleDeg: 120 },
      { id: 'm3', label: 'm3', color: '#fbbf24', massKg: 2.5, radiusM: 1.2, angleDeg: 240 },
    ],
  });
  assert.ok(Math.abs(doubled.totalInertiaKgM2 / base.totalInertiaKgM2 - 4.0) < 1e-9);
});

test('EK 5.4.A.4: uniform thin rod integral matches (1/12)ML^2 at center and (1/3)ML^2 at end', () => {
  const M = 3.0;
  const L = 2.0;
  const center = computeRodIntegral({
    ...DEFAULT_INERTIA54_PARAMS,
    rodMassKg: M,
    rodLengthM: L,
    rodAxisFraction: 0.5,
    rodDensityProfile: 'uniform',
    rodSlicesN: 36,
  });
  const end = computeRodIntegral({
    ...DEFAULT_INERTIA54_PARAMS,
    rodMassKg: M,
    rodLengthM: L,
    rodAxisFraction: 0.0,
    rodDensityProfile: 'uniform',
    rodSlicesN: 36,
  });

  assert.ok(Math.abs(center.exactInertiaKgM2 - (1 / 12) * M * L * L) < 1e-9);
  assert.ok(Math.abs(end.exactInertiaKgM2 - (1 / 3) * M * L * L) < 1e-9);
  assert.ok(Math.abs(end.exactInertiaKgM2 / center.exactInertiaKgM2 - 4.0) < 1e-9);
});

test('EK 5.4.A.4 & 5.4.B.2: nonuniform rod integrals match exact I_cm + M(x0 - x_cm)^2 and Riemann converges', () => {
  const profiles = ['linear', 'quadratic', 'edge_heavy'] as const;
  for (const profile of profiles) {
    const coarse = computeRodIntegral({
      ...DEFAULT_INERTIA54_PARAMS,
      rodMassKg: 4.0,
      rodLengthM: 2.5,
      rodAxisFraction: 0.25,
      rodDensityProfile: profile,
      rodSlicesN: 8,
    });
    const fine = computeRodIntegral({
      ...DEFAULT_INERTIA54_PARAMS,
      rodMassKg: 4.0,
      rodLengthM: 2.5,
      rodAxisFraction: 0.25,
      rodDensityProfile: profile,
      rodSlicesN: 40,
    });

    assert.ok(
      Math.abs(fine.exactInertiaKgM2 - (fine.icmKgM2 + fine.parallelShiftKgM2)) < 1e-9,
      `${profile} exact integral should equal I_cm + Md^2`,
    );
    assert.ok(
      fine.riemannErrorPercent < coarse.riemannErrorPercent,
      `${profile} finer Riemann slices should decrease error`,
    );
    assert.ok(fine.riemannErrorPercent < 1.0, `${profile} N=40 error should be < 1%`);
  }

  // Verify linear rod lambda = alpha * x: I_left = (1/2)ML^2, I_right = (1/6)ML^2
  const M = 6.0;
  const L = 2.0;
  const left = computeRodIntegral({
    ...DEFAULT_INERTIA54_PARAMS,
    rodMassKg: M,
    rodLengthM: L,
    rodAxisFraction: 0,
    rodDensityProfile: 'linear',
  });
  const right = computeRodIntegral({
    ...DEFAULT_INERTIA54_PARAMS,
    rodMassKg: M,
    rodLengthM: L,
    rodAxisFraction: 1,
    rodDensityProfile: 'linear',
  });
  assert.ok(Math.abs(left.exactInertiaKgM2 - 0.5 * M * L * L) < 1e-9);
  assert.ok(Math.abs(right.exactInertiaKgM2 - (1 / 6) * M * L * L) < 1e-9);
  assert.ok(right.exactInertiaKgM2 < left.exactInertiaKgM2);
});

test('EK 5.4.A.4 & Boundary: coaxial annulus formula matches 0.5*M*(R1^2 + R2^2) and limits to disk & hoop', () => {
  const M = 4.0;
  const R1 = 0.6;
  const R2 = 1.2;
  const ann = computeCoaxialRings({
    ...DEFAULT_INERTIA54_PARAMS,
    ringTotalMassKg: M,
    ringInnerRadiusM: R1,
    ringOuterRadiusM: R2,
    ringDensityExponent: 0,
    ringSlicesN: 24,
  });

  const expectedAnnulus = 0.5 * M * (R1 * R1 + R2 * R2);
  assert.ok(Math.abs(ann.annulusInertiaKgM2 - expectedAnnulus) < 1e-9);
  assert.ok(Math.abs(ann.hoopInertiaKgM2 - M * R2 * R2) < 1e-9);
  assert.ok(Math.abs(ann.diskInertiaKgM2 - 0.5 * M * R2 * R2) < 1e-9);
  assert.ok(Math.abs(ann.diskToHoopAccelRatio - 2.0) < 1e-9);

  // Solid disk limit R1 = 0
  const diskLimit = computeCoaxialRings({
    ...DEFAULT_INERTIA54_PARAMS,
    ringTotalMassKg: M,
    ringInnerRadiusM: 0,
    ringOuterRadiusM: R2,
    ringDensityExponent: 0,
  });
  assert.ok(Math.abs(diskLimit.annulusInertiaKgM2 - 0.5 * M * R2 * R2) < 1e-9);

  // Near-hoop limit R1 -> R2
  const hoopLimit = computeCoaxialRings({
    ...DEFAULT_INERTIA54_PARAMS,
    ringTotalMassKg: M,
    ringInnerRadiusM: R2 - 0.001,
    ringOuterRadiusM: R2,
    ringDensityExponent: 0,
  });
  assert.ok(Math.abs(hoopLimit.annulusInertiaKgM2 - M * R2 * R2) < 0.01);
});

test('EK 5.4.B.1-2: parallel axis theorem achieves global minimum at d = 0 and symmetric Md^2 growth', () => {
  const atCm = computeParallelAxis({
    ...DEFAULT_INERTIA54_PARAMS,
    parallelShape: 'disk',
    parallelMassKg: 4.0,
    parallelDimM: 2.0,
    parallelOffsetDM: 0,
  });
  const posShift = computeParallelAxis({
    ...DEFAULT_INERTIA54_PARAMS,
    parallelShape: 'disk',
    parallelMassKg: 4.0,
    parallelDimM: 2.0,
    parallelOffsetDM: 0.8,
  });
  const negShift = computeParallelAxis({
    ...DEFAULT_INERTIA54_PARAMS,
    parallelShape: 'disk',
    parallelMassKg: 4.0,
    parallelDimM: 2.0,
    parallelOffsetDM: -0.8,
  });

  assert.equal(atCm.isAtMinimum, true);
  assert.equal(posShift.isAtMinimum, false);
  assert.ok(Math.abs(posShift.iParallelKgM2 - (atCm.icmKgM2 + 4.0 * 0.64)) < 1e-9);
  assert.ok(Math.abs(posShift.iParallelKgM2 - negShift.iParallelKgM2) < 1e-9);
  assert.ok(atCm.iParallelKgM2 < posShift.iParallelKgM2);
});

test('AP CED Suggested Skills (1.B, 2.A, 2.C, 3.A, 3.B) return well-formed payloads across all 4 modes', () => {
  const modes = ['discrete_system', 'rod_integral', 'coaxial_rings', 'parallel_axis'] as const;
  for (const mode of modes) {
    const params = { ...DEFAULT_INERTIA54_PARAMS, mode };
    const result = computeInertia54State(params);
    const g = buildSkill1BGraph(params, result);
    const d = buildSkill2ADerivation(params, result);
    const c = buildSkill2CComparison(params, result);
    const e = buildSkill3AExperiment(params, result);

    assert.ok(g.curve.length >= 20, `${mode} 1.B graph needs curve points`);
    assert.ok(g.plottedPoints.length >= 1, `${mode} 1.B graph needs plotted points`);
    assert.ok(d.steps.length >= 3, `${mode} 2.A derivation needs steps`);
    assert.ok(c.rows.length >= 3, `${mode} 2.C comparison needs rows`);
    assert.ok(e.steps.length === 3, `${mode} 3.A experiment needs 3 steps`);
    assert.ok(e.checkQuestion.options.some((o) => o.isCorrect));
  }

  const claims = buildSkill3BClaims();
  assert.equal(claims.length, 4);
  assert.ok(claims.some((c) => c.verdict === 'refuted'));
  assert.ok(claims.some((c) => c.verdict === 'supported'));
});
