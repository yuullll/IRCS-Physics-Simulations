import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POTENTIAL91_PARAMS,
  K_COULOMB_91,
  buildChartSeries91,
  buildComparisonRows91,
  evaluatePotentialEnergy91,
  integrateExternalWorkMj,
  pairEnergyMj,
} from './electric-potential-energy-9-1';

test('9.1.A.1 & 9.1.A.2: External work from infinity equals U_E = k*q1*q2/r and matches numerical integral', () => {
  const params = {
    ...DEFAULT_POTENTIAL91_PARAMS,
    mode: 'work_from_inf' as const,
    infQ1MicroC: 4.0,
    infQ2MicroC: 3.0,
    infTargetRM: 1.5,
    infStartRM: 6.0,
  };
  const ev = evaluatePotentialEnergy91(params);
  const expectedMj = (K_COULOMB_91 * 4e-6 * 3e-6) / 1.5 * 1000;

  assert.ok(Math.abs(ev.workInf.uExactMj - expectedMj) < 1e-6);
  assert.equal(ev.workInf.wExtExactMj, ev.workInf.uExactMj);
  assert.equal(ev.workInf.wFieldExactMj, -ev.workInf.uExactMj);

  // Finite-path numerical Riemann integral matches exact delta U_E
  const numW = integrateExternalWorkMj(4.0, 3.0, 6.0, 1.5, 400);
  assert.ok(Math.abs(numW - ev.workInf.wExtFromStartMj) < 0.05);

  // Opposite sign charges produce negative U_E and negative external work
  const evOpp = evaluatePotentialEnergy91({ ...params, infQ2MicroC: -3.0 });
  assert.equal(evOpp.workInf.regime, 'attractive');
  assert.ok(Math.abs(evOpp.workInf.uExactMj + expectedMj) < 1e-6);

  // Halving r doubles U_E while quadrupling |F_E|
  const evHalf = evaluatePotentialEnergy91({ ...params, infTargetRM: 0.75 });
  assert.ok(Math.abs(evHalf.workInf.uExactMj / ev.workInf.uExactMj - 2) < 1e-6);
  assert.ok(Math.abs(evHalf.workInf.fElectricN / ev.workInf.fElectricN - 4) < 1e-6);
});

test('9.1.A.2: Two-charge release conserves E_tot = U_E + K across repulsive and attractive regimes', () => {
  // Repulsive release: r moves outward from 1.0 m to 2.5 m
  const evRep = evaluatePotentialEnergy91({
    ...DEFAULT_POTENTIAL91_PARAMS,
    mode: 'two_charge_well',
    wellQ1MicroC: 5.0,
    wellQ2MicroC: 2.0,
    wellR0M: 1.0,
    wellCurrentRM: 2.5,
    wellMassG: 2.0,
  });
  assert.equal(evRep.well.regime, 'repulsive');
  assert.ok(evRep.well.kineticMj > 0);
  assert.ok(Math.abs(evRep.well.uCurrentMj + evRep.well.kineticMj - evRep.well.totalEnergyMj) < 1e-6);

  // Attractive release: r moves inward from 2.0 m to 0.8 m
  const evAtt = evaluatePotentialEnergy91({
    ...DEFAULT_POTENTIAL91_PARAMS,
    mode: 'two_charge_well',
    wellQ1MicroC: 5.0,
    wellQ2MicroC: -2.0,
    wellR0M: 2.0,
    wellCurrentRM: 0.8,
    wellMassG: 2.0,
  });
  assert.equal(evAtt.well.regime, 'attractive');
  assert.ok(evAtt.well.uCurrentMj < evAtt.well.uInitialMj);
  assert.ok(evAtt.well.kineticMj > 0);
  assert.ok(Math.abs(evAtt.well.uCurrentMj + evAtt.well.kineticMj - evAtt.well.totalEnergyMj) < 1e-6);
});

