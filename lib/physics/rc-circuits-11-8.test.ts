import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_RC_118_PARAMS,
  computeCapNetwork,
  computeCompoundRc,
  computeDischargeLinearFit,
  computeRc118,
  computeSingleRcLoop,
  generateDefaultDischargeTrials,
} from './rc-circuits-11-8';

test('Mode 1 (EK 11.8.B.1–3): RC charging obeys ε = R(dq/dt) + q/C, hits 63.2% at 1τ, and acts open at t ≫ τ', () => {
  // R = 4 kOhm, C = 500 uF => tau = 2.0 s, I0 = 3.0 mA, Q_max = 6.0 mC
  const atZero = computeSingleRcLoop('charging', 12, 4, 500, 0);
  assert.ok(Math.abs(atZero.tauS - 2.0) < 1e-9);
  assert.ok(Math.abs(atZero.vcV) < 1e-9, 'Uncharged capacitor acts like wire at t=0+');
  assert.ok(Math.abs(atZero.iMA - 3.0) < 1e-9);
  assert.ok(atZero.loopResidualV < 1e-9);

  const atOneTau = computeSingleRcLoop('charging', 12, 4, 500, 2.0);
  assert.ok(Math.abs(atOneTau.percentOfMax - (1 - Math.exp(-1)) * 100) < 1e-6);
  assert.ok(atOneTau.loopResidualV < 1e-9);

  const steady = computeSingleRcLoop('charging', 12, 4, 500, 20.0);
  assert.ok(steady.vcV > 11.99 && steady.iMA < 0.001, 'Steady-state capacitor acts like open switch');
});

test('Mode 2 (EK 11.8.B.2.iii & Skill 1.B/3.A): RC discharging drops to 36.8% at 1τ, energy to 13.5%, and ln(V_C) slope recovers -1/τ', () => {
  const atOneTau = computeSingleRcLoop('discharging', 12, 4, 500, 2.0);
  assert.ok(Math.abs(atOneTau.percentOfMax - Math.exp(-1) * 100) < 1e-6);
  assert.ok(Math.abs(atOneTau.uCapMJ / atOneTau.uMaxMJ - Math.exp(-2)) < 1e-6);
  assert.ok(Math.abs(atOneTau.uCapMJ + atOneTau.eDissipatedMJ - atOneTau.uMaxMJ) < 1e-9);

  const trials = generateDefaultDischargeTrials(12, 4, 500);
  const fit = computeDischargeLinearFit(trials);
  assert.ok(fit !== null);
  assert.ok(Math.abs(fit.estimatedTauS - 2.0) < 1e-3, `Expected τ≈2.0s, got ${fit.estimatedTauS}`);
  assert.ok(fit.rSquared > 0.9999);
});

test('Mode 3 (LO 11.8.A): Series capacitors share identical charge & C_eq < min(C_i); parallel sums C_i', () => {
  const ser = computeCapNetwork('series', 12, 4, 200, 300, 600, 10.0);
  assert.ok(Math.abs(ser.cEqUF - 100) < 1e-6, '1/200 + 1/300 + 1/600 = 1/100');
  assert.equal(ser.seriesLessThanSmallest, true);
  assert.equal(ser.seriesEqualChargeVerified, true);
  assert.ok(Math.abs(ser.elements[0].vcV - 6.0) < 1e-3);
  assert.ok(Math.abs(ser.elements[1].vcV - 4.0) < 1e-3);
  assert.ok(Math.abs(ser.elements[2].vcV - 2.0) < 1e-3);

  const par = computeCapNetwork('parallel', 12, 4, 200, 300, 600, 50.0);
  assert.ok(Math.abs(par.cEqUF - 1100) < 1e-6);
  assert.ok(Math.abs(par.elements[0].vcV - 12.0) < 1e-3);
  assert.ok(Math.abs(par.elements[2].qMC - 7.2) < 1e-2);
});

test('Mode 4 (EK 11.8.B.3.i–vii): Compound RC shorts R₂ at t=0⁺, settles to voltage divider at t→∞, and discharges with τ = R₂C', () => {
  // emf=12V, R1=4k, R2=6k, C=500uF => R_Th=2.4k, tau_Th=1.2s, V_inf=7.2V
  const atZero = computeCompoundRc(true, 12, 4, 6, 500, 0);
  assert.ok(Math.abs(atZero.rThKOhm - 2.4) < 1e-9);
  assert.ok(Math.abs(atZero.tauChargeS - 1.2) < 1e-9);
  assert.ok(Math.abs(atZero.i2MA) < 1e-9, 'R2 is shorted at t=0+');
  assert.ok(Math.abs(atZero.i1MA - 3.0) < 1e-9);
  assert.ok(atZero.junctionResidualMA < 1e-9);

  const steady = computeCompoundRc(true, 12, 4, 6, 500, 20);
  assert.ok(Math.abs(steady.vcV - 7.2) < 1e-4);
  assert.ok(Math.abs(steady.icMA) < 1e-4);
  assert.ok(Math.abs(steady.i1MA - 1.2) < 1e-4);
  assert.ok(Math.abs(steady.i2MA - 1.2) < 1e-4);

  const dis = computeCompoundRc(false, 12, 4, 6, 500, 3.0);
  assert.ok(Math.abs(dis.tauDischargeS - 3.0) < 1e-9);
  assert.ok(Math.abs(dis.i1MA) < 1e-9);
  assert.ok(Math.abs(dis.vcV - 7.2 * Math.exp(-1)) < 1e-6);
  assert.ok(dis.junctionResidualMA < 1e-9);
});

test('Aggregator computes all 4 modes and exact Topic 11.8 Suggested Skills (1.B, 2.A, 2.D, 3.A, 3.C)', () => {
  const r = computeRc118({ ...DEFAULT_RC_118_PARAMS, scalingId: 'double_emf' });
  assert.equal(r.derivationSteps.length, 3);
  assert.equal(r.procedureSteps.length, 4);
  assert.equal(r.claims.length, 4);
  assert.equal(r.scalingAnalysis.rows[0].factorLabel, '×1.0', 'τ is independent of ε');
  assert.equal(r.scalingAnalysis.rows[3].factorLabel, '×4.0', 'U_max quadruples when ε doubles');
});
