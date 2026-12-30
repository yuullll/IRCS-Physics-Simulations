'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  AreaChart,
  BookOpen,
  Compass,
  Disc,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_ANGMOM63_PARAMS,
  cleanZero,
  computeAngMom63State,
  type AngMom63Mode,
  type AngMom63Params,
  type ComparisonScheduleId,
  type ImpulseProfileId,
  type RigidShapeId,
} from '@/lib/physics/ang-mom-6-3';
import { AngMom63Viewport } from './angmom63/AngMom63Viewport';
import { AngMom63AnalysisPanel } from './angmom63/AngMom63AnalysisPanel';

export interface AngMom63WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const RIGID_SHAPES: Array<{ id: RigidShapeId; label: string; formula: string }> = [
  { id: 'solid_disk', label: 'Solid Disk', formula: '½MR²' },
  { id: 'thin_hoop', label: 'Thin Hoop', formula: 'MR²' },
  { id: 'solid_sphere', label: 'Solid Sphere', formula: '⅖MR²' },
  { id: 'thin_rod', label: 'Uniform Rod', formula: '⅓MR²' },
];

const IMPULSE_PROFILES: Array<{ id: ImpulseProfileId; label: string; formula: string }> = [
  { id: 'constant', label: 'Constant τ', formula: 'τ₀ · Δt' },
  { id: 'linear_ramp', label: 'Linear Ramp', formula: 'τ₀ + kt' },
  { id: 'triangular_pulse', label: 'Triangular', formula: '½ τ_max Δt' },
  { id: 'biphasic_torque', label: 'Biphasic ±τ', formula: '+A − A = 0' },
];

const COMPARISON_SCHEDULES: Array<{ id: ComparisonScheduleId; label: string; short: string }> = [
  { id: 'rect_full', label: 'Constant Rectangle', short: 'τ_max · T' },
  { id: 'tri_pulse', label: 'Triangular Pulse', short: '½ τ_max T' },
  { id: 'double_short', label: '2× Torque, ½ Time', short: 'Equal J' },
  { id: 'biphasic_zero', label: 'Biphasic (+τ / −τ)', short: 'Net 0 J' },
  { id: 'ramp_down', label: 'Linearly Decaying τ', short: '½ τ_max T' },
  { id: 'reverse_brake', label: 'Opposing Brake (−τ)', short: '−τ_max · T' },
];

function formatSigned(val: number, decimals = 1): string {
  const cleaned = cleanZero(val, decimals === 2 ? 0.005 : 0.05);
  if (cleaned === 0) return (0).toFixed(decimals);
  return `${cleaned > 0 ? '+' : ''}${cleaned.toFixed(decimals)}`;
}

