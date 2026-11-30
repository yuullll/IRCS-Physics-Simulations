import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EPSILON_0,
  DEFAULT_DIELECTRICS_104_CONFIG,
  computeDielectrics104Metrics,
  buildScalingComparison,
  buildKappaSweepCurves,
  buildInsertionSweepCurves,
  takeLabMeasurement,
  computeLabLinearFit,
  getMysterySample,
  type Dielectrics104Config,
} from './dielectrics-10-4';

function approxEqual(actual: number, expected: number, relTol = 1e-4, msg?: string) {
  const scale = Math.max(1e-12, Math.abs(expected));
  const diff = Math.abs(actual - expected);
  assert.ok(
    diff <= scale * relTol,
    msg ?? `Expected ${actual} to be within ${relTol * 100}% of ${expected} (diff=${diff})`
  );
}

test('10.4.A.2 & 10.4.A.4 & 10.4.A.5: Isolated full insertion satisfies ε=κε₀, C=κC₀, E=E₀/κ, ΔV=ΔV₀/κ, U=U₀/κ', () => {
  const cfg: Dielectrics104Config = {
    ...DEFAULT_DIELECTRICS_104_CONFIG,
    mode: 'isolated_vs_battery',
    connectionMode: 'isolated',
    areaCm2: 200,
    separationMm: 4.0,
    sourceVoltageV: 12.0,
    kappa: 5.0,
    insertionPct: 100,
  };
  const m = computeDielectrics104Metrics(cfg);

  const expectedC0 = (EPSILON_0 * 200e-4) / 4e-3;
  approxEqual(m.C0_F, expectedC0, 1e-6);
  approxEqual(m.permittivityFPerM, 5.0 * EPSILON_0, 1e-6);
  approxEqual(m.C_F, 5.0 * expectedC0, 1e-6);
  approxEqual(m.Q_C, m.Q0_C, 1e-6, 'Isolated free charge Q must stay constant');
  approxEqual(m.V_V, 12.0 / 5.0, 1e-6, 'Isolated voltage must drop to V0/κ');
  approxEqual(m.E_net_VPerM, m.E0_VPerM / 5.0, 1e-6, 'Isolated field must drop to E0/κ');
  approxEqual(m.E_induced_VPerM, m.E0_VPerM * (1 - 1 / 5.0), 1e-6, 'Opposing induced field E_ind = E0(1-1/κ)');
  approxEqual(m.E_freeSlab_VPerM - m.E_induced_VPerM, m.E_net_VPerM, 1e-6);
  approxEqual(m.U_J, m.U0_J / 5.0, 1e-6, 'Isolated energy must drop to U0/κ');
  approxEqual(m.batteryWork_nJ, 0, 1e-6);
});

test('10.4.A.5: Battery-connected full insertion holds ΔV and E constant while Q, C, U scale by κ', () => {
  const cfg: Dielectrics104Config = {
    ...DEFAULT_DIELECTRICS_104_CONFIG,
    mode: 'isolated_vs_battery',
    connectionMode: 'battery',
    kappa: 4.0,
    insertionPct: 100,
  };
  const m = computeDielectrics104Metrics(cfg);

  approxEqual(m.ratioC, 4.0, 1e-6);
  approxEqual(m.ratioQ, 4.0, 1e-6);
  approxEqual(m.ratioV, 1.0, 1e-6);
  approxEqual(m.ratioE, 1.0, 1e-6);
  approxEqual(m.ratioU, 4.0, 1e-6);
  // Half of battery work goes into stored energy, half into pulling the slab in
  approxEqual(m.batteryWork_nJ, 2 * m.deltaU_nJ, 1e-6);
  // Opposing induced field equals (κ - 1) E0, balancing extra free charge field κ E0
  approxEqual(m.E_induced_VPerM, 3.0 * m.E0_VPerM, 1e-6);
  approxEqual(m.E_freeSlab_VPerM - m.E_induced_VPerM, m.E0_VPerM, 1e-6);
});

test('10.4.A.1: Conductor slab contrast cancels interior field completely (E_inside = 0) while dielectric leaves E0/κ > 0', () => {
  const diel = computeDielectrics104Metrics({
    ...DEFAULT_DIELECTRICS_104_CONFIG,
    mode: 'dipole_polarization',
    slabKind: 'dielectric',
    kappa: 5.0,
    insertionPct: 100,
  });
  const cond = computeDielectrics104Metrics({
    ...DEFAULT_DIELECTRICS_104_CONFIG,
    mode: 'dipole_polarization',
    slabKind: 'conductor',
    kappa: 5.0,
    insertionPct: 100,
  });

  assert.equal(cond.E_insideSlab_VPerM, 0, 'Interior E in conductor slab must be 0');
  approxEqual(cond.E_induced_VPerM, cond.E0_VPerM, 1e-6);
  assert.ok(diel.E_insideSlab_VPerM > 0, 'Interior E in dielectric slab must stay nonzero');
  approxEqual(diel.E_insideSlab_VPerM, diel.E0_VPerM / 5.0, 1e-6);
});

