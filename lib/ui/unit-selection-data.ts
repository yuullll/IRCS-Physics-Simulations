import type { Unit1SubtopicDisplay } from './unit1-card-motion';
import { UNIT1_HERO_SUMMARY, UNIT1_SUBTOPIC_DISPLAY } from './unit1-card-motion';

export type UnitThemeVariant = 'mechanics' | 'em';

export interface UnitThemePalette {
  course: UnitThemeVariant;
  eyebrow: string;
  canvasBg: string;
  canvasGlow: string;
  cardBgClass: string;
  cardBorderHoverClass: string;
  cardShadowHoverClass: string;
  cardFocusRingClass: string;
  topSheenClass: string;
  spotSurfaceGradient: string;
  spotBorderGradient: string;
  accentTextClass: string;
  accentTextHoverClass: string;
  accentPillClass: string;
  accentDotClass: string;
  eqBoxClass: string;
  eqSubTextClass: string;
  svgPrimaryStroke: string;
  svgHighlightStroke: string;
  svgSecondaryStroke: string;
  svgMutedStroke: string;
  svgGlowColor: string;
  /** Matching top floating menu bar styles when navigating in Unit Selection */
  topBarContainerClass: string;
  topBarButtonClass: string;
  topBarIconClass: string;
  topBarBreadcrumbClass: string;
}

export const UNIT_THEME_PALETTES: Record<UnitThemeVariant, UnitThemePalette> = {
  mechanics: {
    course: 'mechanics',
    eyebrow: 'AP PHYSICS C: MECHANICS',
    canvasBg: '#060d0f',
    canvasGlow:
      'radial-gradient(ellipse 75% 42% at 50% -4%, rgba(16, 185, 129, 0.12), transparent 62%), radial-gradient(circle at 82% 28%, rgba(20, 184, 166, 0.08), transparent 45%)',
    cardBgClass: 'bg-[#0b171b]/84 border-slate-700/45',
    cardBorderHoverClass: 'hover:border-emerald-400/38',
    cardShadowHoverClass: 'hover:shadow-[0_24px_56px_-22px_rgba(16,185,129,0.28)]',
    cardFocusRingClass: 'focus-visible:ring-emerald-400/75 focus-visible:ring-offset-[#060d0f]',
    topSheenClass: 'from-emerald-300/[0.06] via-teal-400/[0.015] to-transparent',
    spotSurfaceGradient:
      'rgba(52, 211, 153, 0.135), rgba(45, 212, 191, 0.045) 42%, transparent 72%',
    spotBorderGradient:
      'rgba(94, 234, 212, 0.72), rgba(16, 185, 129, 0.24) 45%, transparent 74%',
    accentTextClass: 'text-emerald-300',
    accentTextHoverClass: 'group-hover:text-emerald-200',
    accentPillClass: 'bg-emerald-500/[0.11] border-emerald-400/25 text-emerald-300',
    accentDotClass: 'bg-emerald-300',
    eqBoxClass: 'bg-[#061014]/90 border-slate-700/50 group-hover:border-emerald-400/35',
    eqSubTextClass: 'text-emerald-200/85',
    svgPrimaryStroke: '#2dd4bf',
    svgHighlightStroke: '#6ee7b7',
    svgSecondaryStroke: '#94a3b8',
    svgMutedStroke: '#475569',
    svgGlowColor: '#2dd4bf',
    topBarContainerClass:
      'bg-[#0b171b]/88 border-slate-700/50 shadow-[0_14px_34px_-14px_rgba(2,10,14,0.9)]',
    topBarButtonClass:
      'bg-[#0f1f25]/85 hover:bg-[#142a32] text-slate-200 hover:text-white border-slate-700/60 hover:border-emerald-400/40',
    topBarIconClass: 'text-emerald-300',
    topBarBreadcrumbClass: 'text-emerald-300',
  },
  em: {
    course: 'em',
    eyebrow: 'AP PHYSICS C: ELECTRICITY & MAGNETISM',
    canvasBg: '#060a15',
    canvasGlow:
      'radial-gradient(ellipse 75% 42% at 50% -4%, rgba(56, 189, 248, 0.13), transparent 62%), radial-gradient(circle at 82% 28%, rgba(99, 102, 241, 0.085), transparent 45%)',
    cardBgClass: 'bg-[#0c1528]/84 border-slate-700/45',
    cardBorderHoverClass: 'hover:border-sky-400/40',
    cardShadowHoverClass: 'hover:shadow-[0_24px_56px_-22px_rgba(56,189,248,0.28)]',
    cardFocusRingClass: 'focus-visible:ring-sky-400/75 focus-visible:ring-offset-[#060a15]',
    topSheenClass: 'from-sky-300/[0.06] via-cyan-400/[0.015] to-transparent',
    spotSurfaceGradient:
      'rgba(56, 189, 248, 0.14), rgba(34, 211, 238, 0.05) 42%, transparent 72%',
    spotBorderGradient:
      'rgba(125, 211, 252, 0.75), rgba(56, 189, 248, 0.25) 45%, transparent 74%',
    accentTextClass: 'text-sky-300',
    accentTextHoverClass: 'group-hover:text-sky-200',
    accentPillClass: 'bg-sky-500/[0.12] border-sky-400/25 text-sky-300',
    accentDotClass: 'bg-sky-300',
    eqBoxClass: 'bg-[#070e1d]/90 border-slate-700/50 group-hover:border-sky-400/35',
    eqSubTextClass: 'text-sky-200/85',
    svgPrimaryStroke: '#38bdf8',
    svgHighlightStroke: '#7dd3fc',
    svgSecondaryStroke: '#94a3b8',
    svgMutedStroke: '#475569',
    svgGlowColor: '#38bdf8',
    topBarContainerClass:
      'bg-[#0c1528]/88 border-slate-700/50 shadow-[0_14px_34px_-14px_rgba(2,6,20,0.9)]',
    topBarButtonClass:
      'bg-[#101d35]/85 hover:bg-[#162746] text-slate-200 hover:text-white border-slate-700/60 hover:border-sky-400/40',
    topBarIconClass: 'text-sky-300',
    topBarBreadcrumbClass: 'text-sky-300',
  },
};

