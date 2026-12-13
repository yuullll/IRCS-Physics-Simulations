/**
 * AP Physics C: Electricity & Magnetism — Unit 13, Topic 13.3
 * Induced Currents and Magnetic Forces (CED Page 104)
 *
 * Pure deterministic physics engine (zero React / Three.js dependencies):
 *  - LO 13.3.A: Describe the force exerted on a conductor due to interaction between external B and induced current
 *  - EK 13.3.A.1: F_B = ∫ I (dℓ × B)
 *  - EK 13.3.A.2: Forces act ONLY on segments inside the external B field; cause translational or rotational acceleration
 *  - EK 13.3.A.3: Force ∝ I_ind, which depends on dΦ_B/dt, loop resistance R, and loop velocity v
 *  - EK 13.3.A.4: Newton’s 2nd law applied to conducting loops/rods moving in magnetic fields (braking ODE & terminal velocity)
 *  - Suggested AP Skills: 1.A, 2.B, 2.D, 3.B
 */

export const GRAVITY_G = 9.8; // m/s²

export type Force133Mode =
  | 'loop_transit'
  | 'coasting_ode'
  | 'falling_terminal'
  | 'rotational_torque';

export interface Force133Params {
  mode: Force133Mode;
  isPlaying: boolean;
  simTimeSec: number; // continuous simulation clock

  // Shared magnetic & electrical parameters
  fieldB_T: number; // 0.1 to 2.0 T (⊗ into page for modes 1-3, +x for mode 4)
  loopWidthCm: number; // w (perpendicular active edge length): 10 to 40 cm
  loopLengthCm: number; // a (transit dimension along motion): 10 to 30 cm
  resistanceOhm: number; // R: 0.2 to 10 Ω
  massGrams: number; // m: 10 to 250 g

  // Mode 1: Loop Transit across finite B-field zone [0, zoneLengthCm]
  zoneLengthCm: number; // 35 to 60 cm
  transitSpeedMs: number; // 0.5 to 6.0 m/s
  transitPosCm: number; // leading edge position (-10 to zoneLength + loopLength + 10)
  autoTransit: boolean;

  // Mode 2: Coasting Magnetic Braking ODE
  coastV0Ms: number; // 1.0 to 12.0 m/s

  // Mode 3: Falling Loop Terminal Velocity ODE
  fallV0Ms: number; // 0.0 to 12.0 m/s (allows testing v0 < v_T AND v0 > v_T!)

  // Mode 4: Rotational Braking Torque
  rotTurnsN: number; // 1 to 30 turns
  rotOmega0RadS: number; // 2 to 15 rad/s
  rotInertiaGm2: number; // rotational inertia in g·m² (0.5 to 10 -> 0.0005..0.01 kg·m²)

  // Visual overlays
  showSegmentForces: boolean;
  showVelocityAndFbd: boolean;
}

export const DEFAULT_FORCE133_PARAMS: Force133Params = {
  mode: 'loop_transit',
  isPlaying: true,
  simTimeSec: 0.6,

  fieldB_T: 0.8,
  loopWidthCm: 25,
  loopLengthCm: 18,
  resistanceOhm: 1.0,
  massGrams: 50,

  zoneLengthCm: 44,
  transitSpeedMs: 3.0,
  transitPosCm: 10,
  autoTransit: true,

  coastV0Ms: 6.0,
  fallV0Ms: 0.0,

  rotTurnsN: 10,
  rotOmega0RadS: 8.0,
  rotInertiaGm2: 2.0,

  showSegmentForces: true,
  showVelocityAndFbd: true,
};

export interface SegmentForceItem {
  id: 'leading' | 'trailing' | 'top' | 'bottom';
  label: string;
  insideLengthCm: number;
  inField: boolean;
  fxN: number;
  fyN: number;
  note: string;
}

export interface LoopTransitResult {
  phase: 'before_zone' | 'entering' | 'fully_inside' | 'exiting' | 'after_zone';
  phaseLabel: string;
  leadEdgeCm: number;
  trailEdgeCm: number;
  overlapCm: number;
  emfV: number;
  currentA: number; // + = CCW, - = CW
  currentDirLabel: 'CCW (+)' | 'Zero' | 'CW (−)';
  netForceXN: number;
  netForceYN: number;
  powerW: number;
  segments: SegmentForceItem[];
}

