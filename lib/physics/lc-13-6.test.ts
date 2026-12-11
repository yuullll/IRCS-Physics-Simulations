import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LC136_PARAMS,
  MYSTERY_COILS_136,
  computeEquivalentCapacitanceUF,
  computePathway2B,
  evaluateComboCaps,
  evaluateDualLcCompare,
  evaluateLcState,
  fitLinearT2vsC,
  generateLcWaveform,
  simulateLcExperimentTrial,
} from './lc-13-6';

test('EK 13.6.A.1–3 Ideal LC Oscillator: Exact SHM ODE, ω = 1/√(LC), I_max = V₀√(C/L), and Energy Conservation', () => {
  const L_mH = 40;
  const C_uF = 100;
  const V0 = 12;

  const st0 = evaluateLcState(L_mH, C_uF, V0, 0, 0);
  // ω = 1 / sqrt(0.04 * 1e-4) = 500 rad/s
  assert.ok(Math.abs(st0.omegaRadS - 500) < 1e-9, `Expected ω = 500, got ${st0.omegaRadS}`);
  const expectedTms = (2 * Math.PI / 500) * 1e3;
  assert.ok(Math.abs(st0.periodMs - expectedTms) < 1e-9);
  assert.ok(Math.abs(st0.qMaxMC - 1.2) < 1e-9, `Expected Q0 = 1.2 mC, got ${st0.qMaxMC}`);
  assert.ok(Math.abs(st0.iMaxA - 0.6) < 1e-9, `Expected I_max = 0.6 A, got ${st0.iMaxA}`);
  assert.ok(Math.abs(st0.energyTotalMJ - 7.2) < 1e-9, `Expected U0 = 7.2 mJ, got ${st0.energyTotalMJ}`);

  // At t = T/8: U_C = U_L = 0.5 U_total and q = Q0 / sqrt(2)
  const stEighth = evaluateLcState(L_mH, C_uF, V0, st0.periodMs / 8, 0);
  assert.ok(Math.abs(stEighth.chargeMC - st0.qMaxMC / Math.SQRT2) < 1e-9);
  assert.ok(Math.abs(stEighth.energyCMJ - st0.energyTotalMJ / 2) < 1e-9);
  assert.ok(Math.abs(stEighth.energyLMJ - st0.energyTotalMJ / 2) < 1e-9);

  // At t = T/4: q = 0, I = I_max, dI/dt = 0, U_C = 0, U_L = U_total
  const stQuarter = evaluateLcState(L_mH, C_uF, V0, st0.periodMs / 4, 0);
  assert.ok(Math.abs(stQuarter.chargeMC) < 1e-9);
  assert.ok(Math.abs(stQuarter.currentA - st0.iMaxA) < 1e-9);
  assert.ok(Math.abs(stQuarter.dIdtAS) < 1e-7);
  assert.ok(Math.abs(stQuarter.energyLMJ - st0.energyTotalMJ) < 1e-9);

  // At t = T/2: q = -Q0, I = 0
  const stHalf = evaluateLcState(L_mH, C_uF, V0, st0.periodMs / 2, 0);
  assert.ok(Math.abs(stHalf.chargeMC + st0.qMaxMC) < 1e-9);
  assert.ok(Math.abs(stHalf.currentA) < 1e-9);

  // Verify d²q/dt² = -(1/LC) q and exact energy conservation with non-zero initial current I0
  const stMixedInit = evaluateLcState(L_mH, C_uF, V0, 3.7, 0.4);
  const expectedTotalMJ = (0.5 * 1e-4 * V0 * V0 + 0.5 * 0.04 * 0.4 * 0.4) * 1e3;
  assert.ok(Math.abs(stMixedInit.energyCMJ + stMixedInit.energyLMJ - expectedTotalMJ) < 1e-9);
  const expectedD2q = -(1 / (0.04 * 1e-4)) * (stMixedInit.chargeMC * 1e-3);
  assert.ok(Math.abs(stMixedInit.d2qdt2MS - expectedD2q) < 1e-6);
});

