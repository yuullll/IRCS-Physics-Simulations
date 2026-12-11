import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MAG124_PARAMS,
  MU_0,
  computeMag124State,
  type Mag124Params,
} from './mag-12-4';

function makeParams(overrides: Partial<Mag124Params>): Mag124Params {
  return { ...DEFAULT_MAG124_PARAMS, ...overrides };
}

test('EK 12.4.A.1.i & 12.4.A.2: Straight wire matches μ₀I/(2πr) and ∮ B·dℓ = μ₀I_enc holds for shifted, square, and outside loops', () => {
  const I = 12;
  const rCm = 6.0;
  const expectedB = ((MU_0 * I) / (2 * Math.PI * (rCm * 0.01))) * 1e6;
  const expectedMu0I = MU_0 * I * 1e6;

  // Concentric symmetric circle
  const sym = computeMag124State(
    makeParams({ mode: 'wire_cylinder', cylinderGeometry: 'thin_wire', loopShape: 'concentric', currentA: I, loopRadiusCm: rCm })
  ).wireCylinder;
  assert.ok(Math.abs(sym.bAtLoopMicroT - expectedB) < 1e-6);
  assert.ok(Math.abs(sym.circulationNumericMicroTm - expectedMu0I) < 1e-3);
  assert.ok(Math.abs(sym.bMaxAlongLoopMicroT - sym.bMinAlongLoopMicroT) < 1e-6);

  // Shifted off-center circle still enclosing wire
  const shifted = computeMag124State(
    makeParams({ mode: 'wire_cylinder', cylinderGeometry: 'thin_wire', loopShape: 'shifted', currentA: I, loopRadiusCm: rCm })
  ).wireCylinder;
  assert.ok(shifted.bMaxAlongLoopMicroT > shifted.bMinAlongLoopMicroT * 2);
  assert.ok(shifted.circulationErrorPct < 0.05, `Expected <0.05% error, got ${shifted.circulationErrorPct}`);

  // Square loop enclosing wire
  const square = computeMag124State(
    makeParams({ mode: 'wire_cylinder', cylinderGeometry: 'thin_wire', loopShape: 'square', currentA: I, loopRadiusCm: rCm })
  ).wireCylinder;
  assert.ok(square.circulationErrorPct < 0.05, `Expected <0.05% error for square, got ${square.circulationErrorPct}`);

  // External loop (I_enc = 0) still has nonzero local B yet zero circulation
  const outside = computeMag124State(
    makeParams({ mode: 'wire_cylinder', cylinderGeometry: 'thin_wire', loopShape: 'outside', currentA: I, loopRadiusCm: rCm })
  ).wireCylinder;
  assert.equal(outside.iEnclosedExactA, 0);
  assert.ok(outside.bMinAlongLoopMicroT > 1);
  assert.ok(Math.abs(outside.circulationNumericMicroTm) < 1e-3);
});

test('Boundary #1 Cylinders: Uniform J scales as r, linear J(r)=αr scales as r², and coaxial cable shields r ≥ R₃', () => {
  const I = 10;
  const R = 6.0;
  const halfR = 3.0;

  const unif = computeMag124State(
    makeParams({ mode: 'wire_cylinder', cylinderGeometry: 'solid_uniform', currentA: I, cylinderRadiusCm: R, loopRadiusCm: halfR })
  ).wireCylinder;
  assert.ok(Math.abs(unif.iEnclosedExactA - I * 0.25) < 1e-9);
  const expectedUnifB = ((MU_0 * I * (halfR * 0.01)) / (2 * Math.PI * (R * 0.01) ** 2)) * 1e6;
  assert.ok(Math.abs(unif.bAtLoopMicroT - expectedUnifB) < 1e-6);

  const nonunif = computeMag124State(
    makeParams({ mode: 'wire_cylinder', cylinderGeometry: 'solid_nonuniform', currentA: I, cylinderRadiusCm: R, loopRadiusCm: halfR })
  ).wireCylinder;
  assert.ok(Math.abs(nonunif.iEnclosedExactA - I * 0.125) < 1e-9);
  const expectedNonunifB = ((MU_0 * I * (halfR * 0.01) ** 2) / (2 * Math.PI * (R * 0.01) ** 3)) * 1e6;
  assert.ok(Math.abs(nonunif.bAtLoopMicroT - expectedNonunifB) < 1e-6);

  // Coaxial outer shielding for r > R when return current = -I
  const coaxOut = computeMag124State(
    makeParams({
      mode: 'wire_cylinder',
      cylinderGeometry: 'coaxial_cable',
      currentA: I,
      cylinderRadiusCm: R,
      loopRadiusCm: 9.0,
      coaxReturnRatio: -1.0,
    })
  ).wireCylinder;
  assert.equal(coaxOut.iEnclosedExactA, 0);
  assert.equal(coaxOut.bAtLoopMicroT, 0);
});

