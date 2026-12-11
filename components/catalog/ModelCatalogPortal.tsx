'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Zap,
  Cpu,
  ArrowRight,
  Compass,
  GraduationCap,
  FolderOpen,
  ClipboardList,
  Users,
  Orbit,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { UserProfile } from '@/lib/types/lab';
import { formatAccountDisplayName } from '@/lib/services/labStorage';
import { MathFormula } from '@/components/ui/MathFormula';

export type PhysicsCourseId = 'mechanics' | 'em';

export interface PhysicsModelSlot {
  id: string;
  course?: PhysicsCourseId;
  code: string;
  title: string;
  subtitle: string;
  unit: string;
  equation: string;
  description: string;
  status: 'live' | 'blank';
  simulationMode?: 'field' | 'circuit' | 'projectile' | 'coulomb' | 'vectors' | 'kinematics12' | 'relative14' | 'motion15' | 'systems21' | 'forces22' | 'newton23' | 'newton24' | 'newton25' | 'gravity26' | 'friction27' | 'springs28' | 'resistive29' | 'circular210' | 'kinetic31' | 'work32' | 'potential33' | 'conservation34' | 'power35' | 'momentum41' | 'impulse42' | 'conservation43' | 'collisions44' | 'rotkin51' | 'linrot52' | 'torque53' | 'inertia54' | 'roteq55' | 'rotdyn56' | 'rotke61' | 'torquework62' | 'angmom63' | 'angcons64' | 'rolling65' | 'orbits66' | 'shm71' | 'shm72' | 'shm73' | 'shm74' | 'shm75' | 'charging82' | 'distributions84' | 'flux85' | 'gauss86' | 'potential91' | 'potential92' | 'energy93' | 'conductors101' | 'redistribution102' | 'capacitors103' | 'dielectrics104' | 'current111' | 'circuits112' | 'resistance113' | 'power114' | 'compound115' | 'loop116' | 'junction117' | 'rc118' | 'mag121' | 'mag122' | 'mag123' | 'mag124' | 'flux131' | 'induct132' | 'force133' | 'induct134' | 'lr135' | 'lc136';
  accentColor: 'cyan' | 'amber' | 'emerald' | 'rose' | 'sky';
  metrics: string[];
}

export interface PhysicsSubtopic {
  id: string;
  code: string;
  title: string;
  isSummaryBlock?: boolean;
  simulation?: PhysicsModelSlot;
}

export interface PhysicsUnitModule {
  id: string;
  unitNumber: number;
  course: PhysicsCourseId;
  code: string;
  title: string;
  intro: string;
  equation: string;
  accentColor: 'cyan' | 'amber' | 'emerald' | 'rose' | 'sky';
  subtopics: PhysicsSubtopic[];
}

export const LIVE_SIMULATION_SLOTS: Record<
  'vectors' | 'kinematics12' | 'projectile' | 'relative14' | 'motion15' | 'systems21' | 'forces22' | 'newton23' | 'newton24' | 'newton25' | 'gravity26' | 'friction27' | 'springs28' | 'resistive29' | 'circular210' | 'kinetic31' | 'work32' | 'potential33' | 'conservation34' | 'power35' | 'momentum41' | 'impulse42' | 'conservation43' | 'collisions44' | 'rotkin51' | 'linrot52' | 'torque53' | 'inertia54' | 'roteq55' | 'rotdyn56' | 'rotke61' | 'torquework62' | 'angmom63' | 'angcons64' | 'rolling65' | 'orbits66' | 'shm71' | 'shm72' | 'shm73' | 'shm74' | 'shm75' | 'field' | 'circuit' | 'coulomb' | 'charging82' | 'distributions84' | 'flux85' | 'gauss86' | 'potential91' | 'potential92' | 'energy93' | 'conductors101' | 'redistribution102' | 'capacitors103' | 'dielectrics104' | 'current111' | 'circuits112' | 'resistance113' | 'power114' | 'compound115' | 'loop116' | 'junction117' | 'rc118' | 'mag121' | 'mag122' | 'mag123' | 'mag124' | 'flux131' | 'induct132' | 'force133' | 'induct134' | 'lr135' | 'lc136',
  PhysicsModelSlot
