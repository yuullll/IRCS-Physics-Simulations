import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ANGCONS64_PARAMS,
  SKILL_2B_QUESTIONS,
  SKILL_3B_CLAIMS,
  SKILL_3C_CHALLENGES,
  buildSkill2BPathway,
  buildSkill3CEvidence,
  computeAngCons64State,
} from './ang-cons-6-4';

test('EK 6.4.A.2.iii: Isolated nonrigid rotor conserves L while ω and K_rot rise as mass moves inward', () => {
  const res = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'nonrigid_skater',
    skaterCoreInertiaKgM2: 1.0,
    skaterMassEachKg: 2.0,
    skaterRadiusInitM: 1.5,
    skaterRadiusFinalM: 0.5,
    skaterOmegaInitRadS: 2.0,
    skaterExtTorqueNm: 0.0,
  });

  // I0 = 1 + 2(2)(2.25) = 10, If = 1 + 2(2)(0.25) = 2 -> ωf = 10 rad/s
  assert.ok(Math.abs(res.skater.iInitKgM2 - 10) < 1e-12);
  assert.ok(Math.abs(res.skater.iFinalKgM2 - 2) < 1e-12);
  assert.ok(Math.abs(res.skater.lInitKgM2S - 20) < 1e-12);
  assert.ok(Math.abs(res.skater.lFinalKgM2S - 20) < 1e-12);
  assert.equal(res.skater.deltaLKgM2S, 0);
  assert.ok(Math.abs(res.skater.omegaFinalRadS - 10) < 1e-12);
  // K0 = 0.5*10*4 = 20 J, Kf = 0.5*2*100 = 100 J -> internal work = +80 J!
  assert.ok(Math.abs(res.skater.kInitJ - 20) < 1e-12);
  assert.ok(Math.abs(res.skater.kFinalJ - 100) < 1e-12);
  assert.ok(Math.abs(res.skater.internalWorkJ - 80) < 1e-12);

  // With nonzero external torque (EK 6.4.A.2.iv): ΔL = τ_ext Δt
  const open = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'nonrigid_skater',
    skaterExtTorqueNm: -2.5,
    skaterMorphDurationS: 2.0,
  });
  assert.ok(Math.abs(open.skater.deltaLKgM2S - -5.0) < 1e-12);
  assert.equal(open.skater.isIsolated, false);
});

test('EK 6.4.A.2.i & LO 6.4.B: Coaxial clutch satisfies J_{2->1} = -J_{1->2} and boundary dependence', () => {
  const both = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'clutch_disks',
    clutchI1KgM2: 4.0,
    clutchOmega1RadS: 6.0,
    clutchI2KgM2: 2.0,
    clutchOmega2RadS: 0.0,
    clutchSelectedSystem: 'both_disks',
  });

  assert.ok(Math.abs(both.clutch.omegaFinalRadS - 4.0) < 1e-12);
  assert.ok(Math.abs(both.clutch.impulseOn1Nms - -8.0) < 1e-12);
  assert.ok(Math.abs(both.clutch.impulseOn2Nms - 8.0) < 1e-12);
  assert.ok(both.clutch.thirdLawSumNms < 1e-12);
  assert.equal(both.clutch.selectedIsConserved, true);
  assert.ok(both.clutch.deltaKThermalLossJ > 0);

  const disk1Only = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'clutch_disks',
    clutchI1KgM2: 4.0,
    clutchOmega1RadS: 6.0,
    clutchI2KgM2: 2.0,
    clutchOmega2RadS: 0.0,
    clutchSelectedSystem: 'disk1_only',
  });
  assert.equal(disk1Only.clutch.selectedIsConserved, false);
  assert.ok(Math.abs(disk1Only.clutch.selectedDeltaLKgM2S - -8.0) < 1e-12);
});

