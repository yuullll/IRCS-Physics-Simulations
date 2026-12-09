import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SHM75_PARAMS,
  PLANET_GRAVITIES,
  SKILL_75_QUESTIONS,
  SYMBOLIC_DERIVATIONS,
  computeShm75State,
  evaluateShm75AtTime,
  type Shm75Params,
} from './shm-7-5';

test('EK 7.5.A.1–2: Physical pendulum periods match T = 2π√(I/(mgd)) and minimize at d_min = √(I_cm/m)', () => {
  // Uniform rod L = 1.5 m pivoted at end (d = L/2): l_eq = 2/3 L = 1.0 m -> T = 2pi sqrt(1.0 / 9.81)
  const rodState = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'physical_pendulum_lab',
    bodyShape: 'uniform_rod',
    massKg: 3.0,
    bodySizeM: 1.5,
    pivotFracOfMax: 1.0,
    planet: 'earth',
    releaseAngleDeg: 8,
  });
  const expectedRodT = 2 * Math.PI * Math.sqrt(1.0 / PLANET_GRAVITIES.earth.g);
  assert.ok(Math.abs(rodState.physical.eqSimpleLengthM - 1.0) < 1e-9);
  assert.ok(Math.abs(rodState.physical.periodShmSec - expectedRodT) < 1e-9);
  assert.ok(Math.abs(rodState.physical.dMinPeriodM - 1.5 / Math.sqrt(12)) < 1e-9);

  // Verify period at d_min is strictly smaller than both end pivot and near-CM pivot
  const nearCm = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    bodyShape: 'uniform_rod',
    bodySizeM: 1.5,
    pivotFracOfMax: 0.2,
  });
  const atMin = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    bodyShape: 'uniform_rod',
    bodySizeM: 1.5,
    pivotFracOfMax: (1.5 / Math.sqrt(12)) / 0.75,
  });
  assert.ok(atMin.physical.periodShmSec < rodState.physical.periodShmSec);
  assert.ok(atMin.physical.periodShmSec < nearCm.physical.periodShmSec);

  // Rim-pivoted thin hoop: l_eq = 2R (diameter)
  const hoop = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    bodyShape: 'thin_hoop',
    bodySizeM: 2.0, // R = 1.1 m
    pivotFracOfMax: 1.0,
  });
  assert.ok(Math.abs(hoop.physical.eqSimpleLengthM - 2 * hoop.physical.maxPivotM) < 1e-9);

  // Mass independence check for physical pendulum
  const heavyRod = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    bodyShape: 'uniform_rod',
    massKg: 6.0,
    bodySizeM: 1.5,
    pivotFracOfMax: 1.0,
  });
  assert.ok(Math.abs(heavyRod.physical.periodShmSec - rodState.physical.periodShmSec) < 1e-9);
});

test('EK 7.5.A.2.ii–iii & 7.5.A.3: Simple pendulum is special case; end-pivoted rod of length L oscillates faster (√(2/3) T_p) and large angles lengthen exact RK4 period', () => {
  const cmpSmall = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'simple_vs_physical',
    compareLengthM: 1.8,
    compareBody: 'end_rod',
    releaseAngleDeg: 8,
  });
  assert.ok(Math.abs(cmpSmall.compare.periodRatioPhysToSimple - Math.sqrt(2 / 3)) < 1e-9);
  assert.equal(cmpSmall.compare.fasterWinner, 'physical');
  assert.ok(cmpSmall.physical.smallAngleTorqueErrPct < 0.5);

  // Rim-pivoted hoop with diameter 2R = L ties simple pendulum of length L exactly
  const cmpHoop = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'simple_vs_physical',
    compareLengthM: 1.8,
    compareBody: 'rim_hoop',
  });
  assert.ok(Math.abs(cmpHoop.compare.periodRatioPhysToSimple - 1.0) < 1e-9);
  assert.equal(cmpHoop.compare.fasterWinner, 'tie');

  // Large angle 70 deg causes exact RK4 period to exceed small-angle T_shm by > 9%
  const largeAng = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'physical_pendulum_lab',
    releaseAngleDeg: 70,
  });
  assert.ok(largeAng.physical.periodExactSec > largeAng.physical.periodShmSec * 1.09);
});

