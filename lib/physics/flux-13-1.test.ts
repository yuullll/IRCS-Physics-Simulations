import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FLUX131_PARAMS,
  MU_0,
  computeFlux131State,
  type Flux131Params,
} from './flux-13-1';

function makeParams(overrides: Partial<Flux131Params>): Flux131Params {
  return { ...DEFAULT_FLUX131_PARAMS, ...overrides };
}

test('EK 13.1.A.1 & 13.1.A.1.i–ii: Constant field Φ_B = B A cos θ works across shapes and flips sign across 90°', () => {
  // Rectangle 10 cm x 20 cm = 0.02 m², B = 50 mT = 0.05 T -> Φ_max = 1000 μWb
  const r0 = computeFlux131State(
    makeParams({ mode: 'uniform_tilt', planarShape: 'rectangle', uniformFieldMT: 50, shapeWidthCm: 20, shapeHeightCm: 10, tiltAngleDeg: 0 })
  ).uniform;
  assert.ok(Math.abs(r0.fluxMicroWb - 1000) < 1e-6);
  assert.equal(r0.signStatus, 'positive');

  // At θ = 60° (30° to plane), flux is exactly 500 μWb
  const r60 = computeFlux131State(
    makeParams({ mode: 'uniform_tilt', planarShape: 'rectangle', uniformFieldMT: 50, shapeWidthCm: 20, shapeHeightCm: 10, tiltAngleDeg: 60 })
  ).uniform;
  assert.ok(Math.abs(r60.fluxMicroWb - 500) < 1e-6);
  assert.equal(r60.planeAngleDeg, 30);

  // At θ = 90°, flux is identically 0
  const r90 = computeFlux131State(
    makeParams({ mode: 'uniform_tilt', planarShape: 'rectangle', uniformFieldMT: 50, shapeWidthCm: 20, shapeHeightCm: 10, tiltAngleDeg: 90 })
  ).uniform;
  assert.equal(r90.fluxMicroWb, 0);
  assert.equal(r90.signStatus, 'zero');

  // At θ = 120° (or flipped normal at 60°), flux is exactly -500 μWb
  const r120 = computeFlux131State(
    makeParams({ mode: 'uniform_tilt', planarShape: 'rectangle', uniformFieldMT: 50, shapeWidthCm: 20, shapeHeightCm: 10, tiltAngleDeg: 120 })
  ).uniform;
  assert.ok(Math.abs(r120.fluxMicroWb + 500) < 1e-6);
  assert.equal(r120.signStatus, 'negative');

  // Circle diameter 20 cm (R = 10 cm) -> A = 0.01 π m²; Semicircle is exactly half
  const circ = computeFlux131State(
    makeParams({ mode: 'uniform_tilt', planarShape: 'circle', uniformFieldMT: 50, shapeWidthCm: 20, tiltAngleDeg: 0 })
  ).uniform;
  const semi = computeFlux131State(
    makeParams({ mode: 'uniform_tilt', planarShape: 'semicircle', uniformFieldMT: 50, shapeWidthCm: 20, tiltAngleDeg: 0 })
  ).uniform;
  assert.ok(Math.abs(circ.fluxMicroWb - 2 * semi.fluxMicroWb) < 1e-6);
});

