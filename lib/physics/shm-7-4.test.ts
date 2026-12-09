import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SHM74_PARAMS,
  GRAVITY_G,
  SKILL_2B_QUESTIONS,
  SKILL_2D_QUESTIONS,
  SKILL_3C_QUESTIONS,
  computeShm74State,
  evaluateShm74AtTime,
  type Shm74Params,
} from './shm-7-4';

test('EK 7.4.A.1–4: Conservative spring SHM maintains E_total = U + K = ½kA² with K_min = 0 at ±A and K_max at x = 0', () => {
  const params: Shm74Params = {
    ...DEFAULT_SHM74_PARAMS,
    mode: 'spring_energy_well',
    massKg: 2.0,
    stiffnessK: 50,
    amplitudeM: 0.6,
  };
  const state = computeShm74State(params);
  const expectedE = 0.5 * 50 * 0.6 * 0.6; // 9.0 J

  assert.ok(Math.abs(state.eTotalJ - expectedE) < 1e-9);
  assert.equal(state.kMinJ, 0);
  assert.ok(Math.abs(state.kMaxJ - expectedE) < 1e-9);
  assert.ok(Math.abs(state.uMaxJ - expectedE) < 1e-9);
  assert.ok(Math.abs(state.energyPeriodSec - state.periodSec / 2) < 1e-9);

  // Every point on U(x), K(x) and U(t), K(t) strictly satisfies U + K === E_total
  for (const pt of state.energyVsX) {
    assert.ok(Math.abs(pt.uJ + pt.kJ - expectedE) < 1e-9);
    assert.ok(pt.kJ >= -1e-9 && pt.uJ >= -1e-9);
  }
  for (const pt of state.energyVsT) {
    assert.ok(Math.abs(pt.uJ + pt.kJ - expectedE) < 1e-9);
  }

  // Classic AP check: at x = +A/2, U = 25% E and K = 75% E; at x = -A/sqrt(2), U = K = 50% E
  const halfRow = state.auditStations.find((s) => s.label === '+½A');
  const eqSplitRow = state.auditStations.find((s) => s.label === '−A/√2');
  const eqRow = state.auditStations.find((s) => s.label === '0 (Eq)');
  const turnRow = state.auditStations.find((s) => s.label === '+A (Turn)');
  assert.ok(halfRow && eqSplitRow && eqRow && turnRow);

  assert.ok(Math.abs(halfRow.uPct - 25) < 1e-6);
  assert.ok(Math.abs(halfRow.kPct - 75) < 1e-6);
  assert.ok(Math.abs(eqSplitRow.uPct - 50) < 1e-6);
  assert.ok(Math.abs(eqSplitRow.kPct - 50) < 1e-6);
  assert.ok(Math.abs(eqRow.uJ) < 1e-9 && Math.abs(eqRow.kJ - expectedE) < 1e-9);
  assert.ok(Math.abs(turnRow.kJ) < 1e-9 && Math.abs(turnRow.uJ - expectedE) < 1e-9);
});

