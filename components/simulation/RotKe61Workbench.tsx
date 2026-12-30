'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  CircleDot,
  Compass,
  Disc,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_ROTKE61_PARAMS,
  cleanZero,
  computeRotKe61State,
  type FixedAxisSetupId,
  type RollingBodyShapeId,
  type RollingConstraintId,
  type RotKe61Mode,
  type RotKe61Params,
  type RotorBodyShapeId,
} from '@/lib/physics/rotational-kinetic-energy-6-1';
import { RotKe61Viewport } from './rotke61/RotKe61Viewport';
import { RotKe61AnalysisPanel } from './rotke61/RotKe61AnalysisPanel';

export interface RotKe61WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const ROTOR_SHAPES: Array<{ id: RotorBodyShapeId; label: string; formula: string }> = [
  { id: 'solid_disk', label: 'Solid Disk', formula: '½MR²' },
  { id: 'thin_hoop', label: 'Thin Hoop', formula: 'MR²' },
  { id: 'thin_rod', label: 'Uniform Rod', formula: '⅓MR²' },
  { id: 'dumbbell_collars', label: 'Two-Mass', formula: 'Mr²' },
];

const FIXED_AXIS_SETUPS: Array<{ id: FixedAxisSetupId; label: string; sub: string }> = [
  { id: 'point_orbit', label: 'Point Orbit', sub: 'I = mr²' },
  { id: 'offset_disk_pivot', label: 'Rim Disk', sub: 'I_P = I_cm+md²' },
  { id: 'contact_pivot_roll', label: 'Contact Pivot', sub: 'I_P = 3/2 mR²' },
];

const ROLLING_SHAPES: Array<{ id: RollingBodyShapeId; label: string; factor: string }> = [
  { id: 'solid_sphere', label: 'Solid Sphere', factor: '2/5' },
  { id: 'solid_cylinder', label: 'Cylinder', factor: '1/2' },
  { id: 'hollow_sphere', label: 'Hollow Sph.', factor: '2/3' },
  { id: 'thin_hoop', label: 'Thin Hoop', factor: '1' },
];

const ROLLING_CONSTRAINTS: Array<{ id: RollingConstraintId; label: string }> = [
  { id: 'pure_rolling', label: 'Pure Roll' },
  { id: 'pure_sliding', label: 'Pure Slide' },
  { id: 'pure_spinning', label: 'Spin Place' },
  { id: 'custom_slip', label: 'Custom Slip' },
];

function formatSigned(val: number, decimals = 1): string {
  const cleaned = cleanZero(val, decimals === 2 ? 0.005 : 0.05);
  if (cleaned === 0) return (0).toFixed(decimals);
  return `${cleaned > 0 ? '+' : ''}${cleaned.toFixed(decimals)}`;
}

