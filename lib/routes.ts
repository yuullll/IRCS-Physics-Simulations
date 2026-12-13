import {
  ALL_PHYSICS_UNITS,
  LIVE_SIMULATION_SLOTS,
  type PhysicsCourseId,
  type PhysicsModelSlot,
  type PhysicsSimulationMode,
  type PhysicsSubtopic,
  type PhysicsUnitModule,
} from './catalog/physics-catalog';

export const PLATFORM_SITE_TITLE = 'AP Physics C 3D Simulation Platform';
export const PLATFORM_SITE_DESCRIPTION =
  'Calculus-based interactive 3D physics simulation platform for AP Physics C: Mechanics and Electricity & Magnetism, spanning all 13 units and 73 interactive simulations.';

/**
 * Canonical URL segment per course. Avoids "&" so links never break or encode as "E%26M".
 */
export const COURSE_SLUGS: Record<PhysicsCourseId, string> = {
  mechanics: 'Mech',
  em: 'EM',
};

export const COURSE_DISPLAY_NAMES: Record<PhysicsCourseId, string> = {
  mechanics: 'AP Physics C: Mechanics',
  em: 'AP Physics C: Electricity & Magnetism',
};

export const COURSE_SHORT_NAMES: Record<PhysicsCourseId, string> = {
  mechanics: 'AP Physics C: Mechanics',
  em: 'AP Physics C: E&M',
};

export interface CourseFaviconSet {
  svg: string;
  png32: string;
  appleTouch: string;
  shortcut: string;
}

/**
 * Root-relative per-course favicon assets under public/icons/.
 * Root-relative paths ensure nested routes like /EM/Unit9/Topic2ElectricPotential/
 * resolve icons properly under Next.js static export + trailingSlash: true.
 */
export const COURSE_FAVICONS: Record<PhysicsCourseId, CourseFaviconSet> = {
  mechanics: {
    svg: '/icons/favicon-mech.svg',
    png32: '/icons/favicon-mech-32.png',
    appleTouch: '/icons/apple-touch-icon-mech.png',
    shortcut: '/icons/favicon-mech-32.png',
  },
  em: {
    svg: '/icons/favicon-em.svg',
    png32: '/icons/favicon-em-32.png',
    appleTouch: '/icons/apple-touch-icon-em.png',
    shortcut: '/icons/favicon-em-32.png',
  },
};

export function getFaviconSetForCourse(course: PhysicsCourseId): CourseFaviconSet {
  return COURSE_FAVICONS[course];
}

export function getMetadataIconsForCourse(course: PhysicsCourseId) {
  const set = COURSE_FAVICONS[course];
  return {
    icon: [
      { url: set.svg, type: 'image/svg+xml' },
      { url: set.png32, sizes: '32x32', type: 'image/png' },
    ],
    shortcut: [{ url: set.shortcut, type: 'image/png' }],
    apple: [{ url: set.appleTouch, sizes: '180x180', type: 'image/png' }],
  };
}

/**
 * Compact, JSON-serializable route descriptor shared across Server Components,
 * generateStaticParams, generateMetadata, and client navigation.
 */
export type PhysicsRouteDescriptor =
  | { kind: 'home' }
  | { kind: 'course'; course: PhysicsCourseId }
  | { kind: 'unit'; unitId: string }
  | { kind: 'simulation'; mode: PhysicsSimulationMode; unitId: string };

export interface CourseRouteEntry {
  kind: 'course';
  course: PhysicsCourseId;
  courseSlug: string;
  segments: [string];
  path: string;
  title: string;
  description: string;
}

export interface UnitRouteEntry {
  kind: 'unit';
  course: PhysicsCourseId;
  unit: PhysicsUnitModule;
  unitId: string;
  unitNumber: number;
  courseSlug: string;
  unitSlug: string;
  segments: [string, string];
  path: string;
  title: string;
  description: string;
}

export interface SimulationRouteEntry {
  kind: 'simulation';
  course: PhysicsCourseId;
  mode: PhysicsSimulationMode;
  slot: PhysicsModelSlot;
  subtopic: PhysicsSubtopic;
  unit: PhysicsUnitModule;
  unitId: string;
  courseSlug: string;
  unitSlug: string;
  topicSlug: string;
  segments: [string, string, string];
  path: string;
  title: string;
  description: string;
}

export type PhysicsRouteEntry = CourseRouteEntry | UnitRouteEntry | SimulationRouteEntry;