export interface OdePoint {
  tSec: number;
  vMs: number;
  aMs2: number;
  fBrakeN: number;
  xM: number;
}

export interface CoastingOdeResult {
  tSec: number;
  tauSec: number; // m R / (B² w²)
  vNowMs: number;
  aNowMs2: number;
  xNowM: number;
  xMaxM: number; // v0 * tau
  emfNowV: number;
  currentNowA: number;
  fBrakeNowN: number;
  k0J: number;
  kNowJ: number;
  eThermalJ: number; // strictly equals K0 - K(t)!
  curve: OdePoint[];
}

export interface FallingTerminalResult {
  tSec: number;
  tauSec: number;
  vTerminalMs: number; // m g R / (B² w²)
  vNowMs: number;
  aNowMs2: number; // downward positive
  yFallM: number;
  mgN: number;
  fBrakeUpN: number;
  fNetDownN: number;
  emfNowV: number;
  currentNowA: number;
  regimeLabel: string;
  curve: OdePoint[];
}

export interface RotationalPoint {
  tSec: number;
  thetaRad: number;
  omegaRadS: number;
  torqueNm: number;
  kRotJ: number;
}

export interface RotationalTorqueResult {
  tSec: number;
  thetaDeg: number;
  omegaNowRadS: number;
  alphaNowRadS2: number;
  emfNowV: number;
  currentNowA: number;
  armForceMagN: number; // force magnitude on each active side arm inside B
  torqueBrakeNm: number; // signed retarding torque opposing omega
  kRot0J: number;
  kRotNowJ: number;
  eThermalJ: number;
  curve: RotationalPoint[];
}

export interface Force133State {
  mode: Force133Mode;
  transit: LoopTransitResult;
  coasting: CoastingOdeResult;
  falling: FallingTerminalResult;
  rotational: RotationalTorqueResult;
  activeEkBadge: string;
  activeInsight: string;
}

export function cleanZero(v: number): number {
  return Math.abs(v) < 1e-11 ? 0 : v;
}

