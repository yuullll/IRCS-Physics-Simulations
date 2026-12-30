'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  AreaChart,
  BookOpen,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_TORQUEWORK62_PARAMS,
  cleanZero,
  computeTorqueWork62State,
  type AreaScheduleId,
  type TorqueWork62Mode,
  type TorqueWork62Params,
  type VariableTorqueProfileId,
} from '@/lib/physics/torque-work-6-2';
import { TorqueWork62Viewport } from './torquework62/TorqueWork62Viewport';
import { TorqueWork62AnalysisPanel } from './torquework62/TorqueWork62AnalysisPanel';

export interface TorqueWork62WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const VARIABLE_PROFILES: Array<{
  id: VariableTorqueProfileId;
  label: string;
  formula: string;
}> = [
  { id: 'constant', label: 'Constant', formula: 'τ = τ₀' },
  { id: 'linear', label: 'Linear Ramp', formula: 'τ₀ + kθ' },
  { id: 'torsional_spring', label: 'Torsion Spring', formula: '−κθ' },
  { id: 'sinusoidal', label: 'Sinusoidal', formula: 'τₘ sin(θ)' },
];

const AREA_SCHEDULES: Array<{
  id: AreaScheduleId;
  label: string;
  short: string;
}> = [
  { id: 'constant_rect', label: 'Constant Rectangle', short: 'Rect (τₘ·θ)' },
  { id: 'ramp_up_tri', label: 'Ramp-Up Triangle', short: 'Tri ½τₘθ' },
  { id: 'ramp_down_tri', label: 'Ramp-Down Triangle', short: 'Down ½τₘθ' },
  { id: 'biphasic_cancel', label: 'Biphasic (+ / −)', short: 'Net 0 Area' },
  { id: 'half_angle_double', label: '2× τ over ½ Δθ', short: 'Equal Area' },
  { id: 'custom_two_step', label: 'Custom 2-Step', short: '2-Stage τ' },
];

function formatSigned(val: number, decimals = 1): string {
  const cleaned = cleanZero(val, decimals === 2 ? 0.005 : 0.05);
  if (cleaned === 0) return (0).toFixed(decimals);
  return `${cleaned > 0 ? '+' : ''}${cleaned.toFixed(decimals)}`;
}

