'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  FlaskConical,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Waves,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_SHM71_PARAMS,
  computeShm71State,
  type ForceLawId,
  type LandmarkKey,
  type PhysicalSystemId,
  type Shm71Mode,
  type Shm71Params,
} from '@/lib/physics/shm-7-1';
import { Shm71Viewport } from './shm71/Shm71Viewport';
import { Shm71AnalysisPanel } from './shm71/Shm71AnalysisPanel';

export interface Shm71WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const FORCE_LAWS: Array<{ id: ForceLawId; label: string; tag: string }> = [
  { id: 'linear_shm', label: 'Linear Spring (−kΔx)', tag: 'SHM' },
  { id: 'constant_v', label: 'Constant V-Ramp', tag: 'Non-SHM' },
  { id: 'cubic_hardening', label: 'Cubic (−βΔx³)', tag: 'Non-SHM' },
  { id: 'wall_bounce', label: 'Wall-Bounce Puck', tag: 'Non-SHM' },
];

const PHYSICAL_SYSTEMS: Array<{ id: PhysicalSystemId; label: string }> = [
  { id: 'dual_spring', label: 'Dual Springs' },
  { id: 'pendulum_angle', label: 'Pendulum θ₀' },
  { id: 'buoyant_cylinder', label: 'Buoyant Tank' },
  { id: 'unstable_hill', label: 'Valley vs. Hill' },
];

const LANDMARK_BUTTONS: Array<{ key: LandmarkKey; label: string; phaseDeg: number }> = [
  { key: 'pos_amp', label: '+A', phaseDeg: 0 },
  { key: 'pos_half', label: '+½A', phaseDeg: 60 },
  { key: 'eq_left', label: '0 (←)', phaseDeg: 90 },
  { key: 'neg_amp', label: '−A', phaseDeg: 180 },
  { key: 'eq_right', label: '0 (→)', phaseDeg: 270 },
];

