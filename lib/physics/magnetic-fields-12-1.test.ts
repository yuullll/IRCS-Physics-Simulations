import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MAG_121_PARAMS,
  MU_0,
  buildBrokenBarMagnetPieces,
  computeEarthDipole,
  computeGaussianBoxFlux,
  computeMag121,
  computeMaterialDomains,
  computePermeabilityLab,
  computeProbeReading,
  computeTwoMagnets,
  evaluateBarMagnetsB,
} from './magnetic-fields-12-1';

test('12.1.A.3: Gauss law for magnetism yields zero net flux for whole magnet, north pole only, and external box', () => {
  const pieces = buildBrokenBarMagnetPieces(2.4, 1);

  for (const preset of ['whole_magnet', 'north_pole_only', 'external_space'] as const) {
    const audit = computeGaussianBoxFlux(pieces, preset);
    assert.ok(audit.fluxOutMicroWb > 0, `${preset} should have non-zero outward flux`);
    assert.ok(audit.fluxInMicroWb < 0, `${preset} should have non-zero inward flux`);
    assert.ok(
      audit.relativeResidual < 0.03,
      `${preset} net flux residual (${audit.relativeResidual.toFixed(4)}) should be near 0`,
    );
  }

  // Specifically verify internal S->N flux enters the cut face around ONLY the North pole
  const northAudit = computeGaussianBoxFlux(pieces, 'north_pole_only');
  assert.ok(
    northAudit.internalCutFaceFluxMicroWb < -1,
    'North-pole-only Gaussian box must receive substantial inward S->N flux across the cut face inside the magnet',
  );
});

test('12.1.A.3.ii: Bar magnet field points N->S externally and S->N internally', () => {
  const pieces = buildBrokenBarMagnetPieces(2.4, 1);
  // Center inside the magnet: B must point from South (-x) toward North (+x), so Bx > 0
  const bInside = evaluateBarMagnetsB(0, 0, 0, pieces);
  assert.ok(bInside.x > 0, 'Internal bar magnet field must point S -> N (+x)');

  // Outside along equator (y = 0.14 m): B returns from N toward S, so Bx < 0
  const bEquator = evaluateBarMagnetsB(0, 0.14, 0, pieces);
  assert.ok(bEquator.x < 0, 'External equatorial field must point N -> S (-x)');

  // Outside off North pole (x = +0.16 m): B points away from North pole (+x)
  const bNorthAxis = evaluateBarMagnetsB(0.16, 0, 0, pieces);
  assert.ok(bNorthAxis.x > 0, 'External axial field off North end must point away (+x)');
});

test('12.1.B.1.ii: Breaking a bar magnet into 2 or 4 pieces creates complete N-S dipoles with no monopoles', () => {
  for (const count of [2, 4] as const) {
    const pieces = buildBrokenBarMagnetPieces(2.4, count);
    assert.equal(pieces.length, count);

    let sumMoment = 0;
    for (const p of pieces) {
      sumMoment += p.dipoleMomentAm2;
      assert.ok(p.dipoleMomentAm2 > 0, 'Each broken piece must have a positive N-S dipole moment');
      assert.ok(p.northX > p.southX, 'Each piece must have both a distinct North and South end');
      // Field inside every individual piece points S -> N (+x)
      const bCenter = evaluateBarMagnetsB(p.centerX, 0, 0, pieces);
      assert.ok(bCenter.x > 0, `Piece ${p.id} internal field must point S -> N`);
    }
    assert.ok(Math.abs(sumMoment - 2.4) < 1e-9, 'Total dipole moment is conserved across broken pieces');
  }
});

test('12.1.B.1.iv: Magnetic dipole field decreases with distance (~1/r^3) and axial is ~2x equatorial', () => {
  const pieces = buildBrokenBarMagnetPieces(2.4, 1);
  // Test in far-field regime (r = 0.60 m >> magnet length 0.14 m)
  const reading = computeProbeReading(pieces, 0.6, 0);
  assert.ok(reading.doubleRadiusRefMT < reading.bMagMT, 'Field must decrease with increasing distance');
  assert.ok(
    reading.falloffRatio2r > 0.10 && reading.falloffRatio2r < 0.15,
    `B(2r)/B(r) = ${reading.falloffRatio2r.toFixed(3)} should be near 0.125 (1/r^3)`,
  );
  // Axial / equatorial ratio approaches 2 in far field
  assert.ok(
    reading.axialToEqRatio > 1.85 && reading.axialToEqRatio < 2.2,
    `Axial/Equatorial ratio ${reading.axialToEqRatio.toFixed(2)} should be near 2.0`,
  );
});

