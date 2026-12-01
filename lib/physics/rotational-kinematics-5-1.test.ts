import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROTKIN_51_PARAMS,
  buildCalculationSteps51,
  buildKinematicCurves51,
  buildScalingRows51,
  evaluateKinematicsAtTime51,
  evaluateOrbitalModel51,
  evaluateRotKin51,
} from './rotational-kinematics-5-1';

const approx = (a: number, b: number, eps = 1e-4) => {
  assert.ok(Math.abs(a - b) <= eps, `Expected ${a} ≈ ${b} (|diff|=${Math.abs(a - b)} > ${eps})`);
};

test('EK 5.1.A.1 & 5.1.A.4.i: Constant angular acceleration satisfies all 3 kinematic equations', () => {
  const params = {
    ...DEFAULT_ROTKIN_51_PARAMS,
    mode: 'constant_alpha' as const,
    signConvention: 'ccw_pos' as const,
    theta0Rad: 0.5,
    omega0RadS: 4.0,
    alphaRadS2: -1.0,
    simTimeS: 3.0,
  };
  const kin = evaluateKinematicsAtTime51(params, 3.0);
  // ω = 4 + (-1)(3) = 1.0 rad/s
  approx(kin.omegaSignedRadS, 1.0);
  // θ = 0.5 + 4(3) + 0.5(-1)(9) = 8.0 rad, Δθ = 7.5 rad
  approx(kin.thetaSignedRad, 8.0);
  approx(kin.deltaThetaSignedRad, 7.5);
  // ω² = ω₀² + 2αΔθ => 1 = 16 + 2(-1)(7.5) = 1
  approx(kin.omegaSqLhs, kin.omegaSqRhs);
  // Reversal occurs at t = -4 / -1 = 4.0 s
  approx(kin.reversalTimeS!, 4.0);
  approx(kin.thetaAtReversalRad!, 8.5);
  assert.equal(kin.velDir, 'CCW');
  assert.equal(kin.accDir, 'CW');
  assert.equal(kin.isSpeedingUp, false);
});

test('EK 5.1.A.1.i: Rigid system points share ω but have opposite/scaled linear velocities', () => {
  const kin = evaluateKinematicsAtTime51(
    {
      ...DEFAULT_ROTKIN_51_PARAMS,
      mode: 'rigid_wheel',
      omega0RadS: 2.0,
      alphaRadS2: 0.0,
      radiusAM: 1.5,
      radiusBM: 0.75,
    },
    1.0,
  );
  const [pA, pB, pC] = kin.points;
  approx(pA.speedMs, 3.0);
  approx(pB.speedMs, 1.5);
  approx(pC.speedMs, 3.0);
  // Opposite rim points A and C move in strictly opposite linear directions!
  approx(pA.vxMs, -pC.vxMs);
  approx(pA.vyMs, -pC.vyMs);
});

test('EK 5.1.A.1.ii & Boundary Statement: CW+ vs CCW+ convention flips signs consistently', () => {
  const ccw = evaluateKinematicsAtTime51(
    {
      ...DEFAULT_ROTKIN_51_PARAMS,
      signConvention: 'ccw_pos',
      theta0Rad: 0,
      omega0RadS: 2.0,
      alphaRadS2: 1.0,
    },
    2.0,
  );
  const cw = evaluateKinematicsAtTime51(
    {
      ...DEFAULT_ROTKIN_51_PARAMS,
      signConvention: 'cw_pos',
      theta0Rad: 0,
      omega0RadS: 2.0,
      alphaRadS2: 1.0,
    },
    2.0,
  );
  assert.equal(ccw.velDir, 'CCW');
  assert.equal(cw.velDir, 'CW');
  approx(ccw.thetaPhysCCWRad, -cw.thetaPhysCCWRad);
  approx(ccw.omegaPhysCCWRadS, -cw.omegaPhysCCWRadS);
});

test('EK 5.1.A.2 & 5.1.A.3: Calculus profiles satisfy numerical derivatives dθ/dt = ω and dω/dt = α', () => {
  const dt = 1e-4;
  for (const calcProfile of ['cubic_poly', 'harmonic_osc', 'exp_ramp'] as const) {
    const params = {
      ...DEFAULT_ROTKIN_51_PARAMS,
      mode: 'calculus_kinematics' as const,
      calcProfile,
      calcAmp: 1.2,
      calcRate: 1.3,
    };
    const t = 2.1;
    const prev = evaluateKinematicsAtTime51(params, t - dt);
    const mid = evaluateKinematicsAtTime51(params, t);
    const next = evaluateKinematicsAtTime51(params, t + dt);

    const numOmega = (next.thetaSignedRad - prev.thetaSignedRad) / (2 * dt);
    const numAlpha = (next.omegaSignedRadS - prev.omegaSignedRadS) / (2 * dt);

    approx(mid.omegaSignedRadS, numOmega, 1e-3);
    approx(mid.alphaSignedRadS2, numAlpha, 1e-3);
  }
});

test('EK 5.1.A.1.iii: Earth–Sun orbital ratio distinguishes Object Model from Rigid System', () => {
  const closeBody = evaluateOrbitalModel51({
    ...DEFAULT_ROTKIN_51_PARAMS,
    mode: 'earth_sun_model',
    orbitRadiusRatio: 2.5,
    orbitOmegaRadS: 0.75,
    spinOmegaRadS: 3.0,
  });
  assert.equal(closeBody.objectModelValid, false);

  const farPlanet = evaluateOrbitalModel51({
    ...DEFAULT_ROTKIN_51_PARAMS,
    mode: 'earth_sun_model',
    orbitRadiusRatio: 20.0,
    orbitOmegaRadS: 0.8,
    spinOmegaRadS: 2.5,
  });
  assert.equal(farPlanet.objectModelValid, true);
  assert.ok(farPlanet.directionDeviationDeg < closeBody.directionDeviationDeg);
});

test('Pedagogical builders (1.C curves, 2.B steps, 2.D scaling) generate finite values across all 4 modes', () => {
  for (const mode of [
    'rigid_wheel',
    'constant_alpha',
    'calculus_kinematics',
    'earth_sun_model',
  ] as const) {
    const params = { ...DEFAULT_ROTKIN_51_PARAMS, mode };
    const ev = evaluateRotKin51(params);
    const curves = buildKinematicCurves51(params);
    assert.equal(curves.thetaPts.length, 61);
    assert.equal(curves.omegaPts.length, 61);
    assert.equal(curves.alphaPts.length, 61);
    for (const pt of curves.thetaPts) {
      assert.ok(Number.isFinite(pt.t) && Number.isFinite(pt.y));
    }

    const steps = buildCalculationSteps51(params, ev);
    assert.equal(steps.length, 4);

    const scaling = buildScalingRows51(params, ev);
    assert.equal(scaling.length, 4);
  }
});
