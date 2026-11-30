import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLAIM_CARDS_101,
  DEFAULT_CONDUCTORS101_PARAMS,
  EPS0_UC_PER_KV_M,
  KE_KV_M_PER_UC,
  LAW_CHALLENGES_101,
  evaluateConductors101,
  evaluateCurvatureMode,
  evaluateEquilibriumMode,
  evaluateFaradayShieldMode,
  evaluatePolarizationMode,
} from './conductors-10-1';

test('Mode 1 (Equilibrium): E_in = 0, constant equipotential V(r<=R), and E(R+) = σ/ε₀', () => {
  const res = evaluateEquilibriumMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    eqChargeMicroC: 6.0,
    eqRadiusM: 0.8,
    eqRelaxationPct: 100,
    eqProbeRM: 0.35,
  });

  assert.equal(res.isEquilibrium, true);
  assert.equal(res.interiorChargeMicroC, 0);
  assert.equal(res.surfaceChargeMicroC, 6.0);
  assert.equal(res.probeRegion, 'interior');
  assert.equal(res.probeEKVPerM, 0);
  assert.equal(res.probeQEncMicroC, 0);

  const expectedV = (KE_KV_M_PER_UC * 6.0) / 0.8;
  assert.ok(Math.abs(res.surfacePotentialKV - expectedV) < 1e-6);
  assert.ok(Math.abs(res.probeVKV - expectedV) < 1e-6, 'Interior potential must equal surface potential');

  const expectedE = Math.abs(res.surfaceSigmaMicroCPerM2) / EPS0_UC_PER_KV_M;
  assert.ok(Math.abs(res.surfaceFieldKVPerM - expectedE) < 1e-6);
});

test('Mode 1 (Negative Charge & Relaxation): negative excess electrons settle to surface', () => {
  const transient = evaluateEquilibriumMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    eqChargeMicroC: -5.0,
    eqRadiusM: 0.9,
    eqRelaxationPct: 40,
    eqProbeRM: 0.5,
  });
  assert.equal(transient.isEquilibrium, false);
  assert.ok(transient.interiorChargeMicroC < 0, 'Transient interior charge retains negative sign');
  assert.ok(Math.abs(transient.probeEKVPerM) > 0, 'Transient field is nonzero before equilibrium');

  const settled = evaluateEquilibriumMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    eqChargeMicroC: -5.0,
    eqRadiusM: 0.9,
    eqRelaxationPct: 100,
    eqProbeRM: 0.5,
  });
  assert.equal(settled.probeEKVPerM, 0);
  assert.ok(settled.surfacePotentialKV < 0);
  assert.match(settled.carrierDescription, /excess free electrons/i);
});

test('Mode 2 (Curvature — Pear): sharp tip has higher σ and E⊥ while V_tip === V_blunt', () => {
  const res = evaluateCurvatureMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    mode: 'curvature_density',
    curvSubMode: 'pear_conductor',
    curvTotalQMicroC: 8.0,
    curvSharpness: 4.0,
  });

  assert.ok(Math.abs(res.sigmaRatioTipToBlunt - 4.0) < 1e-6);
  assert.ok(Math.abs(res.fieldRatioTipToBlunt - 4.0) < 1e-6);
  assert.ok(res.tipEKVPerM > res.bluntEKVPerM);
  // Every point along angular profile is strictly equipotential
  for (const pt of res.angularSamples) {
    assert.ok(Math.abs(pt.vKV - res.pearPotentialKV) < 1e-9);
  }
});

test('Mode 2 (Connected Spheres — Skill 2.C): V1 = V2 implies q1/q2 = R1/R2 and σ1/σ2 = E1/E2 = R2/R1', () => {
  const res = evaluateCurvatureMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    mode: 'curvature_density',
    curvSubMode: 'connected_spheres',
    curvTotalQMicroC: 9.0,
    curvR1M: 0.3,
    curvR2M: 0.6,
    curvWireConnected: true,
  });

  assert.ok(Math.abs(res.q1MicroC + res.q2MicroC - 9.0) < 1e-9);
  assert.ok(Math.abs(res.q1MicroC - 3.0) < 1e-6, 'Smaller sphere holds 1/3 of charge');
  assert.ok(Math.abs(res.q2MicroC - 6.0) < 1e-6, 'Larger sphere holds 2/3 of charge');
  assert.ok(Math.abs(res.v1KV - res.v2KV) < 1e-6, 'Connected spheres share identical potential');
  assert.ok(Math.abs(res.ratioSigma1ToSigma2 - 2.0) < 1e-6, 'Smaller sphere has 2x surface charge density');
  assert.ok(Math.abs(res.ratioE1ToE2 - 2.0) < 1e-6, 'Smaller sphere has 2x surface electric field');
});

