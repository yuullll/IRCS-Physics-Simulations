/**
 * AP Physics C: Electricity and Magnetism — Unit 12, Topic 12.2: Magnetism and Moving Charges
 * Pure deterministic physics & pedagogy engine (zero React / Three.js imports).
 *
 * Course Framework V.1 Reference (Pages 89–90):
 * - LO 12.2.A: Describe the magnetic field produced by moving charged objects.
 *   - EK 12.2.A.1: A single moving charged object produces a magnetic field.
 *   - EK 12.2.A.1.i: B depends on velocity v and distance r: B = (μ₀/4π) q(v × r̂) / r².
 *   - EK 12.2.A.1.ii: Direction of B is perpendicular to both v and r (right-hand rule).
 *   - EK 12.2.A.1.iii: |B| is maximum when v ⊥ r (φ = 90°).
 * - LO 12.2.B: Describe the force exerted on moving charged objects by a magnetic field.
 *   - EK 12.2.B.1: F_B = q (v × B).
 *   - EK 12.2.B.2: In a region with both E and B, moving charge experiences independent forces
 *     from each field: F_net = qE + q(v × B) (velocity selector & mass spectrometer).
 *   - EK 12.2.B.3: Hall effect creates transverse potential difference ΔV_H in a conductor due
 *     to an external magnetic field component perpendicular to charge motion.
 * - Suggested Skills: 1.B, 2.A, 2.C, 3.A, 3.B
 */

export type Mag122Mode =
  | 'moving_charge_field'
  | 'lorentz_orbit'
  | 'crossed_eb_selector'
  | 'hall_effect';

export type ParticleSpeciesId =
  | 'proton'
  | 'neg_hydride'
  | 'deuteron'
  | 'alpha'
  | 'electron';

export type HallMaterialId =
  | 'n_silicon'
  | 'p_silicon'
  | 'indium_arsenide'
  | 'copper';

export type Derivation122Id =
  | 'moving_charge_b'
  | 'cyclotron_orbit'
  | 'velocity_selector'
  | 'hall_voltage';

export type Experiment122Id =
  | 'hall_carrier_lab'
  | 'mass_spec_qm_lab';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ParticleSpecies {
  id: ParticleSpeciesId;
  name: string;
  symbol: string;
  chargeSign: 1 | -1;
  chargeUnitsE: number; // signed multiple of e
  massUnitsMp: number;  // multiple of proton mass m_p
  chargeC: number;
  massKg: number;
  accentHex: string;
}

export const ELEMENTARY_E = 1.602176634e-19; // C
export const PROTON_MASS = 1.67262192369e-27; // kg
export const ELECTRON_MASS = 9.1093837015e-31; // kg
export const MU0_OVER_4PI = 1e-7; // T·m/A

export const PARTICLE_SPECIES: Record<ParticleSpeciesId, ParticleSpecies> = {
  proton: {
    id: 'proton',
    name: 'Proton',
    symbol: 'p⁺',
    chargeSign: 1,
    chargeUnitsE: 1,
    massUnitsMp: 1,
    chargeC: +ELEMENTARY_E,
    massKg: PROTON_MASS,
    accentHex: '#fb7185',
  },
  neg_hydride: {
    id: 'neg_hydride',
    name: 'Hydride Ion',
    symbol: 'H⁻',
    chargeSign: -1,
    chargeUnitsE: -1,
    massUnitsMp: 1,
    chargeC: -ELEMENTARY_E,
    massKg: PROTON_MASS,
    accentHex: '#38bdf8',
  },
  deuteron: {
    id: 'deuteron',
    name: 'Deuteron',
    symbol: 'd⁺',
    chargeSign: 1,
    chargeUnitsE: 1,
    massUnitsMp: 2,
    chargeC: +ELEMENTARY_E,
    massKg: 2 * PROTON_MASS,
    accentHex: '#fbbf24',
  },
  alpha: {
    id: 'alpha',
    name: 'Alpha Particle',
    symbol: 'He²⁺',
    chargeSign: 1,
    chargeUnitsE: 2,
    massUnitsMp: 4,
    chargeC: +2 * ELEMENTARY_E,
    massKg: 4 * PROTON_MASS,
    accentHex: '#34d399',
  },
  electron: {
    id: 'electron',
    name: 'Electron',
    symbol: 'e⁻',
    chargeSign: -1,
    chargeUnitsE: -1,
    massUnitsMp: ELECTRON_MASS / PROTON_MASS,
    chargeC: -ELEMENTARY_E,
    massKg: ELECTRON_MASS,
    accentHex: '#22d3ee',
  },
};

export interface HallMaterialSpec {
  id: HallMaterialId;
  name: string;
  carrierLabel: string;
  carrierSign: 1 | -1; // +1 holes, -1 electrons
  densityM3: number;   // n (m^-3)
}