export function computeLoopTransit(params: Force133Params): LoopTransitResult {
  const B = params.fieldB_T; // into page (-z, ⊗)
  const wM = params.loopWidthCm * 0.01;
  const aCm = params.loopLengthCm;
  const zoneCm = params.zoneLengthCm;
  const R = Math.max(0.1, params.resistanceOhm);
  const v = params.transitSpeedMs;

  const leadEdgeCm = params.transitPosCm;
  const trailEdgeCm = leadEdgeCm - aCm;
  const overlapStart = Math.max(0, trailEdgeCm);
  const overlapEnd = Math.min(zoneCm, leadEdgeCm);
  const overlapCm = Math.max(0, overlapEnd - overlapStart);

  const leadInField = leadEdgeCm > 0 && leadEdgeCm < zoneCm;
  const trailInField = trailEdgeCm > 0 && trailEdgeCm < zoneCm;

  let phase: LoopTransitResult['phase'] = 'before_zone';
  let phaseLabel = 'Outside Field (Before Entry)';
  let dOverlapDtSign = 0;

  if (leadEdgeCm <= 0) {
    phase = 'before_zone';
    phaseLabel = 'Before Zone (Φ_B = 0, I = 0)';
    dOverlapDtSign = 0;
  } else if (leadInField && !trailInField) {
    phase = 'entering';
    phaseLabel = 'Entering Field (dΦ/dt > 0 → CCW I, Braking Left)';
    dOverlapDtSign = 1;
  } else if (leadEdgeCm >= aCm && leadEdgeCm <= zoneCm && trailEdgeCm >= 0) {
    phase = 'fully_inside';
    phaseLabel = 'Fully Inside Uniform B (dΦ/dt = 0 → I = 0, F_B = 0!)';
    dOverlapDtSign = 0;
  } else if (!leadInField && trailInField) {
    phase = 'exiting';
    phaseLabel = 'Exiting Field (dΦ/dt < 0 → CW I, Braking Left)';
    dOverlapDtSign = -1;
  } else {
    phase = 'after_zone';
    phaseLabel = 'Exited Field (Φ_B = 0, I = 0)';
    dOverlapDtSign = 0;
  }

  // With B into page (-z) and v > 0 (+x):
  // Entering -> into-page flux increases -> Lenz creates +z (⊙) -> CCW current (+I)
  // Exiting -> into-page flux decreases -> Lenz creates -z (⊗) -> CW current (-I)
  const emfV = cleanZero(dOverlapDtSign * B * wM * v);
  const currentA = cleanZero(emfV / R);
  const currentDirLabel: 'CCW (+)' | 'Zero' | 'CW (−)' =
    Math.abs(currentA) < 1e-6 ? 'Zero' : currentA > 0 ? 'CCW (+)' : 'CW (−)';

  // Segment-by-segment force F = I (ℓ × B) where B = (0, 0, -B):
  // Leading (right) edge: CCW current goes +y -> (+y) × (-z) = (-x) => Fx = -I w B (if in field!)
  // Trailing (left) edge: CCW current goes -y -> (-y) × (-z) = (+x) => Fx = +I w B (note: when exiting I < 0 so Fx < 0 STILL brakes left!)
  // Top edge (overlap portion): CCW current goes -x -> (-x) × (-z) = (-y) => Fy = -I * overlap * B
  // Bottom edge (overlap portion): CCW current goes +x -> (+x) × (-z) = (+y) => Fy = +I * overlap * B
  const fLeadX = leadInField ? cleanZero(-currentA * wM * B) : 0;
  const fTrailX = trailInField ? cleanZero(+currentA * wM * B) : 0;
  const overlapM = overlapCm * 0.01;
  const fTopY = overlapCm > 0 ? cleanZero(-currentA * overlapM * B) : 0;
  const fBotY = overlapCm > 0 ? cleanZero(+currentA * overlapM * B) : 0;

  const segments: SegmentForceItem[] = [
    {
      id: 'leading',
      label: 'Leading Edge (Right)',
      insideLengthCm: leadInField ? params.loopWidthCm : 0,
      inField: leadInField,
      fxN: fLeadX,
      fyN: 0,
      note: leadInField
        ? Math.abs(fLeadX) > 1e-6
          ? 'Inside \\vec{B}: feels leftward braking force!'
          : 'Inside \\vec{B}, but I = 0 → F = 0'
        : 'Outside \\vec{B} field → F = 0 (EK 13.3.A.2)',
    },
    {
      id: 'trailing',
      label: 'Trailing Edge (Left)',
      insideLengthCm: trailInField ? params.loopWidthCm : 0,
      inField: trailInField,
      fxN: fTrailX,
      fyN: 0,
      note: trailInField
        ? Math.abs(fTrailX) > 1e-6
          ? 'Inside \\vec{B}: reversed CW current STILL brakes left!'
          : 'Inside \\vec{B}, but I = 0 → F = 0'
        : 'Outside \\vec{B} field → F = 0 (EK 13.3.A.2)',
    },
    {
      id: 'top',
      label: 'Top Edge (In-Zone Span)',
      insideLengthCm: cleanZero(overlapCm),
      inField: overlapCm > 0,
      fxN: 0,
      fyN: fTopY,
      note: overlapCm > 0 && Math.abs(fTopY) > 1e-6 ? 'Cancels Bottom Edge exactly' : 'Zero vertical force',
    },
    {
      id: 'bottom',
      label: 'Bottom Edge (In-Zone Span)',
      insideLengthCm: cleanZero(overlapCm),
      inField: overlapCm > 0,
      fxN: 0,
      fyN: fBotY,
      note: overlapCm > 0 && Math.abs(fBotY) > 1e-6 ? 'Cancels Top Edge exactly' : 'Zero vertical force',
    },
  ];

  const netForceXN = cleanZero(fLeadX + fTrailX);
  const netForceYN = cleanZero(fTopY + fBotY);
  const powerW = cleanZero(currentA * currentA * R);

  return {
    phase,
    phaseLabel,
    leadEdgeCm,
    trailEdgeCm,
    overlapCm: cleanZero(overlapCm),
    emfV,
    currentA,
    currentDirLabel,
    netForceXN,
    netForceYN,
    powerW,
    segments,
  };
}

