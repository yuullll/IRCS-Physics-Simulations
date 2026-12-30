'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  FlaskConical,
  GitCompare,
  Pause,
  Play,
  RotateCcw,
  RefreshCw,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_SHM75_PARAMS,
  PLANET_GRAVITIES,
  computeShm75State,
  type ExperimentProtocolId,
  type PlanetGravityId,
  type RigidBodyShapeId,
  type Shm75Mode,
  type Shm75Params,
  type TorsionRotorId,
} from '@/lib/physics/shm-7-5';
import { Shm75Viewport } from './shm75/Shm75Viewport';
import { Shm75AnalysisPanel } from './shm75/Shm75AnalysisPanel';

export interface Shm75WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const PLANET_IDS: PlanetGravityId[] = ['earth', 'moon', 'mars', 'jupiter'];

export function Shm75Workbench({
  externalViewMode = '3d',
}: Shm75WorkbenchProps) {
  const [params, setParams] = useState<Shm75Params>(DEFAULT_SHM75_PARAMS);

  useSceneSnapshotBridge(
    'shm75',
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

  const result = useMemo(() => computeShm75State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Shm75Params>(key: K, value: Shm75Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Shm75Params>) => {
    simTimeRef.current = 0;
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    simTimeRef.current = 0;
    setParams(DEFAULT_SHM75_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{ id: Shm75Mode; label: string; icon: React.ReactNode }> = [
    { id: 'physical_pendulum_lab', label: 'Physical Lab', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'simple_vs_physical', label: 'Simple vs Phys', icon: <GitCompare className="w-3.5 h-3.5" /> },
    { id: 'torsion_pendulum', label: 'Torsion Wire', icon: <RefreshCw className="w-3.5 h-3.5" /> },
    { id: 'experimental_lab', label: 'T² Exp Lab', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'physical_pendulum_lab') {
      const ph = result.physical;
      return `I = ${ph.iPivotKgM2.toFixed(2)} kg·m²  |  d = ${ph.pivotDistDM.toFixed(2)} m  |  ℓ_eq = I/(md) = ${ph.eqSimpleLengthM.toFixed(2)} m  |  T_phys = ${ph.periodShmSec.toFixed(2)} s`;
    }
    if (params.mode === 'simple_vs_physical') {
      const c = result.compare;
      return `Simple (ℓ = ${c.lengthM.toFixed(1)} m): T_p = ${c.simplePeriodShmSec.toFixed(2)} s  vs  ${c.physicalLabel}: T = ${c.physicalPeriodShmSec.toFixed(2)} s (${c.periodRatioPhysToSimple.toFixed(3)}×)`;
    }
    if (params.mode === 'torsion_pendulum') {
      const tr = result.torsion;
      return `I α = −k Δθ  |  I = ${tr.iTotalKgM2.toFixed(3)} kg·m²  |  k = ${tr.torsionK.toFixed(1)} N·m/rad  |  T_tors = ${tr.periodSec.toFixed(2)} s (g-INDEPENDENT)`;
    }
    const ex = result.experiment;
    return `${ex.linearEquation}  |  Slope = ${ex.slope.toFixed(3)} ${ex.slopeUnits}  ⇒  ${ex.extractedName} = ${ex.extractedValue.toFixed(3)} ${ex.extractedUnits} (Err ${ex.percentError.toFixed(2)}%)`;
  }, [params.mode, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'physical_pendulum_lab') {
      const ph = result.physical;
      return `EK 7.5.A.1–2: Gravity at CM exerts τ = −mgd sinθ; for small θ, T_phys = 2π√(I/(mgd)) matches an equivalent simple pendulum of length ℓ_eq = ${ph.eqSimpleLengthM.toFixed(2)} m. Minimum period occurs at d_min = √(I_cm/m) = ${ph.dMinPeriodM.toFixed(2)} m!`;
    }
    if (params.mode === 'simple_vs_physical') {
      const c = result.compare;
      return c.fasterWinner === 'tie'
        ? `EK 7.5.A.2–3: A rim-pivoted thin hoop has I = 2mR² and d = R, giving ℓ_eq = 2R = ℓ — so it swings in EXACT tie with a simple pendulum equal to its diameter!`
        : `EK 7.5.A.3: Because a rigid body distributes mass closer to the pivot than a point bob at ℓ, ℓ_eq = ${c.physicalEqLengthM.toFixed(2)} m < ${c.lengthM.toFixed(2)} m, so the physical pendulum oscillates FASTER than the simple pendulum of the same span!`;
    }
    if (params.mode === 'torsion_pendulum') {
      return `EK 7.5.A.4: A horizontal rotor on a torsion wire obeys Iα = −kΔθ exactly even at large angles (${params.torsionAngleDeg}°!) with T_tors = 2π√(I/k) — completely independent of gravity g!`;
    }
    return `Skills 1.B & 3.A: Linearizing ${result.experiment.linearEquation} turns nonlinear period measurements into a straight line (R² = ${result.experiment.rSquared.toFixed(4)}) to extract ${result.experiment.extractedName}!`;
  }, [params.mode, params.torsionAngleDeg, result]);

  return (
    <div
      data-testid="shm75-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none"
    >
      <Shm75Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
        simTimeRef={simTimeRef}
      />

      {/* Top-Center Header */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300 whitespace-nowrap">
            Topic 7.5 • Simple & Physical Pendulums
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-shm75-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 7.5</span>
        </button>
      </header>

      {/* Live Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 7.5 Simple and Physical Pendulums Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Pendulum Dynamics Lab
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
          {/* MODE 1: Rigid Body Physical Pendulum */}
          {params.mode === 'physical_pendulum_lab' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Rigid Body Geometry (EK 7.5.A.1–2)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'uniform_rod', label: 'Thin Rod' },
                    { id: 'solid_disk', label: 'Solid Disk' },
                    { id: 'thin_hoop', label: 'Thin Hoop' },
                    { id: 'solid_sphere', label: 'Solid Sphere' },
                  ] as Array<{ id: RigidBodyShapeId; label: string }>
                ).map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => updateParam('bodyShape', sh.id)}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                      params.bodyShape === sh.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Pivot Distance d</span>
                  <span className="font-mono text-emerald-300 font-bold">
                    {result.physical.pivotDistDM.toFixed(2)} m ({(params.pivotFracOfMax * 100).toFixed(0)}% max)
                  </span>
                </div>
                <input
                  type="range"
                  min={0.16}
                  max={1.0}
                  step={0.02}
                  value={params.pivotFracOfMax}
                  onChange={(e) => updateParam('pivotFracOfMax', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
                <div className="flex gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => updateParam('pivotFracOfMax', 0.2)}
                    className="flex-1 py-0.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/25 text-[9.5px] font-mono text-slate-300"
                  >
                    Near CM
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateParam(
                        'pivotFracOfMax',
                        Math.min(1.0, Math.max(0.16, result.physical.dMinPeriodM / result.physical.maxPivotM)),
                      )
                    }
                    className="flex-1 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[9.5px] font-mono text-sky-200 font-bold"
                  >
                    d_min (Fastest)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('pivotFracOfMax', 1.0)}
                    className="flex-1 py-0.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/25 text-[9.5px] font-mono text-slate-300"
                  >
                    End / Rim
                  </button>
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>{params.bodyShape === 'uniform_rod' ? 'Rod Length L' : 'Body Scale'}</span>
                  <span className="font-mono text-sky-300 font-bold">{result.physical.sizeLabel}</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={2.2}
                  step={0.1}
                  value={params.bodySizeM}
                  onChange={(e) => updateParam('bodySizeM', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Body Mass m (Cancels in T!)</span>
                  <span className="font-mono text-amber-300 font-bold">{params.massKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={6.0}
                  step={0.5}
                  value={params.massKg}
                  onChange={(e) => updateParam('massKg', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Release Angle θ₀</span>
                  <span className="font-mono text-amber-300 font-bold">{params.releaseAngleDeg}°</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={70}
                  step={1}
                  value={params.releaseAngleDeg}
                  onChange={(e) => {
                    simTimeRef.current = 0;
                    updateParam('releaseAngleDeg', Number(e.target.value));
                  }}
                  className="w-full accent-amber-400"
                />
              </div>
            </div>
          )}

          {/* MODE 2: Simple vs Physical Race */}
          {params.mode === 'simple_vs_physical' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Race Against Simple Pendulum (ℓ = Span)
              </div>
              <div className="space-y-1">
                {(
                  [
                    { id: 'end_rod', label: 'End-Pivoted Rod (L = ℓ)', tag: '0.816× T' },
                    { id: 'rim_disk', label: 'Rim-Pivoted Disk (2R = ℓ)', tag: '0.866× T' },
                    { id: 'rim_hoop', label: 'Rim-Pivoted Hoop (2R = ℓ)', tag: '1.000× Tie!' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      simTimeRef.current = 0;
                      updateParam('compareBody', opt.id);
                    }}
                    className={`w-full flex items-center justify-between py-1.5 px-2.5 rounded-lg border text-[10.5px] font-bold ${
                      params.compareBody === opt.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-300'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="font-mono text-[9.5px] text-amber-300">{opt.tag}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Common Span ℓ</span>
                  <span className="font-mono text-sky-300 font-bold">{params.compareLengthM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={2.4}
                  step={0.1}
                  value={params.compareLengthM}
                  onChange={(e) => {
                    simTimeRef.current = 0;
                    updateParam('compareLengthM', Number(e.target.value));
                  }}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Release Angle θ₀</span>
                  <span className="font-mono text-amber-300 font-bold">{params.releaseAngleDeg}°</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={65}
                  step={1}
                  value={params.releaseAngleDeg}
                  onChange={(e) => {
                    simTimeRef.current = 0;
                    updateParam('releaseAngleDeg', Number(e.target.value));
                  }}
                  className="w-full accent-amber-400"
                />
              </div>
            </div>
          )}

          {/* MODE 3: Torsion Pendulum (EK 7.5.A.4) */}
          {params.mode === 'torsion_pendulum' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Horizontal Torsion Rotor (I α = −k Δθ)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'solid_disk', label: 'Disk ½MR²' },
                    { id: 'thin_hoop', label: 'Hoop MR²' },
                    { id: 'uniform_bar', label: 'Bar 1/12ML²' },
                  ] as Array<{ id: TorsionRotorId; label: string }>
                ).map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => updateParam('torsionRotor', rt.id)}
                    className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold ${
                      params.torsionRotor === rt.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {rt.label}
                  </button>
                ))}
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Torsion Constant k</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.torsionConstantK.toFixed(1)} N·m/rad</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={4.0}
                  step={0.1}
                  value={params.torsionConstantK}
                  onChange={(e) => updateParam('torsionConstantK', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Rotor Mass M</span>
                  <span className="font-mono text-amber-300 font-bold">{params.rotorMassKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={5.0}
                  step={0.5}
                  value={params.rotorMassKg}
                  onChange={(e) => updateParam('rotorMassKg', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Rotor Radius R</span>
                  <span className="font-mono text-sky-300 font-bold">{params.rotorRadiusM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={0.8}
                  step={0.05}
                  value={params.rotorRadiusM}
                  onChange={(e) => updateParam('rotorRadiusM', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>2× Added Rim Weights</span>
                  <span className="font-mono text-amber-300 font-bold">{params.addedRimMassKg.toFixed(1)} kg each</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2.0}
                  step={0.2}
                  value={params.addedRimMassKg}
                  onChange={(e) => updateParam('addedRimMassKg', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Twist Angle Δθ₀ (Exact SHM!)</span>
                  <span className="font-mono text-sky-300 font-bold">{params.torsionAngleDeg}°</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={135}
                  step={5}
                  value={params.torsionAngleDeg}
                  onChange={(e) => updateParam('torsionAngleDeg', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          )}

          {/* MODE 4: Experimental Linearization Lab */}
          {params.mode === 'experimental_lab' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Select AP Experimental Investigation
              </div>
              <div className="space-y-1">
                {(
                  [
                    { id: 'measure_icm_physical', label: 'Measure Unknown I_cm', eq: 'T²d vs d²' },
                    { id: 'measure_g_simple', label: 'Measure Gravity g', eq: 'T² vs ℓ' },
                    { id: 'measure_k_torsion', label: 'Measure Torsion k', eq: 'T² vs I' },
                  ] as Array<{ id: ExperimentProtocolId; label: string; eq: string }>
                ).map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('experimentProtocol', pr.id);
                    }}
                    className={`w-full flex items-center justify-between py-1.5 px-2.5 rounded-lg border text-[10.5px] font-bold ${
                      params.experimentProtocol === pr.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-300'
                    }`}
                  >
                    <span>{pr.label}</span>
                    <span className="font-mono text-[9.5px] text-sky-300">{pr.eq}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Collected Photogate Trials</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.experimentTrialCount} / 5</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={5}
                  step={1}
                  value={params.experimentTrialCount}
                  onChange={(e) => updateParam('experimentTrialCount', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>

              <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 cursor-pointer text-[10.5px]">
                <input
                  type="checkbox"
                  checked={params.includeStopwatchJitter}
                  onChange={(e) => updateParam('includeStopwatchJitter', e.target.checked)}
                  className="accent-amber-400"
                />
                <span>Simulate ±0.8% Stopwatch Jitter</span>
              </label>
            </div>
          )}

          {/* Shared Planet Gravity Selector */}
          <div className="pt-2 border-t border-emerald-500/20 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Gravitational Field g ({PLANET_GRAVITIES[params.planet].g} m/s²)
            </div>
            <div className="grid grid-cols-4 gap-1">
              {PLANET_IDS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => updateParam('planet', pid)}
                  className={`py-1 rounded border text-[10px] font-bold ${
                    params.planet === pid
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                  }`}
                >
                  {PLANET_GRAVITIES[pid].name}
                </button>
              ))}
            </div>
          </div>

          {/* Playback Speed & Visual Overlays */}
          <div className="pt-2 border-t border-emerald-500/20 space-y-2">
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

            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              {[
                { key: 'showTorqueVectors' as const, label: 'F_g & τ Vectors', color: 'accent-rose-400' },
                { key: 'showCenterOfMass' as const, label: 'CM Marker', color: 'accent-amber-400' },
                { key: 'showEquivalentSimple' as const, label: 'Eq Simple ℓ_eq', color: 'accent-sky-400' },
                { key: 'showSmallAngleGhost' as const, label: 'SHM Ghost', color: 'accent-emerald-400' },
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
      <Shm75AnalysisPanel
        params={params}
        result={result}
        onUpdateParam={updateParam}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Dynamic EK Insight Bar */}
      <footer className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[820px] px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl text-[11px] text-emerald-100 text-center">
        {bottomInsight}
      </footer>

      {/* CED 7.5 Course Framework Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/40 shadow-2xl overflow-hidden text-emerald-50">
            <div className="px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                  AP Physics C: Mechanics • Unit 7 (Oscillations) • CED V.1 pp. 132–133
                </div>
                <h2 className="text-base font-bold text-emerald-50">
                  Topic 7.5: Simple and Physical Pendulums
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
                <div className="font-mono font-bold text-emerald-300 mb-1">Learning Objective 7.5.A</div>
                <p>Describe the properties of a physical pendulum.</p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 space-y-1.5">
                <div className="font-mono font-bold text-emerald-300">Essential Knowledge</div>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.5.A.1:</span> A physical pendulum is a rigid body that undergoes oscillation about a fixed axis.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.5.A.2:</span> For small amplitudes, <span className="font-mono text-emerald-200">T_phys = 2π √(I / (mgd))</span> from Newton&apos;s 2nd law for rotation:
                </p>
                <p className="pl-3 border-l-2 border-emerald-500/35">
                  <span className="font-mono text-sky-300 font-bold">7.5.A.2.i–iii:</span> Gravity at CM gives <span className="font-mono">τ = −mgd sinθ</span>; small-angle <span className="font-mono">sinθ ≈ θ</span> gives <span className="font-mono">τ = −mgdθ = Iα</span> and SHM ODE <span className="font-mono">d²θ/dt² = −ω²θ</span>.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.5.A.3:</span> Simple pendulum is a special case (point mass at ℓ): <span className="font-mono text-emerald-200">T_p = 2π √(ℓ / g)</span>.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">7.5.A.4:</span> Torsion pendulum (e.g. horizontal disk suspended from wire at CM): <span className="font-mono text-emerald-200">Iα = −kΔθ</span>.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25">
                <div className="font-mono font-bold text-emerald-300 mb-1">Suggested AP Skills</div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div><span className="font-mono text-emerald-300 font-bold">1.B</span> Quantitative graphs with scales/units</div>
                  <div><span className="font-mono text-emerald-300 font-bold">2.A</span> Derive symbolic expressions</div>
                  <div><span className="font-mono text-emerald-300 font-bold">2.B</span> Calculate unknowns with units</div>
                  <div><span className="font-mono text-emerald-300 font-bold">3.A</span> Create experimental procedures</div>
                  <div><span className="font-mono text-emerald-300 font-bold">3.B</span> Apply models/laws to make claims</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