test('EK 7.5.A.4: Torsion pendulum obeys I α = −k Δθ with T = 2π√(I/k), exact at large angles and independent of gravity', () => {
  const earthTors = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'torsion_pendulum',
    torsionRotor: 'solid_disk',
    rotorMassKg: 2.0,
    rotorRadiusM: 0.5,
    addedRimMassKg: 0,
    torsionConstantK: 1.0,
    torsionAngleDeg: 110,
    planet: 'earth',
  });
  const moonTors = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'torsion_pendulum',
    torsionRotor: 'solid_disk',
    rotorMassKg: 2.0,
    rotorRadiusM: 0.5,
    addedRimMassKg: 0,
    torsionConstantK: 1.0,
    torsionAngleDeg: 110,
    planet: 'moon',
  });

  // I = 0.5 * 2.0 * 0.5^2 = 0.25 -> T = 2pi sqrt(0.25 / 1.0) = pi
  assert.ok(Math.abs(earthTors.torsion.iTotalKgM2 - 0.25) < 1e-9);
  assert.ok(Math.abs(earthTors.torsion.periodSec - Math.PI) < 1e-9);
  assert.equal(earthTors.torsion.periodSec, moonTors.torsion.periodSec);
  assert.equal(earthTors.torsion.dependsOnGravity, false);
  assert.equal(earthTors.torsion.needsSmallAngle, false);

  // Instantaneous rotational 2nd law check: I * alpha === -k * theta
  const snap = evaluateShm75AtTime(
    { ...DEFAULT_SHM75_PARAMS, mode: 'torsion_pendulum', torsionConstantK: 1.0, rotorMassKg: 2.0, rotorRadiusM: 0.5, addedRimMassKg: 0 },
    earthTors,
    0.42,
  );
  assert.ok(Math.abs(earthTors.torsion.iTotalKgM2 * snap.alphaRadS2 + 1.0 * snap.thetaExactRad) < 1e-9);
});

test('Skills 1.B, 2.A, 3.A: Linearized experimental regression accurately recovers g, I_cm, and torsion constant k', () => {
  // Protocol 1: Measure g
  const expG = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'experimental_lab',
    experimentProtocol: 'measure_g_simple',
    planet: 'mars',
    includeStopwatchJitter: false,
  });
  assert.ok(expG.experiment.percentError < 1e-6);
  assert.ok(Math.abs(expG.experiment.extractedValue - PLANET_GRAVITIES.mars.g) < 1e-6);

  // Protocol 2: Measure unknown I_cm from T^2 d vs d^2 intercept
  const expIcm = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'experimental_lab',
    experimentProtocol: 'measure_icm_physical',
    bodyShape: 'uniform_rod',
    massKg: 2.4,
    bodySizeM: 1.6,
    includeStopwatchJitter: false,
  });
  assert.ok(expIcm.experiment.percentError < 1e-6);
  assert.ok(Math.abs(expIcm.experiment.extractedValue - expIcm.physical.iCmKgM2) < 1e-6);

  // Protocol 3: Measure torsion constant k from T^2 vs I slope
  const expK = computeShm75State({
    ...DEFAULT_SHM75_PARAMS,
    mode: 'experimental_lab',
    experimentProtocol: 'measure_k_torsion',
    torsionConstantK: 2.4,
    includeStopwatchJitter: false,
  });
  assert.ok(expK.experiment.percentError < 1e-6);
  assert.ok(Math.abs(expK.experiment.extractedValue - 2.4) < 1e-6);

  // Derivations & skill banks integrity
  assert.equal(Object.keys(SYMBOLIC_DERIVATIONS).length, 4);
  assert.ok(SKILL_75_QUESTIONS.length >= 8);
});