export function TorqueWork62Workbench({
  externalViewMode = '3d',
}: TorqueWork62WorkbenchProps) {
  const [params, setParams] = useState<TorqueWork62Params>(DEFAULT_TORQUEWORK62_PARAMS);

  useSceneSnapshotBridge(
    'torquework62',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeTorqueWork62State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof TorqueWork62Params>(key: K, value: TorqueWork62Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<TorqueWork62Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const modeButtons: Array<{
    id: TorqueWork62Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'energy_transfer', label: 'Energy Transfer', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'variable_integral', label: 'Variable τ(θ)', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'collection_torques', label: 'Torque Collection', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'area_graph_lab', label: 'Area Comparison', icon: <AreaChart className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'energy_transfer') {
      const e = result.energyTransfer;
      if (e.isLockedZeroDisplacement) {
        return `Locked Rim (Δθ = 0.0 rad)  |  τ = ${formatSigned(e.torqueNm, 1)} N·m  ⇒  W = τΔθ = 0.0 J  (No Energy Transfer)`;
      }
      return `W = τΔθ = ${formatSigned(e.workJ, 1)} J  |  K_i (${e.kInitJ.toFixed(1)} J) + W = K_f (${e.kFinalJ.toFixed(1)} J)  (${e.energyFlowLabel})`;
    }
    if (params.mode === 'variable_integral') {
      const v = result.variableIntegral;
      return `W = ∫ τ(θ) dθ = ${formatSigned(v.exactWorkJ, 1)} J  |  Area+ (+${v.positiveAreaJ.toFixed(1)} J) + Area− (${v.negativeAreaJ.toFixed(1)} J)  ·  Riemann (${params.riemannN}) = ${formatSigned(v.riemannMidWorkJ, 1)} J`;
    }
    if (params.mode === 'collection_torques') {
      const c = result.collection;
      return `ΣWᵢ = ${formatSigned(c.sumIndividualWorksJ, 1)} J  ≡  τ_net Δθ = (${formatSigned(c.netTorqueNm, 1)} N·m)(${formatSigned(c.deltaThetaRad, 1)} rad) = ${formatSigned(c.netTorqueTimesAngleJ, 1)} J`;
    }
    const a = result.areaLab;
    return `Area A = ${formatSigned(a.trialA.workExactJ, 1)} J  vs.  Area B = ${formatSigned(a.trialB.workExactJ, 1)} J  |  ${a.comparisonVerdict}`;
  }, [params.mode, params.riemannN, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'energy_transfer') {
      const e = result.energyTransfer;
      if (e.isLockedZeroDisplacement) {
        return `EK 6.2.A.1: Even with τ = ${formatSigned(e.torqueNm, 1)} N·m applied, zero angular displacement (Δθ = 0 rad) produces W = 0.0 J and leaves rotational kinetic energy unchanged at ${e.kInitJ.toFixed(1)} J.`;
      }
      if (e.stoppedBeforeEnd) {
        return `EK 6.2.A.1 & 6.2.A.2: Opposing work removes all initial K_i = ${e.kInitJ.toFixed(1)} J before Δθ ends (rotor halts at |Δθ_stop| = ${(e.stopDeltaThetaRad ?? 0).toFixed(2)} rad).`;
      }
      return `EK 6.2.A.1 & 6.2.A.2: Torque τ = ${formatSigned(e.torqueNm, 1)} N·m through Δθ = ${formatSigned(e.deltaThetaRad, 1)} rad transfers W = ${formatSigned(e.workJ, 1)} J (${e.energyFlow === 'into' ? 'into' : e.energyFlow === 'out' ? 'out of' : 'zero to'} the rotor), changing K_rot from ${e.kInitJ.toFixed(1)} J to ${e.kFinalJ.toFixed(1)} J.`;
    }
    if (params.mode === 'variable_integral') {
      const v = result.variableIntegral;
      return `EK 6.2.A.2 & 6.2.A.3: Integrating ${v.formulaText} from θ₁ = ${v.theta1Rad.toFixed(1)} to θ₂ = ${v.theta2Rad.toFixed(1)} rad gives exact signed area W = ${formatSigned(v.exactWorkJ, 2)} J (Riemann N = ${params.riemannN} midpoint error: ${v.riemannErrorPct.toFixed(2)}%).`;
    }
    if (params.mode === 'collection_torques') {
      const c = result.collection;
      if (c.isSteadyCruiseZeroNet) {
        return `LO 6.2.A: Balanced torques (τ_net = 0.0 N·m) still do equal and opposite individual works over Δθ = ${formatSigned(c.deltaThetaRad, 1)} rad, yielding W_net = 0.0 J and constant K_rot = ${c.kFinalJ.toFixed(1)} J.`;
      }
      return `LO 6.2.A: Summing W₁ + W₂ + W₃ = ${formatSigned(c.sumIndividualWorksJ, 1)} J equals W_net = (Στ)Δθ = ${formatSigned(c.netTorqueTimesAngleJ, 1)} J, updating K_rot from ${c.kInitJ.toFixed(1)} J to ${c.kFinalJ.toFixed(1)} J.`;
    }
    const a = result.areaLab;
    return `EK 6.2.A.3: Work equals the signed area under τ(θ) — ${a.trialA.scheduleLabel} (${formatSigned(a.trialA.workExactJ, 1)} J) vs. ${a.trialB.scheduleLabel} (${formatSigned(a.trialB.workExactJ, 1)} J); ${a.comparisonVerdict}.`;
  }, [params.mode, params.riemannN, result]);

  return (
    <div
      data-testid="torquework62-workbench"
      className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none"
    >
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <TorqueWork62Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top Center Topic 6.2 Equation & CED Badge */}
      <div
        data-testid="torquework62-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
            Topic 6.2 • Torque and Work
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-torquework62-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="torquework62-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          CED 6.2
        </button>
      </div>

      {/* Unobstructed Live Proof Strip below Top Header */}
      <div
        data-testid="torquework62-proof-strip"
        className="fixed top-[112px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap"
      >
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="torquework62-controls-dock"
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
                    data-testid={`torquework62-mode-${mb.id}`}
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
            data-testid="torquework62-telemetry-grid"
            className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20"
          >
            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Torque <span className="normal-case">τ</span>
              </div>
              <div
                data-testid="torquework62-readout-torque"
                className={`text-sm font-mono font-bold tabular-nums ${
                  result.activeTorqueNm < 0
                    ? 'text-rose-300'
                    : result.activeTorqueNm > 0
                      ? 'text-emerald-300'
                      : 'text-slate-300'
                }`}
              >
                {formatSigned(result.activeTorqueNm, 1)}{' '}
                <span className="text-[10px] font-normal">N·m</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Angle <span className="normal-case">Δθ</span>
              </div>
              <div
                data-testid="torquework62-readout-dtheta"
                className="text-sm font-mono font-bold tabular-nums text-sky-300"
              >
                {formatSigned(result.activeDeltaThetaRad, 1)}{' '}
                <span className="text-[10px] font-normal">rad</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Work <span className="normal-case">W</span>
              </div>
              <div
                data-testid="torquework62-readout-work"
                className={`text-sm font-mono font-bold tabular-nums ${
                  result.activeWorkJ > 0
                    ? 'text-emerald-300'
                    : result.activeWorkJ < 0
                      ? 'text-rose-300'
                      : 'text-amber-200'
                }`}
              >
                {formatSigned(result.activeWorkJ, 1)}{' '}
                <span className="text-[10px] font-normal">J</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Final <span className="normal-case">K_f</span>
              </div>
              <div
                data-testid="torquework62-readout-kfinal"
                className="text-sm font-mono font-bold tabular-nums text-amber-300"
              >
                {result.activeKFinalJ.toFixed(1)}{' '}
                <span className="text-[10px] font-normal">J</span>
              </div>
            </div>
          </div>

          {/* Play / Pause / Reset Bar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="torquework62-play-toggle"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                params.isPlaying
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100 hover:bg-emerald-500/30'
              }`}
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {params.isPlaying ? 'Pause Sweep' : 'Run Sweep'}
            </button>
            <button
              type="button"
              data-testid="torquework62-reset-btn"
              onClick={() => {
                setResetSimNonce((n) => n + 1);
                setParams(DEFAULT_TORQUEWORK62_PARAMS);
              }}
              aria-label="Reset Topic 6.2 parameters"
              className="px-2.5 py-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 text-emerald-200 hover:border-emerald-400/50 transition-colors cursor-pointer"
              title="Reset to default Topic 6.2 configuration"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ================= MODE 1: ENERGY TRANSFER LAB ================= */}
          {params.mode === 'energy_transfer' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Sign &amp; Energy Flow Presets
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="torquework62-preset-drive"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'energy_transfer',
                      constTorqueNm: 10,
                      constDeltaThetaRad: 6,
                      constOmegaInitRadS: 2,
                      constInertiaKgM2: 3,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 hover:border-emerald-400/60 text-[10px] font-mono text-emerald-200 cursor-pointer"
                >
                  Drive (+W)
                </button>
                <button
                  type="button"
                  data-testid="torquework62-preset-brake"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'energy_transfer',
                      constTorqueNm: -8,
                      constDeltaThetaRad: 5,
                      constOmegaInitRadS: 6,
                      constInertiaKgM2: 3,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-rose-500/30 hover:border-rose-400/60 text-[10px] font-mono text-rose-200 cursor-pointer"
                >
                  Brake (−W)
                </button>
                <button
                  type="button"
                  data-testid="torquework62-preset-locked"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'energy_transfer',
                      constTorqueNm: 15,
                      constDeltaThetaRad: 0,
                      constOmegaInitRadS: 0,
                      constInertiaKgM2: 3,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-amber-500/30 hover:border-amber-400/60 text-[10px] font-mono text-amber-200 cursor-pointer"
                >
                  Locked (Δθ=0)
                </button>
                <button
                  type="button"
                  data-testid="torquework62-preset-cw-drive"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'energy_transfer',
                      constTorqueNm: -10,
                      constDeltaThetaRad: -6,
                      constOmegaInitRadS: -2,
                      constInertiaKgM2: 3,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/30 hover:border-sky-400/60 text-[10px] font-mono text-sky-200 cursor-pointer"
                >
                  CW Drive (+W)
                </button>
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Applied Torque τ</span>
                    <span className="text-emerald-300 tabular-nums">
                      {formatSigned(params.constTorqueNm, 1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-const-torque"
                    min={-20}
                    max={20}
                    step={0.5}
                    value={params.constTorqueNm}
                    onChange={(e) => updateParam('constTorqueNm', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Angular Displacement Δθ</span>
                    <span className="text-sky-300 tabular-nums">
                      {formatSigned(params.constDeltaThetaRad, 1)} rad
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-const-dtheta"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={params.constDeltaThetaRad}
                    onChange={(e) => updateParam('constDeltaThetaRad', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Initial Spin ωᵢ</span>
                    <span className="text-amber-300 tabular-nums">
                      {formatSigned(params.constOmegaInitRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-const-omega"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.constOmegaInitRadS}
                    onChange={(e) => updateParam('constOmegaInitRadS', Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Rotational Inertia I</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.constInertiaKgM2.toFixed(1)} kg·m²
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-const-inertia"
                    min={1}
                    max={8}
                    step={0.5}
                    value={params.constInertiaKgM2}
                    onChange={(e) => updateParam('constInertiaKgM2', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 2: VARIABLE τ(θ) INTEGRAL LAB ================= */}
          {params.mode === 'variable_integral' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Torque Function τ(θ)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {VARIABLE_PROFILES.map((prof) => {
                  const active = params.varProfile === prof.id;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      data-testid={`torquework62-profile-${prof.id}`}
                      onClick={() => updateParam('varProfile', prof.id)}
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
                    <span className="text-emerald-200/90">Lower Limit θ₁</span>
                    <span className="text-sky-300 tabular-nums">
                      {params.varTheta1Rad.toFixed(1)} rad
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-var-theta1"
                    min={0}
                    max={6}
                    step={0.2}
                    value={params.varTheta1Rad}
                    onChange={(e) => updateParam('varTheta1Rad', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Upper Limit θ₂</span>
                    <span className="text-sky-300 tabular-nums">
                      {params.varTheta2Rad.toFixed(1)} rad
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-var-theta2"
                    min={0}
                    max={9}
                    step={0.2}
                    value={params.varTheta2Rad}
                    onChange={(e) => updateParam('varTheta2Rad', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                {(params.varProfile === 'constant' || params.varProfile === 'linear') && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-emerald-200/90">Base Torque τ₀</span>
                      <span className="text-emerald-300 tabular-nums">
                        {formatSigned(params.varTau0Nm, 1)} N·m
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="torquework62-slider-var-tau0"
                      min={-16}
                      max={16}
                      step={0.5}
                      value={params.varTau0Nm}
                      onChange={(e) => updateParam('varTau0Nm', Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </label>
                )}

                {params.varProfile === 'linear' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-emerald-200/90">Linear Slope k</span>
                      <span className="text-emerald-300 tabular-nums">
                        {formatSigned(params.varSlopeK, 1)} N·m/rad
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="torquework62-slider-var-slope"
                      min={-6}
                      max={6}
                      step={0.5}
                      value={params.varSlopeK}
                      onChange={(e) => updateParam('varSlopeK', Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </label>
                )}

                {params.varProfile === 'torsional_spring' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-emerald-200/90">Torsion Constant κ</span>
                      <span className="text-rose-300 tabular-nums">
                        {params.varSpringKappa.toFixed(1)} N·m/rad
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="torquework62-slider-var-kappa"
                      min={1}
                      max={10}
                      step={0.5}
                      value={params.varSpringKappa}
                      onChange={(e) => updateParam('varSpringKappa', Number(e.target.value))}
                      className="w-full accent-rose-400 cursor-pointer"
                    />
                  </label>
                )}

                {params.varProfile === 'sinusoidal' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-emerald-200/90">Peak Torque τ_max</span>
                      <span className="text-amber-300 tabular-nums">
                        {params.varSinAmpNm.toFixed(1)} N·m
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="torquework62-slider-var-sinamp"
                      min={2}
                      max={20}
                      step={1}
                      value={params.varSinAmpNm}
                      onChange={(e) => updateParam('varSinAmpNm', Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </label>
                )}

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Riemann Strips N</span>
                    <span className="text-emerald-300 tabular-nums">{params.riemannN}</span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-riemann-n"
                    min={4}
                    max={40}
                    step={2}
                    value={params.riemannN}
                    onChange={(e) => updateParam('riemannN', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  data-testid="torquework62-toggle-riemann"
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

          {/* ================= MODE 3: COLLECTION OF TORQUES LAB ================= */}
          {params.mode === 'collection_torques' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Multi-Torque Presets
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  data-testid="torquework62-preset-coll-drive"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'collection_torques',
                      tau1DriveNm: 14,
                      tau2BrakeNm: -6,
                      tau3InnerNm: -2,
                      collDeltaThetaRad: 5,
                      collOmegaInitRadS: 2,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 hover:border-emerald-400/60 text-[10px] font-mono text-emerald-200 cursor-pointer"
                >
                  Net Drive
                </button>
                <button
                  type="button"
                  data-testid="torquework62-preset-coll-cruise"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'collection_torques',
                      tau1DriveNm: 10,
                      tau2BrakeNm: -6,
                      tau3InnerNm: -4,
                      collDeltaThetaRad: 6,
                      collOmegaInitRadS: 4,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-amber-500/30 hover:border-amber-400/60 text-[10px] font-mono text-amber-200 cursor-pointer"
                >
                  Cruise 0
                </button>
                <button
                  type="button"
                  data-testid="torquework62-preset-coll-brake"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'collection_torques',
                      tau1DriveNm: 4,
                      tau2BrakeNm: -12,
                      tau3InnerNm: -2,
                      collDeltaThetaRad: 4,
                      collOmegaInitRadS: 6,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-rose-500/30 hover:border-rose-400/60 text-[10px] font-mono text-rose-200 cursor-pointer"
                >
                  Net Brake
                </button>
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">τ₁ Outer Drive</span>
                    <span className="text-emerald-300 tabular-nums">
                      {formatSigned(params.tau1DriveNm, 1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-tau1"
                    min={-20}
                    max={20}
                    step={0.5}
                    value={params.tau1DriveNm}
                    onChange={(e) => updateParam('tau1DriveNm', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">τ₂ Caliper Brake</span>
                    <span className="text-rose-300 tabular-nums">
                      {formatSigned(params.tau2BrakeNm, 1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-tau2"
                    min={-20}
                    max={20}
                    step={0.5}
                    value={params.tau2BrakeNm}
                    onChange={(e) => updateParam('tau2BrakeNm', Number(e.target.value))}
                    className="w-full accent-rose-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">τ₃ Inner Drum</span>
                    <span className="text-amber-300 tabular-nums">
                      {formatSigned(params.tau3InnerNm, 1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-tau3"
                    min={-20}
                    max={20}
                    step={0.5}
                    value={params.tau3InnerNm}
                    onChange={(e) => updateParam('tau3InnerNm', Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Shared Angle Δθ</span>
                    <span className="text-sky-300 tabular-nums">
                      {formatSigned(params.collDeltaThetaRad, 1)} rad
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-coll-dtheta"
                    min={-10}
                    max={10}
                    step={0.5}
                    value={params.collDeltaThetaRad}
                    onChange={(e) => updateParam('collDeltaThetaRad', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Initial Spin ωᵢ</span>
                    <span className="text-emerald-300 tabular-nums">
                      {formatSigned(params.collOmegaInitRadS, 1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-coll-omega"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.collOmegaInitRadS}
                    onChange={(e) => updateParam('collOmegaInitRadS', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 4: AREA COMPARISON LAB ================= */}
          {params.mode === 'area_graph_lab' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
                Signed Area Presets
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  data-testid="torquework62-preset-area-rect-tri"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'area_graph_lab',
                      areaScheduleA: 'constant_rect',
                      areaScheduleB: 'ramp_up_tri',
                      areaPeakTauNm: 10,
                      areaThetaEndRad: 6,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 hover:border-emerald-400/60 text-[10px] font-mono text-emerald-200 cursor-pointer"
                >
                  Rect vs Tri
                </button>
                <button
                  type="button"
                  data-testid="torquework62-preset-area-equal"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'area_graph_lab',
                      areaScheduleA: 'constant_rect',
                      areaScheduleB: 'half_angle_double',
                      areaPeakTauNm: 8,
                      areaThetaEndRad: 6,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/30 hover:border-sky-400/60 text-[10px] font-mono text-sky-200 cursor-pointer"
                >
                  Equal Area
                </button>
                <button
                  type="button"
                  data-testid="torquework62-preset-area-cancel"
                  onClick={() =>
                    handleApplyPreset({
                      mode: 'area_graph_lab',
                      areaScheduleA: 'ramp_up_tri',
                      areaScheduleB: 'biphasic_cancel',
                      areaPeakTauNm: 10,
                      areaThetaEndRad: 6,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg bg-[var(--surface-elevated)] border border-amber-500/30 hover:border-amber-400/60 text-[10px] font-mono text-amber-200 cursor-pointer"
                >
                  Zero Net
                </button>
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15">
                <div className="space-y-1">
                  <label
                    htmlFor="torquework62-schedule-a"
                    className="block text-[10px] font-mono uppercase text-sky-300"
                  >
                    Trial A Curve (Sky)
                  </label>
                  <select
                    id="torquework62-schedule-a"
                    data-testid="torquework62-select-schedule-a"
                    value={params.areaScheduleA}
                    onChange={(e) =>
                      updateParam('areaScheduleA', e.target.value as AreaScheduleId)
                    }
                    className="w-full px-2 py-1.5 rounded-md bg-[var(--surface-elevated)] border border-sky-500/35 text-[11px] font-mono text-sky-100 focus:outline-none focus:border-sky-400 cursor-pointer"
                  >
                    {AREA_SCHEDULES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} — {s.short}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="torquework62-schedule-b"
                    className="block text-[10px] font-mono uppercase text-amber-300"
                  >
                    Trial B Curve (Amber)
                  </label>
                  <select
                    id="torquework62-schedule-b"
                    data-testid="torquework62-select-schedule-b"
                    value={params.areaScheduleB}
                    onChange={(e) =>
                      updateParam('areaScheduleB', e.target.value as AreaScheduleId)
                    }
                    className="w-full px-2 py-1.5 rounded-md bg-[var(--surface-elevated)] border border-amber-500/35 text-[11px] font-mono text-amber-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {AREA_SCHEDULES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} — {s.short}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Peak Torque τ_peak</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.areaPeakTauNm.toFixed(1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-area-peak"
                    min={2}
                    max={16}
                    step={1}
                    value={params.areaPeakTauNm}
                    onChange={(e) => updateParam('areaPeakTauNm', Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/90">Sweep Limit θ_end</span>
                    <span className="text-sky-300 tabular-nums">
                      {params.areaThetaEndRad.toFixed(1)} rad
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="torquework62-slider-area-theta"
                    min={2}
                    max={10}
                    step={0.5}
                    value={params.areaThetaEndRad}
                    onChange={(e) => updateParam('areaThetaEndRad', Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                {(params.areaScheduleA === 'custom_two_step' ||
                  params.areaScheduleB === 'custom_two_step') && (
                  <>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-emerald-200/90">Stage 1 Torque</span>
                        <span className="text-emerald-300 tabular-nums">
                          {formatSigned(params.areaCustomSeg1Nm, 1)} N·m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-16}
                        max={16}
                        step={1}
                        value={params.areaCustomSeg1Nm}
                        onChange={(e) => updateParam('areaCustomSeg1Nm', Number(e.target.value))}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-emerald-200/90">Stage 2 Torque</span>
                        <span className="text-rose-300 tabular-nums">
                          {formatSigned(params.areaCustomSeg2Nm, 1)} N·m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-16}
                        max={16}
                        step={1}
                        value={params.areaCustomSeg2Nm}
                        onChange={(e) => updateParam('areaCustomSeg2Nm', Number(e.target.value))}
                        className="w-full accent-rose-400 cursor-pointer"
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Visual Guides Toggles */}
          <div className="space-y-1.5 pt-1 border-t border-emerald-500/15">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/80">
              <SlidersHorizontal className="w-3 h-3" />
              Visual Overlays
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                data-testid="torquework62-toggle-vectors"
                onClick={() => updateParam('showTorqueVectors', !params.showTorqueVectors)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showTorqueVectors
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Torque τ
              </button>
              <button
                type="button"
                data-testid="torquework62-toggle-sector"
                onClick={() => updateParam('showAngleSector', !params.showAngleSector)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showAngleSector
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Angle Δθ
              </button>
              <button
                type="button"
                data-testid="torquework62-toggle-energy"
                onClick={() => updateParam('showEnergyColumns', !params.showEnergyColumns)}
                className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showEnergyColumns
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/55'
                }`}
              >
                Energy Bars
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP CED Suggested Skills Analysis Panel */}
      <TorqueWork62AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div
        data-testid="torquework62-bottom-insight"
        className="fixed bottom-3 left-[328px] right-[380px] z-20 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-xl flex items-center justify-between gap-3"
      >
        <p className="text-[11px] font-mono text-emerald-100/95 truncate" title={bottomInsight}>
          {bottomInsight}
        </p>
        <span className="shrink-0 text-[10px] font-mono text-emerald-400/80">
          LO 6.2.A • {externalViewMode.toUpperCase()}
        </span>
      </div>

      {/* AP Physics C CED 6.2 Official Reference Modal (CED p. 112) */}
      {showCedModal && (
        <div
          data-testid="torquework62-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/40 shadow-2xl overflow-hidden text-emerald-50">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-canvas)]">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-400">
                  AP Physics C: Mechanics • Unit 6 (CED p. 112)
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 6.2: Torque and Work
                </h2>
              </div>
              <button
                type="button"
                data-testid="torquework62-ced-close"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 6.2 reference"
                className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs leading-relaxed">
              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/25">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mb-1">
                  Learning Objective 6.2.A
                </div>
                <p className="text-emerald-100">
                  Describe the work done on a rigid system by a given torque or collection of torques.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Essential Knowledge
                </div>
                <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2.5 text-emerald-100/90">
                  <p>
                    <strong className="text-emerald-300 font-mono">6.2.A.1:</strong> A torque can transfer energy into or out of an object or rigid system if the torque is exerted over an angular displacement.
                  </p>
                  <p>
                    <strong className="text-emerald-300 font-mono">6.2.A.2:</strong> The amount of work done on a rigid system by a torque is related to the magnitude of that torque and the angular displacement through which the rigid system rotates during the interval in which that torque is exerted:
                  </p>
                  <div className="py-2 px-3 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 flex items-center justify-center">
                    <MathFormula formulaKey="sim-torquework62" className="text-emerald-100 text-sm" />
                  </div>
                  <p>
                    <strong className="text-emerald-300 font-mono">6.2.A.3:</strong> Work done on a rigid system by a given torque can be found from the area under the curve of a graph of the torque as a function of angular position.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Suggested AP Science Practice Skills
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">1.A</span> — Create diagrams, tables, charts, or schematics to represent physical situations.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">2.A</span> — Derive a symbolic expression from known quantities by selecting and following a logical mathematical pathway.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">2.C</span> — Compare physical quantities between two or more scenarios or at different times and/or locations within a single scenario.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
                    <span className="font-mono font-bold text-emerald-300">3.B</span> — Apply an appropriate law, definition, theoretical relationship, or model to make a claim.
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
