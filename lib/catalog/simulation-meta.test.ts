import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVE_SIMULATION_SLOTS, type PhysicsSimulationMode } from './physics-catalog';
import {
  getSceneSnapshotSummary,
  getSimulationBadgeInfo,
  isValidSimulationMode,
} from './simulation-meta';

test('getSimulationBadgeInfo resolves full topic badge for all 73 live simulations', () => {
  const modes = Object.keys(LIVE_SIMULATION_SLOTS) as PhysicsSimulationMode[];
  assert.equal(modes.length, 73);

  for (const mode of modes) {
    assert.equal(isValidSimulationMode(mode), true);
    const info = getSimulationBadgeInfo(mode);
    assert.equal(info.mode, mode);
    assert.ok(info.fullLabel.length > 6, `Expected full label for ${mode}, got "${info.fullLabel}"`);
    assert.notEqual(info.fullLabel, 'Electric Field');
    assert.notEqual(info.fullLabel, 'Circuit Workbench');
    assert.ok(info.badgeClass.includes('bg-'));
  }

  assert.equal(isValidSimulationMode('invalid_mode_xyz'), false);
  assert.equal(isValidSimulationMode(null), false);
  assert.match(getSimulationBadgeInfo('coulomb').fullLabel, /^Topic 8\.1 /);
  assert.match(getSimulationBadgeInfo('kinematics12').fullLabel, /^Topic 1\.2 /);
  assert.match(getSimulationBadgeInfo('potential92').fullLabel, /^Topic 9\.2 /);
});

test('getSceneSnapshotSummary reports accurate metadata without "0 components" on non-circuit modes', () => {
  const kinSummary = getSceneSnapshotSummary({
    id: 's1',
    version: '2.0',
    timestamp: '2026-12-13T00:00:00Z',
    title: 'Wave',
    mode: 'kinematics12',
    viewMode: '2d',
    workbenchState: { scenario: 'oscillating_wave', t1: 1.5, dt: 1.0 },
    camera: { x: 1, y: 2, z: 3, targetX: 0, targetY: 0, targetZ: 0 },
  });
  assert.equal(kinSummary.includes('components'), false);
  assert.ok(kinSummary.includes('Oscillating Wave'));
  assert.ok(kinSummary.includes('2D view'));
  assert.ok(kinSummary.includes('Camera saved'));

  const fieldSummary = getSceneSnapshotSummary({
    id: 's2',
    version: '2.0',
    timestamp: '2026-12-13T00:00:00Z',
    title: 'Dipole',
    mode: 'field',
    viewMode: '3d',
  });
  assert.ok(fieldSummary.includes('0 charges'));
  assert.equal(fieldSummary.includes('components'), false);
});
