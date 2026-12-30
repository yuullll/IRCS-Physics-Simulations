import type { Unit1SubtopicDisplay } from './unit1-card-motion';
import { UNIT1_HERO_SUMMARY, UNIT1_SUBTOPIC_DISPLAY } from './unit1-card-motion';

export type UnitThemeVariant = 'mechanics' | 'em';

/**
 * Shared semantic color tokens for every inline physics illustration on a page
 * (homepage unit previews, unit-page subtopic diagrams, and equation accents).
 * Each course maps the same semantic roles to one harmonious, restrained palette so
 * that every illustration on the same page reads as a single designed set.
 */
export interface DiagramTokens {
  /** Course identity ink (main subject / resultant vectors) */
  primary: string;
  /** Lighter identity tint for labels and focal points */
  highlight: string;
  /** Neutral ink for secondary vectors and supporting geometry */
  secondary: string;
  /** Dimmed neutral for axis labels */
  dim: string;
  /** Guides, axes, and construction lines */
  muted: string;
  /** Faint grid / background construction lines */
  mutedDeep: string;
  /** Deep surface fill behind focal markers */
  darkFill: string;
  /** Raised body fill for blocks, carts, plates */
  blockFill: string;
  /** Soft halo color behind focal markers */
  glow: string;
  green: string;
  greenSoft: string;
  greenPale: string;
  blue: string;
  blueSoft: string;
  bluePale: string;
  /** Warm accent: forces, energy, current */
  warm: string;
  warmSoft: string;
  warmPale: string;
  /** Opposing / negative / positive-charge accent */
  red: string;
  redSoft: string;
  violet: string;
  violetSoft: string;
  /** Near-white ink */
  light: string;
}

export interface UnitThemePalette {
  course: UnitThemeVariant;
  eyebrow: string;
  /** Short course name used in editorial headings */
  shortName: string;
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
  /** Solid accent surface for primary actions / active segments */
  accentSolidClass: string;
  eqBoxClass: string;
  eqSubTextClass: string;
  svgPrimaryStroke: string;
  svgHighlightStroke: string;
  svgSecondaryStroke: string;
  svgMutedStroke: string;
  svgGlowColor: string;
  /** Semantic illustration tokens shared by every diagram on a course page */
  diagram: DiagramTokens;
  /** CSS custom properties applied at page root (equation inks, accents) */
  cssVars: Record<string, string>;
  /** Matching floating menu bar styles on catalog, unit, and simulation pages */
  topBarContainerClass: string;
  topBarButtonClass: string;
  topBarIconClass: string;
  topBarBreadcrumbClass: string;
  /** Shared editorial modal / drawer / panel styling derived from the same tokens */
  modalPanelClass: string;
  modalHeaderClass: string;
  modalInsetClass: string;
  modalInputClass: string;
  secondaryButtonClass: string;
  activeTabClass: string;
  inactiveTabClass: string;
}

const MECHANICS_DIAGRAM: DiagramTokens = {
  primary: '#7fd1b9',
  highlight: '#b2e6d6',
  secondary: '#a3aca8',
  dim: '#7b8581',
  muted: '#535d59',
  mutedDeep: '#3a4240',
  darkFill: '#0e1513',
  blockFill: '#18211f',
  glow: '#7fd1b9',
  green: '#7fd1b9',
  greenSoft: '#a6e0cf',
  greenPale: '#cdeee3',
  blue: '#8fb5d6',
  blueSoft: '#afcbe3',
  bluePale: '#d2e1ee',
  warm: '#e2b872',
  warmSoft: '#ebcd98',
  warmPale: '#f3e3c5',
  red: '#e8917f',
  redSoft: '#f0b6a9',
  violet: '#b3a7d6',
  violetSoft: '#cdc5e6',
  light: '#ebe8e0',
};

const EM_DIAGRAM: DiagramTokens = {
  primary: '#8db3f7',
  highlight: '#bcd2fb',
  secondary: '#a3a9b7',
  dim: '#7b8293',
  muted: '#525a6b',
  mutedDeep: '#394050',
  darkFill: '#0f141e',
  blockFill: '#18202d',
  glow: '#8db3f7',
  green: '#7fc9b2',
  greenSoft: '#a6dbca',
  greenPale: '#cbeae0',
  blue: '#8db3f7',
  blueSoft: '#b3cbfa',
  bluePale: '#d5e2fb',
  warm: '#eeb46c',
  warmSoft: '#f2cb96',
  warmPale: '#f6e1c2',
  red: '#ee8c82',
  redSoft: '#f3b2aa',
  violet: '#b1a6e6',
  violetSoft: '#ccc4f0',
  light: '#e6e8ee',
};

