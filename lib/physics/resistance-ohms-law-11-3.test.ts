import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_RESISTANCE113_PARAMS,
  buildSkill2BPathway,
  buildSkill2DPredictions,
  buildSkill3AProcedure,
  buildSkill3BClaims,
  computeResistance113State,
  evaluateGeometryResistivity,
  evaluateNonuniformIntegral,
  evaluateOhmsLaw,
  evaluateUnknownLab,
} from './resistance-ohms-law-11-3';

test('Mode 1 (EK 11.3.A.2): R = ρℓ/A scaling with length, radius, constant-volume stretch, and temperature', () => {
  const base = evaluateGeometryResistivity({
    ...DEFAULT_RESISTANCE113_PARAMS,
    material: 'copper',
    lengthM: 1.0,
    radiusMm: 0.5,
    temperatureC: 20,
  });

  // Doubling length doubles R
  const dblL = evaluateGeometryResistivity({
    ...DEFAULT_RESISTANCE113_PARAMS,
    material: 'copper',
    lengthM: 2.0,
    radiusMm: 0.5,
    temperatureC: 20,
  });
  assert.ok(Math.abs(dblL.resistanceOhm / base.resistanceOhm - 2.0) < 1e-6);

  // Doubling radius quarters R
  const dblR = evaluateGeometryResistivity({
    ...DEFAULT_RESISTANCE113_PARAMS,
    material: 'copper',
    lengthM: 1.0,
    radiusMm: 1.0,
    temperatureC: 20,
  });
  assert.ok(Math.abs(dblR.resistanceOhm / base.resistanceOhm - 0.25) < 1e-6);

  // Constant-volume stretch to 2L quadruples R
  assert.ok(Math.abs(base.rAtConstantVolStretch2L / base.resistanceOhm - 4.0) < 1e-6);

  // Conductor resistivity increases with temperature (EK 11.3.A.2.ii)
  const hot = evaluateGeometryResistivity({
    ...DEFAULT_RESISTANCE113_PARAMS,
    material: 'copper',
    lengthM: 1.0,
    radiusMm: 0.5,
    temperatureC: 220,
  });
  assert.ok(hot.rhoAtTOhmM > base.rhoAtTOhmM * 1.7);
});

test('Mode 2 (EK 11.3.A.2.iii): Nonuniform resistivity integral R = ∫ ρ(ℓ)dℓ/A matches exact calculus & Riemann sum', () => {
  // Linear gradient β = 2 => multiplier = 1 + 2/2 = 2.0
  const lin = evaluateNonuniformIntegral({
    ...DEFAULT_RESISTANCE113_PARAMS,
    profile: 'linear_gradient',
    baseRhoMicroOhmM: 4.0,
    gradientBeta: 2.0,
    barLengthM: 2.0,
    barAreaMm2: 2.0,
    sliceCountN: 16,
  });
  assert.ok(Math.abs(lin.integralMultiplier - 2.0) < 1e-9);
  assert.ok(Math.abs(lin.exactResistanceOhm - 8.0) < 1e-6);
  // Midpoint rule is exact for linear functions!
  assert.ok(lin.percentError < 1e-6);

  // Quadratic core β = 3 => multiplier = 1 + 3/3 = 2.0
  const quad = evaluateNonuniformIntegral({
    ...DEFAULT_RESISTANCE113_PARAMS,
    profile: 'quadratic_core',
    gradientBeta: 3.0,
    sliceCountN: 32,
  });
  assert.ok(Math.abs(quad.integralMultiplier - 2.0) < 1e-9);
  assert.ok(quad.percentError < 0.05);

  // Exponential β = 1 => (e - 1)/1
  const expRes = evaluateNonuniformIntegral({
    ...DEFAULT_RESISTANCE113_PARAMS,
    profile: 'exponential_doped',
    gradientBeta: 1.0,
    sliceCountN: 32,
  });
  assert.ok(Math.abs(expRes.integralMultiplier - (Math.E - 1)) < 1e-6);
  assert.ok(expRes.percentError < 0.05);
});

