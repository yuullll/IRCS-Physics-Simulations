import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ENERGY93_PARAMS,
  K_COULOMB_93,
  SKILL_3A_PROCEDURES_93,
  SKILL_3C_CLAIMS_93,
  evaluateEnergy93,
  evaluateEquipotentialTrack93,
  evaluateParticleRace93,
  evaluatePlateAccelerator93,
  evaluatePointScattering93,
  evaluateScalingPrediction93,
} from './electric-energy-conservation-9-3';

test('Mode 1 (Plate Accelerator): exact ΔU_E = qΔV and ΔK + ΔU_E = 0 across acceleration', () => {
  const res = evaluatePlateAccelerator93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'plate_accelerator',
    plateVaKV: 10.0,
    plateVbKV: 2.0,
    plateSpanM: 4.0,
    plateQMicroC: 2.5,
    plateMassG: 2.0,
    plateV0MS: 3.0,
    plateProgress: 0.75,
  });

  // At progress 0.75, x = 3.0 m, V = 10 + (2 - 10)*0.75 = 4.0 kV
  assert.ok(Math.abs(res.xM - 3.0) < 1e-9);
  assert.ok(Math.abs(res.vCurrentKV - 4.0) < 1e-9);
  // ΔV = -6.0 kV, ΔU_E = 2.5 * (-6.0) = -15.0 mJ, ΔK = +15.0 mJ
  assert.ok(Math.abs(res.deltaUCurrentMJ - -15.0) < 1e-9);
  assert.ok(Math.abs(res.deltaKCurrentMJ - 15.0) < 1e-9);
  // K_i = 0.5 * 2 * 9 = 9 mJ -> K_curr = 24 mJ -> v = sqrt(2*24/2) = sqrt(24)
  assert.ok(Math.abs(res.kCurrentMJ - 24.0) < 1e-9);
  assert.ok(Math.abs(res.speedCurrentMS - Math.sqrt(24)) < 1e-9);
  // Total energy conservation
  assert.ok(Math.abs(res.kCurrentMJ + res.uCurrentMJ - res.eTotalMJ) < 1e-9);
  assert.equal(res.hasTurningPoint, false);
});

test('Mode 1 (Plate Accelerator): exact turning point when qΔV > K_i', () => {
  // K_i = 0.5 * 2.0 * 4^2 = 16 mJ; q = +2 μC, V_A = 0 kV, V_B = 10 kV -> ΔU_full = +20 mJ > 16 mJ
  // Turning occurs at V_turn = 16 / 2 = 8.0 kV -> x_turn = 0.8 * 4.0 = 3.2 m
  const res = evaluatePlateAccelerator93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'plate_accelerator',
    plateVaKV: 0.0,
    plateVbKV: 10.0,
    plateSpanM: 4.0,
    plateQMicroC: 2.0,
    plateMassG: 2.0,
    plateV0MS: 4.0,
    plateProgress: 1.0,
  });

  assert.equal(res.regime, 'turning_point');
  assert.equal(res.hasTurningPoint, true);
  assert.ok(Math.abs((res.turningPointXM ?? 0) - 3.2) < 1e-9);
  assert.ok(Math.abs((res.turningPointVKV ?? 0) - 8.0) < 1e-9);
  assert.ok(Math.abs(res.kCurrentMJ) < 1e-9);
  assert.ok(Math.abs(res.speedCurrentMS) < 1e-9);
  assert.ok(Math.abs(res.uCurrentMJ - res.eTotalMJ) < 1e-9);
});

test('Mode 1 (Plate Accelerator): negative charge accelerates toward HIGHER potential V', () => {
  const res = evaluatePlateAccelerator93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'plate_accelerator',
    plateVaKV: 0.0,
    plateVbKV: 8.0,
    plateSpanM: 4.0,
    plateQMicroC: -2.0,
    plateMassG: 1.0,
    plateV0MS: 0.0,
    plateProgress: 1.0,
  });

  assert.equal(res.regime, 'accelerating');
  assert.ok(Math.abs(res.deltaUCurrentMJ - -16.0) < 1e-9);
  assert.ok(Math.abs(res.kCurrentMJ - 16.0) < 1e-9);
  assert.ok(Math.abs(res.speedCurrentMS - Math.sqrt(32)) < 1e-9);
});

