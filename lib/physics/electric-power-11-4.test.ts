import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POWER114_PARAMS,
  GRAVITY_G,
  SKILL_2B_QUESTIONS,
  SKILL_2C_CHALLENGES,
  SKILL_3B_CLAIMS,
  buildSkill2BPathway,
  buildSkill2CMatrix,
  computeBrightnessNorm,
  computePower114State,
} from './electric-power-11-4';

test('EK 11.4.A.1: P = I ΔV = I²R = ΔV²/R equivalence in both constant-V and constant-I regimes', () => {
  const resV = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'single_element',
    singleConstraint: 'constant_v',
    singleVoltageV: 12,
    singleResistanceOhm: 6,
    energyIntervalS: 10,
  });

  assert.ok(Math.abs(resV.single.currentA - 2.0) < 1e-12);
  assert.ok(Math.abs(resV.single.powerFromIV - 24) < 1e-12);
  assert.ok(Math.abs(resV.single.powerFromI2R - 24) < 1e-12);
  assert.ok(Math.abs(resV.single.powerFromV2OverR - 24) < 1e-12);
  assert.ok(Math.abs(resV.single.energyTransferredJ - 240) < 1e-12);
  assert.ok(Math.abs(resV.single.doubleRPowerRatio - 0.5) < 1e-12);
  assert.ok(Math.abs(resV.single.doubleVOrIPowerRatio - 4.0) < 1e-12);

  const resI = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'single_element',
    singleConstraint: 'constant_i',
    singleCurrentA: 3.0,
    singleResistanceOhm: 5,
    energyIntervalS: 8,
  });

  assert.ok(Math.abs(resI.single.deltaVV - 15) < 1e-12);
  assert.ok(Math.abs(resI.single.powerFromIV - 45) < 1e-12);
  assert.ok(Math.abs(resI.single.powerFromI2R - 45) < 1e-12);
  assert.ok(Math.abs(resI.single.powerFromV2OverR - 45) < 1e-12);
  assert.ok(Math.abs(resI.single.energyTransferredJ - 360) < 1e-12);
  assert.ok(Math.abs(resI.single.doubleRPowerRatio - 2.0) < 1e-12);
  assert.ok(Math.abs(resI.single.doubleVOrIPowerRatio - 4.0) < 1e-12);
});

test('EK 11.4.A.2: Bulb brightness strictly increases with power and series vs. parallel winner flips', () => {
  assert.equal(computeBrightnessNorm(0), 0);
  const bLow = computeBrightnessNorm(3);
  const bMid = computeBrightnessNorm(12);
  const bHigh = computeBrightnessNorm(48);
  assert.ok(bLow > 0 && bLow < bMid && bMid < bHigh && bHigh < 1);

  const seriesRes = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'bulb_brightness',
    bulbTopology: 'series',
    bulbEmfV: 16,
    bulbR1Ohm: 4,
    bulbR2Ohm: 12,
  });

  // Series: I = 1 A -> P1 = 4 W, P2 = 12 W -> larger R (B2) is brighter!
  assert.ok(Math.abs(seriesRes.bulbs.active.bulbs[0].powerW - 4) < 1e-12);
  assert.ok(Math.abs(seriesRes.bulbs.active.bulbs[1].powerW - 12) < 1e-12);
  assert.equal(seriesRes.bulbs.active.bulbs[1].rankLabel, 'Brightest');
  assert.ok(
    seriesRes.bulbs.active.bulbs[1].brightnessNorm >
      seriesRes.bulbs.active.bulbs[0].brightnessNorm,
  );
  assert.ok(
    Math.abs(
      seriesRes.bulbs.active.totalPowerW -
        seriesRes.bulbs.active.totalCurrentA * 16,
    ) < 1e-12,
  );

  const parallelRes = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'bulb_brightness',
    bulbTopology: 'parallel',
    bulbEmfV: 12,
    bulbR1Ohm: 4,
    bulbR2Ohm: 12,
  });

  // Parallel: P1 = 36 W, P2 = 12 W -> smaller R (B1) is brighter!
  assert.ok(Math.abs(parallelRes.bulbs.active.bulbs[0].powerW - 36) < 1e-12);
  assert.ok(Math.abs(parallelRes.bulbs.active.bulbs[1].powerW - 12) < 1e-12);
  assert.equal(parallelRes.bulbs.active.bulbs[0].rankLabel, 'Brightest');
  assert.ok(
    parallelRes.bulbs.active.bulbs[0].brightnessNorm >
      parallelRes.bulbs.active.bulbs[1].brightnessNorm,
  );
});

test('Combo 3-bulb switch opening dims main Bulb 1 and brightens remaining parallel Bulb 2', () => {
  const closed = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'bulb_brightness',
    bulbTopology: 'three_bulb_combo',
    bulbEmfV: 12,
    bulbR1Ohm: 6,
    bulbR2Ohm: 12,
    bulbR3Ohm: 12,
    branch3Closed: true,
  });

  const open = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'bulb_brightness',
    bulbTopology: 'three_bulb_combo',
    bulbEmfV: 12,
    bulbR1Ohm: 6,
    bulbR2Ohm: 12,
    bulbR3Ohm: 12,
    branch3Closed: false,
  });

  // Closed: R_eq = 6 + 6 = 12 Ω -> I1 = 1 A, P1 = 6 W, ΔV_par = 6 V -> P2 = P3 = 3 W
  assert.ok(Math.abs(closed.bulbs.active.bulbs[0].powerW - 6) < 1e-12);
  assert.ok(Math.abs(closed.bulbs.active.bulbs[1].powerW - 3) < 1e-12);
  assert.ok(Math.abs(closed.bulbs.active.bulbs[2].powerW - 3) < 1e-12);

  // Open: R_eq = 6 + 12 = 18 Ω -> I1 = 2/3 A, P1 = 8/3 W (dims), ΔV2 = 8 V -> P2 = 64/12 = 16/3 W (brightens!), P3 = 0
  assert.ok(open.bulbs.active.bulbs[0].powerW < closed.bulbs.active.bulbs[0].powerW);
  assert.ok(open.bulbs.active.bulbs[1].powerW > closed.bulbs.active.bulbs[1].powerW);
  assert.equal(open.bulbs.active.bulbs[2].powerW, 0);
  assert.equal(open.bulbs.active.bulbs[2].active, false);
});