test('EK 7.4.A.4.ii & Skill 2.D: Functional dependence scaling E ∝ k A² m⁰ and v_max ∝ A √(k/m)', () => {
  // Double A -> 4x E_total, 2x v_max, 1x Period
  const sAmp = computeShm74State({
    ...DEFAULT_SHM74_PARAMS,
    mode: 'amplitude_scaling',
    scaleA: 2.0,
    scaleK: 1.0,
    scaleM: 1.0,
  });
  assert.ok(Math.abs(sAmp.scaling.ratioE - 4.0) < 1e-9);
  assert.ok(Math.abs(sAmp.scaling.ratioVMax - 2.0) < 1e-9);
  assert.ok(Math.abs(sAmp.scaling.ratioPeriod - 1.0) < 1e-9);

  // Double m -> 1x E_total (unchanged!), v_max scales by 1/sqrt(2), period by sqrt(2)
  const sMass = computeShm74State({
    ...DEFAULT_SHM74_PARAMS,
    mode: 'amplitude_scaling',
    scaleA: 1.0,
    scaleK: 1.0,
    scaleM: 2.0,
  });
  assert.ok(Math.abs(sMass.scaling.ratioE - 1.0) < 1e-9);
  assert.ok(Math.abs(sMass.scaling.ratioVMax - Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(sMass.scaling.ratioPeriod - Math.SQRT2) < 1e-9);

  // 2k and 0.5A -> E_B / E_A = 2 * 0.25 = 0.5
  const sCombo = computeShm74State({
    ...DEFAULT_SHM74_PARAMS,
    mode: 'amplitude_scaling',
    scaleA: 0.5,
    scaleK: 2.0,
    scaleM: 1.0,
  });
  assert.ok(Math.abs(sCombo.scaling.ratioE - 0.5) < 1e-9);
});

test('EK 7.4.A.3–4: Vertical hanging spring with shifted U_min and simple pendulum strictly conserve E = U + K', () => {
  const vParams: Shm74Params = {
    ...DEFAULT_SHM74_PARAMS,
    mode: 'system_comparison',
    systemKind: 'vertical_spring',
    massKg: 2.0,
    stiffnessK: 40,
    amplitudeM: 0.5,
    verticalRefOffsetM: -0.5,
  };
  const vState = computeShm74State(vParams);
  const yEq = (2.0 * GRAVITY_G) / 40;
  const expectedUMin = 0.5 * 40 * yEq * yEq - 2.0 * GRAVITY_G * -0.5;
  assert.ok(Math.abs(vState.uMinJ - expectedUMin) < 1e-9);
  assert.ok(vState.uMinJ > 0); // U_min is nonzero, yet K_max = 1/2 k A^2 still occurs at U = U_min!

  const snap = evaluateShm74AtTime(vParams, 0.43);
  assert.ok(Math.abs(snap.uSpringJ + snap.uGravJ - snap.uJ) < 1e-9);
  assert.ok(Math.abs(snap.uJ + snap.kJ - vState.eTotalJ) < 1e-9);

  // Small-angle simple pendulum SHM
  const pParams: Shm74Params = {
    ...DEFAULT_SHM74_PARAMS,
    mode: 'system_comparison',
    systemKind: 'simple_pendulum',
    massKg: 1.5,
    pendulumLengthM: 2.0,
    pendulumAngleDeg: 10,
  };
  const pState = computeShm74State(pParams);
  const pSnap = evaluateShm74AtTime(pParams, 0.71);
  assert.ok(Math.abs(pSnap.uJ + pSnap.kJ - pState.eTotalJ) < 1e-9);
});

test('Mode 4 Perturbations & Skill Banks: Turning-point mass drop preserves E & A; Equilibrium mass drop reduces E by m/(m+Δm) and A by √(m/(m+Δm))', () => {
  // Drop at turning point: E and A unchanged
  const turnDrop = computeShm74State({
    ...DEFAULT_SHM74_PARAMS,
    mode: 'energy_perturbation',
    perturbationKind: 'drop_turning_point',
    massKg: 2.0,
    addedMassKg: 2.0,
    stiffnessK: 40,
    amplitudeM: 0.8,
    perturbationApplied: true,
  });
  assert.equal(turnDrop.perturbation.eThermalLossJ, 0);
  assert.equal(turnDrop.perturbation.ampAfterM, 0.8);
  assert.equal(turnDrop.perturbation.eAfterJ, turnDrop.perturbation.eBeforeJ);

  // Drop identical mass at equilibrium: E cut in half, A reduced by 1/sqrt(2)
  const eqDrop = computeShm74State({
    ...DEFAULT_SHM74_PARAMS,
    mode: 'energy_perturbation',
    perturbationKind: 'drop_equilibrium',
    massKg: 2.0,
    addedMassKg: 2.0,
    stiffnessK: 40,
    amplitudeM: 0.8,
    perturbationApplied: true,
  });
  assert.ok(Math.abs(eqDrop.perturbation.fractionRetained - 0.5) < 1e-9);
  assert.ok(Math.abs(eqDrop.perturbation.ampAfterM - 0.8 * Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(eqDrop.perturbation.eAfterJ + eqDrop.perturbation.eThermalLossJ - eqDrop.perturbation.eBeforeJ) < 1e-9);

  // Damped friction decreases mechanical energy monotonically into thermal energy
  const dampedStart = evaluateShm74AtTime(
    { ...DEFAULT_SHM74_PARAMS, mode: 'energy_perturbation', perturbationKind: 'damped_friction', perturbationApplied: true },
    0.0,
  );
  const dampedLater = evaluateShm74AtTime(
    { ...DEFAULT_SHM74_PARAMS, mode: 'energy_perturbation', perturbationKind: 'damped_friction', perturbationApplied: true },
    1.2,
  );
  assert.ok(dampedLater.eTotalJ < dampedStart.eTotalJ);
  assert.ok(dampedLater.eThermalJ > 0);
  assert.ok(Math.abs(dampedLater.eTotalJ + dampedLater.eThermalJ - dampedStart.eTotalJ) < 1e-9);

  // Skill question banks intact
  assert.equal(SKILL_2B_QUESTIONS.length, 3);
  assert.equal(SKILL_2D_QUESTIONS.length, 4);
  assert.equal(SKILL_3C_QUESTIONS.length, 4);
});