test('Dart–Rod Collision: conserves L about pivot, hits zero pivot impulse at d = 2/3 L, and conserves both p & L on free table', () => {
  const tipHit = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'dart_rod_collision',
    rodSupport: 'pinned_end',
    dartMassKg: 0.5,
    dartSpeedMs: 10.0,
    rodMassKg: 3.0,
    rodLengthM: 2.0,
    impactFraction: 1.0,
    collisionElasticity: 0.0,
  });

  assert.ok(tipHit.dartRod.lResidualKgM2S < 1e-12);
  assert.ok(Math.abs(tipHit.dartRod.omegaFinalRadS - 10 / 6) < 1e-12);
  assert.ok(Math.abs(tipHit.dartRod.pivotLinearImpulseNs) > 0.1);

  // Center of percussion d = 2/3 L -> pivot linear impulse vanishes!
  const sweetSpot = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'dart_rod_collision',
    rodSupport: 'pinned_end',
    dartMassKg: 0.5,
    dartSpeedMs: 10.0,
    rodMassKg: 3.0,
    rodLengthM: 3.0,
    impactFraction: 2 / 3,
    collisionElasticity: 0.0,
  });
  assert.ok(Math.abs(sweetSpot.dartRod.pivotLinearImpulseNs) < 1e-12);
  assert.equal(sweetSpot.dartRod.isPercussionSweetSpot, true);

  // Free table elastic collision -> conserves L, p, AND K!
  const freeElastic = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'dart_rod_collision',
    rodSupport: 'free_table',
    dartMassKg: 0.8,
    dartSpeedMs: 12.0,
    rodMassKg: 3.2,
    rodLengthM: 2.0,
    impactFraction: 0.9,
    collisionElasticity: 1.0,
  });
  assert.ok(freeElastic.dartRod.lResidualKgM2S < 1e-12);
  assert.ok(Math.abs(freeElastic.dartRod.pivotLinearImpulseNs) < 1e-12);
  assert.ok(Math.abs(freeElastic.dartRod.deltaKJ) < 1e-10);
});

test('LO 6.4.B Turntable + Walker recoil and external torque transfer across system boundaries', () => {
  const isolated = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'system_boundary_torque',
    turntableInertiaKgM2: 20.0,
    turntableRadiusM: 2.0,
    turntableOmegaInitRadS: 0.0,
    walkerMassKg: 50.0,
    walkerRelSpeedMs: 2.2,
    turntableExtTorqueNm: 0.0,
    turntableBoundary: 'disk_and_walker',
  });

  // I_walker = 200, I_tot = 220 -> ω_f = -220 / 220 = -1.0 rad/s
  assert.ok(Math.abs(isolated.turntable.omegaFinalRadS - -1.0) < 1e-12);
  assert.ok(Math.abs(isolated.turntable.lSysFinalKgM2S) < 1e-12);
  assert.equal(isolated.turntable.selectedIsConserved, true);
  assert.ok(
    Math.abs(
      isolated.turntable.lDiskFinalKgM2S + isolated.turntable.lWalkerFinalKgM2S,
    ) < 1e-12,
  );

  // Same interaction viewed with disk_only boundary -> ΔL_disk != 0!
  const diskOnly = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'system_boundary_torque',
    turntableInertiaKgM2: 20.0,
    turntableRadiusM: 2.0,
    turntableOmegaInitRadS: 0.0,
    walkerMassKg: 50.0,
    walkerRelSpeedMs: 2.2,
    turntableExtTorqueNm: 0.0,
    turntableBoundary: 'disk_only',
  });
  assert.equal(diskOnly.turntable.selectedIsConserved, false);
  assert.ok(Math.abs(diskOnly.turntable.selectedDeltaLKgM2S - -20.0) < 1e-12);

  // External ground torque transfers ΔL = τ_ext Δt even for full system!
  const braked = computeAngCons64State({
    ...DEFAULT_ANGCONS64_PARAMS,
    mode: 'system_boundary_torque',
    turntableExtTorqueNm: -10.0,
    turntableDurationS: 2.0,
    turntableBoundary: 'disk_and_walker',
  });
  assert.equal(braked.turntable.selectedIsConserved, false);
  assert.ok(Math.abs(braked.turntable.selectedDeltaLKgM2S - -20.0) < 1e-12);
});

test('CED Topic 6.4 Suggested Skills helpers (2.B, 3.B, 3.C) complete across all 4 modes', () => {
  for (const mode of [
    'nonrigid_skater',
    'clutch_disks',
    'dart_rod_collision',
    'system_boundary_torque',
  ] as const) {
    const p = { ...DEFAULT_ANGCONS64_PARAMS, mode };
    const r = computeAngCons64State(p);
    const pathway = buildSkill2BPathway(p, r);
    const ev = buildSkill3CEvidence(p, r);
    assert.equal(pathway.steps.length, 4);
    assert.equal(ev.length, 4);
  }

  assert.equal(SKILL_2B_QUESTIONS.length, 5);
  assert.equal(SKILL_3B_CLAIMS.length, 6);
  assert.equal(SKILL_3C_CHALLENGES.length, 4);
});
