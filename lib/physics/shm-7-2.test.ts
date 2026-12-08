import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SHM72_PARAMS,
  PLANET_PRESETS,
  QUALITATIVE_CURVE_OPTIONS,
  SHM72_QUESTIONS,
  SYMBOLIC_DERIVATIONS,
  TOPIC_7_2_CED,
  buildQualitativeCurve,
  computeMatchedPendulumLength,
  computePendulumExactPeriodFactor,
  computePendulumScalingPrediction,
  computeShm72Metrics,
  computeSpringScalingPrediction,
  evaluateShm72AtTime,
  getEffectiveSpringK,
  type Shm72Params,
} from './shm-7-2';

describe('Topic 7.2 — Frequency and Period of SHM Physics Engine', () => {
  it('enforces EK 7.2.A.1 identity T = 2*pi/omega = 1/f across modes', () => {
    const m1 = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'omega_period_freq',
      omegaDriver: 2 * Math.PI,
    });
    assert.ok(Math.abs(m1.periodA - 1.0) < 1e-9);
    assert.ok(Math.abs(m1.frequencyA - 1.0) < 1e-9);
    assert.ok(Math.abs(m1.periodFreqProduct - 1.0) < 1e-9);
    assert.ok(Math.abs(m1.twoPiOverOmega - m1.periodA) < 1e-9);
  });

  it('computes exact spring oscillator period T_s = 2*pi*sqrt(m/k) (EK 7.2.A.1.i)', () => {
    const params: Shm72Params = {
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      mass: 1.0,
      springK: 16.0,
      springArrangement: 'single',
    };
    const m = computeShm72Metrics(params);
    assert.ok(Math.abs(m.springOmega - 4.0) < 1e-9);
    assert.ok(Math.abs(m.springPeriod - Math.PI / 2) < 1e-9);
    assert.ok(Math.abs(m.springFrequency - 2 / Math.PI) < 1e-9);
  });

  it('proves spring period scaling: 4m doubles T_s, 4k halves T_s, amplitude & gravity have zero effect', () => {
    const base = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      mass: 1.0,
      springK: 16.0,
      amplitude: 0.4,
      gravity: 9.81,
      scaleMassB: 4,
      scaleKB: 1,
      scaleAmplitudeB: 2,
    });
    assert.ok(Math.abs(base.periodRatioBtoA - 2.0) < 1e-9);
    assert.ok(Math.abs(base.freqRatioBtoA - 0.5) < 1e-9);

    const stiffer = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      mass: 1.0,
      springK: 16.0,
      scaleMassB: 1,
      scaleKB: 4,
      scaleAmplitudeB: 1,
    });
    assert.ok(Math.abs(stiffer.periodRatioBtoA - 0.5) < 1e-9);
    assert.ok(Math.abs(stiffer.freqRatioBtoA - 2.0) < 1e-9);

    // Amplitude and gravity invariance
    const moonHighAmp = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      mass: 1.0,
      springK: 16.0,
      amplitude: 1.1,
      gravity: 1.62,
    });
    assert.ok(Math.abs(moonHighAmp.springPeriod - base.springPeriod) < 1e-9);
  });

  it('computes effective spring constants for parallel, series, and half-cut arrangements', () => {
    assert.equal(getEffectiveSpringK(20, 'single'), 20);
    assert.equal(getEffectiveSpringK(20, 'parallel'), 40);
    assert.equal(getEffectiveSpringK(20, 'half_cut'), 40);
    assert.equal(getEffectiveSpringK(20, 'series'), 10);

    const single = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      springArrangement: 'single',
    });
    const halfCut = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      springArrangement: 'half_cut',
    });
    const series = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      springArrangement: 'series',
    });
    assert.ok(Math.abs(halfCut.springPeriod / single.springPeriod - Math.SQRT1_2) < 1e-9);
    assert.ok(Math.abs(series.springPeriod / single.springPeriod - Math.SQRT2) < 1e-9);
  });

  it('computes exact small-angle pendulum period T_p = 2*pi*sqrt(l/g) and mass independence (EK 7.2.A.1.ii)', () => {
    const p1 = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'simple_pendulum',
      pendulumLength: 1.0,
      pendulumMass: 0.5,
      gravity: 9.81,
      scaleLengthB: 4,
      scaleGravityB: 1,
      scalePendMassB: 4,
    });
    const expectedT = 2 * Math.PI * Math.sqrt(1.0 / 9.81);
    assert.ok(Math.abs(p1.pendulumSmallAnglePeriod - expectedT) < 1e-9);
    assert.ok(Math.abs(p1.periodRatioBtoA - 2.0) < 1e-9);

    // Changing only bob mass leaves period completely unchanged
    const massOnly = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'simple_pendulum',
      pendulumLength: 1.0,
      pendulumMass: 5.0,
      gravity: 9.81,
      scaleLengthB: 1,
      scaleGravityB: 1,
      scalePendMassB: 4,
    });
    assert.ok(Math.abs(massOnly.pendulumSmallAnglePeriod - expectedT) < 1e-9);
    assert.ok(Math.abs(massOnly.periodRatioBtoA - 1.0) < 1e-9);
  });

  it('validates AGM exact pendulum correction for small vs large angles', () => {
    // At 10 deg, error should be < 0.25%
    const f10 = computePendulumExactPeriodFactor((10 * Math.PI) / 180);
    assert.ok(f10 > 1.0 && f10 < 1.0025);

    // At 60 deg, known exact ratio K(sin 30 deg)/(pi/2) ≈ 1.073182
    const f60 = computePendulumExactPeriodFactor((60 * Math.PI) / 180);
    assert.ok(Math.abs(f60 - 1.073182) < 1e-4);
  });

  it('matches spring and pendulum periods on Earth and diverges predictably on the Moon', () => {
    const lMatch = computeMatchedPendulumLength(1.0, 16.0, 9.81);
    const onEarth = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'paired_race_lab',
      mass: 1.0,
      springK: 16.0,
      pendulumLength: lMatch,
      gravity: 9.81,
      planetId: 'earth',
    });
    assert.equal(onEarth.isPairedSynchronized, true);
    assert.ok(Math.abs(onEarth.periodRatioBtoA - 1.0) < 1e-9);

    const onMoon = computeShm72Metrics({
      ...DEFAULT_SHM72_PARAMS,
      mode: 'paired_race_lab',
      mass: 1.0,
      springK: 16.0,
      pendulumLength: lMatch,
      gravity: 1.62,
      planetId: 'moon',
    });
    assert.equal(onMoon.isPairedSynchronized, false);
    assert.ok(Math.abs(onMoon.springPeriod - onEarth.springPeriod) < 1e-9);
    assert.ok(
      Math.abs(onMoon.periodRatioBtoA - Math.sqrt(9.81 / 1.62)) < 1e-6
    );
  });

  it('returns periodic kinematics with exact x(t + T) = x(t)', () => {
    const params: Shm72Params = {
      ...DEFAULT_SHM72_PARAMS,
      mode: 'spring_oscillator',
      mass: 2.0,
      springK: 18.0,
      amplitude: 0.65,
    };
    const m = computeShm72Metrics(params);
    const s0 = evaluateShm72AtTime(params, 0.37);
    const s1 = evaluateShm72AtTime(params, 0.37 + m.periodA);
    assert.ok(Math.abs(s0.dispA - s1.dispA) < 1e-9);
    assert.ok(Math.abs(s0.velA - s1.velA) < 1e-9);
    assert.ok(Math.abs(s1.cyclesA - s0.cyclesA - 1.0) < 1e-9);
  });

  it('generates valid Skill 1.C qualitative curves, Skill 2.A derivations, Skill 2.D scaling, and Skill 3.B bank', () => {
    for (const opt of QUALITATIVE_CURVE_OPTIONS) {
      const spec = buildQualitativeCurve(opt.id, DEFAULT_SHM72_PARAMS);
      assert.ok(spec.points.length >= 20);
      assert.ok(Number.isFinite(spec.currentPoint.x));
      assert.ok(Number.isFinite(spec.currentPoint.y));
    }

    assert.equal(SYMBOLIC_DERIVATIONS.length, 4);
    assert.equal(PLANET_PRESETS.length, 4);
    assert.equal(TOPIC_7_2_CED.suggestedSkills.length, 4);

    const springPred = computeSpringScalingPrediction(4, 1, 2);
    assert.ok(Math.abs(springPred.periodFactor - 2) < 1e-9);
    assert.ok(Math.abs(springPred.freqFactor - 0.5) < 1e-9);

    const pendPred = computePendulumScalingPrediction(1, 0.25, 4);
    assert.ok(Math.abs(pendPred.periodFactor - 2) < 1e-9);
    assert.ok(Math.abs(pendPred.freqFactor - 0.5) < 1e-9);

    assert.ok(SHM72_QUESTIONS.length >= 5);
    for (const q of SHM72_QUESTIONS) {
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.choices.length);
      assert.ok(q.explanation.length > 20);
    }
  });
});
