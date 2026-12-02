import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CLAIM_CARDS_52,
  COMPARISON_QUIZZES_52,
  DEFAULT_LINROT_52_PARAMS,
  DERIVATION_QUIZZES_52,
  SKETCH_CHALLENGES_52,
  buildComparisonRows52,
  buildRadiusProfile52,
  buildSymbolicDerivations52,
  buildTimeSeries52,
  evaluateLinRot52,
  senseFromCcw52,
} from './linear-rotational-5-2';

describe('Topic 5.2 Connecting Linear and Rotational Motion physics engine', () => {
  it('enforces EK 5.2.A.1 and 5.2.A.2: Delta s = r Delta theta, v = r omega, a_T = r alpha', () => {
    const ev = evaluateLinRot52({
      ...DEFAULT_LINROT_52_PARAMS,
      mode: 'arc_unroller',
      signConvention: 'ccw_pos',
      theta0Rad: 0.5,
      omega0RadS: 1.0,
      alphaRadS2: 0.6,
      radiusM: 1.25,
      simTimeS: 2.0,
    });

    // Delta theta = 1.0*2 + 0.5*0.6*4 = 3.2 rad
    // omega = 1.0 + 0.6*2 = 2.2 rad/s
    // alpha = 0.6 rad/s^2
    assert.ok(Math.abs(ev.deltaThetaSignedRad - 3.2) < 1e-9);
    assert.ok(Math.abs(ev.omegaSignedRadS - 2.2) < 1e-9);
    assert.ok(Math.abs(ev.alphaSignedRadS2 - 0.6) < 1e-9);

    const p = ev.primaryPoint;
    assert.ok(Math.abs(p.arcLengthSignedM - 1.25 * 3.2) < 1e-9);
    assert.ok(Math.abs(p.linearSpeedSignedMS - 1.25 * 2.2) < 1e-9);
    assert.ok(Math.abs(p.tangentialAccelSignedMS2 - 1.25 * 0.6) < 1e-9);
    assert.ok(Math.abs(p.centripetalAccelMS2 - 1.25 * 2.2 * 2.2) < 1e-9);
    assert.ok(
      Math.abs(
        p.totalAccelMagMS2 -
          Math.hypot(p.tangentialAccelMagMS2, p.centripetalAccelMS2),
      ) < 1e-9,
    );
  });

  it('enforces EK 5.2.A.3: all points on a rigid body share identical omega and alpha while linear quantities scale with r', () => {
    const ev = evaluateLinRot52({
      ...DEFAULT_LINROT_52_PARAMS,
      mode: 'multi_radius',
      omega0RadS: 0.8,
      alphaRadS2: 0.5,
      probe1RadiusM: 0.4,
      probe2RadiusM: 0.8,
      probe3RadiusM: 1.2,
      simTimeS: 3.0,
    });

    const [p1, p2, p3] = ev.multiProbes;
    // Shared angular motion
    assert.ok(Math.abs(p1.omegaSignedRadS - p2.omegaSignedRadS) < 1e-9);
    assert.ok(Math.abs(p2.omegaSignedRadS - p3.omegaSignedRadS) < 1e-9);
    assert.ok(Math.abs(p1.alphaSignedRadS2 - p3.alphaSignedRadS2) < 1e-9);
    assert.ok(Math.abs(p1.deltaThetaSignedRad - p3.deltaThetaSignedRad) < 1e-9);

    // Exact linear scaling with radius r (1 : 2 : 3)
    assert.ok(Math.abs(p2.linearSpeedMagMS / p1.linearSpeedMagMS - 2) < 1e-9);
    assert.ok(Math.abs(p3.linearSpeedMagMS / p1.linearSpeedMagMS - 3) < 1e-9);
    assert.ok(Math.abs(p3.arcLengthMagM / p1.arcLengthMagM - 3) < 1e-9);
    assert.ok(Math.abs(p3.tangentialAccelMagMS2 / p1.tangentialAccelMagMS2 - 3) < 1e-9);
    assert.ok(Math.abs(p3.centripetalAccelMS2 / p1.centripetalAccelMS2 - 3) < 1e-9);
    // Acceleration tilt angle phi = atan2(a_c, |a_T|) is identical across all r!
    assert.ok(Math.abs(p1.accelAngleFromTangentDeg - p3.accelAngleFromTangentDeg) < 1e-9);
  });

  it('keeps tangential and centripetal acceleration vectors strictly orthogonal in 2D Cartesian components', () => {
    const ev = evaluateLinRot52({
      ...DEFAULT_LINROT_52_PARAMS,
      mode: 'total_accel',
      omega0RadS: 1.5,
      alphaRadS2: -0.7,
      radiusM: 1.1,
      simTimeS: 1.4,
    });

    const p = ev.primaryPoint;
    const dot = p.aTxMS2 * p.aCxMS2 + p.aTyMS2 * p.aCyMS2;
    assert.ok(Math.abs(dot) < 1e-9, `Expected orthogonal a_T and a_c, got dot=${dot}`);
    const netFromVec = Math.hypot(p.aNetXMS2, p.aNetYMS2);
    assert.ok(Math.abs(netFromVec - p.totalAccelMagMS2) < 1e-9);
    assert.equal(ev.isSlowingDown, true);
  });

  it('handles uniform circular motion (alpha = 0, omega != 0): a_T = 0 but a_c = v^2/r = r omega^2 > 0', () => {
    const ev = evaluateLinRot52({
      ...DEFAULT_LINROT_52_PARAMS,
      mode: 'total_accel',
      omega0RadS: 2.0,
      alphaRadS2: 0,
      radiusM: 0.9,
      simTimeS: 2.5,
    });

    const p = ev.primaryPoint;
    assert.ok(Math.abs(p.tangentialAccelMagMS2) < 1e-9);
    assert.ok(Math.abs(p.centripetalAccelMS2 - 0.9 * 4.0) < 1e-9);
    assert.ok(Math.abs(p.totalAccelMagMS2 - p.centripetalAccelMS2) < 1e-9);
    assert.ok(Math.abs(p.accelAngleFromTangentDeg - 90) < 1e-9);
  });

  it('enforces LO 5.2.A belt-pulley constraint: shared belt s, v, a_T with inverse angular scaling R1*omega1 = R2*omega2', () => {
    const ev = evaluateLinRot52({
      ...DEFAULT_LINROT_52_PARAMS,
      mode: 'coupled_pulleys',
      pulley1RadiusM: 1.2,
      pulley2RadiusM: 0.4,
      omega0RadS: 1.0,
      alphaRadS2: 0.5,
      simTimeS: 2.0,
    });

    const { pulley1, pulley2, radiusRatioR1OverR2 } = ev.coupled;
    assert.ok(Math.abs(radiusRatioR1OverR2 - 3.0) < 1e-9);
    // Shared linear belt quantities
    assert.ok(Math.abs(pulley1.arcLengthSignedM - pulley2.arcLengthSignedM) < 1e-9);
    assert.ok(Math.abs(pulley1.linearSpeedSignedMS - pulley2.linearSpeedSignedMS) < 1e-9);
    assert.ok(
      Math.abs(pulley1.tangentialAccelSignedMS2 - pulley2.tangentialAccelSignedMS2) < 1e-9,
    );
    // Inverse angular scaling: smaller pulley spins 3x faster & accelerates 3x faster angularly
    assert.ok(Math.abs(pulley2.omegaSignedRadS / pulley1.omegaSignedRadS - 3.0) < 1e-9);
    assert.ok(Math.abs(pulley2.alphaSignedRadS2 / pulley1.alphaSignedRadS2 - 3.0) < 1e-9);
    // Centripetal acceleration on smaller pulley is 3x larger (v^2/R2 vs v^2/R1)
    assert.ok(Math.abs(pulley2.centripetalAccelMS2 / pulley1.centripetalAccelMS2 - 3.0) < 1e-9);
  });

  it('respects CW/CCW Boundary Statement sign convention cleanly', () => {
    const ccwEv = evaluateLinRot52({
      ...DEFAULT_LINROT_52_PARAMS,
      signConvention: 'ccw_pos',
      omega0RadS: 1.5,
      alphaRadS2: 0.4,
      simTimeS: 1.0,
    });
    const cwEv = evaluateLinRot52({
      ...DEFAULT_LINROT_52_PARAMS,
      signConvention: 'cw_pos',
      omega0RadS: 1.5,
      alphaRadS2: 0.4,
      simTimeS: 1.0,
    });

    assert.equal(ccwEv.omegaSense, 'CCW');
    assert.equal(cwEv.omegaSense, 'CW');
    assert.equal(senseFromCcw52(0), 'At Rest');
    // Same magnitudes regardless of sign convention
    assert.ok(
      Math.abs(ccwEv.primaryPoint.linearSpeedMagMS - cwEv.primaryPoint.linearSpeedMagMS) < 1e-9,
    );
    assert.ok(
      Math.abs(ccwEv.primaryPoint.arcLengthMagM - cwEv.primaryPoint.arcLengthMagM) < 1e-9,
    );
  });

  it('builds consistent 1.C graphs, 2.A derivations, 2.C comparisons, and 3.B claim cards', () => {
    const ev = evaluateLinRot52(DEFAULT_LINROT_52_PARAMS);
    const ts = buildTimeSeries52(DEFAULT_LINROT_52_PARAMS, 40);
    const rp = buildRadiusProfile52(DEFAULT_LINROT_52_PARAMS, 20);
    const deriv = buildSymbolicDerivations52(DEFAULT_LINROT_52_PARAMS, ev);
    const cmp = buildComparisonRows52(DEFAULT_LINROT_52_PARAMS, ev);

    assert.equal(ts.length, 41);
    assert.equal(rp.length, 21);
    assert.ok(rp[0].vMS === 0 && rp[0].sM === 0);
    assert.ok(Math.abs(rp[0].omegaRadS - rp[20].omegaRadS) < 1e-9);
    assert.equal(deriv.length, 4);
    assert.ok(cmp.length >= 5);
    assert.ok(SKETCH_CHALLENGES_52.length >= 3);
    assert.ok(DERIVATION_QUIZZES_52.length >= 3);
    assert.ok(COMPARISON_QUIZZES_52.length >= 3);
    assert.equal(CLAIM_CARDS_52.length, 4);
  });
});
