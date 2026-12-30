'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Flame,
  Gauge,
  Layers,
  Pause,
  Play,
  RotateCcw,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_SHM74_PARAMS,
  computeShm74State,
  type EnergySystemKind,
  type PerturbationKind,
  type Shm74Mode,
  type Shm74Params,
} from '@/lib/physics/shm-7-4';
import { Shm74Viewport } from './shm74/Shm74Viewport';
import { Shm74AnalysisPanel } from './shm74/Shm74AnalysisPanel';

export interface Shm74WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const PHASE_MILESTONES: Array<{ label: string; phaseDeg: number }> = [
  { label: '+A', phaseDeg: 0 },
  { label: '+A/√2', phaseDeg: 45 },
  { label: '+½A', phaseDeg: 60 },
  { label: '0 (Eq)', phaseDeg: 90 },
  { label: '−A', phaseDeg: 180 },
];

export function Shm74Workbench({
  externalViewMode = '3d',
}: Shm74WorkbenchProps) {
  const [params, setParams] = useState<Shm74Params>(DEFAULT_SHM74_PARAMS);

  useSceneSnapshotBridge(
    'shm74',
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

  const result = useMemo(() => computeShm74State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Shm74Params>(key: K, value: Shm74Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Shm74Params>) => {
    simTimeRef.current = 0;
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    simTimeRef.current = 0;
    setParams(DEFAULT_SHM74_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{ id: Shm74Mode; label: string; icon: React.ReactNode }> = [
    { id: 'spring_energy_well', label: 'Energy Well', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'amplitude_scaling', label: 'A & k Scaling', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'system_comparison', label: 'SHM Systems', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'energy_perturbation', label: 'Mass Drop / Loss', icon: <Flame className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'spring_energy_well') {
      return `E_total = U + K ≡ ½kA² = ${result.eTotalJ.toFixed(2)} J (CONST)  |  v_max = ${result.vMaxMS.toFixed(2)} m/s  |  U = K at ±${result.equalSplitXM.toFixed(2)} m`;
    }
    if (params.mode === 'amplitude_scaling') {
      const s = result.scaling;
      return `E₁ = ${s.oscA.eTotalJ.toFixed(1)} J  →  E₂ = ${s.oscB.eTotalJ.toFixed(1)} J (${s.ratioE.toFixed(2)}×)  |  v_max: ${s.ratioVMax.toFixed(2)}×  |  T: ${s.ratioPeriod.toFixed(2)}×`;
    }
    if (params.mode === 'system_comparison') {
      if (params.systemKind === 'vertical_spring') {
        return `Vertical SHM: U_min = ${result.uMinJ.toFixed(2)} J at y_eq  |  K_max = ${result.kMaxJ.toFixed(2)} J  |  E_total = U_s + U_g + K = ${result.eTotalJ.toFixed(2)} J (CONST)`;
      }
      if (params.systemKind === 'simple_pendulum') {
        return `Pendulum SHM (θ₀ = ${params.pendulumAngleDeg}°): E_total = U_g + K = ${result.eTotalJ.toFixed(3)} J (CONST)  |  v_max = ${result.vMaxMS.toFixed(2)} m/s`;
      }
      return `Horizontal SHM: E_total = ½kA² = ${result.eTotalJ.toFixed(2)} J  |  K_min = 0 at ±A  |  K_max = E at x = 0`;
    }
    const p = result.perturbation;
    return `Before: E₀ = ${p.eBeforeJ.toFixed(2)} J (A₀ = ${p.ampBeforeM.toFixed(2)} m)  →  After: E′ = ${p.eAfterJ.toFixed(2)} J (A′ = ${p.ampAfterM.toFixed(2)} m)  |  ΔE_th = ${p.eThermalLossJ.toFixed(2)} J`;
  }, [params.mode, params.systemKind, params.pendulumAngleDeg, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'spring_energy_well') {
      return `EK 7.4.A.1–4: Total energy E_total = U + K = ½kA² = ${result.eTotalJ.toFixed(2)} J stays strictly constant; K reaches K_max at U_min (x = 0) and drops to K_min = 0 at the turning points x = ±A (where U = U_max)!`;
    }
    if (params.mode === 'amplitude_scaling') {
      return `EK 7.4.A.4.ii (Skill 2.D): E_total = ½kA² scales with k¹ A² m⁰ — scaling A by ${params.scaleA.toFixed(1)}× and k by ${params.scaleK.toFixed(1)}× multiplies total energy by ${result.scaling.ratioE.toFixed(2)}×, while changing mass m leaves E_total unchanged!`;
    }
    if (params.mode === 'system_comparison') {
      if (params.systemKind === 'vertical_spring') {
        return `EK 7.4.A.3: Even when shifting the gravitational reference plane moves U_min to ${result.uMinJ.toFixed(1)} J (nonzero!), K still peaks at U_min (y_eq) and vanishes at ±A because E_total = U_s + U_g + K is constant!`;
      }
      if (params.systemKind === 'simple_pendulum') {
        return `EK 7.4.A.1–4: In a small-angle simple pendulum, gravitational potential U_g and kinetic energy K continuously trade off while summing to constant E_total = ${result.eTotalJ.toFixed(3)} J!`;
      }
      return `EK 7.4.A.1–4: Horizontal spring-block SHM exchanges elastic U = ½kx² and kinetic K = ½mv² with U_min = 0 at equilibrium and K_min = 0 at ±A.`;
    }
    return `EK 7.4.A.2 & 7.4.A.4.i–ii: ${result.perturbation.summaryNote}`;
  }, [params, result]);

  return (
    <div
      data-testid="shm74-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none"
    >
      <Shm74Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
        simTimeRef={simTimeRef}
      />

      {/* Top-Center Header */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300 whitespace-nowrap">
            Topic 7.4 • Energy of SHM
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-shm74-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 7.4</span>
        </button>
      </header>

      {/* Live Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 7.4 Energy of SHM Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              SHM Energy Workbench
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
          {/* MODE 1: Energy Milestones & Phase Scrubber */}
          {params.mode === 'spring_energy_well' && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Snap to Energy Milestone
              </div>
              <div className="grid grid-cols-5 gap-1">
                {PHASE_MILESTONES.map((ms) => (
                  <button
                    key={ms.label}
                    type="button"
                    onClick={() => {
                      updateParam('isPlaying', false);
                      updateParam('phaseDeg', ms.phaseDeg);
                    }}
                    className={`py-1 rounded border text-[9.8px] font-mono font-bold ${
                      !params.isPlaying && Math.abs(params.phaseDeg - ms.phaseDeg) < 3
                        ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-300 hover:border-emerald-400/50'
                    }`}
                  >
                    {ms.label}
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

          {/* MODE 2: Dual-Oscillator Scaling Controls */}
          {params.mode === 'amplitude_scaling' && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Oscillator B Scaling Factors (vs. Osc A)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: '2× A (4× E)', p: { scaleA: 2.0, scaleK: 1.0, scaleM: 1.0 } },
                  { label: '2× k (2× E)', p: { scaleA: 1.0, scaleK: 2.0, scaleM: 1.0 } },
                  { label: '2× m (1× E)', p: { scaleA: 1.0, scaleK: 1.0, scaleM: 2.0 } },
                ].map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={() => handleApplyPreset(pr.p)}
                    className="py-1 px-1 rounded bg-[var(--surface-elevated)] border border-sky-400/30 text-[9.5px] font-mono font-bold text-sky-200 hover:bg-sky-500/20"
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Amplitude Scale A₂/A₁</span>
                  <span className="font-mono text-amber-300 font-bold">{params.scaleA.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={params.scaleA}
                  onChange={(e) => updateParam('scaleA', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Stiffness Scale k₂/k₁</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.scaleK.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={params.scaleK}
                  onChange={(e) => updateParam('scaleK', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Mass Scale m₂/m₁</span>
                  <span className="font-mono text-sky-300 font-bold">{params.scaleM.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={params.scaleM}
                  onChange={(e) => updateParam('scaleM', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          )}

          {/* MODE 3: System Comparison Selector */}
          {params.mode === 'system_comparison' && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Select SHM Physical System
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'horizontal_spring', label: 'Horiz Spring' },
                    { id: 'vertical_spring', label: 'Vert Spring' },
                    { id: 'simple_pendulum', label: 'Pendulum' },
                  ] as Array<{ id: EnergySystemKind; label: string }>
                ).map((sys) => (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => {
                      simTimeRef.current = 0;
                      setResetSimNonce((n) => n + 1);
                      updateParam('systemKind', sys.id);
                    }}
                    className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold ${
                      params.systemKind === sys.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {sys.label}
                  </button>
                ))}
              </div>

              {params.systemKind === 'vertical_spring' && (
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>U_g = 0 Reference Height</span>
                    <span className="font-mono text-amber-300 font-bold">
                      {params.verticalRefOffsetM >= 0 ? '+' : ''}{params.verticalRefOffsetM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.6}
                    max={0.6}
                    step={0.05}
                    value={params.verticalRefOffsetM}
                    onChange={(e) => updateParam('verticalRefOffsetM', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                  <p className="text-[10px] text-slate-400">
                    Shifting y_ref moves U_min ({result.uMinJ.toFixed(1)} J) up/down without changing K_max!
                  </p>
                </div>
              )}

              {params.systemKind === 'simple_pendulum' && (
                <>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Small Angle θ₀</span>
                      <span className="font-mono text-amber-300 font-bold">{params.pendulumAngleDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={15}
                      step={1}
                      value={params.pendulumAngleDeg}
                      onChange={(e) => updateParam('pendulumAngleDeg', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Pendulum Length L</span>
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
            </div>
          )}

          {/* MODE 4: Mass-Drop & Damping Perturbation Lab */}
          {params.mode === 'energy_perturbation' && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                AP FRQ Perturbation Scenario
              </div>
              <div className="space-y-1">
                {(
                  [
                    { id: 'drop_turning_point', label: 'Drop Δm at Turning Pt (+A)', tag: 'ΔE = 0' },
                    { id: 'drop_equilibrium', label: 'Drop Δm at Equilibrium (0)', tag: 'ΔE < 0' },
                    { id: 'damped_friction', label: 'Kinetic Friction Damping', tag: 'Decay' },
                  ] as Array<{ id: PerturbationKind; label: string; tag: string }>
                ).map((pk) => (
                  <button
                    key={pk.id}
                    type="button"
                    onClick={() => {
                      simTimeRef.current = 0;
                      updateParam('perturbationKind', pk.id);
                    }}
                    className={`w-full flex items-center justify-between py-1.5 px-2.5 rounded-lg border text-[10.5px] font-bold ${
                      params.perturbationKind === pk.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-300'
                    }`}
                  >
                    <span>{pk.label}</span>
                    <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-emerald-950 text-amber-300">
                      {pk.tag}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    simTimeRef.current = 0;
                    updateParam('perturbationApplied', false);
                  }}
                  className={`py-1 rounded-lg border text-[10.5px] font-bold ${
                    !params.perturbationApplied
                      ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                  }`}
                >
                  Before Event
                </button>
                <button
                  type="button"
                  onClick={() => {
                    simTimeRef.current = 0;
                    updateParam('perturbationApplied', true);
                  }}
                  className={`py-1 rounded-lg border text-[10.5px] font-bold ${
                    params.perturbationApplied
                      ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                  }`}
                >
                  After Event
                </button>
              </div>

              {params.perturbationKind !== 'damped_friction' ? (
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>Dropped Clay Mass Δm</span>
                    <span className="font-mono text-amber-300 font-bold">{params.addedMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={4.0}
                    step={0.5}
                    value={params.addedMassKg}
                    onChange={(e) => updateParam('addedMassKg', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
              ) : (
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>Damping Coeff b</span>
                    <span className="font-mono text-rose-300 font-bold">{params.dampingCoeffB.toFixed(2)} N·s/m</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.2}
                    step={0.05}
                    value={params.dampingCoeffB}
                    onChange={(e) => updateParam('dampingCoeffB', Number(e.target.value))}
                    className="w-full accent-rose-400"
                  />
                </div>
              )}
            </div>
          )}

          {/* Core Shared Oscillator Parameters */}
          <div className="pt-2 border-t border-emerald-500/20 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Oscillator Parameters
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

            {!(params.mode === 'system_comparison' && params.systemKind === 'simple_pendulum') && (
              <>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>Spring Constant k</span>
                    <span className="font-mono text-emerald-300 font-bold">{params.stiffnessK} N/m</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={120}
                    step={5}
                    value={params.stiffnessK}
                    onChange={(e) => updateParam('stiffnessK', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </div>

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
              </>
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

          {/* 3D Overlays */}
          <div className="pt-2 border-t border-emerald-500/20 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              3D Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              {[
                { key: 'showEnergyWell3D' as const, label: '3D U/K Well', color: 'accent-amber-400' },
                { key: 'showEnergyBars3D' as const, label: '3D E Pillars', color: 'accent-emerald-400' },
                { key: 'showVelocityVector' as const, label: 'Velocity v', color: 'accent-sky-400' },
                { key: 'showForceVector' as const, label: 'Force F_net', color: 'accent-rose-400' },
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
          </div>
        </div>
      </aside>

      {/* Right AP Skills Analysis Panel */}
      <Shm74AnalysisPanel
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

      {/* CED 7.4 Course Framework Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/40 shadow-2xl overflow-hidden text-emerald-50">
            <div className="px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                  AP Physics C: Mechanics • Unit 7 (Oscillations) • CED V.1 p. 131
                </div>
                <h2 className="text-base font-bold text-emerald-50">
                  Topic 7.4: Energy of Simple Harmonic Oscillators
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
                <div className="font-mono font-bold text-emerald-300 mb-1">Learning Objective 7.4.A</div>
                <p>Describe the mechanical energy of a system exhibiting SHM.</p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 space-y-1.5">
                <div className="font-mono font-bold text-emerald-300">Essential Knowledge</div>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.4.A.1:</span> Total energy of a system exhibiting SHM is the sum of kinetic and potential energies: <span className="font-mono text-emerald-200">E_total = U + K</span>.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.4.A.2:</span> Conservation of energy indicates that the total energy of a system exhibiting SHM is constant.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.4.A.3:</span> Kinetic energy is at a maximum when potential energy is at a minimum.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.4.A.4:</span> Potential energy is at a maximum when kinetic energy is at a minimum.
                </p>
                <p className="pl-3 border-l-2 border-emerald-500/35">
                  <span className="font-mono text-sky-300 font-bold">7.4.A.4.i:</span> The minimum kinetic energy of a system exhibiting SHM is zero.
                </p>
                <p className="pl-3 border-l-2 border-emerald-500/35">
                  <span className="font-mono text-sky-300 font-bold">7.4.A.4.ii:</span> Changing the amplitude changes the maximum potential energy and therefore the total energy: <span className="font-mono text-emerald-200">E_total = ½ k A²</span>.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25">
                <div className="font-mono font-bold text-emerald-300 mb-1">Suggested AP Skills</div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div><span className="font-mono text-emerald-300 font-bold">1.C</span> Qualitative sketches of graphs</div>
                  <div><span className="font-mono text-emerald-300 font-bold">2.B</span> Calculate unknowns with units</div>
                  <div><span className="font-mono text-emerald-300 font-bold">2.D</span> Predict scaling factors</div>
                  <div><span className="font-mono text-emerald-300 font-bold">3.C</span> Justify with evidence & laws</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
