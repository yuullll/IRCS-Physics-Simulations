import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUBIC_PERIOD_CONSTANT,
  CUBIC_REF_DIST,
  DEFAULT_SHM71_PARAMS,
  GRAVITY_G,
  SKILL_3B_QUESTIONS,
  SKILL_3C_QUESTIONS,
  WATER_DENSITY,
  computeExactPendulumPeriod,
  computeMode1Period,
  computeShm71State,
  evaluateShm71AtTime,
  type Shm71Params,
} from './shm-7-1';

test('EK 7.1.A.1 & 7.1.A.2: Linear spring satisfies SHM with amplitude-independent period while non-SHM periodic laws do not', () => {
  // Linear SHM at two amplitudes A = 0.5 m and A = 1.0 m
  const lin1 = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'periodic_vs_shm',
    forceLaw: 'linear_shm',
    massKg: 2.0,
    stiffnessK: 50,
    amplitudeM: 0.5,
  });
  const lin2 = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'periodic_vs_shm',
    forceLaw: 'linear_shm',
    massKg: 2.0,
    stiffnessK: 50,
    amplitudeM: 1.0,
  });

  assert.equal(lin1.criteria.isPeriodic, true);
  assert.equal(lin1.criteria.isRestoringForce, true);
  assert.equal(lin1.criteria.isLinearProportional, true);
  assert.equal(lin1.criteria.isExactShm, true);
  assert.ok(Math.abs(lin1.criteria.rSquaredLinearity - 1) < 1e-9);
  assert.ok(lin1.criteria.periodSec !== null && lin2.criteria.periodSec !== null);
  assert.ok(Math.abs(lin1.criteria.periodSec - lin2.criteria.periodSec) < 1e-9);

  // Constant-force V-ramp: periodic & restoring, NOT SHM; doubling A scales period by sqrt(2)
  const v1 = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'periodic_vs_shm',
    forceLaw: 'constant_v',
    amplitudeM: 0.5,
  });
  const v2 = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'periodic_vs_shm',
    forceLaw: 'constant_v',
    amplitudeM: 1.0,
  });
  assert.equal(v1.criteria.isPeriodic, true);
  assert.equal(v1.criteria.isRestoringForce, true);
  assert.equal(v1.criteria.isLinearProportional, false);
  assert.equal(v1.criteria.isExactShm, false);
  assert.ok(v1.criteria.periodSec && v2.criteria.periodSec);
  assert.ok(Math.abs(v2.criteria.periodSec / v1.criteria.periodSec - Math.SQRT2) < 1e-6);

  // Cubic hardening spring: RK4 period matches exact elliptic-integral formula and scales as 1/A
  const m = 2.0;
  const k = 32;
  const A = 0.8;
  const cubic = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'periodic_vs_shm',
    forceLaw: 'cubic_hardening',
    massKg: m,
    stiffnessK: k,
    amplitudeM: A,
  });
  const beta = k / (CUBIC_REF_DIST * CUBIC_REF_DIST);
  const analyticT = CUBIC_PERIOD_CONSTANT / (A * Math.sqrt(beta / m));
  assert.equal(cubic.criteria.isPeriodic, true);
  assert.equal(cubic.criteria.isExactShm, false);
  assert.ok(cubic.criteria.periodSec !== null);
  assert.ok(Math.abs(cubic.criteria.periodSec - analyticT) / analyticT < 0.002);

  // Wall-bounce puck: periodic, zero restoring force inside interval, T proportional to A
  const wall1 = computeMode1Period('wall_bounce', 2.0, 32, 0.5);
  const wall2 = computeMode1Period('wall_bounce', 2.0, 32, 1.0);
  assert.ok(Math.abs(wall2 / wall1 - 2.0) < 1e-9);
});

test('EK 7.1.A.2.ii: Equilibrium shift under gravity/incline/bias keeps ΣF = 0 at x_eq and F_net = −k Δx invariant', () => {
  const params: Shm71Params = {
    ...DEFAULT_SHM71_PARAMS,
    mode: 'equilibrium_shift',
    massKg: 2.5,
    stiffnessK: 40,
    amplitudeM: 0.6,
    inclineDeg: 90,
    externalBiasN: 5.0,
  };
  const state = computeShm71State(params);
  const expectedEq = (2.5 * GRAVITY_G + 5.0) / 40;

  assert.ok(Math.abs(state.equilibrium.xEquilibriumM - expectedEq) < 1e-9);
  assert.equal(state.equilibrium.fNetAtEqN, 0);
  assert.ok(Math.abs(state.equilibrium.fSpringAtEqN + state.equilibrium.fConstantTotalN) < 1e-9);
  assert.equal(state.criteria.isExactShm, true);

  // Check instant force law at arbitrary time: F_net = F_spring + F_const === -k * dx
  const snap = evaluateShm71AtTime(params, 0.37);
  assert.ok(Math.abs(snap.fSpring + snap.fConst - snap.fNet) < 1e-9);
  assert.ok(Math.abs(snap.fNet - -params.stiffnessK * snap.dx) < 1e-9);
  assert.equal(snap.isOppositeDirection, true);
});