export const HALL_MATERIALS: Record<HallMaterialId, HallMaterialSpec> = {
  n_silicon: {
    id: 'n_silicon',
    name: 'n-Type Silicon',
    carrierLabel: 'Negative Electrons (q = −e)',
    carrierSign: -1,
    densityM3: 2.0e21,
  },
  p_silicon: {
    id: 'p_silicon',
    name: 'p-Type Silicon',
    carrierLabel: 'Positive Holes (q = +e)',
    carrierSign: 1,
    densityM3: 2.0e21,
  },
  indium_arsenide: {
    id: 'indium_arsenide',
    name: 'InAs Hall Sensor',
    carrierLabel: 'Negative Electrons (q = −e)',
    carrierSign: -1,
    densityM3: 5.0e22,
  },
  copper: {
    id: 'copper',
    name: 'Copper Ribbon',
    carrierLabel: 'Negative Electrons (q = −e)',
    carrierSign: -1,
    densityM3: 8.49e28,
  },
};

export interface Mag122Params {
  mode: Mag122Mode;
  isPlaying: boolean;
  simSpeed: number;

  // Mode 1: Single Moving Charge Magnetic Field (LO 12.2.A)
  sourceChargeMicroC: number; // -10 .. +10 µC (nonzero)
  sourceSpeedKmS: number;     // 50 .. 1000 km/s
  probeDistM: number;         // 0.10 .. 0.60 m
  probeAngleDeg: number;      // 0 .. 180 deg from +x velocity vector

  // Mode 2: Lorentz Force F_B = q(v × B) & Cyclotron/Helix (EK 12.2.B.1)
  particleA: ParticleSpeciesId;
  particleB: ParticleSpeciesId;
  showCompareParticle: boolean;
  orbitSpeed10e5MS: number;   // 5 .. 40 (× 10^5 m/s)
  orbitFieldT: number;        // 0.05 .. 0.60 T
  orbitPitchDeg: number;      // 0 (parallel, straight) .. 90 (perpendicular, circle)
  bFieldDirection: 'into' | 'out'; // -z (into screen ⊗) or +z (out of screen ⊙)

  // Mode 3: Crossed E & B Velocity Selector + Mass Spectrometer (EK 12.2.B.2)
  selectorEFieldKVm: number;  // 50 .. 400 kV/m (downward -y)
  selectorBFieldT: number;    // 0.05 .. 0.30 T (into -z)
  selectorLaunchSpeed10e5MS: number; // 5 .. 40 (× 10^5 m/s)
  selectorChargeSign: 1 | -1; // +1 proton or -1 H- ion (both pass straight at v = E/B!)
  spectrometerB2T: number;    // 0.08 .. 0.40 T in Stage 2

  // Mode 4: Hall Effect in a Conductor (EK 12.2.B.3)
  hallMaterial: HallMaterialId;
  hallCurrentA: number;       // 0.5 .. 10.0 A (conventional +x)
  hallBFieldT: number;        // 0.0 .. 1.5 T
  hallFieldAngleDeg: number;  // 0 .. 90 deg (angle between B and current I -> B_perp = B sinθ)
  hallWidthMm: number;        // 4 .. 20 mm (w along y)
  hallThicknessMm: number;    // 0.2 .. 2.0 mm (t along z)

  // Skill panel interactive selections
  derivationId: Derivation122Id;
  experimentId: Experiment122Id;

  // Visual toggles
  showVectors: boolean;
  showFieldGrid: boolean;
  showRhrRings: boolean;
}

export const DEFAULT_MAG122_PARAMS: Mag122Params = {
  mode: 'moving_charge_field',
  isPlaying: true,
  simSpeed: 1.0,

  sourceChargeMicroC: 5.0,
  sourceSpeedKmS: 400,
  probeDistM: 0.25,
  probeAngleDeg: 90,

  particleA: 'proton',
  particleB: 'alpha',
  showCompareParticle: true,
  orbitSpeed10e5MS: 20,
  orbitFieldT: 0.2,
  orbitPitchDeg: 90,
  bFieldDirection: 'into',

  selectorEFieldKVm: 200,
  selectorBFieldT: 0.1,
  selectorLaunchSpeed10e5MS: 20, // Exactly E/B = 2.0e6 m/s!
  selectorChargeSign: 1,
  spectrometerB2T: 0.2,

  hallMaterial: 'n_silicon',
  hallCurrentA: 2.0,
  hallBFieldT: 0.8,
  hallFieldAngleDeg: 90,
  hallWidthMm: 10,
  hallThicknessMm: 1.0,

  derivationId: 'cyclotron_orbit',
  experimentId: 'hall_carrier_lab',

  showVectors: true,
  showFieldGrid: true,
  showRhrRings: true,
};