export function computeCoastingOde(params: Force133Params): CoastingOdeResult {
  const B = Math.max(0.05, params.fieldB_T);
  const wM = params.loopWidthCm * 0.01;
  const R = Math.max(0.1, params.resistanceOhm);
  const mKg = Math.max(0.005, params.massGrams * 1e-3);
  const v0 = Math.max(0.1, params.coastV0Ms);

  // m dv/dt = -(B² w² / R) v => tau = m R / (B² w²)
  const dragK = (B * B * wM * wM) / R;
  const tauSec = mKg / dragK;
  const tSpan = Math.max(1.5, Math.min(12, 4.5 * tauSec));
  const tSec = Math.min(tSpan, Math.max(0, params.simTimeSec % (tSpan + 0.5)));

  const expVal = Math.exp(-tSec / tauSec);
  const vNowMs = cleanZero(v0 * expVal);
  const aNowMs2 = cleanZero(-(vNowMs / tauSec));
  const xMaxM = cleanZero(v0 * tauSec);
  const xNowM = cleanZero(xMaxM * (1 - expVal));
  const emfNowV = cleanZero(B * wM * vNowMs);
  const currentNowA = cleanZero(emfNowV / R);
  const fBrakeNowN = cleanZero(dragK * vNowMs);

  const k0J = cleanZero(0.5 * mKg * v0 * v0);
  const kNowJ = cleanZero(0.5 * mKg * vNowMs * vNowMs);
  const eThermalJ = cleanZero(k0J - kNowJ);

  const curve: OdePoint[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * tSpan;
    const e = Math.exp(-t / tauSec);
    const v = v0 * e;
    curve.push({
      tSec: Number(t.toFixed(3)),
      vMs: cleanZero(v),
      aMs2: cleanZero(-v / tauSec),
      fBrakeN: cleanZero(dragK * v),
      xM: cleanZero(xMaxM * (1 - e)),
    });
  }

  return {
    tSec,
    tauSec: cleanZero(tauSec),
    vNowMs,
    aNowMs2,
    xNowM,
    xMaxM,
    emfNowV,
    currentNowA,
    fBrakeNowN,
    k0J,
    kNowJ,
    eThermalJ,
    curve,
  };
}

export function computeFallingTerminal(params: Force133Params): FallingTerminalResult {
  const B = Math.max(0.05, params.fieldB_T);
  const wM = params.loopWidthCm * 0.01;
  const R = Math.max(0.1, params.resistanceOhm);
  const mKg = Math.max(0.005, params.massGrams * 1e-3);
  const v0 = Math.max(0, params.fallV0Ms);

  const dragK = (B * B * wM * wM) / R;
  const tauSec = mKg / dragK;
  const mgN = mKg * GRAVITY_G;
  const vTerminalMs = cleanZero(mgN / dragK); // m g R / (B² w²)

  const tSpan = Math.max(1.5, Math.min(12, 4.5 * tauSec));
  const tSec = Math.min(tSpan, Math.max(0, params.simTimeSec % (tSpan + 0.5)));

  const expVal = Math.exp(-tSec / tauSec);
  const vNowMs = cleanZero(vTerminalMs + (v0 - vTerminalMs) * expVal);
  const fBrakeUpN = cleanZero(dragK * vNowMs);
  const fNetDownN = cleanZero(mgN - fBrakeUpN);
  const aNowMs2 = cleanZero(fNetDownN / mKg);
  const yFallM = cleanZero(vTerminalMs * tSec + (v0 - vTerminalMs) * tauSec * (1 - expVal));
  const emfNowV = cleanZero(B * wM * vNowMs);
  const currentNowA = cleanZero(emfNowV / R);

  const regimeLabel =
    Math.abs(v0 - vTerminalMs) < 0.05
      ? 'Launched at v_T: F_B = mg → Constant Terminal Speed!'
      : v0 < vTerminalMs
      ? 'v₀ < v_T: Gravity > F_B → Accelerates Downward Toward v_T'
      : 'v₀ > v_T: Magnetic Braking F_B > mg → Decelerates Toward v_T!';

  const curve: OdePoint[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * tSpan;
    const e = Math.exp(-t / tauSec);
    const v = vTerminalMs + (v0 - vTerminalMs) * e;
    const fb = dragK * v;
    curve.push({
      tSec: Number(t.toFixed(3)),
      vMs: cleanZero(v),
      aMs2: cleanZero((mgN - fb) / mKg),
      fBrakeN: cleanZero(fb),
      xM: cleanZero(vTerminalMs * t + (v0 - vTerminalMs) * tauSec * (1 - e)),
    });
  }

  return {
    tSec,
    tauSec: cleanZero(tauSec),
    vTerminalMs,
    vNowMs,
    aNowMs2,
    yFallM,
    mgN: cleanZero(mgN),
    fBrakeUpN,
    fNetDownN,
    emfNowV,
    currentNowA,
    regimeLabel,
    curve,
  };
}

