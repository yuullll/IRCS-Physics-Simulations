import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COMPOUND115_PARAMS,
  SKILL_2A_QUESTIONS,
  SKILL_2C_CHALLENGES,
  SKILL_3C_CLAIMS,
  buildSkill2ADerivation,
  buildSkill2CMatrix,
  computeCompound115State,
} from './compound-dc-11-5';

test('LO 11.5.A Series vs Parallel: exact R_eq and strict decrease below min(R_i) on parallel branch addition', () => {
  const seriesRes = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'series_parallel',
    spKind: 'series',
    spCount: 3,
    spEmfV: 18,
    spR1Ohm: 3,
    spR2Ohm: 6,
    spR3Ohm: 9,
  });

  // Series: R_eq = 18 Ω, I = 1.0 A shared across all 3
  assert.ok(Math.abs(seriesRes.seriesParallel.rEqOhm - 18) < 1e-12);
  assert.ok(Math.abs(seriesRes.seriesParallel.rEqTwoOnlyOhm - 9) < 1e-12);
  assert.ok(Math.abs(seriesRes.seriesParallel.totalCurrentA - 1.0) < 1e-12);
  for (const r of seriesRes.seriesParallel.resistors) {
    assert.ok(Math.abs(r.currentA - 1.0) < 1e-12);
  }

  const parallelRes = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'series_parallel',
    spKind: 'parallel',
    spCount: 3,
    spEmfV: 12,
    spR1Ohm: 6,
    spR2Ohm: 12,
    spR3Ohm: 12,
  });

  // Parallel: 1/6 + 1/12 + 1/12 = 1/3 -> R_eq = 3 Ω < min(6,12,12) and < 2-only (4 Ω)
  assert.ok(Math.abs(parallelRes.seriesParallel.rEqTwoOnlyOhm - 4) < 1e-12);
  assert.ok(Math.abs(parallelRes.seriesParallel.rEqOhm - 3) < 1e-12);
  assert.ok(parallelRes.seriesParallel.rEqOhm < parallelRes.seriesParallel.minIndividualROhm);
  assert.ok(parallelRes.seriesParallel.rEqOhm < parallelRes.seriesParallel.rEqTwoOnlyOhm);
  assert.ok(parallelRes.seriesParallel.totalCurrentA > parallelRes.seriesParallel.twoOnlyCurrentA);
  for (const r of parallelRes.seriesParallel.resistors) {
    assert.ok(Math.abs(r.deltaVV - 12) < 1e-12);
  }
});

test('Compound network reduction obeys Kirchhoff conservation and step-invariance across all 3 topologies', () => {
  for (const topology of [
    'series_then_parallel',
    'parallel_of_series',
    'nested_ladder',
  ] as const) {
    const step0 = computeCompound115State({
      ...DEFAULT_COMPOUND115_PARAMS,
      mode: 'compound_reduction',
      compoundTopology: topology,
      reductionStep: 0,
      compEmfV: 18,
      cR1Ohm: 4,
      cR2Ohm: 6,
      cR3Ohm: 12,
      cR4Ohm: 5,
    });
    const step2 = computeCompound115State({
      ...DEFAULT_COMPOUND115_PARAMS,
      mode: 'compound_reduction',
      compoundTopology: topology,
      reductionStep: 2,
      compEmfV: 18,
      cR1Ohm: 4,
      cR2Ohm: 6,
      cR3Ohm: 12,
      cR4Ohm: 5,
    });

    assert.ok(step0.compound.kirchhoffCheckDiffA < 1e-12);
    assert.ok(step0.compound.loopCheckDiffV < 1e-12);
    assert.ok(Math.abs(step0.compound.rEqOhm - step2.compound.rEqOhm) < 1e-12);
    assert.ok(Math.abs(step0.compound.totalCurrentA - step2.compound.totalCurrentA) < 1e-12);
  }

  // Exact hand calculation check for series_then_parallel: 4 + (6||12) + 5 = 4 + 4 + 5 = 13 Ω
  const stp = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'compound_reduction',
    compoundTopology: 'series_then_parallel',
    compEmfV: 26,
    cR1Ohm: 4,
    cR2Ohm: 6,
    cR3Ohm: 12,
    cR4Ohm: 5,
  });
  assert.ok(Math.abs(stp.compound.rEqOhm - 13) < 1e-12);
  assert.ok(Math.abs(stp.compound.totalCurrentA - 2.0) < 1e-12);
  // ΔV_p = 2 A * 4 Ω = 8 V -> I2 = 8/6 = 4/3 A, I3 = 8/12 = 2/3 A
  assert.ok(Math.abs(stp.compound.resistors[1].currentA - 4 / 3) < 1e-12);
  assert.ok(Math.abs(stp.compound.resistors[2].currentA - 2 / 3) < 1e-12);
});