test('Mode 2 (Particle Race — Skill 2.C & 2.D): Proton vs. Alpha exact ratios', () => {
  const race = evaluateParticleRace93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'particle_race',
    racePreset: 'proton_alpha',
    raceDeltaVKV: 6.0,
    raceSpanM: 4.0,
    raceQaMicroC: 1.0,
    raceMaG: 1.0,
    raceQbMicroC: 2.0,
    raceMbG: 4.0,
    raceTimeS: 10.0,
  });

  // Alpha gains 2x kinetic energy, but v_alpha / v_proton = sqrt(2/4) = 1/sqrt(2)
  assert.ok(Math.abs(race.ratioDeltaKBOverA - 2.0) < 1e-9);
  assert.ok(Math.abs(race.ratioVFinalBOverA - Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(race.ratioTimeBOverA - Math.SQRT2) < 1e-9);
  assert.equal(race.winner, 'A');
  assert.ok(Math.abs(race.particleA.kCurrentMJ + race.particleA.uCurrentMJ - race.particleA.eTotalMJ) < 1e-9);
  assert.ok(Math.abs(race.particleB.kCurrentMJ + race.particleB.uCurrentMJ - race.particleB.eTotalMJ) < 1e-9);
});

test('Mode 3 (Coulomb Scattering): exact distance of closest approach r_min = kQq / E_tot', () => {
  const scat = evaluatePointScattering93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'point_scattering',
    scatSourceQMicroC: 4.0,
    scatProjQMicroC: 2.0,
    scatMassG: 2.0,
    scatR0M: 4.0,
    scatV0MS: 6.0,
    scatProgress: 1.0,
  });

  const expectedU0 = (K_COULOMB_93 * 8.0) / 4.0;
  const expectedK0 = 0.5 * 2.0 * 36.0;
  const expectedETot = expectedU0 + expectedK0;
  const expectedRMin = (K_COULOMB_93 * 8.0) / expectedETot;

  assert.equal(scat.isRepulsive, true);
  assert.ok(Math.abs(scat.rMinM - expectedRMin) < 1e-9);
  assert.ok(Math.abs(scat.kCurrentMJ) < 1e-9);
  assert.ok(Math.abs(scat.uCurrentMJ - scat.eTotalMJ) < 1e-9);
});

test('Mode 3 (Coulomb Scattering): attractive pair computes escape velocity & bound state', () => {
  const scat = evaluatePointScattering93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'point_scattering',
    scatSourceQMicroC: 4.0,
    scatProjQMicroC: -2.0,
    scatMassG: 2.0,
    scatR0M: 3.0,
    scatV0MS: 3.0,
    scatProgress: 0.5,
  });

  assert.equal(scat.isRepulsive, false);
  assert.ok(scat.escapeSpeedMS !== null && scat.escapeSpeedMS > 3.0);
  assert.equal(scat.boundState, true); // K_0 = 9 mJ < |U_0| = 23.97 mJ => E_tot < 0
  assert.ok(Math.abs(scat.kCurrentMJ + scat.uCurrentMJ - scat.eTotalMJ) < 1e-9);
});

test('Mode 4 (Potential Landscape): flipping sign of q inverts U_E(x) while preserving V(x)', () => {
  const pos = evaluateEquipotentialTrack93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'equipotential_track',
    trackVScaleKV: 5.0,
    trackQMicroC: 2.0,
    trackXCurrentM: 1.25,
  });
  const neg = evaluateEquipotentialTrack93({
    ...DEFAULT_ENERGY93_PARAMS,
    mode: 'equipotential_track',
    trackVScaleKV: 5.0,
    trackQMicroC: -2.0,
    trackXCurrentM: 1.25,
  });

  assert.ok(Math.abs(pos.vCurrentKV - neg.vCurrentKV) < 1e-9);
  assert.ok(Math.abs(pos.uCurrentMJ + neg.uCurrentMJ) < 1e-9);
  assert.ok(pos.uCurrentMJ > 0 && neg.uCurrentMJ < 0);
});

test('Skills 2.D, 3.A, 3.C & unified evaluation across all 4 modes produce finite conserved results', () => {
  const scaling = evaluateScalingPrediction93(1.0, 6.0, 1.0, 2, 2, 4);
  assert.ok(Math.abs(scaling.factorDeltaK - 4.0) < 1e-9);
  assert.ok(Math.abs(scaling.factorSpeed - 1.0) < 1e-9);

  assert.equal(SKILL_3A_PROCEDURES_93.length, 2);
  assert.equal(SKILL_3C_CLAIMS_93.length, 5);

  for (const mode of [
    'plate_accelerator',
    'particle_race',
    'point_scattering',
    'equipotential_track',
  ] as const) {
    const ev = evaluateEnergy93({ ...DEFAULT_ENERGY93_PARAMS, mode });
    assert.ok(Number.isFinite(ev.activeETotalMJ));
    assert.ok(ev.conservationErrorMJ < 1e-9, `Conservation error in ${mode}: ${ev.conservationErrorMJ}`);
    assert.ok(ev.stateTable.length === 3);
    assert.ok(ev.comparisons.length === 4);
    assert.ok(ev.energyCurve.length >= 20);
  }
});
