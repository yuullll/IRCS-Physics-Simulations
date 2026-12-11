import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INDUCT132_PARAMS,
  SPEED_OF_LIGHT,
  computeInduct132State,
  type Induct132Params,
} from './induct-13-2';

function makeParams(overrides: Partial<Induct132Params>): Induct132Params {
  return { ...DEFAULT_INDUCT132_PARAMS, ...overrides };
}

test('EK 13.2.A.1.i,iii & 13.2.A.2: Trapezoid B(t) yields exact -NA dB/dt, zero on plateau, and Lenz sign reversal on ramp-down', () => {
  const N = 25;
  const rCm = 10; // A = 0.01 π m²
  const A = Math.PI * 0.01;
  const B0 = 100; // mT
  const T = 4.0; // ramp-up 0..1.4s, plateau 1.4..2.6s, ramp-down 2.6..3.6s

  // During ramp-up (t = 0.5 s): dB/dt = +100/1.4 mT/s -> ℰ < 0 (CW, opposing -z B_ind)
  const up = computeInduct132State(
    makeParams({ mode: 'changing_b_coil', waveform: 'ramp_trapezoid', peakFieldMT: B0, coilTurnsN: N, coilRadiusCm: rCm, waveformPeriodSec: T, simTimeSec: 0.5 })
  ).changingB;
  const expectedUpEmf = -N * A * (B0 / (0.35 * T));
  assert.ok(Math.abs(up.emfMilliV - expectedUpEmf) < 1e-6);
  assert.equal(up.fluxTrend, 'increasing');
  assert.equal(up.inducedCurrentDir, 'CW (−)');

  // During flat plateau (t = 2.0 s): dB/dt = 0 -> ℰ = 0 despite maximum B = 100 mT!
  const flat = computeInduct132State(
    makeParams({ mode: 'changing_b_coil', waveform: 'ramp_trapezoid', peakFieldMT: B0, coilTurnsN: N, coilRadiusCm: rCm, waveformPeriodSec: T, simTimeSec: 2.0 })
  ).changingB;
  assert.equal(flat.bNowMT, B0);
  assert.equal(flat.emfMilliV, 0);
  assert.equal(flat.currentMilliA, 0);

  // During steeper ramp-down (t = 3.0 s): dB/dt = -100/1.0 mT/s -> ℰ > 0 (CCW, supporting +z B_ind)
  const down = computeInduct132State(
    makeParams({ mode: 'changing_b_coil', waveform: 'ramp_trapezoid', peakFieldMT: B0, coilTurnsN: N, coilRadiusCm: rCm, waveformPeriodSec: T, simTimeSec: 3.0 })
  ).changingB;
  const expectedDownEmf = -N * A * (-B0 / (0.25 * T));
  assert.ok(Math.abs(down.emfMilliV - expectedDownEmf) < 1e-6);
  assert.equal(down.fluxTrend, 'decreasing');
  assert.equal(down.inducedCurrentDir, 'CCW (+)');
});

test('EK 13.2.A.1.ii: Motional rail obeys |ℰ| = Bℓv and exact energy balance P_mech ≡ P_elec; AC generator obeys NBAω sin(ωt)', () => {
  const rail = computeInduct132State(
    makeParams({
      mode: 'motional_rails',
      motionalSubMode: 'sliding_bar',
      railFieldMT: -200, // 0.2 T into page
      railLengthCm: 25, // 0.25 m
      barVelocityMs: 4.0,
      railResistanceOhm: 2.0,
    })
  ).motional;
  // |ℰ| = 0.2 * 0.25 * 4 = 0.2 V = 200 mV; I = 100 mA; P = 20 mW
  assert.ok(Math.abs(rail.emfMilliV - 200) < 1e-6);
  assert.ok(Math.abs(rail.currentMilliA - 100) < 1e-6);
  assert.ok(Math.abs(rail.mechPowerMilliW - rail.elecPowerMilliW) < 1e-6);
  assert.ok(Math.abs(rail.elecPowerMilliW - 20) < 1e-6);

  // AC generator at θ = π/2 (t = π/(2ω)): Φ = 0 and ℰ = +NBAω
  const omega = 4.0;
  const gen = computeInduct132State(
    makeParams({
      mode: 'motional_rails',
      motionalSubMode: 'ac_generator',
      railFieldMT: 100, // 0.1 T
      railLengthCm: 20, // A = 0.04 m²
      genTurnsN: 25,
      genOmegaRadS: omega,
      simTimeSec: Math.PI / (2 * omega),
    })
  ).motional;
  const expectedPeakMilliV = 25 * 0.1 * 0.04 * omega * 1e3; // 400 mV
  assert.ok(Math.abs(gen.fluxSingleMilliWb) < 1e-6);
  assert.ok(Math.abs(gen.emfMilliV - expectedPeakMilliV) < 1e-5);
});

test('EK 13.2.A.3: Induced circular electric field matches (r/2)|dB/dt| inside, (R²/2r)|dB/dt| outside, and ∮ E·dℓ ≡ -dΦ_B/dt', () => {
  const Rcm = 6.0;
  const dBdt = 20.0; // T/s

  // Inside at r = 3 cm (0.03 m): |E| = 0.5 * 0.03 * 20 = 0.3 V/m
  const inside = computeInduct132State(
    makeParams({ mode: 'induced_efield', solRegionRadiusCm: Rcm, probeRadiusCm: 3.0, dBdtTPerS: dBdt })
  ).inducedE;
  assert.equal(inside.isInside, true);
  assert.ok(Math.abs(inside.eFieldVPerM + 0.3) < 1e-9);
  assert.ok(Math.abs(inside.circulationCheckMilliV - inside.emfAroundLoopMilliV) < 1e-6);

  // Outside at r = 12 cm (0.12 m = 2R): |E| = (0.06² * 20) / (2 * 0.12) = 0.3 V/m (same as at R/2!)
  const outside = computeInduct132State(
    makeParams({ mode: 'induced_efield', solRegionRadiusCm: Rcm, probeRadiusCm: 12.0, dBdtTPerS: dBdt })
  ).inducedE;
  assert.equal(outside.isInside, false);
  assert.ok(Math.abs(outside.eFieldVPerM + 0.3) < 1e-9);
  assert.ok(Math.abs(outside.circulationCheckMilliV - outside.emfAroundLoopMilliV) < 1e-6);
});

test('EK 13.2.A.4: Maxwell constant 1/√(ε₀μ₀) matches speed of light c ≈ 2.998×10⁸ m/s', () => {
  const wave = computeInduct132State(
    makeParams({ mode: 'em_wave_maxwell', mediumIndexN: 1.0 })
  ).emWave;
  assert.ok(Math.abs(SPEED_OF_LIGHT - 2.99792458e8) < 100);
  assert.equal(wave.vMediumMs, SPEED_OF_LIGHT);

  const glass = computeInduct132State(
    makeParams({ mode: 'em_wave_maxwell', mediumIndexN: 1.5 })
  ).emWave;
  assert.ok(Math.abs(glass.vMediumMs - SPEED_OF_LIGHT / 1.5) < 1);
});