export function computeRotationalTorque(params: Force133Params): RotationalTorqueResult {
  const B = Math.max(0.05, params.fieldB_T);
  const wM = params.loopWidthCm * 0.01;
  const lM = params.loopLengthCm * 0.01;
  const areaM2 = wM * lM;
  const N = Math.max(1, Math.round(params.rotTurnsN));
  const R = Math.max(0.1, params.resistanceOhm);
  const Irot = Math.max(0.0002, params.rotInertiaGm2 * 1e-3); // kg·m²
  const omega0 = Math.max(0.5, params.rotOmega0RadS);

  // I_rot dω/dt = -[(N B A)² / R] * ω * sin²(θ)
  const kRotDrag = ((N * B * areaM2) ** 2) / R;
  const avgTau = (2 * Irot) / Math.max(1e-6, kRotDrag);
  const tSpan = Math.max(2.0, Math.min(10.0, 3.2 * avgTau));
  const tTarget = Math.min(tSpan, Math.max(0, params.simTimeSec % (tSpan + 0.4)));

  // Deterministic RK4 integration over 240 steps up to tSpan
  const steps = 240;
  const dt = tSpan / steps;
  let th = 0.25; // start slightly off 0 so braking begins cleanly
  let om = omega0;
  const curve: RotationalPoint[] = [];

  let nowTh = th;
  let nowOm = om;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const sinTh = Math.sin(th);
    const tauB = -kRotDrag * om * sinTh * sinTh;
    const kJ = 0.5 * Irot * om * om;

    if (i % 4 === 0) {
      curve.push({
        tSec: Number(t.toFixed(3)),
        thetaRad: th,
        omegaRadS: cleanZero(om),
        torqueNm: cleanZero(tauB),
        kRotJ: cleanZero(kJ),
      });
    }
    if (Math.abs(t - tTarget) <= dt * 0.6) {
      nowTh = th;
      nowOm = om;
    }

    // RK4 step
    const dTh1 = om;
    const dOm1 = (-kRotDrag * om * Math.sin(th) ** 2) / Irot;

    const th2 = th + 0.5 * dt * dTh1;
    const om2 = Math.max(0, om + 0.5 * dt * dOm1);
    const dTh2 = om2;
    const dOm2 = (-kRotDrag * om2 * Math.sin(th2) ** 2) / Irot;

    const th3 = th + 0.5 * dt * dTh2;
    const om3 = Math.max(0, om + 0.5 * dt * dOm2);
    const dTh3 = om3;
    const dOm3 = (-kRotDrag * om3 * Math.sin(th3) ** 2) / Irot;

    const th4 = th + dt * dTh3;
    const om4 = Math.max(0, om + dt * dOm3);
    const dTh4 = om4;
    const dOm4 = (-kRotDrag * om4 * Math.sin(th4) ** 2) / Irot;

    th += (dt / 6) * (dTh1 + 2 * dTh2 + 2 * dTh3 + dTh4);
    om = Math.max(0, om + (dt / 6) * (dOm1 + 2 * dOm2 + 2 * dOm3 + dOm4));
  }

  const sinNow = Math.sin(nowTh);
  const emfNowV = cleanZero(N * B * areaM2 * nowOm * sinNow);
  const currentNowA = cleanZero(emfNowV / R);
  // Each side arm of length lM carries N*I in field B -> F_arm = N |I| l B (vertical couple!)
  const armForceMagN = cleanZero(N * Math.abs(currentNowA) * lM * B);
  const torqueBrakeNm = cleanZero(-kRotDrag * nowOm * sinNow * sinNow);
  const alphaNowRadS2 = cleanZero(torqueBrakeNm / Irot);
  const kRot0J = cleanZero(0.5 * Irot * omega0 * omega0);
  const kRotNowJ = cleanZero(0.5 * Irot * nowOm * nowOm);
  const eThermalJ = cleanZero(kRot0J - kRotNowJ);

  return {
    tSec: tTarget,
    thetaDeg: cleanZero(((nowTh * 180) / Math.PI) % 360),
    omegaNowRadS: cleanZero(nowOm),
    alphaNowRadS2,
    emfNowV,
    currentNowA,
    armForceMagN,
    torqueBrakeNm,
    kRot0J,
    kRotNowJ,
    eThermalJ,
    curve,
  };
}

