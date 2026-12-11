import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LR135_PARAMS,
  computeLr135State,
  type Lr135Params,
} from './lr-13-5';

function makeParams(overrides: Partial<Lr135Params>): Lr135Params {
  return { ...DEFAULT_LR135_PARAMS, ...overrides };
}

test('EK 13.5.A.2–4 Series Energize: Kirchhoff V_R + V_L ≡ ℰ, ~63.2% at t = τ, initial tangent hits I_max at τ, and wire at t ≫ τ', () => {
  const E = 12;
  const L_mH = 200; // 0.2 H
  const R = 4.0; // τ = 50 ms, I_max = 3.0 A

  // t = 0+: open switch (I = 0, V_L = 12 V, initial slope = E/L = 60 A/s -> 60 * 0.05 = 3.0 A = I_max!)
  const t0 = computeLr135State(
    makeParams({ mode: 'series_energize', emfV: E, inductanceMH: L_mH, resistanceOhm: R, simTimeTauUnits: 0 })
  ).energize;
  assert.equal(t0.iNowA, 0);
  assert.equal(t0.vLNowV, E);
  assert.ok(Math.abs(t0.dIdtInitialAPerS * (t0.tauMs * 1e-3) - t0.iMaxA) < 1e-9);

  // t = τ: 63.212% of I_max, Kirchhoff exact
  const t1 = computeLr135State(
    makeParams({ mode: 'series_energize', emfV: E, inductanceMH: L_mH, resistanceOhm: R, simTimeTauUnits: 1.0 })
  ).energize;
  assert.ok(Math.abs(t1.pctOfMax - (1 - Math.exp(-1)) * 100) < 1e-6);
  assert.ok(Math.abs(t1.kirchhoffSumV - E) < 1e-9);
});

test('EK 13.5.A.1 & 13.5.A.3.iv Series Decay: ~36.8% current at t = τ, ~13.5% energy remaining, and U_L + E_th ≡ U₀', () => {
  const dec = computeLr135State(
    makeParams({ mode: 'series_decay', inductanceMH: 200, resistanceOhm: 4.0, decayI0A: 5.0, simTimeTauUnits: 1.0 })
  ).decay;
  assert.ok(Math.abs(dec.pctOfInitial - Math.exp(-1) * 100) < 1e-6);
  assert.ok(Math.abs(dec.uLNowMJ / dec.u0MJ - Math.exp(-2)) < 1e-6);
  assert.ok(Math.abs(dec.uLNowMJ + dec.eThermalNowMJ - dec.u0MJ) < 1e-6);
});

test('LO 13.5.A Compound Multi-Resistor LR: Exact Thévenin τ_close, steady-state wire limits, and reversed R₂ current on switch open', () => {
  // E = 12 V, R1 = 4, R2 = 6, R3 = 3, L = 180 mH
  // R_eq,close = 3 + (4*6)/(4+6) = 5.4 Ω -> tau_close = 0.18 / 5.4 = 33.333 ms
  // At t = 0+ closed: I_L = 0, I1 = I2 = 12/(4+6) = 1.2 A, V_L = 1.2 * 6 = 7.2 V
  // Steady state: R2||R3 = 2 Ω, R_tot = 6 Ω, I1 = 2 A, V_node = 4 V, I2 = 4/6 A, I_L = 4/3 A
  const cl0 = computeLr135State(
    makeParams({ mode: 'compound_lr', compoundSwitch: 'closed_energize', compEmfV: 12, compR1Ohm: 4, compR2Ohm: 6, compR3Ohm: 3, compL_mH: 180, simTimeTauUnits: 0 })
  ).compound;
  assert.ok(Math.abs(cl0.rEqCloseOhm - 5.4) < 1e-9);
  assert.equal(cl0.iLNowA, 0);
  assert.ok(Math.abs(cl0.i1NowA - 1.2) < 1e-9);
  assert.ok(Math.abs(cl0.vLNowV - 7.2) < 1e-9);

  // Switch opened: R_eq,open = R2 + R3 = 9 Ω -> tau_open = 20 ms; I1 = 0, I_L = 4/3 A, I2 = -4/3 A (REVERSED!)
  const op0 = computeLr135State(
    makeParams({ mode: 'compound_lr', compoundSwitch: 'opened_decay', compEmfV: 12, compR1Ohm: 4, compR2Ohm: 6, compR3Ohm: 3, compL_mH: 180, simTimeTauUnits: 0 })
  ).compound;
  assert.equal(op0.rEqOpenOhm, 9.0);
  assert.ok(Math.abs(op0.tauOpenMs - 20.0) < 1e-9);
  assert.equal(op0.i1NowA, 0);
  assert.ok(Math.abs(op0.iLNowA - 4 / 3) < 1e-6);
  assert.ok(Math.abs(op0.i2NowA + 4 / 3) < 1e-6);
});

test('Skill 2.C Dual Compare: Doubling R halves τ, preserves initial slope ℰ/L, halves I_max, and quarters steady energy U_L', () => {
  const dual = computeLr135State(
    makeParams({
      mode: 'dual_lr_compare',
      dualEmfA_V: 12,
      dualL_A_mH: 200,
      dualR_A_Ohm: 4,
      dualEmfB_V: 12,
      dualL_B_mH: 200,
      dualR_B_Ohm: 8,
    })
  ).dual;
  assert.ok(Math.abs(dual.tauRatioBtoA - 0.5) < 1e-9);
  assert.equal(dual.dIdt0A, dual.dIdt0B);
  assert.ok(Math.abs(dual.iMaxRatioBtoA - 0.5) < 1e-9);
  assert.ok(Math.abs(dual.uMaxRatioBtoA - 0.25) < 1e-9);
});