test('9.1.A.3: Pairwise system sums match exact pair counts (3 for triangle/line, 6 for square) and are order-invariant', () => {
  // Triangle: 3 pairs, all distance L = 1.2 m
  const tri = evaluatePotentialEnergy91({
    ...DEFAULT_POTENTIAL91_PARAMS,
    mode: 'multi_pair_sum',
    pairGeometry: 'triangle',
    pairSpacingM: 1.2,
    pairQ1MicroC: 4.0,
    pairQ2MicroC: -3.0,
    pairQ3MicroC: 2.0,
    assemblyStep: 3,
    assemblyOrder: 'forward',
  });
  assert.equal(tri.multiPair.pairCount, 3);
  const expectedTri =
    pairEnergyMj(4, -3, 1.2) + pairEnergyMj(4, 2, 1.2) + pairEnergyMj(-3, 2, 1.2);
  assert.ok(Math.abs(tri.multiPair.uFullSystemMj - expectedTri) < 1e-6);
  assert.ok(Math.abs(tri.multiPair.uForwardCheckMj - tri.multiPair.uReverseCheckMj) < 1e-6);
  assert.equal(tri.multiPair.stepWorks[0].deltaWMj, 0);

  // Square: 6 pairs (4 edges L, 2 diagonals sqrt(2)*L)
  const sq = evaluatePotentialEnergy91({
    ...DEFAULT_POTENTIAL91_PARAMS,
    mode: 'multi_pair_sum',
    pairGeometry: 'square',
    pairSpacingM: 1.0,
    pairQ1MicroC: 2.0,
    pairQ2MicroC: 2.0,
    pairQ3MicroC: 2.0,
    pairQ4MicroC: 2.0,
    assemblyStep: 4,
    assemblyOrder: 'reverse',
  });
  assert.equal(sq.multiPair.pairCount, 6);
  const expectedSq = 4 * pairEnergyMj(2, 2, 1.0) + 2 * pairEnergyMj(2, 2, Math.SQRT2);
  assert.ok(Math.abs(sq.multiPair.uFullSystemMj - expectedSq) < 1e-6);
  assert.ok(Math.abs(sq.multiPair.uForwardCheckMj - sq.multiPair.uReverseCheckMj) < 1e-6);
});

test('9.1.A.2 & 9.1.A.3: Axis landscape satisfies F_x = -dU_E/dx and dipole zero-crossing', () => {
  const base = {
    ...DEFAULT_POTENTIAL91_PARAMS,
    mode: 'axis_landscape' as const,
    axisQ1MicroC: 4.0,
    axisQ2MicroC: 4.0,
    axisQ3MicroC: 2.0,
    axisHalfSpanM: 1.4,
    axisProbeXM: 0.4,
  };
  const ev = evaluatePotentialEnergy91(base);
  const eps = 1e-4;
  const evPlus = evaluatePotentialEnergy91({ ...base, axisProbeXM: 0.4 + eps });
  const evMinus = evaluatePotentialEnergy91({ ...base, axisProbeXM: 0.4 - eps });
  const numSlopeMjPerM = (evPlus.axis.uTotalSystemMj - evMinus.axis.uTotalSystemMj) / (2 * eps);
  assert.ok(Math.abs(numSlopeMjPerM - ev.axis.dUdXMjPerM) < 1e-2);
  assert.ok(Math.abs(-ev.axis.fNetXN * 1000 - ev.axis.dUdXMjPerM) < 1e-6);

  // Dipole midpoint: probe interaction energy = 0 while force != 0
  const dip = evaluatePotentialEnergy91({
    ...base,
    axisQ2MicroC: -4.0,
    axisProbeXM: 0.0,
  });
  assert.ok(Math.abs(dip.axis.uProbeInteractionMj) < 1e-6);
  assert.ok(Math.abs(dip.axis.fNetXN) > 0.01);
});

test('All 4 Topic 9.1 modes build finite 1.C chart series and 2.C comparison tables', () => {
  const modes = ['work_from_inf', 'two_charge_well', 'multi_pair_sum', 'axis_landscape'] as const;
  const metrics = ['primary', 'secondary', 'breakdown'] as const;
  for (const mode of modes) {
    const p = { ...DEFAULT_POTENTIAL91_PARAMS, mode };
    const ev = evaluatePotentialEnergy91(p);
    for (const metric of metrics) {
      const chart = buildChartSeries91(p, ev, metric);
      assert.ok(chart.points.length >= 3);
      assert.ok(Number.isFinite(chart.yMin) && Number.isFinite(chart.yMax));
      for (const pt of chart.points) {
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y1));
      }
    }
    const comp = buildComparisonRows91(p, ev);
    assert.ok(comp.rows.length === 4);
  }
});