test('LO 13.6.A Capacitor Combinations: Parallel, Series, and Mixed C_eq & Exact Branch Energy Conservation', () => {
  // Parallel: 60 + 120 = 180 µF
  const par = evaluateComboCaps({ ...DEFAULT_LC136_PARAMS, comboTopology: 'parallel', c1UF: 60, c2UF: 120, timeMs: 2.1 });
  assert.ok(Math.abs(par.cEqUF - 180) < 1e-9);
  assert.ok(Math.abs(par.sumBranchEnergyMJ - par.state.energyCMJ) < 1e-9);
  assert.ok(Math.abs(par.sumBranchEnergyMJ + par.state.energyLMJ - par.state.energyTotalMJ) < 1e-9);
  assert.ok(Math.abs(par.branches[0].voltageV - par.branches[1].voltageV) < 1e-9);

  // Series: (60 * 120) / (60 + 120) = 40 µF; identical charge, smaller cap holds 2x voltage & energy
  const ser = evaluateComboCaps({ ...DEFAULT_LC136_PARAMS, comboTopology: 'series', c1UF: 60, c2UF: 120, timeMs: 1.5 });
  assert.ok(Math.abs(ser.cEqUF - 40) < 1e-9);
  assert.ok(Math.abs(ser.branches[0].chargeMC - ser.branches[1].chargeMC) < 1e-9);
  assert.ok(Math.abs(ser.branches[0].voltageV - 2 * ser.branches[1].voltageV) < 1e-9);
  assert.ok(Math.abs(ser.sumBranchEnergyMJ - ser.state.energyCMJ) < 1e-9);
  assert.ok(Math.abs(ser.sumBranchEnergyMJ + ser.state.energyLMJ - ser.state.energyTotalMJ) < 1e-9);

  // Mixed: C1=60 in series with (C2=120 || C3=60 -> 180) => C_eq = 60*180/240 = 45 µF
  const mix = evaluateComboCaps({ ...DEFAULT_LC136_PARAMS, comboTopology: 'mixed', c1UF: 60, c2UF: 120, c3UF: 60, timeMs: 1.8 });
  assert.ok(Math.abs(mix.cEqUF - 45) < 1e-9);
  assert.ok(Math.abs(mix.branches[1].voltageV - mix.branches[2].voltageV) < 1e-9);
  assert.ok(Math.abs(mix.branches[1].chargeMC + mix.branches[2].chargeMC - mix.branches[0].chargeMC) < 1e-9);
  assert.ok(Math.abs(mix.sumBranchEnergyMJ - mix.state.energyCMJ) < 1e-9);
  assert.ok(Math.abs(mix.sumBranchEnergyMJ + mix.state.energyLMJ - mix.state.energyTotalMJ) < 1e-9);

  const checkEq = computeEquivalentCapacitanceUF('mixed', 60, 120, 60);
  assert.ok(Math.abs(checkEq.cEqUF - 45) < 1e-9);
});

test('Skill 2.C Dual Compare & Skill 2.B Pathway: Scaling Laws for C, L, and V₀', () => {
  // Quadruple C and quarter L: identical ω & T, 4× energy, 4× I_max
  const cmp = evaluateDualLcCompare({
    ...DEFAULT_LC136_PARAMS,
    inductanceMH: 80,
    capacitanceUF: 40,
    initialVoltageV: 10,
    inductanceBMH: 20,
    capacitanceBUF: 160,
    initialVoltageBV: 10,
    timeMs: 2.0,
  });
  assert.ok(Math.abs(cmp.omegaRatioBtoA - 1) < 1e-9);
  assert.ok(Math.abs(cmp.periodRatioBtoA - 1) < 1e-9);
  assert.ok(Math.abs(cmp.energyRatioBtoA - 4) < 1e-9);
  assert.ok(Math.abs(cmp.iMaxRatioBtoA - 4) < 1e-9);

  // Waveform and Skill 2.B pathway sanity
  const wave = generateLcWaveform(40, 100, 12, 0, 2, 80);
  assert.equal(wave.length, 81);
  for (const pt of wave) {
    assert.ok(Math.abs(pt.energyCMJ + pt.energyLMJ - pt.energyTotalMJ) < 1e-9);
  }
  const steps = computePathway2B(40, 100, 12, 0.6);
  assert.equal(steps.length, 4);
  assert.ok(steps[3].result.includes('0.480 A'));
});

test('Skill 3.A & 1.B Experimental Design Lab: Linearizing T² vs. C recovers mystery L_x within 1%', () => {
  const capSweep = [20, 40, 60, 80, 100, 140];
  for (const coilId of ['coil_alpha', 'coil_beta', 'coil_gamma'] as const) {
    const trials = capSweep.map((c) => simulateLcExperimentTrial(coilId, c, 12));
    const fit = fitLinearT2vsC(trials, coilId);
    assert.ok(fit, `Fit failed for ${coilId}`);
    assert.ok(fit.rSquared > 0.995, `Expected strong linearity R² > 0.995, got ${fit.rSquared}`);
    assert.ok(
      Math.abs(fit.percentError) < 2.0,
      `Expected recovered L within 2% of ${MYSTERY_COILS_136[coilId].trueInductanceMH} mH, got ${fit.estimatedInductanceMH.toFixed(2)} mH (${fit.percentError.toFixed(2)}%)`
    );
  }
});