> = {
  vectors: {
    id: 'mech-scalars-vectors',
    course: 'mechanics',
    code: '1.1',
    title: 'Scalars, Vectors & Unit Vector Algebra',
    subtitle: '3D Unit Vectors (î, ĵ, k̂), Resultant Superposition & 1D Sign Conventions',
    unit: 'Unit 1 · Kinematics (1.1 Scalars and Vectors)',
    equation: 'r = Aî + Bĵ + Ck̂ · r̂ = r / |r|',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 1.1: compare scalar quantities (distance, speed) with vectors (position, displacement, velocity, acceleration), construct resultant vector sums C = A + B, inspect unit direction vectors r̂ = r/|r|, and test 1D coordinate sign conventions.',
    status: 'live',
    simulationMode: 'vectors',
    accentColor: 'emerald',
    metrics: ['3D Unit Vectors (î, ĵ, k̂)', 'Unit Vector r̂ = r/|r|', 'Scalar vs Vector Path Lab'],
  },
  kinematics12: {
    id: 'mech-kinematics-1-2',
    course: 'mechanics',
    code: '1.2',
    title: 'Displacement, Velocity & Acceleration Lab',
    subtitle: 'Secant-to-Tangent Limits, Object Model Abstraction & Calculus Integrals',
    unit: 'Unit 1 · Kinematics (1.2 Displacement, Velocity, and Acceleration)',
    equation: 'v_avg = Δr/Δt · v = dr/dt · a = dv/dt',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 1.2: compare Extended vs Point-Mass object models, contrast average vs instantaneous kinematics as Δt → 0, inspect constant-speed turning acceleration (1.2.B.4), and verify Δx = ∫v(t)dt with quantitative x-v-a graphs.',
    status: 'live',
    simulationMode: 'kinematics12',
    accentColor: 'emerald',
    metrics: ['Extended vs Point-Mass (1.2.A.1)', 'Δt → 0 Secant Limit Proof', 'x-v-a Graphs & ∫dt Integrals'],
  },
  projectile: {
    id: 'mech-kinematics-drag',
    course: 'mechanics',
    code: '1.3',
    title: 'Non-Linear Projectile & Drag Ballistics',
    subtitle: 'Differential Equations of Motion with Linear & Quadratic Air Resistance',
    unit: 'Unit 1 · Kinematics (1.3 Representing Motion)',
    equation: 'm dv/dt = m g - b v - c |v| v',
    description:
      'Interactive 3D projectile ballistics under vacuum, Stokes linear, and Newtonian quadratic drag. Validates all 5 AP kinematics formulas (v_x, x(t), v_x², ∫v_x dt, ∫a_x dt) with live RK4 integration.',
    status: 'live',
    simulationMode: 'projectile',
    accentColor: 'emerald',
    metrics: ['Live 3D RK4 Integrator', '5 Kinematics Formulas Proof', 'Impact Flags & FBD'],
  },
  relative14: {
    id: 'mech-relative-motion-1-4',
    course: 'mechanics',
    code: '1.4',
    title: 'Reference Frames & Relative Motion Lab',
    subtitle: 'Galilean Vector Addition, Multi-Observer Views & Inertial Acceleration Invariance',
    unit: 'Unit 1 · Kinematics (1.4 Reference Frames and Relative Motion)',
    equation: 'v_P/E = v_P/M + v_M/E · a_P/E = a_P/M',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 1.4: switch seamlessly between Earth E, Moving Platform M, and Object P observer frames; build tip-to-tail relative velocity diagrams; solve zero-drift river crossings; and verify inertial acceleration invariance.',
    status: 'live',
    simulationMode: 'relative14',
    accentColor: 'emerald',
    metrics: ['3 Inertial Observer Frames', 'Tip-to-Tail Vector Triangle', 'a_P/E = a_P/M Invariance Proof'],
  },
  motion15: {
    id: 'mech-motion-1-5',
    course: 'mechanics',
    code: '1.5',
    title: 'Motion in Two or Three Dimensions Lab',
    subtitle: 'Component Separation, Drop vs. Launch Independence & 3D Qualitative Boundary',
    unit: 'Unit 1 · Kinematics (1.5 Motion in Two or Three Dimensions)',
    equation: 'r(t) = x(t)î + y(t)ĵ · a = dv/dt',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 1.5: verify perpendicular component independence (1.5.A.3), analyze projectile & nonuniform 2D kinematics via 1D component integrals & graphs (1.B), test 2.D scaling ratios, and inspect the 3D qualitative E&M helical boundary.',
    status: 'live',
    simulationMode: 'motion15',
    accentColor: 'emerald',
    metrics: ['Drop vs. Launch Sync Proof', '1.B Component Graphs & Scaling', '3D Qualitative E&M Boundary'],
  },
  systems21: {
    id: 'mech-systems-com-2-1',
    course: 'mechanics',
    code: '2.1',
    title: 'Systems & Center of Mass Lab',
    subtitle: 'Discrete Σm_i r_i/Σm_i, Nonuniform ∫r dm/∫dm, Cutouts & System Boundaries',
    unit: 'Unit 2 · Force and Translational Dynamics (2.1 Systems and Center of Mass)',
    equation: 'x_cm = ∑m_i x_i / ∑m_i · r_cm = ∫ r dm / ∫ dm',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.1: explore discrete multi-mass systems and symmetry axes (2.1.B.1–2.1.B.2), integrate nonuniform linear mass densities λ(x) = dm/dx via ∫r dm/∫dm (2.1.B.3), solve 2D composite plates and cutouts, and compare system center-of-mass motion against internal constituent motion across system boundaries (2.1.A & 2.1.B.4).',
    status: 'live',
    simulationMode: 'systems21',
    accentColor: 'emerald',
    metrics: ['Discrete & Symmetry COM', 'Nonuniform Rod ∫λ(x)dx', 'Baton · Split · Spring Systems'],
  },
  forces22: {
    id: 'mech-forces-fbd-2-2',
    course: 'mechanics',
    code: '2.2',
    title: 'Forces & Free-Body Diagrams Lab',
    subtitle: 'Agent-Object Interactions, Rotated Axes, Side-by-Side Arrows & AP FBD Audit',
    unit: 'Unit 2 · Force and Translational Dynamics (2.2 Forces and Free-Body Diagrams)',
    equation: '∑ F_ext = m a · F_N = mg cosθ',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.2: align coordinate axes along inclined acceleration (2.2.B.4), enforce side-by-side collinear AP FBD arrows without components, isolate multi-body system boundaries & microscopic interatomic contact repulsion (2.2.A), and audit AP Exam free-body diagrams.',
    status: 'live',
    simulationMode: 'forces22',
    accentColor: 'emerald',
    metrics: ['Rotated Incline Axes (2.2.B.4)', 'Side-by-Side AP FBD Rules', 'Interactive AP FBD Builder'],
  },
  newton23: {
    id: 'mech-newton-third-2-3',
    course: 'mechanics',
    code: '2.3',
    title: 'Newton’s Third Law & Tension Lab',
    subtitle: 'Paired Forces F_A on B = -F_B on A, Internal COM Invariance, Massive Ropes & Ideal Pulleys',
    unit: 'Unit 2 · Force and Translational Dynamics (2.3 Newton’s Third Law)',
    equation: 'F_A on B = -F_B on A · ∑ F_int = 0',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.3: verify equal-and-opposite force pairs across unequal masses and gravity/normal traps (2.3.A.1), prove internal forces cannot accelerate a system’s center of mass (2.3.A.2), compare ideal uniform vs. massive non-uniform string tension segment-by-segment (2.3.A.3.i–iii), and test ideal vs. real pulleys (2.3.A.3.iv).',
    status: 'live',
    simulationMode: 'newton23',
    accentColor: 'emerald',
    metrics: ['Paired Forces (2.3.A.1)', 'Internal Forces & COM (2.3.A.2)', 'Ideal vs Massive Rope & Pulley'],
  },
  newton24: {
    id: 'mech-newton-first-2-4',
    course: 'mechanics',
    code: '2.4',
    title: 'Newton’s First Law & Equilibrium Lab',
    subtitle: 'Vector Sum ΣF_i = 0, Constant Velocity Cruise, Orthogonal Axes & Inertial Frames',
    unit: 'Unit 2 · Force and Translational Dynamics (2.4 Newton’s First Law)',
    equation: '∑ F_i = 0 · v = const',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.4: balance multi-vector force tables and hanging signs in translational equilibrium (2.4.A.1–2.4.A.2), prove constant nonzero velocity requires zero net force (2.4.A.3), test orthogonal balanced vs. unbalanced axes on a 2D strobe air table (2.4.A.4), and distinguish inertial vs. non-inertial railcar reference frames (2.4.A.5).',
    status: 'live',
    simulationMode: 'newton24',
    accentColor: 'emerald',
    metrics: ['Force Table & Hanging Sign (ΣF=0)', '2D Balanced vs Unbalanced Axes', 'Inertial vs Non-Inertial Railcar'],
  },
  newton25: {
    id: 'mech-newton-second-2-5',
    course: 'mechanics',
    code: '2.5',
    title: 'Newton’s Second Law & Dynamics Lab',
    subtitle: 'a_sys = ΣF/m_sys, Braking & 2D Alignment, Modified Atwood & System COM',
    unit: 'Unit 2 · Force and Translational Dynamics (2.5 Newton’s Second Law)',
    equation: 'a_sys = ∑F / m_sys = F_net / m_sys',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.5: investigate unbalanced forces and braking acceleration (2.5.A.1–2.5.A.2), verify exact 2D co-alignment of a_sys and F_net, run a constant-total-mass Modified Atwood transfer experiment with linearized a vs. 1/m data plotting (Skills 1.B, 2.D, 3.A), and prove internal spring forces leave system center-of-mass velocity unchanged without ΣF_ext (2.5.A.3).',
    status: 'live',
    simulationMode: 'newton25',
    accentColor: 'emerald',
    metrics: ['1D Track & 2D θ_a = θ_F Proof', 'Modified Atwood & 1/m Linearize', 'System COM vs Internal Spring'],
  },
  gravity26: {
    id: 'mech-gravitational-force-2-6',
    course: 'mechanics',
    code: '2.6',
    title: 'Gravitational Force & Shell Theorem Lab',
    subtitle: 'Universal Gravitation, Near-Surface g, Apparent Weight & Equivalence, Shell Theorem',
    unit: 'Unit 2 · Force and Translational Dynamics (2.6 Gravitational Force)',
    equation: '|F_g| = G m_1 m_2 / r² · |g| = G M / r²',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.6: explore Newton’s Law of Universal Gravitation and gravitational field vectors g = F_g/m = GM/r² (2.6.A), test the constant-g near-surface limit and inertial vs. gravitational mass m_i = m_g (2.6.B & 2.6.D), compare apparent weight F_N = m(g + a) and Einstein’s Equivalence Principle (2.6.C), and probe uniform solid spheres vs. hollow shells via Newton’s Shell Theorem (2.6.E).',
    status: 'live',
    simulationMode: 'gravity26',
    accentColor: 'emerald',
    metrics: ['Universal Law & g(r) Field (2.6.A)', 'Apparent Wt & Equivalence (2.6.C)', 'Shell Theorem & Tunnel (2.6.E)'],
  },
  friction27: {
    id: 'mech-kinetic-static-friction-2-7',
    course: 'mechanics',
    code: '2.7',
    title: 'Kinetic & Static Friction Laboratory',
    subtitle: 'Static Breakaway, Angled Pull, Critical Incline θ_c, Stacked Sled & Area Test',
    unit: 'Unit 2 · Force and Translational Dynamics (2.7 Kinetic and Static Friction)',
    equation: '|F_f,s| ≤ |μ_s F_N| · |F_f,k| = |μ_k F_N|',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.7: sweep applied pulls past static breakaway F_{f,s,max} = μ_s F_N into kinetic sliding μ_k F_N (2.7.A & 2.7.B), test angled pull normal-force changes and inclined-plane critical angle θ_c = arctan(μ_s), visualize forward static friction and Newton’s 3rd-law pairs in a two-block stack, and prove surface-area independence vs. material dependence (Skills 1.B, 2.A, 2.B, 3.A, 3.B).',
    status: 'live',
    simulationMode: 'friction27',
    accentColor: 'emerald',
    metrics: ['Static→Kinetic Breakaway (2.7.B)', 'Incline θ_c & Uphill Flip (2.7.A)', '2-Block Stack & Area Proof (1.B/3.A)'],
  },
  springs28: {
    id: 'mech-spring-forces-2-8',
    course: 'mechanics',
    code: '2.8',
    title: 'Spring Forces & Equivalent k_eq Lab',
    subtitle: 'Ideal vs. Nonideal Hooke’s Law, Vertical Equilibrium, Pure Series & Pure Parallel',
    unit: 'Unit 2 · Force and Translational Dynamics (2.8 Spring Forces)',
    equation: 'F_s = -k Δx · k_eq,par = Σk_i',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.8: compare ideal Hookean springs F_s = -kΔx against nonideal nonlinear or massive springs (2.8.A.1–3), visualize vertical equilibrium shifts y_eq = -mg/k and restoring net force toward equilibrium, and test pure series (1/k_eq = Σ1/k_i < min k) and pure parallel (k_eq = Σk_i) combinations side-by-side against a single equivalent spring (2.8.B.1.i–iii; Skills 1.A, 2.B, 2.D, 3.C).',
    status: 'live',
    simulationMode: 'springs28',
    accentColor: 'emerald',
    metrics: ['Ideal vs Nonideal F_s=-kΔx (2.8.A)', 'Vertical Eq & Restoring (2.8.A.3)', 'Series & Parallel k_eq (2.8.B)'],
  },
  resistive29: {
    id: 'mech-resistive-forces-2-9',
    course: 'mechanics',
    code: '2.9',
    title: 'Resistive Forces, ODE Calculus & Terminal Velocity',
    subtitle: 'Linear Drag F_r = −kv, Separation of Variables, Asymptotes & Dual-Lane 2.C Race',
    unit: 'Unit 2 · Force and Translational Dynamics (2.9 Resistive Forces)',
    equation: 'F_r = -k v · v_T = mg / k',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.9: solve m dv/dt = F_drive − kv via separation of variables (2.9.A.1–2.i), inspect exponential v(t), a(t), and s(t) curves with time-constant τ = m/k markers and asymptotes including finite horizontal stopping distance x_max = mv₀/k (2.9.A.2.ii–iii), verify terminal velocity v_T when F_net = 0 for drops, fast launches (v₀ > v_T), and constant thrust (2.9.A.3), and race two objects side-by-side (Skills 1.B, 2.A, 2.C, 3.A, 3.C).',
    status: 'live',
    simulationMode: 'resistive29',
    accentColor: 'emerald',
    metrics: ['ODE & Exp. Asymptotes (2.9.A.2)', 'Terminal Speed v_T & x_max (2.9.A.3)', 'Dual Race & Lab Design (1.B–3.C)'],
  },
  circular210: {
    id: 'mech-circular-motion-2-10',
    course: 'mechanics',
    code: '2.10',
    title: 'Circular Motion, Banked Turns & Kepler Orbits',
    subtitle: 'Vertical Loop v_min=√(gr), Banked Friction, Conical Pendulum & Kepler’s 3rd Law',
    unit: 'Unit 2 · Force and Translational Dynamics (2.10 Circular Motion)',
    equation: 'a_c = v²/r · T² = (4π²/GM) R³',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 2.10: investigate centripetal acceleration a_c = v²/r, tangential acceleration a_t, and vector sum a_net = a_c + a_t on a vertical loop with critical top speed v = √(gr) (2.10.A.1–5), analyze normal and static friction components on banked curves (2.10.A.2.ii), explore conical pendulum tension components (2.10.A.2.iii), and verify Kepler’s third law T² = (4π²/GM)R³ for circular orbits (LO 2.10.B; Skills 1.A, 2.A, 2.D, 3.C).',
    status: 'live',
    simulationMode: 'circular210',
    accentColor: 'emerald',
    metrics: ['Vertical Loop & a_net (2.10.A)', 'Banked & Conical FBD (2.10.A.2)', 'Kepler’s 3rd Law Orbits (2.10.B)'],
  },
  kinetic31: {
    id: 'mech-kinetic-energy-3-1',
    course: 'mechanics',
    code: '3.1',
    title: 'Translational Kinetic Energy Lab',
    subtitle: 'Quadratic Speed Scaling K = ½mv², Scalar Direction Invariance & Reference Frames',
    unit: 'Unit 3 · Work, Energy, and Power (3.1 Translational Kinetic Energy)',
    equation: 'K = ½ m v² · K_obs = ½ m |v_rel|²',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 3.1: investigate linear mass and quadratic speed scaling K = ½mv² (3.1.A.1), verify scalar non-negativity and direction invariance across 2D trajectories and opposite-moving systems (3.1.A.2), compare kinetic energy measured by different inertial observers (3.1.A.3), and practice Skills 1.C, 2.C, 3.B, and 3.C.',
    status: 'live',
    simulationMode: 'kinetic31',
    accentColor: 'emerald',
    metrics: ['Mass & v² Scaling Towers', 'Scalar 2D & 2-Puck System', 'Observer Frames & 1.C–3.C'],
  },
  work32: {
    id: 'mech-work-3-2',
    course: 'mechanics',
    code: '3.2',
    title: 'Work & Energy Transfer Lab',
    subtitle: 'Dot Product W = Fd cosθ, Variable Integral ∫F·dr & Conservative vs Friction Paths',
    unit: 'Unit 3 · Work, Energy, and Power (3.2 Work)',
    equation: 'W = ∫ F(r) · dr · ΔK = ∑ W_i',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 3.2: explore scalar work via dot product W = Fd cosθ and the work–energy theorem ΔK = ΣW_i, integrate variable forces via signed area under F∥(x), compare path-independent conservative gravity against path-dependent friction on open and closed loops, and verify zero work by perpendicular centripetal forces.',
    status: 'live',
    simulationMode: 'work32',
    accentColor: 'emerald',
    metrics: ['Dot Product & ΔK = ΣW_i', '3D Signed Area ∫F∥(x) dx', 'Conservative vs Friction Paths'],
  },
  potential33: {
    id: 'mech-potential-3-3',
    course: 'mechanics',
    code: '3.3',
    title: 'Potential Energy Lab',
    subtitle: 'U(x) Wells & F_x = −dU/dx, Reference Zero Invariance, Elastic U_s, Universal −GMm/r & 3-Body Pairs',
    unit: 'Unit 3 · Work, Energy, and Power (3.3 Potential Energy)',
    equation: 'ΔU = −∫ F_cf · dr · F_x = −dU/dx',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 3.3: probe 1D potential energy curves where F_x = −dU/dx and test stable minima vs unstable maxima with live nudges, shift the observer U_g = 0 datum plane while proving ΔU_g = mgΔy invariance alongside ideal springs U_s = ½k(Δx)², compare universal U_g = −GMm/r against near-surface mgh, and sum pairwise potential energies across 3-body gravitational systems.',
    status: 'live',
    simulationMode: 'potential33',
    accentColor: 'emerald',
    metrics: ['U(x) Slope & Equilibrium Nudge', 'Datum Shift & ½k(Δx)² Lab', 'Universal −GMm/r & 3-Body Pairs'],
  },
  conservation34: {
    id: 'mech-conservation-3-4',
    course: 'mechanics',
    code: '3.4',
    title: 'Conservation of Energy Lab',
    subtitle: 'Mechanical Conservation, Spring-Ramp Exchange, System Boundaries & Thermal/Sound Dissipation',
    unit: 'Unit 3 · Work, Energy, and Power (3.4 Conservation of Energy)',
    equation: 'E_mech = K + U · ΔE_sys = W_ext',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 3.4: investigate mechanical energy conservation and thermal dissipation on a curved coaster track (3.4.B & 3.4.C), trace reversible 3-way U_s → K → U_g exchange in a spring-block-ramp system (3.4.A.2), dynamically switch system boundaries between {Block Only}, {Block+Earth}, and {Block+Earth+Ramp} to audit ΔE_sys = W_ext (3.4.A.1 & 3.4.C.3), and test a peg pendulum with thermal and acoustic damping.',
    status: 'live',
    simulationMode: 'conservation34',
    accentColor: 'emerald',
    metrics: ['Coaster K + U_g + E_th Lab', 'Dynamic 3D System Boundary Box', 'Pendulum Peg & Skills 1.B–3.B'],
  },
  power35: {
    id: 'mech-power-3-5',
    course: 'mechanics',
    code: '3.5',
    title: 'Power Workbench',
    subtitle: 'Average & Instantaneous Power, Parallel Force-Velocity Dot Product & dW/dt Rate Analysis',
    unit: 'Unit 3 · Work, Energy, and Power (3.5 Power)',
    equation: 'P_avg = W/Δt · P_inst = dW/dt = Fv cosθ',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 3.5: race dual cargo winches to contrast identical work against average and peak power, sweep pull angle θ to test P_inst = Fv cosθ across positive, zero, and braking regimes, inspect live dW/dt tangent slopes and ∫P dt integrals across three drive profiles, and analyze cubic aerodynamic drag power scaling on a highway grade.',
    status: 'live',
    simulationMode: 'power35',
    accentColor: 'emerald',
    metrics: ['Dual Winch Lift Race', 'P = Fv cosθ Angle Sweep', 'dW/dt Calculus & Hill Cruise'],
  },
  momentum41: {
    id: 'mech-linear-momentum-4-1',
    course: 'mechanics',
    code: '4.1',
    title: 'Linear Momentum Workbench',
    subtitle: 'Vector Definition p = mv, Collision Force Thresholds, Object Model & Internal Explosions',
    unit: 'Unit 4 · Linear Momentum (4.1 Linear Momentum)',
    equation: 'p = mv · p_sys = Σ m_i v_i',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 4.1: verify vector momentum alignment p = mv across 1-body and 2-body systems, test the collision model threshold |F_int| ≫ |F_ext| against external drift, prove why the point-mass object model predicts identical initial and final states, and trigger internal spring-latch explosions while tracking constant center-of-mass motion.',
    status: 'live',
    simulationMode: 'momentum41',
    accentColor: 'emerald',
    metrics: ['2D Vector Air Table (p = mv)', 'Collision |F_int| ≫ |F_ext| Audit', 'Object Model & Explosion Recoil'],
  },
  impulse42: {
    id: 'mech-impulse-momentum-4-2',
    course: 'mechanics',
    code: '4.2',
    title: 'Change in Momentum & Impulse Lab',
    subtitle: 'Force–Time Area ∫F dt, Momentum Slope dp/dt, 2D Vector Δp & Variable Mass (dm/dt)v',
    unit: 'Unit 4 · Linear Momentum (4.2 Change in Momentum and Impulse)',
    equation: 'J = ∫ F_net(t) dt = Δp · F_net = dp/dt',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 4.2: integrate signed force-time areas across constant, triangular, sinusoidal, and biphasic pulses (4.2.A.2 & 4.2.A.4), inspect live p(t) tangent slopes F_net = dp/dt (4.2.A.1 & 4.2.A.5), construct 2D vector triangles J = p_f − p_0 aligned with F_net (4.2.A.3), compare cushioned versus rigid impacts, and model variable-mass constant-velocity systems F_net = (dm/dt)v (4.2.B.2.iii).',
    status: 'live',
    simulationMode: 'impulse42',
    accentColor: 'emerald',
    metrics: ['∫F(t)dt Area & dp/dt Slope', '2D Vector Δp & Cushioning', 'Variable Mass F = (dm/dt)v'],
  },
  conservation43: {
    id: 'mech-conservation-momentum-4-3',
    course: 'mechanics',
    code: '4.3',
    title: 'Conservation of Linear Momentum Lab',
    subtitle: 'Center-of-Mass Invariance v_cm, System Boundaries, Explosions & 2D/3D Collisions',
    unit: 'Unit 4 · Linear Momentum (4.3 Conservation of Linear Momentum)',
    equation: 'v_cm = Σp_i / Σm_i · Σp_i = Σp_f',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 4.3: track invariant center-of-mass velocity v_cm across 1D elastic and inelastic collisions (4.3.A.1 & 4.3.A.3.i), switch system boundaries dynamically between {Cart 1 Only}, {Cart 2 Only}, {Cart 1 + 2}, and {Carts + Environment} to verify LO 4.3.B momentum transfer, trigger 1D/2D explosions where ΔK > 0 while Δp = 0, and analyze 2D glancing collisions alongside the 3D qualitative boundary.',
    status: 'live',
    simulationMode: 'conservation43',
    accentColor: 'emerald',
    metrics: ['1D Collisions & COM Beacon', 'Dynamic System Boundary 4.3.B', 'Explosions & 2D/3D Boundary'],
  },
  collisions44: {
    id: 'mech-elastic-inelastic-4-4',
    course: 'mechanics',
    code: '4.4',
    title: 'Elastic and Inelastic Collisions Lab',
    subtitle: 'Kinetic Energy Audit, Nonconservative Loss ΔE_nc, Sticky Couplers & Ballistic Pendulum',
    unit: 'Unit 4 · Linear Momentum (4.4 Elastic and Inelastic Collisions)',
    equation: 'K_sys,i = K_sys,f · K_sys,f < K_sys,i (ΔE_nc > 0)',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 4.4: verify total kinetic energy conservation during elastic spring collisions while individual K₁ and K₂ transfer, sweep restitution e from 1 to 0 to track nonconservative thermal and deformation dissipation, latch carts or fire a ballistic pendulum in perfectly inelastic capture, and classify mystery experimental trials using quantitative K_i vs K_f evidence.',
    status: 'live',
    simulationMode: 'collisions44',
    accentColor: 'emerald',
    metrics: ['Elastic K_sys Audit & Exchange', 'Restitution e & ΔE_nc Heat Towers', 'Ballistic Pendulum & Classifier'],
  },
  rotkin51: {
    id: 'mech-rotational-kinematics-5-1',
    course: 'mechanics',
    code: '5.1',
    title: 'Rotational Kinematics Workbench',
    subtitle: 'Angular Δθ, ω, α · CW/CCW Conventions · 1D Analogy · Calculus Curves & Orbital Model',
    unit: 'Unit 5 · Torque and Rotational Dynamics (5.1 Rotational Kinematics)',
    equation: 'ω = dθ/dt · α = dω/dt · Δθ = ω₀t + ½αt²',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 5.1: measure angular displacement Δθ in radians on a precision flywheel, compare opposing linear velocities of rigid-body points sharing ω, switch between CCW+ and CW+ sign conventions, synchronize constant-α rotation with 1D linear motion, analyze non-constant α(t) via synchronized θ–ω–α graphs, and test the Earth–Sun center-of-mass object model.',
    status: 'live',
    simulationMode: 'rotkin51',
    accentColor: 'emerald',
    metrics: ['Rigid Flywheel & CW/CCW Sign Toggle', '1D Analogy & Calculus θ–ω–α Suite', 'Earth–Sun Object Model Lab'],
  },
  linrot52: {
    id: 'mech-linear-rotational-5-2',
    course: 'mechanics',
    code: '5.2',
    title: 'Connecting Linear and Rotational Motion',
    subtitle: 'Arc Ribbon Δs = rΔθ · Rigid Multi-Radius Probes · a_T & a_c Decomposition · Belt Pulleys',
    unit: 'Unit 5 · Torque and Rotational Dynamics (5.2 Connecting Linear and Rotational Motion)',
    equation: 'Δs = rΔθ · v = rω · a_T = rα',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 5.2: unroll rim arc length Δs = rΔθ onto a linear track, compare inner and outer rigid-body probes sharing ω and α, decompose orthogonal tangential (a_T = rα) and centripetal (a_c = rω²) accelerations, and couple unequal pulleys via a non-slipping belt.',
    status: 'live',
    simulationMode: 'linrot52',
    accentColor: 'emerald',
    metrics: ['Arc Unroller Δs = rΔθ', 'Rigid Multi-Radius v = rω', 'Belt-Coupled Pulley Drive'],
  },
  torque53: {
    id: 'mech-torque-5-3',
    course: 'mechanics',
    code: '5.3',
    title: 'Torque',
    subtitle: 'Perpendicular Force & Lever Arm · Rigid Force Diagrams · 3D Cross Product & RHR · Balance Lab',
    unit: 'Unit 5 · Torque and Rotational Dynamics (5.3 Torque)',
    equation: 'τ = r × F · τ = rF sin θ = r_⊥ F',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 5.3: compare perpendicular force components F_⊥ and lever arms r_⊥ on a calibrated wrench, construct extended rigid-body force diagrams contrasted against point-mass FBDs, explore 3D cross products τ = r × F with the right-hand rule, and balance pivoted beams.',
    status: 'live',
    simulationMode: 'torque53',
    accentColor: 'emerald',
    metrics: ['Wrench & Lever Arm r_⊥', 'Rigid Force Diagram vs FBD', '3D Cross Product & RHR'],
  },
  inertia54: {
    id: 'mech-inertia-5-4',
    course: 'mechanics',
    code: '5.4',
    title: 'Rotational Inertia',
    subtitle: 'Discrete Σmr² · Thin Rod ∫r²dm · Coaxial Disk, Hoop & Annulus · Parallel Axis I_cm + Md²',
    unit: 'Unit 5 · Torque and Rotational Dynamics (5.4 Rotational Inertia)',
    equation: "I = ∫ r² dm · I_tot = Σ mᵢrᵢ² · I' = I_cm + Md²",
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 5.4: sum discrete point-mass rotational inertias I = Σmr², integrate uniform and nonuniform thin rods about arbitrary perpendicular axes, race equal-mass hoops, solid disks, and coaxial annular rings, and verify the parallel axis theorem minimum at the center of mass.',
    status: 'live',
    simulationMode: 'inertia54',
    accentColor: 'emerald',
    metrics: ['Discrete Σmr² & Spin Test', 'Thin Rod & Annulus ∫r²dm', 'Parallel Axis I_cm + Md²'],
  },
  roteq55: {
    id: 'mech-roteq-5-5',
    course: 'mechanics',
    code: '5.5',
    title: 'Rotational Equilibrium and Newton’s First Law in Rotational Form',
    subtitle: '2×2 Equilibrium Matrix · Constant-ω Flywheel · Dual-Support Beam · Cantilever Cable Strut',
    unit: 'Unit 5 · Torque and Rotational Dynamics (5.5 Rotational Equilibrium)',
    equation: 'Στᵢ = 0 · ω = const ⇔ α = 0',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 5.5: distinguish rotational equilibrium from translational equilibrium across all four force-torque quadrants, verify Newton’s first law in rotational form (constant angular velocity when Στ = 0), test pivot-independent dual-support beams, and balance wall-hinged cantilever struts.',
    status: 'live',
    simulationMode: 'roteq55',
    accentColor: 'emerald',
    metrics: ['2×2 Eq. Matrix (ΣF vs Στ)', 'Constant-ω 1st Law Lab', 'Beam & Cantilever Balance'],
  },
  rotdyn56: {
    id: 'mech-rotdyn-5-6',
    course: 'mechanics',
    code: '5.6',
    title: 'Newton’s Second Law in Rotational Form',
    subtitle: 'α = Στ/I Rotor Lab · Massive Pulley Atwood · Rolling Incline Race · Pivoted Falling Rod',
    unit: 'Unit 5 · Torque and Rotational Dynamics (5.6 Newton’s Second Law in Rotational Form)',
    equation: 'α_sys = Στ / I_sys = τ_net / I_sys',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 5.6: verify how angular acceleration scales directly with net torque and inversely with rotational inertia, solve coupled linear and rotational dynamics in massive Atwood pulleys and rolling inclines, and measure tip accelerations exceeding g on hinged falling rods.',
    status: 'live',
    simulationMode: 'rotdyn56',
    accentColor: 'emerald',
    metrics: ['α = Στ/I Torque-Inertia Lab', 'Massive Pulley Atwood (T₂≠T₁)', 'Rolling Incline & Hinged Rod'],
  },
  rotke61: {
    id: 'mech-rotke-6-1',
    course: 'mechanics',
    code: '6.1',
    title: 'Rotational Kinetic Energy',
    subtitle: 'Stationary-CM Rotor Elements · Fixed-Axis Equivalence · Rolling K_tr + K_rot Split · Scalar Comparison',
    unit: 'Unit 6 · Energy and Momentum of Rotating Systems (6.1 Rotational Kinetic Energy)',
    equation: 'K_rot = ½Iω² · K_tot = ½Mv_cm² + ½I_cmω²',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 6.1: prove why spinning rotors store scalar K_rot = ½Iω² while their center of mass stays at rest, verify fixed-axis translational equivalence ½(mr²)ω² ≡ ½mv², partition rolling energy across shapes, and compare opposite-spin scalar addition.',
    status: 'live',
    simulationMode: 'rotke61',
    accentColor: 'emerald',
    metrics: ['Stationary-CM Mass Elements', 'Fixed-Axis ½Iω² ≡ ½mv²', 'Rolling Energy Split & Scalar Sum'],
  },
  torquework62: {
    id: 'mech-torquework-6-2',
    course: 'mechanics',
    code: '6.2',
    title: 'Torque and Work',
    subtitle: 'Energy Transfer W = τΔθ · Variable ∫τ dθ Integral · Collection of Torques · Signed Area Graph Lab',
    unit: 'Unit 6 · Energy and Momentum of Rotating Systems (6.2 Torque and Work)',
    equation: 'W = ∫ τ dθ · W_net = ΔK_rot',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 6.2: explore how torque transfers energy into or out of a rigid system over an angular displacement, evaluate variable-torque integrals W = ∫ τ dθ with live Riemann sums, compare net work from a collection of torques, and interpret signed areas under τ(θ) curves.',
    status: 'live',
    simulationMode: 'torquework62',
    accentColor: 'emerald',
    metrics: ['Energy Transfer (+W / −W / Δθ=0)', 'Variable ∫τ dθ & Riemann Sums', 'Collection ΣWᵢ & Signed Area Lab'],
  },
  angmom63: {
    id: 'mech-angmom-6-3',
    course: 'mechanics',
    code: '6.3',
    title: 'Angular Momentum and Angular Impulse',
    subtitle: 'Rigid L = Iω & Axis Shift · Straight-Line r × p · Impulse ΔL = ∫ τ dt · Slope & Area Comparison',
    unit: 'Unit 6 · Energy and Momentum of Rotating Systems (6.3 Angular Momentum and Angular Impulse)',
    equation: 'L = Iω = r × p · ΔL = ∫ τ dt',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 6.3: explore rigid-system angular momentum L = Iω across shifted axes, verify constant straight-line particle L = r × p = r_⊥mv, integrate torque-time graphs for angular impulse ΔL = ∫ τ dt, and connect net torque to the slope dL/dt.',
    status: 'live',
    simulationMode: 'angmom63',
    accentColor: 'emerald',
    metrics: ['Rigid L = Iω & Parallel-Axis Shift', 'Straight-Line Particle L = r × p', 'Impulse Area ∫τ dt & Slope dL/dt'],
  },
  angcons64: {
    id: 'mech-angcons-6-4',
    course: 'mechanics',
    code: '6.4',
    title: 'Conservation of Angular Momentum',
    subtitle: 'Nonrigid I₀ω₀ = I_fω_f · Coaxial Clutch J₂→₁ = −J₁→₂ · Dart–Rod Collisions · System Boundary Lab',
    unit: 'Unit 6 · Energy and Momentum of Rotating Systems (6.4 Conservation of Angular Momentum)',
    equation: '∑L_i = ∑L_f · I₀ω₀ = I_fω_f · J₂→₁ = −J₁→₂',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 6.4: slide masses radially on an isolated rotor to conserve L while changing ω and K_rot, verify equal-and-opposite Newton-third-law angular impulses in coaxial clutch drops, analyze pinned versus free dart-rod collisions, and test how system boundaries and external torques govern angular momentum transfer.',
    status: 'live',
    simulationMode: 'angcons64',
    accentColor: 'emerald',
    metrics: ['Nonrigid Shape I₀ω₀ = I_fω_f', 'Clutch Drop J₂→₁ = −J₁→₂', 'System Boundary & Dart–Rod Lab'],
  },
  rolling65: {
    id: 'mech-rolling-6-5',
    course: 'mechanics',
    code: '6.5',
    title: 'Rolling',
    subtitle: 'K_tot = K_trans + K_rot · Pure Rolling v_cm = rω · Incline Race · Slipping-to-Rolling Transition',
    unit: 'Unit 6 · Energy and Momentum of Rotating Systems (6.5 Rolling)',
    equation: 'K_tot = K_trans + K_rot · v_cm = rω · a_cm = rα',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 6.5: inspect pure-rolling velocity superposition and cycloid contact motion with zero friction dissipation, race geometries down an incline with static friction limits, track kinetic-friction energy loss during bowling-ball slipping transitions, and determine mystery inertia factors from linearized ramp slopes.',
    status: 'live',
    simulationMode: 'rolling65',
    accentColor: 'emerald',
    metrics: ['K_tot = K_trans + K_rot & Cycloid', 'Incline Race & μ_s Threshold', 'Slipping → Pure Rolling & Mystery c'],
  },
  orbits66: {
    id: 'mech-orbits-6-6',
    course: 'mechanics',
    code: '6.6',
    title: 'Motion of Orbiting Satellites',
    subtitle: 'Circular K = −½U & E = −GMm/(2r) · Elliptical L & E Conservation · Escape Velocity √(2GM/r) · Transfers',
    unit: 'Unit 6 · Energy and Momentum of Rotating Systems (6.6 Motion of Orbiting Satellites)',
    equation: 'U_g = −GMm/r · E_tot = −GMm/(2r) · v_esc = √(2GM/r)',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 6.6: verify circular orbital energy ratios K = −½U and E_total = ½U, watch elliptical orbits conserve L and E while swapping K and U with Kepler area sweeps, test bound versus parabolic and hyperbolic escape velocities, and resolve the Hohmann orbit-raising speed paradox.',
    status: 'live',
    simulationMode: 'orbits66',
    accentColor: 'emerald',
    metrics: ['Circular K = −½U & E = ½U', 'Elliptical Kepler Conservation', 'Escape v_esc = √(2GM/r) & Transfers'],
  },
  shm71: {
    id: 'mech-shm-7-1',
    course: 'mechanics',
    code: '7.1',
    title: 'Defining Simple Harmonic Motion (SHM)',
    subtitle: 'Periodic vs. SHM Force Laws · Net-Force-Zero Equilibrium · Opposite Restoring Vectors · Physical Diagnostics',
    unit: 'Unit 7 · Oscillations (7.1 Defining Simple Harmonic Motion)',
    equation: 'F_x = −k Δx · ΣF = 0 at x_eq',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 7.1: compare linear SHM against non-SHM periodic force laws, verify shifted net-force-zero equilibrium under gravity or bias forces, inspect opposing displacement-force vectors at cycle landmarks, and test pendulums, buoyant cylinders, and unstable equilibria.',
    status: 'live',
    simulationMode: 'shm71',
    accentColor: 'emerald',
    metrics: ['Periodic vs. Linear SHM (F = −kΔx)', 'Shifted Eq (ΣF = 0) & FBD', 'Pendulum, Buoyancy & Hill Stability'],
  },
  shm72: {
    id: 'mech-shm-7-2',
    course: 'mechanics',
    code: '7.2',
    title: 'Frequency and Period of SHM',
    subtitle: 'Reference Circle ω–T–f · Spring T_s = 2π√(m/k) · Pendulum T_p = 2π√(l/g) · Planetary Gravity Race',
    unit: 'Unit 7 · Oscillations (7.2 Frequency and Period of SHM)',
    equation: 'T = 2π/ω = 1/f · T_s = 2π√(m/k) · T_p = 2π√(l/g)',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 7.2: link angular frequency ω to period T and frequency f on a synchronized reference circle, test spring-mass and small-angle simple pendulum period formulas with side-by-side comparators, verify amplitude and bob-mass invariance, and teleport matched oscillators across planetary gravities.',
    status: 'live',
    simulationMode: 'shm72',
    accentColor: 'emerald',
    metrics: ['Reference Circle T = 2π/ω = 1/f', 'Spring T_s = 2π√(m/k) & Scaling', 'Pendulum T_p = 2π√(l/g) & Planets'],
  },
  shm73: {
    id: 'mech-shm-7-3',
    course: 'mechanics',
    code: '7.3',
    title: 'Representing and Analyzing SHM',
    subtitle: 'x, v, a Extrema & Zeros · ODE d²x/dt² = −ω²x · Amplitude Invariance · Sinusoidal Resonance',
    unit: 'Unit 7 · Oscillations (7.3 Representing and Analyzing SHM)',
    equation: 'x = A cos(ωt + φ) · a = −ω²x · v_max = Aω · a_max = Aω²',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 7.3: inspect synchronized x(t), v(t), and a(t) extrema and zeros across cycle landmarks, verify the second-order SHM differential equation d²x/dt² = −ω²x and phase-space ellipse, compare twin oscillators to confirm period invariance under amplitude changes, and drive sinusoidal resonance near f_0.',
    status: 'live',
    simulationMode: 'shm73',
    accentColor: 'emerald',
    metrics: ['x(t), v(t), a(t) Extrema & Zeros', 'ODE d²x/dt² = −ω²x & Phase Ellipse', 'Amplitude Invariance & Resonance'],
  },
  shm74: {
    id: 'mech-shm-7-4',
    course: 'mechanics',
    code: '7.4',
    title: 'Energy of Simple Harmonic Oscillators',
    subtitle: 'E_total = U + K = ½kA² · 3D Energy Well & Pillars · Quadratic Amplitude Scaling · Mass-Drop Collisions',
    unit: 'Unit 7 · Oscillations (7.4 Energy of Simple Harmonic Oscillators)',
    equation: 'E_total = U + K · E_total = ½kA²',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 7.4: visualize constant total mechanical energy E_total = U + K = ½kA² across 3D parabolic energy wells and stacked pillars, test quadratic amplitude scaling versus mass invariance, compare horizontal springs, vertical springs, and pendulums, and investigate turning-point versus equilibrium mass-drop collisions.',
    status: 'live',
    simulationMode: 'shm74',
    accentColor: 'emerald',
    metrics: ['3D Energy Well & U + K ≡ E_total', 'Quadratic E ∝ kA² Scaling Lab', 'Vertical, Pendulum & Mass-Drop FRQ'],
  },
  shm75: {
    id: 'mech-shm-7-5',
    course: 'mechanics',
    code: '7.5',
    title: 'Simple and Physical Pendulums',
    subtitle: 'T_phys = 2π√(I/(mgd)) · Parallel-Axis d_min · Simple Special Case · Horizontal Torsion Wire Iα = −kΔθ',
    unit: 'Unit 7 · Oscillations (7.5 Simple and Physical Pendulums)',
    equation: 'T_phys = 2π√(I/(mgd)) · T_p = 2π√(ℓ/g) · Iα = −kΔθ',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 7.5: pivot rods, disks, hoops, and spheres to verify T_phys = 2π√(I/(mgd)) and find the minimum-period axis d_min, race rigid pendulums against simple pendulums across small and large angles, twist gravity-independent torsion rotors (Iα = −kΔθ), and design linearized T² experiments.',
    status: 'live',
    simulationMode: 'shm75',
    accentColor: 'emerald',
    metrics: ['Physical T_phys = 2π√(I/(mgd))', 'Simple Limit & Torsion Iα = −kΔθ', 'Linearized T² Experimental Lab'],
  },
  coulomb: {
    id: 'model-coulomb-force',
    course: 'em',
    code: '8.1',
    title: 'Electric Charge & Coulomb Force Workbench',
    subtitle: 'Inverse-Square Dynamics, Permittivity & Gravitational Comparison',
    unit: 'Unit 8 · Electric Charges, Fields, and Gauss’s Law (8.1 Electric Charge & Electric Force)',
    equation: '|F_E| = 1/(4πε) · |q₁q₂|/r² · F_G = G m₁m₂/r²',
    description:
      'Comprehensive AP Physics C Topic 8.1 investigation of Coulomb’s law, multi-charge vector superposition (up to 4 charges), dielectric medium permittivity (ε = κε₀), and direct quantitative comparison with gravitational force (F_E vs F_G).',
    status: 'live',
    simulationMode: 'coulomb',
    accentColor: 'cyan',
    metrics: ['Coulomb & Gravity Dual Solver', 'Dielectric Permittivity Slider', '4-Body Vector Superposition'],
  },
  charging82: {
    id: 'em-charging-8-2',
    course: 'em',
    code: '8.2',
    title: 'Conservation of Electric Charge & Charging Lab',
    subtitle: 'Friction, Contact Conduction, Neutral Polarization & Earth Grounding',
    unit: 'Unit 8 · Electric Charges, Fields, and Gauss’s Law (8.2 Conservation of Electric Charge)',
    equation: '∑ Q_i = ∑ Q_f · Q = (N_p - N_e)e',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 8.2: investigate electron transfer during triboelectric friction and conductor contact (8.2.A.1.i), induce polarization in neutral conductors and insulators (8.2.A.1.ii–iii), and execute 4-step Earth grounding induction (8.2.A.3) with live charge bar charts.',
    status: 'live',
    simulationMode: 'charging82',
    accentColor: 'sky',
    metrics: ['Friction & Contact Electron Flow', 'Neutral Polarization & Induction', '4-Step Earth Grounding Lab'],
  },
  field: {
    id: 'model-field',
    course: 'em',
    code: '8.3',
    title: 'Electrostatic Field & Lorentz Dynamics',
    subtitle: '3D Vector Calculus & Invariant RK4 Trajectory Engine',
    unit: 'Unit 8 · Electric Charges, Fields, and Gauss’s Law (8.3 Electric Fields)',
    equation: 'F = q(E + v × B)',
    description:
      'Deploy point charges across a 60×60m Cartesian plane, inspect 3D electric field vectors and equipotential slices, and release zero-initial-velocity test particles governed by fixed-step 4th-order Runge-Kutta integration.',
    status: 'live',
    simulationMode: 'field',
    accentColor: 'sky',
    metrics: ['60×60m Cartesian Grid', 'Fixed-dt RK4 Integrator', 'Equipotential Slicing'],
  },
  distributions84: {
    id: 'em-distributions-8-4',
    course: 'em',
    code: '8.4',
    title: 'Electric Fields of Charge Distributions Lab',
    subtitle: 'Calculus Integration ∫(dq/r²)r̂, Symmetry Cancellation & All 5 AP Geometries',
    unit: 'Unit 8 · Electric Charges, Fields, and Gauss’s Law (8.4 Electric Fields of Charge Distributions)',
    equation: 'E = (1/4πε₀) ∫ (dq / r²) r̂',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 8.4: integrate continuous charge distributions across all five boundary-statement geometries (thin ring, circular arc, finite line bisector, finite line collinear, infinite wire), inspect symmetry twin cancellation dE⊥ + dE′⊥ = 0, and compare N-segment Riemann sums against closed-form calculus results.',
    status: 'live',
    simulationMode: 'distributions84',
    accentColor: 'sky',
    metrics: ['All 5 AP Calculus Geometries', 'Symmetry Twin dE⊥ Proof', 'Exact ∫ vs Riemann Sum'],
  },
  flux85: {
    id: 'em-flux-8-5',
    course: 'em',
    code: '8.5',
    title: 'Electric Flux & Surface Integral Lab',
    subtitle: 'Dot Product Φ_E = E·A = EA cosθ, Outward Area Normals & Surface Integrals ∫E·dA',
    unit: 'Unit 8 · Electric Charges, Fields, and Gauss’s Law (8.5 Electric Flux)',
    equation: 'Φ_E = ∫ E · dA',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 8.5: explore flux through tilted open surfaces (Φ_E = E·A = EA cosθ), integrate spatially varying electric fields with discrete N×N patch Riemann sums ∫E·dA, audit all 6 outward-normal faces of a closed cube, and compare closed curved surfaces in uniform vs. radial point-charge fields.',
    status: 'live',
    simulationMode: 'flux85',
    accentColor: 'sky',
    metrics: ['Dot Product Φ_E = EA cosθ', 'N×N Surface Integral ∫E·dA', '6-Face Closed Surface Audit'],
  },
  gauss86: {
    id: 'em-gauss-8-6',
    course: 'em',
    code: '8.6',
    title: 'Gauss’s Law & Symmetry Lab',
    subtitle: 'Maxwell’s 1st Equation, Size Invariance & Spherical/Cylindrical/Planar Symmetry',
    unit: 'Unit 8 · Electric Charges, Fields, and Gauss’s Law (8.6 Gauss’s Law)',
    equation: '∮ E · dA = q_enc / ε₀',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 8.6: test Gaussian surface size invariance and external charge cancellation (8.6.A.1–8.6.A.3), integrate nonuniform charge densities ∫ρ(r)dV (8.6.A.5), and derive electric fields across point, spherical, cylindrical, and planar symmetry geometries (8.6.A.4 & Boundary Statement).',
    status: 'live',
    simulationMode: 'gauss86',
    accentColor: 'sky',
    metrics: ['Size-Invariance & External q', '∫ρ(r)dV Radial Integrals', 'Spherical · Cylindrical · Planar'],
  },
  potential91: {
    id: 'em-potential-energy-9-1',
    course: 'em',
    code: '9.1',
    title: 'Electric Potential Energy',
    subtitle: 'Work from Infinity, Signed Two-Charge Wells & Pairwise Multi-Charge Sums',
    unit: 'Unit 9 · Electric Potential (9.1 Electric Potential Energy)',
    equation: 'U_E = (1 / 4πε₀) q₁q₂ / r · U_sys = ∑ k q_i q_j / r_ij',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 9.1: assemble charges from infinity to equate external work with electric potential energy, compare repulsive hills and attractive wells upon release, sum pairwise interactions across triangle, line, and square arrays, and analyze 3-charge axis landscapes.',
    status: 'live',
    simulationMode: 'potential91',
    accentColor: 'cyan',
    metrics: ['Work from ∞ (W_ext = U_E)', 'Signed 2-Charge U_E(r) Well', 'Pairwise Sum ∑ k q_i q_j / r_ij'],
  },
  potential92: {
    id: 'em-electric-potential-9-2',
    course: 'em',
    code: '9.2',
    title: 'Electric Potential',
    subtitle: 'Scalar Superposition, Continuous Integrals, E = −dV/dx & Path Independence',
    unit: 'Unit 9 · Electric Potential (9.2 Electric Potential)',
    equation: 'V = (1 / 4πε₀) ∫ dq / r · E_x = −dV/dx',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 9.2: sculpt scalar potential surfaces and perpendicular equipotential isolines, integrate rings, arcs, finite rods, and infinite wires, extract electric field from voltage gradients and battery plates, and verify path independence of ΔV = −∫ E · dr.',
    status: 'live',
    simulationMode: 'potential92',
    accentColor: 'sky',
    metrics: ['Scalar V & Isolines (E ⊥ iso)', '5 Continuous ∫ dq/r Geometries', 'Gradient E_x = −dV/dx & −∫ E·dr'],
  },
  energy93: {
    id: 'em-conservation-electric-energy-9-3',
    course: 'em',
    code: '9.3',
    title: 'Conservation of Electric Energy',
    subtitle: 'Parallel-Plate Accelerator, Particle Races, Closest Approach & Turning Points',
    unit: 'Unit 9 · Electric Potential (9.3 Conservation of Electric Energy)',
    equation: 'ΔU_E = q ΔV · ΔK + ΔU_E = 0',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 9.3: verify ΔU_E = qΔV and ΔK + ΔU_E = 0 in accelerating and braking plates, race protons against alpha particles across identical ΔV, measure Coulomb closest-approach turning radii, and flip charge sign to invert potential landscapes.',
    status: 'live',
    simulationMode: 'energy93',
    accentColor: 'sky',
    metrics: ['ΔU_E = qΔV & ΔK = −qΔV', 'Proton vs. Alpha Race (2.C/2.D)', 'Coulomb r_min & Lab Designer'],
  },
  conductors101: {
    id: 'em-conductors-10-1',
    course: 'em',
    code: '10.1',
    title: 'Electrostatics with Conductors',
    subtitle: 'Surface Equilibrium, Curvature Charge Concentration, Polarization & Faraday Shielding',
    unit: 'Unit 10 · Conductors and Capacitors (10.1 Electrostatics with Conductors)',
    equation: 'E_in = 0 · E_⊥ = σ / ε₀ · V = const',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 10.1: watch excess charges relax to the outer surface with E_in = 0 and constant equipotential V, compare charge density at sharp points and across wired spheres, visualize external-field polarization cancellation E_ext + E_ind = 0, and test Faraday cage electrostatic shielding.',
    status: 'live',
    simulationMode: 'conductors101',
    accentColor: 'sky',
    metrics: ['Surface Equilibrium & E_in=0', 'Sharp Points & Wired Spheres', 'Polarization & Faraday Shield'],
  },
  redistribution102: {
    id: 'em-redistribution-10-2',
    course: 'em',
    code: '10.2',
    title: 'Redistribution of Charge Between Conductors',
    subtitle: 'Contact Equipotential, 3-Sphere Touching Chains, Grounding Induction & Concentric Shells',
    unit: 'Unit 10 · Conductors and Capacitors (10.2 Redistribution of Charge Between Conductors)',
    equation: 'V₁ = V₂ · Q₁/R₁ = Q₂/R₂ · V_ground = 0',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 10.2: equalize electric potential between touching spheres of arbitrary radii, run sequential three-sphere contact chains, induce net charge with an external field and Earth ground (V = 0), and switch concentric shells between isolated, wired, and grounded states.',
    status: 'live',
    simulationMode: 'redistribution102',
    accentColor: 'sky',
    metrics: ['Equipotential V₁ = V₂', '3-Sphere Contact Chains', 'Grounding & Induction Lab'],
  },
  capacitors103: {
    id: 'em-capacitors-10-3',
    course: 'em',
    code: '10.3',
    title: 'Capacitors',
    subtitle: 'Parallel-Plate Capacitance, Uniform-Field Deflection, Stored Energy & Coaxial/Spherical Geometries',
    unit: 'Unit 10 · Conductors and Capacitors (10.3 Capacitors)',
    equation: 'C = κε₀A/d · E = Q/(ε₀A) · U_C = ½QΔV',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 10.3: investigate how plate area, separation, and dielectrics determine C = κε₀A/d, launch charged particles through uniform electric fields in parabolic paths, compare battery versus isolated energy work, and contrast parallel-plate, coaxial cylindrical, and concentric spherical capacitors.',
    status: 'live',
    simulationMode: 'capacitors103',
    accentColor: 'sky',
    metrics: ['C = κε₀A/d & Uniform E', 'Parabolic Plate Deflection', 'Parallel, Coaxial & Spherical'],
  },
  dielectrics104: {
    id: 'em-dielectrics-10-4',
    course: 'em',
    code: '10.4',
    title: 'Dielectrics',
    subtitle: 'Bound Dipole Polarization, Opposing Induced Field, Isolated vs. Battery Constraints & Unknown κ Lab',
    unit: 'Unit 10 · Conductors and Capacitors (10.4 Dielectrics)',
    equation: 'κ = ε/ε₀ · κ = E₀/E · C = κC₀',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 10.4: visualize bound molecular dipole polarization versus conductor free charges, inspect the opposing induced electric field E_ind, compare isolated versus battery-connected dielectric insertion, measure partial-slab pull-in forces, and extract an unknown dielectric constant κ from experimental slope data.',
    status: 'live',
    simulationMode: 'dielectrics104',
    accentColor: 'sky',
    metrics: ['Bound Dipoles & E_ind ↑', 'Isolated vs. Battery (C = κC₀)', 'Unknown κ Experimental Lab'],
  },
  current111: {
    id: 'em-current-11-1',
    course: 'em',
    code: '11.1',
    title: 'Electric Current',
    subtitle: 'Microscopic Drift Velocity, I = dq/dt, Nonuniform Current Density ∫J·dA & Scalar Junctions',
    unit: 'Unit 11 · Electric Circuits (11.1 Electric Current)',
    equation: 'I = dq/dt = nqv_dA · E = ρJ',
    description:
      'Interactive 2D/3D workbench for AP Physics C Topic 11.1: visualize microscopic carrier drift and thermal motion at zero emf, differentiate and integrate time-varying charge flow I = dq/dt, compute I_tot = ∫J(r)·dA for radial current density profiles, and prove that current adds as a scalar across angled wire junctions and stepped conductors.',
    status: 'live',
    simulationMode: 'current111',
    accentColor: 'sky',
    metrics: ['Drift v_d vs. Thermal Motion', 'Nonuniform ∫ J(r)·dA', 'Scalar Junction & Series Step'],
  },
  circuits112: {
    id: 'em-circuits-11-2',
    course: 'em',
    code: '11.2',
    title: 'Simple Circuits',
    subtitle: 'Closed, Open & Short Loops, Shared Multi-Loop Elements, Physical Arrangements & CED Symbols',
    unit: 'Unit 11 · Electric Circuits (11.2 Simple Circuits)',
    equation: 'I_open = 0 · ΔV_short = 0 · Conventional I (+ → −)',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 11.2: test closed, open, and short-circuit loops (ΔV = 0), trace shared circuit elements belonging to multiple loops simultaneously, compare series, parallel, combo, and meter-wiring arrangements, and explore all eight official CED schematic symbols with variable diagonal arrows.',
    status: 'live',
    simulationMode: 'circuits112',
    accentColor: 'sky',
    metrics: ['Closed / Open / Short (ΔV = 0)', 'Multi-Loop Shared Elements', 'All 8 CED Symbols & Variable ↗'],
  },
  resistance113: {
    id: 'em-resistance-11-3',
    course: 'em',
    code: '11.3',
    title: "Resistance, Resistivity, and Ohm's Law",
    subtitle: "Geometric R = ρℓ/A, Nonuniform ∫ρ(ℓ)dℓ/A, Ohmic vs. Non-Ohmic I–ΔV Curves & Unknown ρ Lab",
    unit: "Unit 11 · Electric Circuits (11.3 Resistance, Resistivity, and Ohm's Law)",
    equation: 'R = ρℓ/A · R = ∫ρ(ℓ)dℓ/A · I = ΔV/R',
    description:
      "Interactive 2D/3D laboratory for AP Physics C Topic 11.3: scale conductor geometry and temperature-dependent resistivity ρ(T), integrate spatially graded resistivity R = ∫ρ(ℓ)dℓ/A, contrast linear ohmic I vs. ΔV slopes (1/R) with self-heating non-ohmic filaments, and measure unknown alloy resistivity from experimental R vs. ℓ slopes.",
    status: 'live',
    simulationMode: 'resistance113',
    accentColor: 'sky',
    metrics: ['R = ρ(T)ℓ/A & Thermal Lattice', 'Graded Integral ∫ρ(ℓ)dℓ/A', 'Ohmic vs. Non-Ohmic I–ΔV Slope'],
  },
  power114: {
    id: 'em-power-11-4',
    course: 'em',
    code: '11.4',
    title: 'Electric Power',
    subtitle: 'P = IΔV = I²R = ΔV²/R, Series vs. Parallel Bulb Brightness, Motor–Generator Transfer & Max Power',
    unit: 'Unit 11 · Electric Circuits (11.4 Electric Power)',
    equation: 'P = I ΔV · P = I²R = ΔV²/R',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 11.4: test electrical power under constant-voltage vs. constant-current sources, predict lightbulb brightness rankings across series, parallel, and switchable combo circuits, audit mechanical-electrical-thermal energy transfer in a DC motor hoist and falling-mass generator, and locate peak load power at R_L = r.',
    status: 'live',
    simulationMode: 'power114',
    accentColor: 'sky',
    metrics: ['P = IΔV = I²R = ΔV²/R', 'Series vs. Parallel Brightness', 'Motor / Generator & Max Power'],
  },
  compound115: {
    id: 'em-compound-11-5',
    course: 'em',
    code: '11.5',
    title: 'Compound Direct Current Circuits',
    subtitle: 'Series/Parallel R_eq, Stepwise Network Reduction, ΔV_term = ℰ − Ir, Resistive Wires & Meter Loading',
    unit: 'Unit 11 · Electric Circuits (11.5 Compound Direct Current Circuits)',
    equation: 'R_eq,s = ∑R_i · 1/R_eq,p = ∑1/R_i · ΔV_term = ℰ − Ir',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 11.5: prove how parallel paths lower equivalent resistance below the smallest branch, step through 3D reduction of multi-resistor networks, measure battery terminal voltage and wire drop, and test ideal versus nonideal ammeters and voltmeters including miswiring hazards.',
    status: 'live',
    simulationMode: 'compound115',
    accentColor: 'sky',
    metrics: ['Series/Parallel & Stepwise R_eq', 'Nonideal Battery ΔV_term = ℰ − Ir', 'Ideal vs. Nonideal A & V Meters'],
  },
  loop116: {
    id: 'em-loop-11-6',
    course: 'em',
    code: '11.6',
    title: "Kirchhoff's Loop Rule",
    subtitle: 'ΣΔV = 0, ΔU_E = qΔV, 3D Potential Elevation V(s), Opposing EMFs & Multi-Loop Conservation',
    unit: "Unit 11 · Electric Circuits (11.6 Kirchhoff's Loop Rule)",
    equation: '∑ΔV = 0 · ΔU_E = qΔV',
    description:
      "Interactive 2D/3D laboratory for AP Physics C Topic 11.6: visualize electric potential rises and drops as a 3D elevation landscape around closed loops, reverse CW vs. CCW traversal across opposing batteries, trace inner and outer paths of a two-loop circuit, and verify conservation of energy via ΔU_E = qΔV.",
    status: 'live',
    simulationMode: 'loop116',
    accentColor: 'sky',
    metrics: ['3D V(s) Potential Elevation', 'Opposing EMFs & CW/CCW Walk', 'Two-Loop & ΔU_E = qΔV Energy Audit'],
  },
  junction117: {
    id: 'em-junction-11-7',
    course: 'em',
    code: '11.7',
    title: "Kirchhoff's Junction Rule",
    subtitle: 'Σ I_in = Σ I_out, Charge Conservation, 5-Way Node Solver, Current Reversal & Ammeter Lab',
    unit: "Unit 11 · Electric Circuits (11.7 Kirchhoff's Junction Rule)",
    equation: '∑ I_in = ∑ I_out · dQ_node/dt = 0',
    description:
      "Interactive 2D/3D laboratory for AP Physics C Topic 11.7: visualize conservation of electric charge through glowing junction chambers and proportional current-flux conduits, solve unknown currents at a 5-way node, track branch reversal in a two-battery network, and run quantitative series-ammeter trials.",
    status: 'live',
    simulationMode: 'junction117',
    accentColor: 'sky',
    metrics: ['3D Current-Flux Junctions', '5-Way Unknown I_x Solver', 'Two-Battery Reversal & Ammeter Lab'],
  },
  rc118: {
    id: 'em-rc-11-8',
    course: 'em',
    code: '11.8',
    title: 'Resistor-Capacitor (RC) Circuits',
    subtitle: 'Equivalent Capacitance C_eq, τ = R_eq C_eq Transients, ODE Derivation & Multi-Branch Limits',
    unit: 'Unit 11 · Electric Circuits (11.8 Resistor-Capacitor (RC) Circuits)',
    equation: 'ℰ = (dq/dt)R + q/C · τ = R_eq C_eq',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 11.8: compare series, parallel, and mixed capacitor networks, trace exponential charging and discharging across time constants with linearized ln(V_C) fits, and analyze compound multi-branch RC circuits from t = 0⁺ wire behavior to steady-state open-switch limits.',
    status: 'live',
    simulationMode: 'rc118',
    accentColor: 'sky',
    metrics: ['Charging & Discharging τ = RC', 'Series/Parallel C_eq & Q Equality', 'Compound t=0⁺ Wire & t→∞ Open'],
  },
  mag121: {
    id: 'em-mag-12-1',
    course: 'em',
    code: '12.1',
    title: 'Magnetic Fields',
    subtitle: 'Magnetic Dipoles, Gauss’s Law (∮ B·dA = 0), Ferro/Para/Diamagnetism & Permeability μ',
    unit: 'Unit 12 · Magnetic Fields and Electromagnetism (12.1 Magnetic Fields)',
    equation: '∮ B · dA = 0 · μ₀ = 4π × 10⁻⁷ T·m/A',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 12.1: map closed-loop dipole fields and verify Gauss’s law for magnetism, break bar magnets into complete N–S dipoles, explore Earth’s geomagnetic dipole, test ferromagnetic, paramagnetic, and diamagnetic domains, and investigate non-constant magnetic permeability μ.',
    status: 'live',
    simulationMode: 'mag121',
    accentColor: 'sky',
    metrics: ['Gauss’s Law ∮ B·dA = 0', 'Ferro / Para / Dia Domains', 'Permeability μ(T, θ, B₀)'],
  },
  mag122: {
    id: 'em-mag-12-2',
    course: 'em',
    code: '12.2',
    title: 'Magnetism and Moving Charges',
    subtitle: 'Moving-Charge B⃗ Field · Lorentz Force F⃗_B = q(v⃗ × B⃗) · Crossed E & B Selector · Hall Effect ΔV_H',
    unit: 'Unit 12 · Magnetic Fields and Electromagnetism (12.2 Magnetism and Moving Charges)',
    equation: 'F_B = q(v × B) · v_sel = E/B · ΔV_H = IB/(nqt)',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 12.2: map the right-hand-rule magnetic field of a single moving charge (max at v ⊥ r), compare cyclotron and helical trajectories under zero-work magnetic forces, balance crossed electric and magnetic fields in a velocity selector and mass spectrometer, and measure signed Hall voltages for electrons versus holes.',
    status: 'live',
    simulationMode: 'mag122',
    accentColor: 'sky',
    metrics: ['Moving-Charge RHR B⃗ (v ⊥ r)', 'F⃗_B = q(v⃗ × B⃗) & E/B Selector', '3D Hall Effect (e⁻ vs. Holes)'],
  },
  mag123: {
    id: 'em-mag-12-3',
    course: 'em',
    code: '12.3',
    title: 'Magnetic Fields of Current-Carrying Wires & Biot-Savart Law',
    subtitle: 'Biot–Savart Law dB⃗ · Straight Wire Bisector · Circular Arc & Axial Loop · Wire Force ∫ I(dℓ⃗ × B⃗)',
    unit: 'Unit 12 · Magnetic Fields and Electromagnetism (12.3 Magnetic Fields of Current-Carrying Wires and the Biot-Savart Law)',
    equation: 'dB = (μ₀/4π) I(dℓ × r̂)/r² · B_loop = μ₀I/(2R) · F_B = ∫ I(dℓ × B)',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 12.3: evaluate Biot–Savart current elements along the perpendicular bisector of a straight wire with concentric tangential B-field rings, compute center fields of circular loops, arcs, and concentric hairpins, integrate central-axis loop fields with symmetric radial cancellation, and integrate magnetic forces F⃗_B = ∫ I(dℓ⃗ × B⃗) on straight, semicircular, and parallel wires.',
    status: 'live',
    simulationMode: 'mag123',
    accentColor: 'sky',
    metrics: ['Biot–Savart dℓ⃗ × r̂ & Wire Bisector', 'Arc Center & Axial Loop Fields', 'Wire Force ∫ I(dℓ⃗ × B⃗) & Parallel Wires'],
  },
  mag124: {
    id: 'em-mag-12-4',
    course: 'em',
    code: '12.4',
    title: 'Ampère’s Law',
    subtitle: '∮ B⃗·dℓ⃗ = μ₀I_enc · Wire & Radial J(r) Cylinders · Long Solenoid & Slab · Superposition & Maxwell Addition',
    unit: 'Unit 12 · Magnetic Fields and Electromagnetism (12.4 Ampère’s Law)',
    equation: '∮ B · dℓ = μ₀ I_enc · B_wire = μ₀I/(2πr) · B_sol = μ₀ n I',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 12.4: verify Ampère’s law around symmetric and asymmetric closed loops, map cylindrical uniform, radial J(r), and shielded coaxial fields, audit 4-leg rectangular loops on long solenoids and conductive slabs, combine multi-conductor fields by superposition, and explore Maxwell’s changing-electric-field addition across a charging capacitor.',
    status: 'live',
    simulationMode: 'mag124',
    accentColor: 'sky',
    metrics: ['Wire, J(r) Cylinder & Coax', 'Solenoid μ₀nI & Slab Loops', 'Superposition & Maxwell dΦ_E/dt'],
  },
  flux131: {
    id: 'em-flux-13-1',
    course: 'em',
    code: '13.1',
    title: 'Magnetic Flux',
    subtitle: 'Φ_B = B⃗·A⃗ = BA cos θ · Outward Normals & Sign · Nonuniform ∫ B⃗·dA⃗ · Dual Scenario Lab',
    unit: 'Unit 13 · Electromagnetic Induction (13.1 Magnetic Flux)',
    equation: 'Φ_B = B · A = BA cos θ · Φ_B = ∫ B · dA',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 13.1: tilt arbitrary planar shapes in uniform magnetic fields to inspect normal angles, projected cross-sections, and signed flux, evaluate nonuniform surface integrals Φ_B = ∫ B⃗·dA⃗ near wires and field gradients, verify outward normals on closed 3D wedges, cubes, and domes, and compare paired scenarios side by side.',
    status: 'live',
    simulationMode: 'flux131',
    accentColor: 'sky',
    metrics: ['Tilted Shapes & Shadow A_⊥', '∫ B⃗·dA⃗ Wire & Gradient Lab', 'Closed Surfaces & Dual Compare'],
  },
  induct132: {
    id: 'em-induct-13-2',
    course: 'em',
    code: '13.2',
    title: 'Electromagnetic Induction',
    subtitle: 'Faraday’s Law ℰ = −dΦ_B/dt · Lenz’s Law · Motional Rails & AC Gen · Induced E⃗ & EM Waves',
    unit: 'Unit 13 · Electromagnetic Induction (13.2 Electromagnetic Induction)',
    equation: 'ℰ = -dΦ_B/dt = ∮ E · dℓ · |ℰ_sol| = N |dΦ_B/dt| · c = 1/√(ε₀μ₀)',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 13.2: drive multi-turn coils with trapezoid, sinusoidal, and decaying B(t) waveforms to trace Lenz’s law, slide rods on rails and spin AC coils to verify motional emf and braking power conservation, probe induced circular electric fields inside and outside solenoids, and visualize transverse electromagnetic waves at c = 1/√(ε₀μ₀).',
    status: 'live',
    simulationMode: 'induct132',
    accentColor: 'sky',
    metrics: ['Faraday & Lenz B(t) Lab', 'Motional Rails & AC Gen', 'Induced E⃗(r) & EM Wave'],
  },
  force133: {
    id: 'em-force-13-3',
    course: 'em',
    code: '13.3',
    title: 'Induced Currents and Magnetic Forces',
    subtitle: 'Segment-Only F⃗_B = ∫ I(dℓ⃗ × B⃗) · Coasting Braking ODE · Falling Terminal v_T · Rotational Torque',
    unit: 'Unit 13 · Electromagnetic Induction (13.3 Induced Currents and Magnetic Forces)',
    equation: 'F_B = ∫ I(dℓ × B) · F_drag = B²w²v/R · v_T = mgR/(B²w²)',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 13.3: track segment-by-segment magnetic forces as loops enter, cross, and exit magnetic zones, solve Newton’s second law ODEs for coasting magnetic braking and gravity-driven falling loops reaching terminal velocity, and observe rotational magnetic braking couples.',
    status: 'live',
    simulationMode: 'force133',
    accentColor: 'sky',
    metrics: ['In-Field Segment Forces', 'Coasting & Falling v_T ODEs', 'Rotational Braking Torque'],
  },
  induct134: {
    id: 'em-induct-13-4',
    course: 'em',
    code: '13.4',
    title: 'Inductance',
    subtitle: 'L_sol = μ_core N²A/ℓ · Self-Induced ℰ_i = −L dI/dt · Magnetic Energy U_L = ½LI² → R Heat & C Charge',
    unit: 'Unit 13 · Electromagnetic Induction (13.4 Inductance)',
    equation: 'L_sol = μ_core N²A/ℓ · U_L = ½LI² · ℰ_i = −L dI/dt',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 13.4: engineer solenoids with varying turns N, length ℓ, radius r, and magnetic cores to explore L_sol = μ_core N²A/ℓ, drive current waveforms to inspect self-induced back-emf ℰ_i = −L dI/dt polarity flips, and verify magnetic energy conservation U_L = ½LI² transferring into a resistor or charging a capacitor.',
    status: 'live',
    simulationMode: 'induct134',
    accentColor: 'sky',
    metrics: ['Solenoid L_sol & Cores', 'Self-EMF ℰ_i = −L dI/dt', 'Energy U_L → R Heat & C'],
  },
  lr135: {
    id: 'em-lr-13-5',
    course: 'em',
    code: '13.5',
    title: 'Circuits with Resistors and Inductors (LR Circuits)',
    subtitle: 'Kirchhoff ℰ = IR + L dI/dt · Time Constant τ = L/R_eq · 63% Rise / 37% Decay & Compound Networks',
    unit: 'Unit 13 · Electromagnetic Induction (13.5 LR Circuits)',
    equation: 'ℰ = IR + L dI/dt · τ = L/R_eq · I(τ) = 63% / 37%',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 13.5: solve series and compound LR circuit transients with Kirchhoff’s loop rule, verify τ = L/R_eq via the initial tangent line and 63% / 37% milestones, track magnetic-to-thermal energy dissipation in resistors, and compare dual LR circuits side by side.',
    status: 'live',
    simulationMode: 'lr135',
    accentColor: 'sky',
    metrics: ['Kirchhoff ℰ = IR + L dI/dt', 'τ = L/R_eq (63% / 37%)', 'Compound Switch & Dual LR'],
  },
  lc136: {
    id: 'em-lc-13-6',
    course: 'em',
    code: '13.6',
    title: 'Circuits with Capacitors and Inductors (LC Circuits)',
    subtitle: 'SHM ODE d²q/dt² = −(1/LC)q · ω = 1/√(LC) · Energy Conservation I_max & Capacitor Networks',
    unit: 'Unit 13 · Electromagnetic Induction (13.6 LC Circuits)',
    equation: 'd²q/dt² = −(1/LC) q · ω = 1/√(LC) · Q₀²/(2C) = ½LI_max²',
    description:
      'Interactive 2D/3D laboratory for AP Physics C Topic 13.6: visualize electric-magnetic energy exchange with a synchronized mechanical SHM twin, build series/parallel/mixed capacitor networks with a single inductor, compare dual LC circuits, and determine an unknown inductance via linearized T² vs. C experimental design.',
    status: 'live',
    simulationMode: 'lc136',
    accentColor: 'sky',
    metrics: ['SHM d²q/dt² = −(1/LC)q', 'Cap Banks + Single L', 'T² vs C Inductance Lab'],
  },
  circuit: {
    id: 'model-circuit',
    course: 'em',
    code: '11.S',
    title: '3D Circuit Workbench & MNA Solver',
    subtitle: 'Real-Time Modified Nodal Analysis & Transient Oscilloscope',
    unit: 'Unit 11 · Electric Circuits (Unit 11 Summary)',
    equation: '∑ I_in = ∑ I_out · ∑ ΔV = 0',
    description:
      'Construct series, parallel, RC filter, and Wheatstone bridge topologies on an illuminated 3D laboratory breadboard with live digital voltmeters, ammeters, and incandescent filament physics.',
    status: 'live',
    simulationMode: 'circuit',
    accentColor: 'amber',
    metrics: ['Matrix MNA Solver', 'Live V/I Oscilloscope', 'Auto-Splicing & Wiring'],
  },
};

