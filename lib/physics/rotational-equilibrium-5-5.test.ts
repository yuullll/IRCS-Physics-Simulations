import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROTEQ55_PARAMS,
  buildSkill1ADiagramData,
  buildSkill2ADerivation,
  buildSkill2CComparison,
  buildSkill3BClaims,
  computeRotEq55State,
  evaluateCantilever,
  evaluateDynamicSpin,
  evaluateEquilibriumMatrix,
  evaluateStaticBeam,
} from './rotational-equilibrium-5-5';

test('Mode 1 (EK 5.5.A.1): Rotational equilibrium without translational equilibrium (symmetric upward forces)', () => {
  const res = evaluateEquilibriumMatrix(DEFAULT_ROTEQ55_PARAMS);
  assert.equal(res.quadrant, 'rotational_only');
  assert.equal(res.isRotationalEq, true);
  assert.equal(res.isTranslationalEq, false);
  assert.ok(Math.abs(res.netTorqueZNm) < 1e-6);
  assert.ok(Math.abs(res.netFyN - 40) < 1e-6);
  assert.equal(res.alphaRadS2, 0);
  assert.ok(res.accelCmMagMps2 > 9.9);
});

test('Mode 1 (EK 5.5.A.1): Translational equilibrium without rotational equilibrium (pure couple)', () => {
  const res = evaluateEquilibriumMatrix({
    ...DEFAULT_ROTEQ55_PARAMS,
    matrixForces: [
      { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.5, magnitudeN: 25, angleDeg: -90 },
      { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.5, magnitudeN: 25, angleDeg: 90 },
    ],
  });
  assert.equal(res.quadrant, 'translational_only');
  assert.equal(res.isTranslationalEq, true);
  assert.equal(res.isRotationalEq, false);
  assert.ok(Math.abs(res.netForceMagN) < 1e-6);
  assert.ok(Math.abs(res.netTorqueZNm - 75) < 1e-6);
  assert.equal(res.accelCmMagMps2, 0);
  assert.ok(res.alphaRadS2 > 0);
});

test('Mode 1: Full equilibrium and neither equilibrium quadrants classify cleanly', () => {
  const bothRes = evaluateEquilibriumMatrix({
    ...DEFAULT_ROTEQ55_PARAMS,
    matrixForces: [
      { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: 0, magnitudeN: 20, angleDeg: 90 },
      { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 0, magnitudeN: 20, angleDeg: -90 },
    ],
  });
  assert.equal(bothRes.quadrant, 'both');
  assert.equal(bothRes.alphaRadS2, 0);
  assert.equal(bothRes.accelCmMagMps2, 0);

  const neitherRes = evaluateEquilibriumMatrix({
    ...DEFAULT_ROTEQ55_PARAMS,
    matrixForces: [
      { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: 0, magnitudeN: 0, angleDeg: 90 },
      { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.2, magnitudeN: 30, angleDeg: 90 },
    ],
  });
  assert.equal(neitherRes.quadrant, 'neither');
  assert.ok(neitherRes.accelCmMagMps2 > 0);
  assert.ok(neitherRes.alphaRadS2 > 0);
});

test('Mode 2 (EK 5.5.A.1.iii & 5.5.A.2): Dynamic cruise keeps constant ω when Στ = 0 and changes ω when unbalanced', () => {
  const cruise = evaluateDynamicSpin({
    ...DEFAULT_ROTEQ55_PARAMS,
    flywheelInitialOmega: 2.2,
    ccwForceN: 24,
    ccwRadiusM: 1.0,
    cwForceN: 16,
    cwRadiusM: 1.5,
    bearingDragNm: 0,
  });
  assert.equal(cruise.isRotationalEq, true);
  assert.equal(cruise.isDynamicCruiseEq, true);
  assert.equal(cruise.alphaRadS2, 0);
  assert.ok(Math.abs(cruise.omegaAt3sRadS - 2.2) < 1e-6);

  const unbalanced = evaluateDynamicSpin({
    ...DEFAULT_ROTEQ55_PARAMS,
    flywheelInertiaKgM2: 3.0,
    flywheelInitialOmega: 2.0,
    ccwForceN: 30,
    ccwRadiusM: 1.0,
    cwForceN: 12,
    cwRadiusM: 1.0,
    bearingDragNm: 0,
  });
  assert.equal(unbalanced.isRotationalEq, false);
  assert.ok(Math.abs(unbalanced.netTorqueNm - 18) < 1e-6);
  assert.ok(Math.abs(unbalanced.alphaRadS2 - 6.0) < 1e-6);
  assert.ok(Math.abs(unbalanced.omegaAt3sRadS - 20.0) < 1e-6);
});