export const UNIT_THEME_PALETTES: Record<UnitThemeVariant, UnitThemePalette> = {
  mechanics: {
    course: 'mechanics',
    eyebrow: 'AP PHYSICS C: MECHANICS',
    shortName: 'Mechanics',
    canvasBg: '#0b0f0e',
    canvasGlow:
      'radial-gradient(ellipse 70% 40% at 50% -6%, rgba(127, 209, 185, 0.075), transparent 65%), radial-gradient(circle at 88% 18%, rgba(226, 184, 114, 0.035), transparent 42%)',
    cardBgClass: 'bg-[#121816]/75 border-white/[0.06]',
    cardBorderHoverClass: 'hover:border-[#7fd1b9]/25',
    cardShadowHoverClass: 'hover:shadow-[0_22px_48px_-28px_rgba(127,209,185,0.22)]',
    cardFocusRingClass: 'focus-visible:ring-[#7fd1b9]/60 focus-visible:ring-offset-[#0b0f0e]',
    topSheenClass: 'from-white/[0.025] via-transparent to-transparent',
    spotSurfaceGradient:
      'rgba(127, 209, 185, 0.06), rgba(127, 209, 185, 0.02) 45%, transparent 72%',
    spotBorderGradient:
      'rgba(178, 230, 214, 0.42), rgba(127, 209, 185, 0.12) 45%, transparent 74%',
    accentTextClass: 'text-[#7fd1b9]',
    accentTextHoverClass: 'group-hover:text-[#b2e6d6]',
    accentPillClass: 'bg-[#7fd1b9]/[0.07] border-[#7fd1b9]/20 text-[#a6e0cf]',
    accentDotClass: 'bg-[#7fd1b9]',
    accentSolidClass: 'bg-[#7fd1b9] text-[#08100d] hover:bg-[#9adcc8]',
    eqBoxClass: 'bg-white/[0.015] border-white/[0.05] group-hover:border-[#7fd1b9]/20',
    eqSubTextClass: 'text-[#a6e0cf]/80',
    svgPrimaryStroke: MECHANICS_DIAGRAM.primary,
    svgHighlightStroke: MECHANICS_DIAGRAM.highlight,
    svgSecondaryStroke: MECHANICS_DIAGRAM.secondary,
    svgMutedStroke: MECHANICS_DIAGRAM.muted,
    svgGlowColor: MECHANICS_DIAGRAM.glow,
    diagram: MECHANICS_DIAGRAM,
    cssVars: {
      '--surface-canvas': '#0b0f0e',
      '--surface-elevated': '#111715',
      '--surface-card': '#121816',
      '--surface-inset': '#0d1311',
      '--ink-primary': '#f2efe9',
      '--ink-secondary': '#a6acab',
      '--ink-muted': '#767d7b',
      '--border-hairline': 'rgba(255, 255, 255, 0.07)',
      '--course-accent': MECHANICS_DIAGRAM.primary,
      '--course-accent-soft': MECHANICS_DIAGRAM.highlight,
      '--course-accent-ink': '#08100d',
      '--course-warm': MECHANICS_DIAGRAM.warm,
      '--eq-ink': '#ece9e1',
      '--eq-soft': 'rgba(166, 224, 207, 0.82)',
      '--eq-sep': 'rgba(127, 209, 185, 0.55)',
      '--accent': MECHANICS_DIAGRAM.primary,
      '--accent-warm': MECHANICS_DIAGRAM.warm,
    },
    topBarContainerClass:
      'bg-[#111715]/88 border-white/[0.08] shadow-[0_12px_32px_-18px_rgba(0,0,0,0.85)]',
    topBarButtonClass:
      'bg-transparent hover:bg-white/[0.05] text-[#d9d6ce] hover:text-white border-white/[0.08] hover:border-[#7fd1b9]/30',
    topBarIconClass: 'text-[#7fd1b9]',
    topBarBreadcrumbClass: 'text-[#b2e6d6]',
    modalPanelClass:
      'bg-[#111715]/96 border-white/[0.08] text-[#e8e6e1] shadow-[0_32px_90px_-32px_rgba(0,0,0,0.95)]',
    modalHeaderClass: 'bg-[#0d1311]/90 border-white/[0.07]',
    modalInsetClass: 'bg-[#0d1311]/85 border-white/[0.07]',
    modalInputClass:
      'bg-[#0b0f0e] border-white/[0.09] text-[#f2efe9] placeholder:text-[#6d7573] focus:outline-none focus:border-[#7fd1b9]/55',
    secondaryButtonClass:
      'bg-white/[0.03] hover:bg-white/[0.07] text-[#d9d6ce] hover:text-white border border-white/[0.08] hover:border-white/[0.16]',
    activeTabClass: 'bg-[#7fd1b9] text-[#08100d] font-semibold',
    inactiveTabClass: 'text-[#9aa19e] hover:text-[#f2efe9] hover:bg-white/[0.04]',
  },
  em: {
    course: 'em',
    eyebrow: 'AP PHYSICS C: ELECTRICITY & MAGNETISM',
    shortName: 'Electricity & Magnetism',
    canvasBg: '#0a0d14',
    canvasGlow:
      'radial-gradient(ellipse 70% 40% at 50% -6%, rgba(141, 179, 247, 0.08), transparent 65%), radial-gradient(circle at 88% 18%, rgba(238, 180, 108, 0.03), transparent 42%)',
    cardBgClass: 'bg-[#121722]/75 border-white/[0.06]',
    cardBorderHoverClass: 'hover:border-[#8db3f7]/25',
    cardShadowHoverClass: 'hover:shadow-[0_22px_48px_-28px_rgba(141,179,247,0.24)]',
    cardFocusRingClass: 'focus-visible:ring-[#8db3f7]/60 focus-visible:ring-offset-[#0a0d14]',
    topSheenClass: 'from-white/[0.025] via-transparent to-transparent',
    spotSurfaceGradient:
      'rgba(141, 179, 247, 0.065), rgba(141, 179, 247, 0.02) 45%, transparent 72%',
    spotBorderGradient:
      'rgba(188, 210, 251, 0.42), rgba(141, 179, 247, 0.12) 45%, transparent 74%',
    accentTextClass: 'text-[#8db3f7]',
    accentTextHoverClass: 'group-hover:text-[#bcd2fb]',
    accentPillClass: 'bg-[#8db3f7]/[0.07] border-[#8db3f7]/20 text-[#b3cbfa]',
    accentDotClass: 'bg-[#8db3f7]',
    accentSolidClass: 'bg-[#8db3f7] text-[#080b12] hover:bg-[#a7c4f9]',
    eqBoxClass: 'bg-white/[0.015] border-white/[0.05] group-hover:border-[#8db3f7]/20',
    eqSubTextClass: 'text-[#b3cbfa]/80',
    svgPrimaryStroke: EM_DIAGRAM.primary,
    svgHighlightStroke: EM_DIAGRAM.highlight,
    svgSecondaryStroke: EM_DIAGRAM.secondary,
    svgMutedStroke: EM_DIAGRAM.muted,
    svgGlowColor: EM_DIAGRAM.glow,
    diagram: EM_DIAGRAM,
    cssVars: {
      '--surface-canvas': '#0a0d14',
      '--surface-elevated': '#111520',
      '--surface-card': '#121722',
      '--surface-inset': '#0d111b',
      '--ink-primary': '#eef0f5',
      '--ink-secondary': '#a6abb8',
      '--ink-muted': '#777e8e',
      '--border-hairline': 'rgba(255, 255, 255, 0.07)',
      '--course-accent': EM_DIAGRAM.primary,
      '--course-accent-soft': EM_DIAGRAM.highlight,
      '--course-accent-ink': '#080b12',
      '--course-warm': EM_DIAGRAM.warm,
      '--eq-ink': '#e9eaef',
      '--eq-soft': 'rgba(179, 203, 250, 0.82)',
      '--eq-sep': 'rgba(141, 179, 247, 0.55)',
      '--accent': EM_DIAGRAM.primary,
      '--accent-warm': EM_DIAGRAM.warm,
    },
    topBarContainerClass:
      'bg-[#111520]/88 border-white/[0.08] shadow-[0_12px_32px_-18px_rgba(0,0,0,0.85)]',
    topBarButtonClass:
      'bg-transparent hover:bg-white/[0.05] text-[#d8dae2] hover:text-white border-white/[0.08] hover:border-[#8db3f7]/30',
    topBarIconClass: 'text-[#8db3f7]',
    topBarBreadcrumbClass: 'text-[#bcd2fb]',
    modalPanelClass:
      'bg-[#111520]/96 border-white/[0.08] text-[#e6e8ee] shadow-[0_32px_90px_-32px_rgba(0,0,0,0.95)]',
    modalHeaderClass: 'bg-[#0d111b]/90 border-white/[0.07]',
    modalInsetClass: 'bg-[#0d111b]/85 border-white/[0.07]',
    modalInputClass:
      'bg-[#0a0d14] border-white/[0.09] text-[#eef0f5] placeholder:text-[#6e7585] focus:outline-none focus:border-[#8db3f7]/55',
    secondaryButtonClass:
      'bg-white/[0.03] hover:bg-white/[0.07] text-[#d8dae2] hover:text-white border border-white/[0.08] hover:border-white/[0.16]',
    activeTabClass: 'bg-[#8db3f7] text-[#080b12] font-semibold',
    inactiveTabClass: 'text-[#9aa0b0] hover:text-[#eef0f5] hover:bg-white/[0.04]',
  },
};

