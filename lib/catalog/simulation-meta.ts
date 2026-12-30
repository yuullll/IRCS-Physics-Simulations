import {
  ALL_PHYSICS_UNITS,
  LIVE_SIMULATION_SLOTS,
  type PhysicsCourseId,
  type PhysicsSimulationMode,
} from './physics-catalog';

export interface SnapshotSummaryLike {
  id?: string;
  version?: string;
  timestamp?: string;
  title?: string;
  mode: string;
  viewMode?: '3d' | '2d';
  workbenchState?: Record<string, unknown>;
  fieldData?: {
    charges?: unknown[];
    controlsState?: { viewMode?: string };
  };
  circuitData?: {
    components?: unknown[];
    wires?: unknown[];
    controlsState?: { viewMode?: string };
  };
  camera?: unknown;
}

export interface SimulationBadgeInfo {
  mode: PhysicsSimulationMode;
  fullLabel: string;
  code: string;
  course: PhysicsCourseId;
  accentColor: 'cyan' | 'amber' | 'emerald' | 'rose' | 'sky';
  badgeClass: string;
  unitTitle: string;
}

const ACCENT_BADGE_CLASSES: Record<'cyan' | 'amber' | 'emerald' | 'rose' | 'sky', string> = {
  emerald: 'bg-[#7fd1b9]/[0.09] text-[#b2e6d6] border border-[#7fd1b9]/25',
  cyan: 'bg-[#8db3f7]/[0.09] text-[#bcd2fb] border border-[#8db3f7]/25',
  sky: 'bg-[#8db3f7]/[0.09] text-[#bcd2fb] border border-[#8db3f7]/25',
  amber: 'bg-[#e2b872]/[0.10] text-[#ebcd98] border border-[#e2b872]/25',
  rose: 'bg-[#e8917f]/[0.10] text-[#f0b6a9] border border-[#e8917f]/25',
};

const SIMULATION_BADGE_MAP = new Map<PhysicsSimulationMode, SimulationBadgeInfo>();

for (const unit of ALL_PHYSICS_UNITS) {
  for (const subtopic of unit.subtopics) {
    const slot = subtopic.simulation;
    if (!slot || slot.status !== 'live' || !slot.simulationMode) continue;

    const fullLabel = subtopic.isSummaryBlock
      ? `${subtopic.title} · ${slot.title}`
      : `Topic ${subtopic.title}`;

    const accentColor = slot.accentColor || (unit.course === 'mechanics' ? 'emerald' : 'sky');
    SIMULATION_BADGE_MAP.set(slot.simulationMode, {
      mode: slot.simulationMode,
      fullLabel,
      code: slot.code,
      course: unit.course,
      accentColor,
      badgeClass: ACCENT_BADGE_CLASSES[accentColor] || ACCENT_BADGE_CLASSES.sky,
      unitTitle: unit.title,
    });
  }
}

export function isValidSimulationMode(mode: unknown): mode is PhysicsSimulationMode {
  return (
    typeof mode === 'string' &&
    Object.prototype.hasOwnProperty.call(LIVE_SIMULATION_SLOTS, mode)
  );
}

/**
 * Returns the full catalog-backed topic badge label and course-appropriate styling
 * for any of the 73 AP Physics C simulations (e.g. "Topic 8.1 Electric Charge and Electric Force").
 */
export function getSimulationBadgeInfo(mode: string | undefined | null): SimulationBadgeInfo {
  if (mode && isValidSimulationMode(mode)) {
    const found = SIMULATION_BADGE_MAP.get(mode);
    if (found) return found;
    const slot = LIVE_SIMULATION_SLOTS[mode];
    const course: PhysicsCourseId = slot.course === 'mechanics' ? 'mechanics' : 'em';
    const accent = slot.accentColor || (course === 'mechanics' ? 'emerald' : 'sky');
    return {
      mode,
      fullLabel: `Topic ${slot.code} ${slot.title}`,
      code: slot.code,
      course,
      accentColor: accent,
      badgeClass: ACCENT_BADGE_CLASSES[accent],
      unitTitle: slot.unit,
    };
  }

  return {
    mode: 'field',
    fullLabel: 'Unknown Simulation',
    code: '—',
    course: 'em',
    accentColor: 'sky',
    badgeClass: ACCENT_BADGE_CLASSES.sky,
    unitTitle: 'AP Physics C',
  };
}

function formatSubModeLabel(raw: string): string {
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, ch => ch.toUpperCase())
    .slice(0, 32);
}

/**
 * Generates accurate, human-readable snapshot metadata for any of the 73 simulations
 * (avoiding hardcoded "0 components" on non-circuit workbenches).
 */
export function getSceneSnapshotSummary(snapshot: SnapshotSummaryLike | undefined | null): string {
  if (!snapshot) return 'Saved snapshot';
  const parts: string[] = [];

  if (snapshot.mode === 'field') {
    const charges = snapshot.fieldData?.charges?.length ?? 0;
    parts.push(`${charges} ${charges === 1 ? 'charge' : 'charges'}`);
    const vm = snapshot.viewMode || snapshot.fieldData?.controlsState?.viewMode;
    if (vm) parts.push(`${vm.toUpperCase()} view`);
  } else if (snapshot.mode === 'circuit') {
    const comps = snapshot.circuitData?.components?.length ?? 0;
    const wires = snapshot.circuitData?.wires?.length ?? 0;
    parts.push(`${comps} ${comps === 1 ? 'component' : 'components'}`);
    if (wires > 0) parts.push(`${wires} ${wires === 1 ? 'wire' : 'wires'}`);
    const vm = snapshot.viewMode || snapshot.circuitData?.controlsState?.viewMode;
    if (vm) parts.push(`${vm.toUpperCase()} view`);
  } else {
    const ws = snapshot.workbenchState;
    if (ws && typeof ws === 'object') {
      const paramsObj =
        ws.params && typeof ws.params === 'object'
          ? (ws.params as Record<string, unknown>)
          : ws.config && typeof ws.config === 'object'
          ? (ws.config as Record<string, unknown>)
          : ws.controls && typeof ws.controls === 'object'
          ? (ws.controls as Record<string, unknown>)
          : null;

      const subMode =
        (typeof ws.scenario === 'string' && ws.scenario) ||
        (typeof ws.labMode === 'string' && ws.labMode) ||
        (paramsObj && typeof paramsObj.mode === 'string' && paramsObj.mode) ||
        (paramsObj && typeof paramsObj.scenario === 'string' && paramsObj.scenario) ||
        (paramsObj && typeof paramsObj.preset === 'string' && paramsObj.preset) ||
        (paramsObj && typeof paramsObj.topology === 'string' && paramsObj.topology) ||
        null;

      if (subMode) {
        parts.push(formatSubModeLabel(subMode));
      }

      if (Array.isArray(ws.charges)) {
        parts.push(`${ws.charges.length} ${ws.charges.length === 1 ? 'charge' : 'charges'}`);
      } else if (paramsObj) {
        const paramCount = Object.keys(paramsObj).length;
        if (paramCount > 0) parts.push(`${paramCount} parameters`);
      } else {
        const keyCount = Object.keys(ws).length;
        if (keyCount > 0) parts.push(`${keyCount} settings`);
      }
    } else {
      parts.push('Saved configuration');
    }

    if (snapshot.viewMode) {
      parts.push(`${snapshot.viewMode.toUpperCase()} view`);
    }
  }

  if (snapshot.camera) {
    parts.push('Camera saved');
  }

  return parts.join(' · ') || 'Saved configuration';
}