export const MECHANICS_UNITS: PhysicsUnitModule[] = [
  {
    id: 'unit-1-kinematics',
    unitNumber: 1,
    course: 'mechanics',
    code: 'Unit 1',
    title: 'Unit 1: Kinematics',
    intro:
      'Kinematics provides the mathematical foundation for describing motion in one, two, and three dimensions without regard to its causes. Using differential and integral calculus, students analyze position, velocity, and acceleration vectors, interpret graphical and analytical representations of motion, and evaluate projectile trajectories under gravitational and velocity-dependent aerodynamic forces.',
    equation: 'v(t) = dr/dt · a(t) = dv/dt',
    accentColor: 'emerald',
    subtopics: [
      {
        id: 'sub-1-1',
        code: '1.1',
        title: '1.1 Scalars and Vectors',
        simulation: LIVE_SIMULATION_SLOTS.vectors,
      },
      {
        id: 'sub-1-2',
        code: '1.2',
        title: '1.2 Displacement, Velocity, and Acceleration',
        simulation: LIVE_SIMULATION_SLOTS.kinematics12,
      },
      {
        id: 'sub-1-3',
        code: '1.3',
        title: '1.3 Representing Motion',
        simulation: LIVE_SIMULATION_SLOTS.projectile,
      },
      {
        id: 'sub-1-4',
        code: '1.4',
        title: '1.4 Reference Frames and Relative Motion',
        simulation: LIVE_SIMULATION_SLOTS.relative14,
      },
      {
        id: 'sub-1-5',
        code: '1.5',
        title: '1.5 Motion in Two or Three Dimensions',
        simulation: LIVE_SIMULATION_SLOTS.motion15,
      },
    ],
  },
  {
    id: 'unit-2-dynamics',
    unitNumber: 2,
    course: 'mechanics',
    code: 'Unit 2',
    title: 'Unit 2: Force and Translational Dynamics',
    intro:
      'Translational dynamics investigates the interactions that cause changes in motion. Grounded in Newton’s three laws of motion and free-body diagrams, this unit applies differential equations to analyze forces including gravitation, normal contact forces, tension, static and kinetic friction, and velocity-dependent drag forces acting on single bodies and multi-object systems.',
    equation: '∑ F = dp/dt = m a',
    accentColor: 'amber',
    subtopics: [
      {
        id: 'sub-2-1',
        code: '2.1',
        title: '2.1 Systems and Center of Mass',
        simulation: LIVE_SIMULATION_SLOTS.systems21,
      },
      {
        id: 'sub-2-2',
        code: '2.2',
        title: '2.2 Forces and Free-Body Diagrams',
        simulation: LIVE_SIMULATION_SLOTS.forces22,
      },
      {
        id: 'sub-2-3',
        code: '2.3',
        title: '2.3 Newton’s Third Law',
        simulation: LIVE_SIMULATION_SLOTS.newton23,
      },
      {
        id: 'sub-2-4',
        code: '2.4',
        title: '2.4 Newton’s First Law',
        simulation: LIVE_SIMULATION_SLOTS.newton24,
      },
      {
        id: 'sub-2-5',
        code: '2.5',
        title: '2.5 Newton’s Second Law',
        simulation: LIVE_SIMULATION_SLOTS.newton25,
      },
      {
        id: 'sub-2-6',
        code: '2.6',
        title: '2.6 Gravitational Force',
        simulation: LIVE_SIMULATION_SLOTS.gravity26,
      },
      {
        id: 'sub-2-7',
        code: '2.7',
        title: '2.7 Kinetic and Static Friction',
        simulation: LIVE_SIMULATION_SLOTS.friction27,
      },
      {
        id: 'sub-2-8',
        code: '2.8',
        title: '2.8 Spring Forces',
        simulation: LIVE_SIMULATION_SLOTS.springs28,
      },
      {
        id: 'sub-2-9',
        code: '2.9',
        title: '2.9 Resistive Forces',
        simulation: LIVE_SIMULATION_SLOTS.resistive29,
      },
      {
        id: 'sub-2-10',
        code: '2.10',
        title: '2.10 Circular Motion',
        simulation: LIVE_SIMULATION_SLOTS.circular210,
      },
    ],
  },
  {
    id: 'unit-3-work-energy',
    unitNumber: 3,
    course: 'mechanics',
    code: 'Unit 3',
    title: 'Unit 3: Work, Energy, and Power',
    intro:
      'Energy principles provide powerful scalar methods for solving dynamic problems where forces vary with position. This unit explores work defined as a line integral of force, conservative versus nonconservative forces, potential energy functions derived from force fields, conservation of mechanical energy, and instantaneous power delivered to physical systems.',
    equation: 'W = ∫ F · dr = ΔK · F(x) = -dU/dx',
    accentColor: 'cyan',
    subtopics: [
      {
        id: 'sub-3-1',
        code: '3.1',
        title: '3.1 Translational Kinetic Energy',
        simulation: LIVE_SIMULATION_SLOTS.kinetic31,
      },
      {
        id: 'sub-3-2',
        code: '3.2',
        title: '3.2 Work',
        simulation: LIVE_SIMULATION_SLOTS.work32,
      },
      {
        id: 'sub-3-3',
        code: '3.3',
        title: '3.3 Potential Energy',
        simulation: LIVE_SIMULATION_SLOTS.potential33,
      },
      {
        id: 'sub-3-4',
        code: '3.4',
        title: '3.4 Conservation of Energy',
        simulation: LIVE_SIMULATION_SLOTS.conservation34,
      },
      {
        id: 'sub-3-5',
        code: '3.5',
        title: '3.5 Power',
        simulation: LIVE_SIMULATION_SLOTS.power35,
      },
    ],
  },
  {
    id: 'unit-4-momentum',
    unitNumber: 4,
    course: 'mechanics',
    code: 'Unit 4',
    title: 'Unit 4: Linear Momentum',
    intro:
      'Linear momentum and impulse describe translational interactions over time. Students utilize Newton’s third law to establish momentum conservation in closed isolated systems, evaluate elastic and inelastic collisions in one and multiple dimensions, and determine the motion of a system’s center of mass under external forces.',
    equation: 'J = ∫ F(t) dt = Δp',
    accentColor: 'rose',
    subtopics: [
      {
        id: 'sub-4-1',
        code: '4.1',
        title: '4.1 Linear Momentum',
        simulation: LIVE_SIMULATION_SLOTS.momentum41,
      },
      {
        id: 'sub-4-2',
        code: '4.2',
        title: '4.2 Change in Momentum and Impulse',
        simulation: LIVE_SIMULATION_SLOTS.impulse42,
      },
      {
        id: 'sub-4-3',
        code: '4.3',
        title: '4.3 Conservation of Linear Momentum',
        simulation: LIVE_SIMULATION_SLOTS.conservation43,
      },
      {
        id: 'sub-4-4',
        code: '4.4',
        title: '4.4 Elastic and Inelastic Collisions',
        simulation: LIVE_SIMULATION_SLOTS.collisions44,
      },
    ],
  },
  {
    id: 'unit-5-rotation',
    unitNumber: 5,
    course: 'mechanics',
    code: 'Unit 5',
    title: 'Unit 5: Torque and Rotational Dynamics',
    intro:
      'Rotational dynamics extends translational mechanics to extended rigid bodies rotating about fixed and instantaneous axes. Through the rotational analogs of force and mass—torque and rotational inertia (moment of inertia computed via calculus integration)—students analyze angular acceleration and apply Newton’s second law for rotation to rolling and pivoted systems.',
    equation: '∑ τ = I α · τ = r × F',
    accentColor: 'emerald',
    subtopics: [
      {
        id: 'sub-5-1',
        code: '5.1',
        title: '5.1 Rotational Kinematics',
        simulation: LIVE_SIMULATION_SLOTS.rotkin51,
      },
      {
        id: 'sub-5-2',
        code: '5.2',
        title: '5.2 Connecting Linear and Rotational Motion',
        simulation: LIVE_SIMULATION_SLOTS.linrot52,
      },
      {
        id: 'sub-5-3',
        code: '5.3',
        title: '5.3 Torque',
        simulation: LIVE_SIMULATION_SLOTS.torque53,
      },
      {
        id: 'sub-5-4',
        code: '5.4',
        title: '5.4 Rotational Inertia',
        simulation: LIVE_SIMULATION_SLOTS.inertia54,
      },
      {
        id: 'sub-5-5',
        code: '5.5',
        title: '5.5 Rotational Equilibrium and Newton’s First Law in Rotational Form',
        simulation: LIVE_SIMULATION_SLOTS.roteq55,
      },
      {
        id: 'sub-5-6',
        code: '5.6',
        title: '5.6 Newton’s Second Law in Rotational Form',
        simulation: LIVE_SIMULATION_SLOTS.rotdyn56,
      },
    ],
  },
  {
    id: 'unit-6-rotating-energy',
    unitNumber: 6,
    course: 'mechanics',
    code: 'Unit 6',
    title: 'Unit 6: Energy and Momentum of Rotating Systems',
    intro:
      'This unit synthesizes rotational and translational mechanics by analyzing rolling motion without slipping, rotational kinetic energy, and angular momentum vectors. Students evaluate conservation of angular momentum in isolated interacting systems and calculate work-energy transformations in rotating rigid bodies.',
    equation: 'L = I ω = r × p · K_rot = ½ I ω²',
    accentColor: 'sky',
    subtopics: [
      {
        id: 'sub-6-1',
        code: '6.1',
        title: '6.1 Rotational Kinetic Energy',
        simulation: LIVE_SIMULATION_SLOTS.rotke61,
      },
      {
        id: 'sub-6-2',
        code: '6.2',
        title: '6.2 Torque and Work',
        simulation: LIVE_SIMULATION_SLOTS.torquework62,
      },
      {
        id: 'sub-6-3',
        code: '6.3',
        title: '6.3 Angular Momentum and Angular Impulse',
        simulation: LIVE_SIMULATION_SLOTS.angmom63,
      },
      {
        id: 'sub-6-4',
        code: '6.4',
        title: '6.4 Conservation of Angular Momentum',
        simulation: LIVE_SIMULATION_SLOTS.angcons64,
      },
      {
        id: 'sub-6-5',
        code: '6.5',
        title: '6.5 Rolling',
        simulation: LIVE_SIMULATION_SLOTS.rolling65,
      },
      {
        id: 'sub-6-6',
        code: '6.6',
        title: '6.6 Motion of Orbiting Satellites',
        simulation: LIVE_SIMULATION_SLOTS.orbits66,
      },
    ],
  },
  {
    id: 'unit-7-oscillations',
    unitNumber: 7,
    course: 'mechanics',
    code: 'Unit 7',
    title: 'Unit 7: Oscillations',
    intro:
      'Oscillations examine systems displaced from stable equilibrium positions where restoring forces govern motion. Using second-order linear differential equations, students explore simple harmonic motion (SHM) in ideal spring-mass systems and physical pendulums, analyzing kinematic phase relationships, period formulations, and energy resonance.',
    equation: 'd²x/dt² + ω₀² x = 0',
    accentColor: 'amber',
    subtopics: [
      {
        id: 'sub-7-1',
        code: '7.1',
        title: '7.1 Defining Simple Harmonic Motion (SHM)',
        simulation: LIVE_SIMULATION_SLOTS.shm71,
      },
      {
        id: 'sub-7-2',
        code: '7.2',
        title: '7.2 Frequency and Period of SHM',
        simulation: LIVE_SIMULATION_SLOTS.shm72,
      },
      {
        id: 'sub-7-3',
        code: '7.3',
        title: '7.3 Representing and Analyzing SHM',
        simulation: LIVE_SIMULATION_SLOTS.shm73,
      },
      {
        id: 'sub-7-4',
        code: '7.4',
        title: '7.4 Energy of Simple Harmonic Oscillators',
        simulation: LIVE_SIMULATION_SLOTS.shm74,
      },
      {
        id: 'sub-7-5',
        code: '7.5',
        title: '7.5 Simple and Physical Pendulums',
        simulation: LIVE_SIMULATION_SLOTS.shm75,
      },
    ],
  },
];

