import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TORQUEWORK62_PARAMS,
  buildSkill1ARepresentation,
  buildSkill2ADerivation,
  buildSkill2CScenarios,
  buildSkill3BApplication,
  buildSkill3BClaims,
  computeTorqueWork62State,
  evaluateAreaGraphLab,
  evaluateCollectionTorques,
  evaluateEnergyTransfer,
  evaluateVariableIntegral,
  type TorqueWork62Params,
} from './torque-work-6-2';

test('EK 6.2.A.1 & 6.2.A.2: Constant torque energy transfer handles +W, -W, CW drive (+W), and locked Δθ=0 (W=0)', () => {
  // Positive drive: τ = +10 N·m, Δθ = +6 rad => W = +60 J
  const drive = evaluateEnergyTransfer({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    constTorqueNm: 10,
    constDeltaThetaRad: 6,
    constInertiaKgM2: 3,
    constOmegaInitRadS: 2,
  });
  assert.equal(drive.workJ, 60);
  assert.equal(drive.kInitJ, 6);
  assert.equal(drive.kFinalJ, 66);
  assert.equal(drive.energyFlow, 'into');
  assert.ok(Math.abs(drive.omegaFinalMagRadS - Math.sqrt(44)) < 1e-6);

  // Braking: τ = -8 N·m, Δθ = +4 rad => W = -32 J (energy OUT)
  const brake = evaluateEnergyTransfer({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    constTorqueNm: -8,
    constDeltaThetaRad: 4,
    constInertiaKgM2: 4,
    constOmegaInitRadS: 5, // K_i = 50 J
  });
  assert.equal(brake.workJ, -32);
  assert.equal(brake.kInitJ, 50);
  assert.equal(brake.kFinalJ, 18);
  assert.equal(brake.energyFlow, 'out');
  assert.ok(Math.abs(brake.omegaFinalMagRadS - 3.0) < 1e-6);

  // CW Drive: both τ < 0 and Δθ < 0 => W > 0 (energy INTO system!)
  const cwDrive = evaluateEnergyTransfer({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    constTorqueNm: -12,
    constDeltaThetaRad: -5,
    constInertiaKgM2: 2,
    constOmegaInitRadS: -3,
  });
  assert.equal(cwDrive.workJ, 60);
  assert.equal(cwDrive.energyFlow, 'into');

  // Locked rotor: Δθ = 0 => W = 0 even with huge torque
  const locked = evaluateEnergyTransfer({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    constTorqueNm: 18,
    constDeltaThetaRad: 0,
    constInertiaKgM2: 3,
    constOmegaInitRadS: 0,
  });
  assert.equal(locked.workJ, 0);
  assert.equal(locked.isLockedZeroDisplacement, true);
  assert.equal(locked.energyFlow, 'zero');
});

test('EK 6.2.A.2 & 6.2.A.3: Variable τ(θ) exact integrals and midpoint Riemann convergence', () => {
  // Linear: τ(θ) = 2 + 3θ from 1 to 5 => [2θ + 1.5θ²]_1^5 = (10 + 37.5) - (2 + 1.5) = 44 J
  const lin = evaluateVariableIntegral({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    varProfile: 'linear',
    varTheta1Rad: 1,
    varTheta2Rad: 5,
    varTau0Nm: 2,
    varSlopeK: 3,
    riemannN: 16,
  });
  assert.ok(Math.abs(lin.exactWorkJ - 44.0) < 1e-6);
  // Midpoint rule is exact for linear functions!
  assert.ok(Math.abs(lin.riemannMidWorkJ - 44.0) < 1e-6);

  // Torsional spring: τ(θ) = -4θ from 0 to 3 => -0.5 * 4 * 9 = -18 J
  const spring = evaluateVariableIntegral({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    varProfile: 'torsional_spring',
    varTheta1Rad: 0,
    varTheta2Rad: 3,
    varSpringKappa: 4,
    riemannN: 20,
  });
  assert.ok(Math.abs(spring.exactWorkJ - -18.0) < 1e-6);
  assert.equal(spring.energyFlow, 'out');

  // Sinusoidal: τ(θ) = 10 sin(θ) from 0 to π => 10(cos 0 - cos π) = 20 J
  const sinHalf = evaluateVariableIntegral({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    varProfile: 'sinusoidal',
    varTheta1Rad: 0,
    varTheta2Rad: Math.PI,
    varSinAmpNm: 10,
    riemannN: 32,
  });
  assert.ok(Math.abs(sinHalf.exactWorkJ - 20.0) < 1e-4);
  assert.ok(sinHalf.riemannErrorPct < 0.2);

  // Full cycle 0 to 2π => signed area cancels to 0 while +A = +20 J and -A = -20 J
  const sinFull = evaluateVariableIntegral({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    varProfile: 'sinusoidal',
    varTheta1Rad: 0,
    varTheta2Rad: 2 * Math.PI,
    varSinAmpNm: 10,
    riemannN: 32,
  });
  assert.ok(Math.abs(sinFull.exactWorkJ) < 1e-3);
  assert.ok(Math.abs(sinFull.positiveAreaJ - 20.0) < 0.15);
  assert.ok(Math.abs(sinFull.negativeAreaJ - -20.0) < 0.15);
});