export function getUnitThemePalette(course: UnitThemeVariant): UnitThemePalette {
  return UNIT_THEME_PALETTES[course];
}

/** Converts a #rrggbb token into an rgba() string with the given alpha. */
export function tint(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Concise one-line hero summaries for all 13 AP Physics C units */
export const UNIT_HERO_SUMMARIES: Record<string, string> = {
  'unit-1-kinematics': UNIT1_HERO_SUMMARY,
  'unit-2-dynamics': 'How forces change motion — Newton’s laws, gravity, friction, springs, drag, and circles.',
  'unit-3-work-energy': 'Work, kinetic and potential energy, conservation, and power.',
  'unit-4-momentum': 'Impulse, momentum conservation, and collisions in one and two dimensions.',
  'unit-5-rotation': 'Torque, rotational inertia, and the angular acceleration of rigid bodies.',
  'unit-6-rotating-energy': 'Rotational energy, angular momentum, rolling, and orbits.',
  'unit-7-oscillations': 'Restoring forces, simple harmonic motion, energy, and pendulums.',
  'unit-8-electrostatics': 'Charge, Coulomb’s law, electric fields, flux, and Gauss’s law.',
  'unit-9-potential': 'Electric potential energy, potential, and conservation of energy.',
  'unit-10-capacitors': 'Conductors, capacitance, dielectrics, and stored field energy.',
  'unit-11-circuits': 'Current, resistance, power, Kirchhoff’s rules, and RC circuits.',
  'unit-12-magnetism': 'Magnetic forces on charges and currents, Biot–Savart, and Ampère’s law.',
  'unit-13-induction': 'Flux, Faraday and Lenz, inductance, and LR and LC circuits.',
};

/** Scannable titles and one-line descriptions for every live simulation subtopic */
export const ALL_SUBTOPIC_DISPLAY: Record<string, Unit1SubtopicDisplay> = {
  ...UNIT1_SUBTOPIC_DISPLAY,

  // Unit 2: Force and Translational Dynamics (2.1 – 2.10)
  'sub-2-1': {
    code: '2.1',
    title: 'Systems & Center of Mass',
    description: 'Center of mass for discrete and continuous systems',
    diagramLabel: 'Multi-mass particle constellation converging on a central center-of-mass node',
  },
  'sub-2-2': {
    code: '2.2',
    title: 'Forces & Free-Body Diagrams',
    description: 'Isolate a system and draw every force on it',
    diagramLabel: 'Block on an inclined plane showing normal, gravity, and surface force vectors',
  },
  'sub-2-3': {
    code: '2.3',
    title: 'Newton’s Third Law & Tension',
    description: 'Action–reaction pairs and string tension',
    diagramLabel: 'Pulley system with two suspended blocks and paired equal-and-opposite tension arrows',
  },
  'sub-2-4': {
    code: '2.4',
    title: 'Newton’s First Law & Equilibrium',
    description: 'Balanced forces and constant-velocity motion',
    diagramLabel: 'Central mass held in static equilibrium by four balanced orthogonal force arrows',
  },
  'sub-2-5': {
    code: '2.5',
    title: 'Newton’s Second Law & Dynamics',
    description: 'Net force sets acceleration, from carts to Atwood systems',
    diagramLabel: 'Modified Atwood cart on a horizontal track pulled over a pulley by a hanging mass',
  },
  'sub-2-6': {
    code: '2.6',
    title: 'Gravitational Force & Shell Theorem',
    description: 'Inverse-square gravity and the shell theorem',
    diagramLabel: 'Planetary body and orbiting satellite linked by opposing gravitational attraction vectors',
  },
  'sub-2-7': {
    code: '2.7',
    title: 'Kinetic & Static Friction',
    description: 'Static breakaway and kinetic sliding friction',
    diagramLabel: 'Block on a rough surface showing applied pull, normal force, and opposing friction vector',
  },
  'sub-2-8': {
    code: '2.8',
    title: 'Spring Forces & Equivalent k',
    description: 'Hooke’s law and series or parallel springs',
    diagramLabel: 'Coiled wall-mounted spring connected to a displaced mass block with restoring force arrow',
  },
  'sub-2-9': {
    code: '2.9',
    title: 'Resistive Forces & Terminal Velocity',
    description: 'Linear drag and the approach to terminal speed',
    diagramLabel: 'Exponential velocity curve asymptotically approaching a horizontal terminal speed line',
  },
  'sub-2-10': {
    code: '2.10',
    title: 'Circular Motion & Orbits',
    description: 'Centripetal force in loops, banked turns, and orbits',
    diagramLabel: 'Circular trajectory showing tangential velocity vector and inward centripetal acceleration',
  },

  // Unit 3: Work, Energy, and Power (3.1 – 3.3)
  'sub-3-1': {
    code: '3.1',
    title: 'Translational Kinetic Energy',
    description: 'Quadratic speed dependence of kinetic energy',
    diagramLabel: 'Parabolic K versus v curve paired with a sliding mass block and velocity vector',
  },
  'sub-3-2': {
    code: '3.2',
    title: 'Work & Energy Transfer',
    description: 'Dot-product work and area under force curves',
    diagramLabel: 'Sled pulled by an angled force vector with parallel projection and shaded force versus displacement area',
  },
  'sub-3-3': {
    code: '3.3',
    title: 'Potential Energy',
    description: 'Conservative wells, springs, and gravitational energy',
    diagramLabel: 'Potential energy double-well curve with stable minimum, unstable maximum, tangent slope, and downhill force vector',
  },
  'sub-3-4': {
    code: '3.4',
    title: 'Conservation of Energy',
    description: 'Energy transfers across chosen system boundaries',
    diagramLabel: 'Curved roller-coaster energy track with constant total energy line and complementary kinetic and potential bars',
  },
  'sub-3-5': {
    code: '3.5',
    title: 'Power',
    description: 'Average and instantaneous rates of doing work',
    diagramLabel: 'Steep high-power versus gradual work-time curves paired with a hoisted load and parallel force-velocity vectors',
  },

  // Unit 4: Linear Momentum (4.1 – 4.4)
  'sub-4-1': {
    code: '4.1',
    title: 'Linear Momentum',
    description: 'Momentum as a vector and the object model',
    diagramLabel: 'Two carts on an air track displaying co-aligned velocity and momentum vectors with opposing internal impact arrows',
  },
  'sub-4-2': {
    code: '4.2',
    title: 'Change in Momentum & Impulse',
    description: 'Area under a force–time curve equals Δp',
    diagramLabel: 'Shaded force-time impulse area curve paired with a cart receiving an impulse vector',
  },
  'sub-4-3': {
    code: '4.3',
    title: 'Conservation of Linear Momentum',
    description: 'Isolated systems keep total momentum constant',
    diagramLabel: 'Dashed system boundary enclosing two colliding carts with opposing impulse arrows and constant center-of-mass velocity',
  },
  'sub-4-4': {
    code: '4.4',
    title: 'Elastic and Inelastic Collisions',
    description: 'Kinetic energy kept or lost in collisions',
    diagramLabel: 'Two carts colliding through a bumper paired with live kinetic energy and nonconservative thermal loss bar columns',
  },

  // Unit 5: Torque and Rotational Dynamics (5.1 – 5.4)
  'sub-5-1': {
    code: '5.1',
    title: 'Rotational Kinematics',
    description: 'Angular position, velocity, and acceleration',
    diagramLabel: 'Rotating flywheel with a swept angular displacement sector, curved CCW angular velocity arc, and opposing rim velocity vectors',
  },
  'sub-5-2': {
    code: '5.2',
    title: 'Connecting Linear and Rotational Motion',
    description: 'Arc length, tangential speed, and belt-coupled pulleys',
    diagramLabel: 'Rotating drum unwinding a linear arc ribbon alongside proportional tangential velocity arrows along a rigid spoke',
  },
  'sub-5-3': {
    code: '5.3',
    title: 'Torque',
    description: 'Force, lever arm, and the right-hand rule',
    diagramLabel: 'Pivoted wrench with position vector r, angled force F, perpendicular lever arm r_perp to the line of action, and curved torque arc',
  },
  'sub-5-4': {
    code: '5.4',
    title: 'Rotational Inertia',
    description: 'Mass distribution and the parallel-axis theorem',
    diagramLabel: 'Concentric hoop and annular disk paired with a center-of-mass pin and an offset parallel rotation axis separated by distance d',
  },
  'sub-5-5': {
    code: '5.5',
    title: 'Rotational Equilibrium & Newton’s 1st Law',
    description: 'Zero net torque and zero net force',
    diagramLabel: 'Balanced rigid beam on a central pivot with opposing equal-torque forces and a steady constant-omega rotation arc showing zero net torque',
  },
  'sub-5-6': {
    code: '5.6',
    title: 'Newton’s Second Law in Rotational Form',
    description: 'Net torque drives angular acceleration',
    diagramLabel: 'Rotating disk pulley driven by tangential force and hanging mass with an angular acceleration arc illustrating alpha equals net torque divided by rotational inertia',
  },

  // Unit 6: Energy and Momentum of Rotating Systems (6.1 – 6.6)
  'sub-6-1': {
    code: '6.1',
    title: 'Rotational Kinetic Energy',
    description: 'Energy stored in spinning rigid bodies',
    diagramLabel: 'Spinning flywheel with a stationary center-of-mass pin, concentric energy rings, tangential rim velocity arrows, and rotational kinetic energy formula',
  },
  'sub-6-2': {
    code: '6.2',
    title: 'Torque and Work',
    description: 'Work as the area under torque–angle curves',
    diagramLabel: 'Rotating flywheel with an applied torque arc over a swept angular displacement beside a torque-versus-angle graph shaded for positive and negative work',
  },
  'sub-6-3': {
    code: '6.3',
    title: 'Angular Momentum and Angular Impulse',
    description: 'Angular momentum and torque–time impulse',
    diagramLabel: 'Straight-line moving particle with position vector and perpendicular lever arm about a pivot beside a triangular torque-versus-time impulse area graph',
  },
  'sub-6-4': {
    code: '6.4',
    title: 'Conservation of Angular Momentum',
    description: 'Pull mass inward and the system spins faster',
    diagramLabel: 'Nonrigid spinning rotor pulling symmetric masses inward along a bar beside a constant angular momentum line and rising angular speed curve',
  },
  'sub-6-5': {
    code: '6.5',
    title: 'Rolling',
    description: 'Rolling without slipping on flats and inclines',
    diagramLabel: 'Rolling wheel on a horizontal track showing double center-of-mass speed at the top, zero speed at the bottom contact point, and a cycloid rim trajectory',
  },
  'sub-6-6': {
    code: '6.6',
    title: 'Motion of Orbiting Satellites',
    description: 'Orbital energy, escape speed, and Hohmann transfers',
    diagramLabel: 'Satellite orbiting a central planet on an elliptical trajectory with radial gravity arrow, tangential velocity arrow, and parabolic escape curve',
  },

  // Unit 7: Oscillations (7.1 – 7.3)
  'sub-7-1': {
    code: '7.1',
    title: 'Defining Simple Harmonic Motion (SHM)',
    description: 'Linear restoring force about equilibrium',
    diagramLabel: 'Horizontal helical spring and block displaced from its equilibrium line with opposing displacement and restoring force vectors beside a linear force-displacement graph',
  },
  'sub-7-2': {
    code: '7.2',
    title: 'Frequency and Period of SHM',
    description: 'Period of springs and pendulums',
    diagramLabel: 'Synchronized ideal spring-mass oscillator and small-angle simple pendulum paired with a one-period sinusoidal cycle bracket',
  },
  'sub-7-3': {
    code: '7.3',
    title: 'Representing and Analyzing SHM',
    description: 'Phase-linked position, velocity, and acceleration',
    diagramLabel: 'Stacked sinusoidal position, velocity, and acceleration curves aligned at quarter-period landmarks beside a resonance amplitude peak curve',
  },
  'sub-7-4': {
    code: '7.4',
    title: 'Energy of Simple Harmonic Oscillators',
    description: 'Constant total energy in a parabolic well',
    diagramLabel: 'Parabolic potential energy curve and inverted kinetic energy arch meeting a flat constant total energy ceiling beside stacked energy bars',
  },
  'sub-7-5': {
    code: '7.5',
    title: 'Simple and Physical Pendulums',
    description: 'Simple, physical, and torsion pendulums',
    diagramLabel: 'Pivoted rigid rod pendulum showing its center of mass and restoring torque beside a suspended horizontal wire torsion disk',
  },

  // Unit 8: Electric Charges, Fields, and Gauss's Law (8.1 – 8.6)
  'sub-8-1': {
    code: '8.1',
    title: 'Electric Charge & Coulomb Force',
    description: 'Inverse-square force between point charges',
    diagramLabel: 'Positive and negative point charges separated by distance r with opposing force vectors',
  },
  'sub-8-2': {
    code: '8.2',
    title: 'Conservation of Charge & Charging',
    description: 'Charging by friction, contact, and induction',
    diagramLabel: 'Two polarized spheres showing charge transfer arc and conservation balance',
  },
  'sub-8-3': {
    code: '8.3',
    title: 'Electric Fields & Lorentz Dynamics',
    description: 'Field lines and test-charge trajectories',
    diagramLabel: 'Curved dipole electric field lines with a test charge and tangent field arrow',
  },
  'sub-8-4': {
    code: '8.4',
    title: 'Fields of Charge Distributions',
    description: 'Integrate fields from rings, arcs, and rods',
    diagramLabel: 'Charged ring element dq projecting symmetric field contributions along the central axis',
  },
  'sub-8-5': {
    code: '8.5',
    title: 'Electric Flux & Surface Integrals',
    description: 'Field lines through open and closed surfaces',
    diagramLabel: 'Tilted rectangular area surface pierced by electric field lines with outward normal dA',
  },
  'sub-8-6': {
    code: '8.6',
    title: 'Gauss’s Law & Symmetry',
    description: 'Symmetric Gaussian surfaces reveal the field',
    diagramLabel: 'Dashed Gaussian sphere enclosing a central charge with outward radial electric field vectors',
  },

  // Unit 9: Electric Potential
  'sub-9-1': {
    code: '9.1',
    title: 'Electric Potential Energy',
    description: 'Energy of assembling point charges',
    diagramLabel: 'Two point charges separated by distance r beside repulsive and attractive electric potential energy curves',
  },
  'sub-9-2': {
    code: '9.2',
    title: 'Electric Potential',
    description: 'Equipotentials and the field as a gradient',
    diagramLabel: 'Concentric dashed equipotential isolines around a positive charge with perpendicular outward electric field vectors pointing to lower potential',
  },
  'sub-9-3': {
    code: '9.3',
    title: 'Conservation of Electric Energy',
    description: 'Charges trading potential and kinetic energy',
    diagramLabel: 'Charged particle accelerating between high and low potential plates beside complementary electric potential and kinetic energy bars',
  },

  // Unit 10: Conductors and Capacitors
  'sub-10-1': {
    code: '10.1',
    title: 'Electrostatics with Conductors',
    description: 'Zero interior field and surface charge',
    diagramLabel: 'Cutaway conducting shell showing zero interior field, surface charges, and perpendicular outward electric field arrows',
  },
  'sub-10-2': {
    code: '10.2',
    title: 'Charge Redistribution Between Conductors',
    description: 'Contact and grounding equalize potential',
    diagramLabel: 'Two conducting spheres joined by a wire equalizing potential beside an Earth ground symbol',
  },
  'sub-10-3': {
    code: '10.3',
    title: 'Capacitors',
    description: 'Plate geometry, charge, and stored energy',
    diagramLabel: 'Parallel conducting plates holding equal and opposite charges with uniform vertical electric field arrows and dielectric spacing',
  },
  'sub-10-4': {
    code: '10.4',
    title: 'Dielectrics',
    description: 'Polarized dipoles raise capacitance',
    diagramLabel: 'Parallel capacitor plates with an inserted dielectric slab showing aligned bound dipoles, downward external field, and opposing induced field',
  },

  // Unit 11: Electric Circuits
  'sub-11-1': {
    code: '11.1',
    title: 'Electric Current',
    description: 'Drift velocity and current density',
    diagramLabel: 'Cylindrical conductor showing electric field, conventional current arrow to the right, and drifting electrons moving to the left',
  },
  'sub-11-2': {
    code: '11.2',
    title: 'Simple Circuits',
    description: 'Closed, open, and short-circuit loops',
    diagramLabel: 'Simple closed electrical loop with a battery, knife switch, glowing incandescent lightbulb, series ammeter, and clockwise conventional current arrow',
  },
  'sub-11-3': {
    code: '11.3',
    title: "Resistance, Resistivity, and Ohm's Law",
    description: 'Geometry, resistivity, and I–V curves',
    diagramLabel: 'Cylindrical resistor with length and cross-sectional area markers alongside a linear current versus potential difference graph whose slope equals reciprocal resistance',
  },
  'sub-11-4': {
    code: '11.4',
    title: 'Electric Power',
    description: 'Power dissipation and bulb brightness',
    diagramLabel: 'Glowing incandescent lightbulb driven by a voltage source alongside parallel power scaling curves illustrating brightness increasing with dissipated power',
  },
  'sub-11-5': {
    code: '11.5',
    title: 'Compound Direct Current Circuits',
    description: 'Equivalent resistance and real meters',
    diagramLabel: 'Compound series-parallel resistor circuit powered by a real battery with internal resistance alongside series ammeter and parallel voltmeter symbols',
  },
  'sub-11-6': {
    code: '11.6',
    title: "Kirchhoff's Loop Rule",
    description: 'Potential rises and drops around a loop',
    diagramLabel: 'Closed rectangular circuit loop with a battery, resistors, and a stepped electric potential versus position staircase graph returning to its starting potential',
  },
  'sub-11-7': {
    code: '11.7',
    title: "Kirchhoff's Junction Rule",
    description: 'Current in equals current out',
    diagramLabel: 'Central circuit junction node where inbound trunk current splits into three proportional outbound branches obeying charge conservation',
  },
  'sub-11-8': {
    code: '11.8',
    title: 'Resistor-Capacitor (RC) Circuits',
    description: 'Exponential charging and the time constant',
    diagramLabel: 'RC charging circuit with series resistor and parallel-plate capacitor paired with an exponential voltage rise curve marked at one time constant',
  },

  // Unit 11 Summary: 3D Circuit Workbench
  'sub-11-summary': {
    code: 'Summary',
    title: '3D Circuit Workbench & MNA Solver',
    description: 'Build and measure circuits on a 3D breadboard',
    diagramLabel: 'Closed circuit schematic with voltage source, resistor network, and circulating current arrow',
  },

  // Unit 12: Magnetic Fields and Electromagnetism
  'sub-12-1': {
    code: '12.1',
    title: 'Magnetic Fields',
    description: 'Closed field loops around magnets',
    diagramLabel: 'Bar magnet with closed external and internal magnetic field loops, aligned compass needle, and dashed Gaussian box showing zero net flux',
  },
  'sub-12-2': {
    code: '12.2',
    title: 'Magnetism and Moving Charges',
    description: 'Cyclotron orbits, crossed fields, and Hall voltage',
    diagramLabel: 'Moving charged particle bending in a uniform magnetic field with perpendicular velocity and force arrows beside a Hall conductor ribbon',
  },
  'sub-12-3': {
    code: '12.3',
    title: 'Biot-Savart Law & Current-Carrying Wires',
    description: 'Fields of wires, arcs, and loops by integration',
    diagramLabel: 'Straight current-carrying wire encircled by concentric tangential magnetic field rings beside a circular current loop with an axial central magnetic field arrow',
  },
  'sub-12-4': {
    code: '12.4',
    title: 'Ampère’s Law',
    description: 'Amperian loops for wires and solenoids',
    diagramLabel: 'Closed circular Amperian loop encircling a current-carrying cylinder beside a long helical solenoid with a rectangular four-leg Amperian loop',
  },

  // Unit 13: Electromagnetic Induction
  'sub-13-1': {
    code: '13.1',
    title: 'Magnetic Flux',
    description: 'Field through tilted and nonuniform loops',
    diagramLabel: 'Tilted rectangular loop pierced by uniform magnetic field arrows with perpendicular normal area vector, angle arc, and projected cross-sectional shadow',
  },
  'sub-13-2': {
    code: '13.2',
    title: 'Electromagnetic Induction',
    description: 'Changing flux drives an emf',
    diagramLabel: 'Multi-turn copper coil pierced by a changing magnetic field with opposing Lenz field arrow beside a sliding conducting rod on parallel rails',
  },
  'sub-13-3': {
    code: '13.3',
    title: 'Induced Currents and Magnetic Forces',
    description: 'Magnetic braking and terminal velocity',
    diagramLabel: 'Rectangular conducting loop entering a magnetic field zone with leftward braking force on the leading edge and canceling vertical forces on in-field segments',
  },
  'sub-13-4': {
    code: '13.4',
    title: 'Inductance',
    description: 'Self-inductance, back-emf, and stored energy',
    diagramLabel: 'Copper solenoid inductor with magnetic core and axial field lines beside energy towers showing magnetic energy transferring to a resistor or capacitor',
  },
  'sub-13-5': {
    code: '13.5',
    title: 'Resistors & Inductors (LR Circuits)',
    description: 'Current growth and decay with time constant τ',
    diagramLabel: 'Series LR circuit loop with battery, resistor, and coiled inductor beside an exponential current rise curve showing its initial tangent hitting the steady-state asymptote at one time constant',
  },
  'sub-13-6': {
    code: '13.6',
    title: 'Capacitors & Inductors (LC Circuits)',
    description: 'Charge and energy oscillating between L and C',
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