export function getUnitThemePalette(course: UnitThemeVariant): UnitThemePalette {
  return UNIT_THEME_PALETTES[course];
}

/** Concise 2-line Hero summaries for all 13 AP Physics C units */
export const UNIT_HERO_SUMMARIES: Record<string, string> = {
  'unit-1-kinematics': UNIT1_HERO_SUMMARY,
  'unit-2-dynamics':
    'Investigate how forces govern changes in motion using Newton’s laws, free-body diagrams, gravitation, friction, springs, resistive drag, and circular dynamics.',
  'unit-3-work-energy':
    'Apply scalar work-energy integrals, conservative potential functions, mechanical energy conservation, and power to analyze variable-force systems.',
  'unit-4-momentum':
    'Examine impulse-momentum relations, isolated-system conservation laws, multi-dimensional collisions, and center-of-mass motion under external forces.',
  'unit-5-rotation':
    'Extend dynamics to rigid bodies by integrating rotational inertia and applying torque and angular acceleration to pivoted and rolling systems.',
  'unit-6-rotating-energy':
    'Synthesize translational and rotational mechanics through rolling without slipping, rotational kinetic energy, and angular momentum conservation.',
  'unit-7-oscillations':
    'Solve second-order restoring-force differential equations to model simple harmonic motion, phase relationships, periods, and energy exchange.',
  'unit-8-electrostatics':
    'Explore static charges, Coulomb superposition, continuous charge-distribution integrals, electric flux, and Gauss’s law across symmetric geometries.',
  'unit-9-potential':
    'Model electrostatic interactions through scalar potential differences, field-gradient relationships, equipotential surfaces, and stored system energy.',
  'unit-10-capacitors':
    'Analyze electrostatic equilibrium in conductors, geometric capacitance models, dielectric polarization, and energy density stored in electric fields.',
  'unit-11-circuits':
    'Evaluate steady-state and transient charge flow using Ohm’s law, Kirchhoff’s loop and junction rules, and first-order RC differential equations.',
  'unit-12-magnetism':
    'Investigate magnetic forces on moving charges and currents alongside Biot-Savart integration and Ampère’s law for symmetric magnetic fields.',
  'unit-13-induction':
    'Connect changing magnetic flux to induced electromotive force via Faraday’s law, Lenz’s law, motional emf, self-inductance, and magnetic energy.',
};

