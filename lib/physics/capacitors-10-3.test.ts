import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CAPACITORS_103_PARAMS,
  EPSILON_0_F_PER_M,
  E_CHARGE_C,
  M_ELECTRON_KG,
  evaluateBoundaryGeometry,
  evaluateCapacitors103,
  evaluateEnergyWork,
  evaluateParallelPlate,
  evaluateParticleDeflection,
} from './capacitors-10-3';

test('Mode 1 (10.3.A.1–3): Parallel-plate capacitance C = κε₀A/d, uniform E = ΔV/d = σ/(κε₀), and U_C = ½QΔV', () => {
  const res = evaluateParallelPlate({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    constraint: 'battery_const_v',
    areaCm2: 1000, // 0.10 m²
    separationMm: 2.0, // 0.002 m
    dielectricKappa: 2.5,
    sourceVoltageV: 12.0,
  });

  const expectedC = (2.5 * EPSILON_0_F_PER_M * 0.1) / 0.002;
  assert.ok(Math.abs(res.capacitanceF - expectedC) < 1e-18);
  assert.ok(Math.abs(res.chargeC - expectedC * 12.0) < 1e-18);
  assert.ok(Math.abs(res.electricFieldVPerM - 6000) < 1e-9);
  // Verify Gauss's Law equivalence: E = Q / (κ ε₀ A)
  const gaussE = res.chargeC / (2.5 * EPSILON_0_F_PER_M * 0.1);
  assert.ok(Math.abs(res.electricFieldVPerM - gaussE) < 1e-6);
  // Verify U_C = ½ Q ΔV = ½ C ΔV² = Q² / (2C)
  assert.ok(Math.abs(res.energyJ - 0.5 * res.chargeC * 12.0) < 1e-18);
  assert.ok(Math.abs(res.energyJ - 0.5 * res.capacitanceF * 144.0) < 1e-18);
  assert.ok(Math.abs(res.energyJ - (res.chargeC * res.chargeC) / (2 * res.capacitanceF)) < 1e-18);
});

test('Mode 1 (Skill 2.D): Doubling d halves C; isolated (Q=const) doubles ΔV & U_C with constant E, while battery (ΔV=const) halves Q, E, & U_C', () => {
  const baseIso = evaluateParallelPlate({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    constraint: 'isolated_const_q',
    areaCm2: 1000,
    separationMm: 2.0,
    dielectricKappa: 1.0,
    isolatedChargeNc: 10.0,
  });
  const doubledIso = evaluateParallelPlate({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    constraint: 'isolated_const_q',
    areaCm2: 1000,
    separationMm: 4.0,
    dielectricKappa: 1.0,
    isolatedChargeNc: 10.0,
  });

  assert.ok(Math.abs(doubledIso.capacitanceF / baseIso.capacitanceF - 0.5) < 1e-9);
  assert.ok(Math.abs(doubledIso.voltageV / baseIso.voltageV - 2.0) < 1e-9);
  assert.ok(Math.abs(doubledIso.electricFieldVPerM / baseIso.electricFieldVPerM - 1.0) < 1e-9);
  assert.ok(Math.abs(doubledIso.energyJ / baseIso.energyJ - 2.0) < 1e-9);

  const baseBatt = evaluateParallelPlate({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    constraint: 'battery_const_v',
    areaCm2: 1000,
    separationMm: 2.0,
    dielectricKappa: 1.0,
    sourceVoltageV: 12.0,
  });
  const doubledBatt = evaluateParallelPlate({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    constraint: 'battery_const_v',
    areaCm2: 1000,
    separationMm: 4.0,
    dielectricKappa: 1.0,
    sourceVoltageV: 12.0,
  });

  assert.ok(Math.abs(doubledBatt.capacitanceF / baseBatt.capacitanceF - 0.5) < 1e-9);
  assert.ok(Math.abs(doubledBatt.chargeC / baseBatt.chargeC - 0.5) < 1e-9);
  assert.ok(Math.abs(doubledBatt.electricFieldVPerM / baseBatt.electricFieldVPerM - 0.5) < 1e-9);
  assert.ok(Math.abs(doubledBatt.energyJ / baseBatt.energyJ - 0.5) < 1e-9);
});

test('Mode 2 (10.3.A.3.iii): Charged particle undergoes parabolic deflection Δy = ½(qE/m)(L/v₀)² and quadrupling v₀ drops Δy by 16×', () => {
  const slow = evaluateParticleDeflection({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    mode: 'particle_deflection',
    particleId: 'electron',
    deflectVoltageV: 100,
    deflectSeparationCm: 5.0,
    deflectLengthCm: 8.0,
    launchSpeedScaled: 10.0, // 1.0e7 m/s
    particleProgressPct: 100,
  });
  const fast = evaluateParticleDeflection({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    mode: 'particle_deflection',
    particleId: 'electron',
    deflectVoltageV: 100,
    deflectSeparationCm: 5.0,
    deflectLengthCm: 8.0,
    launchSpeedScaled: 20.0, // 2.0e7 m/s
    particleProgressPct: 100,
  });

  assert.equal(slow.hitPlate, false);
  assert.equal(fast.hitPlate, false);
  // Electron (q < 0) deflects UP (+y) toward positive top plate
  assert.ok(slow.deflectionAtExitCm > 0);
  const expectedE = 100 / 0.05;
  const expectedAy = (E_CHARGE_C * expectedE) / M_ELECTRON_KG;
  const expectedT = 0.08 / 1.0e7;
  const expectedYCm = 0.5 * expectedAy * expectedT * expectedT * 100;
  assert.ok(Math.abs(slow.deflectionAtExitCm - expectedYCm) < 1e-6);
  // Doubling v0 quarters deflection
  assert.ok(Math.abs(fast.deflectionAtExitCm / slow.deflectionAtExitCm - 0.25) < 1e-6);

  // Proton deflects DOWN (-y) toward negative bottom plate
  const proton = evaluateParticleDeflection({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    mode: 'particle_deflection',
    particleId: 'proton',
    deflectVoltageV: 100,
    deflectSeparationCm: 5.0,
    deflectLengthCm: 8.0,
    launchSpeedScaled: 10.0,
  });
  assert.ok(proton.deflectionAtExitCm < 0);
});

