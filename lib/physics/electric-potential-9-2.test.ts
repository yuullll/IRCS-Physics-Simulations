import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POTENTIAL92_PARAMS,
  K_COULOMB_92,
  buildChartSeries92,
  buildDerivationSteps92,
  evaluateContinuous92,
  evaluateGradient92,
  evaluateGradientPotentialAt,
  evaluateLineIntegral92,
  evaluatePotential92,
  evaluateSuperposition92,
} from './electric-potential-9-2';

test('9.2.A.1 & 9.2.A.2: Scalar superposition obeys V = Σ k q_i / r_i, U_E = q0*V, and E ⊥ isoline', () => {
  const dipoleMid = evaluateSuperposition92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    supPreset: 'dipole',
    supQ1MicroC: 4.0,
    supQ2MicroC: -4.0,
    supHalfSepM: 1.2,
    supProbeXM: 0.0,
    supProbeYM: 0.0,
    supTestQMicroC: 3.0,
  });

  // At midpoint of (+4, -4) dipole: V = 0, but E_x > 0 pointing toward -q2!
  assert.ok(Math.abs(dipoleMid.vTotalKV) < 1e-9);
  assert.ok(dipoleMid.exKVPerM > 35, 'E_x must be nonzero positive at dipole midpoint');
  assert.ok(Math.abs(dipoleMid.eDotTangent) < 1e-10, 'E must be perpendicular to isoline tangent');

  // Single charge check: V = k q / r and U_E / q0 = V
  const single = evaluateSuperposition92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    supPreset: 'single',
    supQ1MicroC: 5.0,
    supProbeXM: 2.0,
    supProbeYM: 0.0,
    supTestQMicroC: -2.5,
  });
  const expectedKV = (K_COULOMB_92 * 5e-6) / 2.0 / 1000;
  assert.ok(Math.abs(single.vTotalKV - expectedKV) < 1e-6);
  assert.ok(Math.abs(single.uTestMj - -2.5 * expectedKV) < 1e-6);
  assert.ok(Math.abs(single.uPerQCheckKV - single.vTotalKV) < 1e-9);
});

test('9.2.A.2 Boundary Statement: All 5 continuous calculus distributions match high-N numerical integration', () => {
  // 1. Thin ring along axis
  const ring = evaluateContinuous92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    contDist: 'ring_axis',
    contQMicroC: 6.0,
    contGeomSizeM: 1.2,
    contProbeDistM: 1.6,
    contSegmentsN: 24,
  });
  const expectedRing = (K_COULOMB_92 * 6e-6) / Math.hypot(1.6, 1.2) / 1000;
  assert.ok(Math.abs(ring.vExactKV - expectedRing) < 1e-6);
  assert.ok(ring.percentError < 1e-6);

  // 2. Semicircular & quarter arc at center: V = kQ/R independent of angle!
  const arc90 = evaluateContinuous92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    contDist: 'arc_center',
    contQMicroC: 6.0,
    contGeomSizeM: 1.5,
    contArcDeg: 90,
    contSegmentsN: 24,
  });
  const arc180 = evaluateContinuous92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    contDist: 'arc_center',
    contQMicroC: 6.0,
    contGeomSizeM: 1.5,
    contArcDeg: 180,
    contSegmentsN: 24,
  });
  assert.ok(Math.abs(arc90.vExactKV - arc180.vExactKV) < 1e-9);
  assert.ok(arc180.percentError < 1e-6);

  // 3. Finite rod on perpendicular bisector
  const bisector = evaluateContinuous92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    contDist: 'rod_bisector',
    contQMicroC: 5.0,
    contGeomSizeM: 1.4,
    contProbeDistM: 1.2,
    contSegmentsN: 40,
  });
  assert.ok(bisector.percentError < 0.15, `Bisector error too large: ${bisector.percentError}%`);

  // 4. Finite rod at collinear point
  const collinear = evaluateContinuous92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    contDist: 'rod_collinear',
    contQMicroC: 5.0,
    contGeomSizeM: 1.2,
    contProbeDistM: 0.9,
    contSegmentsN: 40,
  });
  assert.ok(collinear.percentError < 0.15, `Collinear error too large: ${collinear.percentError}%`);

  // 5. Infinite line/cylinder reference r0 -> r
  const infLine = evaluateContinuous92({
    ...DEFAULT_POTENTIAL92_PARAMS,
    contDist: 'infinite_line',
    contQMicroC: 4.0,
    contGeomSizeM: 1.0,
    contProbeDistM: 2.0,
    contSegmentsN: 40,
  });
  assert.ok(infLine.vExactKV < 0, 'Moving outward from positive infinite wire lowers V');
  assert.ok(infLine.percentError < 0.15, `Infinite line error too large: ${infLine.percentError}%`);
});