/** Scannable titles & strictly single-sentence descriptions for all 22 live 3D simulation subtopics */
export const ALL_SUBTOPIC_DISPLAY: Record<string, Unit1SubtopicDisplay> = {
  ...UNIT1_SUBTOPIC_DISPLAY,

  // Unit 2: Force and Translational Dynamics (2.1 – 2.10)
  'sub-2-1': {
    code: '2.1',
    title: 'Systems & Center of Mass',
    description:
      'Locate discrete and nonuniform continuous centers of mass and compare internal motion with system trajectories.',
    diagramLabel: 'Multi-mass particle constellation converging on a central center-of-mass node',
  },
  'sub-2-2': {
    code: '2.2',
    title: 'Forces & Free-Body Diagrams',
    description:
      'Isolate system interactions, align inclined coordinate axes, and construct accurate free-body diagrams.',
    diagramLabel: 'Block on an inclined plane showing normal, gravity, and surface force vectors',
  },
  'sub-2-3': {
    code: '2.3',
    title: 'Newton’s Third Law & Tension',
    description:
      'Verify action-reaction force pairs, prove internal force cancellation, and compare ideal versus massive strings.',
    diagramLabel: 'Pulley system with two suspended blocks and paired equal-and-opposite tension arrows',
  },
  'sub-2-4': {
    code: '2.4',
    title: 'Newton’s First Law & Equilibrium',
    description:
      'Balance multi-vector force tables, verify constant-velocity cruise, and distinguish inertial reference frames.',
    diagramLabel: 'Central mass held in static equilibrium by four balanced orthogonal force arrows',
  },
  'sub-2-5': {
    code: '2.5',
    title: 'Newton’s Second Law & Dynamics',
    description:
      'Measure net-force acceleration alignment, run Modified Atwood transfers, and analyze system center-of-mass motion.',
    diagramLabel: 'Modified Atwood cart on a horizontal track pulled over a pulley by a hanging mass',
  },
  'sub-2-6': {
    code: '2.6',
    title: 'Gravitational Force & Shell Theorem',
    description:
      'Explore inverse-square gravitation, apparent weight equivalence, and internal fields inside spheres and shells.',
    diagramLabel: 'Planetary body and orbiting satellite linked by opposing gravitational attraction vectors',
  },
  'sub-2-7': {
    code: '2.7',
    title: 'Kinetic & Static Friction',
    description:
      'Sweep applied pulls past static breakaway, find critical incline angles, and test multi-block friction pairs.',
    diagramLabel: 'Block on a rough surface showing applied pull, normal force, and opposing friction vector',
  },
  'sub-2-8': {
    code: '2.8',
    title: 'Spring Forces & Equivalent k',
    description:
      'Compare ideal and nonlinear springs, inspect vertical equilibrium shifts, and test series versus parallel combinations.',
    diagramLabel: 'Coiled wall-mounted spring connected to a displaced mass block with restoring force arrow',
  },
  'sub-2-9': {
    code: '2.9',
    title: 'Resistive Forces & Terminal Velocity',
    description:
      'Solve linear drag differential equations, trace exponential asymptotes, and race objects toward terminal speed.',
    diagramLabel: 'Exponential velocity curve asymptotically approaching a horizontal terminal speed line',
  },
  'sub-2-10': {
    code: '2.10',
    title: 'Circular Motion & Orbits',
    description:
      'Analyze vertical loops, banked turns, conical pendulums, and Kepler’s third law for circular orbits.',
    diagramLabel: 'Circular trajectory showing tangential velocity vector and inward centripetal acceleration',
  },

  // Unit 3: Work, Energy, and Power (3.1 – 3.3)
  'sub-3-1': {
    code: '3.1',
    title: 'Translational Kinetic Energy',
    description:
      'Explore quadratic speed scaling, verify scalar direction invariance, and compare kinetic energy across moving reference frames.',
    diagramLabel: 'Parabolic K versus v curve paired with a sliding mass block and velocity vector',
  },
  'sub-3-2': {
    code: '3.2',
    title: 'Work & Energy Transfer',
    description:
      'Measure dot-product work, integrate variable force areas, and contrast conservative gravity against friction on open and closed paths.',
    diagramLabel: 'Sled pulled by an angled force vector with parallel projection and shaded force versus displacement area',
  },
  'sub-3-3': {
    code: '3.3',
    title: 'Potential Energy',
    description:
      'Explore conservative potential wells, reference-zero invariance, ideal springs, universal gravity, and multi-body pair sums.',
    diagramLabel: 'Potential energy double-well curve with stable minimum, unstable maximum, tangent slope, and downhill force vector',
  },
  'sub-3-4': {
    code: '3.4',
    title: 'Conservation of Energy',
    description:
      'Track mechanical energy transformations, switch system boundaries to audit external work, and inspect thermal or sound dissipation.',
    diagramLabel: 'Curved roller-coaster energy track with constant total energy line and complementary kinetic and potential bars',
  },
  'sub-3-5': {
    code: '3.5',
    title: 'Power',
    description:
      'Compare average and instantaneous power rates, resolve parallel force-velocity components, and inspect dW/dt slopes across drives.',
    diagramLabel: 'Steep high-power versus gradual work-time curves paired with a hoisted load and parallel force-velocity vectors',
  },

  // Unit 4: Linear Momentum (4.1 – 4.4)
  'sub-4-1': {
    code: '4.1',
    title: 'Linear Momentum',
    description:
      'Explore vector momentum alignment, test internal-versus-external collision thresholds, validate the object model, and trigger internal explosions.',
    diagramLabel: 'Two carts on an air track displaying co-aligned velocity and momentum vectors with opposing internal impact arrows',
  },
  'sub-4-2': {
    code: '4.2',
    title: 'Change in Momentum & Impulse',
    description:
      'Integrate force-time areas, inspect momentum-time slopes, compare cushioned impacts, and model variable-mass systems.',
    diagramLabel: 'Shaded force-time impulse area curve paired with a cart receiving an impulse vector',
  },
  'sub-4-3': {
    code: '4.3',
    title: 'Conservation of Linear Momentum',
    description:
      'Track invariant center-of-mass velocity, switch system boundaries to audit external impulses, and solve 1D or 2D collisions and explosions.',
    diagramLabel: 'Dashed system boundary enclosing two colliding carts with opposing impulse arrows and constant center-of-mass velocity',
  },
  'sub-4-4': {
    code: '4.4',
    title: 'Elastic and Inelastic Collisions',
    description:
      'Compare kinetic energy conservation across elastic springs, damped inelastic impacts, sticky couplers, ballistic pendulums, and mystery trials.',
    diagramLabel: 'Two carts colliding through a bumper paired with live kinetic energy and nonconservative thermal loss bar columns',
  },

  // Unit 5: Torque and Rotational Dynamics (5.1 – 5.4)
  'sub-5-1': {
    code: '5.1',
    title: 'Rotational Kinematics',
    description:
      'Track angular displacement, velocity, and acceleration in CW and CCW conventions across rigid flywheels, linear analogies, calculus curves, and planetary orbits.',
    diagramLabel: 'Rotating flywheel with a swept angular displacement sector, curved CCW angular velocity arc, and opposing rim velocity vectors',
  },
  'sub-5-2': {
    code: '5.2',
    title: 'Connecting Linear and Rotational Motion',
    description:
      'Unroll arc length onto a linear ruler, compare multi-radius rigid probes, decompose tangential and centripetal acceleration, and drive belt-coupled pulleys.',
    diagramLabel: 'Rotating drum unwinding a linear arc ribbon alongside proportional tangential velocity arrows along a rigid spoke',
  },
  'sub-5-3': {
    code: '5.3',
    title: 'Torque',
    description:
      'Decompose perpendicular force and lever arms on a calibrated wrench, build extended rigid-body force diagrams, visualize 3D cross products with the right-hand rule, and balance pivoted beams.',
    diagramLabel: 'Pivoted wrench with position vector r, angled force F, perpendicular lever arm r_perp to the line of action, and curved torque arc',
  },
  'sub-5-4': {
    code: '5.4',
    title: 'Rotational Inertia',
    description:
      'Sum discrete point-mass inertias, integrate uniform and nonuniform thin rods, compare coaxial hoops and solid disks, and verify the parallel axis theorem minimum at the center of mass.',
    diagramLabel: 'Concentric hoop and annular disk paired with a center-of-mass pin and an offset parallel rotation axis separated by distance d',
  },
  'sub-5-5': {
    code: '5.5',
    title: 'Rotational Equilibrium & Newton’s 1st Law',
    description:
      'Test rotational and translational equilibrium separately, maintain constant angular velocity when net torque vanishes, and balance dual-support beams and wall-mounted struts.',
    diagramLabel: 'Balanced rigid beam on a central pivot with opposing equal-torque forces and a steady constant-omega rotation arc showing zero net torque',
  },
  'sub-5-6': {
    code: '5.6',
    title: 'Newton’s Second Law in Rotational Form',
    description:
      'Drive angular acceleration from net torque and rotational inertia, couple massive Atwood pulleys, compare rolling inclines, and measure hinged rod tip accelerations.',
    diagramLabel: 'Rotating disk pulley driven by tangential force and hanging mass with an angular acceleration arc illustrating alpha equals net torque divided by rotational inertia',
  },

  // Unit 6: Energy and Momentum of Rotating Systems (6.1 – 6.6)
  'sub-6-1': {
    code: '6.1',
    title: 'Rotational Kinetic Energy',
    description:
      'Explore scalar rotational kinetic energy for stationary-center-of-mass rotors, verify fixed-axis equivalence, partition rolling translational and rotational energy, and compare opposing spins.',
    diagramLabel: 'Spinning flywheel with a stationary center-of-mass pin, concentric energy rings, tangential rim velocity arrows, and rotational kinetic energy formula',
  },
  'sub-6-2': {
    code: '6.2',
    title: 'Torque and Work',
    description:
      'Investigate rotational energy transfer from constant and variable torques, compute work as the signed area under torque-versus-angle curves, and sum multi-torque work on rigid rotors.',
    diagramLabel: 'Rotating flywheel with an applied torque arc over a swept angular displacement beside a torque-versus-angle graph shaded for positive and negative work',
  },
  'sub-6-3': {
    code: '6.3',
    title: 'Angular Momentum and Angular Impulse',
    description:
      'Measure rigid-body and straight-line particle angular momentum across chosen axes, integrate torque-time graphs for angular impulse, and link net torque to angular momentum slope.',
    diagramLabel: 'Straight-line moving particle with position vector and perpendicular lever arm about a pivot beside a triangular torque-versus-time impulse area graph',
  },
  'sub-6-4': {
    code: '6.4',
    title: 'Conservation of Angular Momentum',
    description:
      'Spin nonrigid rotors with sliding weights, verify equal-and-opposite impulses during coaxial disk locks, analyze dart-rod collisions, and test how system boundaries govern angular momentum transfer.',
    diagramLabel: 'Nonrigid spinning rotor pulling symmetric masses inward along a bar beside a constant angular momentum line and rising angular speed curve',
  },
  'sub-6-5': {
    code: '6.5',
    title: 'Rolling',
    description:
      'Partition translational and rotational rolling energy, compare pure-rolling velocity superposition and incline races, track kinetic-friction slipping transitions, and determine mystery inertia factors from linearized ramp data.',
    diagramLabel: 'Rolling wheel on a horizontal track showing double center-of-mass speed at the top, zero speed at the bottom contact point, and a cycloid rim trajectory',
  },
  'sub-6-6': {
    code: '6.6',
    title: 'Motion of Orbiting Satellites',
    description:
      'Analyze circular orbital energy identities, sweep elliptical orbits conserving total energy and angular momentum, launch satellites at escape velocity, and execute Hohmann transfers between circular orbits.',
    diagramLabel: 'Satellite orbiting a central planet on an elliptical trajectory with radial gravity arrow, tangential velocity arrow, and parabolic escape curve',
  },

  // Unit 7: Oscillations (7.1 – 7.3)
  'sub-7-1': {
    code: '7.1',
    title: 'Defining Simple Harmonic Motion (SHM)',
    description:
      'Contrast linear restoring forces with non-SHM periodic motion, track shifted net-force-zero equilibria, inspect opposite displacement-force vectors, and test physical oscillators.',
    diagramLabel: 'Horizontal helical spring and block displaced from its equilibrium line with opposing displacement and restoring force vectors beside a linear force-displacement graph',
  },
  'sub-7-2': {
    code: '7.2',
    title: 'Frequency and Period of SHM',
    description:
      'Relate angular frequency to period and frequency via reference circles, tune spring-mass and simple-pendulum periods across planets, verify amplitude and bob-mass invariance, and derive scaling laws.',
    diagramLabel: 'Synchronized ideal spring-mass oscillator and small-angle simple pendulum paired with a one-period sinusoidal cycle bracket',
  },
  'sub-7-3': {
    code: '7.3',
    title: 'Representing and Analyzing SHM',
    description:
      'Inspect extrema and zeros across synchronized position, velocity, and acceleration waves, verify the differential equation slope and phase ellipse, test amplitude invariance, and trigger sinusoidal resonance.',
    diagramLabel: 'Stacked sinusoidal position, velocity, and acceleration curves aligned at quarter-period landmarks beside a resonance amplitude peak curve',
  },
  'sub-7-4': {
    code: '7.4',
    title: 'Energy of Simple Harmonic Oscillators',
    description:
      'Track constant mechanical energy across parabolic potential wells, scale spring energy quadratically with amplitude, compare vertical springs and pendulums, and test mass-drop collisions.',
    diagramLabel: 'Parabolic potential energy curve and inverted kinetic energy arch meeting a flat constant total energy ceiling beside stacked energy bars',
  },
  'sub-7-5': {
    code: '7.5',
    title: 'Simple and Physical Pendulums',
    description:
      'Swing rigid bodies about movable pivots to find minimum-period axes, compare physical pendulums with point-mass limits, twist horizontal torsion disks, and linearize experimental period data.',
    diagramLabel: 'Pivoted rigid rod pendulum showing its center of mass and restoring torque beside a suspended horizontal wire torsion disk',
  },

  // Unit 8: Electric Charges, Fields, and Gauss's Law (8.1 – 8.6)
  'sub-8-1': {
    code: '8.1',
    title: 'Electric Charge & Coulomb Force',
    description:
      'Test inverse-square superposition across point charges, vary dielectric permittivity, and compare with gravity.',
    diagramLabel: 'Positive and negative point charges separated by distance r with opposing force vectors',
  },
  'sub-8-2': {
    code: '8.2',
    title: 'Conservation of Charge & Charging',
    description:
      'Track electron flow during friction and contact, induce polarization, and execute four-step Earth grounding.',
    diagramLabel: 'Two polarized spheres showing charge transfer arc and conservation balance',
  },
  'sub-8-3': {
    code: '8.3',
    title: 'Electric Fields & Lorentz Dynamics',
    description:
      'Deploy point charges, slice 3D equipotential fields, and trace test-particle motion under electric and magnetic forces.',
    diagramLabel: 'Curved dipole electric field lines with a test charge and tangent field arrow',
  },
  'sub-8-4': {
    code: '8.4',
    title: 'Fields of Charge Distributions',
    description:
      'Integrate electric fields across rings, arcs, and rods while comparing Riemann sums with exact calculus.',
    diagramLabel: 'Charged ring element dq projecting symmetric field contributions along the central axis',
  },
  'sub-8-5': {
    code: '8.5',
    title: 'Electric Flux & Surface Integrals',
    description:
      'Tilt open surfaces through uniform fields, sum patch integrals, and audit flux across closed cube faces.',
    diagramLabel: 'Tilted rectangular area surface pierced by electric field lines with outward normal dA',
  },
  'sub-8-6': {
    code: '8.6',
    title: 'Gauss’s Law & Symmetry',
    description:
      'Verify Gaussian surface size invariance, integrate radial charge densities, and derive symmetric electric fields.',
    diagramLabel: 'Dashed Gaussian sphere enclosing a central charge with outward radial electric field vectors',
  },

  // Unit 9: Electric Potential
  'sub-9-1': {
    code: '9.1',
    title: 'Electric Potential Energy',
    description:
      'Assemble point charges from infinity, track signed potential wells, and sum pairwise electrostatic energies across geometries.',
    diagramLabel: 'Two point charges separated by distance r beside repulsive and attractive electric potential energy curves',
  },
  'sub-9-2': {
    code: '9.2',
    title: 'Electric Potential',
    description:
      'Map scalar potential surfaces, integrate rings, arcs, rods, and wires, derive electric fields from voltage gradients, and verify path independence.',
    diagramLabel: 'Concentric dashed equipotential isolines around a positive charge with perpendicular outward electric field vectors pointing to lower potential',
  },
  'sub-9-3': {
    code: '9.3',
    title: 'Conservation of Electric Energy',
    description:
      'Accelerate charges across parallel plates, race different charge-to-mass ratios, find Coulomb turning radii, and invert potential landscapes with charge sign.',
    diagramLabel: 'Charged particle accelerating between high and low potential plates beside complementary electric potential and kinetic energy bars',
  },

  // Unit 10: Conductors and Capacitors
  'sub-10-1': {
    code: '10.1',
    title: 'Electrostatics with Conductors',
    description:
      'Inspect surface charge equilibrium, high-curvature charge concentration, external-field polarization, and hollow-shell Faraday shielding.',
    diagramLabel: 'Cutaway conducting shell showing zero interior field, surface charges, and perpendicular outward electric field arrows',
  },
  'sub-10-2': {
    code: '10.2',
    title: 'Charge Redistribution Between Conductors',
    description:
      'Equalize electric potential between touching spheres, trace three-sphere contact chains, induce charge via grounding, and switch concentric shells to Earth.',
    diagramLabel: 'Two conducting spheres joined by a wire equalizing potential beside an Earth ground symbol',
  },
  'sub-10-3': {
    code: '10.3',
    title: 'Capacitors',
    description:
      'Tune plate geometry and dielectrics, deflect charged particles in uniform fields, compare battery versus isolated work, and contrast parallel, cylindrical, and spherical capacitors.',
    diagramLabel: 'Parallel conducting plates holding equal and opposite charges with uniform vertical electric field arrows and dielectric spacing',
  },
  'sub-10-4': {
    code: '10.4',
    title: 'Dielectrics',
    description:
      'Polarize bound molecular dipoles, compare isolated versus battery-held fields and energy, measure partial-slab pull forces, and determine unknown dielectric constants from slope data.',
    diagramLabel: 'Parallel capacitor plates with an inserted dielectric slab showing aligned bound dipoles, downward external field, and opposing induced field',
  },

  // Unit 11: Electric Circuits
  'sub-11-1': {
    code: '11.1',
    title: 'Electric Current',
    description:
      'Inspect microscopic carrier drift and thermal motion, integrate time-varying and nonuniform current density, and verify scalar junction conservation.',
    diagramLabel: 'Cylindrical conductor showing electric field, conventional current arrow to the right, and drifting electrons moving to the left',
  },
  'sub-11-2': {
    code: '11.2',
    title: 'Simple Circuits',
    description:
      'Explore closed, open, and short-circuit loops, trace elements shared across multiple loops, compare physical arrangements, and decode standard schematic symbols.',
    diagramLabel: 'Simple closed electrical loop with a battery, knife switch, glowing incandescent lightbulb, series ammeter, and clockwise conventional current arrow',
  },
  'sub-11-3': {
    code: '11.3',
    title: "Resistance, Resistivity, and Ohm's Law",
    description:
      'Scale conductor geometry and temperature, integrate spatially varying resistivity along a bar, and contrast linear ohmic and curved non-ohmic current-voltage graphs.',
    diagramLabel: 'Cylindrical resistor with length and cross-sectional area markers alongside a linear current versus potential difference graph whose slope equals reciprocal resistance',
  },
  'sub-11-4': {
    code: '11.4',
    title: 'Electric Power',
    description:
      'Analyze electrical power across ohmic elements, compare series and parallel lightbulb brightness, and audit mechanical-electrical and real-battery energy transfer.',
    diagramLabel: 'Glowing incandescent lightbulb driven by a voltage source alongside parallel power scaling curves illustrating brightness increasing with dissipated power',
  },
  'sub-11-5': {
    code: '11.5',
    title: 'Compound Direct Current Circuits',
    description:
      'Reduce series and parallel resistor networks to equivalent resistance, measure real battery terminal voltage and wire drop, and diagnose ideal versus nonideal ammeters and voltmeters.',
    diagramLabel: 'Compound series-parallel resistor circuit powered by a real battery with internal resistance alongside series ammeter and parallel voltmeter symbols',
  },
  'sub-11-6': {
    code: '11.6',
    title: "Kirchhoff's Loop Rule",
    description:
      'Trace electric potential rises and drops around closed single-loop and multi-loop circuits, compare opposing batteries and traversal directions, and verify energy conservation.',
    diagramLabel: 'Closed rectangular circuit loop with a battery, resistors, and a stepped electric potential versus position staircase graph returning to its starting potential',
  },
  'sub-11-7': {
    code: '11.7',
    title: "Kirchhoff's Junction Rule",
    description:
      'Balance inbound and outbound branch currents at circuit junctions, solve unknown flows by charge conservation, track current reversals, and verify ammeter data quantitatively.',
    diagramLabel: 'Central circuit junction node where inbound trunk current splits into three proportional outbound branches obeying charge conservation',
  },
  'sub-11-8': {
    code: '11.8',
    title: 'Resistor-Capacitor (RC) Circuits',
    description:
      'Reduce series and parallel capacitor networks, analyze exponential charging and discharging transients across time constants, and contrast initial wire-like versus steady-state open-switch limits.',
    diagramLabel: 'RC charging circuit with series resistor and parallel-plate capacitor paired with an exponential voltage rise curve marked at one time constant',
  },

  // Unit 11 Summary: 3D Circuit Workbench
  'sub-11-summary': {
    code: 'Summary',
    title: '3D Circuit Workbench & MNA Solver',
    description:
      'Build series, parallel, RC filter, and bridge circuits on a 3D breadboard with live meters and oscilloscopes.',
    diagramLabel: 'Closed circuit schematic with voltage source, resistor network, and circulating current arrow',
  },

  // Unit 12: Magnetic Fields and Electromagnetism
  'sub-12-1': {
    code: '12.1',
    title: 'Magnetic Fields',
    description:
      'Map closed dipole field loops, verify zero net magnetic flux through closed surfaces, break bar magnets into smaller dipoles, compare magnetic materials, and test non-constant permeability.',
    diagramLabel: 'Bar magnet with closed external and internal magnetic field loops, aligned compass needle, and dashed Gaussian box showing zero net flux',
  },
  'sub-12-2': {
    code: '12.2',
    title: 'Magnetism and Moving Charges',
    description:
      'Map the right-hand-rule magnetic field of a moving charge, bend particles in cyclotron and helical orbits, balance crossed electric and magnetic fields, and measure signed Hall voltages in conductors.',
    diagramLabel: 'Moving charged particle bending in a uniform magnetic field with perpendicular velocity and force arrows beside a Hall conductor ribbon',
  },
  'sub-12-3': {
    code: '12.3',
    title: 'Biot-Savart Law & Current-Carrying Wires',
    description:
      'Integrate Biot-Savart fields along straight wire bisectors, circular arcs, and loop axes, verify tangential field rings, and compute magnetic forces on curved and parallel wires.',
    diagramLabel: 'Straight current-carrying wire encircled by concentric tangential magnetic field rings beside a circular current loop with an axial central magnetic field arrow',
  },
  'sub-12-4': {
    code: '12.4',
    title: 'Ampère’s Law',
    description:
      'Apply Ampère’s law to straight wires, solid and coaxial cylinders, long solenoids, and conductive slabs, superpose multi-conductor fields, and visualize how changing electric fields generate magnetic fields.',
    diagramLabel: 'Closed circular Amperian loop encircling a current-carrying cylinder beside a long helical solenoid with a rectangular four-leg Amperian loop',
  },

  // Unit 13: Electromagnetic Induction
  'sub-13-1': {
    code: '13.1',
    title: 'Magnetic Flux',
    description:
      'Tilt arbitrary shapes through uniform magnetic fields, integrate nonuniform spatial fields across differential area strips, audit outward normals on closed surfaces, and compare paired flux scenarios.',
    diagramLabel: 'Tilted rectangular loop pierced by uniform magnetic field arrows with perpendicular normal area vector, angle arc, and projected cross-sectional shadow',
  },
  'sub-13-2': {
    code: '13.2',
    title: 'Electromagnetic Induction',
    description:
      'Induce emfs with changing magnetic fields, sliding rails, and rotating coils, apply Lenz’s law with the right-hand rule, probe non-conservative circular electric fields, and explore transverse electromagnetic waves.',
    diagramLabel: 'Multi-turn copper coil pierced by a changing magnetic field with opposing Lenz field arrow beside a sliding conducting rod on parallel rails',
  },
  'sub-13-3': {
    code: '13.3',
    title: 'Induced Currents and Magnetic Forces',
    description:
      'Inspect segment-only magnetic braking forces during field entry and exit, solve coasting and falling-loop differential equations to terminal velocity, and analyze rotational magnetic braking torques.',
    diagramLabel: 'Rectangular conducting loop entering a magnetic field zone with leftward braking force on the leading edge and canceling vertical forces on in-field segments',
  },
  'sub-13-4': {
    code: '13.4',
    title: 'Inductance',
    description:
      'Design solenoids with variable turns, dimensions, and magnetic cores, trace self-induced back-emf polarity across changing currents, and conserve magnetic field energy transferred into resistors or capacitors.',
    diagramLabel: 'Copper solenoid inductor with magnetic core and axial field lines beside energy towers showing magnetic energy transferring to a resistor or capacitor',
  },
  'sub-13-5': {
    code: '13.5',
    title: 'Resistors & Inductors (LR Circuits)',
    description:
      'Analyze series and compound LR circuits via Kirchhoff’s loop rule, time constant τ = L/R_eq with 63% rise and 37% decay milestones, initial tangent intersections, and inductor energy dissipation.',
    diagramLabel: 'Series LR circuit loop with battery, resistor, and coiled inductor beside an exponential current rise curve showing its initial tangent hitting the steady-state asymptote at one time constant',
  },
  'sub-13-6': {
    code: '13.6',
    title: 'Capacitors & Inductors (LC Circuits)',
    description:
      'Explore LC harmonic oscillation via d²q/dt² = −(1/LC)q, ω = 1/√(LC), electric-magnetic energy conservation, series and parallel capacitor banks, and T² versus C inductance experiments.',
    diagramLabel: 'LC oscillating loop with parallel-plate capacitor electric field and copper solenoid magnetic field beside quadrature charge and current waves',
  },
};

export function getUnitHeroSummary(unitId: string, fallbackIntro: string): string {
  return UNIT_HERO_SUMMARIES[unitId] ?? fallbackIntro;
}

export function getSubtopicDisplayMeta(
  subtopicId: string,
  code: string,
  fallbackTitle: string,
  fallbackDescription: string
): Unit1SubtopicDisplay {
  const override = ALL_SUBTOPIC_DISPLAY[subtopicId];
  if (override) {
    return override;
  }
  return {
    code,
    title: fallbackTitle,
    description: fallbackDescription,
    diagramLabel: `Physics diagram for subtopic ${code}`,
  };
}