test('LO 11.5.B Nonideal Battery & Resistive Wires: open-circuit EMF, ΔV_term = ℰ - Ir, and zero-load wire non-negligibility', () => {
  const openRes = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'nonideal_battery_wires',
    batEmfV: 12,
    internalROhm: 2,
    wireROhm: 0.4,
    loadROhm: 10,
    switchClosed: false,
  });

  assert.equal(openRes.batteryWire.currentA, 0);
  assert.ok(Math.abs(openRes.batteryWire.terminalVoltageV - 12) < 1e-12);

  const closedRes = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'nonideal_battery_wires',
    batEmfV: 12,
    internalROhm: 2,
    wireROhm: 0,
    loadROhm: 10,
    switchClosed: true,
  });

  assert.ok(Math.abs(closedRes.batteryWire.currentA - 1.0) < 1e-12);
  assert.ok(Math.abs(closedRes.batteryWire.terminalVoltageV - 10.0) < 1e-12);
  assert.equal(closedRes.batteryWire.wireNegligible, true);

  // Dead short across wire only (load = 0): wire is no longer negligible!
  const shortLoadRes = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'nonideal_battery_wires',
    batEmfV: 12,
    internalROhm: 0.5,
    wireROhm: 1.5,
    loadROhm: 0,
    switchClosed: true,
  });
  assert.ok(Math.abs(shortLoadRes.batteryWire.currentA - 6.0) < 1e-12);
  assert.equal(shortLoadRes.batteryWire.wireNegligible, false);
  assert.ok(Math.abs(shortLoadRes.batteryWire.wireDropV - 9.0) < 1e-12);
});

test('LO 11.5.C Ammeter & Voltmeter Loading and Miswiring Faults', () => {
  const idealCorrect = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'meters_lab',
    meterEmfV: 12,
    meterR1Ohm: 6,
    meterR2Ohm: 12,
    metersIdeal: true,
    meterWiring: 'correct',
  });
  assert.ok(Math.abs(idealCorrect.meters.currentErrorPct) < 1e-12);
  assert.ok(Math.abs(idealCorrect.meters.voltageErrorPct) < 1e-12);
  assert.equal(idealCorrect.meters.voltmeterBypassCurrentA, 0);
  assert.equal(idealCorrect.meters.faultSeverity, 'none');

  const nonIdealCorrect = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'meters_lab',
    meterEmfV: 12,
    meterR1Ohm: 6,
    meterR2Ohm: 12,
    metersIdeal: false,
    ammeterROhm: 2,
    voltmeterROhm: 12,
    meterWiring: 'correct',
  });
  // R2 || RV = 6 Ω -> R_tot = 6 + 2 + 6 = 14 Ω -> I = 12/14, ΔV2 = 12 * 6 / 14 = 36/7 < 8 V
  assert.ok(nonIdealCorrect.meters.measuredCurrentA > 0);
  assert.ok(nonIdealCorrect.meters.measuredV2V < nonIdealCorrect.meters.trueV2V);
  assert.ok(nonIdealCorrect.meters.voltmeterBypassCurrentA > 0);
  assert.equal(nonIdealCorrect.meters.faultSeverity, 'loading_perturbation');

  // Ammeter in parallel across R2 -> short-circuit hazard
  const ammeterFault = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'meters_lab',
    meterEmfV: 12,
    meterR1Ohm: 6,
    meterR2Ohm: 12,
    metersIdeal: true,
    meterWiring: 'ammeter_parallel_fault',
  });
  assert.equal(ammeterFault.meters.faultSeverity, 'short_circuit_hazard');
  assert.ok(ammeterFault.meters.measuredCurrentA > ammeterFault.meters.trueCurrentA * 2);
  assert.ok(ammeterFault.meters.measuredV2V < 0.2);

  // Voltmeter in series -> open-circuit block
  const voltmeterFault = computeCompound115State({
    ...DEFAULT_COMPOUND115_PARAMS,
    mode: 'meters_lab',
    meterEmfV: 12,
    meterR1Ohm: 6,
    meterR2Ohm: 12,
    metersIdeal: true,
    meterWiring: 'voltmeter_series_fault',
  });
  assert.equal(voltmeterFault.meters.faultSeverity, 'open_circuit_block');
  assert.equal(voltmeterFault.meters.measuredCurrentA, 0);
  assert.ok(Math.abs(voltmeterFault.meters.measuredV2V - 12) < 1e-12);
});

test('CED Topic 11.5 Suggested Skills (2.A, 2.C, 3.C) complete across all 4 modes', () => {
  for (const mode of [
    'series_parallel',
    'compound_reduction',
    'nonideal_battery_wires',
    'meters_lab',
  ] as const) {
    const p = { ...DEFAULT_COMPOUND115_PARAMS, mode };
    const r = computeCompound115State(p);
    const deriv = buildSkill2ADerivation(p, r);
    const matrix = buildSkill2CMatrix(p, r);
    assert.equal(deriv.steps.length, 3);
    assert.equal(matrix.rows.length, 3);
  }

  assert.equal(SKILL_2A_QUESTIONS.length, 5);
  assert.equal(SKILL_2C_CHALLENGES.length, 5);
  assert.equal(SKILL_3C_CLAIMS.length, 6);
});
