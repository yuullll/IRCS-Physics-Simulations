import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PHYSICS_UNITS,
  LIVE_SIMULATION_SLOTS,
  type PhysicsSimulationMode,
} from './catalog/physics-catalog';
import {
  ALL_STATIC_ROUTE_ENTRIES,
  COURSE_FAVICONS,
  COURSE_ROUTES,
  SIMULATION_ROUTES,
  UNIT_ROUTES,
  getAllStaticRouteParams,
  getCourseForRoute,
  getCoursePath,
  getMetadataForRoute,
  getPathForRoute,
  getSimulationPathByMode,
  getSimulationRouteByMode,
  getUnitPath,
  resolveRouteFromPathname,
  resolveRouteFromSegments,
  toPascalCaseSlug,
} from './routes';

test('toPascalCaseSlug produces clean ASCII PascalCase slugs for physics titles', () => {
  assert.equal(toPascalCaseSlug('Scalars and Vectors'), 'ScalarsAndVectors');
  assert.equal(toPascalCaseSlug('Electric Potential'), 'ElectricPotential');
  assert.equal(toPascalCaseSlug('Newton’s Third Law'), 'NewtonsThirdLaw');
  assert.equal(toPascalCaseSlug("Kirchhoff's Loop Rule"), 'KirchhoffsLoopRule');
  assert.equal(toPascalCaseSlug('Gauss’s Law'), 'GaussLaw');
  assert.equal(toPascalCaseSlug('Ampère’s Law'), 'AmperesLaw');
  assert.equal(
    toPascalCaseSlug('Defining Simple Harmonic Motion (SHM)'),
    'DefiningSimpleHarmonicMotionSHM'
  );
  assert.equal(
    toPascalCaseSlug('Circuits with Resistors and Inductors (LR Circuits)'),
    'CircuitsWithResistorsAndInductorsLRCircuits'
  );
  assert.equal(
    toPascalCaseSlug('Circuits with Capacitors and Inductors (LC Circuits)'),
    'CircuitsWithCapacitorsAndInductorsLCCircuits'
  );
});

test('route registry covers 2 courses, 13 units, and all 73 live simulations with exact user-requested paths', () => {
  assert.equal(COURSE_ROUTES.length, 2);
  assert.equal(UNIT_ROUTES.length, 13);
  assert.equal(SIMULATION_ROUTES.length, 73);
  assert.equal(ALL_STATIC_ROUTE_ENTRIES.length, 88);
  assert.equal(getAllStaticRouteParams().length, 88);

  // Exact examples from specification
  assert.equal(getCoursePath('mechanics'), '/Mech');
  assert.equal(getCoursePath('em'), '/EM');
  assert.equal(getUnitPath(1), '/Mech/Unit1');
  assert.equal(getUnitPath(9), '/EM/Unit9');
  assert.equal(getSimulationPathByMode('vectors'), '/Mech/Unit1/Topic1ScalarsAndVectors');
  assert.equal(getSimulationPathByMode('potential92'), '/EM/Unit9/Topic2ElectricPotential');
  assert.equal(getSimulationPathByMode('circuit'), '/EM/Unit11/Summary');
  assert.equal(getSimulationPathByMode('mag124'), '/EM/Unit12/Topic4AmperesLaw');
  assert.equal(getSimulationPathByMode('gauss86'), '/EM/Unit8/Topic6GaussLaw');
  assert.equal(getSimulationPathByMode('circular210'), '/Mech/Unit2/Topic10CircularMotion');
});