export const EM_UNITS: PhysicsUnitModule[] = [
  {
    id: 'unit-8-electrostatics',
    unitNumber: 8,
    course: 'em',
    code: 'Unit 8',
    title: 'Unit 8: Electric Charges, Fields, and Gauss’s Law',
    intro:
      'Electrostatics examines static electric charges and the vector electric fields they establish. Students apply Coulomb’s law and the principle of superposition to discrete charges and continuous charge distributions via calculus integration, culminating in Gauss’s law to evaluate symmetric electric flux and field configurations.',
    equation: '∮ E · dA = Q_enc / ε₀',
    accentColor: 'sky',
    subtopics: [
      {
        id: 'sub-8-1',
        code: '8.1',
        title: '8.1 Electric Charge and Electric Force',
        simulation: LIVE_SIMULATION_SLOTS.coulomb,
      },
      {
        id: 'sub-8-2',
        code: '8.2',
        title: '8.2 Conservation of Electric Charge and the Process of Charging',
        simulation: LIVE_SIMULATION_SLOTS.charging82,
      },
      {
        id: 'sub-8-3',
        code: '8.3',
        title: '8.3 Electric Fields',
        simulation: LIVE_SIMULATION_SLOTS.field,
      },
      {
        id: 'sub-8-4',
        code: '8.4',
        title: '8.4 Electric Fields of Charge Distributions',
        simulation: LIVE_SIMULATION_SLOTS.distributions84,
      },
      {
        id: 'sub-8-5',
        code: '8.5',
        title: '8.5 Electric Flux',
        simulation: LIVE_SIMULATION_SLOTS.flux85,
      },
      {
        id: 'sub-8-6',
        code: '8.6',
        title: '8.6 Gauss’s Law',
        simulation: LIVE_SIMULATION_SLOTS.gauss86,
      },
    ],
  },
  {
    id: 'unit-9-potential',
    unitNumber: 9,
    course: 'em',
    code: 'Unit 9',
    title: 'Unit 9: Electric Potential',
    intro:
      'Electric potential introduces a scalar energetic framework for electrostatics, defined as potential energy per unit charge. Students compute potential differences via line integrals of the electric field, calculate electric fields from potential gradients (E = -∇V), and determine the electrostatic potential energy stored in configurations of charged particles.',
    equation: 'ΔV = -∫ E · dr · E = -∇V',
    accentColor: 'cyan',
    subtopics: [
      {
        id: 'sub-9-1',
        code: '9.1',
        title: '9.1 Electric Potential Energy',
        simulation: LIVE_SIMULATION_SLOTS.potential91,
      },
      {
        id: 'sub-9-2',
        code: '9.2',
        title: '9.2 Electric Potential',
        simulation: LIVE_SIMULATION_SLOTS.potential92,
      },
      {
        id: 'sub-9-3',
        code: '9.3',
        title: '9.3 Conservation of Electric Energy',
        simulation: LIVE_SIMULATION_SLOTS.energy93,
      },
    ],
  },
  {
    id: 'unit-10-capacitors',
    unitNumber: 10,
    course: 'em',
    code: 'Unit 10',
    title: 'Unit 10: Conductors and Capacitors',
    intro:
      'This unit investigates electrostatic equilibrium in metallic conductors, excess surface charge distributions, and capacitive energy storage systems. Students analyze capacitance geometries (parallel-plate, cylindrical, spherical), the polarization effects of dielectric materials, and the electrostatic energy density of electric fields.',
    equation: 'Q = C ΔV · U_C = ½ C (ΔV)²',
    accentColor: 'emerald',
    subtopics: [
      {
        id: 'sub-10-1',
        code: '10.1',
        title: '10.1 Electrostatics with Conductors',
        simulation: LIVE_SIMULATION_SLOTS.conductors101,
      },
      {
        id: 'sub-10-2',
        code: '10.2',
        title: '10.2 Redistribution of Charge Between Conductors',
        simulation: LIVE_SIMULATION_SLOTS.redistribution102,
      },
      {
        id: 'sub-10-3',
        code: '10.3',
        title: '10.3 Capacitors',
        simulation: LIVE_SIMULATION_SLOTS.capacitors103,
      },
      {
        id: 'sub-10-4',
        code: '10.4',
        title: '10.4 Dielectrics',
        simulation: LIVE_SIMULATION_SLOTS.dielectrics104,
      },
    ],
  },
  {
    id: 'unit-11-circuits',
    unitNumber: 11,
    course: 'em',
    code: 'Unit 11',
    title: 'Unit 11: Electric Circuits',
    intro:
      'Electric circuits analyze the steady-state and transient flow of charge through networks of resistive and capacitive components. Students apply Ohm’s law, microscopic charge transport models, and Kirchhoff’s loop and junction rules, and solve first-order differential equations for RC circuit charging and discharging dynamics.',
    equation: '∑ I_in = ∑ I_out · ∑ ΔV = 0',
    accentColor: 'amber',
    subtopics: [
      {
        id: 'sub-11-1',
        code: '11.1',
        title: '11.1 Electric Current',
        simulation: LIVE_SIMULATION_SLOTS.current111,
      },
      {
        id: 'sub-11-2',
        code: '11.2',
        title: '11.2 Simple Circuits',
        simulation: LIVE_SIMULATION_SLOTS.circuits112,
      },
      {
        id: 'sub-11-3',
        code: '11.3',
        title: "11.3 Resistance, Resistivity, and Ohm's Law",
        simulation: LIVE_SIMULATION_SLOTS.resistance113,
      },
      {
        id: 'sub-11-4',
        code: '11.4',
        title: '11.4 Electric Power',
        simulation: LIVE_SIMULATION_SLOTS.power114,
      },
      {
        id: 'sub-11-5',
        code: '11.5',
        title: '11.5 Compound Direct Current Circuits',
        simulation: LIVE_SIMULATION_SLOTS.compound115,
      },
      {
        id: 'sub-11-6',
        code: '11.6',
        title: "11.6 Kirchhoff's Loop Rule",
        simulation: LIVE_SIMULATION_SLOTS.loop116,
      },
      {
        id: 'sub-11-7',
        code: '11.7',
        title: "11.7 Kirchhoff's Junction Rule",
        simulation: LIVE_SIMULATION_SLOTS.junction117,
      },
      {
        id: 'sub-11-8',
        code: '11.8',
        title: '11.8 Resistor-Capacitor (RC) Circuits',
        simulation: LIVE_SIMULATION_SLOTS.rc118,
      },
      {
        id: 'sub-11-summary',
        code: 'Summary',
        title: 'Unit 11 Summary',
        isSummaryBlock: true,
        simulation: LIVE_SIMULATION_SLOTS.circuit,
      },
    ],
  },
  {
    id: 'unit-12-magnetism',
    unitNumber: 12,
    course: 'em',
    code: 'Unit 12',
    title: 'Unit 12: Magnetic Fields and Electromagnetism',
    intro:
      'Magnetism explores magnetic fields generated by moving charges and currents, and the magnetic forces exerted on moving charges and current-carrying conductors (Lorentz force). Students apply the Biot-Savart law with calculus integration and utilize Ampère’s law to evaluate symmetric magnetic field distributions.',
    equation: '∮ B · dl = μ₀ I_enc · F_B = q v × B',
    accentColor: 'rose',
    subtopics: [
      {
        id: 'sub-12-1',
        code: '12.1',
        title: '12.1 Magnetic Fields',
        simulation: LIVE_SIMULATION_SLOTS.mag121,
      },
      {
        id: 'sub-12-2',
        code: '12.2',
        title: '12.2 Magnetism and Moving Charges',
        simulation: LIVE_SIMULATION_SLOTS.mag122,
      },
      {
        id: 'sub-12-3',
        code: '12.3',
        title: '12.3 Magnetic Fields of Current-Carrying Wires and the Biot-Savart Law',
        simulation: LIVE_SIMULATION_SLOTS.mag123,
      },
      {
        id: 'sub-12-4',
        code: '12.4',
        title: '12.4 Ampère’s Law',
        simulation: LIVE_SIMULATION_SLOTS.mag124,
      },
    ],
  },
  {
    id: 'unit-13-induction',
    unitNumber: 13,
    course: 'em',
    code: 'Unit 13',
    title: 'Unit 13: Electromagnetic Induction',
    intro:
      'Electromagnetic induction unites electricity and magnetism through dynamic flux. Students explore magnetic flux, Faraday’s law of induction, Lenz’s law for induced electromotive forces (emf), motional emf in conductors moving through magnetic fields, self-inductance, and energy stored in magnetic fields.',
    equation: 'ℰ = -dΦ_B / dt = ∮ E · dl',
    accentColor: 'sky',
    subtopics: [
      {
        id: 'sub-13-1',
        code: '13.1',
        title: '13.1 Magnetic Flux',
        simulation: LIVE_SIMULATION_SLOTS.flux131,
      },
      {
        id: 'sub-13-2',
        code: '13.2',
        title: '13.2 Electromagnetic Induction',
        simulation: LIVE_SIMULATION_SLOTS.induct132,
      },
      {
        id: 'sub-13-3',
        code: '13.3',
        title: '13.3 Induced Currents and Magnetic Forces',
        simulation: LIVE_SIMULATION_SLOTS.force133,
      },
      {
        id: 'sub-13-4',
        code: '13.4',
        title: '13.4 Inductance',
        simulation: LIVE_SIMULATION_SLOTS.induct134,
      },
      {
        id: 'sub-13-5',
        code: '13.5',
        title: '13.5 Circuits with Resistors and Inductors (LR Circuits)',
        simulation: LIVE_SIMULATION_SLOTS.lr135,
      },
      {
        id: 'sub-13-6',
        code: '13.6',
        title: '13.6 Circuits with Capacitors and Inductors (LC Circuits)',
        simulation: LIVE_SIMULATION_SLOTS.lc136,
      },
    ],
  },
];