test('EK 12.4.A.1.ii–iii & Boundary #1 Slab: Solenoid equals μ₀nI inside (0 outside), slab equals μ₀J|y| inside and μ₀Jd outside', () => {
  const n = 1200;
  const I = 5;
  const solOut = computeMag124State(
    makeParams({
      mode: 'solenoid_slab',
      solenoidSlabGeometry: 'solenoid',
      solenoidTurnDensity: n,
      solenoidCurrentA: I,
      solenoidRadiusCm: 4.5,
      rectLoopWidthCm: 10,
      rectLoopTopCm: 7.5,
    })
  ).solenoidSlab;
  const expectedSol = MU_0 * n * I * 1e6;
  assert.ok(Math.abs(solOut.bInsideMicroT - expectedSol) < 1e-6);
  assert.equal(solOut.bOutsideMicroT, 0);
  assert.ok(Math.abs(solOut.circulationTotalMicroTm - solOut.mu0IEncMicroTm) < 1e-6);

  // Both legs inside solenoid -> I_enc = 0 and total circulation = 0 (proving uniform B inside)
  const solIn = computeMag124State(
    makeParams({
      mode: 'solenoid_slab',
      solenoidSlabGeometry: 'solenoid',
      solenoidTurnDensity: n,
      solenoidCurrentA: I,
      solenoidRadiusCm: 4.5,
      rectLoopWidthCm: 10,
      rectLoopTopCm: 3.0,
    })
  ).solenoidSlab;
  assert.equal(solIn.iEnclosedA, 0);
  assert.equal(solIn.circulationTotalMicroTm, 0);

  // Conductive slab inside & outside
  const JkA = 10; // 10,000 A/m²
  const dCm = 4.0;
  const slabIn = computeMag124State(
    makeParams({
      mode: 'solenoid_slab',
      solenoidSlabGeometry: 'slab',
      slabCurrentDensityKA: JkA,
      slabHalfThicknessCm: dCm,
      rectLoopWidthCm: 8,
      rectLoopTopCm: 2.0,
    })
  ).solenoidSlab;
  assert.ok(Math.abs(slabIn.bInsideMicroT - MU_0 * (JkA * 1000) * 0.02 * 1e6) < 1e-6);
  assert.ok(Math.abs(slabIn.circulationTotalMicroTm - slabIn.mu0IEncMicroTm) < 1e-6);

  const slabOut = computeMag124State(
    makeParams({
      mode: 'solenoid_slab',
      solenoidSlabGeometry: 'slab',
      slabCurrentDensityKA: JkA,
      slabHalfThicknessCm: dCm,
      rectLoopWidthCm: 8,
      rectLoopTopCm: 9.0,
    })
  ).solenoidSlab;
  assert.ok(Math.abs(slabOut.bInsideMicroT - MU_0 * (JkA * 1000) * 0.04 * 1e6) < 1e-6);
});

test('EK 12.4.A.3 & 12.4.A.4: Superposition circulation ignores external wires, and Ampère–Maxwell gives identical total source on S₁ & S₂', () => {
  // Two antiparallel wires at x = ±5 cm; loop encloses only Wire 1 (+10 A)
  const sup = computeMag124State(
    makeParams({
      mode: 'superposition',
      superpositionPreset: 'two_wires',
      wire1CurrentA: 10,
      wire2CurrentA: -10,
      wireSpacingCm: 5.0,
      probeXCm: 0,
      probeYCm: 0,
      supLoopCenterXCm: -5.0,
      supLoopRadiusCm: 3.5,
    })
  ).superposition;
  assert.equal(sup.iEnclosedA, 10);
  assert.ok(sup.circulationErrorPct < 0.05);
  // At midpoint (0, 0), +10 A at (-5,0) gives +y field and -10 A at (+5,0) also gives +y field -> constructive 2x!
  const singleMid = ((MU_0 * 10) / (2 * Math.PI * 0.05)) * 1e6;
  assert.ok(Math.abs(sup.bNetMicroT.y - 2 * singleMid) < 1e-5);

  // Ampère–Maxwell continuity: S1 (wire) vs S2 (bulging gap) at r > R_cap yield identical total source current
  const s1 = computeMag124State(
    makeParams({ mode: 'maxwell_addition', maxwellState: 'charging', maxwellSurface: 'flat_wire', maxwellRateLevel: 3, maxwellLoopRadiusCm: 8.0 })
  ).maxwell;
  const s2 = computeMag124State(
    makeParams({ mode: 'maxwell_addition', maxwellState: 'charging', maxwellSurface: 'bulging_gap', maxwellRateLevel: 3, maxwellLoopRadiusCm: 8.0 })
  ).maxwell;
  assert.equal(s1.conductionCurrentA, 6);
  assert.equal(s1.displacementCurrentA, 0);
  assert.equal(s2.conductionCurrentA, 0);
  assert.equal(s2.displacementCurrentA, 6);
  assert.equal(s1.totalSourceCurrentA, s2.totalSourceCurrentA);

  // Steady fully-charged capacitor has 0 induced magnetic field
  const steady = computeMag124State(
    makeParams({ mode: 'maxwell_addition', maxwellState: 'steady', maxwellSurface: 'bulging_gap' })
  ).maxwell;
  assert.equal(steady.bInducedMicroT, 0);
  assert.equal(steady.displacementCurrentA, 0);
});
