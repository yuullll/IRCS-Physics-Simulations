import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_MATERIALS,
  DEFAULT_INDUCT134_PARAMS,
  MU_0,
  computeInduct134State,
  type Induct134Params,
} from './induct-13-4';

function makeParams(overrides: Partial<Induct134Params>): Induct134Params {
  return { ...DEFAULT_INDUCT134_PARAMS, ...overrides };
}

test('EK 13.4.A.1.iii & 13.4.A.2: Solenoid inductance matches μ_core N² A / ℓ, is independent of I, and ½LI² ≡ u_B·Vol', () => {
  const N = 300;
  const lCm = 20; // 0.2 m
  const rCm = 4; // 0.04 m -> A = 0.0016 π m²
  const I = 5.0;
  const muCore = CORE_MATERIALS.ferrite.muRel * MU_0;

  const s1 = computeInduct134State(
    makeParams({ mode: 'solenoid_builder', turnsN: N, lengthCm: lCm, radiusCm: rCm, coreMaterial: 'ferrite', builderCurrentA: I })
  ).solenoid;
  const expectedL = (muCore * N * N * Math.PI * 0.04 * 0.04) / 0.2;
  assert.ok(Math.abs(s1.inductanceH - expectedL) < 1e-10);
  assert.ok(Math.abs(s1.energyStoredMJ - s1.energyFromDensityMJ) < 1e-6);

  // Doubling current I leaves L unchanged and quadruples U_L
  const s2 = computeInduct134State(
    makeParams({ mode: 'solenoid_builder', turnsN: N, lengthCm: lCm, radiusCm: rCm, coreMaterial: 'ferrite', builderCurrentA: 2 * I })
  ).solenoid;
  assert.equal(s2.inductanceH, s1.inductanceH);
  assert.ok(Math.abs(s2.energyStoredMJ / s1.energyStoredMJ - 4.0) < 1e-6);

  // Doubling N quadruples L_sol
  const sDoubleN = computeInduct134State(
    makeParams({ mode: 'solenoid_builder', turnsN: 2 * N, lengthCm: lCm, radiusCm: rCm, coreMaterial: 'ferrite', builderCurrentA: I })
  ).solenoid;
  assert.ok(Math.abs(sDoubleN.inductanceH / s1.inductanceH - 4.0) < 1e-6);
});

test('EK 13.4.A.3: Self-induced emf obeys ℰ_i = -L dI/dt (negative on rise, 0 on steady plateau, positive kick on drop)', () => {
  const L_mH = 200; // 0.2 H
  const peakA = 7.0;
  const T = 4.0; // ramp-up 0..1.4s (slope +5 A/s), plateau 1.4..2.6s (0), ramp-down 2.6..3.4s (slope -8.75 A/s)

  const rise = computeInduct134State(
    makeParams({ mode: 'back_emf_lab', waveform: 'trapezoid', inductanceMH: L_mH, peakCurrentA: peakA, periodSec: T, simTimeSec: 0.7 })
  ).backEmf;
  assert.ok(Math.abs(rise.emfNowV + 1.0) < 1e-6); // -0.2 * (+5) = -1.0 V
  assert.equal(rise.trend, 'rising');

  const steady = computeInduct134State(
    makeParams({ mode: 'back_emf_lab', waveform: 'trapezoid', inductanceMH: L_mH, peakCurrentA: peakA, periodSec: T, simTimeSec: 2.0 })
  ).backEmf;
  assert.equal(steady.iNowA, peakA);
  assert.equal(steady.emfNowV, 0);
  assert.equal(steady.trend, 'steady');

  const fall = computeInduct134State(
    makeParams({ mode: 'back_emf_lab', waveform: 'trapezoid', inductanceMH: L_mH, peakCurrentA: peakA, periodSec: T, simTimeSec: 3.0 })
  ).backEmf;
  assert.ok(Math.abs(fall.emfNowV - 1.75) < 1e-6); // -0.2 * (-8.75) = +1.75 V
  assert.equal(fall.trend, 'falling');
});

test('EK 13.4.A.2.i–ii Resistor Transfer: U_L(t) + E_thermal(t) ≡ ½ L I₀² at all times and τ = L/R', () => {
  const res = computeInduct134State(
    makeParams({ mode: 'energy_resistor', dischargeL_mH: 200, dischargeR_Ohm: 4.0, dischargeI0_A: 5.0, simTimeSec: 1.5 })
  ).resistorTransfer;
  // L = 0.2 H, R = 4 Ω -> τ = 0.05 s; U_0 = 0.5 * 0.2 * 25 = 2.5 J = 2500 mJ
  assert.ok(Math.abs(res.tauSec - 0.05) < 1e-9);
  assert.ok(Math.abs(res.u0MJ - 2500) < 1e-6);
  assert.ok(Math.abs(res.uLNowMJ + res.eThermalNowMJ - res.u0MJ) < 1e-6);
});

test('EK 13.4.A.2.i–ii Capacitor LC Transfer: U_L(t) + U_C(t) ≡ ½ L I₀² and V_max = I₀ √(L/C)', () => {
  const lc = computeInduct134State(
    makeParams({ mode: 'energy_capacitor', lcInductance_mH: 100, lcCapacitance_uF: 400, lcI0_A: 4.0, simTimeSec: 1.5 })
  ).capacitorTransfer;
  // L = 0.1 H, C = 4e-4 F -> √(L/C) = √250, V_max = 4 * √250; at t=1.5s of 6s visual cycle -> phase = π/2 (pure capacitor!)
  const expectedVmax = 4.0 * Math.sqrt(0.1 / 4e-4);
  assert.ok(Math.abs(lc.vCapMaxV - expectedVmax) < 1e-6);
  assert.ok(Math.abs(lc.uLNowMJ) < 1e-5);
  assert.ok(Math.abs(lc.uCNowMJ - lc.uTotalMJ) < 1e-5);
  assert.ok(Math.abs(lc.uLNowMJ + lc.uCNowMJ - lc.uTotalMJ) < 1e-6);
});