export const ALL_PHYSICS_UNITS: PhysicsUnitModule[] = [...MECHANICS_UNITS, ...EM_UNITS];

export const PHYSICS_MODEL_SLOTS: PhysicsModelSlot[] = [
  LIVE_SIMULATION_SLOTS.kinematics12,
  LIVE_SIMULATION_SLOTS.projectile,
  LIVE_SIMULATION_SLOTS.relative14,
  LIVE_SIMULATION_SLOTS.motion15,
  LIVE_SIMULATION_SLOTS.systems21,
  LIVE_SIMULATION_SLOTS.forces22,
  LIVE_SIMULATION_SLOTS.newton23,
  LIVE_SIMULATION_SLOTS.newton24,
  LIVE_SIMULATION_SLOTS.newton25,
  LIVE_SIMULATION_SLOTS.gravity26,
  LIVE_SIMULATION_SLOTS.friction27,
  LIVE_SIMULATION_SLOTS.springs28,
  LIVE_SIMULATION_SLOTS.resistive29,
  LIVE_SIMULATION_SLOTS.circular210,
  LIVE_SIMULATION_SLOTS.kinetic31,
  LIVE_SIMULATION_SLOTS.work32,
  LIVE_SIMULATION_SLOTS.potential33,
  LIVE_SIMULATION_SLOTS.conservation34,
  LIVE_SIMULATION_SLOTS.power35,
  LIVE_SIMULATION_SLOTS.momentum41,
  LIVE_SIMULATION_SLOTS.impulse42,
  LIVE_SIMULATION_SLOTS.conservation43,
  LIVE_SIMULATION_SLOTS.collisions44,
  LIVE_SIMULATION_SLOTS.rotkin51,
  LIVE_SIMULATION_SLOTS.linrot52,
  LIVE_SIMULATION_SLOTS.torque53,
  LIVE_SIMULATION_SLOTS.inertia54,
  LIVE_SIMULATION_SLOTS.roteq55,
  LIVE_SIMULATION_SLOTS.rotdyn56,
  LIVE_SIMULATION_SLOTS.rotke61,
  LIVE_SIMULATION_SLOTS.torquework62,
  LIVE_SIMULATION_SLOTS.angmom63,
  LIVE_SIMULATION_SLOTS.angcons64,
  LIVE_SIMULATION_SLOTS.rolling65,
  LIVE_SIMULATION_SLOTS.orbits66,
  LIVE_SIMULATION_SLOTS.shm71,
  LIVE_SIMULATION_SLOTS.shm72,
  LIVE_SIMULATION_SLOTS.shm73,
  LIVE_SIMULATION_SLOTS.shm74,
  LIVE_SIMULATION_SLOTS.shm75,
  LIVE_SIMULATION_SLOTS.field,
  LIVE_SIMULATION_SLOTS.circuit,
  LIVE_SIMULATION_SLOTS.coulomb,
  LIVE_SIMULATION_SLOTS.charging82,
  LIVE_SIMULATION_SLOTS.distributions84,
  LIVE_SIMULATION_SLOTS.flux85,
  LIVE_SIMULATION_SLOTS.gauss86,
  LIVE_SIMULATION_SLOTS.potential91,
  LIVE_SIMULATION_SLOTS.potential92,
  LIVE_SIMULATION_SLOTS.energy93,
  LIVE_SIMULATION_SLOTS.conductors101,
  LIVE_SIMULATION_SLOTS.redistribution102,
  LIVE_SIMULATION_SLOTS.capacitors103,
  LIVE_SIMULATION_SLOTS.dielectrics104,
  LIVE_SIMULATION_SLOTS.current111,
  LIVE_SIMULATION_SLOTS.circuits112,
  LIVE_SIMULATION_SLOTS.resistance113,
  LIVE_SIMULATION_SLOTS.power114,
  LIVE_SIMULATION_SLOTS.compound115,
  LIVE_SIMULATION_SLOTS.loop116,
  LIVE_SIMULATION_SLOTS.junction117,
  LIVE_SIMULATION_SLOTS.rc118,
  LIVE_SIMULATION_SLOTS.mag121,
  LIVE_SIMULATION_SLOTS.mag122,
  LIVE_SIMULATION_SLOTS.mag123,
  LIVE_SIMULATION_SLOTS.mag124,
  LIVE_SIMULATION_SLOTS.flux131,
  LIVE_SIMULATION_SLOTS.induct132,
  LIVE_SIMULATION_SLOTS.force133,
  LIVE_SIMULATION_SLOTS.induct134,
  LIVE_SIMULATION_SLOTS.lr135,
  LIVE_SIMULATION_SLOTS.lc136,
];