test('LO 6.2.A: Collection of torques satisfies ΣW_k === (Στ)Δθ and steady cruise cancels net work', () => {
  const drive = evaluateCollectionTorques({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    tau1DriveNm: 14,
    tau2BrakeNm: -6,
    tau3InnerNm: -2,
    collDeltaThetaRad: 5,
    collInertiaKgM2: 3,
    collOmegaInitRadS: 2,
  });
  assert.equal(drive.netTorqueNm, 6);
  assert.equal(drive.sumIndividualWorksJ, 30);
  assert.equal(drive.netTorqueTimesAngleJ, 30);
  assert.equal(drive.equivalenceErrorJ, 0);
  assert.equal(drive.deltaKJ, 30);

  // Steady cruise: +12 and -12 over +6 rad => W1=+72, W2=-72, W_net=0
  const cruise = evaluateCollectionTorques({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    tau1DriveNm: 12,
    tau2BrakeNm: -12,
    tau3InnerNm: 0,
    collDeltaThetaRad: 6,
    collInertiaKgM2: 3,
    collOmegaInitRadS: 4,
  });
  assert.equal(cruise.components[0].workJ, 72);
  assert.equal(cruise.components[1].workJ, -72);
  assert.equal(cruise.sumIndividualWorksJ, 0);
  assert.equal(cruise.isSteadyCruiseZeroNet, true);
  assert.equal(cruise.deltaKJ, 0);
});

test('EK 6.2.A.3: Area Graph Comparison Lab matches exact geometric areas across schedules', () => {
  // Constant rect vs ramp up triangle: 2x ratio
  const rectVsTri = evaluateAreaGraphLab({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    areaScheduleA: 'constant_rect',
    areaScheduleB: 'ramp_up_tri',
    areaPeakTauNm: 10,
    areaThetaEndRad: 6,
  });
  assert.equal(rectVsTri.trialA.workExactJ, 60);
  assert.equal(rectVsTri.trialB.workExactJ, 30);
  assert.equal(rectVsTri.ratioAtoB, 2);

  // Constant rect vs double-torque half-angle: equal areas
  const equalAreas = evaluateAreaGraphLab({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    areaScheduleA: 'constant_rect',
    areaScheduleB: 'half_angle_double',
    areaPeakTauNm: 10,
    areaThetaEndRad: 6,
  });
  assert.equal(equalAreas.trialA.workExactJ, 60);
  assert.equal(equalAreas.trialB.workExactJ, 60);
  assert.equal(equalAreas.differenceAminusBJ, 0);

  // Biphasic cancels to 0 J
  const biphasic = evaluateAreaGraphLab({
    ...DEFAULT_TORQUEWORK62_PARAMS,
    areaScheduleA: 'biphasic_cancel',
    areaScheduleB: 'constant_rect',
    areaPeakTauNm: 10,
    areaThetaEndRad: 6,
  });
  assert.equal(biphasic.trialA.workExactJ, 0);
  assert.equal(biphasic.trialA.positiveAreaJ, 30);
  assert.equal(biphasic.trialA.negativeAreaJ, -30);
});

test('AP CED 6.2 Suggested Skill builders (1.A, 2.A, 2.C, 3.B) return valid data for all 4 modes', () => {
  const modes: TorqueWork62Params['mode'][] = [
    'energy_transfer',
    'variable_integral',
    'collection_torques',
    'area_graph_lab',
  ];

  for (const mode of modes) {
    const p: TorqueWork62Params = { ...DEFAULT_TORQUEWORK62_PARAMS, mode };
    const state = computeTorqueWork62State(p);
    const s1a = buildSkill1ARepresentation(p, state);
    const s2a = buildSkill2ADerivation(p, state);
    const s3b = buildSkill3BApplication(p, state);
    assert.ok(s1a.primaryCurve.length >= 10);
    assert.equal(s1a.tableRows.length, 4);
    assert.ok(s2a.steps.length >= 2);
    assert.ok(s2a.checkpoint.options.some((o) => o.id === s2a.checkpoint.correctId));
    assert.ok(s3b.steps.length >= 2);
  }

  const s2c = buildSkill2CScenarios();
  const s3bClaims = buildSkill3BClaims();
  assert.equal(s2c.length, 4);
  assert.equal(s3bClaims.length, 4);
  for (const sc of s2c) {
    assert.ok(sc.options.some((o) => o.id === sc.correctOptionId));
  }
});