test('EK 7.1.A.2.i & Skill 2.C: Restoring force always opposes displacement and peaks at turning points where v = 0', () => {
  const state = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'restoring_anatomy',
    massKg: 2.0,
    stiffnessK: 32,
    amplitudeM: 0.8,
  });

  const posAmp = state.landmarks.pos_amp;
  const eqLeft = state.landmarks.eq_left;
  const negAmp = state.landmarks.neg_amp;

  // At +A: dx > 0, F < 0, a < 0, v = 0
  assert.ok(posAmp.dx > 0);
  assert.ok(posAmp.fNet < 0);
  assert.ok(posAmp.a < 0);
  assert.ok(Math.abs(posAmp.v) < 1e-9);

  // At equilibrium: dx = 0, F = 0, a = 0, |v| = A * omega (max)
  assert.ok(Math.abs(eqLeft.dx) < 1e-9);
  assert.ok(Math.abs(eqLeft.fNet) < 1e-9);
  assert.ok(Math.abs(eqLeft.a) < 1e-9);
  const expectedVMax = 0.8 * Math.sqrt(32 / 2.0);
  assert.ok(Math.abs(Math.abs(eqLeft.v) - expectedVMax) < 1e-9);

  // At -A: dx < 0, F > 0, a > 0, v = 0
  assert.ok(negAmp.dx < 0);
  assert.ok(negAmp.fNet > 0);
  assert.ok(negAmp.a > 0);
  assert.ok(Math.abs(negAmp.v) < 1e-9);

  // Every point in the waveform satisfies dx * F_net <= 0
  for (const pt of state.waveform) {
    assert.ok(pt.dx * pt.fNet <= 1e-9);
  }
});

test('Physical Systems Diagnostic: dual spring, buoyant cylinder, small vs large angle pendulum, and unstable hilltop', () => {
  // Dual springs: exact SHM with k_eff = k1 + k2
  const dual = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'physical_systems_test',
    physicalSystem: 'dual_spring',
    stiffnessK: 30,
    secondStiffnessK2: 20,
  });
  assert.equal(dual.criteria.isExactShm, true);
  assert.equal(dual.criteria.effectiveK, 50);

  // Buoyant cylinder: exact SHM with k_eff = rho * g * A
  const buoy = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'physical_systems_test',
    physicalSystem: 'buoyant_cylinder',
    buoyAreaM2: 0.02,
  });
  assert.equal(buoy.criteria.isExactShm, true);
  assert.ok(Math.abs(buoy.criteria.effectiveK - WATER_DENSITY * GRAVITY_G * 0.02) < 1e-9);

  // Pendulum: 10 deg approx SHM (<1% err), 75 deg nonlinear (>10% period shift)
  const pSmall = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'physical_systems_test',
    physicalSystem: 'pendulum_angle',
    pendulumAngleDeg: 10,
    pendulumLengthM: 1.5,
  });
  const pLarge = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'physical_systems_test',
    physicalSystem: 'pendulum_angle',
    pendulumAngleDeg: 75,
    pendulumLengthM: 1.5,
  });
  assert.equal(pSmall.criteria.isApproximateShm, true);
  assert.ok(pSmall.physicalDetails.pendulumSmallAngleErrorPct < 1.0);
  assert.equal(pLarge.criteria.isApproximateShm, false);
  const tShm = 2 * Math.PI * Math.sqrt(1.5 / GRAVITY_G);
  const tExact75 = computeExactPendulumPeriod(1.5, (75 * Math.PI) / 180);
  assert.ok(tExact75 > tShm * 1.1);

  // Unstable hilltop: ΣF = 0 at equilibrium, but F = +kΔx is NOT restoring -> NOT SHM
  const unstable = computeShm71State({
    ...DEFAULT_SHM71_PARAMS,
    mode: 'physical_systems_test',
    physicalSystem: 'unstable_hill',
    hillIsStable: false,
  });
  assert.equal(unstable.criteria.hasEquilibriumZeroNetForce, true);
  assert.equal(unstable.criteria.isRestoringForce, false);
  assert.equal(unstable.criteria.isExactShm, false);
  assert.equal(unstable.criteria.periodSec, null);

  // Skill banks integrity
  assert.equal(SKILL_3B_QUESTIONS.length, 4);
  assert.equal(SKILL_3C_QUESTIONS.length, 4);
});
