'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Disc,
  Gauge,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  SlidersHorizontal,
  TriangleRight,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_ROTDYN56_PARAMS,
  cleanZero,
  computeRotDyn56State,
  type PulleyShapeId,
  type RecordedTrialPoint,
  type RollingShapeId,
  type RotDyn56Mode,
  type RotDyn56Params,
  type RotorShapeId,
} from '@/lib/physics/rotational-dynamics-5-6';
import { RotDyn56Viewport } from './rotdyn56/RotDyn56Viewport';
import { RotDyn56AnalysisPanel } from './rotdyn56/RotDyn56AnalysisPanel';

export interface RotDyn56WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const ROTOR_SHAPES: Array<{ id: RotorShapeId; label: string; formula: string }> = [
  { id: 'solid_disk', label: 'Solid Disk', formula: '½MR²' },
  { id: 'thin_hoop', label: 'Thin Hoop', formula: 'MR²' },
  { id: 'thin_rod', label: 'Thin Rod', formula: '1/12 ML²' },
  { id: 'sliding_collars', label: 'Collars', formula: 'I₀ + 2mr²' },
];

const PULLEY_SHAPES: Array<{ id: PulleyShapeId; label: string; factor: string }> = [
  { id: 'solid_disk', label: 'Solid Disk', factor: 'c=½' },
  { id: 'thin_hoop', label: 'Thin Hoop', factor: 'c=1' },
  { id: 'spoked_wheel', label: 'Spoked', factor: 'c=¾' },
  { id: 'massless', label: 'Massless', factor: 'I=0' },
];

const ROLLING_SHAPES: Array<{ id: RollingShapeId; label: string; factor: string }> = [
  { id: 'solid_sphere', label: 'Solid Sphere', factor: '2/5' },
  { id: 'solid_cylinder', label: 'Cylinder', factor: '1/2' },
  { id: 'hollow_sphere', label: 'Hollow Sph.', factor: '2/3' },
  { id: 'thin_hoop', label: 'Thin Hoop', factor: '1' },
];

function formatSigned(val: number, decimals = 1): string {
  const cleaned = cleanZero(val, decimals === 2 ? 0.005 : 0.05);
  if (cleaned === 0) return (0).toFixed(decimals);
  return `${cleaned > 0 ? '+' : ''}${cleaned.toFixed(decimals)}`;
}