export function AngMom63Workbench({ externalViewMode = '3d' }: AngMom63WorkbenchProps) {
  const [params, setParams] = useState<AngMom63Params>(DEFAULT_ANGMOM63_PARAMS);

  useSceneSnapshotBridge(
    'angmom63',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeAngMom63State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof AngMom63Params>(key: K, value: AngMom63Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<AngMom63Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const modeButtons: Array<{
    id: AngMom63Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'rigid_body', label: 'Rigid L = Iω', icon: <Disc className="w-3.5 h-3.5" /> },
    { id: 'point_particle', label: 'Line r × p', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'impulse_theorem', label: 'Impulse ∫τ dt', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'graph_slope_area', label: 'Area & Slope', icon: <AreaChart className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'rigid_body') {
      const rb = result.rigidBody;
      return `I_axis = I_cm (${rb.inertiaCmKgM2.toFixed(2)}) + Md² (${rb.parallelShiftKgM2.toFixed(2)}) = ${rb.inertiaAxisKgM2.toFixed(2)} kg·m²  ⇒  L = Iω = ${formatSigned(rb.angularMomentumAxisKgM2S, 1)} kg·m²/s`;
    }
    if (params.mode === 'point_particle') {
      const pp = result.pointParticle;
      if (pp.isCollinearZero) {
        return `Pivot on Line of Motion (r_⊥ = 0.00 m, sin φ = 0)  ⇒  L = r × p = 0.0 kg·m²/s`;
      }
      return `L_z = r m v sin φ = (${pp.radialDistM.toFixed(2)})(${pp.linearMomentumKgMS.toFixed(1)}) sin(${pp.angleDeg.toFixed(0)}°) = r_⊥ m v = ${formatSigned(pp.angularMomentumZKgM2S, 1)} kg·m²/s`;
    }
    if (params.mode === 'impulse_theorem') {
      const imp = result.impulseTheorem;
      return `J_ang = ∫ τ dt = ${formatSigned(imp.exactImpulseNms, 1)} N·m·s  ≡  ΔL = L_f (${imp.lFinalKgM2S.toFixed(1)}) − L₀ (${imp.lInitKgM2S.toFixed(1)}) = ${formatSigned(imp.deltaLKgM2S, 1)} kg·m²/s`;
    }
    const g = result.graphSlopeArea;
    return `J_A = ${formatSigned(g.trialA.exactImpulseNms, 1)} N·m·s  vs.  J_B = ${formatSigned(g.trialB.exactImpulseNms, 1)} N·m·s  |  ${g.comparisonVerdict}`;
  }, [params.mode, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'rigid_body') {
      const rb = result.rigidBody;
      return rb.axisOffsetM > 0.02
        ? `EK 6.3.A.1 & 6.3.A.2.i: Shifting the rotation axis by d = ${rb.axisOffsetM.toFixed(2)} m increases rotational inertia from ${rb.inertiaCmKgM2.toFixed(2)} to ${rb.inertiaAxisKgM2.toFixed(2)} kg·m², scaling L to ${formatSigned(rb.angularMomentumAxisKgM2S, 1)} kg·m²/s (${rb.axisRatio.toFixed(2)}× L_cm).`
        : `EK 6.3.A.1: About the center-of-mass axis (${rb.shapeFactorLabel}), L = Iω = ${formatSigned(rb.angularMomentumAxisKgM2S, 1)} kg·m²/s pointing along ${rb.directionLabel}. Try shifting axis offset d to see EK 6.3.A.2.i!`;
    }
    if (params.mode === 'point_particle') {
      const pp = result.pointParticle;
      return pp.isCollinearZero
        ? `EK 6.3.A.2.ii: Placing reference point P directly on the straight-line path sets r_⊥ = 0 and sin φ = 0, yielding zero angular momentum about P.`
        : `EK 6.3.A.2.ii: Even in straight-line motion, r and φ change together while r sin φ = |r_⊥| = ${Math.abs(pp.impactParamM).toFixed(2)} m stays invariant, keeping L_z = ${formatSigned(pp.angularMomentumZKgM2S, 1)} kg·m²/s constant!`;
    }
    if (params.mode === 'impulse_theorem') {
      const imp = result.impulseTheorem;
      return `EK 6.3.B.3, 6.3.C.2 & 6.3.C.3: Area under τ_net(t) delivers J = ${formatSigned(imp.exactImpulseNms, 1)} N·m·s = ΔL, changing ω from ${imp.omegaInitRadS.toFixed(1)} to ${imp.omegaFinalRadS.toFixed(2)} rad/s while the tangent slope of L(t) tracks τ_net(t) = Iα.`;
    }
    const g = result.graphSlopeArea;
    return `EK 6.3.C.3 & 6.3.C.4: Comparing ${g.trialA.scheduleLabel} (J_A = ${formatSigned(g.trialA.exactImpulseNms, 1)} N·m·s, max slope ${g.trialA.peakSlopeNm.toFixed(0)} N·m) vs. ${g.trialB.scheduleLabel} (J_B = ${formatSigned(g.trialB.exactImpulseNms, 1)} N·m·s, max slope ${g.trialB.peakSlopeNm.toFixed(0)} N·m).`;
  }, [params.mode, result]);

  // Mode-aware 2x2 live telemetry cells
  const telemetryCells = useMemo(() => {
    if (params.mode === 'rigid_body') {
      const rb = result.rigidBody;
      return [
        { label: 'Inertia I_axis', value: rb.inertiaAxisKgM2.toFixed(2), unit: 'kg·m²', tone: 'text-amber-300', testId: 'angmom63-readout-1' },
        { label: 'Spin ω', value: formatSigned(rb.omegaRadS, 1), unit: 'rad/s', tone: 'text-sky-300', testId: 'angmom63-readout-2' },
        { label: 'L_axis = Iω', value: formatSigned(rb.angularMomentumAxisKgM2S, 1), unit: 'kg·m²/s', tone: rb.angularMomentumAxisKgM2S >= 0 ? 'text-emerald-300' : 'text-rose-300', testId: 'angmom63-readout-3' },
        { label: 'L_cm (d=0)', value: formatSigned(rb.angularMomentumCmKgM2S, 1), unit: 'kg·m²/s', tone: 'text-emerald-200', testId: 'angmom63-readout-4' },
      ];
    }
    if (params.mode === 'point_particle') {
      const pp = result.pointParticle;
      return [
        { label: 'Lever r_⊥', value: formatSigned(pp.impactParamM, 2), unit: 'm', tone: 'text-sky-300', testId: 'angmom63-readout-1' },
        { label: 'Momentum p', value: pp.linearMomentumKgMS.toFixed(1), unit: 'kg·m/s', tone: 'text-amber-300', testId: 'angmom63-readout-2' },
        { label: 'L_z = r×p', value: formatSigned(pp.angularMomentumZKgM2S, 1), unit: 'kg·m²/s', tone: pp.angularMomentumZKgM2S > 0 ? 'text-emerald-300' : pp.angularMomentumZKgM2S < 0 ? 'text-rose-300' : 'text-amber-200', testId: 'angmom63-readout-3' },
        { label: 'Angle φ', value: pp.angleDeg.toFixed(0), unit: 'deg', tone: 'text-emerald-200', testId: 'angmom63-readout-4' },
      ];
    }
    if (params.mode === 'impulse_theorem') {
      const imp = result.impulseTheorem;
      return [
        { label: 'Initial L₀', value: formatSigned(imp.lInitKgM2S, 1), unit: 'kg·m²/s', tone: 'text-sky-300', testId: 'angmom63-readout-1' },
        { label: 'Impulse J', value: formatSigned(imp.exactImpulseNms, 1), unit: 'N·m·s', tone: imp.exactImpulseNms > 0 ? 'text-emerald-300' : imp.exactImpulseNms < 0 ? 'text-rose-300' : 'text-amber-200', testId: 'angmom63-readout-2' },
        { label: 'Final L_f', value: formatSigned(imp.lFinalKgM2S, 1), unit: 'kg·m²/s', tone: 'text-amber-300', testId: 'angmom63-readout-3' },
        { label: 'Final ω_f', value: formatSigned(imp.omegaFinalRadS, 2), unit: 'rad/s', tone: 'text-emerald-200', testId: 'angmom63-readout-4' },
      ];
    }
    const g = result.graphSlopeArea;
    return [
      { label: 'Impulse J_A', value: formatSigned(g.trialA.exactImpulseNms, 1), unit: 'N·m·s', tone: 'text-sky-300', testId: 'angmom63-readout-1' },
      { label: 'Impulse J_B', value: formatSigned(g.trialB.exactImpulseNms, 1), unit: 'N·m·s', tone: 'text-amber-300', testId: 'angmom63-readout-2' },
      { label: 'Final L_f,A', value: formatSigned(g.trialA.lFinalKgM2S, 1), unit: 'kg·m²/s', tone: 'text-emerald-300', testId: 'angmom63-readout-3' },
      { label: 'Final L_f,B', value: formatSigned(g.trialB.lFinalKgM2S, 1), unit: 'kg·m²/s', tone: 'text-amber-200', testId: 'angmom63-readout-4' },
    ];
  }, [params.mode, result]);

  return (
    <div
      data-testid="angmom63-workbench"
      className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none"
    >
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <AngMom63Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top Center Topic 6.3 Equation & CED Badge */}
      <div
        data-testid="angmom63-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Disc className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300 whitespace-nowrap">
            Topic 6.3 • Angular Momentum &amp; Impulse
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-angmom63-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="angmom63-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          CED 6.3
        </button>
      </div>

      {/* Live Physics Proof Strip below Header */}
      <div
        data-testid="angmom63-proof-strip"
        className="fixed top-[112px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap"
      >
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="angmom63-controls-dock"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Mode Selector (2x2) */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/85">
              Interactive Apparatus
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {modeButtons.map((mb) => {
                const active = params.mode === mb.id;
                return (
                  <button
                    key={mb.id}
                    type="button"
                    data-testid={`angmom63-mode-${mb.id}`}
                    onClick={() => {
                      setResetSimNonce((n) => n + 1);
                      setParams((prev) => ({ ...prev, mode: mb.id }));
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50 shadow-sm'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45 hover:text-emerald-50'
                    }`}
                  >
                    <span className="text-emerald-300 shrink-0">{mb.icon}</span>
                    <span className="truncate">{mb.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2x2 Live Telemetry Readout */}
          <div
            data-testid="angmom63-telemetry-grid"
            className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20"
          >
            {telemetryCells.map((cell) => (
              <div
                key={cell.testId}
                className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15"
              >
                <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75 truncate">
                  {cell.label}
                </div>
                <div
                  data-testid={cell.testId}
                  className={`text-sm font-mono font-bold tabular-nums ${cell.tone}`}
                >
                  {cell.value}{' '}
                  <span className="text-[9px] font-normal text-emerald-200/70">{cell.unit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Play / Pause / Reset Bar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="angmom63-play-toggle"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                params.isPlaying
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100 hover:bg-emerald-500/30'
              }`}
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {params.isPlaying ? 'Pause Motion' : 'Run Motion'}
            </button>
            <button
              type="button"
              data-testid="angmom63-reset-btn"
              onClick={() => {
                setResetSimNonce((n) => n + 1);
                setParams(DEFAULT_ANGMOM63_PARAMS);
              }}
              aria-label="Reset Topic 6.3 parameters"
              className="px-2.5 py-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 text-emerald-200 hover:border-emerald-400/50 transition-colors cursor-pointer"
              title="Reset to default Topic 6.3 configuration"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ================= MODE 1: RIGID BODY L = Iω & AXIS CHOICE ================= */}
          {params.mode === 'rigid_body' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Rigid System Geometry (EK 6.3.A.1)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {RIGID_SHAPES.map((s) => {
                  const active = params.rigidShape === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      data-testid={`angmom63-shape-${s.id}`}
                      onClick={() => updateParam('rigidShape', s.id)}
                      className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-50'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                      }`}
                    >
                      <div className="text-[10px] font-semibold truncate">{s.label}</div>
                      <div className="text-[9px] font-mono text-emerald-300/80">I_cm = {s.formula}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="angmom63-preset-rim-axis"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'rigid_body',
                      rigidShape: 'solid_disk',
                      rigidMassKg: 4.0,
                      rigidRadiusM: 1.0,
                      rigidOmegaRadS: 5.0,
                      rigidAxisOffsetM: 1.0,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-amber-500/30 hover:border-amber-400/60 text-[10px] font-mono text-amber-200 cursor-pointer"
                >
                  Rim Axis (3× L)
                </button>
                <button
                  type="button"
                  data-testid="angmom63-preset-reverse-spin"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'rigid_body',
                      rigidShape: 'thin_hoop',
                      rigidMassKg: 4.0,
                      rigidRadiusM: 1.0,
                      rigidOmegaRadS: -6.0,
                      rigidAxisOffsetM: 0.0,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-rose-500/30 hover:border-rose-400/60 text-[10px] font-mono text-rose-200 cursor-pointer"
                >
                  CW Hoop (−z)
                </button>
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Axis Offset d (EK 6.3.A.2.i)</span>
                    <span className="text-amber-300 tabular-nums">
                      {params.rigidAxisOffsetM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-axis-offset"
                    min={0}
                    max={1.2}
                    step={0.05}
                    value={params.rigidAxisOffsetM}
                    onChange={(e) => updateParam('rigidAxisOffsetM', Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Angular Velocity ω</span>
                    <span className="text-sky-300 tabular-nums">
                      {formatSigned(params.rigidOmegaRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-rigid-omega"
                    min={-10}
                    max={10}
                    step={0.5}
                    value={params.rigidOmegaRadS}
                    onChange={(e) => updateParam('rigidOmegaRadS', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Mass M</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.rigidMassKg.toFixed(1)} kg
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-rigid-mass"
                    min={1}
                    max={10}
                    step={0.5}
                    value={params.rigidMassKg}
                    onChange={(e) => updateParam('rigidMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Radius R</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.rigidRadiusM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-rigid-radius"
                    min={0.4}
                    max={1.6}
                    step={0.1}
                    value={params.rigidRadiusM}
                    onChange={(e) => updateParam('rigidRadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 2: STRAIGHT-LINE PARTICLE L = r × p ================= */}
          {params.mode === 'point_particle' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Reference Point Presets (EK 6.3.A.2.ii)
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="angmom63-preset-line-offset"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'point_particle',
                      particleMassKg: 2.0,
                      particleSpeedMS: 4.0,
                      particleImpactParamM: 1.5,
                      particlePosXM: -1.5,
                      particleRefXM: 0.0,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 hover:border-emerald-400/60 text-[10px] font-mono text-emerald-200 cursor-pointer"
                >
                  Offset (+L)
                </button>
                <button
                  type="button"
                  data-testid="angmom63-preset-line-zero"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'point_particle',
                      particleMassKg: 2.0,
                      particleSpeedMS: 4.0,
                      particleImpactParamM: 0.0,
                      particlePosXM: -1.5,
                      particleRefXM: 0.0,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-amber-500/30 hover:border-amber-400/60 text-[10px] font-mono text-amber-200 cursor-pointer"
                >
                  On Line (L=0)
                </button>
                <button
                  type="button"
                  data-testid="angmom63-preset-line-flip"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'point_particle',
                      particleMassKg: 2.0,
                      particleSpeedMS: 4.0,
                      particleImpactParamM: -1.5,
                      particlePosXM: -1.5,
                      particleRefXM: 0.0,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-rose-500/30 hover:border-rose-400/60 text-[10px] font-mono text-rose-200 cursor-pointer"
                >
                  Flip Pivot (−L)
                </button>
                <button
                  type="button"
                  data-testid="angmom63-preset-line-closest"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'point_particle',
                      isPlaying: false,
                      particleMassKg: 2.0,
                      particleSpeedMS: 4.0,
                      particleImpactParamM: 1.5,
                      particlePosXM: 0.0,
                      particleRefXM: 0.0,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/30 hover:border-sky-400/60 text-[10px] font-mono text-sky-200 cursor-pointer"
                >
                  Closest (φ=90°)
                </button>
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Perpendicular r_⊥</span>
                    <span className="text-sky-300 tabular-nums">
                      {formatSigned(params.particleImpactParamM, 2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-rperp"
                    min={-2.2}
                    max={2.2}
                    step={0.1}
                    value={params.particleImpactParamM}
                    onChange={(e) => updateParam('particleImpactParamM', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Particle Mass m</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.particleMassKg.toFixed(1)} kg
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-pmass"
                    min={0.5}
                    max={6.0}
                    step={0.5}
                    value={params.particleMassKg}
                    onChange={(e) => updateParam('particleMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Linear Speed v</span>
                    <span className="text-amber-300 tabular-nums">
                      {params.particleSpeedMS.toFixed(1)} m/s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-pspeed"
                    min={1.0}
                    max={10.0}
                    step={0.5}
                    value={params.particleSpeedMS}
                    onChange={(e) => updateParam('particleSpeedMS', Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Track Position x (Paused)</span>
                    <span className="text-emerald-300 tabular-nums">
                      {formatSigned(params.particlePosXM, 1)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-ppos"
                    min={-3.2}
                    max={3.2}
                    step={0.2}
                    value={params.particlePosXM}
                    onChange={(e) => {
                      updateParam('isPlaying', false);
                      updateParam('particlePosXM', Number(e.target.value));
                    }}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 3: ANGULAR IMPULSE & ΔL = ∫ τ dt ================= */}
          {params.mode === 'impulse_theorem' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Torque-Time Profile τ_net(t)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {IMPULSE_PROFILES.map((prof) => {
                  const active = params.impProfile === prof.id;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      data-testid={`angmom63-imp-profile-${prof.id}`}
                      onClick={() => updateParam('impProfile', prof.id)}
                      className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-50'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                      }`}
                    >
                      <div className="text-[10px] font-semibold truncate">{prof.label}</div>
                      <div className="text-[9px] font-mono text-emerald-300/80">{prof.formula}</div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Peak / Base Torque τ₀</span>
                    <span className="text-emerald-300 tabular-nums">
                      {formatSigned(params.impTau0Nm, 1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-imp-tau0"
                    min={-16}
                    max={16}
                    step={1}
                    value={params.impTau0Nm}
                    onChange={(e) => updateParam('impTau0Nm', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                {params.impProfile === 'linear_ramp' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-emerald-200/90">Torque Slope k</span>
                      <span className="text-amber-300 tabular-nums">
                        {formatSigned(params.impSlopeNmS, 1)} N·m/s
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="angmom63-slider-imp-slope"
                      min={-5}
                      max={5}
                      step={0.5}
                      value={params.impSlopeNmS}
                      onChange={(e) => updateParam('impSlopeNmS', Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </label>
                )}

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Duration t₂ (from t₁=0)</span>
                    <span className="text-sky-300 tabular-nums">
                      {params.impT2S.toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-imp-t2"
                    min={1}
                    max={6}
                    step={0.5}
                    value={params.impT2S}
                    onChange={(e) => updateParam('impT2S', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Initial Spin ω₀</span>
                    <span className="text-amber-300 tabular-nums">
                      {formatSigned(params.impOmegaInitRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-imp-omega0"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.impOmegaInitRadS}
                    onChange={(e) => updateParam('impOmegaInitRadS', Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Constant Inertia I</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.impInertiaKgM2.toFixed(1)} kg·m²
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-imp-inertia"
                    min={1}
                    max={8}
                    step={0.5}
                    value={params.impInertiaKgM2}
                    onChange={(e) => updateParam('impInertiaKgM2', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  data-testid="angmom63-toggle-riemann"
                  onClick={() => updateParam('showRiemannBars', !params.showRiemannBars)}
                  className={`w-full py-1.5 rounded-lg border text-[10px] font-mono transition-colors cursor-pointer ${
                    params.showRiemannBars
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/65'
                  }`}
                >
                  {params.showRiemannBars ? 'Riemann Bars: Visible' : 'Riemann Bars: Hidden'}
                </button>
              </div>
            </div>
          )}

          {/* ================= MODE 4: DUAL-SCENARIO AREA & SLOPE COMPARISON ================= */}
          {params.mode === 'graph_slope_area' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Impulse &amp; Slope Comparison Presets
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  data-testid="angmom63-preset-comp-2x"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'graph_slope_area',
                      compScheduleA: 'rect_full',
                      compScheduleB: 'tri_pulse',
                      compPeakTauNm: 10,
                      compDurationS: 4,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 hover:border-emerald-400/60 text-[10px] font-mono text-emerald-200 cursor-pointer"
                >
                  Rect vs Tri
                </button>
                <button
                  type="button"
                  data-testid="angmom63-preset-comp-equal"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'graph_slope_area',
                      compScheduleA: 'rect_full',
                      compScheduleB: 'double_short',
                      compPeakTauNm: 10,
                      compDurationS: 4,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/30 hover:border-sky-400/60 text-[10px] font-mono text-sky-200 cursor-pointer"
                >
                  Equal J
                </button>
                <button
                  type="button"
                  data-testid="angmom63-preset-comp-zero"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'graph_slope_area',
                      compScheduleA: 'tri_pulse',
                      compScheduleB: 'biphasic_zero',
                      compPeakTauNm: 10,
                      compDurationS: 4,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-amber-500/30 hover:border-amber-400/60 text-[10px] font-mono text-amber-200 cursor-pointer"
                >
                  Zero ΔL
                </button>
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15">
                <div className="space-y-1">
                  <label
                    htmlFor="angmom63-schedule-a"
                    className="block text-[10px] font-mono uppercase text-sky-300"
                  >
                    Trial A Schedule (Sky)
                  </label>
                  <select
                    id="angmom63-schedule-a"
                    data-testid="angmom63-select-schedule-a"
                    value={params.compScheduleA}
                    onChange={(e) =>
                      updateParam('compScheduleA', e.target.value as ComparisonScheduleId)
                    }
                    className="w-full px-2 py-1.5 rounded-md bg-[var(--surface-elevated)] border border-sky-500/35 text-[11px] font-mono text-sky-100 focus:outline-none focus:border-sky-400 cursor-pointer"
                  >
                    {COMPARISON_SCHEDULES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} — {s.short}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="angmom63-schedule-b"
                    className="block text-[10px] font-mono uppercase text-amber-300"
                  >
                    Trial B Schedule (Amber)
                  </label>
                  <select
                    id="angmom63-schedule-b"
                    data-testid="angmom63-select-schedule-b"
                    value={params.compScheduleB}
                    onChange={(e) =>
                      updateParam('compScheduleB', e.target.value as ComparisonScheduleId)
                    }
                    className="w-full px-2 py-1.5 rounded-md bg-[var(--surface-elevated)] border border-amber-500/35 text-[11px] font-mono text-amber-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {COMPARISON_SCHEDULES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} — {s.short}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Peak Torque τ_max</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.compPeakTauNm.toFixed(1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-comp-peak"
                    min={2}
                    max={16}
                    step={1}
                    value={params.compPeakTauNm}
                    onChange={(e) => updateParam('compPeakTauNm', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Interval Duration T</span>
                    <span className="text-sky-300 tabular-nums">
                      {params.compDurationS.toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="angmom63-slider-comp-duration"
                    min={2}
                    max={8}
                    step={0.5}
                    value={params.compDurationS}
                    onChange={(e) => updateParam('compDurationS', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Visual Overlays Toggle Strip */}
          <div className="space-y-1.5 pt-1 border-t border-emerald-500/15">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/75">
              <SlidersHorizontal className="w-3 h-3" />
              <span>Visual Guides</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                data-testid="angmom63-toggle-vectors"
                onClick={() => updateParam('showVectors', !params.showVectors)}
                className={`py-1 rounded border text-[10px] font-mono cursor-pointer ${
                  params.showVectors
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Vectors
              </button>
              <button
                type="button"
                data-testid="angmom63-toggle-lever"
                onClick={() => updateParam('showLeverArm', !params.showLeverArm)}
                className={`py-1 rounded border text-[10px] font-mono cursor-pointer ${
                  params.showLeverArm
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                r_⊥ Arm
              </button>
              <button
                type="button"
                data-testid="angmom63-toggle-columns"
                onClick={() => updateParam('showColumns', !params.showColumns)}
                className={`py-1 rounded border text-[10px] font-mono cursor-pointer ${
                  params.showColumns
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Columns
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP CED 6.3 Suggested Skills Panel */}
      <AngMom63AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Insight Strip */}
      <div
        data-testid="angmom63-bottom-insight"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[760px] px-4 py-1.5 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-xl text-[11px] text-emerald-100/95 text-center truncate"
      >
        {bottomInsight}
      </div>

      {/* AP Physics C: Mechanics CED Topic 6.3 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="angmom63-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/35 shadow-2xl text-emerald-50">
            <div className="sticky top-0 flex items-center justify-between px-5 py-3.5 bg-[var(--surface-canvas)] border-b border-emerald-500/25">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-400">
                  AP Physics C: Mechanics · Unit 6 (CED pp. 113–114)
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 6.3 — Angular Momentum and Angular Impulse
                </h2>
              </div>
              <button
                type="button"
                data-testid="angmom63-ced-close"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 6.3 reference"
                className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs leading-relaxed">
              <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-emerald-500/25 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-[10px] font-mono uppercase text-emerald-300">
                    Core Course Equations
                  </div>
                  <div className="mt-1">
                    <MathFormula formulaKey="sim-angmom63" className="text-emerald-100 text-sm" />
                  </div>
                </div>
                <div className="text-right font-mono text-[10px] text-emerald-300/80">
                  <div>Suggested Skills</div>
                  <div className="text-emerald-200 font-bold">1.C · 2.A · 2.C · 3.C</div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                  LO 6.3.A — Angular Momentum of an Object or Rigid System
                </h3>
                <ul className="space-y-1.5 text-emerald-100/90 list-disc pl-5">
                  <li>
                    <strong className="text-white">EK 6.3.A.1:</strong> Magnitude of angular momentum of a rigid system about a specific axis is <span className="font-mono text-emerald-300">L = Iω</span>.
                  </li>
                  <li>
                    <strong className="text-white">EK 6.3.A.2:</strong> Angular momentum of an object about a given point is <span className="font-mono text-emerald-300">L = r × p</span>.
                  </li>
                  <li>
                    <strong className="text-white">EK 6.3.A.2.i:</strong> Selecting a different rotation axis changes the determined angular momentum of the object.
                  </li>
                  <li>
                    <strong className="text-white">EK 6.3.A.2.ii:</strong> For an object moving in a straight line, measured angular momentum depends on radial distance <span className="font-mono">r</span>, mass <span className="font-mono">m</span>, speed <span className="font-mono">v</span>, and angle <span className="font-mono">φ</span> between <span className="font-mono">r</span> and <span className="font-mono">v</span> (<span className="font-mono text-emerald-300">L = r m v sin φ = r_⊥ m v</span>).
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                  LO 6.3.B — Angular Impulse Delivered by a Torque
                </h3>
                <ul className="space-y-1.5 text-emerald-100/90 list-disc pl-5">
                  <li>
                    <strong className="text-white">EK 6.3.B.1:</strong> Angular impulse equals <span className="font-mono text-emerald-300">∫ τ dt</span> over the time interval the torque is exerted.
                  </li>
                  <li>
                    <strong className="text-white">EK 6.3.B.2:</strong> Angular impulse has the same direction as the torque imparting it.
                  </li>
                  <li>
                    <strong className="text-white">EK 6.3.B.3:</strong> Angular impulse equals the area under the torque vs. time graph.
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                  LO 6.3.C — Rotational Impulse–Momentum Theorem
                </h3>
                <ul className="space-y-1.5 text-emerald-100/90 list-disc pl-5">
                  <li>
                    <strong className="text-white">EK 6.3.C.1:</strong> Change in angular momentum is <span className="font-mono text-emerald-300">ΔL = L − L₀</span>.
                  </li>
                  <li>
                    <strong className="text-white">EK 6.3.C.2.i &amp; 6.3.C.2.ii:</strong> <span className="font-mono text-emerald-300">ΔL = ∫[t₁→t₂] τ dt</span>, derived directly from Newton’s second law for constant inertia: <span className="font-mono text-emerald-300">τ_net = dL/dt = I(dω/dt) = Iα</span>.
                  </li>
                  <li>
                    <strong className="text-white">EK 6.3.C.3 &amp; 6.3.C.4:</strong> Net torque equals the <span className="text-sky-300 font-semibold">slope of L(t) vs. t</span>, and angular impulse equals the <span className="text-emerald-300 font-semibold">area under τ_net(t) vs. t</span>.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