test('Mode 3 (Static Beam): Pivot-location invariance and cantilever tipping threshold', () => {
  const pivots = [0.0, 0.5, 2.0, 3.0, 4.0];
  for (const xPivot of pivots) {
    const res = evaluateStaticBeam({
      ...DEFAULT_ROTEQ55_PARAMS,
      chosenPivotM: xPivot,
    });
    assert.equal(res.isTipping, false);
    assert.equal(res.isRotationalEq, true);
    assert.ok(Math.abs(res.netFyN) < 1e-6);
    assert.ok(Math.abs(res.netTorqueAboutPivotNm) < 1e-6, `Expected Στ=0 at pivot ${xPivot}`);
  }

  // Move heavy load far past support B so beam tips clockwise
  const tipped = evaluateStaticBeam({
    ...DEFAULT_ROTEQ55_PARAMS,
    beamMassKg: 4.0,
    supportAM: 0.5,
    supportBM: 2.5,
    loadMassKg: 12.0,
    loadPosM: 3.9,
  });
  assert.equal(tipped.isTipping, true);
  assert.equal(tipped.tippingDirection, 'cw_over_B');
  assert.equal(tipped.normalAN, 0);
  assert.ok(tipped.tippingTorqueNm < 0);
});

test('Mode 4 (Wall & Cable): Exact equilibrium tension and hinge reactions satisfy ΣF = 0 and Στ = 0', () => {
  const eq = evaluateCantilever({
    ...DEFAULT_ROTEQ55_PARAMS,
    manualTensionMode: false,
  });
  assert.equal(eq.isRotationalEq, true);
  assert.ok(Math.abs(eq.netTorqueHingeNm) < 1e-6);
  assert.ok(Math.abs(eq.hingeHxN + eq.tensionTxN) < 1e-6);
  assert.ok(Math.abs(eq.hingeHyN + eq.tensionTyN - eq.strutWeightN - eq.signWeightN) < 1e-6);

  // Manual under-tension causes clockwise sag (Στ < 0)
  const sag = evaluateCantilever({
    ...DEFAULT_ROTEQ55_PARAMS,
    manualTensionMode: true,
    manualTensionN: eq.equilibriumTensionN - 50,
  });
  assert.equal(sag.isRotationalEq, false);
  assert.ok(sag.netTorqueHingeNm < -10);
  assert.ok(sag.alphaRadS2 < 0);
});

test('AP CED Skills (1.A, 2.A, 2.C, 3.B) build valid structured outputs across all modes', () => {
  const modes = ['equilibrium_matrix', 'dynamic_spin', 'static_beam', 'cantilever_cable'] as const;
  for (const mode of modes) {
    const params = { ...DEFAULT_ROTEQ55_PARAMS, mode };
    const result = computeRotEq55State(params);
    const s1a = buildSkill1ADiagramData(params, result);
    const s2a = buildSkill2ADerivation(params, result);
    const s2c = buildSkill2CComparison(params, result);
    assert.ok(s1a.rows.length >= 2);
    assert.equal(s2a.steps.length, 3);
    assert.ok(s2c.rows.length >= 3);
  }
  const claims = buildSkill3BClaims();
  assert.equal(claims.length, 4);
  assert.ok(claims.some((c) => c.verdict === 'supported'));
  assert.ok(claims.some((c) => c.verdict === 'refuted'));
});