export function Shm71Workbench({
  externalViewMode = '3d',
}: Shm71WorkbenchProps) {
  const [params, setParams] = useState<Shm71Params>(DEFAULT_SHM71_PARAMS);

  useSceneSnapshotBridge(
    'shm71',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);
  const simTimeRef = useRef<number>(0);

  const result = useMemo(() => computeShm71State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Shm71Params>(key: K, value: Shm71Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Shm71Params>) => {
    simTimeRef.current = 0;
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    simTimeRef.current = 0;
    setParams(DEFAULT_SHM71_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{
    id: Shm71Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'periodic_vs_shm', label: 'Periodic vs SHM', icon: <Waves className="w-3.5 h-3.5" /> },
    { id: 'equilibrium_shift', label: 'Eq Shift (ΣF=0)', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'restoring_anatomy', label: 'Vector Anatomy', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'physical_systems_test', label: 'System Tests', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    const c = result.criteria;
    if (params.mode === 'periodic_vs_shm') {
      const tStr = c.periodSec !== null ? `T = ${c.periodSec.toFixed(2)} s` : 'No Period';
      return `${c.classificationLabel}  |  ${c.equationDisplay}  |  ${tStr}  |  ${c.amplitudeDependsOnA}`;
    }
    if (params.mode === 'equilibrium_shift') {
      const eq = result.equilibrium;
      return `s_eq = ${eq.xEquilibriumM.toFixed(2)} m (ΣF = 0)  |  F_spring(s_eq) = ${eq.fSpringAtEqN.toFixed(1)} N  |  F_net = −${params.stiffnessK} Δs  |  T = ${eq.periodSec.toFixed(2)} s`;
    }
    if (params.mode === 'restoring_anatomy') {
      const sn = result.snapshotAtPhase;
      return `Δx = ${sn.dx >= 0 ? '+' : ''}${sn.dx.toFixed(2)} m  ⇔  F_x = ${sn.fNet >= 0 ? '+' : ''}${sn.fNet.toFixed(1)} N (OPPOSITE)  |  v_x = ${sn.v >= 0 ? '+' : ''}${sn.v.toFixed(2)} m/s`;
    }
    const pd = result.physicalDetails;
    if (params.physicalSystem === 'pendulum_angle') {
      return `θ₀ = ${pd.pendulumAngleDeg}°  |  sinθ vs θ Err = ${pd.pendulumSmallAngleErrorPct.toFixed(2)}%  |  T_exact = ${pd.pendulumExactPeriodSec.toFixed(3)} s vs T_SHM = ${pd.pendulumShmPeriodSec.toFixed(3)} s`;
    }
    return `${c.classificationLabel}  |  ${pd.restoringFormula}  |  ${c.periodSec !== null ? `T = ${c.periodSec.toFixed(2)} s` : 'Unstable Runaway'}`;
  }, [params.mode, params.stiffnessK, params.physicalSystem, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'periodic_vs_shm') {
      if (params.forceLaw === 'linear_shm') {
        return `EK 7.1.A.1 & 7.1.A.2: A linear restoring force F_x = −kΔx defines Simple Harmonic Motion — try changing Amplitude A and watch the period T = ${result.criteria.periodSec?.toFixed(2)} s stay completely invariant!`;
      }
      if (params.forceLaw === 'constant_v') {
        return `EK 7.1.A.1 vs. 7.1.A.2: The V-ramp puck is periodic and restoring, yet NOT SHM because |F_x| stays constant rather than proportional to |Δx| — watch it fall out of sync with the blue SHM ghost!`;
      }
      if (params.forceLaw === 'cubic_hardening') {
        return `EK 7.1.A.2: A cubic spring F_x = −β(Δx)³ always pulls back toward equilibrium, yet violates proportionality (|F| ∝ |Δx|³) — larger amplitude makes it oscillate FASTER (T ∝ 1/A), unlike SHM!`;
      }
      return `EK 7.1.A.1 & 7.1.A.2.i: A puck bouncing between elastic walls repeats periodically, yet feels zero restoring force inside the track (F_x = 0) — proving periodic motion does NOT imply SHM!`;
    }
    if (params.mode === 'equilibrium_shift') {
      const eq = result.equilibrium;
      return `EK 7.1.A.2.ii: Equilibrium occurs where ΣF = 0 (at s_eq = ${eq.xEquilibriumM.toFixed(2)} m, NOT at natural length s₀ = 0). Measuring Δs = s − s_eq cancels constant gravity/bias identically: F_net = −kΔs!`;
    }
    if (params.mode === 'restoring_anatomy') {
      return `EK 7.1.A.2.i: The minus sign in F_x = −kΔx guarantees the restoring force and acceleration ALWAYS point opposite to displacement Δx — peaking at ±A (where v = 0) and vanishing at equilibrium (where |v| peaks)!`;
    }
    if (params.physicalSystem === 'pendulum_angle') {
      return params.pendulumAngleDeg <= 15
        ? `EK 7.1.A.2 (Small-Angle Limit): At θ₀ = ${params.pendulumAngleDeg}°, sinθ agrees with θ within ${result.physicalDetails.pendulumSmallAngleErrorPct.toFixed(2)}%, so F_t = −mg sinθ ≈ −(mg/L)s locks tightly onto the blue SHM ghost!`
        : `EK 7.1.A.1 & 7.1.A.2: At large angle θ₀ = ${params.pendulumAngleDeg}°, sinθ drops ${result.physicalDetails.pendulumSmallAngleErrorPct.toFixed(1)}% below θ — watch the real pendulum lag behind the blue small-angle SHM ghost!`;
    }
    if (params.physicalSystem === 'dual_spring') {
      return `EK 7.1.A.2: Superposing two linear springs gives F_net = −(k₁ + k₂)Δx = −${result.physicalDetails.dualSpringKEff}Δx — still strictly proportional to −Δx, so the glider executes exact SHM!`;
    }
    if (params.physicalSystem === 'buoyant_cylinder') {
      return `EK 7.1.A.2 & 7.1.A.2.ii: SHM does not require a coiled spring! Displacing a floating cylinder from its F_B = mg waterline creates a linear buoyant restoring force F_net = −(ρgA)Δy!`;
    }
    return params.hillIsStable
      ? `EK 7.1.A.2.i–ii: At the bottom of a parabolic valley, ΣF = 0 AND small displacements experience restoring force F_x = −kΔx pulling back toward equilibrium → exact SHM!`
      : `EK 7.1.A.2.i vs. 7.1.A.2.ii: At the hilltop apex, ΣF = 0 (an equilibrium!), yet F_x = +kΔx points in the SAME direction as Δx instead of opposing it — proving ΣF = 0 alone is NOT enough for SHM!`;
  }, [params, result]);

  return (
    <div
      data-testid="shm71-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none"
    >
      <Shm71Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
        simTimeRef={simTimeRef}
      />

      {/* Top-Center Header */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300 whitespace-nowrap">
            Topic 7.1 • Defining SHM
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-shm71-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 7.1</span>
        </button>
      </header>

      {/* Live Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 7.1 Defining SHM Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Waves className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              SHM Definition Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause' : 'Play'}
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-300"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset lab & camera"
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Interactive Mode Tabs */}
        <div className="p-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map((btn) => {
              const active = params.mode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    simTimeRef.current = 0;
                    setResetSimNonce((n) => n + 1);
                    updateParam('mode', btn.id);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[10.5px] font-bold border transition-colors ${
                    active
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50 shadow-inner'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45 hover:text-emerald-50'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Mode Controls */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar text-xs">
          {/* MODE 1: Force Law Selector */}
          {params.mode === 'periodic_vs_shm' && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Select Periodic Force Law (EK 7.1.A.1–2)
              </div>
              <div className="grid grid-cols-1 gap-1">
                {FORCE_LAWS.map((fl) => {
                  const active = params.forceLaw === fl.id;
                  return (
                    <button
                      key={fl.id}
                      type="button"
                      onClick={() => {
                        simTimeRef.current = 0;
                        updateParam('forceLaw', fl.id);
                      }}
                      className={`flex items-center justify-between py-1.5 px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                        active
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-300 hover:border-emerald-400/40'
                      }`}
                    >
                      <span>{fl.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                          fl.id === 'linear_shm'
                            ? 'bg-emerald-500/25 text-emerald-200'
                            : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {fl.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 2: Equilibrium Shift Controls */}
          {params.mode === 'equilibrium_shift' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Orientation & Constant Bias (EK 7.1.A.2.ii)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: 'Horiz 0°', deg: 0 },
                  { label: 'Ramp 30°', deg: 30 },
                  { label: 'Vert 90°', deg: 90 },
                ].map((preset) => (
                  <button
                    key={preset.deg}
                    type="button"
                    onClick={() => updateParam('inclineDeg', preset.deg)}
                    className={`py-1 px-1.5 rounded-lg border text-[10.5px] font-bold ${
                      params.inclineDeg === preset.deg
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Incline Angle θ</span>
                  <span className="font-mono text-sky-300 font-bold">{params.inclineDeg}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={params.inclineDeg}
                  onChange={(e) => updateParam('inclineDeg', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Constant Bias Force F_ext</span>
                  <span className="font-mono text-amber-300 font-bold">
                    {params.externalBiasN >= 0 ? '+' : ''}{params.externalBiasN} N
                  </span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={1}
                  value={params.externalBiasN}
                  onChange={(e) => updateParam('externalBiasN', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2 space-y-1 font-mono text-[10px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Gravity mg sinθ:</span>
                  <span className="text-amber-300">{result.equilibrium.fGravityParallelN.toFixed(1)} N</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Equilibrium shift s_eq:</span>
                  <span className="text-emerald-300 font-bold">{result.equilibrium.xEquilibriumM.toFixed(2)} m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">ΣF at s_eq:</span>
                  <span className="text-emerald-400 font-bold">0.00 N ✓</span>
                </div>
              </div>
            </div>
          )}

          {/* MODE 3: Restoring Force Anatomy & Phase Landmarks */}
          {params.mode === 'restoring_anatomy' && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Snap to Cycle Landmark (EK 7.1.A.2.i)
              </div>
              <div className="grid grid-cols-5 gap-1">
                {LANDMARK_BUTTONS.map((lb) => (
                  <button
                    key={lb.key}
                    type="button"
                    onClick={() => {
                      updateParam('isPlaying', false);
                      updateParam('phaseDeg', lb.phaseDeg);
                    }}
                    className={`py-1 rounded border text-[10px] font-mono font-bold ${
                      !params.isPlaying && Math.abs(params.phaseDeg - lb.phaseDeg) < 3
                        ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-300 hover:border-emerald-400/50'
                    }`}
                  >
                    {lb.label}
                  </button>
                ))}
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Phase Scrubber φ</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.phaseDeg}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={params.phaseDeg}
                  onChange={(e) => {
                    updateParam('isPlaying', false);
                    updateParam('phaseDeg', Number(e.target.value));
                  }}
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>
          )}

          {/* MODE 4: Physical Systems Diagnostic Selector */}
          {params.mode === 'physical_systems_test' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Choose Physical System
              </div>
              <div className="grid grid-cols-2 gap-1">
                {PHYSICAL_SYSTEMS.map((ps) => (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() => {
                      simTimeRef.current = 0;
                      setResetSimNonce((n) => n + 1);
                      updateParam('physicalSystem', ps.id);
                    }}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                      params.physicalSystem === ps.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {ps.label}
                  </button>
                ))}
              </div>

              {params.physicalSystem === 'dual_spring' && (
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>Right Spring k₂</span>
                    <span className="font-mono text-sky-300 font-bold">{params.secondStiffnessK2} N/m</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={80}
                    step={2}
                    value={params.secondStiffnessK2}
                    onChange={(e) => updateParam('secondStiffnessK2', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              )}

              {params.physicalSystem === 'pendulum_angle' && (
                <>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Release Angle θ₀</span>
                      <span className="font-mono text-amber-300 font-bold">{params.pendulumAngleDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={80}
                      step={1}
                      value={params.pendulumAngleDeg}
                      onChange={(e) => {
                        simTimeRef.current = 0;
                        updateParam('pendulumAngleDeg', Number(e.target.value));
                      }}
                      className="w-full accent-amber-400"
                    />
                    <div className="flex gap-1 pt-0.5">
                      {[10, 35, 70].map((ang) => (
                        <button
                          key={ang}
                          type="button"
                          onClick={() => {
                            simTimeRef.current = 0;
                            updateParam('pendulumAngleDeg', ang);
                          }}
                          className="flex-1 py-0.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/25 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/20"
                        >
                          {ang}°
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Rod Length L</span>
                      <span className="font-mono text-sky-300 font-bold">{params.pendulumLengthM.toFixed(1)} m</span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={2.8}
                      step={0.1}
                      value={params.pendulumLengthM}
                      onChange={(e) => updateParam('pendulumLengthM', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </div>
                </>
              )}

              {params.physicalSystem === 'buoyant_cylinder' && (
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>Cross-Section Area A</span>
                    <span className="font-mono text-sky-300 font-bold">{(params.buoyAreaM2 * 10000).toFixed(0)} cm²</span>
                  </div>
                  <input
                    type="range"
                    min={0.008}
                    max={0.03}
                    step={0.001}
                    value={params.buoyAreaM2}
                    onChange={(e) => updateParam('buoyAreaM2', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              )}

              {params.physicalSystem === 'unstable_hill' && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      simTimeRef.current = 0;
                      updateParam('hillIsStable', true);
                    }}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                      params.hillIsStable
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    Stable Valley (−kΔx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      simTimeRef.current = 0;
                      updateParam('hillIsStable', false);
                    }}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                      !params.hillIsStable
                        ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    Unstable Hill (+kΔx)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Shared Oscillator Parameters */}
          <div className="pt-2 border-t border-emerald-500/20 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              System Parameters
            </div>

            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px]">
                <span>Mass m</span>
                <span className="font-mono text-amber-300 font-bold">{params.massKg.toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={5.0}
                step={0.5}
                value={params.massKg}
                onChange={(e) => updateParam('massKg', Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>

            {!(
              params.mode === 'physical_systems_test' &&
              (params.physicalSystem === 'pendulum_angle' || params.physicalSystem === 'buoyant_cylinder')
            ) && (
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>{params.mode === 'physical_systems_test' && params.physicalSystem === 'dual_spring' ? 'Left Spring k₁' : 'Stiffness k'}</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.stiffnessK} N/m</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={2}
                  value={params.stiffnessK}
                  onChange={(e) => updateParam('stiffnessK', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>
            )}

            {!(params.mode === 'physical_systems_test' && params.physicalSystem === 'pendulum_angle') && (
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Amplitude A</span>
                  <span className="font-mono text-sky-300 font-bold">{params.amplitudeM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1.3}
                  step={0.05}
                  value={params.amplitudeM}
                  onChange={(e) => updateParam('amplitudeM', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
            )}

            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px]">
                <span>Playback Speed</span>
                <span className="font-mono text-slate-300">{params.simSpeed.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={2.0}
                step={0.25}
                value={params.simSpeed}
                onChange={(e) => updateParam('simSpeed', Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>
          </div>

          {/* Vector & Ghost Visibility Toggles */}
          <div className="pt-2 border-t border-emerald-500/20 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              3D Vector Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              {[
                { key: 'showDisplacementVector' as const, label: 'Δx (Green)', color: 'accent-emerald-400' },
                { key: 'showForceVector' as const, label: 'F_net (Rose)', color: 'accent-rose-400' },
                { key: 'showVelocityVector' as const, label: 'v_x (Sky)', color: 'accent-sky-400' },
                { key: 'showAccelVector' as const, label: 'a_x (Amber)', color: 'accent-amber-400' },
              ].map((t) => (
                <label
                  key={t.key}
                  className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--surface-canvas)] border border-emerald-500/15 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={params[t.key]}
                    onChange={(e) => updateParam(t.key, e.target.checked)}
                    className={t.color}
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
            {(params.mode === 'periodic_vs_shm' ||
              (params.mode === 'physical_systems_test' && params.physicalSystem === 'pendulum_angle')) && (
              <label className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--surface-canvas)] border border-sky-500/20 cursor-pointer text-[10.5px]">
                <input
                  type="checkbox"
                  checked={params.showGhostShm}
                  onChange={(e) => updateParam('showGhostShm', e.target.checked)}
                  className="accent-sky-400"
                />
                <span className="text-sky-200">Show Ideal SHM Ghost Reference</span>
              </label>
            )}
          </div>
        </div>
      </aside>

      {/* Right AP Skills Analysis Panel */}
      <Shm71AnalysisPanel
        params={params}
        result={result}
        simTimeRef={simTimeRef}
        onUpdateParam={updateParam}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Dynamic EK Insight Bar */}
      <footer className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[820px] px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl text-[11px] text-emerald-100 text-center">
        {bottomInsight}
      </footer>

      {/* CED 7.1 Course Framework Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/40 shadow-2xl overflow-hidden text-emerald-50">
            <div className="px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                  AP Physics C: Mechanics • Unit 7 (Oscillations) • CED V.1 p. 127
                </div>
                <h2 className="text-base font-bold text-emerald-50">
                  Topic 7.1: Defining Simple Harmonic Motion (SHM)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 text-emerald-200 hover:bg-emerald-500/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs leading-relaxed">
              <div className="p-3 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25">
                <div className="font-mono font-bold text-emerald-300 mb-1">Learning Objective 7.1.A</div>
                <p>Describe simple harmonic motion.</p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 space-y-1.5">
                <div className="font-mono font-bold text-emerald-300">Essential Knowledge</div>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.1.A.1:</span> Simple harmonic motion is a special case of periodic motion.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.1.A.2:</span> SHM results when the magnitude of the restoring force exerted on an object is proportional to that object&apos;s displacement from its equilibrium position (derived equation: <span className="font-mono text-emerald-200">F_x = −k Δx</span>).
                </p>
                <p className="pl-3 border-l-2 border-emerald-500/35">
                  <span className="font-mono text-sky-300 font-bold">7.1.A.2.i:</span> A restoring force is a force that is exerted in a direction opposite to the object&apos;s displacement from an equilibrium position.
                </p>
                <p className="pl-3 border-l-2 border-emerald-500/35">
                  <span className="font-mono text-sky-300 font-bold">7.1.A.2.ii:</span> An equilibrium position is a location at which the net force exerted on an object or system is zero.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25">
                <div className="font-mono font-bold text-emerald-300 mb-1">Suggested AP Skills</div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div><span className="font-mono text-emerald-300 font-bold">1.A</span> Diagrams, tables & charts</div>
                  <div><span className="font-mono text-emerald-300 font-bold">2.C</span> Compare quantities/scenarios</div>
                  <div><span className="font-mono text-emerald-300 font-bold">3.B</span> Apply laws to make claims</div>
                  <div><span className="font-mono text-emerald-300 font-bold">3.C</span> Justify with evidence</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