test('12.1.B.1.iii: Like poles repel with midpoint null; opposite poles attract with strong midpoint field', () => {
  const attract = computeTwoMagnets(2.4, 0.28, 'attract_ns');
  assert.equal(attract.interaction, 'attract');
  assert.ok(attract.signedForceOnRightN < 0, 'Opposite poles must pull together');
  assert.ok(attract.midpointBMagMT > 0.2, 'Opposite facing poles produce strong linking field at midpoint');

  const repelNN = computeTwoMagnets(2.4, 0.28, 'repel_nn');
  assert.equal(repelNN.interaction, 'repel');
  assert.ok(repelNN.signedForceOnRightN > 0, 'Like N-N poles must push apart');
  assert.ok(repelNN.midpointBMagMT < 1e-6, 'Symmetric N-N repulsion creates a zero-field null at midpoint');

  const repelSS = computeTwoMagnets(2.4, 0.28, 'repel_ss');
  assert.equal(repelSS.interaction, 'repel');
  assert.ok(repelSS.midpointBMagMT < 1e-6, 'Symmetric S-S repulsion creates a zero-field null at midpoint');
});

test('12.1.B.4: Earth magnetic dipole dips inward in Northern Hemisphere and doubles from equator to poles', () => {
  const eq = computeEarthDipole(0);
  const north45 = computeEarthDipole(45);
  const northPole = computeEarthDipole(90);
  const south45 = computeEarthDipole(-45);

  assert.ok(Math.abs(eq.inclinationDipDeg) < 0.01, 'Dip angle at magnetic equator is 0°');
  assert.ok(north45.inclinationDipDeg > 55 && north45.inclinationDipDeg < 70, 'Dip angle at 45°N is ~63.4°');
  assert.ok(south45.inclinationDipDeg < -55, 'Dip angle in Southern Hemisphere points upward out of Earth');
  assert.ok(
    Math.abs(northPole.bTotalUT / eq.bTotalUT - 2.0) < 0.01,
    'Earth dipole magnitude doubles from equator to pole',
  );
});

test('12.1.B.3: Ferromagnetic retains remanence, paramagnetic loses alignment when B_ext=0, diamagnetic opposes B_ext', () => {
  // Ferromagnetic iron with external field removed keeps remanent magnetization
  const ferroRemoved = computeMaterialDomains('ferromagnetic_iron', 30, true, 1);
  assert.equal(ferroRemoved.isPermanentlyMagnetized, true);
  assert.ok(ferroRemoved.netAlignmentFraction > 0.5, 'Ferromagnet retains strong domain alignment');

  // Paramagnetic aluminum with external field on aligns weakly; removed drops to 0
  const paraOn = computeMaterialDomains('paramagnetic_aluminum', 30, false, 1);
  assert.ok(paraOn.netAlignmentFraction > 0 && paraOn.netAlignmentFraction < 0.4);
  assert.ok(paraOn.muREffective > 1.0, 'Paramagnet has μ > μ0');

  const paraRemoved = computeMaterialDomains('paramagnetic_aluminum', 30, true, 1);
  assert.equal(paraRemoved.isPermanentlyMagnetized, false);
  assert.equal(paraRemoved.netAlignmentFraction, 0, 'Paramagnet loses all alignment when B_ext = 0');

  // Diamagnetic bismuth aligns OPPOSITE to B_ext with μ < μ0
  const diaOn = computeMaterialDomains('diamagnetic_bismuth', 30, false, 0);
  assert.ok(diaOn.netAlignmentFraction < 0, 'Diamagnet induced dipoles align opposite +B_ext');
  assert.ok(diaOn.muREffective < 1.0, 'Diamagnet has μ < μ0');
  assert.ok(diaOn.bInsideMT < 30, 'Diamagnet slightly weakens internal field');
});

test('12.1.C.1-3: Vacuum permeability μ0 is constant; matter permeability varies with field strength, temperature, and orientation', () => {
  assert.ok(Math.abs(MU_0 - 4 * Math.PI * 1e-7) < 1e-16);

  // Vacuum is strictly constant across B0, T, θ
  const vacA = computePermeabilityLab('vacuum', 10, 300, 0);
  const vacB = computePermeabilityLab('vacuum', 100, 1200, 90);
  assert.equal(vacA.muR, 1.0);
  assert.equal(vacB.muR, 1.0);

  // Ferromagnetic iron varies with B0 (saturation lowers μ_r)
  const feLowB = computePermeabilityLab('ferromagnetic_iron', 5, 300, 0);
  const feHighB = computePermeabilityLab('ferromagnetic_iron', 100, 300, 0);
  assert.ok(feLowB.muR > feHighB.muR, 'Magnetic saturation decreases μ_r at high B0');

  // Ferromagnetic iron varies with temperature and collapses above Curie T_C (1043 K)
  const feHot = computePermeabilityLab('ferromagnetic_iron', 15, 1150, 0);
  assert.equal(feHot.isAboveCurie, true);
  assert.ok(feHot.muR < 2, 'Above Curie temperature iron loses ferromagnetic permeability');

  // Ferromagnetic iron varies with crystalline orientation angle θ
  const feEasy = computePermeabilityLab('ferromagnetic_iron', 15, 300, 0);
  const feHard = computePermeabilityLab('ferromagnetic_iron', 15, 300, 90);
  assert.ok(feEasy.muR > feHard.muR, 'Permeability depends on crystal orientation angle');

  // Master solver smoke check
  const full = computeMag121(DEFAULT_MAG_121_PARAMS);
  assert.ok(full.activeEkTag.includes('12.1'));
  assert.ok(full.radialCurve.length >= 8);
});