test('Mode 3 (10.3.A.4–5): Stored energy U_C = ½QΔV and plate pull obeys ΔU = W_ext + W_batt exactly', () => {
  const isoPull = evaluateEnergyWork({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    mode: 'energy_work',
    energySubMode: 'plate_pull',
    energyConstraint: 'isolated_const_q',
    energyBaseCapNf: 4.0,
    energyBaseVoltageV: 50,
    pullFactor: 2.5,
  });

  // Base U0 = 0.5 * 4 nF * 50² = 5000 nJ = 5.0 μJ
  assert.ok(Math.abs(isoPull.baseEnergyMicroJ - 5.0) < 1e-9);
  assert.ok(Math.abs(isoPull.pulledEnergyMicroJ - 12.5) < 1e-9);
  assert.ok(Math.abs(isoPull.externalMechanicalWorkMicroJ - 7.5) < 1e-9);
  assert.equal(isoPull.batteryWorkMicroJ, 0);
  assert.ok(Math.abs(isoPull.deltaEnergyMicroJ - (isoPull.externalMechanicalWorkMicroJ + isoPull.batteryWorkMicroJ)) < 1e-9);

  const battPull = evaluateEnergyWork({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    mode: 'energy_work',
    energySubMode: 'plate_pull',
    energyConstraint: 'battery_const_v',
    energyBaseCapNf: 4.0,
    energyBaseVoltageV: 50,
    pullFactor: 2.0,
  });

  // At fixed ΔV, doubling d halves U_C (5.0 -> 2.5 μJ), W_ext = +2.5 μJ, W_batt = -5.0 μJ, ΔU = -2.5 μJ
  assert.ok(Math.abs(battPull.pulledEnergyMicroJ - 2.5) < 1e-9);
  assert.ok(Math.abs(battPull.externalMechanicalWorkMicroJ - 2.5) < 1e-9);
  assert.ok(Math.abs(battPull.batteryWorkMicroJ - -5.0) < 1e-9);
  assert.ok(Math.abs(battPull.deltaEnergyMicroJ - (battPull.externalMechanicalWorkMicroJ + battPull.batteryWorkMicroJ)) < 1e-9);
});

test('Mode 4 (Boundary Statement): Exact formulas for coaxial cylindrical and concentric spherical capacitors & E(a)/E(b) ratios', () => {
  const cyl = evaluateBoundaryGeometry({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    mode: 'geometries_boundary',
    geometryId: 'cylindrical',
    geomInnerRadiusMm: 8,
    geomOuterRadiusMm: 24,
    geomLengthCm: 20,
    geomKappa: 2.0,
    geomVoltageV: 60,
  });
  const expectedCylPf =
    ((2 * Math.PI * 2.0 * EPSILON_0_F_PER_M * 0.2) / Math.log(24 / 8)) * 1e12;
  assert.ok(Math.abs(cyl.capacitancePf - expectedCylPf) < 1e-6);
  // Cylindrical E ∝ 1/r => E(a)/E(b) = b/a = 3
  assert.ok(Math.abs(cyl.eInnerKvPerM / cyl.eOuterKvPerM - 3.0) < 1e-6);

  const sph = evaluateBoundaryGeometry({
    ...DEFAULT_CAPACITORS_103_PARAMS,
    mode: 'geometries_boundary',
    geometryId: 'spherical',
    geomInnerRadiusMm: 8,
    geomOuterRadiusMm: 24,
    geomLengthCm: 20,
    geomKappa: 2.0,
    geomVoltageV: 60,
  });
  const expectedSphPf =
    ((4 * Math.PI * 2.0 * EPSILON_0_F_PER_M * 0.008 * 0.024) / (0.024 - 0.008)) * 1e12;
  assert.ok(Math.abs(sph.capacitancePf - expectedSphPf) < 1e-6);
  // Spherical E ∝ 1/r² => E(a)/E(b) = (b/a)² = 9
  assert.ok(Math.abs(sph.eInnerKvPerM / sph.eOuterKvPerM - 9.0) < 1e-6);
});

test('Unified evaluation returns complete finite metrics across all 4 modes', () => {
  const modes = [
    'parallel_plate',
    'particle_deflection',
    'energy_work',
    'geometries_boundary',
  ] as const;

  for (const mode of modes) {
    const ev = evaluateCapacitors103({ ...DEFAULT_CAPACITORS_103_PARAMS, mode });
    assert.equal(ev.mode, mode);
    assert.ok(ev.kpiPrimaryLabel.length > 0 && ev.kpiPrimaryValue.length > 0);
    assert.ok(ev.kpiSecondaryLabel.length > 0 && ev.kpiSecondaryValue.length > 0);
    assert.ok(ev.kpiTertiaryLabel.length > 0 && ev.kpiTertiaryValue.length > 0);
    assert.ok(ev.factorRows.length >= 3);
    assert.ok(ev.activeDerivation.steps.length === 3);
    assert.ok(ev.insightSummary.length > 15 && ev.insightSummary.length <= 150);
  }
});