test('Mode 3 (EK 11.3.B.1): Ohmic constant slope 1/R vs Non-Ohmic tungsten filament self-heating curvature', () => {
  const ohmicLow = evaluateOhmsLaw({
    ...DEFAULT_RESISTANCE113_PARAMS,
    specimen: 'ohmic_resistor',
    nominalROhm: 8.0,
    deltaVV: 2.0,
  });
  const ohmicHigh = evaluateOhmsLaw({
    ...DEFAULT_RESISTANCE113_PARAMS,
    specimen: 'ohmic_resistor',
    nominalROhm: 8.0,
    deltaVV: 10.0,
  });

  // Ohmic resistance & slope = 1/R are strictly invariant with ΔV
  assert.equal(ohmicLow.isOhmic, true);
  assert.ok(Math.abs(ohmicLow.effectiveROhm - 8.0) < 1e-6);
  assert.ok(Math.abs(ohmicHigh.effectiveROhm - 8.0) < 1e-6);
  assert.ok(Math.abs(ohmicHigh.ivSlopeS - 1 / 8.0) < 1e-4);

  // Tungsten filament resistance rises with ΔV (non-ohmic downward curve)
  const filLow = evaluateOhmsLaw({
    ...DEFAULT_RESISTANCE113_PARAMS,
    specimen: 'tungsten_filament',
    nominalROhm: 4.0,
    deltaVV: 2.0,
  });
  const filHigh = evaluateOhmsLaw({
    ...DEFAULT_RESISTANCE113_PARAMS,
    specimen: 'tungsten_filament',
    nominalROhm: 4.0,
    deltaVV: 10.0,
  });
  assert.equal(filHigh.isOhmic, false);
  assert.ok(filHigh.effectiveROhm > filLow.effectiveROhm * 2.5);
  assert.ok(filHigh.estimatedTempC > filLow.estimatedTempC);
});

test('Mode 4 (Skill 3.A / 2.B): Unknown alloy lab slope R/ℓ recovers true resistivity ρ', () => {
  const lab = evaluateUnknownLab({
    ...DEFAULT_RESISTANCE113_PARAMS,
    mode: 'unknown_lab_3a',
    unknownSample: 'alloy_y',
    probeLengthM: 1.5,
    labVoltageV: 6.0,
  });
  assert.ok(Math.abs(lab.inferredRhoOhmM - lab.sample.trueRhoOhmM) < 1e-12);
  assert.equal(lab.trialTable.length, 5);
  assert.ok(Math.abs(lab.measuredCurrentA - 6.0 / lab.measuredResistanceOhm) < 1e-9);
});

test('All 5 AP Physics C Topic 11.3 Suggested Skills (1.B, 2.B, 2.D, 3.A, 3.B) and state aggregator work cleanly', () => {
  const state = computeResistance113State(DEFAULT_RESISTANCE113_PARAMS);
  assert.ok(state.activePrimaryValue.includes('Ω'));

  const pathway = buildSkill2BPathway({ ...DEFAULT_RESISTANCE113_PARAMS, mode: 'nonuniform_integral' });
  assert.ok(pathway.steps.length >= 3);

  const preds = buildSkill2DPredictions();
  assert.equal(preds.length, 4);
  for (const pr of preds) {
    assert.ok(pr.options.some((o) => o.id === pr.correctOptionId));
  }

  const proc = buildSkill3AProcedure();
  assert.equal(proc.length, 3);
  for (const st of proc) {
    assert.ok(st.options.some((o) => o.id === st.correctOptionId));
  }

  const claims = buildSkill3BClaims();
  assert.equal(claims.length, 4);
  assert.ok(claims.some((c) => c.isSupported) && claims.some((c) => !c.isSupported));
});