test('Mode 3 (Polarization): E_ind = -E_ext cancels interior field and conserves net charge', () => {
  const sphere = evaluatePolarizationMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    mode: 'external_polarization',
    polarGeometry: 'sphere',
    polarExtFieldKVPerM: 10.0,
    polarNetQMicroC: 0.0,
  });

  assert.equal(sphere.eIndInsideKVPerM, -10.0);
  assert.equal(sphere.eNetInsideKVPerM, 0);
  assert.equal(sphere.netInducedChargeMicroC, 0);
  assert.ok(sphere.leftFaceSigmaMicroCPerM2 < 0, 'Left face accumulates negative induced charge');
  assert.ok(sphere.rightFaceSigmaMicroCPerM2 > 0, 'Right face becomes positively charged');
  assert.ok(Math.abs(sphere.eRightOuterKVPerM - 30.0) < 1e-6, 'Peak surface field on conducting sphere is 3 E_ext');

  const slab = evaluatePolarizationMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    mode: 'external_polarization',
    polarGeometry: 'slab',
    polarExtFieldKVPerM: 10.0,
    polarNetQMicroC: 0.0,
  });
  assert.ok(Math.abs(slab.eRightOuterKVPerM - 10.0) < 1e-6, 'Conducting slab surface field equals E_ext');
});

test('Mode 4 (Faraday Shielding): external E blocked from cavity, metal E=0, exact induced wall charges', () => {
  const emptyCavity = evaluateFaradayShieldMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    mode: 'faraday_shielding',
    shieldCavityQMicroC: 0.0,
    shieldShellQMicroC: 0.0,
    shieldExtFieldKVPerM: 12.0,
    shieldProbeRM: 0.25,
  });

  assert.equal(emptyCavity.probeRegion, 'cavity');
  assert.equal(emptyCavity.probeEKVPerM, 0, 'Empty cavity must be completely shielded from E_ext');
  assert.equal(emptyCavity.metalWallFieldKVPerM, 0);
  assert.equal(emptyCavity.shieldingFactorPct, 100);

  const chargedCavity = evaluateFaradayShieldMode({
    ...DEFAULT_CONDUCTORS101_PARAMS,
    mode: 'faraday_shielding',
    shieldInnerRM: 0.55,
    shieldOuterRM: 1.0,
    shieldCavityQMicroC: 3.0,
    shieldShellQMicroC: 2.0,
    shieldExtFieldKVPerM: 0.0,
    shieldProbeRM: 0.8,
  });

  assert.equal(chargedCavity.qInnerWallMicroC, -3.0);
  assert.equal(chargedCavity.qOuterWallMicroC, 5.0);
  assert.equal(
    chargedCavity.qInnerWallMicroC + chargedCavity.qOuterWallMicroC,
    chargedCavity.shellNetQMicroC,
  );
  assert.equal(chargedCavity.probeRegion, 'metal');
  assert.equal(chargedCavity.probeEKVPerM, 0);
  assert.equal(chargedCavity.probeQEncMicroC, 0);
});

test('Unified evaluation & AP Skills 3.B / 3.C produce finite results across all 4 modes', () => {
  const modes = [
    'equilibrium_relaxation',
    'curvature_density',
    'external_polarization',
    'faraday_shielding',
  ] as const;

  for (const mode of modes) {
    const ev = evaluateConductors101({ ...DEFAULT_CONDUCTORS101_PARAMS, mode });
    assert.ok(Number.isFinite(ev.kpiInteriorEKVPerM));
    assert.ok(Number.isFinite(ev.kpiSurfaceEKVPerM));
    assert.ok(Number.isFinite(ev.kpiPotentialKV));
    assert.ok(ev.comparisonRows.length >= 3);
    assert.ok(ev.insight.length > 20);
  }

  assert.equal(LAW_CHALLENGES_101.length, 4);
  assert.equal(CLAIM_CARDS_101.length, 5);
});