test('EK 13.1.A.2: Nonuniform ∫ B⃗·dA⃗ matches exact wire logarithm, linear triangle centroid, and quadratic integrals', () => {
  // Rectangular loop near long straight wire: Φ = (μ₀ I h / 2π) ln((d+w)/d)
  const I = 20;
  const dCm = 4;
  const wCm = 12;
  const hCm = 10;
  const wireRes = computeFlux131State(
    makeParams({
      mode: 'nonuniform_integral',
      nonuniformPreset: 'wire_rect',
      wireCurrentA: I,
      loopDistanceCm: dCm,
      integralWidthCm: wCm,
      integralHeightCm: hCm,
      integralTiltDeg: 0,
      riemannStrips: 48,
    })
  ).nonuniform;
  const expectedWireMicroWb = ((MU_0 * I * (hCm * 0.01)) / (2 * Math.PI)) * Math.log((dCm + wCm) / dCm) * 1e6;
  assert.ok(Math.abs(wireRes.exactFluxMicroWb - expectedWireMicroWb) < 1e-8);
  assert.ok(wireRes.errorPct < 0.15, `Expected wire Riemann error < 0.15%, got ${wireRes.errorPct}`);

  // Right triangle in linear gradient B(x) = B0 + α x -> Φ = 1/2 h w (B0 + 1/3 α w)
  const triRes = computeFlux131State(
    makeParams({
      mode: 'nonuniform_integral',
      nonuniformPreset: 'linear_triangle',
      gradientB0MT: 10,
      gradientSlopeMTPerM: 300, // 0.3 T/m
      integralWidthCm: 10, // 0.1 m -> 1/3 α w = 0.01 T = 10 mT -> avg B = 20 mT
      integralHeightCm: 20, // 0.2 m -> A = 0.01 m² -> Φ = 200 μWb
      integralTiltDeg: 0,
      riemannStrips: 40,
    })
  ).nonuniform;
  assert.ok(Math.abs(triRes.exactFluxMicroWb - 200) < 1e-6);
  assert.ok(triRes.errorPct < 0.1, `Expected triangle Riemann error < 0.1%, got ${triRes.errorPct}`);

  // Quadratic gradient rectangle
  const quadRes = computeFlux131State(
    makeParams({
      mode: 'nonuniform_integral',
      nonuniformPreset: 'quadratic_rect',
      gradientB0MT: 0,
      gradientSlopeMTPerM: 300,
      integralWidthCm: 10,
      integralHeightCm: 10,
      integralTiltDeg: 0,
      riemannStrips: 48,
    })
  ).nonuniform;
  assert.ok(quadRes.errorPct < 0.1);
});

test('EK 13.1.A.1.i–ii Closed Surfaces: Wedge, rotated cube, and hemisphere all satisfy ∮ B⃗·dA⃗ = 0 with opposite entering/exiting flux', () => {
  for (const closedShape of ['triangular_prism', 'tilted_cube', 'hemisphere_cap'] as const) {
    const res = computeFlux131State(
      makeParams({
        mode: 'closed_surface',
        closedShape,
        closedFieldMT: 60,
        prismAngleDeg: 35,
        cubeYawDeg: 32,
        cubePitchDeg: 21,
        closedScaleCm: 10,
      })
    ).closed;
    assert.ok(res.fluxExitingMicroWb > 10, `${closedShape} should have positive exiting flux`);
    assert.ok(res.fluxEnteringMicroWb < -10, `${closedShape} should have negative entering flux`);
    assert.ok(Math.abs(res.netFluxMicroWb) < 1e-6, `${closedShape} net closed flux must be 0, got ${res.netFluxMicroWb}`);
  }
});

test('Skill 2.C Dual Compare: Double radius at 60° tilt yields exact 2× flux ratio; 30° vs 150° yields opposite sign', () => {
  const doubleTilt = computeFlux131State(
    makeParams({
      mode: 'dual_compare',
      compShapeA: 'circle',
      compShapeB: 'circle',
      compFieldAMT: 50,
      compFieldBMT: 50,
      compSizeACm: 8,
      compSizeBCm: 16,
      compTiltADeg: 0,
      compTiltBDeg: 60,
    })
  ).compare;
  assert.ok(doubleTilt.ratioBtoA !== null && Math.abs(doubleTilt.ratioBtoA - 2.0) < 1e-6);

  const flipSign = computeFlux131State(
    makeParams({
      mode: 'dual_compare',
      compShapeA: 'rectangle',
      compShapeB: 'rectangle',
      compFieldAMT: 40,
      compFieldBMT: 40,
      compSizeACm: 10,
      compSizeBCm: 10,
      compTiltADeg: 30,
      compTiltBDeg: 150,
    })
  ).compare;
  assert.ok(flipSign.ratioBtoA !== null && Math.abs(flipSign.ratioBtoA + 1.0) < 1e-6);
  assert.equal(flipSign.sameSign, false);
});