test('every route path is unique, ASCII-only, free of "&" and whitespace, and round-trips cleanly', () => {
  const seenPaths = new Set<string>();
  const seenTitles = new Set<string>();

  for (const entry of ALL_STATIC_ROUTE_ENTRIES) {
    assert.match(
      entry.path,
      /^\/[A-Za-z0-9]+(?:\/[A-Za-z0-9]+){0,2}$/,
      `Non-clean path: ${entry.path}`
    );
    assert.equal(entry.path.includes('&'), false, `Path must not contain &: ${entry.path}`);
    assert.equal(
      seenPaths.has(entry.path.toLowerCase()),
      false,
      `Duplicate route path: ${entry.path}`
    );
    seenPaths.add(entry.path.toLowerCase());

    assert.ok(entry.title.length > 0, `Missing title for ${entry.path}`);
    assert.equal(seenTitles.has(entry.title), false, `Duplicate title: ${entry.title}`);
    seenTitles.add(entry.title);

    // Round-trip resolution (both without and with trailing slash)
    const fromSegments = resolveRouteFromSegments(entry.segments);
    assert.ok(fromSegments, `Failed to resolve segments for ${entry.path}`);
    assert.equal(getPathForRoute(fromSegments), entry.path);

    const fromPath = resolveRouteFromPathname(entry.path);
    assert.deepEqual(fromPath, fromSegments);

    const fromTrailingSlash = resolveRouteFromPathname(`${entry.path}/`);
    assert.deepEqual(fromTrailingSlash, fromSegments);

    const meta = getMetadataForRoute(fromSegments);
    assert.equal(meta.title, entry.title);
    assert.ok(meta.description.length > 0);
  }
});

test('every live simulation mode in LIVE_SIMULATION_SLOTS and every unit in ALL_PHYSICS_UNITS is registered', () => {
  const allModes = Object.keys(LIVE_SIMULATION_SLOTS) as PhysicsSimulationMode[];
  assert.equal(allModes.length, 73);

  for (const mode of allModes) {
    const simRoute = getSimulationRouteByMode(mode);
    assert.ok(simRoute, `Missing route for simulation mode: ${mode}`);
    assert.equal(simRoute.mode, mode);
    assert.equal(simRoute.slot.simulationMode, mode);
    assert.equal(simRoute.course, simRoute.unit.course);
  }

  for (const unit of ALL_PHYSICS_UNITS) {
    const unitPath = getUnitPath(unit);
    const resolved = resolveRouteFromPathname(unitPath);
    assert.deepEqual(resolved, { kind: 'unit', unitId: unit.id });
  }
});

test('home and invalid paths resolve appropriately', () => {
  assert.deepEqual(resolveRouteFromPathname('/'), { kind: 'home' });
  assert.deepEqual(resolveRouteFromPathname(''), { kind: 'home' });
  assert.deepEqual(resolveRouteFromSegments([]), { kind: 'home' });

  assert.equal(resolveRouteFromPathname('/DoesNotExist'), null);
  assert.equal(resolveRouteFromPathname('/Mech/Unit99'), null);
  assert.equal(resolveRouteFromPathname('/EM/Unit1'), null); // Unit 1 belongs to Mech, not EM
  assert.equal(resolveRouteFromPathname('/Mech/Unit9'), null); // Unit 9 belongs to EM, not Mech
  assert.equal(resolveRouteFromSegments(['EM', 'Unit9', 'BogusTopic']), null);
});

test('per-course root-relative favicons map every Mechanics and E&M route accurately', () => {
  const homeMeta = getMetadataForRoute({ kind: 'home' });
  assert.equal(homeMeta.course, 'mechanics');
  assert.equal(homeMeta.icons.icon[0].url, COURSE_FAVICONS.mechanics.svg);
  assert.equal(homeMeta.icons.icon[1].url, COURSE_FAVICONS.mechanics.png32);
  assert.equal(homeMeta.icons.apple[0].url, COURSE_FAVICONS.mechanics.appleTouch);

  for (const entry of ALL_STATIC_ROUTE_ENTRIES) {
    const desc = resolveRouteFromPathname(entry.path)!;
    const course = getCourseForRoute(desc);
    const meta = getMetadataForRoute(desc);
    const expected = COURSE_FAVICONS[entry.course];

    assert.equal(course, entry.course);
    assert.equal(meta.course, entry.course);
    assert.equal(meta.icons.icon[0].url, expected.svg);
    assert.equal(meta.icons.icon[1].url, expected.png32);
    assert.equal(meta.icons.apple[0].url, expected.appleTouch);
    assert.ok(meta.icons.icon[0].url.startsWith('/'), 'Icon URL must be root-relative');
  }
});