test('9.2.B.1 & 9.2.A.4: Gradient E_x = -dV/dx matches finite difference across battery plates, hill, and wave', () => {
  const profiles = ['battery_plates', 'gaussian_hill', 'dipole_wave'] as const;
  const dx = 1e-5;
  for (const profile of profiles) {
    const x = 0.42;
    const g = evaluateGradient92({
      ...DEFAULT_POTENTIAL92_PARAMS,
      mode: 'gradient_e_from_v',
      gradProfile: profile,
      gradVPeakKV: 8.0,
      gradSpanM: 3.0,
      gradProbeXM: x,
    });
    const vPlus = evaluateGradientPotentialAt(profile, 8.0, 3.0, x + dx).vKV;
    const vMinus = evaluateGradientPotentialAt(profile, 8.0, 3.0, x - dx).vKV;
    const numSlope = (vPlus - vMinus) / (2 * dx);
    assert.ok(Math.abs(g.exKVPerM - -numSlope) < 1e-3, `Gradient mismatch for ${profile}`);
  }
});

test('9.2.A.3 & 9.2.B.2: Line integral ΔV = -∫ E·dr is path-independent across Direct, Step, and Detour', () => {
  for (const fieldKind of ['uniform_battery', 'radial_point'] as const) {
    const res = evaluateLineIntegral92({
      ...DEFAULT_POTENTIAL92_PARAMS,
      mode: 'line_integral_path',
      pathFieldKind: fieldKind,
      pathBatteryKV: 9.0,
      pathSourceQMicroC: 6.0,
      pathShape: 'curved_detour',
      pathProgress: 1.0,
      pathTestQMicroC: -2.0,
    });

    assert.ok(Math.abs(res.deltaVDirectKV - res.deltaVExactKV) < 0.02);
    assert.ok(Math.abs(res.deltaVStepKV - res.deltaVExactKV) < 0.02);
    assert.ok(Math.abs(res.deltaVDetourKV - res.deltaVExactKV) < 0.03);
    assert.ok(Math.abs(res.deltaUFullMj - -2.0 * res.deltaVExactKV) < 1e-6);
  }
});

test('All 4 Topic 9.2 modes generate finite 1.B charts and 2.A symbolic derivation steps', () => {
  const modes = [
    'scalar_superposition',
    'continuous_integral',
    'gradient_e_from_v',
    'line_integral_path',
  ] as const;

  for (const mode of modes) {
    const params = { ...DEFAULT_POTENTIAL92_PARAMS, mode };
    const ev = evaluatePotential92(params);
    assert.ok(ev.headlineInsight.length > 20);
    for (const metric of ['primary', 'secondary', 'derivative'] as const) {
      const series = buildChartSeries92(params, ev, metric, []);
      assert.ok(series.points.length > 10);
      assert.ok(Number.isFinite(series.yMin) && Number.isFinite(series.yMax) && series.yMax > series.yMin);
      for (const pt of series.points) {
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y1));
      }
    }
    const deriv = buildDerivationSteps92(params, ev);
    assert.equal(deriv.steps.length, 3);
  }
});
