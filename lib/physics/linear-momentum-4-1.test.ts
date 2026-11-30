import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MOMENTUM41_PARAMS,
  buildCalcSteps41,
  buildChartSeries41,
  buildScalingRows41,
  evaluateCollisionModel41,
  evaluateExplosionLab41,
  evaluateMomentum41,
  evaluateObjectModel41,
  evaluateVectorLab41,
} from './linear-momentum-4-1';

test('4.1.A.1 & 4.1.A.2: p = m*v matches magnitude, components, and exact velocity direction', () => {
  const ev = evaluateVectorLab41({
    ...DEFAULT_MOMENTUM41_PARAMS,
    vectorSystemMode: 'two_body',
    m1Kg: 4.0,
    v1MagMs: 3.0,
    v1AngleDeg: 0,
    m2Kg: 2.0,
    v2MagMs: 4.0,
    v2AngleDeg: 90,
  });

  assert.ok(Math.abs(ev.body1.pMag - 12.0) < 1e-9);
  assert.ok(Math.abs(ev.body1.directionAlignmentCos - 1.0) < 1e-9);
  assert.ok(Math.abs(ev.body2.pMag - 8.0) < 1e-9);
  assert.ok(Math.abs(ev.body2.directionAlignmentCos - 1.0) < 1e-9);

  // 2D orthogonal vector sum: sqrt(12^2 + 8^2) = sqrt(208)
  assert.ok(Math.abs(ev.pSys.x - 12.0) < 1e-9);
  assert.ok(Math.abs(ev.pSys.y - 8.0) < 1e-9);
  assert.ok(Math.abs(ev.pSysMag - Math.hypot(12, 8)) < 1e-9);
});

test('4.1.A.2: equal and opposite momenta cancel to zero p_sys while scalar K_sys remains positive', () => {
  const ev = evaluateVectorLab41({
    ...DEFAULT_MOMENTUM41_PARAMS,
    vectorSystemMode: 'two_body',
    m1Kg: 3.0,
    v1MagMs: 4.0,
    v1AngleDeg: 0,
    m2Kg: 2.0,
    v2MagMs: 6.0,
    v2AngleDeg: 180,
  });

  assert.ok(ev.pSysMag < 1e-9);
  assert.ok(Math.abs(ev.keSysJ - (0.5 * 3 * 16 + 0.5 * 2 * 36)) < 1e-9);
});

test('4.1.A.3.i: isolated collision conserves momentum; strong external force breaks validity', () => {
  const isolated = evaluateCollisionModel41({
    ...DEFAULT_MOMENTUM41_PARAMS,
    collM1Kg: 2.0,
    collM2Kg: 3.0,
    collV1iMs: 5.0,
    collV2iMs: -2.0,
    collRestitution: 1.0,
    collDurationS: 0.05,
    collExternalForceN: 0,
    collElapsedS: 2.6,
  });

  assert.ok(Math.abs(isolated.pSysFActual - isolated.pSysI) < 1e-9);
  assert.equal(isolated.modelValidity, 'valid');
  // Elastic collision conserves kinetic energy too
  const keI = 0.5 * 2 * 25 + 0.5 * 3 * 4;
  const keF = 0.5 * 2 * isolated.v1fActual ** 2 + 0.5 * 3 * isolated.v2fActual ** 2;
  assert.ok(Math.abs(keF - keI) < 1e-9);

  // Perfectly inelastic (e = 0) yields shared velocity
  const sticky = evaluateCollisionModel41({
    ...DEFAULT_MOMENTUM41_PARAMS,
    collM1Kg: 3.0,
    collM2Kg: 1.0,
    collV1iMs: 4.0,
    collV2iMs: 0.0,
    collRestitution: 0.0,
    collDurationS: 0.06,
    collExternalForceN: 0,
    collElapsedS: 2.6,
  });
  assert.ok(Math.abs(sticky.v1fActual - 3.0) < 1e-9);
  assert.ok(Math.abs(sticky.v2fActual - 3.0) < 1e-9);

  // Strong external force over long contact produces exact Δp_sys = F_ext * Δt and invalidates model
  const nonIsolated = evaluateCollisionModel41({
    ...DEFAULT_MOMENTUM41_PARAMS,
    collM1Kg: 2.0,
    collM2Kg: 3.0,
    collV1iMs: 4.0,
    collV2iMs: -1.0,
    collRestitution: 0.6,
    collDurationS: 0.6,
    collExternalForceN: -22.0,
    collElapsedS: 2.8,
  });
  assert.ok(Math.abs((nonIsolated.pSysFActual - nonIsolated.pSysI) - (-22.0 * 0.6)) < 1e-9);
  assert.equal(nonIsolated.modelValidity, 'invalid');
});

test('4.1.A.3.ii: object model preserves exact initial and final momentum across all restitution values', () => {
  for (const e of [0, 0.5, 1.0]) {
    const obj = evaluateObjectModel41({
      ...DEFAULT_MOMENTUM41_PARAMS,
      objM1Kg: 2.5,
      objM2Kg: 1.5,
      objV1iMs: 4.0,
      objV2iMs: -2.0,
      objRestitution: e,
      objElapsedS: 2.6,
    });
    assert.ok(Math.abs(obj.pSysF - obj.pSysI) < 1e-9);
    assert.ok(Math.abs((obj.v2f - obj.v1f) - e * (obj.v1i - obj.v2i)) < 1e-9);
  }
});

test('4.1.A.3.iii: explosion conserves momentum from rest and moving frame with exact E_int gain and m2/m1 speed ratio', () => {
  const restExp = evaluateExplosionLab41({
    ...DEFAULT_MOMENTUM41_PARAMS,
    expM1Kg: 1.5,
    expM2Kg: 4.5,
    expInitialVelMs: 0.0,
    expInternalEnergyJ: 60.0,
    expElapsedS: 2.5,
  });

  assert.ok(Math.abs(restExp.pSysF) < 1e-9);
  assert.ok(Math.abs(restExp.p1f + restExp.p2f) < 1e-9);
  assert.ok(Math.abs(Math.abs(restExp.v1RelMs) / Math.abs(restExp.v2RelMs) - 3.0) < 1e-9);
  assert.ok(Math.abs(restExp.deltaKeJ - 60.0) < 1e-9);

  const movingExp = evaluateExplosionLab41({
    ...DEFAULT_MOMENTUM41_PARAMS,
    expM1Kg: 2.0,
    expM2Kg: 4.0,
    expInitialVelMs: 3.0,
    expInternalEnergyJ: 48.0,
    expElapsedS: 2.5,
  });
  assert.ok(Math.abs(movingExp.pSysI - 18.0) < 1e-9);
  assert.ok(Math.abs(movingExp.pSysF - 18.0) < 1e-9);
  assert.ok(Math.abs(movingExp.deltaKeJ - 48.0) < 1e-9);
});

test('Charts, 2.B calculations, and 2.D scaling rows populate cleanly for all 4 modes', () => {
  const modes = ['vector_lab', 'collision_model', 'object_model', 'explosion_lab'] as const;
  for (const mode of modes) {
    const p = { ...DEFAULT_MOMENTUM41_PARAMS, mode };
    const ev = evaluateMomentum41(p);
    assert.ok(ev.keyInsight.length > 20);
    const chart = buildChartSeries41(p, 'momentum');
    assert.ok(chart.points.length >= 20);
    const steps = buildCalcSteps41(p, ev);
    assert.equal(steps.length, 3);
    const scaling = buildScalingRows41(p, ev);
    assert.ok(scaling.length >= 3);
  }
});
