import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ANGMOM63_PARAMS,
  buildSkill1CGraphs,
  buildSkill2ADerivation,
  buildSkill2CScenarios,
  buildSkill3CClaims,
  buildSkill3CEvidenceFrame,
  computeAngMom63State,
  evaluateGraphSlopeArea,
  evaluateImpulseTheorem,
  evaluatePointParticle,
  evaluateRigidBody,
} from './ang-mom-6-3';

test('Mode 1 (EK 6.3.A.1 & 6.3.A.2.i): Rigid-body L = Iω and parallel-axis shift', () => {
  // Solid disk M=4, R=1 => I_cm = 0.5*4*1 = 2.0 kg·m²; ω=5 => L_cm = 10.0 kg·m²/s
  const cmRes = evaluateRigidBody({
    ...DEFAULT_ANGMOM63_PARAMS,
    rigidShape: 'solid_disk',
    rigidMassKg: 4,
    rigidRadiusM: 1,
    rigidOmegaRadS: 5,
    rigidAxisOffsetM: 0,
  });
  assert.ok(Math.abs(cmRes.inertiaCmKgM2 - 2.0) < 1e-6);
  assert.ok(Math.abs(cmRes.inertiaAxisKgM2 - 2.0) < 1e-6);
  assert.ok(Math.abs(cmRes.angularMomentumAxisKgM2S - 10.0) < 1e-6);

  // Shift axis to rim d=R=1 => I_rim = 2.0 + 4*1 = 6.0 kg·m² (3×) => L_rim = 30.0
  const rimRes = evaluateRigidBody({
    ...DEFAULT_ANGMOM63_PARAMS,
    rigidShape: 'solid_disk',
    rigidMassKg: 4,
    rigidRadiusM: 1,
    rigidOmegaRadS: 5,
    rigidAxisOffsetM: 1.0,
  });
  assert.ok(Math.abs(rimRes.inertiaAxisKgM2 - 6.0) < 1e-6);
  assert.ok(Math.abs(rimRes.angularMomentumAxisKgM2S - 30.0) < 1e-6);
  assert.ok(Math.abs(rimRes.axisRatio - 3.0) < 1e-6);
});

test('Mode 2 (EK 6.3.A.2 & 6.3.A.2.ii): Straight-line particle L = r×p is constant along track', () => {
  const atFar = evaluatePointParticle({
    ...DEFAULT_ANGMOM63_PARAMS,
    particleMassKg: 2,
    particleSpeedMS: 4,
    particleImpactParamM: 1.5,
    particlePosXM: -3.0,
    particleRefXM: 0.0,
  });
  const atClosest = evaluatePointParticle({
    ...DEFAULT_ANGMOM63_PARAMS,
    particleMassKg: 2,
    particleSpeedMS: 4,
    particleImpactParamM: 1.5,
    particlePosXM: 0.0,
    particleRefXM: 0.0,
  });
  // L = r_perp * m * v = 1.5 * 2 * 4 = 12.0 kg·m²/s at every x
  assert.ok(Math.abs(atFar.angularMomentumZKgM2S - 12.0) < 1e-6);
  assert.ok(Math.abs(atClosest.angularMomentumZKgM2S - 12.0) < 1e-6);
  // Check r * sin(phi) === |r_perp|
  assert.ok(Math.abs(atFar.radialDistM * atFar.sinPhi - 1.5) < 1e-6);
  assert.ok(Math.abs(atClosest.angleDeg - 90.0) < 1e-6);

  // Collinear pivot => L = 0
  const zeroRes = evaluatePointParticle({
    ...DEFAULT_ANGMOM63_PARAMS,
    particleImpactParamM: 0.0,
    particlePosXM: -2.0,
  });
  assert.equal(zeroRes.isCollinearZero, true);
  assert.equal(zeroRes.angularMomentumZKgM2S, 0);

  // Flipped pivot => opposite sign (-12.0)
  const flipped = evaluatePointParticle({
    ...DEFAULT_ANGMOM63_PARAMS,
    particleMassKg: 2,
    particleSpeedMS: 4,
    particleImpactParamM: -1.5,
    particlePosXM: 1.0,
  });
  assert.ok(Math.abs(flipped.angularMomentumZKgM2S + 12.0) < 1e-6);
});