test('Partial slab insertion obeys parallel-section capacitance C(f) = C₀[1 + (κ-1)f] and attractive pull-in force F > 0', () => {
  const cfgIso: Dielectrics104Config = {
    ...DEFAULT_DIELECTRICS_104_CONFIG,
    mode: 'partial_slab',
    connectionMode: 'isolated',
    kappa: 5.0,
    insertionPct: 50,
  };
  const cfgBat: Dielectrics104Config = {
    ...cfgIso,
    connectionMode: 'battery',
  };
  const mIso = computeDielectrics104Metrics(cfgIso);
  const mBat = computeDielectrics104Metrics(cfgBat);

  // At f = 0.5 and κ = 5: 1 + (5 - 1) * 0.5 = 3.0
  approxEqual(mIso.ratioC, 3.0, 1e-6);
  approxEqual(mBat.ratioC, 3.0, 1e-6);
  assert.ok(mIso.pullForce_uN > 0, 'Isolated partial slab must experience positive pull-in force');
  assert.ok(mBat.pullForce_uN > 0, 'Battery partial slab must experience positive pull-in force');
  // Battery pull-in force is r_C^2 times larger than isolated pull-in force at same f
  approxEqual(mBat.pullForce_uN / mIso.pullForce_uN, 9.0, 1e-4);
});

test('AP Skill 2.D scaling rows & 1.B sweep curves remain monotonic and exact', () => {
  const rows = buildScalingComparison(6.0, 1.0);
  const cRow = rows.find((r) => r.symbol === 'C')!;
  const eRow = rows.find((r) => r.symbol === 'E')!;
  const uRow = rows.find((r) => r.symbol === 'U_C')!;

  approxEqual(cRow.isolatedFactor, 6.0, 1e-6);
  approxEqual(eRow.isolatedFactor, 1 / 6, 1e-6);
  approxEqual(eRow.batteryFactor, 1.0, 1e-6);
  approxEqual(uRow.isolatedFactor, 1 / 6, 1e-6);
  approxEqual(uRow.batteryFactor, 6.0, 1e-6);

  const sweeps = buildKappaSweepCurves(DEFAULT_DIELECTRICS_104_CONFIG);
  assert.equal(sweeps.capacitanceVsKappa.length, 37);
  assert.ok(
    sweeps.capacitanceVsKappa[36].y1 > sweeps.capacitanceVsKappa[0].y1 * 9.9,
    'C vs κ should rise 10x from κ=1 to κ=10'
  );
  const insSweeps = buildInsertionSweepCurves(DEFAULT_DIELECTRICS_104_CONFIG);
  assert.equal(insSweeps.capacitanceVsF.length, 41);
});

test('Mode 4 Unknown κ Experimental Lab recovers mystery sample κ within 2% for both methods', () => {
  const sample = getMysterySample('sampleC'); // trueKappa = 4.9
  const cfg: Dielectrics104Config = {
    ...DEFAULT_DIELECTRICS_104_CONFIG,
    mode: 'unknown_kappa_lab',
    labSampleId: 'sampleC',
    labMethod: 'capacitance_slope',
  };
  const base = computeDielectrics104Metrics({ ...cfg, insertionPct: 0 });
  const depths = [0, 0.25, 0.5, 0.75, 1.0];
  const trials = depths.map((f) => takeLabMeasurement(cfg, f));

  const capFit = computeLabLinearFit(trials, 'capacitance_slope', base.C0_pF, base.V0_V);
  const voltFit = computeLabLinearFit(trials, 'isolated_voltmeter', base.C0_pF, base.V0_V);

  assert.ok(capFit.estimatedKappa !== null && capFit.rSquared !== null);
  assert.ok(voltFit.estimatedKappa !== null && voltFit.rSquared !== null);
  approxEqual(capFit.estimatedKappa!, sample.trueKappa, 0.02, 'Capacitance slope should recover true κ within 2%');
  approxEqual(voltFit.estimatedKappa!, sample.trueKappa, 0.02, 'Isolated 1/ΔV slope should recover true κ within 2%');
  assert.ok(capFit.rSquared! > 0.995, 'Linear fit R² should exceed 0.995');
});