export function RotKe61Workbench({
  externalViewMode = '3d',
}: RotKe61WorkbenchProps) {
  const [params, setParams] = useState<RotKe61Params>(DEFAULT_ROTKE61_PARAMS);

  useSceneSnapshotBridge(
    'rotke61',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeRotKe61State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof RotKe61Params>(key: K, value: RotKe61Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<RotKe61Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const modeButtons: Array<{
    id: RotKe61Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'cm_at_rest_elements', label: 'Stationary CM', icon: <Disc className="w-3.5 h-3.5" /> },
    { id: 'fixed_axis_equiv', label: 'Fixed-Axis Equiv.', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'rolling_energy_split', label: 'Rolling Split Lab', icon: <CircleDot className="w-3.5 h-3.5" /> },
    { id: 'scalar_comparison', label: 'Dual-Rotor Lab', icon: <Gauge className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'cm_at_rest_elements') {
      const c = result.cmLab;
      return `v_cm = 0.0 m/s  |  K_rot = ½Iω² = ${c.kRotJ.toFixed(1)} J  ≡  Σ(½mᵢvᵢ²) = ${c.sumDiscreteElementsJ.toFixed(1)} J`;
    }
    if (params.mode === 'fixed_axis_equiv') {
      const f = result.fixedAxis;
      return f.isPointMassPureEquiv
        ? `½Iω² = ${f.kRotAboutAxisJ.toFixed(1)} J  ≡  ½mv² = ${f.kTransCmJ.toFixed(1)} J  (Exact Fixed-Axis Equivalence)`
        : `½I_Pω² = ${f.kRotAboutAxisJ.toFixed(1)} J  ≡  K_tr (${f.kTransCmJ.toFixed(1)} J) + K_cm (${f.kRotAboutCmJ.toFixed(1)} J)`;
    }
    if (params.mode === 'rolling_energy_split') {
      const r = result.rolling;
      return `K_tot = K_tr (${r.kTransJ.toFixed(1)} J) + K_rot (${r.kRotJ.toFixed(1)} J) = ${r.kTotalJ.toFixed(1)} J  (${r.rotSharePct.toFixed(1)}% rot)`;
    }
    const cmp = result.comparison;
    return `Scalar Sum: K_sys = K_A (${cmp.rotorA.kRotJ.toFixed(1)} J) + K_B (${cmp.rotorB.kRotJ.toFixed(1)} J) = ${cmp.totalSystemKeJ.toFixed(1)} J${cmp.oppositeSpinDirections ? '  ·  Opposite Spins ADD!' : ''}`;
  }, [params.mode, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'cm_at_rest_elements') {
      const c = result.cmLab;
      return `EK 6.1.A.2 & 6.1.A.3: CM is at rest (v_cm = 0.0 m/s), yet moving mass points (rim v = ${c.rimSpeedMps.toFixed(1)} m/s) give scalar K_rot = ½Iω² = +${c.kRotJ.toFixed(2)} J for ω = ${formatSigned(c.omegaRadS, 1)} rad/s.`;
    }
    if (params.mode === 'fixed_axis_equiv') {
      const f = result.fixedAxis;
      if (f.isPointMassPureEquiv) {
        return `EK 6.1.A.1.i: About the fixed axis, ½Iω² = ½(mr²)ω² = ${f.kRotAboutAxisJ.toFixed(2)} J is identically equal to translational ½mv² = ${f.kTransCmJ.toFixed(2)} J (do not double-count!).`;
      }
      return `EK 6.1.A.1.i: Using parallel-axis inertia I_P = ${f.inertiaAboutAxisKgM2.toFixed(2)} kg·m², ½I_Pω² = ${f.kRotAboutAxisJ.toFixed(2)} J equals K_trans (${f.kTransCmJ.toFixed(2)} J) + K_rot,cm (${f.kRotAboutCmJ.toFixed(2)} J) exactly.`;
    }
    if (params.mode === 'rolling_energy_split') {
      const r = result.rolling;
      return `EK 6.1.A.1.ii: ${r.shapeLabel} (${r.constraintLabel}) splits K_total = ${r.kTotalJ.toFixed(2)} J into ${r.transSharePct.toFixed(1)}% translational (${r.kTransJ.toFixed(1)} J) + ${r.rotSharePct.toFixed(1)}% rotational (${r.kRotJ.toFixed(1)} J).`;
    }
    const cmp = result.comparison;
    return `EK 6.1.A.3: Rotational kinetic energy is a scalar — ${cmp.comparisonVerdict}; total system energy K_sys = K_A (${cmp.rotorA.kRotJ.toFixed(1)} J) + K_B (${cmp.rotorB.kRotJ.toFixed(1)} J) = ${cmp.totalSystemKeJ.toFixed(1)} J.`;
  }, [params.mode, result]);

  return (
    <div
      data-testid="rotke61-workbench"
      className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none"
    >
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <RotKe61Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top Center Topic 6.1 Equation & CED Badge */}
      <div
        data-testid="rotke61-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
            Topic 6.1 • Rotational Kinetic Energy
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-rotke61-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="rotke61-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          CED 6.1
        </button>
      </div>

      {/* Unobstructed Live Proof Strip below Top Header */}
      <div
        data-testid="rotke61-proof-pill"
        className="fixed top-[112px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap"
      >
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="rotke61-controls-dock"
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
                    data-testid={`rotke61-mode-${mb.id}`}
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
            data-testid="rotke61-telemetry-grid"
            className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20"
          >
            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Inertia <span className="normal-case">I</span>
              </div>
              <div
                data-testid="rotke61-readout-inertia"
                className="text-sm font-mono font-bold tabular-nums text-sky-300"
              >
                {result.activeInertiaKgM2.toFixed(2)}{' '}
                <span className="text-[10px] font-normal">kg·m²</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Angular Vel <span className="normal-case">ω</span>
              </div>
              <div
                data-testid="rotke61-readout-omega"
                className={`text-sm font-mono font-bold tabular-nums ${
                  result.activeOmegaRadS < 0 ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {formatSigned(result.activeOmegaRadS, 1)}{' '}
                <span className="text-[10px] font-normal">rad/s</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Rot. Energy <span className="normal-case">K_rot</span>
              </div>
              <div
                data-testid="rotke61-readout-krot"
                className="text-sm font-mono font-bold tabular-nums text-amber-300"
              >
                {result.activeKRotJ.toFixed(1)}{' '}
                <span className="text-[10px] font-normal">J</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Total <span className="normal-case">K_total</span>
              </div>
              <div
                data-testid="rotke61-readout-ktotal"
                className="text-sm font-mono font-bold tabular-nums text-emerald-200"
              >
                {result.activeKTotalJ.toFixed(1)}{' '}
                <span className="text-[10px] font-normal">J</span>
              </div>
            </div>
          </div>

          {/* Play / Pause / Reset Bar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="rotke61-play-toggle"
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
              data-testid="rotke61-reset-btn"
              onClick={() => {
                setResetSimNonce((n) => n + 1);
                setParams(DEFAULT_ROTKE61_PARAMS);
              }}
              aria-label="Reset simulation parameters"
              className="px-2.5 py-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 text-emerald-200 hover:border-emerald-400/50 transition-colors cursor-pointer"
              title="Reset to default Topic 6.1 configuration"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ================= MODE 1: STATIONARY CM & MOVING ELEMENTS ================= */}
          {params.mode === 'cm_at_rest_elements' && (
            <div className="space-y-2.5">
              {/* Quick Scalar & Scaling Presets */}
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="rotke61-preset-flip-spin"
                  onClick={() =>
                    updateParam(
                      'rotorOmegaRadS',
                      params.rotorOmegaRadS === 0 ? -4.0 : -params.rotorOmegaRadS,
                    )
                  }
                  className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-amber-500/18 border border-amber-400/50 text-[10px] font-mono text-amber-100 hover:bg-amber-500/28 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeftRight className="w-3 h-3 shrink-0" />
                  Flip Spin (±ω)
                </button>
                <button
                  type="button"
                  data-testid="rotke61-preset-double-omega"
                  onClick={() =>
                    handleApplyPreset({
                      rotorShape: 'solid_disk',
                      rotorMassKg: 4.0,
                      rotorRadiusM: 1.0,
                      rotorOmegaRadS: 8.0,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/45 text-[10px] font-mono text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
                >
                  2× Speed (4× K)
                </button>
                <button
                  type="button"
                  data-testid="rotke61-preset-double-inertia"
                  onClick={() =>
                    handleApplyPreset({
                      rotorShape: 'thin_hoop',
                      rotorMassKg: 4.0,
                      rotorRadiusM: 1.0,
                      rotorOmegaRadS: 4.0,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-sky-500/15 border border-sky-400/45 text-[10px] font-mono text-sky-100 hover:bg-sky-500/25 cursor-pointer"
                >
                  Hoop 2×I (2× K)
                </button>
                <button
                  type="button"
                  data-testid="rotke61-preset-rest"
                  onClick={() => updateParam('rotorOmegaRadS', 0)}
                  className="px-2 py-1.5 rounded-md bg-[var(--surface-canvas)] border border-emerald-500/25 text-[10px] font-mono text-emerald-200/85 hover:border-emerald-400/50 cursor-pointer"
                >
                  Stop (ω = 0)
                </button>
              </div>

              {/* Rotor Geometry Selector */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                  Rigid Body Geometry (CM Fixed)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {ROTOR_SHAPES.map((s) => {
                    const active = params.rotorShape === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        data-testid={`rotke61-rotor-${s.id}`}
                        onClick={() => updateParam('rotorShape', s.id)}
                        className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45'
                        }`}
                      >
                        <div className="font-semibold leading-tight">{s.label}</div>
                        <div className="text-[9px] text-emerald-300/80">{s.formula}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sliders */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">Signed Spin ω</span>
                    <span className="text-amber-200 tabular-nums">
                      {formatSigned(params.rotorOmegaRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="rotke61-slider-omega"
                    min={-10}
                    max={10}
                    step={0.5}
                    value={params.rotorOmegaRadS}
                    onChange={(e) => updateParam('rotorOmegaRadS', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-sky-300">System Mass M</span>
                    <span className="text-sky-200 tabular-nums">{params.rotorMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={params.rotorMassKg}
                    onChange={(e) => updateParam('rotorMassKg', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-300">Outer Radius R</span>
                    <span className="text-emerald-200 tabular-nums">{params.rotorRadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.5}
                    step={0.05}
                    value={params.rotorRadiusM}
                    onChange={(e) => updateParam('rotorRadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                {params.rotorShape === 'dumbbell_collars' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-amber-300">Collar Radius r_c</span>
                      <span className="text-amber-200 tabular-nums">
                        {params.collarOffsetM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={params.rotorRadiusM}
                      step={0.05}
                      value={Math.min(params.rotorRadiusM, params.collarOffsetM)}
                      onChange={(e) => updateParam('collarOffsetM', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* ================= MODE 2: FIXED-AXIS EQUIVALENCE (EK 6.1.A.1.i) ================= */}
          {params.mode === 'fixed_axis_equiv' && (
            <div className="space-y-2.5">
              {/* Live Equivalence Readout */}
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 text-[10px] font-mono">
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-emerald-300/80">½ I_axis ω²</div>
                  <div className="font-bold text-emerald-200 tabular-nums">
                    {result.fixedAxis.kRotAboutAxisJ.toFixed(2)} J
                  </div>
                </div>
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-sky-300/80">
                    {result.fixedAxis.isPointMassPureEquiv ? '½ m v² (TRANS)' : 'K_tr + K_cm'}
                  </div>
                  <div className="font-bold text-sky-200 tabular-nums">
                    {result.fixedAxis.kSumCmPlusTransJ.toFixed(2)} J
                  </div>
                </div>
              </div>

              {/* Setup Selector */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                  Fixed-Axis System
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {FIXED_AXIS_SETUPS.map((st) => {
                    const active = params.fixedAxisSetup === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        data-testid={`rotke61-fixed-${st.id}`}
                        onClick={() => updateParam('fixedAxisSetup', st.id)}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-md border text-[10px] font-mono transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45'
                        }`}
                      >
                        <span className="font-semibold">{st.label}</span>
                        <span className="text-[9px] text-emerald-300/85">{st.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sliders */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-sky-300">Object Mass m</span>
                    <span className="text-sky-200 tabular-nums">{params.orbitMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={params.orbitMassKg}
                    onChange={(e) => updateParam('orbitMassKg', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-300">Axis Distance r</span>
                    <span className="text-emerald-200 tabular-nums">{params.orbitRadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.1}
                    value={params.orbitRadiusM}
                    onChange={(e) => updateParam('orbitRadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">Angular Velocity ω</span>
                    <span className="text-amber-200 tabular-nums">
                      {formatSigned(params.orbitOmegaRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.orbitOmegaRadS}
                    onChange={(e) => updateParam('orbitOmegaRadS', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 3: ROLLING RIGID BODY ENERGY SPLIT (EK 6.1.A.1.ii) ================= */}
          {params.mode === 'rolling_energy_split' && (
            <div className="space-y-2.5">
              {/* Energy Partition Bar */}
              <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1.5">
                <div className="flex justify-between text-[10px] font-mono">
                  <span className="text-sky-300">
                    K_tr {result.rolling.transSharePct.toFixed(1)}% ({result.rolling.kTransJ.toFixed(1)} J)
                  </span>
                  <span className="text-amber-300">
                    K_rot {result.rolling.rotSharePct.toFixed(1)}% ({result.rolling.kRotJ.toFixed(1)} J)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded bg-emerald-950 overflow-hidden flex">
                  <div
                    className="h-full bg-sky-400 transition-all"
                    style={{ width: `${result.rolling.transSharePct}%` }}
                  />
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${result.rolling.rotSharePct}%` }}
                  />
                </div>
              </div>

              {/* Rolling Shape Selector */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                  Rigid Body Shape (I_cm = cMR²)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {ROLLING_SHAPES.map((rs) => {
                    const active = params.rollingShape === rs.id;
                    return (
                      <button
                        key={rs.id}
                        type="button"
                        data-testid={`rotke61-rolling-${rs.id}`}
                        onClick={() => updateParam('rollingShape', rs.id)}
                        className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45'
                        }`}
                      >
                        <div className="font-semibold leading-tight">{rs.label}</div>
                        <div className="text-[9px] text-emerald-300/80">c = {rs.factor}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Motion Regime Constraint */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                  Kinematic Constraint
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {ROLLING_CONSTRAINTS.map((rc) => {
                    const active = params.rollingConstraint === rc.id;
                    return (
                      <button
                        key={rc.id}
                        type="button"
                        data-testid={`rotke61-constraint-${rc.id}`}
                        onClick={() => updateParam('rollingConstraint', rc.id)}
                        className={`px-2 py-1 rounded-md border text-[10px] font-mono transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45'
                        }`}
                      >
                        {rc.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sliders */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                {params.rollingConstraint !== 'pure_spinning' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-sky-300">CM Speed v_cm</span>
                      <span className="text-sky-200 tabular-nums">
                        {params.rollingVcmMps.toFixed(1)} m/s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={params.rollingVcmMps}
                      onChange={(e) => updateParam('rollingVcmMps', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>
                )}

                {(params.rollingConstraint === 'pure_spinning' ||
                  params.rollingConstraint === 'custom_slip') && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-amber-300">Spin Speed ω</span>
                      <span className="text-amber-200 tabular-nums">
                        {params.rollingCustomOmegaRadS.toFixed(1)} rad/s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={14}
                      step={0.5}
                      value={params.rollingCustomOmegaRadS}
                      onChange={(e) => updateParam('rollingCustomOmegaRadS', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                )}

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Body Mass M</span>
                    <span className="text-emerald-300 tabular-nums">{params.rollingMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={params.rollingMassKg}
                    onChange={(e) => updateParam('rollingMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Body Radius R</span>
                    <span className="text-emerald-300 tabular-nums">{params.rollingRadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={0.8}
                    step={0.05}
                    value={params.rollingRadiusM}
                    onChange={(e) => updateParam('rollingRadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 4: DUAL-ROTOR SCALAR COMPARISON (EK 6.1.A.3 & 2.C) ================= */}
          {params.mode === 'scalar_comparison' && (
            <div className="space-y-2.5">
              {/* Quick Comparison Presets */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  data-testid="rotke61-dual-opposite"
                  onClick={() =>
                    handleApplyPreset({
                      rotorAShape: 'solid_disk',
                      rotorAMassKg: 4.0,
                      rotorARadiusM: 1.0,
                      rotorAOmegaRadS: 4.0,
                      rotorBShape: 'solid_disk',
                      rotorBMassKg: 4.0,
                      rotorBRadiusM: 1.0,
                      rotorBOmegaRadS: -4.0,
                    })
                  }
                  className="px-1.5 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/45 text-[9px] font-mono text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
                >
                  +ω vs −ω
                </button>
                <button
                  type="button"
                  data-testid="rotke61-dual-disk-hoop"
                  onClick={() =>
                    handleApplyPreset({
                      rotorAShape: 'solid_disk',
                      rotorAMassKg: 4.0,
                      rotorARadiusM: 1.0,
                      rotorAOmegaRadS: 4.0,
                      rotorBShape: 'thin_hoop',
                      rotorBMassKg: 4.0,
                      rotorBRadiusM: 1.0,
                      rotorBOmegaRadS: 4.0,
                    })
                  }
                  className="px-1.5 py-1.5 rounded-md bg-sky-500/15 border border-sky-400/45 text-[9px] font-mono text-sky-100 hover:bg-sky-500/25 cursor-pointer"
                >
                  Disk vs Hoop
                </button>
                <button
                  type="button"
                  data-testid="rotke61-dual-2w-vs-2i"
                  onClick={() =>
                    handleApplyPreset({
                      rotorAShape: 'solid_disk',
                      rotorAMassKg: 4.0,
                      rotorARadiusM: 1.0,
                      rotorAOmegaRadS: 6.0,
                      rotorBShape: 'thin_hoop',
                      rotorBMassKg: 4.0,
                      rotorBRadiusM: 1.0,
                      rotorBOmegaRadS: 3.0,
                    })
                  }
                  className="px-1.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-[9px] font-mono text-amber-100 hover:bg-amber-500/25 cursor-pointer"
                >
                  2ω vs 2I
                </button>
              </div>

              {/* Rotor A Card */}
              <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/30 space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="font-bold text-sky-300">ROTOR A (LEFT)</span>
                  <span className="text-sky-200 tabular-nums">
                    K_A = {result.comparison.rotorA.kRotJ.toFixed(1)} J
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(['solid_disk', 'thin_hoop'] as RotorBodyShapeId[]).map((sid) => (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => updateParam('rotorAShape', sid)}
                      className={`py-1 rounded border text-[9px] font-mono cursor-pointer ${
                        params.rotorAShape === sid
                          ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                      }`}
                    >
                      {sid === 'solid_disk' ? 'Solid Disk' : 'Thin Hoop'}
                    </button>
                  ))}
                </div>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-sky-200/80">ω_A</span>
                    <span className="text-sky-300 tabular-nums">
                      {formatSigned(params.rotorAOmegaRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.rotorAOmegaRadS}
                    onChange={(e) => updateParam('rotorAOmegaRadS', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>

              {/* Rotor B Card */}
              <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-amber-500/30 space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="font-bold text-amber-300">ROTOR B (RIGHT)</span>
                  <span className="text-amber-200 tabular-nums">
                    K_B = {result.comparison.rotorB.kRotJ.toFixed(1)} J
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(['solid_disk', 'thin_hoop'] as RotorBodyShapeId[]).map((sid) => (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => updateParam('rotorBShape', sid)}
                      className={`py-1 rounded border text-[9px] font-mono cursor-pointer ${
                        params.rotorBShape === sid
                          ? 'bg-amber-500/25 border-amber-400 text-amber-50'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                      }`}
                    >
                      {sid === 'solid_disk' ? 'Solid Disk' : 'Thin Hoop'}
                    </button>
                  ))}
                </div>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-amber-200/80">ω_B</span>
                    <span className="text-amber-300 tabular-nums">
                      {formatSigned(params.rotorBOmegaRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.rotorBOmegaRadS}
                    onChange={(e) => updateParam('rotorBOmegaRadS', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Shared Visual Guides Toggle Strip */}
          <div className="pt-2 border-t border-emerald-500/15 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
              <SlidersHorizontal className="w-3 h-3" />
              Visual Guides
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => updateParam('showVelocityVectors', !params.showVelocityVectors)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showVelocityVectors
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Velocity v
              </button>
              <button
                type="button"
                onClick={() => updateParam('showEnergyRings', !params.showEnergyRings)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showEnergyRings
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                KE Rings
              </button>
              <button
                type="button"
                onClick={() => updateParam('showAxisGuides', !params.showAxisGuides)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showAxisGuides
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Axis & ω
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP CED Suggested Skills Analysis Panel */}
      <RotKe61AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div
        data-testid="rotke61-bottom-insight"
        className="fixed bottom-3 left-[328px] right-[380px] z-20 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-xl flex items-center justify-between gap-3"
      >
        <p className="text-[11px] font-mono text-emerald-100/95 truncate" title={bottomInsight}>
          {bottomInsight}
        </p>
        <span className="shrink-0 text-[10px] font-mono text-emerald-400/80">
          LO 6.1.A • {externalViewMode.toUpperCase()}
        </span>
      </div>

      {/* AP Physics C CED 6.1 Official Reference Modal (CED p. 111) */}
      {showCedModal && (
        <div
          data-testid="rotke61-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/40 shadow-2xl overflow-hidden text-emerald-50">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-canvas)]">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-400">
                  AP Physics C: Mechanics • Unit 6 (CED p. 111)
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 6.1: Rotational Kinetic Energy
                </h2>
              </div>
              <button
                type="button"
                data-testid="rotke61-ced-close"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 6.1 reference"
                className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs leading-relaxed">
              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/25">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mb-1">
                  Learning Objective 6.1.A
                </div>
                <p className="text-emerald-100">
                  Describe the rotational kinetic energy of a rigid system in terms of the rotational inertia and angular velocity of that rigid system.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Essential Knowledge
                </div>
                <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2.5 text-emerald-100/90">
                  <p>
                    <strong className="text-emerald-300 font-mono">6.1.A.1:</strong> The rotational kinetic energy of an object or rigid system is related to the rotational inertia and angular velocity of the rigid system and is given by:
                  </p>
                  <div className="py-2 px-3 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 flex items-center justify-center">
                    <MathFormula formulaKey="sim-rotke61" className="text-emerald-100 text-sm" />
                  </div>
                  <p className="pl-3 border-l-2 border-emerald-500/35">
                    <strong className="text-emerald-300 font-mono">6.1.A.1.i:</strong> The rotational inertia of an object about a fixed axis can be used to show that the rotational kinetic energy of that object is equivalent to its translational kinetic energy, which is its total kinetic energy.
                  </p>
                  <p className="pl-3 border-l-2 border-emerald-500/35">
                    <strong className="text-emerald-300 font-mono">6.1.A.1.ii:</strong> The total kinetic energy of a rigid system is the sum of its rotational kinetic energy due to its rotation about its center of mass and the translational kinetic energy due to the linear motion of its center of mass.
                  </p>
                  <p>
                    <strong className="text-emerald-300 font-mono">6.1.A.2:</strong> A rigid system can have rotational kinetic energy while its center of mass is at rest due to the individual points within the rigid system having linear speed and, therefore, kinetic energy.
                  </p>
                  <p>
                    <strong className="text-emerald-300 font-mono">6.1.A.3:</strong> Rotational kinetic energy is a scalar quantity.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Suggested AP Science Practice Skills
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">1.C</span> — Create qualitative sketches of graphs that represent features of a model or the behavior of the physical system.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">2.C</span> — Compare physical quantities between two or more scenarios or at different times and/or locations within a single scenario.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">3.B</span> — Apply an appropriate law, definition, theoretical relationship, or model to make a claim.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">3.C</span> — Justify or support a claim using evidence from experimental data, physical representations, or physical principles or laws.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