export function RotDyn56Workbench({
  externalViewMode = '3d',
}: RotDyn56WorkbenchProps) {
  const [params, setParams] = useState<RotDyn56Params>(DEFAULT_ROTDYN56_PARAMS);
  const [recordedTrials, setRecordedTrials] = useState<RecordedTrialPoint[]>([]);

  useSceneSnapshotBridge(
    'rotdyn56',
    () => ({ params, recordedTrials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (Array.isArray(saved.recordedTrials)) setRecordedTrials(() => saved.recordedTrials as typeof recordedTrials);
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeRotDyn56State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof RotDyn56Params>(key: K, value: RotDyn56Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<RotDyn56Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleRecordTrial = useCallback(() => {
    const netTorqueNm = cleanZero(result.activeNetTorqueNm, 0.001);
    const inertiaKgM2 = Math.max(0.01, result.activeInertiaKgM2);
    const alphaRadS2 = cleanZero(result.activeAlphaRadS2, 0.001);
    setRecordedTrials((prev) => {
      const idx = prev.length + 1;
      const point: RecordedTrialPoint = {
        id: `trial-${Date.now()}-${idx}`,
        netTorqueNm,
        inertiaKgM2,
        invInertia: 1 / inertiaKgM2,
        alphaRadS2,
        label: `T${idx}`,
      };
      return [...prev.slice(-11), point];
    });
  }, [result.activeAlphaRadS2, result.activeInertiaKgM2, result.activeNetTorqueNm]);

  const handleClearTrials = useCallback(() => {
    setRecordedTrials([]);
  }, []);

  const modeButtons: Array<{
    id: RotDyn56Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'torque_inertia_lab', label: 'α = Στ/I Lab', icon: <Disc className="w-3.5 h-3.5" /> },
    { id: 'massive_pulley_atwood', label: 'Massive Atwood', icon: <Gauge className="w-3.5 h-3.5" /> },
    { id: 'rolling_incline', label: 'Rolling Incline', icon: <TriangleRight className="w-3.5 h-3.5" /> },
    { id: 'pivoted_falling_rod', label: 'Hinged Rod', icon: <Compass className="w-3.5 h-3.5" /> },
  ];

  const bottomInsight = useMemo(() => {
    if (params.mode === 'torque_inertia_lab') {
      const t = result.torqueLab;
      if (!t.isChangingOmega) {
        return `EK 5.6.A.1: Net torque Στ = 0.0 N·m ⇒ α = 0.00 rad/s², so angular velocity stays constant (ω = ${formatSigned(params.initialOmegaRadS, 1)} rad/s).`;
      }
      return `EK 5.6.A.2: Στ = ${formatSigned(t.netTorqueNm, 1)} N·m on I = ${t.inertiaKgM2.toFixed(2)} kg·m² drives α = Στ/I = ${formatSigned(t.alphaRadS2, 2)} rad/s² (${t.directionLabel}).`;
    }
    if (params.mode === 'massive_pulley_atwood') {
      const a = result.atwood;
      if (params.pulleyShape === 'massless') {
        return `EK 5.6.A.3: Massless pulley limit (I = 0) ⇒ T₂ = T₁ = ${a.tension1N.toFixed(1)} N and ideal a = ${a.idealAccelMps2.toFixed(2)} m/s².`;
      }
      return `EK 5.6.A.3: Massive pulley requires T₂ (${a.tension2N.toFixed(1)} N) ≠ T₁ (${a.tension1N.toFixed(1)} N) for τ = (T₁−T₂)R ⇒ a = ${a.linearAccelMps2.toFixed(2)} m/s² (${a.accelReductionPct.toFixed(0)}% slower than ideal).`;
    }
    if (params.mode === 'rolling_incline') {
      const r = result.rolling;
      if (r.isSlipping) {
        return `EK 5.6.A.3: Slipping! μ_s = ${params.staticMuS.toFixed(2)} < μ_min (${r.minMuForNoSlip.toFixed(2)}) ⇒ a_cm = ${r.linearAccelMps2.toFixed(2)} m/s² > Rα (${(params.rollingRadiusM * r.alphaRadS2).toFixed(2)} m/s²).`;
      }
      return `EK 5.6.A.3: Rolling without slipping — f_s = ${r.actualFrictionN.toFixed(1)} N drives α = ${r.alphaRadS2.toFixed(2)} rad/s² while reducing a_cm to ${r.linearAccelMps2.toFixed(2)} m/s² vs ${r.blockFrictionlessAccelMps2.toFixed(2)} m/s² sliding.`;
    }
    const rod = result.rod;
    if (rod.exceedsFreeFallG) {
      return `EK 5.6.A.3: Separate linear & rotational analysis reveals a_tip = Lα = ${rod.tipTangentialAccelMps2.toFixed(2)} m/s² (${rod.tipAccelInGs.toFixed(2)}g > g!) while hinge exerts H_y = ${rod.hingeReactionY_N.toFixed(1)} N.`;
    }
    return `EK 5.6.A.3: Gravity torque Στ = ${formatSigned(rod.netTorqueHingeNm, 1)} N·m gives α = ${formatSigned(rod.alphaRadS2, 2)} rad/s² and a_tip = ${rod.tipAccelInGs.toFixed(2)}g with hinge H = (${rod.hingeReactionX_N.toFixed(1)}, ${rod.hingeReactionY_N.toFixed(1)}) N.`;
  }, [params.initialOmegaRadS, params.mode, params.pulleyShape, params.rollingRadiusM, params.staticMuS, result]);

  return (
    <div
      data-testid="rotdyn56-workbench"
      className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none"
    >
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <RotDyn56Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top Center Topic 5.6 Equation & CED Badge */}
      <div
        data-testid="rotdyn56-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
            Topic 5.6 • Rotational 2nd Law
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-rotdyn56-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="rotdyn56-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          CED 5.6
        </button>
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="rotdyn56-controls-dock"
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
                    data-testid={`rotdyn56-mode-${mb.id}`}
                    onClick={() => {
                      setResetSimNonce((n) => n + 1);
                      setParams((prev) => ({ ...prev, mode: mb.id, isPlaying: false }));
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50 shadow-sm'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45 hover:text-emerald-50'
                    }`}
                  >
                    <span className="text-emerald-300">{mb.icon}</span>
                    <span className="truncate">{mb.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2x2 Live Telemetry Readout */}
          <div
            data-testid="rotdyn56-telemetry-grid"
            className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20"
          >
            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Net Torque <span className="normal-case">Στ</span>
              </div>
              <div
                data-testid="rotdyn56-readout-torque"
                className={`text-sm font-mono font-bold tabular-nums ${
                  Math.abs(result.activeNetTorqueNm) < 0.05 ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {formatSigned(result.activeNetTorqueNm, 1)}{' '}
                <span className="text-[10px] font-normal">N·m</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Inertia <span className="normal-case">I_sys</span>
              </div>
              <div
                data-testid="rotdyn56-readout-inertia"
                className="text-sm font-mono font-bold tabular-nums text-sky-300"
              >
                {result.activeInertiaKgM2.toFixed(2)}{' '}
                <span className="text-[10px] font-normal">kg·m²</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Angular Accel <span className="normal-case">α</span>
              </div>
              <div
                data-testid="rotdyn56-readout-alpha"
                className={`text-sm font-mono font-bold tabular-nums ${
                  Math.abs(result.activeAlphaRadS2) < 0.02 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {formatSigned(result.activeAlphaRadS2, 2)}{' '}
                <span className="text-[10px] font-normal">rad/s²</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                State (5.6.A)
              </div>
              <div
                data-testid="rotdyn56-readout-status"
                className="text-[11px] font-mono font-bold leading-tight truncate text-emerald-200"
                title={result.activeStateLabel}
              >
                {result.activeStateLabel}
              </div>
            </div>
          </div>

          {/* Play / Pause / Reset Bar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="rotdyn56-play-toggle"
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
              data-testid="rotdyn56-reset-btn"
              onClick={() => {
                setResetSimNonce((n) => n + 1);
                updateParam('isPlaying', false);
              }}
              aria-label="Reset motion state"
              className="px-2.5 py-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 text-emerald-200 hover:border-emerald-400/50 transition-colors cursor-pointer"
              title="Reset pose and velocity"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ================= MODE 1: α = Στ / I LAB ================= */}
          {params.mode === 'torque_inertia_lab' && (
            <div className="space-y-2.5">
              {/* Quick Presets + Record Trial */}
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="rotdyn56-preset-spinup"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: true,
                      rotorShape: 'solid_disk',
                      rotorMassKg: 4.0,
                      rotorRadiusM: 1.0,
                      appliedForceN: 18,
                      appliedRadiusM: 1.0,
                      frictionTorqueNm: 2.0,
                      initialOmegaRadS: 0.0,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/45 text-[10px] font-mono text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
                >
                  Spin-Up (+α)
                </button>
                <button
                  type="button"
                  data-testid="rotdyn56-preset-double-i"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: true,
                      rotorShape: 'thin_hoop',
                      rotorMassKg: 4.0,
                      rotorRadiusM: 1.0,
                      appliedForceN: 18,
                      appliedRadiusM: 1.0,
                      frictionTorqueNm: 2.0,
                      initialOmegaRadS: 0.0,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-sky-500/15 border border-sky-400/45 text-[10px] font-mono text-sky-100 hover:bg-sky-500/25 cursor-pointer"
                >
                  2× Inertia (½α)
                </button>
                <button
                  type="button"
                  data-testid="rotdyn56-preset-braking"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: true,
                      rotorShape: 'solid_disk',
                      rotorMassKg: 4.0,
                      rotorRadiusM: 1.0,
                      appliedForceN: -12,
                      appliedRadiusM: 1.0,
                      frictionTorqueNm: 2.0,
                      initialOmegaRadS: 3.5,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-[10px] font-mono text-amber-100 hover:bg-amber-500/25 cursor-pointer"
                >
                  Braking (α opp. ω)
                </button>
                <button
                  type="button"
                  data-testid="rotdyn56-dock-record-trial"
                  onClick={handleRecordTrial}
                  className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-[var(--surface-canvas)] border border-emerald-400/50 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <PlusCircle className="w-3 h-3" />
                  Log Trial ({recordedTrials.length})
                </button>
              </div>

              {/* Rotor Geometry Selector */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                  Rotor Geometry (<span className="normal-case">I</span>_sys)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {ROTOR_SHAPES.map((s) => {
                    const active = params.rotorShape === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        data-testid={`rotdyn56-rotor-${s.id}`}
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
                    <span className="text-emerald-300">Tangential Force F_app</span>
                    <span className="text-emerald-200 tabular-nums">
                      {formatSigned(params.appliedForceN, 0)} N
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={params.appliedForceN}
                    onChange={(e) => updateParam('appliedForceN', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Force Lever Arm r_app</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.appliedRadiusM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1.4}
                    step={0.05}
                    value={params.appliedRadiusM}
                    onChange={(e) => updateParam('appliedRadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-sky-300">Rotor Mass M</span>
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
                    <span className="text-sky-300">Rotor Radius R</span>
                    <span className="text-sky-200 tabular-nums">{params.rotorRadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.5}
                    step={0.05}
                    value={params.rotorRadiusM}
                    onChange={(e) => updateParam('rotorRadiusM', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                {params.rotorShape === 'sliding_collars' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-amber-300">Collar Offset r_c</span>
                      <span className="text-amber-200 tabular-nums">
                        {params.collarOffsetM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={1.35}
                      step={0.05}
                      value={params.collarOffsetM}
                      onChange={(e) => updateParam('collarOffsetM', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                )}

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-rose-300">Bearing Friction τ_f</span>
                    <span className="text-rose-200 tabular-nums">
                      {params.frictionTorqueNm.toFixed(1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={params.frictionTorqueNm}
                    onChange={(e) => updateParam('frictionTorqueNm', Number(e.target.value))}
                    className="w-full accent-rose-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Initial Spin ω₀</span>
                    <span className="text-emerald-300 tabular-nums">
                      {formatSigned(params.initialOmegaRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-4.0}
                    max={4.0}
                    step={0.5}
                    value={params.initialOmegaRadS}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('initialOmegaRadS', Number(e.target.value));
                    }}
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 2: MASSIVE PULLEY ATWOOD ================= */}
          {params.mode === 'massive_pulley_atwood' && (
            <div className="space-y-2.5">
              {/* Coupled Linear/Rotational Summary */}
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 text-[11px] font-mono">
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-sky-300/80">TENSIONS T₁ / T₂</div>
                  <div className="font-bold text-sky-200 tabular-nums">
                    {result.atwood.tension1N.toFixed(1)} / {result.atwood.tension2N.toFixed(1)} N
                  </div>
                </div>
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-amber-300/80">LINEAR a / a_ideal</div>
                  <div className="font-bold text-amber-200 tabular-nums">
                    {result.atwood.linearAccelMps2.toFixed(2)} / {result.atwood.idealAccelMps2.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Pulley Geometry */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                  Pulley Inertia Profile
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {PULLEY_SHAPES.map((p) => {
                    const active = params.pulleyShape === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-testid={`rotdyn56-pulley-${p.id}`}
                        onClick={() => {
                          setResetSimNonce((n) => n + 1);
                          updateParam('pulleyShape', p.id);
                        }}
                        className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45'
                        }`}
                      >
                        <div className="font-semibold leading-tight">{p.label}</div>
                        <div className="text-[9px] text-emerald-300/80">{p.factor}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sliders */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-sky-300">Left Hanging Mass m₁</span>
                    <span className="text-sky-200 tabular-nums">{params.mass1Kg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={params.mass1Kg}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('mass1Kg', Number(e.target.value));
                    }}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">Right Hanging Mass m₂</span>
                    <span className="text-amber-200 tabular-nums">{params.mass2Kg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={params.mass2Kg}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('mass2Kg', Number(e.target.value));
                    }}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-300">Pulley Mass M_p</span>
                    <span className="text-emerald-200 tabular-nums">{params.pulleyMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={params.pulleyMassKg}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('pulleyMassKg', Number(e.target.value));
                    }}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Pulley Radius R</span>
                    <span className="text-emerald-300 tabular-nums">{params.pulleyRadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={0.85}
                    step={0.05}
                    value={params.pulleyRadiusM}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('pulleyRadiusM', Number(e.target.value));
                    }}
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 3: ROLLING INCLINE RACE ================= */}
          {params.mode === 'rolling_incline' && (
            <div className="space-y-2.5">
              {/* Rolling vs Sliding Summary */}
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 text-[11px] font-mono">
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-emerald-300/80">ROLL a / g sin θ</div>
                  <div className="font-bold text-emerald-200 tabular-nums">
                    {result.rolling.linearAccelMps2.toFixed(2)} /{' '}
                    {result.rolling.blockFrictionlessAccelMps2.toFixed(2)}
                  </div>
                </div>
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-amber-300/80">FRICTION f / μ_min</div>
                  <div
                    className={`font-bold tabular-nums ${
                      result.rolling.isSlipping ? 'text-rose-300' : 'text-amber-200'
                    }`}
                  >
                    {result.rolling.actualFrictionN.toFixed(1)}N / {result.rolling.minMuForNoSlip.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Rolling Shape Selector */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                  Rolling Body (I = cMR²)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {ROLLING_SHAPES.map((rs) => {
                    const active = params.rollingShape === rs.id;
                    return (
                      <button
                        key={rs.id}
                        type="button"
                        data-testid={`rotdyn56-rolling-${rs.id}`}
                        onClick={() => {
                          setResetSimNonce((n) => n + 1);
                          updateParam('rollingShape', rs.id);
                        }}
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

              {/* Sliders */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">Incline Angle θ</span>
                    <span className="text-amber-200 tabular-nums">{params.inclineAngleDeg.toFixed(0)}°</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    step={1}
                    value={params.inclineAngleDeg}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('inclineAngleDeg', Number(e.target.value));
                    }}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-rose-300">Static Friction μ_s</span>
                    <span className="text-rose-200 tabular-nums">{params.staticMuS.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.85}
                    step={0.05}
                    value={params.staticMuS}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('staticMuS', Number(e.target.value));
                    }}
                    className="w-full accent-rose-400"
                  />
                </label>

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
                    <span className="text-sky-300">Body Radius R</span>
                    <span className="text-sky-200 tabular-nums">{params.rollingRadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={0.65}
                    step={0.05}
                    value={params.rollingRadiusM}
                    onChange={(e) => updateParam('rollingRadiusM', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 4: PIVOTED FALLING ROD ================= */}
          {params.mode === 'pivoted_falling_rod' && (
            <div className="space-y-2.5">
              {/* Quick Presets */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  data-testid="rotdyn56-rod-horiz"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: false,
                      releaseAngleDeg: 0,
                      tipMassKg: 0,
                      rodMassKg: 3.0,
                      rodLengthM: 2.4,
                    })
                  }
                  className="px-1.5 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/45 text-[10px] font-mono text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
                >
                  0° (1.5g)
                </button>
                <button
                  type="button"
                  data-testid="rotdyn56-rod-raised"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: false,
                      releaseAngleDeg: 45,
                      tipMassKg: 0,
                      rodMassKg: 3.0,
                      rodLengthM: 2.4,
                    })
                  }
                  className="px-1.5 py-1.5 rounded-md bg-[var(--surface-canvas)] border border-emerald-500/25 text-[10px] font-mono text-emerald-200 hover:border-emerald-400 cursor-pointer"
                >
                  Raised 45°
                </button>
                <button
                  type="button"
                  data-testid="rotdyn56-rod-tipmass"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: false,
                      releaseAngleDeg: 0,
                      tipMassKg: 4.0,
                      rodMassKg: 3.0,
                      rodLengthM: 2.4,
                    })
                  }
                  className="px-1.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-[10px] font-mono text-amber-100 hover:bg-amber-500/25 cursor-pointer"
                >
                  Heavy Tip
                </button>
              </div>

              {/* Tip Acceleration & Hinge Summary */}
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 text-[11px] font-mono">
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-amber-300/80">TIP ACCEL a_tip</div>
                  <div
                    className={`font-bold tabular-nums ${
                      result.rod.exceedsFreeFallG ? 'text-amber-300' : 'text-emerald-200'
                    }`}
                  >
                    {result.rod.tipAccelInGs.toFixed(2)}g ({result.rod.tipTangentialAccelMps2.toFixed(1)})
                  </div>
                </div>
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-sky-300/80">HINGE |H| (H_y)</div>
                  <div className="font-bold text-sky-200 tabular-nums">
                    {result.rod.hingeMagN.toFixed(1)} N ({result.rod.hingeReactionY_N.toFixed(1)})
                  </div>
                </div>
              </div>

              {/* Sliders */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">Release Angle θ</span>
                    <span className="text-amber-200 tabular-nums">{params.releaseAngleDeg.toFixed(0)}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={70}
                    step={5}
                    value={params.releaseAngleDeg}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('releaseAngleDeg', Number(e.target.value));
                    }}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Rod Length L</span>
                    <span className="text-emerald-300 tabular-nums">{params.rodLengthM.toFixed(1)} m</span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={3.6}
                    step={0.2}
                    value={params.rodLengthM}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('rodLengthM', Number(e.target.value));
                    }}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Rod Mass M</span>
                    <span className="text-emerald-300 tabular-nums">{params.rodMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={0.5}
                    value={params.rodMassKg}
                    onChange={(e) => updateParam('rodMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-sky-300">Tip Mass m_tip</span>
                    <span className="text-sky-200 tabular-nums">{params.tipMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.5}
                    value={params.tipMassKg}
                    onChange={(e) => updateParam('tipMassKg', Number(e.target.value))}
                    className="w-full accent-sky-400"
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
                onClick={() => updateParam('showForceVectors', !params.showForceVectors)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showForceVectors
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Vectors
              </button>
              <button
                type="button"
                onClick={() => updateParam('showTorqueArcs', !params.showTorqueArcs)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showTorqueArcs
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                α Arcs
              </button>
              <button
                type="button"
                onClick={() => updateParam('showFbdDecomposition', !params.showFbdDecomposition)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showFbdDecomposition
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Ref/FBD
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP CED Suggested Skills Analysis Panel */}
      <RotDyn56AnalysisPanel
        params={params}
        result={result}
        recordedTrials={recordedTrials}
        onRecordTrial={handleRecordTrial}
        onClearTrials={handleClearTrials}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div
        data-testid="rotdyn56-bottom-insight"
        className="fixed bottom-3 left-[328px] right-[380px] z-20 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-xl flex items-center justify-between gap-3"
      >
        <p className="text-[11px] font-mono text-emerald-100/95 truncate" title={bottomInsight}>
          {bottomInsight}
        </p>
        <span className="shrink-0 text-[10px] font-mono text-emerald-400/80">
          LO 5.6.A • {externalViewMode.toUpperCase()}
        </span>
      </div>

      {/* AP Physics C CED 5.6 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="rotdyn56-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/40 shadow-2xl overflow-hidden text-emerald-50">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-canvas)]">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-400">
                  AP Physics C: Mechanics • Unit 5 (CED p. 103)
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 5.6: Newton’s Second Law in Rotational Form
                </h2>
              </div>
              <button
                type="button"
                data-testid="rotdyn56-ced-close"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED reference"
                className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs leading-relaxed">
              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/25">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mb-1">
                  Learning Objective 5.6.A
                </div>
                <p className="text-emerald-100">
                  Describe the conditions under which a system’s angular velocity changes.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Essential Knowledge
                </div>
                <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2.5 text-emerald-100/90">
                  <p>
                    <strong className="text-emerald-300 font-mono">5.6.A.1:</strong> Angular velocity changes
                    when the net torque exerted on the object or system is not equal to zero.
                  </p>
                  <p>
                    <strong className="text-emerald-300 font-mono">5.6.A.2:</strong> The rate at which the
                    angular velocity of a rigid system changes is directly proportional to the net torque
                    exerted on the rigid system and is in the same direction. The angular acceleration of the
                    rigid system is inversely proportional to the rotational inertia of the rigid system.
                  </p>
                  <div className="py-2 px-3 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 flex items-center justify-center">
                    <MathFormula formulaKey="sim-rotdyn56" className="text-emerald-100 text-sm" />
                  </div>
                  <p>
                    <strong className="text-emerald-300 font-mono">5.6.A.3:</strong> To fully describe a
                    rotating rigid system, linear and rotational analyses may need to be performed
                    independently.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Suggested AP Science Practice Skills
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">1.B</span> — Create quantitative
                    graphs with appropriate scales and units, including plotting data.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">2.A</span> — Derive a symbolic
                    expression from known quantities by selecting and following a logical mathematical
                    pathway.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">2.D</span> — Predict new values or
                    factors of change of physical quantities using functional dependence between variables.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">3.A</span> — Create experimental
                    procedures that are appropriate for a given scientific question.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 sm:col-span-2">
                    <span className="font-mono font-bold text-emerald-300">3.C</span> — Justify or support a
                    claim using evidence from experimental data, physical representations, or physical
                    principles or laws.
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
