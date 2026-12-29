/**
 * Editorial copy and pure GPU-composited scroll-choreography math for the
 * homepage scroll-driven unit showcase (Mechanics Units 1–7, E&M Units 8–13).
 */

export interface UnitShowcaseCopy {
  unitNumber: number;
  /** Short editorial headline (sentence case, no punctuation gimmick) */
  headline: string;
  /** Brief conceptual overview (1–2 crisp active-voice sentences) */
  overview: string;
  /** Plain-language direct manipulation cue displayed below the stage */
  interactionCue: string;
  /** Concise active-voice button label */
  ctaLabel: string;
}

export const UNIT_SHOWCASE_COPY: Record<number, UnitShowcaseCopy> = {
  1: {
    unitNumber: 1,
    headline: 'Motion, written in calculus',
    overview:
      'Position, velocity, and acceleration form a single chain of derivatives and integrals. Reshape the launch vector to see how air resistance bends a projectile away from its ideal parabola.',
    interactionCue: 'Drag the launch arrow · Toggle air drag',
    ctaLabel: 'Open Kinematics',
  },
  2: {
    unitNumber: 2,
    headline: 'Forces govern every change in velocity',
    overview:
      'Draw every interaction acting on a body and resolve them along the axis of motion. Tilt the ramp past static breakaway to watch gravity overcome friction and accelerate the block.',
    interactionCue: 'Drag the ramp angle · Toggle surface friction',
    ctaLabel: 'Open Dynamics',
  },
  3: {
    unitNumber: 3,
    headline: 'Energy transforms without disappearing',
    overview:
      'Conservative forces store work inside a potential energy landscape U(x), trading height for speed as a body moves. Pull the bead up the well and release it to watch kinetic and potential energy stay in lockstep.',
    interactionCue: 'Drag and release the bead · Toggle damping',
    ctaLabel: 'Open Work & Energy',
  },
  4: {
    unitNumber: 4,
    headline: 'Isolated systems keep total momentum',
    overview:
      'Internal collision forces come in equal and opposite pairs, so the vector sum of momentum stays unchanged even when kinetic energy is lost to heat. Adjust the incoming mass or speed and fire an elastic or sticky collision.',
    interactionCue: 'Drag velocity or mass · Toggle elastic / inelastic',
    ctaLabel: 'Open Linear Momentum',
  },
  5: {
    unitNumber: 5,
    headline: 'Lever arm turns force into rotation',
    overview:
      'Only the force component perpendicular to the lever arm produces torque, accelerating a rigid body by α = τ/I. Drag the force tip around the beam to see the perpendicular lever arm and rotation respond.',
    interactionCue: 'Drag the force tip along the beam · Flip direction',
    ctaLabel: 'Open Rotational Dynamics',
  },
  6: {
    unitNumber: 6,
    headline: 'Pull mass inward, spin faster',
    overview:
      'With zero external torque, angular momentum L = Iω remains constant as geometry changes. Slide the masses toward the central axis to cut rotational inertia and watch angular speed and kinetic energy climb.',
    interactionCue: 'Drag the radial mass slider inward or outward',
    ctaLabel: 'Open Rotating Systems',
  },
  7: {
    unitNumber: 7,
    headline: 'Linear restoring forces breed pure rhythm',
    overview:
      'Whenever force pulls opposite displacement in proportion to stretch, motion settles into simple harmonic oscillation whose period depends only on mass and stiffness. Pull and release the mass to trace its live waveform.',
    interactionCue: 'Pull and release the mass · Adjust spring stiffness',
    ctaLabel: 'Open Oscillations',
  },
  8: {
    unitNumber: 8,
    headline: 'Charges sculpt the space around them',
    overview:
      'Every charge contributes to the electric field by superposition, while Gauss’s law links the flux leaving any closed surface strictly to the charge enclosed. Drag the charges to warp the vector lattice and field lines live.',
    interactionCue: 'Drag either charge · Switch dipole or like charges',
    ctaLabel: 'Open Electrostatics',
  },
  9: {
    unitNumber: 9,
    headline: 'Fields point downhill in potential',
    overview:
      'Scalar electric potential replaces vector sums with an energy landscape whose contour lines sit perpendicular to the field everywhere. Move the test probe across the equipotentials to read V and watch E = −∇V steer downhill.',
    interactionCue: 'Drag the probe across equipotentials · Flip source sign',
    ctaLabel: 'Open Electric Potential',
  },
  10: {
    unitNumber: 10,
    headline: 'Store energy inside the field itself',
    overview:
      'Conducting plates trap a uniform electric field whose energy depends on geometry, dielectric polarization, and whether a battery holds voltage fixed. Slide the dielectric slab between the plates in isolated or battery-held mode.',
    interactionCue: 'Slide the dielectric slab · Switch battery / isolated',
    ctaLabel: 'Open Conductors & Capacitors',
  },
  11: {
    unitNumber: 11,
    headline: 'Current divides, potential sums to zero',
    overview:
      'Kirchhoff’s junction and loop rules follow directly from conservation of charge and energy in every branch of a circuit. Switch between series and parallel paths or adjust the source voltage to watch carrier flow respond.',
    interactionCue: 'Adjust battery EMF · Switch series or parallel',
    ctaLabel: 'Open Electric Circuits',
  },
  12: {
    unitNumber: 12,
    headline: 'Moving charges curve at right angles',
    overview:
      'Because the magnetic Lorentz force acts perpendicular to both velocity and field, it bends trajectories into circular orbits without changing speed. Drag the launch arrow or flip charge polarity to reshape the cyclotron path.',
    interactionCue: 'Drag launch speed & angle · Flip charge sign or field',
    ctaLabel: 'Open Magnetism',
  },
  13: {
    unitNumber: 13,
    headline: 'Changing magnetic flux drives current',
    overview:
      'A stationary magnet induces nothing — only changing magnetic flux generates an emf, and Lenz’s law opposes the change you cause. Drag the magnet through the coil at different speeds to light the bulb.',
    interactionCue: 'Drag the magnet through the coil · Flip polarity',
    ctaLabel: 'Open Induction',
  },
};