export function computeForce133State(params: Force133Params): Force133State {
  const transit = computeLoopTransit(params);
  const coasting = computeCoastingOde(params);
  const falling = computeFallingTerminal(params);
  const rotational = computeRotationalTorque(params);

  let activeEkBadge = '13.3.A.1–2';
  let activeInsight = '';

  if (params.mode === 'loop_transit') {
    activeEkBadge = '13.3.A.1–2 · Segments';
    activeInsight = `${transit.phaseLabel} — Net horizontal braking force F_x = ${transit.netForceXN.toFixed(3)} N (only segments INSIDE the magnetic field experience magnetic force!).`;
  } else if (params.mode === 'coasting_ode') {
    activeEkBadge = '13.3.A.3–4 · Braking ODE';
    activeInsight = `Magnetic drag F_B = (B²w²/R)v gives exponential decay τ = mR/(B²w²) = ${coasting.tauSec.toFixed(2)} s and finite stopping distance x_max = v₀τ = ${coasting.xMaxM.toFixed(2)} m (K + E_th ≡ ${coasting.k0J.toFixed(3)} J).`;
  } else if (params.mode === 'falling_terminal') {
    activeEkBadge = '13.3.A.4 · Terminal v_T';
    activeInsight = `${falling.regimeLabel} — Terminal velocity v_T = mgR/(B²w²) = ${falling.vTerminalMs.toFixed(2)} m/s where upward F_B balances gravity mg = ${falling.mgN.toFixed(3)} N.`;
  } else {
    activeEkBadge = '13.3.A.2 · Rotational τ_B';
    activeInsight = `Equal-and-opposite side-arm forces (F_arm = ${rotational.armForceMagN.toFixed(3)} N) exert zero net force but nonzero braking torque τ_B = ${rotational.torqueBrakeNm.toFixed(4)} N·m opposing spin ω!`;
  }

  return {
    mode: params.mode,
    transit,
    coasting,
    falling,
    rotational,
    activeEkBadge,
    activeInsight,
  };
}

// ============================================================================
// SKILL 3.B — Claim-Making Conceptual Checks (AP CED Topic 13.3)
// ============================================================================

