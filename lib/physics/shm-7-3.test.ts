import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SHM73_PARAMS,
  SHM73_DERIVATIONS,
  SHM73_QUESTIONS,
  TOPIC_7_3_CED,
  buildResonanceCurve,
  computeResonanceGain,
  computeResonancePhaseLag,
  computeShm73Metrics,
  evaluateShm73AtPosition,
  evaluateShm73AtTime,
  getLandmarkTime,
  type Shm73Params,
} from './shm-7-3';

describe('Topic 7.3 — Representing and Analyzing SHM Physics Engine', () => {
  it('enforces exact ODE identity a(t) = -omega^2 * x(t) and maxima v_max = A*omega, a_max = A*omega^2 (EK 7.3.A.2 & 7.3.A.3)', () => {
    const params: Shm73Params = {
      ...DEFAULT_SHM73_PARAMS,
      amplitude: 0.9,
      omega: 4.0,
      phaseDeg: 35,
    };
    const m = computeShm73Metrics(params);
    assert.ok(Math.abs(m.vMaxA - 3.6) < 1e-9);
    assert.ok(Math.abs(m.aMaxA - 14.4) < 1e-9);
    assert.ok(Math.abs(m.odeSlope - -16.0) < 1e-9);

    for (const t of [0, 0.17, 0.42, 0.95, 1.57]) {
      const s = evaluateShm73AtTime(params, t);
      assert.ok(Math.abs(s.aA - s.negOmegaSqXA) < 1e-9);
      // Energy/phase-space ellipse identity: (x/A)^2 + (v/v_max)^2 = 1
      const ellipse = (s.xA / params.amplitude) ** 2 + (s.vA / m.vMaxA) ** 2;
      assert.ok(Math.abs(ellipse - 1.0) < 1e-9);
    }
  });

  it('matches exact minima, maxima, and zeros at T/4 landmarks for cos(2*pi*f*t) and sin(2*pi*f*t) (EK 7.3.A.1.i-ii)', () => {
    const cosParams: Shm73Params = {
      ...DEFAULT_SHM73_PARAMS,
      amplitude: 0.8,
      omega: Math.PI, // T = 2.0 s
      phaseDeg: 0,
    };
    const m = computeShm73Metrics(cosParams);

    const s0 = evaluateShm73AtTime(cosParams, getLandmarkTime(cosParams, 't0'));
    assert.ok(Math.abs(s0.xA - 0.8) < 1e-9);
    assert.ok(Math.abs(s0.vA) < 1e-9);
    assert.ok(Math.abs(s0.aA + m.aMaxA) < 1e-9);

    const sQ1 = evaluateShm73AtTime(cosParams, getLandmarkTime(cosParams, 'tQ1'));
    assert.ok(Math.abs(sQ1.xA) < 1e-9);
    assert.ok(Math.abs(sQ1.vA + m.vMaxA) < 1e-9);
    assert.ok(Math.abs(sQ1.aA) < 1e-9);

    const sQ2 = evaluateShm73AtTime(cosParams, getLandmarkTime(cosParams, 'tQ2'));
    assert.ok(Math.abs(sQ2.xA + 0.8) < 1e-9);
    assert.ok(Math.abs(sQ2.vA) < 1e-9);
    assert.ok(Math.abs(sQ2.aA - m.aMaxA) < 1e-9);

    // Sine basis (phi = -90 deg) starts at x = 0 with v = +v_max
    const sinParams: Shm73Params = { ...cosParams, phaseDeg: -90 };
    const sin0 = evaluateShm73AtTime(sinParams, 0);
    assert.ok(Math.abs(sin0.xA) < 1e-9);
    assert.ok(Math.abs(sin0.vA - m.vMaxA) < 1e-9);
    assert.ok(Math.abs(sin0.aA) < 1e-9);
  });

  it('proves amplitude invariance of period (EK 7.3.A.5) and exact v_max/a_max scaling (Skill 2.C)', () => {
    const doubleAmp = computeShm73Metrics({
      ...DEFAULT_SHM73_PARAMS,
      mode: 'amplitude_compare',
      scaleAmpB: 2,
      scaleOmegaB: 1,
    });
    assert.ok(Math.abs(doubleAmp.periodRatioBtoA - 1.0) < 1e-9);
    assert.ok(Math.abs(doubleAmp.vMaxRatioBtoA - 2.0) < 1e-9);
    assert.ok(Math.abs(doubleAmp.aMaxRatioBtoA - 2.0) < 1e-9);

    const doubleOmega = computeShm73Metrics({
      ...DEFAULT_SHM73_PARAMS,
      mode: 'amplitude_compare',
      scaleAmpB: 1,
      scaleOmegaB: 2,
    });
    assert.ok(Math.abs(doubleOmega.periodRatioBtoA - 0.5) < 1e-9);
    assert.ok(Math.abs(doubleOmega.vMaxRatioBtoA - 2.0) < 1e-9);
    assert.ok(Math.abs(doubleOmega.aMaxRatioBtoA - 4.0) < 1e-9);
  });

  it('evaluates exact position-based speed and acceleration fractions (e.g. x = A/2 -> v = sqrt(3)/2 v_max)', () => {
    const atHalf = evaluateShm73AtPosition(1.0, 4.0, 0.5);
    assert.ok(Math.abs(atHalf.speedFracOfMax - Math.sqrt(3) / 2) < 1e-9);
    assert.ok(Math.abs(atHalf.accAbsFracOfMax - 0.5) < 1e-9);
    assert.ok(atHalf.acc < 0);
  });

  it('models resonance peaking near f_drive = f_0 with 90-degree phase lag at resonance (EK 7.3.A.4)', () => {
    const zeta = 0.1;
    const gainLow = computeResonanceGain(0.4, zeta);
    const gainRes = computeResonanceGain(1.0, zeta);
    const gainHigh = computeResonanceGain(1.8, zeta);

    assert.ok(gainRes > gainLow * 3);
    assert.ok(gainRes > gainHigh * 8);
    assert.ok(Math.abs(gainRes - 1 / (2 * zeta)) < 1e-9);

    const phaseAtRes = computeResonancePhaseLag(1.0, zeta);
    assert.ok(Math.abs(phaseAtRes - Math.PI / 2) < 1e-9);

    const curve = buildResonanceCurve(DEFAULT_SHM73_PARAMS, 60);
    assert.equal(curve.length, 61);
    const maxPt = curve.reduce((best, pt) => (pt.gain > best.gain ? pt : best), curve[0]);
    assert.ok(Math.abs(maxPt.ratio - 1.0) < 0.08);

    // Transient buildup grows monotonically from 0 toward steady-state amplitude
    const sEarly = evaluateShm73AtTime(
      { ...DEFAULT_SHM73_PARAMS, mode: 'resonance_driver', driveFreqRatio: 1.0 },
      0.2
    );
    const sLate = evaluateShm73AtTime(
      { ...DEFAULT_SHM73_PARAMS, mode: 'resonance_driver', driveFreqRatio: 1.0 },
      8.0
    );
    assert.ok(sLate.drivenEnvelopeAmp > sEarly.drivenEnvelopeAmp * 3);
  });

  it('provides valid CED 7.3 derivations, boundary statement, and Skill 3.B question bank', () => {
    assert.equal(SHM73_DERIVATIONS.length, 4);
    assert.equal(TOPIC_7_3_CED.suggestedSkills.length, 4);
    assert.ok(TOPIC_7_3_CED.boundaryStatement.length > 40);
    assert.ok(SHM73_QUESTIONS.length >= 5);
    for (const q of SHM73_QUESTIONS) {
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.choices.length);
      assert.ok(q.explanation.length > 20);
    }
  });
});