test('Mode 3 (LO 6.3.B & 6.3.C): Angular impulse integrals, ΔL = L - L₀, and biphasic cancellation', () => {
  // Triangular pulse: τ_peak = 12, Δt = 4 => J = 0.5 * 12 * 4 = 24 N·m·s
  // I = 3, ω0 = 2 => L0 = 6 => Lf = 30 => ωf = 10 rad/s
  const tri = evaluateImpulseTheorem({
    ...DEFAULT_ANGMOM63_PARAMS,
    impProfile: 'triangular_pulse',
    impInertiaKgM2: 3,
    impOmegaInitRadS: 2,
    impT1S: 0,
    impT2S: 4,
    impTau0Nm: 12,
    impRiemannN: 24,
  });
  assert.ok(Math.abs(tri.exactImpulseNms - 24.0) < 1e-6);
  assert.ok(Math.abs(tri.lInitKgM2S - 6.0) < 1e-6);
  assert.ok(Math.abs(tri.lFinalKgM2S - 30.0) < 1e-6);
  assert.ok(Math.abs(tri.deltaLKgM2S - 24.0) < 1e-6);
  assert.ok(Math.abs(tri.omegaFinalRadS - 10.0) < 1e-6);
  assert.ok(tri.riemannErrorPct < 0.5);

  // Linear ramp: τ(t) = 2 + 3t over [0, 4] => J = 2*4 + 0.5*3*16 = 8 + 24 = 32
  const ramp = evaluateImpulseTheorem({
    ...DEFAULT_ANGMOM63_PARAMS,
    impProfile: 'linear_ramp',
    impT1S: 0,
    impT2S: 4,
    impTau0Nm: 2,
    impSlopeNmS: 3,
  });
  assert.ok(Math.abs(ramp.exactImpulseNms - 32.0) < 1e-6);

  // Biphasic torque: +10 for 2s, -10 for 2s => J = 0, ΔL = 0, Lf = L0
  const bi = evaluateImpulseTheorem({
    ...DEFAULT_ANGMOM63_PARAMS,
    impProfile: 'biphasic_torque',
    impTau0Nm: 10,
    impT1S: 0,
    impT2S: 4,
    impInertiaKgM2: 3,
    impOmegaInitRadS: 4,
  });
  assert.equal(bi.exactImpulseNms, 0);
  assert.ok(Math.abs(bi.positiveAreaNms - 20.0) < 0.2);
  assert.ok(Math.abs(bi.negativeAreaNms + 20.0) < 0.2);
  assert.ok(Math.abs(bi.lFinalKgM2S - bi.lInitKgM2S) < 1e-6);
});

test('Mode 4 (EK 6.3.C.3, 6.3.C.4 & Skill 2.C): Dual-trial area & slope comparison', () => {
  // Rect vs Tri => 2x impulse
  const rectVsTri = evaluateGraphSlopeArea({
    ...DEFAULT_ANGMOM63_PARAMS,
    compScheduleA: 'rect_full',
    compScheduleB: 'tri_pulse',
    compPeakTauNm: 10,
    compDurationS: 4,
  });
  assert.ok(Math.abs(rectVsTri.trialA.exactImpulseNms - 40.0) < 1e-6);
  assert.ok(Math.abs(rectVsTri.trialB.exactImpulseNms - 20.0) < 1e-6);
  assert.ok(rectVsTri.ratioAtoB !== null && Math.abs(rectVsTri.ratioAtoB - 2.0) < 1e-6);

  // Equal Impulse: τ over T vs 2τ over T/2
  const equalImp = evaluateGraphSlopeArea({
    ...DEFAULT_ANGMOM63_PARAMS,
    compScheduleA: 'rect_full',
    compScheduleB: 'double_short',
    compPeakTauNm: 10,
    compDurationS: 4,
  });
  assert.ok(Math.abs(equalImp.trialA.exactImpulseNms - 40.0) < 1e-6);
  assert.ok(Math.abs(equalImp.trialB.exactImpulseNms - 40.0) < 1e-6);
  assert.ok(equalImp.trialB.peakSlopeNm > equalImp.trialA.peakSlopeNm);
  assert.match(equalImp.comparisonVerdict, /Equal Angular Impulse/);
});

test('All 4 AP CED Topic 6.3 Skill builders (1.C, 2.A, 2.C, 3.C) produce valid content across modes', () => {
  const modes = ['rigid_body', 'point_particle', 'impulse_theorem', 'graph_slope_area'] as const;
  for (const mode of modes) {
    const p = { ...DEFAULT_ANGMOM63_PARAMS, mode };
    const res = computeAngMom63State(p);
    const s1c = buildSkill1CGraphs(p, res);
    const s2a = buildSkill2ADerivation(p, res);
    const s3c = buildSkill3CEvidenceFrame(p, res);

    assert.ok(s1c.topPlot.primaryPts.length > 5);
    assert.ok(s1c.bottomPlot.primaryPts.length > 5);
    assert.ok(s1c.qualitativeFeatures.length === 3);
    assert.ok(s2a.steps.length >= 2);
    assert.ok(s2a.checkpoint.options.length === 4);
    assert.ok(s3c.claimConclusion.length > 15);
  }
  assert.equal(buildSkill2CScenarios().length, 4);
  assert.equal(buildSkill3CClaims().length, 4);
});
