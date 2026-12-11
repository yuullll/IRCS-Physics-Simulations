import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FORCE133_PARAMS,
  GRAVITY_G,
  computeForce133State,
  type Force133Params,
} from './force-13-3';

function makeParams(overrides: Partial<Force133Params>): Force133Params {
  return { ...DEFAULT_FORCE133_PARAMS, ...overrides };
}

test('EK 13.3.A.1–2: Loop transit brakes leftward on entry AND exit, exerts zero force on outside segments & zero when fully inside', () => {
  const B = 1.0;
  const wCm = 20; // 0.2 m
  const aCm = 15;
  const zoneCm = 45;
  const R = 1.0;
  const v = 5.0; // expected |F_B| = B^2 w^2 v / R = 1 * 0.04 * 5 / 1 = 0.2 N

  // Entering: leading edge at 8 cm (inside), trailing at -7 cm (outside)
  const enter = computeForce133State(
    makeParams({ mode: 'loop_transit', fieldB_T: B, loopWidthCm: wCm, loopLengthCm: aCm, zoneLengthCm: zoneCm, resistanceOhm: R, transitSpeedMs: v, transitPosCm: 8 })
  ).transit;
  assert.equal(enter.phase, 'entering');
  assert.equal(enter.currentDirLabel, 'CCW (+)');
  assert.ok(Math.abs(enter.netForceXN + 0.2) < 1e-9);
  assert.equal(enter.netForceYN, 0);
  const trailSegEnter = enter.segments.find((s) => s.id === 'trailing');
  assert.equal(trailSegEnter?.inField, false);
  assert.equal(trailSegEnter?.fxN, 0);

  // Fully inside: leading edge at 30 cm, trailing at 15 cm
  const inside = computeForce133State(
    makeParams({ mode: 'loop_transit', fieldB_T: B, loopWidthCm: wCm, loopLengthCm: aCm, zoneLengthCm: zoneCm, resistanceOhm: R, transitSpeedMs: v, transitPosCm: 30 })
  ).transit;
  assert.equal(inside.phase, 'fully_inside');
  assert.equal(inside.currentA, 0);
  assert.equal(inside.netForceXN, 0);

  // Exiting: leading edge at 52 cm (outside), trailing at 37 cm (inside) -> CW current, STILL leftward -0.2 N!
  const exit = computeForce133State(
    makeParams({ mode: 'loop_transit', fieldB_T: B, loopWidthCm: wCm, loopLengthCm: aCm, zoneLengthCm: zoneCm, resistanceOhm: R, transitSpeedMs: v, transitPosCm: 52 })
  ).transit;
  assert.equal(exit.phase, 'exiting');
  assert.equal(exit.currentDirLabel, 'CW (−)');
  assert.ok(Math.abs(exit.netForceXN + 0.2) < 1e-9);
  const leadSegExit = exit.segments.find((s) => s.id === 'leading');
  assert.equal(leadSegExit?.inField, false);
  assert.equal(leadSegExit?.fxN, 0);
});

test('EK 13.3.A.3–4: Coasting ODE obeys τ = mR/(B²w²), x_max = v₀τ, and exact energy conservation K(t) + E_th(t) ≡ K₀', () => {
  const B = 1.0;
  const wCm = 20; // 0.2 m
  const R = 2.0;
  const mG = 80; // 0.08 kg
  const v0 = 10.0;
  // dragK = 1 * 0.04 / 2 = 0.02 N·s/m -> tau = 0.08 / 0.02 = 4.0 s -> x_max = 40 m
  const coast = computeForce133State(
    makeParams({ mode: 'coasting_ode', fieldB_T: B, loopWidthCm: wCm, resistanceOhm: R, massGrams: mG, coastV0Ms: v0, simTimeSec: 4.0 })
  ).coasting;
  assert.ok(Math.abs(coast.tauSec - 4.0) < 1e-9);
  assert.ok(Math.abs(coast.xMaxM - 40.0) < 1e-9);
  assert.ok(Math.abs(coast.vNowMs - v0 / Math.E) < 1e-6);
  assert.ok(Math.abs(coast.kNowJ + coast.eThermalJ - coast.k0J) < 1e-9);
});

test('EK 13.3.A.4 & Skill 2.D: Falling loop terminal speed obeys v_T = mgR/(B²w²), scales as 1/B², and decelerates if v₀ > v_T', () => {
  const fall1 = computeForce133State(
    makeParams({ mode: 'falling_terminal', fieldB_T: 0.5, loopWidthCm: 25, resistanceOhm: 1.0, massGrams: 50, fallV0Ms: 0, simTimeSec: 0 })
  ).falling;
  const fall2 = computeForce133State(
    makeParams({ mode: 'falling_terminal', fieldB_T: 1.0, loopWidthCm: 25, resistanceOhm: 1.0, massGrams: 50, fallV0Ms: 0, simTimeSec: 0 })
  ).falling;
  const expectedVT2 = (0.05 * GRAVITY_G * 1.0) / (1.0 * 0.0625);
  assert.ok(Math.abs(fall2.vTerminalMs - expectedVT2) < 1e-6);
  assert.ok(Math.abs(fall1.vTerminalMs / fall2.vTerminalMs - 4.0) < 1e-6);

  // Dropped faster than v_T -> upward net acceleration (aNowMs2 < 0 since downward positive)
  const fastFall = computeForce133State(
    makeParams({ mode: 'falling_terminal', fieldB_T: 1.0, loopWidthCm: 25, resistanceOhm: 1.0, massGrams: 50, fallV0Ms: expectedVT2 * 1.5, simTimeSec: 0 })
  ).falling;
  assert.ok(fastFall.aNowMs2 < 0);
  assert.ok(fastFall.fBrakeUpN > fastFall.mgN);
});

test('EK 13.3.A.2: Rotational magnetic braking torque strictly opposes spin ω and dissipates rotational kinetic energy', () => {
  const rot = computeForce133State(
    makeParams({ mode: 'rotational_torque', fieldB_T: 1.0, loopWidthCm: 25, loopLengthCm: 20, rotTurnsN: 15, resistanceOhm: 1.0, rotOmega0RadS: 10.0, rotInertiaGm2: 2.0, simTimeSec: 0.8 })
  ).rotational;
  assert.ok(rot.omegaNowRadS < 10.0);
  assert.ok(rot.torqueBrakeNm <= 0);
  assert.ok(rot.eThermalJ > 0);
  assert.ok(Math.abs(rot.kRotNowJ + rot.eThermalJ - rot.kRot0J) < 1e-9);
});