/**
 * Converts a physics topic title into a clean ASCII PascalCase URL segment.
 * - Normalizes Unicode accents (e.g., "Ampère" -> "Ampere").
 * - Handles possessives cleanly ("Gauss’s" -> "Gauss", "Newton’s" -> "Newtons", "Ohm's" -> "Ohms").
 * - Preserves uppercase acronyms like SHM, RC, LR, LC.
 * - Strips punctuation, parentheses, hyphens, and symbols so only [A-Za-z0-9] remain.
 */
export function toPascalCaseSlug(text: string): string {
  const ascii = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cleanPossessives = ascii
    .replace(/s['’]s\b/gi, 's')
    .replace(/['’]/g, '');
  const tokens = cleanPossessives.split(/[^A-Za-z0-9]+/).filter(Boolean);

  return tokens
    .map(token => {
      if (/^[A-Z]{2,}$/.test(token)) {
        return token;
      }
      return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
    })
    .join('');
}

export function getCourseSlug(course: PhysicsCourseId): string {
  return COURSE_SLUGS[course];
}

export function getCoursePath(course: PhysicsCourseId): string {
  return `/${COURSE_SLUGS[course]}`;
}

export function getUnitSlug(unitNumber: number): string {
  return `Unit${unitNumber}`;
}

/**
 * Derives the topic segment from a subtopic entry in the catalog.
 * - Regular topics (e.g. "1.1 Scalars and Vectors") -> "Topic1ScalarsAndVectors"
 * - Regular topics (e.g. "9.2 Electric Potential") -> "Topic2ElectricPotential"
 * - Summary blocks (e.g. "Unit 11 Summary") -> "Summary"
 */
export function getSubtopicSlug(subtopic: PhysicsSubtopic): string {
  if (subtopic.isSummaryBlock) {
    const stripped = subtopic.title.replace(/^Unit\s+\d+\s+/i, '').trim() || 'Summary';
    return toPascalCaseSlug(stripped);
  }

  const dotIdx = subtopic.code.indexOf('.');
  const topicNum = dotIdx >= 0 ? subtopic.code.slice(dotIdx + 1) : subtopic.code;
  const rawName = subtopic.title.replace(/^\d+\.\d+\s+/, '').trim();
  return `Topic${topicNum}${toPascalCaseSlug(rawName)}`;
}

// ============================================================================
// SINGLE SOURCE-OF-TRUTH ROUTE REGISTRY (DERIVED FROM ALL_PHYSICS_UNITS)
// ============================================================================

export const COURSE_ROUTES: readonly CourseRouteEntry[] = (
  ['mechanics', 'em'] as const
).map(course => {
  const courseSlug = getCourseSlug(course);
  return {
    kind: 'course',
    course,
    courseSlug,
    segments: [courseSlug],
    path: `/${courseSlug}`,
    title: `${COURSE_DISPLAY_NAMES[course]} | ${PLATFORM_SITE_TITLE}`,
    description:
      course === 'mechanics'
        ? 'Interactive 3D simulations for all 7 units of AP Physics C: Mechanics — kinematics, Newton’s laws, work and energy, linear momentum, rotational dynamics, and oscillations.'
        : 'Interactive 3D simulations for all 6 units of AP Physics C: Electricity & Magnetism — electrostatics, electric potential, conductors and capacitors, electric circuits, magnetism, and induction.',
  };
});

export const UNIT_ROUTES: readonly UnitRouteEntry[] = ALL_PHYSICS_UNITS.map(unit => {
  const courseSlug = getCourseSlug(unit.course);
  const unitSlug = getUnitSlug(unit.unitNumber);
  return {
    kind: 'unit',
    course: unit.course,
    unit,
    unitId: unit.id,
    unitNumber: unit.unitNumber,
    courseSlug,
    unitSlug,
    segments: [courseSlug, unitSlug],
    path: `/${courseSlug}/${unitSlug}`,
    title: `${unit.title} | ${COURSE_SHORT_NAMES[unit.course]}`,
    description: unit.intro,
  };
});

const builtSimulationRoutes: SimulationRouteEntry[] = [];
for (const unit of ALL_PHYSICS_UNITS) {
  const courseSlug = getCourseSlug(unit.course);
  const unitSlug = getUnitSlug(unit.unitNumber);

  for (const subtopic of unit.subtopics) {
    const slot = subtopic.simulation;
    if (!slot || slot.status !== 'live' || !slot.simulationMode) {
      continue;
    }

    const topicSlug = getSubtopicSlug(subtopic);
    const title = subtopic.isSummaryBlock
      ? `${subtopic.title}: ${slot.title} | ${COURSE_SHORT_NAMES[unit.course]}`
      : `${subtopic.title} | ${unit.code} · ${COURSE_SHORT_NAMES[unit.course]}`;

    builtSimulationRoutes.push({
      kind: 'simulation',
      course: unit.course,
      mode: slot.simulationMode,
      slot,
      subtopic,
      unit,
      unitId: unit.id,
      courseSlug,
      unitSlug,
      topicSlug,
      segments: [courseSlug, unitSlug, topicSlug],
      path: `/${courseSlug}/${unitSlug}/${topicSlug}`,
      title,
      description: slot.description,
    });
  }
}

export const SIMULATION_ROUTES: readonly SimulationRouteEntry[] = builtSimulationRoutes;

export const ALL_STATIC_ROUTE_ENTRIES: readonly PhysicsRouteEntry[] = [
  ...COURSE_ROUTES,
  ...UNIT_ROUTES,
  ...SIMULATION_ROUTES,
];

// Fast O(1) lookup tables
const ROUTE_BY_EXACT_PATH = new Map<string, PhysicsRouteEntry>();
const ROUTE_BY_LOWER_PATH = new Map<string, PhysicsRouteEntry>();
const UNIT_ROUTE_BY_ID = new Map<string, UnitRouteEntry>();
const UNIT_ROUTE_BY_NUMBER = new Map<number, UnitRouteEntry>();
const SIMULATION_ROUTE_BY_MODE = new Map<PhysicsSimulationMode, SimulationRouteEntry>();
const SIMULATION_ROUTE_BY_SUBTOPIC_ID = new Map<string, SimulationRouteEntry>();

for (const entry of ALL_STATIC_ROUTE_ENTRIES) {
  ROUTE_BY_EXACT_PATH.set(entry.path, entry);
  ROUTE_BY_LOWER_PATH.set(entry.path.toLowerCase(), entry);

  if (entry.kind === 'unit') {
    UNIT_ROUTE_BY_ID.set(entry.unitId, entry);
    UNIT_ROUTE_BY_NUMBER.set(entry.unitNumber, entry);
  } else if (entry.kind === 'simulation') {
    SIMULATION_ROUTE_BY_MODE.set(entry.mode, entry);
    SIMULATION_ROUTE_BY_SUBTOPIC_ID.set(entry.subtopic.id, entry);
  }
}

// ============================================================================
// LOOKUP & RESOLUTION HELPERS
// ============================================================================

export function getUnitRouteById(unitId: string): UnitRouteEntry | undefined {
  return UNIT_ROUTE_BY_ID.get(unitId);
}

export function getUnitRouteByNumber(unitNumber: number): UnitRouteEntry | undefined {
  return UNIT_ROUTE_BY_NUMBER.get(unitNumber);
}

export function getUnitPath(unitOrIdOrNumber: PhysicsUnitModule | string | number): string {
  if (typeof unitOrIdOrNumber === 'number') {
    return UNIT_ROUTE_BY_NUMBER.get(unitOrIdOrNumber)?.path ?? '/';
  }
  const id = typeof unitOrIdOrNumber === 'string' ? unitOrIdOrNumber : unitOrIdOrNumber.id;
  return UNIT_ROUTE_BY_ID.get(id)?.path ?? '/';
}

export function getSimulationRouteByMode(
  mode: PhysicsSimulationMode
): SimulationRouteEntry | undefined {
  return SIMULATION_ROUTE_BY_MODE.get(mode);
}

export function getSimulationRouteBySubtopicId(
  subtopicId: string
): SimulationRouteEntry | undefined {
  return SIMULATION_ROUTE_BY_SUBTOPIC_ID.get(subtopicId);
}

export function getSimulationPathByMode(mode: PhysicsSimulationMode): string {
  return SIMULATION_ROUTE_BY_MODE.get(mode)?.path ?? '/';
}

export function getSimulationPathBySubtopicId(subtopicId: string): string {
  return SIMULATION_ROUTE_BY_SUBTOPIC_ID.get(subtopicId)?.path ?? '/';
}

export function getCourseForSimulationMode(mode: PhysicsSimulationMode): PhysicsCourseId {
  return (
    SIMULATION_ROUTE_BY_MODE.get(mode)?.course ??
    LIVE_SIMULATION_SLOTS[mode]?.course ??
    'mechanics'
  );
}

export function getUnitForSimulationMode(mode: PhysicsSimulationMode): PhysicsUnitModule | undefined {
  return SIMULATION_ROUTE_BY_MODE.get(mode)?.unit;
}

export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return '/';
  const withoutQuery = pathname.split(/[?#]/)[0] || '/';
  const trimmed = withoutQuery.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '/';
}

export function entryToDescriptor(entry: PhysicsRouteEntry): PhysicsRouteDescriptor {
  switch (entry.kind) {
    case 'course':
      return { kind: 'course', course: entry.course };
    case 'unit':
      return { kind: 'unit', unitId: entry.unitId };
    case 'simulation':
      return { kind: 'simulation', mode: entry.mode, unitId: entry.unitId };
  }
}

export function resolveRouteEntryFromSegments(
  segments: readonly string[] | undefined | null
): PhysicsRouteEntry | null {
  if (!segments || segments.length === 0) return null;
  const decoded = segments.map(seg => {
    try {
      return decodeURIComponent(seg);
    } catch {
      return seg;
    }
  });
  const path = `/${decoded.join('/')}`;
  return ROUTE_BY_EXACT_PATH.get(path) ?? ROUTE_BY_LOWER_PATH.get(path.toLowerCase()) ?? null;
}

export function resolveRouteFromSegments(
  segments: readonly string[] | undefined | null
): PhysicsRouteDescriptor | null {
  if (!segments || segments.length === 0) {
    return { kind: 'home' };
  }
  const entry = resolveRouteEntryFromSegments(segments);
  return entry ? entryToDescriptor(entry) : null;
}

export function resolveRouteFromPathname(
  pathname: string | null | undefined
): PhysicsRouteDescriptor | null {
  const normalized = normalizePathname(pathname);
  if (normalized === '/') {
    return { kind: 'home' };
  }
  const entry =
    ROUTE_BY_EXACT_PATH.get(normalized) ?? ROUTE_BY_LOWER_PATH.get(normalized.toLowerCase());
  return entry ? entryToDescriptor(entry) : null;
}

export function getPathForRoute(route: PhysicsRouteDescriptor): string {
  switch (route.kind) {
    case 'home':
      return '/';
    case 'course':
      return getCoursePath(route.course);
    case 'unit':
      return getUnitPath(route.unitId);
    case 'simulation':
      return getSimulationPathByMode(route.mode);
  }
}

export function getCourseForRoute(route: PhysicsRouteDescriptor): PhysicsCourseId {
  switch (route.kind) {
    case 'home':
      return 'mechanics';
    case 'course':
      return route.course;
    case 'unit':
      return UNIT_ROUTE_BY_ID.get(route.unitId)?.course ?? 'mechanics';
    case 'simulation':
      return SIMULATION_ROUTE_BY_MODE.get(route.mode)?.course ?? 'mechanics';
  }
}

export function getMetadataForRoute(route: PhysicsRouteDescriptor): {
  title: string;
  description: string;
  course: PhysicsCourseId;
  icons: ReturnType<typeof getMetadataIconsForCourse>;
} {
  const course = getCourseForRoute(route);
  const icons = getMetadataIconsForCourse(course);

  switch (route.kind) {
    case 'home':
      return {
        title: PLATFORM_SITE_TITLE,
        description: PLATFORM_SITE_DESCRIPTION,
        course,
        icons,
      };
    case 'course': {
      const entry = COURSE_ROUTES.find(c => c.course === route.course);
      return {
        title: entry?.title ?? PLATFORM_SITE_TITLE,
        description: entry?.description ?? PLATFORM_SITE_DESCRIPTION,
        course,
        icons,
      };
    }
    case 'unit': {
      const entry = UNIT_ROUTE_BY_ID.get(route.unitId);
      return {
        title: entry?.title ?? PLATFORM_SITE_TITLE,
        description: entry?.description ?? PLATFORM_SITE_DESCRIPTION,
        course,
        icons,
      };
    }
    case 'simulation': {
      const entry = SIMULATION_ROUTE_BY_MODE.get(route.mode);
      return {
        title: entry?.title ?? PLATFORM_SITE_TITLE,
        description: entry?.description ?? PLATFORM_SITE_DESCRIPTION,
        course,
        icons,
      };
    }
  }
}

/**
 * Returns every non-root static route param array for Next.js App Router `generateStaticParams()`.
 * Covers 2 course pages + 13 unit pages + 73 simulation pages = 88 dynamic routes (+ `/` in app/page.tsx).
 */
export function getAllStaticRouteParams(): Array<{ slug: string[] }> {
  return ALL_STATIC_ROUTE_ENTRIES.map(entry => ({
    slug: [...entry.segments],
  }));
}