// ---------------------------------------------------------------------------
// 3D Vector Math Utilities
// ---------------------------------------------------------------------------

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function mag3(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

// ---------------------------------------------------------------------------
// Result Data Interfaces
// ---------------------------------------------------------------------------

export interface MovingChargeFieldResult {
  qMicroC: number;
  vVecMS: Vec3;
  rVecM: Vec3;
  bVecT: Vec3;
  bMagMicroT: number;
  bMaxAtR_MicroT: number;
  ratioToMax: number; // sin(phi)
  dotBV: number;      // 0 identically
  dotBR: number;      // 0 identically
  directionLabel: string;
  angleCurve: Array<{ angleDeg: number; bMicroT: number }>;
  distanceCurve: Array<{ rM: number; bMicroT: number }>;
}

export interface OrbitMetrics {
  species: ParticleSpecies;
  vMS: number;
  vPerpMS: number;
  vParMS: number;
  fMagN: number;
  radiusM: number | null; // null if vPerp = 0 (straight line)
  periodNs: number | null;
  pitchM: number;
  kineticEnergyKeV: number;
  magneticPowerW: number; // always 0!
  rotationSense: 'CCW' | 'CW' | 'Straight';
}

export interface LorentzOrbitResult {
  primary: OrbitMetrics;
  secondary: OrbitMetrics;
  radiusRatioBtoA: number | null;
  periodRatioBtoA: number | null;
  radiusVsSpeedCurve: Array<{ v10e5: number; rA_cm: number; rB_cm: number }>;
}

export interface SelectorPoint {
  xM: number;
  yM: number;
  stage: 'selector' | 'spectrometer';
}

export interface CrossedEBResult {
  eFieldVm: number;
  bFieldT: number;
  vSelectedMS: number;
  vLaunchMS: number;
  fElectricYN: number;   // signed y-component
  fMagneticYN: number;   // signed y-component at entry
  fNetYN: number;
  passesSlit: boolean;
  deflectionVerdict: 'straight' | 'up' | 'down';
  exitYM: number;
  specRadiusM: number;
  specImpactDiameterM: number;
  trajectory: SelectorPoint[];
  deflectionVsSpeed: Array<{ v10e5: number; exitYCm: number }>;
}

export interface HallEffectResult {
  material: HallMaterialSpec;
  currentA: number;
  bFieldT: number;
  bPerpT: number;
  driftSpeedMS: number;
  driftDirection: '+x (Right)' | '−x (Left)';
  fMagDirection: '+y (Top Edge)' | '−y (Bottom Edge)' | 'Zero (B ∥ I)';
  topFaceChargeSign: '+' | '−' | '0';
  eHallVm: number;          // signed +y component of internal Hall electric field
  deltaVHallVolts: number;  // V_top - V_bottom (signed!)
  deltaVHallDisplay: string;
  hallSlopeVPerT: number;   // signed slope d(ΔV_H)/d(B_perp)
  vHallVsBCurve: Array<{ bPerpT: number; vHallMv: number }>;
}

export interface Mag122ComputedState {
  movingCharge: MovingChargeFieldResult;
  orbit: LorentzOrbitResult;
  crossedEB: CrossedEBResult;
  hall: HallEffectResult;
}

// ---------------------------------------------------------------------------
// Core Solvers
// ---------------------------------------------------------------------------

function computeMovingChargeField(params: Mag122Params): MovingChargeFieldResult {
  const qMicro = Math.abs(params.sourceChargeMicroC) < 0.2 ? 0.5 : params.sourceChargeMicroC;
  const qC = qMicro * 1e-6;
  const vMS = params.sourceSpeedKmS * 1e3;
  const r = params.probeDistM;
  const phiRad = (params.probeAngleDeg * Math.PI) / 180;

  // Charge moves along +x; Probe P sits in the xy-plane at (r cos phi, r sin phi, 0)
  const vVec: Vec3 = { x: vMS, y: 0, z: 0 };
  const rVec: Vec3 = { x: r * Math.cos(phiRad), y: r * Math.sin(phiRad), z: 0 };
  const rHat: Vec3 = { x: Math.cos(phiRad), y: Math.sin(phiRad), z: 0 };

  // B = (mu0 / 4pi) * q * (v x rHat) / r^2
  const vxRhat = cross3(vVec, rHat);
  const coeff = (MU0_OVER_4PI * qC) / (r * r);
  const bVec: Vec3 = {
    x: coeff * vxRhat.x,
    y: coeff * vxRhat.y,
    z: coeff * vxRhat.z,
  };

  const bMagT = mag3(bVec);
  const bMaxT = (MU0_OVER_4PI * Math.abs(qC) * vMS) / (r * r);
  const ratioToMax = Math.abs(Math.sin(phiRad));

  let directionLabel = 'Zero (v ∥ r)';
  if (Math.abs(bVec.z) > 1e-13) {
    directionLabel = bVec.z > 0 ? '⊙ Out of Page (+z)' : '⊗ Into Page (−z)';
  }

  // Quantitative curves for Skill 1.B
  const angleCurve: Array<{ angleDeg: number; bMicroT: number }> = [];
  for (let deg = 0; deg <= 180; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    angleCurve.push({ angleDeg: deg, bMicroT: bMaxT * Math.sin(rad) * 1e6 });
  }

  const distanceCurve: Array<{ rM: number; bMicroT: number }> = [];
  for (let i = 0; i <= 30; i++) {
    const rScan = 0.1 + (0.5 * i) / 30;
    const bAtR = ((MU0_OVER_4PI * Math.abs(qC) * vMS * Math.abs(Math.sin(phiRad))) / (rScan * rScan)) * 1e6;
    distanceCurve.push({ rM: rScan, bMicroT: bAtR });
  }

  return {
    qMicroC: qMicro,
    vVecMS: vVec,
    rVecM: rVec,
    bVecT: bVec,
    bMagMicroT: bMagT * 1e6,
    bMaxAtR_MicroT: bMaxT * 1e6,
    ratioToMax,
    dotBV: dot3(bVec, vVec),
    dotBR: dot3(bVec, rVec),
    directionLabel,
    angleCurve,
    distanceCurve,
  };
}

function computeSingleOrbitMetrics(
  speciesId: ParticleSpeciesId,
  vMS: number,
  bFieldT: number,
  pitchDeg: number,
  bDir: 'into' | 'out',
): OrbitMetrics {
  const sp = PARTICLE_SPECIES[speciesId];
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const vPerp = vMS * Math.sin(pitchRad);
  const vPar = vMS * Math.cos(pitchRad);
  const absQ = Math.abs(sp.chargeC);
  const fMag = absQ * vPerp * bFieldT;

  const isStraight = vPerp < 1e-3 || bFieldT < 1e-6;
  const radiusM = isStraight ? null : (sp.massKg * vPerp) / (absQ * bFieldT);
  const periodSec = bFieldT < 1e-6 ? null : (2 * Math.PI * sp.massKg) / (absQ * bFieldT);
  const pitchM = periodSec !== null ? vPar * periodSec : 0;
  const keJ = 0.5 * sp.massKg * vMS * vMS;

  // Determine xy-plane curvature sense when B is along -z ('into') or +z ('out'):
  // Launch along +x: v x B_into = (+x) x (-z) = +y (CCW for +q, CW for -q!)
  let rotationSense: 'CCW' | 'CW' | 'Straight' = 'Straight';
  if (!isStraight) {
    const bSign = bDir === 'into' ? -1 : 1;
    // q * (+x) x (bSign * z) = -q * bSign * y -> positive y means CCW!
    const yForceSign = -sp.chargeSign * bSign;
    rotationSense = yForceSign > 0 ? 'CCW' : 'CW';
  }

  return {
    species: sp,
    vMS,
    vPerpMS: vPerp,
    vParMS: vPar,
    fMagN: fMag,
    radiusM,
    periodNs: periodSec !== null ? periodSec * 1e9 : null,
    pitchM,
    kineticEnergyKeV: keJ / (ELEMENTARY_E * 1e3),
    magneticPowerW: 0, // F_B ⊥ v ALWAYS => P = F_B · v ≡ 0
    rotationSense,
  };
}

function computeLorentzOrbit(params: Mag122Params): LorentzOrbitResult {
  const vMS = params.orbitSpeed10e5MS * 1e5;
  const primary = computeSingleOrbitMetrics(
    params.particleA,
    vMS,
    params.orbitFieldT,
    params.orbitPitchDeg,
    params.bFieldDirection,
  );
  const secondary = computeSingleOrbitMetrics(
    params.particleB,
    vMS,
    params.orbitFieldT,
    params.orbitPitchDeg,
    params.bFieldDirection,
  );

  const radiusRatioBtoA =
    primary.radiusM && secondary.radiusM ? secondary.radiusM / primary.radiusM : null;
  const periodRatioBtoA =
    primary.periodNs && secondary.periodNs ? secondary.periodNs / primary.periodNs : null;

  const radiusVsSpeedCurve: Array<{ v10e5: number; rA_cm: number; rB_cm: number }> = [];
  for (let v5 = 5; v5 <= 40; v5 += 5) {
    const mA = computeSingleOrbitMetrics(params.particleA, v5 * 1e5, params.orbitFieldT, 90, params.bFieldDirection);
    const mB = computeSingleOrbitMetrics(params.particleB, v5 * 1e5, params.orbitFieldT, 90, params.bFieldDirection);
    radiusVsSpeedCurve.push({
      v10e5: v5,
      rA_cm: (mA.radiusM ?? 0) * 100,
      rB_cm: (mB.radiusM ?? 0) * 100,
    });
  }

  return {
    primary,
    secondary,
    radiusRatioBtoA,
    periodRatioBtoA,
    radiusVsSpeedCurve,
  };
}

function integrateSelectorTrajectory(
  qC: number,
  mKg: number,
  v0: number,
  eVm: number,
  bT: number,
  b2T: number,
): { trajectory: SelectorPoint[]; exitYM: number; passesSlit: boolean } {
  const Lsel = 0.24; // 24 cm selector length
  const halfGap = 0.06; // ±6 cm plates
  const slitHalf = 0.012; // ±1.2 cm exit slit tolerance

  // RK4 integration in Stage 1 (0 <= x <= Lsel): E = -E yHat, B = -B zHat
  // a_x = (q/m) (-v_y B), a_y = (q/m) (v_x B - E)
  const qOverM = qC / mKg;
  const tEst = Lsel / Math.max(1e4, v0);
  const steps = 60;
  const dt = tEst / steps;

  let x = 0;
  let y = 0;
  let vx = v0;
  let vy = 0;
  const trajectory: SelectorPoint[] = [{ xM: 0, yM: 0, stage: 'selector' }];

  for (let i = 0; i < steps * 2; i++) {
    const ax = (vyIn: number) => qOverM * (-vyIn * bT);
    const ay = (vxIn: number) => qOverM * (vxIn * bT - eVm);

    const k1vx = ax(vy);
    const k1vy = ay(vx);
    const k1x = vx;
    const k1y = vy;

    const k2vx = ax(vy + 0.5 * dt * k1vy);
    const k2vy = ay(vx + 0.5 * dt * k1vx);
    const k2x = vx + 0.5 * dt * k1vx;
    const k2y = vy + 0.5 * dt * k1vy;

    const k3vx = ax(vy + 0.5 * dt * k2vy);
    const k3vy = ay(vx + 0.5 * dt * k2vx);
    const k3x = vx + 0.5 * dt * k2vx;
    const k3y = vy + 0.5 * dt * k2vy;

    const k4vx = ax(vy + dt * k3vy);
    const k4vy = ay(vx + dt * k3vx);
    const k4x = vx + dt * k3vx;
    const k4y = vy + dt * k3vy;

    const xPrev = x;
    const yPrev = y;
    x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    y += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
    vx += (dt / 6) * (k1vx + 2 * k2vx + 2 * k3vx + k4vx);
    vy += (dt / 6) * (k1vy + 2 * k2vy + 2 * k3vy + k4vy);

    if (Math.abs(y) >= halfGap) {
      const clampedY = y > 0 ? halfGap : -halfGap;
      trajectory.push({ xM: x, yM: clampedY, stage: 'selector' });
      return { trajectory, exitYM: clampedY, passesSlit: false };
    }
    if (x >= Lsel) {
      const frac = (Lsel - xPrev) / Math.max(1e-9, x - xPrev);
      const yExit = yPrev + frac * (y - yPrev);
      trajectory.push({ xM: Lsel, yM: yExit, stage: 'selector' });
      const passes = Math.abs(yExit) <= slitHalf;
      if (passes) {
        // Stage 2: Semicircular mass spectrometer bend in pure B2 (-z)
        const vExit = Math.sqrt(vx * vx + vy * vy);
        const r2 = (mKg * vExit) / (Math.abs(qC) * Math.max(0.01, b2T));
        const bendUp = qC > 0 ? 1 : -1;
        for (let j = 1; j <= 36; j++) {
          const ang = (j / 36) * Math.PI;
          const sx = Lsel + r2 * Math.sin(ang);
          const sy = yExit + bendUp * r2 * (1 - Math.cos(ang));
          trajectory.push({ xM: sx, yM: sy, stage: 'spectrometer' });
        }
      }
      return { trajectory, exitYM: yExit, passesSlit: passes };
    }
    trajectory.push({ xM: x, yM: y, stage: 'selector' });
  }

  return { trajectory, exitYM: y, passesSlit: Math.abs(y) <= slitHalf };
}

function computeCrossedEB(params: Mag122Params): CrossedEBResult {
  const eVm = params.selectorEFieldKVm * 1e3;
  const bT = params.selectorBFieldT;
  const vSel = eVm / Math.max(1e-6, bT);
  const vLaunch = params.selectorLaunchSpeed10e5MS * 1e5;
  const qC = params.selectorChargeSign * ELEMENTARY_E;
  const mKg = PROTON_MASS;

  // E = -E yHat, B = -B zHat, v = +v xHat
  const fElectricYN = -qC * eVm;
  const fMagneticYN = +qC * vLaunch * bT;
  const fNetYN = fElectricYN + fMagneticYN;

  const sim = integrateSelectorTrajectory(qC, mKg, vLaunch, eVm, bT, params.spectrometerB2T);
  const specRadiusM = (mKg * vSel) / (Math.abs(qC) * params.spectrometerB2T);

  const deflectionVerdict: 'straight' | 'up' | 'down' =
    Math.abs(fNetYN) < 1e-16
      ? 'straight'
      : fNetYN > 0
        ? 'up'
        : 'down';

  const deflectionVsSpeed: Array<{ v10e5: number; exitYCm: number }> = [];
  for (let v5 = 5; v5 <= 40; v5 += 2.5) {
    const s = integrateSelectorTrajectory(qC, mKg, v5 * 1e5, eVm, bT, params.spectrometerB2T);
    deflectionVsSpeed.push({ v10e5: v5, exitYCm: s.exitYM * 100 });
  }

  return {
    eFieldVm: eVm,
    bFieldT: bT,
    vSelectedMS: vSel,
    vLaunchMS: vLaunch,
    fElectricYN,
    fMagneticYN,
    fNetYN,
    passesSlit: sim.passesSlit,
    deflectionVerdict,
    exitYM: sim.exitYM,
    specRadiusM,
    specImpactDiameterM: 2 * specRadiusM,
    trajectory: sim.trajectory,
    deflectionVsSpeed,
  };
}

function computeHallEffect(params: Mag122Params): HallEffectResult {
  const mat = HALL_MATERIALS[params.hallMaterial];
  const I = params.hallCurrentA;
  const B = params.hallBFieldT;
  const bPerp = B * Math.sin((params.hallFieldAngleDeg * Math.PI) / 180);
  const wM = params.hallWidthMm * 1e-3;
  const tM = params.hallThicknessMm * 1e-3;
  const area = wM * tM;

  // Drift speed v_d = I / (n * e * A)
  const vDrift = I / (mat.densityM3 * ELEMENTARY_E * area);
  const driftDirection = mat.carrierSign > 0 ? '+x (Right)' : '−x (Left)';

  // Conventional I along +x, B_perp along -z (into screen ⊗):
  // BOTH +q moving +x AND -q moving -x feel F_B = q (v_d x B) along +y (TOP edge)!
  const fMagDirection = bPerp < 1e-6 ? 'Zero (B ∥ I)' : '+y (Top Edge)';
  const topFaceChargeSign: '+' | '−' | '0' =
    bPerp < 1e-6 ? '0' : mat.carrierSign > 0 ? '+' : '−';

  // Steady-state transverse Hall electric field E_H balances F_B:
  // For +q piled on top: E_H points -y (downward), so V_top - V_bottom = +E_H w > 0.
  // For -q piled on top: E_H points +y (upward), so V_top - V_bottom = -E_H w < 0.
  const eHallMag = vDrift * bPerp;
  const eHallSignedY = mat.carrierSign > 0 ? -eHallMag : +eHallMag;
  const deltaVHallVolts = mat.carrierSign * eHallMag * wM; // = sign * I * B_perp / (n e t)
  const hallSlopeVPerT = (mat.carrierSign * I) / (mat.densityM3 * ELEMENTARY_E * tM);

  const absV = Math.abs(deltaVHallVolts);
  const signStr = deltaVHallVolts > 1e-12 ? '+' : deltaVHallVolts < -1e-12 ? '−' : '';
  const deltaVHallDisplay =
    absV >= 1e-3
      ? `${signStr}${(absV * 1e3).toFixed(2)} mV`
      : absV >= 1e-6
        ? `${signStr}${(absV * 1e6).toFixed(2)} µV`
        : `${signStr}${(absV * 1e9).toFixed(2)} nV`;

  // Quantitative calibration curve ΔV_H vs B_perp (0 .. 1.5 T)
  const vHallVsBCurve: Array<{ bPerpT: number; vHallMv: number }> = [];
  for (let i = 0; i <= 15; i++) {
    const bVal = i * 0.1;
    vHallVsBCurve.push({
      bPerpT: bVal,
      vHallMv: hallSlopeVPerT * bVal * 1e3,
    });
  }

  return {
    material: mat,
    currentA: I,
    bFieldT: B,
    bPerpT: bPerp,
    driftSpeedMS: vDrift,
    driftDirection,
    fMagDirection,
    topFaceChargeSign,
    eHallVm: eHallSignedY,
    deltaVHallVolts,
    deltaVHallDisplay,
    hallSlopeVPerT,
    vHallVsBCurve,
  };
}

export function computeMag122State(params: Mag122Params): Mag122ComputedState {
  return {
    movingCharge: computeMovingChargeField(params),
    orbit: computeLorentzOrbit(params),
    crossedEB: computeCrossedEB(params),
    hall: computeHallEffect(params),
  };
}

// ---------------------------------------------------------------------------
// Curated CED Topic 12.2 Derivations & AP Skill Checks (2.A, 3.A, 3.B)
// ---------------------------------------------------------------------------

export interface Derivation122 {
  id: Derivation122Id;
  title: string;
  cedRef: string;
  steps: Array<{ label: string; math: string; note: string }>;
  finalResult: string;
}

export const DERIVATIONS_122: Record<Derivation122Id, Derivation122> = {
  moving_charge_b: {
    id: 'moving_charge_b',
    title: 'Magnetic Field of a Moving Point Charge',
    cedRef: 'EK 12.2.A.1.i–iii',
    steps: [
      { label: '1. Point-Charge Biot–Savart Law', math: 'B⃗ = (μ₀ / 4π) · q (v⃗ × r̂) / r²', note: 'r̂ points from the charge to the field point P.' },
      { label: '2. Magnitude Dependence', math: '|B⃗| = (μ₀ / 4π) · |q| v sinφ / r²', note: 'Proportional to v and 1/r² (EK 12.2.A.1.i).' },
      { label: '3. Maximum & Zero Angles', math: 'φ = 90° ⇒ B_max;   φ = 0°, 180° ⇒ B = 0', note: 'Max when v⃗ ⊥ r⃗ (EK 12.2.A.1.iii).' },
    ],
    finalResult: 'B⃗ ⊥ v⃗ and B⃗ ⊥ r⃗ (Right-Hand Rule)',
  },
  cyclotron_orbit: {
    id: 'cyclotron_orbit',
    title: 'Cyclotron Radius & Speed-Independent Period',
    cedRef: 'EK 12.2.B.1',
    steps: [
      { label: '1. Magnetic Force Cross Product', math: 'F_B = |q| v B sin90° = |q| v B', note: 'Always perpendicular to v⃗ ⇒ zero work (v = const).' },
      { label: '2. Centripetal Newton’s 2nd Law', math: '|q| v B = m v² / r', note: 'Magnetic force provides radial acceleration.' },
      { label: '3. Solve for Orbit Radius', math: 'r = m v / (|q| B)', note: 'Faster or heavier particles curve with larger radius.' },
      { label: '4. Derive Cyclotron Period', math: 'T = 2π r / v = 2π m / (|q| B)', note: 'Speed v cancels completely!' },
    ],
    finalResult: 'r = m v / (|q| B),   T = 2π m / (|q| B)',
  },
  velocity_selector: {
    id: 'velocity_selector',
    title: 'Crossed E & B Velocity Selector + Mass Spectrometer',
    cedRef: 'EK 12.2.B.2',
    steps: [
      { label: '1. Independent Superposition', math: 'F⃗_net = q E⃗ + q (v⃗ × B⃗)', note: 'Electric and magnetic fields act independently.' },
      { label: '2. Zero-Deflection Condition', math: 'q E = q v B  ⇒  v_sel = E / B', note: 'Charge q (both sign and magnitude!) cancels out.' },
      { label: '3. Stage-2 Spectrometer Semicircle', math: 'D = 2 r = 2 m v_sel / (|q| B₂) = 2 m E / (|q| B B₂)', note: 'Detector position separates particles by m/|q|.' },
    ],
    finalResult: 'v_sel = E / B,   D = 2 m E / (|q| B B₂)',
  },
  hall_voltage: {
    id: 'hall_voltage',
    title: 'Hall Potential Difference ΔV_H in a Conductor',
    cedRef: 'EK 12.2.B.3',
    steps: [
      { label: '1. Transverse Magnetic Force Balance', math: '|q| E_H = |q| v_d B_⊥  ⇒  E_H = v_d B_⊥', note: 'Steady-state Hall electric field cancels F_B.' },
      { label: '2. Potential Across Width w', math: '|ΔV_H| = E_H w = v_d B_⊥ w', note: 'Measured across faces perpendicular to both I and B.' },
      { label: '3. Substitute Drift Speed v_d = I / (n|q|wt)', math: '|ΔV_H| = [I / (n |q| w t)] · B_⊥ w = I B_⊥ / (n |q| t)', note: 'Width w cancels; sign of ΔV_H reveals sign of q!' },
    ],
    finalResult: 'ΔV_H = ± I B_⊥ / (n |q| t)',
  },
};

export interface Experiment122Guide {
  id: Experiment122Id;
  title: string;
  question: string;
  plotX: string;
  plotY: string;
  linearLaw: string;
  slopeMeaning: string;
  steps: string[];
}

export const EXPERIMENTS_122: Record<Experiment122Id, Experiment122Guide> = {
  hall_carrier_lab: {
    id: 'hall_carrier_lab',
    title: 'Hall Effect Carrier Sign & Density Lab',
    question: 'How can you experimentally determine both the sign and number density n of charge carriers in an unknown ribbon?',
    plotX: 'Perpendicular Magnetic Field B_⊥ (T)',
    plotY: 'Signed Hall Voltage ΔV_H = V_top − V_bot (V)',
    linearLaw: 'ΔV_H = [sign(q) · I / (n |q| t)] · B_⊥',
    slopeMeaning: 'Sign of slope gives carrier sign (+ holes vs. − electrons); n = I / (|q| t · |slope|).',
    steps: [
      'Measure ribbon thickness t with a micrometer and drive constant known current I along +x.',
      'Apply uniform magnetic field B perpendicular to the ribbon face (θ_B = 90°) and attach a sensitive voltmeter across top and bottom edges.',
      'Record signed ΔV_H = V_top − V_bot for 5 values of B_⊥; negative ΔV_H proves negative electron carriers.',
      'Plot ΔV_H vs. B_⊥; extract carrier density n = I / (e · t · |slope|).',
    ],
  },
  mass_spec_qm_lab: {
    id: 'mass_spec_qm_lab',
    title: 'Velocity Selector + Mass Spectrometer q/m Lab',
    question: 'How can crossed E & B fields determine the charge-to-mass ratio |q|/m of an unknown ion beam?',
    plotX: 'Reciprocal Spectrometer Field 1 / B₂ (T⁻¹)',
    plotY: 'Impact Diameter D = 2 r (m)',
    linearLaw: 'D = [2 m (E/B) / |q|] · (1 / B₂)',
    slopeMeaning: '|q|/m = 2 (E / B) / slope; curvature direction (up vs. down) identifies sign of q.',
    steps: [
      'Pass the ion beam through crossed fields E and B so only ions with known velocity v = E/B exit the slit.',
      'Record which side of the detector plate the beam hits in uniform field B₂ to determine the sign of q via right-hand rule.',
      'Measure semicircular impact diameter D for 5 settings of B₂ while keeping E and B constant.',
      'Plot D vs. 1/B₂ and compute |q|/m = 2(E/B) / slope.',
    ],
  },
};

export interface Skill122Question {
  id: string;
  skill: '2.A' | '3.A' | '3.B';
  prompt: string;
  choices: string[];
  correctIndex: number;
  cedRef: string;
  explanation: string;
  applyPreset?: Partial<Mag122Params>;
}

export const SKILL_122_QUESTIONS: Skill122Question[] = [
  {
    id: 'q2a-selector-mass',
    skill: '2.A',
    prompt:
      'In a velocity selector with perpendicular E and B fields, an electron (mass m_e, charge −e) passes straight through at speed v₀ = E/B. If an alpha particle (charge +2e, mass 4m_p) enters at the exact same speed v₀, what happens?',
    choices: [
      'It curves sharply upward because its charge is +2e.',
      'It passes straight through undeflected because q cancels in qE = qvB.',
      'It curves downward because its mass is much larger.',
      'It reverses direction because its charge sign is opposite.',
    ],
    correctIndex: 1,
    cedRef: 'EK 12.2.B.2',
    explanation:
      'Both F_E = qE and F_B = qvB scale linearly with q (including sign!) and are independent of mass m, so v = E/B passes straight through for ANY charge sign or mass!',
    applyPreset: { mode: 'crossed_eb_selector', selectorEFieldKVm: 200, selectorBFieldT: 0.1, selectorLaunchSpeed10e5MS: 20 },
  },
  {
    id: 'q2a-hall-width',
    skill: '2.A',
    prompt:
      'For a conductor ribbon carrying fixed current I in perpendicular field B, if the ribbon’s width w is doubled while thickness t stays constant, how does |ΔV_H| change?',
    choices: [
      'Doubles (2×)',
      'Unchanged (1×) because w cancels in ΔV_H = I B / (n |q| t)',
      'Halves (½×)',
      'Quadruples (4×)',
    ],
    correctIndex: 1,
    cedRef: 'EK 12.2.B.3',
    explanation:
      'Doubling width w halves drift velocity v_d = I/(n|q|wt), cutting E_H = v_d B in half; multiplying by 2w leaves ΔV_H = E_H w = IB/(n|q|t) unchanged!',
    applyPreset: { mode: 'hall_effect', hallMaterial: 'n_silicon', hallWidthMm: 20 },
  },
  {
    id: 'q3a-hall-sign',
    skill: '3.A',
    prompt:
      'A current I flows to the right (+x) in a ribbon placed in a magnetic field directed into the page (−z). A voltmeter measures V_top − V_bottom < 0 (top edge at lower potential). What experimental conclusion is justified?',
    choices: [
      'The charge carriers are positive holes drifting right.',
      'The charge carriers are negative electrons drifting left, deflected to the top edge by F_B = q(v_d × B).',
      'The magnetic field must actually point parallel to the current.',
      'The conductor has zero mobile charge carriers.',
    ],
    correctIndex: 1,
    cedRef: 'EK 12.2.B.3 & Skill 3.A',
    explanation:
      'Electrons drift left (−x) for rightward current I; (−e)(−v_d x̂)×(−B ẑ) = +e v_d B ŷ pushes electrons to the TOP edge, making V_top < V_bottom!',
    applyPreset: { mode: 'hall_effect', hallMaterial: 'n_silicon', hallFieldAngleDeg: 90 },
  },
  {
    id: 'q3b-moving-q-axis',
    skill: '3.B',
    prompt:
      'A single proton moves along the +x-axis at speed v. At which location (all at distance r = 0.25 m from the proton) is the magnetic field it produces LARGEST?',
    choices: [
      'Directly ahead of the proton on the +x-axis (φ = 0°).',
      'Directly behind the proton on the −x-axis (φ = 180°).',
      'Directly above the proton on the +y-axis (φ = 90°), pointing out of the page (+z).',
      'The magnitude is identical at all angles around the proton.',
    ],
    correctIndex: 2,
    cedRef: 'EK 12.2.A.1.ii–iii',
    explanation:
      'Since B⃗ ∝ v⃗ × r̂, |B⃗| ∝ sinφ vanishes along the velocity line (0°, 180°) and is maximum when v⃗ ⊥ r⃗ (φ = 90°), with RHR giving +x × +y = +z (out of page).',
    applyPreset: { mode: 'moving_charge_field', sourceChargeMicroC: 5, probeAngleDeg: 90 },
  },
  {
    id: 'q3b-zero-work',
    skill: '3.B',
    prompt:
      'A proton enters a uniform magnetic field B with velocity v perpendicular to B and completes a half-circle. How does its kinetic energy K change?',
    choices: [
      'Increases because magnetic force accelerates the proton.',
      'Decreases because the proton curves opposite to B.',
      'Remains strictly constant because F⃗_B = q(v⃗ × B⃗) is always perpendicular to v⃗ and does zero work.',
      'Oscillates sinusoidally around its initial value.',
    ],
    correctIndex: 2,
    cedRef: 'EK 12.2.B.1',
    explanation:
      'Because F⃗_B = q(v⃗ × B⃗) is always perpendicular to v⃗, instantaneous power P = F⃗_B · v⃗ = 0, so magnetic force changes only direction, never speed or kinetic energy!',
    applyPreset: { mode: 'lorentz_orbit', particleA: 'proton', orbitPitchDeg: 90 },
  },
  {
    id: 'q3b-hall-parallel',
    skill: '3.B',
    prompt:
      'If the external magnetic field B is rotated so that it points PARALLEL to the current I flowing in the Hall ribbon (θ_B = 0°), what happens to the Hall voltage ΔV_H?',
    choices: [
      'It drops to zero because B_⊥ = B sin0° = 0, so v⃗_d × B⃗ = 0.',
      'It reaches its maximum value.',
      'It reverses sign without changing magnitude.',
      'It doubles because B aligns with the wire.',
    ],
    correctIndex: 0,
    cedRef: 'EK 12.2.B.3',
    explanation:
      'By EK 12.2.B.3, the Hall potential requires a magnetic field component PERPENDICULAR to the charge motion (B_⊥ = B sinθ_B). When B ∥ I, F_B = 0 and ΔV_H = 0.',
    applyPreset: { mode: 'hall_effect', hallFieldAngleDeg: 0 },
  },
];
