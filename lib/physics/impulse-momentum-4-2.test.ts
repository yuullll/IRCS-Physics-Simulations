import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_IMPULSE_42_PARAMS,
  Impulse42Mode,
  SKETCH_CHALLENGES_42,
  DERIVATION_CHALLENGES_42,
  COMPARISON_CHALLENGES_42,
  JUSTIFICATION_CARDS_42,
  evalForceProfile,
  evalImpulseIntegral,
  solveForceIntegral,
  solveVectorImpulse,
  solveCushionCompare,
  solveVariableMass,
  evaluateImpulse42,
  getChartTabLabels42,
  buildImpulseChartData42,
  buildDerivationSteps42,
  buildComparisonRows42,
} from './impulse-momentum-4-2';

describe('Topic 4.2 Change in Momentum & Impulse — Pure Physics Engine', () => {
  it('verifies 4.2.A.1–5 and 4.2.B.2.i–ii for constant, triangular, sinusoidal, and biphasic pulses', () => {
    const fPeak = 24.0;
    const tStart = 0.4;
    const dur = 1.2;
    const m = 2.0;

    // Constant pulse: J = F * dt
    const constSol = solveForceIntegral('constant', m, 2.0, fPeak, tStart, dur, tStart + dur);
    assert.ok(Math.abs(constSol.jTotalNs - fPeak * dur) < 1e-9);
    assert.ok(Math.abs(constSol.pFinalKgMs - (m * 2.0 + fPeak * dur)) < 1e-9);

    // Triangular pulse: J = 0.5 * F_peak * dt
    const triSol = solveForceIntegral('triangular', m, 2.0, fPeak, tStart, dur, tStart + dur);
    assert.ok(Math.abs(triSol.jTotalNs - 0.5 * fPeak * dur) < 1e-9);
    // At midpoint: slope dp/dt = fPeak, accel = fPeak / m
    const triMid = solveForceIntegral('triangular', m, 2.0, fPeak, tStart, dur, tStart + dur * 0.5);
    assert.ok(Math.abs(triMid.slopeDpDtN - fPeak) < 1e-9);
    assert.ok(Math.abs(triMid.accelMs2 - fPeak / m) < 1e-9);

    // Sinusoidal pulse: J = (2/pi) * F_peak * dt
    const sinSol = solveForceIntegral('sinusoidal', m, 2.0, fPeak, tStart, dur, tStart + dur);
    assert.ok(Math.abs(sinSol.jTotalNs - (2 / Math.PI) * fPeak * dur) < 1e-9);

    // Biphasic pulse: full-cycle net J = 0, p_f = p_0, while midpoint excursion = F_peak * dt / pi
    const biSol = solveForceIntegral('biphasic', m, 3.0, fPeak, tStart, dur, tStart + dur);
    assert.ok(Math.abs(biSol.jTotalNs) < 1e-9);
    assert.ok(Math.abs(biSol.pFinalKgMs - biSol.p0KgMs) < 1e-9);
    assert.ok(Math.abs(biSol.midpointExcursionNs - (fPeak * dur) / Math.PI) < 1e-9);

    // Numerical derivative dp/dt === F_net(t) across arbitrary times
    const eps = 1e-5;
    for (const prof of ['triangular', 'sinusoidal', 'biphasic'] as const) {
      for (const tProbe of [0.55, 0.9, 1.35]) {
        const jPlus = evalImpulseIntegral(prof, fPeak, tStart, dur, tProbe + eps);
        const jMinus = evalImpulseIntegral(prof, fPeak, tStart, dur, tProbe - eps);
        const deriv = (jPlus - jMinus) / (2 * eps);
        const exactF = evalForceProfile(prof, fPeak, tStart, dur, tProbe);
        assert.ok(Math.abs(deriv - exactF) < 1e-5, `dp/dt mismatch for ${prof} at t=${tProbe}`);
      }
    }
  });

  it('verifies 4.2.A.3 & 4.2.B.1 2D vector impulse subtraction and direction alignment', () => {
    // 90-degree turn at constant speed: |J| = sqrt(2) * m * v, θ_J = 135 deg, ΔK = 0
    const turn90 = solveVectorImpulse(2.0, 6.0, 0, 6.0, 90, 0.1);
    assert.ok(Math.abs(turn90.jMag - Math.SQRT2 * 12) < 1e-9);
    assert.ok(Math.abs(turn90.jAngleDeg - 135) < 1e-9);
    assert.equal(turn90.jAngleDeg, turn90.fAvgAngleDeg);
    assert.ok(Math.abs(turn90.deltaKJ) < 1e-9);

    // 1D rebound (0 -> 180 deg) => |J| = 2 m v
    const rebound = solveVectorImpulse(3.0, 5.0, 0, 5.0, 180, 0.2);
    assert.ok(Math.abs(rebound.jMag - 30.0) < 1e-9);
    assert.ok(Math.abs(rebound.fAvgMag - 150.0) < 1e-9);
    assert.ok(Math.abs(rebound.jAngleDeg - 180) < 1e-9);
  });

  it('verifies Skill 2.C cushioning vs. rebound comparisons', () => {
    // Equal impulse (both stick e=0), Lane B has 5x longer contact duration => 1/5 peak & avg force
    const cush = solveCushionCompare(2, 6, 0, 0.08, 2, 6, 0, 0.4, 1.0);
    assert.equal(cush.equalImpulse, true);
    assert.ok(Math.abs(cush.jRatioBtoA - 1.0) < 1e-9);
    assert.ok(Math.abs(cush.fAvgRatioBtoA - 0.2) < 1e-9);
    assert.ok(Math.abs(cush.fPeakRatioBtoA - 0.2) < 1e-9);

    // Elastic bounce (e=1) vs stick (e=0) with same Δt => 2x impulse & 2x peak force
    const bounce = solveCushionCompare(2, 6, 1.0, 0.2, 2, 6, 0.0, 0.2, 1.0);
    assert.equal(bounce.bounceVsStick, true);
    assert.ok(Math.abs(bounce.jRatioBtoA - 0.5) < 1e-9);
    assert.ok(Math.abs(bounce.fPeakRatioBtoA - 0.5) < 1e-9);
  });

  it('verifies 4.2.B.2.iii variable-mass constant-velocity dynamics F_net = (dm/dt)v', () => {
    const vm = solveVariableMass(2.0, 3.0, 4.0, 4.0, 2.5);
    assert.equal(vm.accelMs2, 0);
    assert.equal(vm.fNetN, 12.0); // 3 kg/s * 4 m/s
    assert.equal(vm.slopeDpDtN, 12.0);
    assert.equal(vm.mNowKg, 9.5); // 2 + 3*2.5
    assert.equal(vm.jNowNs, 30.0); // 12 * 2.5
    assert.equal(vm.deltaPKgMs, 30.0); // 7.5 * 4
    assert.equal(vm.pNowKgMs - vm.p0KgMs, vm.jNowNs);
  });

  it('produces valid charts, derivations, comparisons, and challenges across all 4 modes', () => {
    const modes: Impulse42Mode[] = [
      'force_integral',
      'vector_impulse',
      'cushion_compare',
      'variable_mass',
    ];

    for (const mode of modes) {
      const p = { ...DEFAULT_IMPULSE_42_PARAMS, mode };
      const ev = evaluateImpulse42(p);
      assert.ok(ev.keyInsight.length > 20);

      const tabs = getChartTabLabels42(mode);
      assert.equal(tabs.length, 3);

      for (const tab of tabs) {
        const chart = buildImpulseChartData42(p, ev, tab.id);
        assert.ok(chart.curveA.length >= 2);
        assert.ok(Number.isFinite(chart.currentPoint.x));
        assert.ok(Number.isFinite(chart.currentPoint.y));
        assert.ok(chart.xMax > chart.xMin);
        assert.ok(chart.yMax > chart.yMin);
      }

      assert.equal(buildDerivationSteps42(p, ev).length, 4);
      assert.equal(buildComparisonRows42(p, ev).length, 4);
    }

    assert.equal(SKETCH_CHALLENGES_42.length, 4);
    assert.equal(DERIVATION_CHALLENGES_42.length, 5);
    assert.equal(COMPARISON_CHALLENGES_42.length, 5);
    assert.equal(JUSTIFICATION_CARDS_42.length, 6);
  });
});