export interface Skill3BQuestion133 {
  id: string;
  ekRef: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const SKILL_3B_QUESTIONS_133: Skill3BQuestion133[] = [
  {
    id: 'q-fully-inside',
    ekRef: 'EK 13.3.A.1–2',
    prompt:
      'A rectangular conducting loop travels at constant speed v completely INSIDE a wide, uniform magnetic field region (all four edges inside \\vec{B}). What is the net magnetic force on the loop?',
    choices: [
      'Zero, because Φ_B is constant while completely inside → I_ind = 0 → F_B = 0 on every segment.',
      'Leftward (opposing v), because moving charges in the loop always feel a Lorentz drag.',
      'Upward, because the top and bottom edges carry opposite currents.',
      'Equal to B²w²v/R, the same as during entry.',
    ],
    correctIndex: 0,
    explanation:
      'While completely inside a uniform \\vec{B} field, dΦ_B/dt = 0, so no current is induced (I_ind = 0). By \\vec{F}_B = ∫ I(d\\vec{ℓ} × \\vec{B}), zero current means zero magnetic force on every segment.',
  },
  {
    id: 'q-exiting-force',
    ekRef: 'EK 13.3.A.2',
    prompt:
      'As the same loop moves rightward OUT of the uniform magnetic field zone (right edge outside, left edge still inside), which segment experiences the net horizontal magnetic force and in which direction?',
    choices: [
      'The LEFT (trailing) edge inside \\vec{B} experiences a LEFTWARD braking force opposing motion.',
      'The RIGHT (leading) edge outside \\vec{B} experiences a rightward pulling force.',
      'The LEFT edge experiences a RIGHTWARD force because the induced current reversed direction.',
      'All four edges feel equal leftward forces.',
    ],
    correctIndex: 0,
    explanation:
      'Forces act ONLY on segments inside \\vec{B} (13.3.A.2). During exit, the induced current reverses from CCW to CW, AND the active segment switches from right edge to left edge — two sign flips yield a LEFTWARD braking force again!',
  },
  {
    id: 'q-double-b-terminal',
    ekRef: 'EK 13.3.A.3–4 · 2.D',
    prompt:
      'A vertical conducting loop of mass m and resistance R falls into a uniform horizontal magnetic field B and reaches terminal speed v_T. If B is DOUBLED while m, w, and R stay unchanged, what is the new terminal speed?',
    choices: [
      '¼ v_T  (since v_T = mgR / (B²w²) scales inversely with B²).',
      '½ v_T  (since induced emf doubles with B).',
      '2 v_T  (since magnetic force increases linearly with B).',
      '4 v_T  (since power scales as B²).',
    ],
    correctIndex: 0,
    explanation:
      'Both ℰ = Bwv and F_B = IwB contain a factor of B, so F_B = (B²w²/R)v ∝ B². Setting F_B = mg gives v_T = mgR/(B²w²), so doubling B quarters v_T.',
  },
  {
    id: 'q-coast-stop',
    ekRef: 'EK 13.3.A.4 · 2.D',
    prompt:
      'A metal rod of mass m coasts with initial speed v₀ along frictionless rails connected to resistor R in uniform field B. If the resistor R is DOUBLED, how does the maximum stopping distance x_max change?',
    choices: [
      'x_max DOUBLES (x_max = m v₀ R / (B²w²)) because higher resistance reduces induced braking current I.',
      'x_max is HALVED because a larger resistor dissipates more power.',
      'x_max is unchanged because initial kinetic energy ½mv₀² did not change.',
      'The rod never stops because magnetic drag vanishes.',
    ],
    correctIndex: 0,
    explanation:
      'Solving m dv/dt = −(B²w²/R)v gives x_max = v₀ τ = m v₀ R / (B²w²). Doubling R halves the induced current I and halves the braking force at every speed, so the rod glides twice as far before dissipating the exact same ½mv₀².',
  },
  {
    id: 'q-rotational-couple',
    ekRef: 'EK 13.3.A.2',
    prompt:
      'A closed rectangular copper coil spins freely about its central axis in a uniform magnetic field \\vec{B}. What do the magnetic forces on its opposite side arms produce?',
    choices: [
      'Zero net translational force, but a retarding magnetic torque τ_B that causes angular deceleration.',
      'A net sideways translational acceleration without affecting the rotation speed ω.',
      'Zero torque and zero force because the coil stays inside the uniform magnetic field.',
      'An accelerating torque that increases ω until the coil reaches terminal angular speed.',
    ],
    correctIndex: 0,
    explanation:
      'Opposite arms carry equal and opposite induced currents in the same uniform \\vec{B}, so their magnetic forces form a pure couple (Σ\\vec{F} = 0, Σ\\vec{τ} ≠ 0) opposing rotation (13.3.A.2), converting rotational kinetic energy into Joule heat.',
  },
];
