import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COLLISIONS_44_PARAMS,
  GRAVITY_44,
  MYSTERY_CASES_44,
  buildCalculationSteps44,
  buildCollisionsChart44,
  buildEnergyBarModel44,
  buildScalingRows44,
  evaluateBallisticPendulum,
  evaluateCollisions44,
  evaluateTrackCollision,
} from './elastic-inelastic-4-4';

const approx = (a: number, b: number, eps = 1e-4) => {
  assert.ok(Math.abs(a - b) <= eps, `Expected ${a} ≈ ${b} (|diff|=${Math.abs(a - b)} > ${eps})`);
};

test('EK 4.4.A.1 & 4.4.A.2: Elastic collision conserves K_sys while changing individual K1, K2', () => {
  // Equal mass complete energy transfer
  const eq = evaluateTrackCollision(3.0, 6.0, 3.0, 0.0, 1.0, 2.4);
  approx(eq.kSysI, 54.0);
  approx(eq.kSysF, 54.0);
  approx(eq.deltaKSys, 0.0);
  approx(eq.k1i, 54.0);
  approx(eq.k1f, 0.0);
  approx(eq.k2i, 0.0);
  approx(eq.k2f, 54.0);
  assert.equal(eq.individualKeChanged, true);
  assert.equal(eq.classification, 'elastic');

  // Unequal mass elastic collision: 2 kg at +6 m/s hits 4 kg at 0 m/s
  const uneq = evaluateTrackCollision(2.0, 6.0, 4.0, 0.0, 1.0, 2.4);
  approx(uneq.v1f, -2.0);
  approx(uneq.v2f, 4.0);
  approx(uneq.pSysI, uneq.pSysF);
  approx(uneq.kSysI, 36.0);
  approx(uneq.kSysF, 36.0);
  assert.notEqual(uneq.k1i, uneq.k1f);
  assert.notEqual(uneq.k2i, uneq.k2f);
  assert.equal(uneq.classification, 'elastic');
});

test('Mid-contact elastic collision stores transient spring energy without losing total E', () => {
  const mid = evaluateTrackCollision(2.0, 6.0, 4.0, 0.0, 1.0, 1.4);
  assert.equal(mid.phase, 'contact');
  assert.ok(mid.uSpringNow > 5.0, 'Expected substantial transient spring potential energy during contact');
  approx(mid.kSysNow + mid.uSpringNow + mid.eNcNow, mid.kSysI);
  approx(mid.pSysNow, mid.pSysI);
});

test('EK 4.4.A.3 & 4.4.A.4: Inelastic collision loses exact ΔE_nc = ½ μ (v1i-v2i)² (1 - e²)', () => {
  const m1 = 2.0;
  const m2 = 3.0;
  const v1i = 6.0;
  const v2i = -2.0;
  const e = 0.6;
  const st = evaluateTrackCollision(m1, v1i, m2, v2i, e, 2.5);

  const mu = (m1 * m2) / (m1 + m2);
  const expectedLoss = 0.5 * mu * (v1i - v2i) * (v1i - v2i) * (1 - e * e);

  approx(st.pSysI, st.pSysF);
  assert.ok(st.kSysF < st.kSysI, 'K_sys,f must be strictly less than K_sys,i');
  approx(st.deltaEncFinal, expectedLoss);
  approx(st.kSysF + st.deltaEncFinal, st.kSysI);
  approx(st.thermalJ + st.deformationJ + st.soundJ, st.deltaEncFinal);
  assert.equal(st.classification, 'partially_inelastic');
});

test('EK 4.4.A.5: Perfectly inelastic collision locks v1f = v2f = (m1v1i+m2v2i)/(m1+m2)', () => {
  const st = evaluateTrackCollision(2.0, 6.0, 4.0, 0.0, 0.0, 2.5);
  approx(st.v1f, 2.0);
  approx(st.v2f, 2.0);
  assert.equal(st.isStuckTogether, true);
  assert.equal(st.classification, 'perfectly_inelastic');
  approx(st.kSysI, 36.0);
  approx(st.kSysF, 12.0);
  approx(st.keRetainedFraction, 2.0 / 6.0);
  approx(st.deltaEncFinal, 24.0);
});

test('Ballistic Pendulum: capture obeys EK 4.4.A.5 and swing conserves mechanical energy', () => {
  const m1 = 0.25;
  const m2 = 2.25;
  const v0 = 16.0;
  const L = 1.8;
  const bp = evaluateBallisticPendulum(m1, v0, m2, L, 1.5);

  approx(bp.pBefore, 4.0);
  approx(bp.pAfter, 4.0);
  approx(bp.vAfterCaptureMs, 1.6);
  approx(bp.kBeforeJ, 32.0);
  approx(bp.kAfterCaptureJ, 3.2);
  approx(bp.keRetainedFraction, 0.1);
  approx(bp.deltaEncCaptureJ, 28.8);
  approx(bp.hMaxM, (1.6 * 1.6) / (2 * GRAVITY_44));
  // During swing, K(t) + U_g(t) = K_afterCapture
  approx(bp.kNowJ + bp.uGravNowJ, bp.kAfterCaptureJ, 1e-3);
});

test('Mystery Classifier cases evaluate to their exact expected LO 4.4.A classification', () => {
  for (const mc of MYSTERY_CASES_44) {
    const ev = evaluateCollisions44({
      ...DEFAULT_COLLISIONS_44_PARAMS,
      mode: 'collision_classifier',
      mysteryCaseId: mc.id,
      simTimeS: 2.4,
    });
    assert.equal(
      ev.track.classification,
      mc.expectedClass,
      `${mc.id} expected ${mc.expectedClass}, got ${ev.track.classification}`,
    );
    approx(ev.track.pSysI, ev.track.pSysF, 1e-2);
  }
});

test('Pedagogical builders (1.A bars/charts, 2.B steps, 2.D scaling) produce valid finite structures across all modes', () => {
  const modes = [
    { mode: 'elastic_exchange' as const },
    { mode: 'inelastic_spectrum' as const, restitution: 0.5 },
    { mode: 'perfectly_inelastic' as const, inelasticRig: 'velcro_track' as const },
    { mode: 'perfectly_inelastic' as const, inelasticRig: 'ballistic_pendulum' as const },
    { mode: 'collision_classifier' as const, mysteryCaseId: 'mystery_e' },
  ];

  for (const cfg of modes) {
    const params = { ...DEFAULT_COLLISIONS_44_PARAMS, ...cfg };
    const ev = evaluateCollisions44(params);
    const bars = buildEnergyBarModel44(ev);
    assert.ok(bars.energyBars.length >= 4);
    assert.ok(Number.isFinite(bars.maxEnergyJ) && bars.maxEnergyJ > 0);

    for (const chartKind of ['energy_time', 'ke_vs_e', 'momentum_time'] as const) {
      const chart = buildCollisionsChart44(params, ev, chartKind);
      assert.ok(chart.series.length >= 2);
      for (const s of chart.series) {
        assert.ok(s.points.length > 10);
        for (const pt of s.points) {
          assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
        }
      }
    }

    const steps = buildCalculationSteps44(params, ev);
    assert.equal(steps.length, 4);

    const rows = buildScalingRows44(params, ev);
    assert.equal(rows.length, 4);
  }
});