/**
 * Simplistic, preliminary cursor-following interactive visualization inside each Unit Module card
 * that visually represents the specific physics unit and responds to the user's cursor in real time.
 */
const UnitCursorInteraction: React.FC<{
  unitNumber: number;
  normX: number; // 0 to 1 within card (or relative to card)
  normY: number; // 0 to 1 within card
  isHovered: boolean;
  cursorSpeed?: number;
}> = ({ unitNumber, normX, normY, isHovered, cursorSpeed = 0 }) => {
  // Clamp normalized cursor coordinates to [0.08, 0.92]
  const cx = Math.max(0.08, Math.min(0.92, normX));
  const cy = Math.max(0.12, Math.min(0.88, normY));

  const targetX = 24 + cx * 212; // SVG width 260
  const targetY = 12 + cy * 68; // SVG height 92

  switch (unitNumber) {
    case 1: {
      // Unit 1: Kinematics — Parabolic trajectory arc & velocity vector strictly tangent to initial launch
      const startX = 24;
      const startY = 76;
      const ctrlX = (startX + targetX) * 0.5;
      const ctrlY = Math.min(startY, targetY) - 34;
      const pathD = `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${targetX} ${targetY}`;
      // Exact tangent vector at t = 0 points towards the control point (ctrlX, ctrlY)
      const tanDx = ctrlX - startX;
      const tanDy = ctrlY - startY;
      const tanDist = Math.hypot(tanDx, tanDy) || 1;
      const vLen = Math.min(36, Math.max(22, tanDist * 0.52));
      const vx = (tanDx / tanDist) * vLen;
      const vy = (tanDy / tanDist) * vLen;
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          <line x1="16" y1="76" x2="244" y2="76" stroke="#1e293b" strokeWidth="1" />
          <path d={pathD} fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" />
          {/* Initial Velocity Vector v0 — strictly tangent and positioned above the concave-down arc */}
          <line
            x1={startX}
            y1={startY}
            x2={startX + vx}
            y2={startY + vy}
            stroke="#34d399"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx={startX + vx} cy={startY + vy} r="2" fill="#6ee7b7" />
          <circle cx={startX} cy={startY} r="3.5" fill="#10b981" />
          {/* Projectile tracking cursor */}
          <circle cx={targetX} cy={targetY} r={isHovered ? 5.5 : 4.5} fill="#34d399" />
          <text x="195" y="18" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
            r(t), v(t)
          </text>
        </svg>
      );
    }

    case 2: {
      // Unit 2: Force & Translational Dynamics — Mass block with FBD vectors following cursor pull
      const centerX = 110 + (cx - 0.5) * 45;
      const centerY = 50;
      const pullDx = Math.max(-55, Math.min(65, targetX - centerX));
      const pullDy = Math.max(-30, Math.min(30, targetY - centerY));
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          <line x1="16" y1="64" x2="244" y2="64" stroke="#334155" strokeWidth="1.5" />
          {/* Normal Force Fn & Gravity Fg */}
          <line x1={centerX} y1={centerY} x2={centerX} y2={centerY - 24} stroke="#38bdf8" strokeWidth="1.8" />
          <line x1={centerX} y1={centerY} x2={centerX} y2={centerY + 24} stroke="#a855f7" strokeWidth="1.8" />
          {/* Applied Force F toward cursor */}
          <line
            x1={centerX}
            y1={centerY}
            x2={centerX + pullDx}
            y2={centerY + pullDy}
            stroke="#f59e0b"
            strokeWidth="2.5"
          />
          <circle cx={centerX + pullDx} cy={centerY + pullDy} r="3" fill="#fbbf24" />
          {/* Mass Block */}
          <rect
            x={centerX - 13}
            y={centerY - 13}
            width="26"
            height="26"
            rx="4"
            fill="#0f172a"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <text x={centerX - 4} y={centerY + 3} fill="#fde68a" fontSize="9" fontFamily="monospace">
            m
          </text>
          <text x="188" y="18" fill="#fcd34d" fontSize="9" fontFamily="monospace">
            ∑F = ma
          </text>
        </svg>
      );
    }

    case 3: {
      // Unit 3: Work, Energy, and Power — Potential energy well U(x) with bead following cursor X
      const beadX = Math.max(35, Math.min(205, targetX));
      const normU = Math.pow((beadX - 120) / 85, 2); // Parabola 0..1
      const beadY = 72 - normU * 48;
      const kHeight = Math.max(4, (1 - normU) * 44);
      const uHeight = Math.max(4, normU * 44);
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Potential Energy Well Curve U(x) */}
          <path
            d="M 35 24 Q 120 120 205 24"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2"
          />
          {/* Bead on Potential Well */}
          <circle cx={beadX} cy={beadY} r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.2" />
          {/* Live K and U Energy Bars */}
          <rect x="222" y={74 - kHeight} width="9" height={kHeight} fill="#10b981" rx="2" />
          <rect x="236" y={74 - uHeight} width="9" height={uHeight} fill="#38bdf8" rx="2" />
          <text x="223" y="85" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
            K
          </text>
          <text x="237" y="85" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
            U
          </text>
          <text x="20" y="18" fill="#67e8f9" fontSize="9" fontFamily="monospace">
            U(x) + K = E
          </text>
        </svg>
      );
    }

    case 4: {
      // Unit 4: Linear Momentum — Exact 2D Elastic Collision & 90° Scattering (Equal Masses m₁ = m₂)
      const colX = 130;
      const colY = 46;
      const R1 = 6;
      const R2 = 6;
      const D = R1 + R2; // 12
      // Clamp impact parameter b so contact is guaranteed within physical radius
      const maxB = D * 0.88; // ~10.5
      const rawB = targetY - colY;
      const b = Math.max(-maxB, Math.min(maxB, rawB));
      // Collision normal angle α: sin(α) = b / D
      const sinAlpha = b / D;
      const alpha = Math.asin(sinAlpha);
      const cosAlpha = Math.cos(alpha);

      // Contact coordinates
      const contactX1 = colX - D * cosAlpha;
      const contactY1 = colY - D * sinAlpha;

      // Elastic collision kinematics (v0 along +x, m1 = m2):
      // Target 2 recoils along line of centers at angle α with speed v0 * cos(α)
      // Projectile 1 scatters along tangent at angle (α - π/2) with speed v0 * sin(α)
      // Resulting angle between v1' and v2' is identically 90°
      const v0 = 54;
      const v2Mag = v0 * cosAlpha;
      const v1Mag = v0 * Math.abs(sinAlpha);

      // Velocity vectors
      const v2x = v2Mag * cosAlpha;
      const v2y = v2Mag * sinAlpha;
      const v1x = v1Mag * Math.abs(sinAlpha);
      const v1y = -Math.sign(b || 1) * v1Mag * cosAlpha;

      // Red incident particle starts at startX = 28
      const startX = 28;

      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Target central axis */}
          <line x1="15" y1={colY} x2="245" y2={colY} stroke="#334155" strokeWidth="1" strokeDasharray="2 3" />
          
          {/* Incident trajectory originating cleanly from the red particle */}
          <line x1={startX} y1={colY + b} x2={contactX1} y2={contactY1} stroke="#f43f5e" strokeWidth="2.4" />
          
          {/* Line of centers at collision */}
          <line x1={contactX1} y1={contactY1} x2={colX} y2={colY} stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />

          {/* Scattered trajectory 1 (deflected mass m1) */}
          <line
            x1={contactX1}
            y1={contactY1}
            x2={contactX1 + v1x * 0.9}
            y2={contactY1 + v1y * 0.9}
            stroke="#fb7185"
            strokeWidth="2.2"
          />

          {/* Scattered trajectory 2 (struck mass m2) */}
          <line
            x1={colX}
            y1={colY}
            x2={colX + v2x * 0.9}
            y2={colY + v2y * 0.9}
            stroke="#38bdf8"
            strokeWidth="2.2"
          />

          {/* Incident particle at start (red line begins exactly here) */}
          <circle cx={startX} cy={colY + b} r={R1} fill="#f43f5e" />
          {/* Incident particle at impact */}
          <circle cx={contactX1} cy={contactY1} r={R1} fill="#fb7185" fillOpacity="0.4" stroke="#fb7185" strokeWidth="1" />
          {/* Target particle (blue) */}
          <circle cx={colX} cy={colY} r={R2} fill="#0ea5e9" stroke="#38bdf8" strokeWidth="1.2" />

          {/* Labels & AP Physics Theorem */}
          <text x="175" y="16" fill="#fb7185" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
            p₁ + p₂ = const
          </text>
          <text x="175" y="27" fill="#38bdf8" fontSize="7.5" fontFamily="monospace">
            θ₁ + θ₂ = 90° (Elastic)
          </text>
          <text x="24" y="82" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
            b = {b.toFixed(1)} px · α = {((alpha * 180) / Math.PI).toFixed(0)}°
          </text>
        </svg>
      );
    }

    case 5: {
      // Unit 5: Torque and Rotational Dynamics — Pivoted lever arm with perpendicular tail pointing toward cursor position
      const pivX = 85;
      const pivY = 46;
      const distToPiv = Math.hypot(targetX - pivX, targetY - pivY);
      // Line connecting pivot to moving particle changes length noticeably based on cursor distance (16px to 46px)
      const armLen = isHovered ? Math.max(16, Math.min(46, 12 + distToPiv * 0.44)) : 28;
      const cursorAngle = Math.atan2(targetY - pivY, targetX - pivX);
      const armAngle = cursorAngle * 0.72; // slight angular lag so cursor position creates a stable non-zero perpendicular offset
      const endX = pivX + Math.cos(armAngle) * armLen;
      const endY = pivY + Math.sin(armAngle) * armLen;

      // Tail MUST be perpendicular to circular path (tangent to circle), pointing toward cursor position:
      const perpProj = (-Math.sin(armAngle)) * (targetX - endX) + Math.cos(armAngle) * (targetY - endY);
      const sign = perpProj >= 0 ? 1 : -1;
      const tanX = sign * (-Math.sin(armAngle));
      const tanY = sign * Math.cos(armAngle);

      // Tail length changes based on speed of cursor (faster = longer)
      const tailLen = isHovered ? Math.max(12, Math.min(48, 14 + cursorSpeed * 0.45)) : 18;
      const tailEndX = endX + tanX * tailLen;
      const tailEndY = endY + tanY * tailLen;

      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Circular path guide with current radius */}
          <circle cx={pivX} cy={pivY} r={armLen} fill="none" stroke="#1e293b" strokeWidth="1.2" strokeDasharray="3 3" />
          {/* Lever Arm r connecting pivot to swing particle (noticeable length change) */}
          <line x1={pivX} y1={pivY} x2={endX} y2={endY} stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
          {/* Perpendicular Tail: strictly perpendicular to circular path, points towards cursor position, scales with speed */}
          <line x1={endX} y1={endY} x2={tailEndX} y2={tailEndY} stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx={tailEndX} cy={tailEndY} r="2.2" fill="#fbbf24" />
          {/* Pivot point */}
          <circle cx={pivX} cy={pivY} r="4.5" fill="#f8fafc" />
          {/* Swing particle */}
          <circle cx={endX} cy={endY} r="4.5" fill="#34d399" />
          <text x="178" y="18" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
            τ = r × F
          </text>
        </svg>
      );
    }

    case 6: {
      // Unit 6: Energy and Momentum of Rotating Systems — Orbiting body with perpendicular tail
      const cX = 125;
      const cY = 46;
      const distToCenter = Math.hypot(targetX - cX, targetY - cY);
      // Line connecting center and moving particle changes length with cursor distance (18px to 44px)
      const r = isHovered ? Math.max(18, Math.min(44, 14 + distToCenter * 0.38)) : 28;
      const cursorAng = Math.atan2(targetY - cY, targetX - cX);
      const orbitAng = cursorAng * 0.72; // slight angular lag so cursor position creates a stable non-zero perpendicular offset
      const satX = cX + Math.cos(orbitAng) * r;
      const satY = cY + Math.sin(orbitAng) * r;

      // Tail MUST be perpendicular to circular path (tangent to orbit), pointing toward cursor position
      const perpProj = (-Math.sin(orbitAng)) * (targetX - satX) + Math.cos(orbitAng) * (targetY - satY);
      const sign = perpProj >= 0 ? 1 : -1;
      const tanX = sign * (-Math.sin(orbitAng));
      const tanY = sign * Math.cos(orbitAng);

      // Tail length changes based on speed of cursor (faster = longer)
      const tailLen = isHovered ? Math.max(12, Math.min(48, 14 + cursorSpeed * 0.45)) : 18;
      const tailEndX = satX + tanX * tailLen;
      const tailEndY = satY + tanY * tailLen;

      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Orbit circular path */}
          <circle cx={cX} cy={cY} r={r} fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx={cX} cy={cY} r="6" fill="#0ea5e9" />
          {/* Radial line attaching particle to central pivot (length adapts to cursor distance) */}
          <line x1={cX} y1={cY} x2={satX} y2={satY} stroke="#64748b" strokeWidth="1.5" />
          {/* Perpendicular Tail: strictly perpendicular to circular path, points towards cursor position, scales with speed */}
          <line x1={satX} y1={satY} x2={tailEndX} y2={tailEndY} stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx={tailEndX} cy={tailEndY} r="2.2" fill="#34d399" />
          {/* Moving particle */}
          <circle cx={satX} cy={satY} r="4.5" fill="#34d399" />
          <text x="178" y="18" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
            L = Iω = const
          </text>
        </svg>
      );
    }

    case 7: {
      // Unit 7: Oscillations — Spring-mass SHM displaced by cursor X
      const wallX = 22;
      const massX = Math.max(68, Math.min(205, targetX));
      const coils = 7;
      const step = (massX - 12 - wallX) / coils;
      let springPoints = `${wallX},46 `;
      for (let i = 0; i < coils; i++) {
        const sx = wallX + (i + 0.25) * step;
        const sx2 = wallX + (i + 0.75) * step;
        springPoints += `${sx.toFixed(1)},34 ${sx2.toFixed(1)},58 `;
      }
      springPoints += `${massX - 12},46`;
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          <line x1={wallX} y1="24" x2={wallX} y2="68" stroke="#64748b" strokeWidth="3" />
          <line x1="130" y1="20" x2="130" y2="74" stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
          <polyline points={springPoints} fill="none" stroke="#f59e0b" strokeWidth="2" />
          <rect x={massX - 12} y="34" width="24" height="24" rx="4" fill="#10b981" />
          <text x="172" y="18" fill="#fcd34d" fontSize="9" fontFamily="monospace">
            F = -kx (SHM)
          </text>
        </svg>
      );
    }

    case 8: {
      // Unit 8: Electric Charges, Fields, and Gauss's Law — Source charge + Gaussian surface + cursor field vectors
      const srcX = 95;
      const srcY = 46;
      const rays = 8;
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Gaussian Surface dashed circle */}
          <circle cx={srcX} cy={srcY} r="28" fill="none" stroke="#10b981" strokeWidth="1.2" strokeDasharray="4 3" />
          {/* Electric Field lines bending toward cursor test charge */}
          {Array.from({ length: rays }).map((_, idx) => {
            const a = (idx / rays) * Math.PI * 2;
            const r1 = 10;
            const x1 = srcX + Math.cos(a) * r1;
            const y1 = srcY + Math.sin(a) * r1;
            const x2 = srcX + Math.cos(a) * 34 + (targetX - srcX) * 0.18;
            const y2 = srcY + Math.sin(a) * 34 + (targetY - srcY) * 0.18;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#38bdf8"
                strokeWidth="1.6"
              />
            );
          })}
          {/* Dipole interaction line to cursor */}
          <line x1={srcX} y1={srcY} x2={targetX} y2={targetY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
          <circle cx={srcX} cy={srcY} r="7" fill="#ef4444" />
          <text x={srcX - 4} y={srcY + 3} fill="#fff" fontSize="8" fontFamily="monospace">
            +Q
          </text>
          <circle cx={targetX} cy={targetY} r="5" fill="#38bdf8" />
          <text x="175" y="18" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
            ∮E·dA = Q/ε₀
          </text>
        </svg>
      );
    }

    case 9: {
      // Unit 9: Electric Potential — Equipotential contour rings around cursor probe & -∇V arrow
      const gradDx = (130 - targetX) * 0.35;
      const gradDy = (46 - targetY) * 0.35;
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {[14, 26, 40].map((rad, i) => (
            <circle
              key={rad}
              cx={targetX}
              cy={targetY}
              r={rad}
              fill="none"
              stroke={i === 0 ? '#22d3ee' : i === 1 ? '#0ea5e9' : '#1e293b'}
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />
          ))}
          <line
            x1={targetX}
            y1={targetY}
            x2={targetX + gradDx}
            y2={targetY + gradDy}
            stroke="#f59e0b"
            strokeWidth="2.2"
          />
          <circle cx={targetX} cy={targetY} r="4.5" fill="#22d3ee" />
          <text x="180" y="18" fill="#67e8f9" fontSize="9" fontFamily="monospace">
            E = -∇V
          </text>
        </svg>
      );
    }

    case 10: {
      // Unit 10: Conductors and Capacitors — Parallel plates + Dielectric slab following cursor
      const dielecX = Math.max(60, Math.min(160, targetX - 20));
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Top Plate (+Q) and Bottom Plate (-Q) */}
          <rect x="52" y="18" width="140" height="5" fill="#ef4444" rx="2" />
          <rect x="52" y="68" width="140" height="5" fill="#38bdf8" rx="2" />
          {/* Uniform internal E-field arrows */}
          {[70, 98, 126, 154, 180].map(lx => (
            <line
              key={lx}
              x1={lx}
              y1="25"
              x2={lx}
              y2="66"
              stroke="#38bdf8"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
          ))}
          {/* Cursor-positioned Dielectric Slab κ */}
          <rect
            x={dielecX}
            y="28"
            width="44"
            height="35"
            rx="3"
            fill="rgba(16, 185, 129, 0.28)"
            stroke="#10b981"
            strokeWidth="1.6"
          />
          <text x={dielecX + 16} y="49" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
            κ
          </text>
          <text x="198" y="20" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
            C = κε₀A/d
          </text>
        </svg>
      );
    }

    case 11: {
      // Unit 11: Electric Circuits — Closed loop with moving current dots responding to cursor
      const offset = (cx * 28) % 14;
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          <rect
            x="44"
            y="20"
            width="156"
            height="52"
            rx="6"
            fill="none"
            stroke="#475569"
            strokeWidth="2"
          />
          {/* Resistor Zigzag on top wire */}
          <polyline
            points="98,20 104,13 112,27 120,13 128,27 136,13 142,20"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.2"
          />
          {/* Charge carriers shifting with cursor */}
          {[60, 88, 156, 182].map(bx => (
            <circle key={bx} cx={bx + offset - 7} cy="72" r="3" fill="#38bdf8" />
          ))}
          {/* Voltage probe at cursor */}
          <circle cx={targetX} cy={targetY} r="4" fill="#fbbf24" />
          <text x="188" y="16" fill="#fcd34d" fontSize="9" fontFamily="monospace">
            ∑ΔV = 0
          </text>
        </svg>
      );
    }

    case 12: {
      // Unit 12: Magnetic Fields and Electromagnetism — B-field lattice & Lorentz F = qv x B
      const vx = (targetX - 130) * 0.38;
      const vy = (targetY - 46) * 0.38;
      // Perpendicular magnetic force F_B = v x B
      const fbx = -vy * 0.85;
      const fby = vx * 0.85;
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Uniform B-field crosses */}
          {[40, 85, 130, 175, 220].map(bx =>
            [26, 66].map(by => (
              <text key={`${bx}-${by}`} x={bx} y={by} fill="#334155" fontSize="10" fontFamily="monospace">
                ×
              </text>
            ))
          )}
          {/* Velocity vector v */}
          <line x1={targetX} y1={targetY} x2={targetX + vx} y2={targetY + vy} stroke="#10b981" strokeWidth="2.2" />
          {/* Perpendicular Lorentz Force vector F_B */}
          <line x1={targetX} y1={targetY} x2={targetX + fbx} y2={targetY + fby} stroke="#f43f5e" strokeWidth="2.2" />
          <circle cx={targetX} cy={targetY} r="5" fill="#fb7185" />
          <text x="172" y="18" fill="#fda4af" fontSize="9" fontFamily="monospace">
            F = q(v × B)
          </text>
        </svg>
      );
    }

    default: {
      // Unit 13: Electromagnetic Induction — Bar magnet following cursor near conductive coil
      const magX = Math.max(30, Math.min(145, targetX - 24));
      const coilX = 185;
      const fluxStrength = Math.max(0.2, 1 - Math.abs( coilX - (magX + 36) ) / 140);
      return (
        <svg viewBox="0 0 260 92" className="w-full h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
          {/* Magnetic Flux Lines */}
          <ellipse
            cx={(magX + 36 + coilX) * 0.5}
            cy="46"
            rx="42"
            ry="22"
            fill="none"
            stroke={`rgba(56, 189, 248, ${fluxStrength.toFixed(2)})`}
            strokeWidth="1.6"
            strokeDasharray="4 2"
          />
          {/* Bar Magnet N-S following cursor */}
          <rect x={magX} y="36" width="22" height="20" fill="#3b82f6" rx="2" />
          <rect x={magX + 22} y="36" width="22" height="20" fill="#ef4444" rx="2" />
          <text x={magX + 28} y="49" fill="#fff" fontSize="9" fontFamily="monospace">
            N
          </text>
          {/* Conductive Induction Coil */}
          <ellipse
            cx={coilX}
            cy="46"
            rx="12"
            ry="28"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
          />
          <text x="168" y="18" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
            ℰ = -dΦ_B/dt
          </text>
        </svg>
      );
    }
  }
};

