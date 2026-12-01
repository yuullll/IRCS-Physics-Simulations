import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONSERVATION_43_PARAMS,
  Conservation43Mode,
  COMPARISON_CHALLENGES_43,
  LAB_PROCEDURES_43,
  PROCEDURE_CHECKS_43,
  CLAIM_CARDS_43,
  solveCollision1D,
  solveSystemBoundary,
  solveExplosionRecoil,
  solveCollision2D,
  evaluateConservation43,
  getChartTabLabels43,
  buildConservationChartData43,
  buildMomentumBarModel43,
  buildComparisonRows43,
  buildLawSteps43,
} from './conservation-momentum-4-3';

describe('Topic 4.3 Conservation of Linear Momentum — Pure Physics Engine', () => {
  it('verifies 4.3.A.1–4 in 1D elastic, inelastic, and perfectly inelastic collisions', () => {
    for (const e of [1.0, 0.5, 0.0]) {
      for (const t of [0.2, 1.25, 1.3, 1.38, 2.4]) {
        const s = solveCollision1D(2.0, 6.0, 4.0, -1.5, e, t);
        const expectedPSys = 2.0 * 6.0 + 4.0 * -1.5; // 6.0
        assert.ok(Math.abs(s.p1NowKgMs + s.p2NowKgMs - expectedPSys) < 1e-9);
        assert.ok(Math.abs(s.vCmMs - expectedPSys / 6.0) < 1e-9);
        assert.ok(Math.abs(s.j2on1Ns + s.j1on2Ns) < 1e-9);
        assert.ok(Math.abs(s.f2on1NowN + s.f1on2NowN) < 1e-9);
        // COM position moves strictly linearly with v_cm regardless of collision phase
        const expectedXcm =
          (s.m2Kg - s.m1Kg) * 0.55 / s.totalMassKg + s.vCmMs * (t - 1.3) * 0.42;
        assert.ok(Math.abs(s.xCmM - expectedXcm) < 1e-9);
      }
    }
  });

  it('verifies LO 4.3.B system boundary selection and universal conservation', () => {
    // Isolated pair: F_ext = 0 => both_carts conserved, single carts NOT conserved
    const pairIso = solveSystemBoundary('both_carts', 2, 5, 3, -1, 0.5, 0, 2.2);
    assert.equal(pairIso.isConserved, true);
    assert.ok(Math.abs(pairIso.deltaPSys) < 1e-9);

    const c1Only = solveSystemBoundary('cart1_only', 2, 5, 3, -1, 0.5, 0, 2.2);
    const c2Only = solveSystemBoundary('cart2_only', 2, 5, 3, -1, 0.5, 0, 2.2);
    assert.equal(c1Only.isConserved, false);
    assert.equal(c2Only.isConserved, false);
    assert.ok(Math.abs(c1Only.deltaPSys + c2Only.deltaPSys) < 1e-9);

    // Nonzero F_ext = +6 N for t = 2 s => Δp_pair = +12, p_env = -12, universal system conserved
    const pairOpen = solveSystemBoundary('both_carts', 2, 5, 3, -1, 0.5, 6.0, 2.0);
    assert.equal(pairOpen.isConserved, false);
    assert.ok(Math.abs(pairOpen.deltaPSys - 12.0) < 1e-9);
    assert.ok(Math.abs(pairOpen.pEnvNow + 12.0) < 1e-9);

    const univ = solveSystemBoundary('carts_plus_env', 2, 5, 3, -1, 0.5, 6.0, 2.0);
    assert.equal(univ.isConserved, true);
    assert.ok(Math.abs(univ.deltaPSys) < 1e-9);
  });

  it('verifies 4.3.A.1 & 4.3.A.4 explosions in 1D and 3-body 2D while ΔK > 0', () => {
    const recRest = solveExplosionRecoil('recoil_rest', 2, 4, 2, 0, 6, 30, 150, 2.0);
    assert.ok(Math.abs(recRest.pSysXNow) < 1e-9);
    assert.ok(Math.abs(recRest.vCmXMs) < 1e-9);
    assert.ok(recRest.deltaKJ > 0);

    const moving = solveExplosionRecoil('moving_split', 2, 4, 2, 3.5, 6, 30, 150, 2.0);
    assert.ok(Math.abs(moving.pSysXNow - 6 * 3.5) < 1e-9);
    assert.ok(Math.abs(moving.vCmXMs - 3.5) < 1e-9);

    const burst3 = solveExplosionRecoil('burst_2d_3body', 2, 3, 1.5, 2.0, 7, 40, 145, 2.0);
    assert.equal(burst3.bodies.length, 3);
    assert.ok(Math.abs(burst3.pSysXNow - 6.5 * 2.0) < 1e-9);
    assert.ok(Math.abs(burst3.pSysYNow) < 1e-9);
    assert.ok(Math.abs(burst3.vCmXMs - 2.0) < 1e-9);
    assert.ok(Math.abs(burst3.vCmYMs) < 1e-9);
  });

  it('verifies 2D glancing collision conservation and 3D qualitative boundary', () => {
    const c2d = solveCollision2D(2, 3, 8, 35, 0.72, false, 2.0);
    assert.ok(Math.abs(c2d.pSysXAfter - c2d.pSysXBefore) < 1e-9);
    assert.ok(Math.abs(c2d.pSysYAfter) < 1e-9);
    assert.equal(c2d.pSysZAfter, 0);

    const c3d = solveCollision2D(2, 3, 8, 35, 0.72, true, 2.0);
    assert.ok(Math.abs(c3d.p1fz) > 0);
    assert.ok(Math.abs(c3d.pSysZAfter) < 1e-9);
  });

  it('builds valid 1.B charts, 1.A bars, 2.C comparisons, 3.A procedures, and 3.B steps/claims', () => {
    const modes: Conservation43Mode[] = [
      'collision_1d',
      'system_boundary',
      'explosion_recoil',
      'collision_2d',
    ];

    for (const mode of modes) {
      const p = { ...DEFAULT_CONSERVATION_43_PARAMS, mode };
      const ev = evaluateConservation43(p);
      assert.ok(ev.keyInsight.length > 20);

      const tabs = getChartTabLabels43(mode);
      assert.equal(tabs.length, 3);
      for (const tab of tabs) {
        const ch = buildConservationChartData43(p, ev, tab.id);
        assert.ok(ch.curveA.length >= 2);
        assert.ok(Number.isFinite(ch.currentPoint.x));
        assert.ok(Number.isFinite(ch.currentPoint.y));
        assert.ok(ch.xMax > ch.xMin);
        assert.ok(ch.yMax > ch.yMin);
      }

      const bar = buildMomentumBarModel43(p, ev);
      assert.ok(bar.initialBars.length >= 1 && bar.finalBars.length >= 2);
      assert.equal(buildComparisonRows43(p, ev).length, 4);
      assert.equal(buildLawSteps43(p, ev).length, 4);
    }

    assert.equal(COMPARISON_CHALLENGES_43.length, 5);
    assert.equal(LAB_PROCEDURES_43.length, 3);
    assert.equal(PROCEDURE_CHECKS_43.length, 4);
    assert.equal(CLAIM_CARDS_43.length, 6);
  });
});