export interface ShowcaseLayerTransform {
  /** Whether this unit should be visually mounted/visible at all */
  visible: boolean;
  /** Editorial copy opacity [0, 1] */
  textOpacity: number;
  /** Editorial vertical parallax offset in px */
  textTranslateY: number;
  /** Interactive stage opacity [0, 1] */
  stageOpacity: number;
  /** Interactive stage vertical offset in px */
  stageTranslateY: number;
  /** Interactive stage scale factor */
  stageScale: number;
  /** Clip-path inset percentage for top (0..100) and bottom (0..100) */
  clipTopPct: number;
  clipBottomPct: number;
  /** Whether pointer interaction should route to this unit */
  interactive: boolean;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Maps raw scroll position within a scroll container to a continuous unit progress
 * value in `[0, Math.max(0, unitCount - 1)]`, plus normalized track progress `[0, 1]`.
 */
export function computeScrollProgress(
  scrollTop: number,
  trackOffsetTop: number,
  trackHeight: number,
  viewportHeight: number,
  unitCount: number
): { progress: number; normalized: number; activeIndex: number } {
  if (unitCount <= 1) {
    return { progress: 0, normalized: 0, activeIndex: 0 };
  }
  const scrollable = Math.max(1, trackHeight - viewportHeight);
  const raw = (scrollTop - trackOffsetTop) / scrollable;
  const normalized = clamp(raw, 0, 1);
  const progress = normalized * (unitCount - 1);
  const activeIndex = clamp(Math.round(progress), 0, unitCount - 1);
  return { progress, normalized, activeIndex };
}

/**
 * Computes scroll target `scrollTop` inside the container to land cleanly on `unitIndex`.
 */
export function computeTargetScrollTop(
  unitIndex: number,
  trackOffsetTop: number,
  trackHeight: number,
  viewportHeight: number,
  unitCount: number
): number {
  if (unitCount <= 1) return Math.max(0, trackOffsetTop);
  const clampedIdx = clamp(unitIndex, 0, unitCount - 1);
  const scrollable = Math.max(0, trackHeight - viewportHeight);
  return Math.max(0, trackOffsetTop + (clampedIdx / (unitCount - 1)) * scrollable);
}

/**
 * Computes GPU-composited choreography state (`transform`, `opacity`, `clip-path`)
 * for unit `index` given continuous `progress` in `[0, N - 1]`.
 *
 * `delta = progress - index`:
 *   - `delta === 0`: unit is centered in full focus
 *   - `delta < 0`: unit is approaching from below
 *   - `delta > 0`: unit is departing upward
 */
export function computeShowcaseLayerTransform(
  index: number,
  progress: number,
  reducedMotion = false
): ShowcaseLayerTransform {
  const delta = progress - index;
  const absDelta = Math.abs(delta);

  if (reducedMotion) {
    const active = absDelta < 0.5;
    return {
      visible: active,
      textOpacity: active ? 1 : 0,
      textTranslateY: 0,
      stageOpacity: active ? 1 : 0,
      stageTranslateY: 0,
      stageScale: 1,
      clipTopPct: 0,
      clipBottomPct: 0,
      interactive: active,
    };
  }

  if (absDelta >= 0.98) {
    return {
      visible: false,
      textOpacity: 0,
      textTranslateY: delta > 0 ? -42 : 42,
      stageOpacity: 0,
      stageTranslateY: delta > 0 ? -22 : 22,
      stageScale: 0.955,
      clipTopPct: delta > 0 ? 18 : 0,
      clipBottomPct: delta < 0 ? 18 : 0,
      interactive: false,
    };
  }

  // Editorial typography transitions slightly crisper than the visual stage
  // so copy never collides mid-crossfade (Apple keynote-style stagger).
  const textFade = 1 - smoothstep(0.16, 0.56, absDelta);
  const stageFade = 1 - smoothstep(0.24, 0.78, absDelta);

  // Parallax: copy drifts a bit faster than the interactive instrument frame
  const textTranslateY = Number((-delta * 46).toFixed(2));
  const stageTranslateY = Number((-delta * 20).toFixed(2));
  const stageScale = Number((1 - smoothstep(0, 0.9, absDelta) * 0.045).toFixed(4));

  // Masked vertical reveal: entering unit unveils upward; departing unit clips softly
  const revealAmt = smoothstep(0.25, 0.85, absDelta) * 16;
  const clipTopPct = delta > 0 ? Number(revealAmt.toFixed(2)) : 0;
  const clipBottomPct = delta < 0 ? Number(revealAmt.toFixed(2)) : 0;

  return {
    visible: true,
    textOpacity: Number(textFade.toFixed(4)),
    textTranslateY,
    stageOpacity: Number(stageFade.toFixed(4)),
    stageTranslateY,
    stageScale,
    clipTopPct,
    clipBottomPct,
    interactive: absDelta < 0.48,
  };
}