test('Boundary Statement: Motor & Generator obey exact electro-mechanical + thermal power conservation', () => {
  // Normal lifting DC motor
  const motor = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'mech_elec_transfer',
    transferDirection: 'motor_hoist',
    motorEmfV: 16,
    armatureROhm: 1.5,
    motorConstantKm: 4.0,
    loadMassKg: 1.2,
  });

  const expectedI = (1.2 * GRAVITY_G) / 4.0;
  assert.equal(motor.mechElec.isStalled, false);
  assert.ok(Math.abs(motor.mechElec.currentA - expectedI) < 1e-12);
  assert.ok(motor.mechElec.speedMs > 0);
  assert.ok(motor.mechElec.powerMechanicalW > 0);
  assert.ok(motor.mechElec.powerThermalW > 0);
  assert.ok(motor.mechElec.powerBalanceResidualW < 1e-12);

  // Overloaded stalled DC motor: P_mech = 0, 100% thermal
  const stalled = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'mech_elec_transfer',
    transferDirection: 'motor_hoist',
    motorEmfV: 12,
    armatureROhm: 2.0,
    motorConstantKm: 3.0,
    loadMassKg: 5.0,
  });

  assert.equal(stalled.mechElec.isStalled, true);
  assert.equal(stalled.mechElec.speedMs, 0);
  assert.equal(stalled.mechElec.powerMechanicalW, 0);
  assert.ok(Math.abs(stalled.mechElec.currentA - 6.0) < 1e-12);
  assert.ok(Math.abs(stalled.mechElec.powerThermalW - 72.0) < 1e-12);
  assert.ok(stalled.mechElec.powerBalanceResidualW < 1e-12);

  // Generator descending mass: mgv === I²R_load + I²R_arm
  const gen = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'mech_elec_transfer',
    transferDirection: 'generator_drop',
    armatureROhm: 1.5,
    motorConstantKm: 4.0,
    loadMassKg: 2.0,
    generatorLoadROhm: 8.5,
  });

  assert.equal(gen.mechElec.isStalled, false);
  assert.ok(gen.mechElec.powerInputW > 0);
  assert.ok(gen.mechElec.powerElectricalUsefulW > 0);
  assert.ok(gen.mechElec.powerBalanceResidualW < 1e-12);
  assert.ok(Math.abs(gen.mechElec.efficiencyPct - 85.0) < 1e-9);
});

test('Real Battery Maximum Power Transfer Theorem peaks at R_L = r with 50% efficiency', () => {
  const atMatch = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'real_battery',
    batteryEmfV: 12,
    internalROhm: 4,
    loadROhm: 4,
  });

  const under = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'real_battery',
    batteryEmfV: 12,
    internalROhm: 4,
    loadROhm: 1,
  });

  const over = computePower114State({
    ...DEFAULT_POWER114_PARAMS,
    mode: 'real_battery',
    batteryEmfV: 12,
    internalROhm: 4,
    loadROhm: 16,
  });

  assert.equal(atMatch.realBattery.isMatchedLoad, true);
  assert.ok(Math.abs(atMatch.realBattery.powerLoadW - 9.0) < 1e-12);
  assert.ok(Math.abs(atMatch.realBattery.powerInternalW - 9.0) < 1e-12);
  assert.ok(Math.abs(atMatch.realBattery.efficiencyPct - 50.0) < 1e-12);
  assert.ok(atMatch.realBattery.powerBalanceResidualW < 1e-12);

  // Both R_L = r/4 and R_L = 4r yield identical lower power (5.76 W)
  assert.ok(under.realBattery.powerLoadW < atMatch.realBattery.powerLoadW);
  assert.ok(over.realBattery.powerLoadW < atMatch.realBattery.powerLoadW);
  assert.ok(Math.abs(under.realBattery.powerLoadW - over.realBattery.powerLoadW) < 1e-12);
});

test('CED Suggested Skills helpers (2.B, 2.C, 3.B) are complete across all 4 modes', () => {
  for (const mode of [
    'single_element',
    'bulb_brightness',
    'mech_elec_transfer',
    'real_battery',
  ] as const) {
    const p = { ...DEFAULT_POWER114_PARAMS, mode };
    const r = computePower114State(p);
    const pathway = buildSkill2BPathway(p, r);
    const matrix = buildSkill2CMatrix(p, r);
    assert.equal(pathway.steps.length, 4);
    assert.ok(matrix.rows.length >= 3);
  }

  assert.equal(SKILL_2B_QUESTIONS.length, 5);
  assert.equal(SKILL_2C_CHALLENGES.length, 5);
  assert.equal(SKILL_3B_CLAIMS.length, 6);
});