interface ModelCatalogPortalProps {
  activeCourse: PhysicsCourseId;
  onChangeCourse: (course: PhysicsCourseId) => void;
  onSelectUnit: (unit: PhysicsUnitModule) => void;
  onOpenClassroom: () => void;
  onOpenStudentAccount?: () => void;
  onOpenSavedScenes: () => void;
  onOpenGuidedLab: () => void;
  onOpenTheory: () => void;
  onHeaderVisibilityChange?: (visible: boolean) => void;
  currentUser: UserProfile;
  studentCount: number;
  submissionCount: number;
}

export const ModelCatalogPortal: React.FC<ModelCatalogPortalProps> = ({
  activeCourse,
  onChangeCourse,
  onSelectUnit,
  onOpenClassroom,
  onOpenStudentAccount,
  onOpenSavedScenes,
  onOpenGuidedLab,
  onOpenTheory,
  onHeaderVisibilityChange,
  currentUser,
  studentCount,
  submissionCount,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef<number>(0);

  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [cursorSpeed, setCursorSpeed] = useState(0);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [cardCoords, setCardCoords] = useState<
    Record<string, { x: number; y: number; rx: number; ry: number; normX: number; normY: number }>
  >({});

  const isMechanics = activeCourse === 'mechanics';
  const activeUnits = isMechanics ? MECHANICS_UNITS : EM_UNITS;

  // Handle scroll direction to hide top navigation pods when scrolling down to modules
  // and reveal them when scrolling back up
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const currentTop = e.currentTarget.scrollTop;
    const delta = currentTop - lastScrollTopRef.current;

    if (currentTop < 50) {
      onHeaderVisibilityChange?.(true);
    } else if (delta > 5 && currentTop > 70) {
      onHeaderVisibilityChange?.(false);
    } else if (delta < -5) {
      onHeaderVisibilityChange?.(true);
    }

    lastScrollTopRef.current = currentTop;
  };

  // Interactive Cursor-Following Physics Canvas (Mechanics Orbital Gravity Well vs. E&M Dipole Field)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = { x: width * 0.5, y: height * 0.35, vx: 0, vy: 0, active: false };
    const smoothMouse = { x: width * 0.5, y: height * 0.35 };

    const particles = Array.from({ length: 44 }, (_, i) => {
      const x = Math.random() * width;
      const y = Math.random() * height;
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * (isMechanics ? 1.4 : 0.45),
        vy: (Math.random() - 0.5) * (isMechanics ? 1.4 : 0.45),
        q: i % 2 === 0 ? 1 : -1,
        mass: 1 + (i % 3) * 0.6,
        radius: 1.6 + Math.random() * 1.9,
        trail: [{ x, y }],
      };
    });

    const handleMouseMove = (e: MouseEvent) => {
      const dvx = e.clientX - mouse.x;
      const dvy = e.clientY - mouse.y;
      mouse.vx = dvx;
      mouse.vy = dvy;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      setCursorPos({ x: e.clientX, y: e.clientY });
      setCursorSpeed(Math.min(99.9, Math.hypot(dvx, dvy) * 0.8));
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize', handleResize);

    const render = (time: number) => {
      animId = requestAnimationFrame(render);
      const t = time * 0.001;

      smoothMouse.x += (mouse.x - smoothMouse.x) * 0.09;
      smoothMouse.y += (mouse.y - smoothMouse.y) * 0.09;

      ctx.clearRect(0, 0, width, height);

      if (!isMechanics) {
        // E&M MODE: ELECTROSTATIC DIPOLE VECTOR LATTICE & LORENTZ CHARGES
        const grad = ctx.createRadialGradient(
          smoothMouse.x,
          smoothMouse.y,
          10,
          smoothMouse.x,
          smoothMouse.y,
          420
        );
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.13)');
        grad.addColorStop(0.45, 'rgba(14, 165, 233, 0.04)');
        grad.addColorStop(1, 'rgba(5, 8, 17, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const spacing = 64;
        const cols = Math.ceil(width / spacing) + 1;
        const rows = Math.ceil(height / spacing) + 1;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const gx = c * spacing;
            const gy = r * spacing;
            const dx = smoothMouse.x - gx;
            const dy = smoothMouse.y - gy;
            const dist = Math.sqrt(dx * dx + dy * dy);

            const influence = Math.max(0, 1 - dist / 460);
            const baseAngle =
              Math.sin(gx * 0.003 + t * 0.6) * Math.cos(gy * 0.003 + t * 0.4) * Math.PI;
            const targetAngle = Math.atan2(dy, dx);
            const angle = baseAngle * (1 - influence) + targetAngle * influence;

            const len = 7 + influence * 11;
            const ex = gx + Math.cos(angle) * len;
            const ey = gy + Math.sin(angle) * len;

            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.lineTo(ex, ey);
            const alpha = 0.06 + influence * 0.32;
            ctx.strokeStyle =
              influence > 0.35
                ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
                : `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1 + influence * 0.8;
            ctx.stroke();

            if (influence > 0.15) {
              ctx.beginPath();
              ctx.arc(ex, ey, 1.3 + influence * 1.1, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(56, 189, 248, ${(influence * 0.55).toFixed(3)})`;
              ctx.fill();
            }
          }
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = smoothMouse.x - p.x;
          const dy = smoothMouse.y - p.y;
          const d = Math.sqrt(dx * dx + dy * dy + 1200);

          if (d < 320) {
            const force = (p.q * 18) / (d * d);
            p.vx += (dx / d) * force + (-dy / d) * 0.015;
            p.vy += (dy / d) * force + (dx / d) * 0.015;
          }

          p.vx *= 0.97;
          p.vy *= 0.97;
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.q > 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(245, 158, 11, 0.4)';
          ctx.fill();
        }
      } else {
        // MECHANICS MODE: GRAVITATIONAL POTENTIAL WELL, KEPLER ORBITS & PHASE SPACE
        const grad = ctx.createRadialGradient(
          smoothMouse.x,
          smoothMouse.y,
          8,
          smoothMouse.x,
          smoothMouse.y,
          450
        );
        grad.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
        grad.addColorStop(0.45, 'rgba(20, 184, 166, 0.05)');
        grad.addColorStop(0.8, 'rgba(168, 85, 247, 0.02)');
        grad.addColorStop(1, 'rgba(4, 11, 9, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        [68, 136, 220].forEach((radius, idx) => {
          ctx.beginPath();
          ctx.arc(smoothMouse.x, smoothMouse.y, radius + Math.sin(t * 1.5 + idx) * 3, 0, Math.PI * 2);
          ctx.strokeStyle =
            idx === 0
              ? 'rgba(16, 185, 129, 0.14)'
              : idx === 1
              ? 'rgba(20, 184, 166, 0.09)'
              : 'rgba(245, 158, 11, 0.05)';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 7]);
          ctx.stroke();
          ctx.setLineDash([]);
        });

        const spacing = 64;
        const cols = Math.ceil(width / spacing) + 1;
        const rows = Math.ceil(height / spacing) + 1;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const gx = c * spacing;
            const gy = r * spacing;
            const dx = smoothMouse.x - gx;
            const dy = smoothMouse.y - gy;
            const dist = Math.sqrt(dx * dx + dy * dy);

            const influence = Math.max(0, 1 - dist / 480);
            const harmonicWave =
              Math.cos(gx * 0.003 + t * 0.7) * Math.sin(gy * 0.003 + t * 0.5) * Math.PI;
            const radialAngle = Math.atan2(dy, dx);
            const orbitalTangent = radialAngle + Math.PI * 0.36;
            const angle = harmonicWave * (1 - influence) + orbitalTangent * influence;

            const len = 7 + influence * 12;
            const ex = gx + Math.cos(angle) * len;
            const ey = gy + Math.sin(angle) * len;

            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.lineTo(ex, ey);
            const alpha = 0.06 + influence * 0.34;
            ctx.strokeStyle =
              influence > 0.35
                ? `rgba(16, 185, 129, ${alpha.toFixed(3)})`
                : `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1 + influence * 0.85;
            ctx.stroke();

            if (influence > 0.15) {
              ctx.beginPath();
              ctx.arc(ex, ey, 1.3 + influence * 1.15, 0, Math.PI * 2);
              ctx.fillStyle =
                (r + c) % 3 === 0
                  ? `rgba(245, 158, 11, ${(influence * 0.55).toFixed(3)})`
                  : `rgba(16, 185, 129, ${(influence * 0.58).toFixed(3)})`;
              ctx.fill();
            }
          }
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = smoothMouse.x - p.x;
          const dy = smoothMouse.y - p.y;
          const dSq = dx * dx + dy * dy + 1600;
          const d = Math.sqrt(dSq);

          if (d < 420) {
            const gPull = (36 * p.mass) / dSq;
            const swirl = 0.032 / Math.max(1, d * 0.015);
            p.vx += (dx / d) * gPull + (-dy / d) * swirl * p.q;
            p.vy += (dy / d) * gPull + (dx / d) * swirl * p.q;
          }

          p.vx *= 0.985;
          p.vy *= 0.985;
          p.x += p.vx;
          p.y += p.vy;

          let wrapped = false;
          if (p.x < 0) {
            p.x = width;
            wrapped = true;
          }
          if (p.x > width) {
            p.x = 0;
            wrapped = true;
          }
          if (p.y < 0) {
            p.y = height;
            wrapped = true;
          }
          if (p.y > height) {
            p.y = 0;
            wrapped = true;
          }

          if (wrapped) {
            p.trail = [{ x: p.x, y: p.y }];
          } else {
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 9) p.trail.shift();
          }

          if (p.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let k = 1; k < p.trail.length; k++) {
              ctx.lineTo(p.trail[k].x, p.trail[k].y);
            }
            ctx.strokeStyle =
              p.q > 0 ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.20)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.q > 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(245, 158, 11, 0.48)';
          ctx.fill();
        }
      }
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMechanics]);

  const handleCardMouseMove = (id: string, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const rx = ((y - cy) / cy) * -5.0;
    const ry = ((x - cx) / cx) * 5.0;
    const normX = rect.width > 0 ? x / rect.width : 0.5;
    const normY = rect.height > 0 ? y / rect.height : 0.5;
    setCardCoords(prev => ({ ...prev, [id]: { x, y, rx, ry, normX, normY } }));
  };

  // Global normalized cursor fallback so unit previews also subtly respond when moving cursor across page.
  // Defaults deterministically to 0.5 on SSR and initial client hydration to prevent hydration mismatch.
  const globalNormX =
    cursorPos && typeof window !== 'undefined' && window.innerWidth > 0
      ? Math.max(0.1, Math.min(0.9, cursorPos.x / window.innerWidth))
      : 0.5;
  const globalNormY =
    cursorPos && typeof window !== 'undefined' && window.innerHeight > 0
      ? Math.max(0.1, Math.min(0.9, cursorPos.y / window.innerHeight))
      : 0.5;

  const cedUrl = isMechanics
    ? 'https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-course-and-exam-description.pdf'
    : 'https://apcentral.collegeboard.org/media/pdf/ap-physics-c-electricity-and-magnetism-course-and-exam-description.pdf';

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className={`relative w-full h-full overflow-y-auto overflow-x-hidden text-slate-100 scroll-smooth transition-colors duration-500 ${
        isMechanics ? 'bg-[#040b09]' : 'bg-[#050811]'
      }`}
    >
      {/* Interactive Cursor-Responsive Background Canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />

      {/* Main Scrollable Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-10 pt-24 pb-28 space-y-20">
        {/* ================================================================= */}
        {/* AP PHYSICS C CURRICULUM PAGE SWITCHER (MECHANICS LEFT, E&M RIGHT) */}
        {/* ================================================================= */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2 rounded-2xl bg-[#091220]/85 border border-white/10 backdrop-blur-xl shadow-2xl">
          <div className="flex items-center gap-2 px-3 py-1">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isMechanics ? 'bg-emerald-400' : 'bg-sky-400'
              }`}
            />
            <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
              Select AP Physics C Curriculum Page:
            </span>
          </div>

          {/* Mechanics on Left, E&M on Right */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full sm:w-auto">
            <button
              onClick={() => onChangeCourse('mechanics')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                isMechanics
                  ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              <span>AP Physics C: Mechanics</span>
            </button>

            <button
              onClick={() => onChangeCourse('em')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                !isMechanics
                  ? 'bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>AP Physics C: Electricity &amp; Magnetism</span>
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* HERO SECTION (ADAPTS TO MECHANICS OR E&M PAGE)                    */}
        {/* ================================================================= */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pt-2">
          <div className="lg:col-span-7 space-y-6">
            <div
              className={`flex items-center space-x-2.5 text-xs font-mono tracking-wide ${
                isMechanics ? 'text-emerald-400' : 'text-sky-400'
              }`}
            >
              <span>
                {isMechanics
                  ? 'AP PHYSICS C · CLASSICAL MECHANICS'
                  : 'AP PHYSICS C · ELECTRICITY & MAGNETISM'}
              </span>
              <span>·</span>
              <span className="text-slate-400">INTERACTIVE 3D LABORATORY</span>
            </div>

            {isMechanics ? (
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.06]">
                Calculus-Based{' '}
                <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
                  Classical Mechanics
                </span>{' '}
                &amp; Dynamics.
              </h1>
            ) : (
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.06]">
                Calculus-Based{' '}
                <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                  Electricity &amp; Magnetism
                </span>{' '}
                &amp; Field Theory.
              </h1>
            )}

            <p className="text-base sm:text-lg text-slate-300/90 max-w-2xl leading-relaxed font-normal">
              {isMechanics
                ? 'A calculus-based college physics laboratory exploring kinematics, Newton’s laws of motion, work, energy, power, systems of particles, linear momentum, rotational dynamics, and oscillations. Select any of the 7 core units below to explore foundational subtopics and high-fidelity 3D numerical simulations.'
                : 'A calculus-based college physics laboratory exploring electric charges, Gauss’s law, electric potential, conductors, dielectrics and capacitors, direct-current and transient circuits, magnetic fields, and electromagnetic induction. Select any of the 6 core units below to explore foundational subtopics and high-fidelity 3D numerical simulations.'}
            </p>

            {/* Single Primary Button Linking to Official College Board CED & Formula Sheet */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href={cedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`group px-5 py-3 rounded-xl font-bold text-sm transition-all duration-200 flex items-center space-x-2.5 shadow-lg ${
                  isMechanics
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-emerald-500/20'
                    : 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-sky-500/20'
                }`}
              >
                <span>See Course &amp; Exam Description / Get Formula Sheet</span>
                <ExternalLink className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>

            {/* Quiet Unboxed Metadata */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-2 font-mono">
              {isMechanics ? (
                <>
                  <span>Units 1–7 (7 Mechanics Modules)</span>
                  <span>·</span>
                  <span>Cursor-Reactive Unit Previews</span>
                  <span>·</span>
                  <span>Subtopic Simulation Directory</span>
                </>
              ) : (
                <>
                  <span>Units 8–13 (6 E&amp;M Modules)</span>
                  <span>·</span>
                  <span>Cursor-Reactive Unit Previews</span>
                  <span>·</span>
                  <span>Subtopic Simulation Directory</span>
                </>
              )}
            </div>
          </div>

          {/* Right Hero Interactive Cursor-Reactive Telemetry Card */}
          <div className="lg:col-span-5">
            <div
              onClick={() => onSelectUnit(activeUnits[0])}
              className={`group cursor-pointer relative rounded-2xl border p-6 backdrop-blur-xl shadow-2xl transition-all duration-300 overflow-hidden ${
                isMechanics
                  ? 'bg-[#071612]/85 border-emerald-500/20 hover:border-emerald-400/50'
                  : 'bg-[#0a1122]/85 border-white/10 hover:border-sky-400/40'
              }`}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
                <div>
                  <div
                    className={`text-xs font-mono ${
                      isMechanics ? 'text-emerald-400' : 'text-sky-400'
                    }`}
                  >
                    {isMechanics
                      ? 'LIVE GRAVITATIONAL & ORBITAL PREVIEW'
                      : 'LIVE FIELD PREVIEW'}
                  </div>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {isMechanics
                      ? 'Cursor Central-Force Attractor'
                      : 'Cursor Dipole Vector Response'}
                  </h3>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center group-hover:scale-110 transition-transform ${
                    isMechanics
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-sky-500/10 border-sky-500/30 text-sky-400'
                  }`}
                >
                  {isMechanics ? (
                    <Orbit className="w-5 h-5" />
                  ) : (
                    <Compass className="w-5 h-5" />
                  )}
                </div>
              </div>

              {/* Interactive Live Coordinate Readout Following User's Cursor */}
              <div className="grid grid-cols-2 gap-3 font-mono text-xs mb-5">
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="text-[10px] text-slate-400">
                    {isMechanics ? 'ATTRACTOR COM (X, Y)' : 'CURSOR FIELD VECTOR (X, Y)'}
                  </div>
                  <div
                    className={`text-sm font-bold mt-1 ${
                      isMechanics ? 'text-emerald-300' : 'text-sky-300'
                    }`}
                  >
                    ({(((cursorPos?.x ?? 720) * 0.04) - 28).toFixed(1)}m, {(((cursorPos?.y ?? 400) * 0.04) - 16).toFixed(1)}m)
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="text-[10px] text-slate-400">
                    {isMechanics ? 'CURSOR KINEMATIC |v|' : 'INTEGRATOR STEP (Δt)'}
                  </div>
                  <div className="text-sm font-bold text-amber-300 mt-1">
                    {isMechanics ? `${cursorSpeed.toFixed(1)} m/s · ΔE = 0` : '2.00 ms · Fixed RK4'}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed mb-5">
                {isMechanics
                  ? 'Move your cursor across the page to shift the gravitational potential well, or click any Unit module below to open its subtopics page.'
                  : 'Move your cursor across the page to deflect the background electrostatic vector field, or click any Unit module below to open its subtopics page.'}
              </p>

              <div
                className={`flex items-center justify-between text-xs font-semibold pt-2 border-t border-white/10 ${
                  isMechanics ? 'text-emerald-300' : 'text-sky-300'
                }`}
              >
                <span>
                  Open {activeUnits[0].title}
                </span>
                <span className="font-mono">→</span>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* UNIT MODULE SELECTION DIRECTORY                                   */}
        {/* ================================================================= */}
        <section id="unit-directory" className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <div
                className={`text-xs font-mono uppercase tracking-wider ${
                  isMechanics ? 'text-emerald-400' : 'text-sky-400'
                }`}
              >
                01. {isMechanics ? 'AP Physics C: Mechanics Units (1–7)' : 'AP Physics C: E&M Units (8–13)'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1 tracking-tight">
                {isMechanics
                  ? 'Select a Mechanics Unit Module'
                  : 'Select an Electricity & Magnetism Unit Module'}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Each unit card includes a cursor-responsive preliminary physics interaction and leads to its unit subtopics page.
              </p>
            </div>

            <div className="text-xs font-mono text-slate-400">
              {activeUnits.length} Curriculum Units
            </div>
          </div>

          {/* Interactive Cursor-Tracking Unit Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeUnits.map(unit => {
              const coords = cardCoords[unit.id] || {
                x: 180,
                y: 120,
                rx: 0,
                ry: 0,
                normX: globalNormX,
                normY: globalNormY,
              };
              const isHovered = hoveredCardId === unit.id;
              const liveSimCount = unit.subtopics.filter(s => Boolean(s.simulation)).length;

              const accentBorder =
                unit.accentColor === 'amber'
                  ? 'hover:border-amber-400/50'
                  : unit.accentColor === 'emerald'
                  ? 'hover:border-emerald-400/50'
                  : unit.accentColor === 'rose'
                  ? 'hover:border-rose-400/40'
                  : 'hover:border-sky-400/50';

              const spotlightColor =
                unit.accentColor === 'amber'
                  ? 'rgba(245, 158, 11, 0.14)'
                  : unit.accentColor === 'emerald'
                  ? 'rgba(16, 185, 129, 0.15)'
                  : unit.accentColor === 'rose'
                  ? 'rgba(244, 63, 94, 0.12)'
                  : 'rgba(56, 189, 248, 0.14)';

              return (
                <div
                  key={unit.id}
                  onClick={() => onSelectUnit(unit)}
                  onMouseEnter={() => setHoveredCardId(unit.id)}
                  onMouseLeave={() => setHoveredCardId(null)}
                  onMouseMove={e => handleCardMouseMove(unit.id, e)}
                  style={{
                    transform: isHovered
                      ? `perspective(900px) rotateX(${coords.rx.toFixed(2)}deg) rotateY(${coords.ry.toFixed(2)}deg) translateY(-4px)`
                      : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)',
                    backgroundImage: isHovered
                      ? `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 75%)`
                      : undefined,
                  }}
                  className={`group cursor-pointer relative rounded-2xl p-6 transition-all duration-200 flex flex-col justify-between ${
                    isMechanics
                      ? `bg-[#071511]/90 border border-emerald-500/20 ${accentBorder} shadow-xl`
                      : `bg-[#0a1224]/90 border border-white/15 ${accentBorder} shadow-xl`
                  }`}
                >
                  <div className="space-y-4">
                    {/* Top Row: Unit Code & Subtopic Count */}
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className={isMechanics ? 'text-emerald-400' : 'text-sky-400'}>
                        {unit.code}
                      </span>
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        <span>
                          {unit.subtopics.length} Subtopics
                          {liveSimCount > 0 ? ` · ${liveSimCount} Live 3D` : ''}
                        </span>
                      </span>
                    </div>

                    {/* Unit Title */}
                    <h3
                      className={`text-xl font-bold text-white transition-colors ${
                        isMechanics ? 'group-hover:text-emerald-300' : 'group-hover:text-sky-300'
                      }`}
                    >
                      {unit.title}
                    </h3>

                    {/* Preliminary Cursor-Following Physics Interaction for this Unit */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>CURSOR INTERACTION PREVIEW</span>
                        <span className={isHovered ? 'text-emerald-300' : 'text-slate-500'}>
                          {isHovered ? 'ACTIVE TRACKING' : 'MOVE CURSOR'}
                        </span>
                      </div>
                      <UnitCursorInteraction
                        unitNumber={unit.unitNumber}
                        normX={isHovered ? coords.normX : globalNormX}
                        normY={isHovered ? coords.normY : globalNormY}
                        isHovered={isHovered}
                        cursorSpeed={isHovered ? cursorSpeed : 0}
                      />
                    </div>

                    {/* Governing Law in Handwritten Math Notation */}
                    <div className="px-3.5 py-2 rounded-xl bg-black/50 border border-white/[0.07] flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase shrink-0">
                        Unit Law
                      </span>
                      <span
                        className={`text-xs font-bold truncate ${
                          isMechanics ? 'text-emerald-300' : 'text-sky-300'
                        }`}
                      >
                        <MathFormula rawLatex={unit.equation} fallbackText={unit.equation} />
                      </span>
                    </div>
                  </div>

                  <div className="pt-5 mt-5 border-t border-white/10 flex items-center justify-between text-xs font-bold">
                    <span
                      className={
                        isMechanics
                          ? 'text-emerald-400 group-hover:text-emerald-300'
                          : 'text-sky-400 group-hover:text-sky-300'
                      }
                    >
                      Open {unit.code} Subtopics Page
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-white transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================= */}
        {/* 02. CLASSROOM ADMINISTRATION & LAB WORKFLOW LAYER                 */}
        {/* ================================================================= */}
        <section className="space-y-6">
          <div className="border-b border-white/10 pb-5">
            <div className="text-xs font-mono text-amber-400 uppercase tracking-wider">
              02. Academic Layer &amp; Teacher Administration
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1 tracking-tight">
              Classroom Administration, Lab Reports &amp; Saved Scenes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {currentUser.role === 'instructor' ? (
              <div
                onClick={onOpenClassroom}
                className={`group cursor-pointer rounded-2xl border border-white/15 hover:border-amber-400/50 p-6 transition-all duration-200 flex flex-col justify-between shadow-xl ${
                  isMechanics ? 'bg-[#071612]/90' : 'bg-[#0a1224]/90'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-amber-400">
                      INSTRUCTOR ADMINISTRATION
                    </span>
                    <Users className="w-5 h-5 text-amber-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors">
                    Class Roster &amp; Student Management
                  </h3>
                  <p className="text-xs text-slate-300/85 leading-relaxed">
                    View all enrolled students in {currentUser.className}, enroll new students,
                    remove students from the roster, reset submissions, and grade 3D lab reports.
                  </p>
                </div>
                <div className="pt-5 mt-5 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">
                    {studentCount} Students · {submissionCount} Submissions
                  </span>
                  <span className="text-amber-400 font-sans font-bold flex items-center gap-1">
                    <span>Manage Class</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ) : (
              <div
                onClick={onOpenStudentAccount}
                className={`group cursor-pointer rounded-2xl border border-white/15 hover:border-cyan-400/50 p-6 transition-all duration-200 flex flex-col justify-between shadow-xl ${
                  isMechanics ? 'bg-[#071612]/90' : 'bg-[#0a1224]/90'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-cyan-400">
                      STUDENT ACADEMIC ENROLLMENT
                    </span>
                    <GraduationCap className="w-5 h-5 text-cyan-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                    My Course &amp; Account Choices
                  </h3>
                  <p className="text-xs text-slate-300/85 leading-relaxed">
                    Enrolled as student {formatAccountDisplayName(currentUser)} in {currentUser.className}. Instructor:
                    Dr. Robert Vance (Demo). Manage your account choices, reset progress, or manage device
                    logins.
                  </p>
                </div>
                <div className="pt-5 mt-5 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Student Profile · Active</span>
                  <span className="text-cyan-400 font-sans font-bold flex items-center gap-1">
                    <span>Account Choices</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            )}

            {/* Guided Lab Report Card */}
            <div
              onClick={onOpenGuidedLab}
              className={`group cursor-pointer rounded-2xl border border-white/15 hover:border-sky-400/50 p-6 transition-all duration-200 flex flex-col justify-between shadow-xl ${
                isMechanics ? 'bg-[#071612]/90' : 'bg-[#0a1224]/90'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-sky-400">CURRICULUM ASSESSMENT</span>
                  <ClipboardList className="w-5 h-5 text-sky-400" />
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-sky-300 transition-colors">
                  Lab 01: Coulomb Inverse-Square Verification
                </h3>
                <p className="text-xs text-slate-300/85 leading-relaxed">
                  Record experimental separation trials, compute analytical vs. simulated percent
                  error, attach live 3D scene snapshots, and submit for instructor grading.
                </p>
              </div>
              <div className="pt-5 mt-5 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">100 Point Rubric</span>
                <span className="text-sky-400 font-sans font-bold flex items-center gap-1">
                  <span>Open Lab Sheet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            {/* Saved Scenes & Theory Guide */}
            <div
              onClick={onOpenSavedScenes}
              className={`group cursor-pointer rounded-2xl border border-white/15 hover:border-emerald-400/50 p-6 transition-all duration-200 flex flex-col justify-between shadow-xl ${
                isMechanics ? 'bg-[#071612]/90' : 'bg-[#0a1224]/90'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-emerald-400">SNAPSHOT REPOSITORY</span>
                  <FolderOpen className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                  Saved 3D Experiments &amp; JSON Snapshots
                </h3>
                <p className="text-xs text-slate-300/85 leading-relaxed">
                  Save custom charge arrangements and circuit topologies, export portable JSON scene
                  files, or restore auto-saved sessions across layers.
                </p>
              </div>
              <div className="pt-5 mt-5 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onOpenTheory();
                  }}
                  className="text-slate-300 hover:text-white underline font-sans"
                >
                  Read Calculus Theory Guide
                </button>
                <span className="text-emerald-400 font-sans font-bold flex items-center gap-1">
                  <span>Open Vault</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
