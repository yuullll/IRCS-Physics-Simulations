'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Box,
  Compass,
  Eye,
  Flame,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  Conservation34Mode,
  Conservation34Params,
  ConservationTrialPoint34,
  DEFAULT_CONSERVATION_34_PARAMS,
  INITIAL_CONSERVATION_TRIALS_34,
  SystemBoundaryChoice34,
  evaluateConservation34,
} from '@/lib/physics/conservation-energy-3-4';
import { Conservation34Viewport } from './conservation34/Conservation34Viewport';
import {
  Conservation34AnalysisPanel,
  Conservation34Tab,
} from './conservation34/Conservation34AnalysisPanel';

interface Conservation34WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onToast?: (msg: string) => void;
}

export const Conservation34Workbench: React.FC<Conservation34WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [params, setParams] = useState<Conservation34Params>(DEFAULT_CONSERVATION_34_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<Conservation34Tab>('1B');
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<ConservationTrialPoint34[]>(INITIAL_CONSERVATION_TRIALS_34);

  useSceneSnapshotBridge(
    'conservation34',
    () => ({ params, isPlaying, activeTab, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (typeof saved.activeTab === 'string') setActiveTab(() => saved.activeTab as typeof activeTab);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );

  const evaluation = useMemo(() => evaluateConservation34(params), [params]);

  // Smooth real-time physics animation across all 4 Topic 3.4 modes
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.04);
      lastTs = now;

      setParams(prev => {
        if (prev.mode === 'coaster_track') {
          const nextP = (prev.coasterProgress + dt * 0.14) % 1;
          return { ...prev, coasterProgress: Number(nextP.toFixed(4)) };
        }
        if (prev.mode === 'spring_launcher') {
          const nextP = (prev.launcherProgress + dt * 0.18) % 1;
          return { ...prev, launcherProgress: Number(nextP.toFixed(4)) };
        }
        if (prev.mode === 'system_boundary') {
          const nextP = (prev.boundaryProgress + dt * 0.2) % 1;
          return { ...prev, boundaryProgress: Number(nextP.toFixed(4)) };
        }
        // pendulum_peg: continuous swing phase
        const nextPhase = prev.pendPhaseRad + dt * 1.85;
        return {
          ...prev,
          pendPhaseRad: prev.pendDamping > 0.005 ? Math.min(nextPhase, Math.PI * 10) : nextPhase,
        };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeChange = (mode: Conservation34Mode) => {
    setParams(prev => {
      if (mode === 'coaster_track') {
        return {
          ...prev,
          mode,
          coasterMassKg: 2.0,
          coasterStartHeightM: 4.2,
          coasterInitSpeedMs: 1.5,
          coasterMuK: 0.0,
          coasterProgress: 0.35,
          coasterCompareBProgress: 0.72,
        };
      }
      if (mode === 'spring_launcher') {
        return {
          ...prev,
          mode,
          launcherMassKg: 1.5,
          launcherK: 160,
          launcherCompressM: 0.75,
          launcherRampDeg: 30,
          launcherMuK: 0.0,
          launcherProgress: 0.42,
        };
      }
      if (mode === 'system_boundary') {
        return {
          ...prev,
          mode,
          boundaryChoice: 'block_earth',
          boundaryMassKg: 2.5,
          boundaryRampHeightM: 3.2,
          boundaryRampDeg: 32,
          boundaryMuK: 0.16,
          boundaryExtForceN: 0.0,
          boundaryProgress: 0.65,
        };
      }
      return {
        ...prev,
        mode: 'pendulum_peg',
        pendMassKg: 1.5,
        pendLengthM: 2.4,
        pendInitAngleDeg: 54,
        pendPegDepthRatio: 0.45,
        pendDamping: 0.0,
        pendPhaseRad: 0.9,
      };
    });
  };

  const handleReset = () => {
    handleModeChange(params.mode);
  };

  const handleApplyPreset = (preset: Partial<Conservation34Params>) => {
    setIsPlaying(false);
    setParams(prev => ({ ...prev, ...preset }));
    onToast?.('Applied AP 3.B scenario to 3D Lab (paused for inspection)');
  };

  const handlePlotCurrentTrial = () => {
    let tr: ConservationTrialPoint34;
    if (params.mode === 'coaster_track') {
      tr = {
        id: `t-${Date.now()}`,
        mode: 'coaster_track',
        label: `x=${evaluation.coaster.current.xM.toFixed(1)}m`,
        xVal: evaluation.coaster.current.xM,
        yVal: evaluation.coaster.current.kineticJ,
        auxVal: evaluation.coaster.current.mechJ,
      };
    } else if (params.mode === 'spring_launcher') {
      tr = {
        id: `t-${Date.now()}`,
        mode: 'spring_launcher',
        label: `${(params.launcherProgress * 100).toFixed(0)}%`,
        xVal: params.launcherProgress * 100,
        yVal: evaluation.launcher.kineticJ,
        auxVal: evaluation.launcher.ugJ,
      };
    } else if (params.mode === 'system_boundary') {
      tr = {
        id: `t-${Date.now()}`,
        mode: 'system_boundary',
        label: `${(params.boundaryProgress * 100).toFixed(0)}%`,
        xVal: params.boundaryProgress * 100,
        yVal: evaluation.boundary.systemCurrentEJ,
        auxVal: evaluation.boundary.externalWorkCrossingBoundaryJ,
      };
    } else {
      const ph = (params.pendPhaseRad % (Math.PI * 4)) / Math.PI;
      tr = {
        id: `t-${Date.now()}`,
        mode: 'pendulum_peg',
        label: `${ph.toFixed(1)}π`,
        xVal: ph,
        yVal: evaluation.pendulum.kineticJ,
        auxVal: evaluation.pendulum.mechJ,
      };
    }
    setTrials(prev => [...prev.slice(-11), tr]);
    onToast?.(`Plotted data point (${tr.label}) on 1.B graph`);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100">
      {/* Full-Bleed Interactive 3D/2D WebGL Stage */}
      <Conservation34Viewport
        params={params}
        evaluation={evaluation}
        viewMode={externalViewMode}
      />

      {/* Top-Center AP Topic Header Badge (positioned cleanly below global nav pods) */}
      <div className="pointer-events-none fixed left-1/2 top-[68px] z-20 -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-[var(--surface-elevated)]/95 px-4 py-1.5 shadow-2xl">
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-emerald-400/40 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              3.4 Conservation of Energy
            </span>
          </div>
          <div className="hidden h-4 w-px bg-emerald-500/25 sm:block" />
          <div className="hidden text-xs text-emerald-200 sm:block">
            <MathFormula formulaKey="sim-conservation34-mech" />
          </div>
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>CED 3.4</span>
          </button>
        </div>
      </div>

      {/* Left Floating Controls Dock */}
      <div className="pointer-events-none fixed bottom-16 left-4 top-[74px] z-20 flex flex-col justify-start">
        <section
          className="pointer-events-auto flex max-h-full w-[304px] flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 shadow-2xl"
          aria-label="Topic 3.4 Conservation of Energy Controls"
        >
          {/* 2x2 Mode Selector */}
          <div className="grid grid-cols-2 gap-1.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
            {(
              [
                { id: 'coaster_track', label: 'Coaster Track', sub: 'K + U_g + E_th', icon: Activity },
                { id: 'spring_launcher', label: 'Spring Ramp', sub: 'U_s → K → U_g', icon: SlidersHorizontal },
                { id: 'system_boundary', label: 'System Box', sub: 'ΔE_sys = W_ext', icon: Box },
                { id: 'pendulum_peg', label: 'Pendulum & Peg', sub: 'W_peg = 0 · Th', icon: Flame },
              ] as const
            ).map(m => {
              const Icon = m.icon;
              const active = params.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeChange(m.id)}
                  className={`flex flex-col items-start rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                    active
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                      : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-400 hover:border-emerald-500/35 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span className="truncate">{m.label}</span>
                  </div>
                  <span className="font-mono text-[9.5px] opacity-80">{m.sub}</span>
                </button>
              );
            })}
          </div>

          {/* Playback & Plot Action Bar */}
          <div className="flex items-center gap-1.5 border-b border-emerald-500/15 px-2.5 py-2">
            <button
              type="button"
              onClick={() => setIsPlaying(p => !p)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isPlaying
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
              }`}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center justify-center gap-1 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400/45"
              title="Reset current mode"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handlePlotCurrentTrial}
              className="flex items-center justify-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
              title="Plot current trial on 1.B graph"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Plot</span>
            </button>
          </div>

          {/* Scrollable Parameter Controls + Telemetry */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3 custom-scrollbar">
            {/* MODE 1: ROLLER COASTER */}
            {params.mode === 'coaster_track' && (
              <>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, coasterMuK: 0.0 }))}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                      params.coasterMuK < 0.005
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                        : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400'
                    }`}
                  >
                    Frictionless (μ_k=0)
                  </button>
                  <button
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, coasterMuK: 0.14 }))}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                      params.coasterMuK >= 0.005
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                        : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400'
                    }`}
                  >
                    Rough Track (Thermal)
                  </button>
                </div>

                <div className="space-y-2.5">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Track Position x</span>
                      <span className="font-mono font-bold text-sky-300">
                        {evaluation.coaster.current.xM.toFixed(1)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={params.coasterProgress}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({ ...prev, coasterProgress: parseFloat(e.target.value) }));
                      }}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Kinetic Friction μ_k</span>
                      <span className="font-mono font-bold text-amber-300">
                        {params.coasterMuK.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.22}
                      step={0.01}
                      value={params.coasterMuK}
                      onChange={e =>
                        setParams(prev => ({ ...prev, coasterMuK: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Start Height h₀</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {params.coasterStartHeightM.toFixed(1)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2.2}
                      max={5.0}
                      step={0.1}
                      value={params.coasterStartHeightM}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          coasterStartHeightM: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Car Mass m</span>
                      <span className="font-mono font-bold text-slate-200">
                        {params.coasterMassKg.toFixed(1)} kg
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={6.0}
                      step={0.5}
                      value={params.coasterMassKg}
                      onChange={e =>
                        setParams(prev => ({ ...prev, coasterMassKg: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Probe B Position (2.C)</span>
                      <span className="font-mono font-bold text-amber-300">
                        {evaluation.coaster.pointB.xM.toFixed(1)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1.0}
                      step={0.02}
                      value={params.coasterCompareBProgress}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          coasterCompareBProgress: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Kinetic K</div>
                    <div className="font-bold text-sky-300">
                      {evaluation.coaster.current.kineticJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Potential U_g</div>
                    <div className="font-bold text-emerald-300">
                      {evaluation.coaster.current.potentialJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-orange-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Thermal E_th</div>
                    <div className="font-bold text-orange-300">
                      {evaluation.coaster.current.thermalJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Total E_tot</div>
                    <div className="font-bold text-amber-300">
                      {evaluation.coaster.current.totalJ.toFixed(1)} J
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* MODE 2: SPRING LAUNCHER */}
            {params.mode === 'spring_launcher' && (
              <>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5 text-[10.5px] font-semibold text-emerald-200">
                  Phase: <span className="font-mono text-sky-300">{evaluation.launcher.phaseLabel}</span>
                </div>

                <div className="space-y-2.5">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Launch Progress</span>
                      <span className="font-mono font-bold text-sky-300">
                        {(params.launcherProgress * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={params.launcherProgress}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({
                          ...prev,
                          launcherProgress: parseFloat(e.target.value),
                        }));
                      }}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Spring Constant k</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {params.launcherK.toFixed(0)} N/m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={280}
                      step={10}
                      value={params.launcherK}
                      onChange={e =>
                        setParams(prev => ({ ...prev, launcherK: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Compression Δx₀</span>
                      <span className="font-mono font-bold text-sky-300">
                        {params.launcherCompressM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={1.1}
                      step={0.05}
                      value={params.launcherCompressM}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          launcherCompressM: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Ramp Angle θ</span>
                      <span className="font-mono font-bold text-amber-300">
                        {params.launcherRampDeg.toFixed(0)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={50}
                      step={1}
                      value={params.launcherRampDeg}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          launcherRampDeg: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Surface Friction μ_k</span>
                      <span className="font-mono font-bold text-orange-300">
                        {params.launcherMuK.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.25}
                      step={0.01}
                      value={params.launcherMuK}
                      onChange={e =>
                        setParams(prev => ({ ...prev, launcherMuK: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-orange-400"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Elastic U_s</div>
                    <div className="font-bold text-sky-300">
                      {evaluation.launcher.usJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Kinetic K</div>
                    <div className="font-bold text-emerald-300">
                      {evaluation.launcher.kineticJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Grav. U_g</div>
                    <div className="font-bold text-amber-300">
                      {evaluation.launcher.ugJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-orange-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Ideal / Actual h</div>
                    <div className="font-bold text-orange-300">
                      {evaluation.launcher.idealMaxHeightM.toFixed(2)} /{' '}
                      {evaluation.launcher.actualMaxHeightM.toFixed(2)} m
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* MODE 3: INTERACTIVE SYSTEM BOUNDARY SELECTOR */}
            {params.mode === 'system_boundary' && (
              <>
                <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Select System Boundary (3.4.A &amp; 3.4.C)
                  </div>
                  <div className="space-y-1">
                    {(
                      [
                        {
                          id: 'block_only',
                          label: '1. Block Only',
                          sub: 'K only (3.4.A.1) · F_g & f_k external',
                          activeClass: 'border-rose-400/70 bg-rose-500/20 text-rose-100',
                        },
                        {
                          id: 'block_earth',
                          label: '2. Block + Earth',
                          sub: 'K + U_g · f_k crosses boundary',
                          activeClass: 'border-amber-400/70 bg-amber-500/20 text-amber-100',
                        },
                        {
                          id: 'block_earth_ramp',
                          label: '3. Block + Earth + Ramp',
                          sub: 'K + U_g + E_th · Constant if F_ext=0',
                          activeClass: 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100',
                        },
                      ] as Array<{
                        id: SystemBoundaryChoice34;
                        label: string;
                        sub: string;
                        activeClass: string;
                      }>
                    ).map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setParams(prev => ({ ...prev, boundaryChoice: opt.id }))
                        }
                        className={`w-full rounded-lg border px-2 py-1.5 text-left transition-colors ${
                          params.boundaryChoice === opt.id
                            ? opt.activeClass
                            : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{opt.label}</div>
                        <div className="font-mono text-[9.5px] opacity-85">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Slide Progress</span>
                      <span className="font-mono font-bold text-sky-300">
                        {(params.boundaryProgress * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={params.boundaryProgress}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({
                          ...prev,
                          boundaryProgress: parseFloat(e.target.value),
                        }));
                      }}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Ramp Friction μ_k</span>
                      <span className="font-mono font-bold text-orange-300">
                        {params.boundaryMuK.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.3}
                      step={0.01}
                      value={params.boundaryMuK}
                      onChange={e =>
                        setParams(prev => ({ ...prev, boundaryMuK: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-orange-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-amber-200 font-semibold">External Push F_ext</span>
                      <span className="font-mono font-bold text-amber-300">
                        {params.boundaryExtForceN >= 0 ? '+' : ''}
                        {params.boundaryExtForceN.toFixed(0)} N
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-10}
                      max={25}
                      step={1}
                      value={params.boundaryExtForceN}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          boundaryExtForceN: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">E_sys Current</div>
                    <div className="font-bold text-amber-300">
                      {evaluation.boundary.systemCurrentEJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">ΔE_sys = W_ext</div>
                    <div className="font-bold text-sky-300">
                      {evaluation.boundary.systemDeltaEJ >= 0 ? '+' : ''}
                      {evaluation.boundary.systemDeltaEJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Block Speed v</div>
                    <div className="font-bold text-emerald-300">
                      {evaluation.boundary.speedMs.toFixed(2)} m/s
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Status</div>
                    <div className="font-bold text-rose-200">
                      {evaluation.boundary.systemTotalConserved ? 'Closed (ΔE=0)' : 'Open (W≠0)'}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* MODE 4: PENDULUM, PEG & THERMAL/SOUND DAMPING */}
            {params.mode === 'pendulum_peg' && (
              <>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setParams(prev => ({ ...prev, pendPegDepthRatio: 0.5, pendInitAngleDeg: 60, pendDamping: 0.0 }))
                    }
                    className="rounded-lg border border-emerald-500/30 bg-[var(--surface-elevated)] px-2 py-1 text-[10px] font-semibold text-emerald-200 hover:border-emerald-400/60"
                  >
                    60° · Peg d=L/2
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setParams(prev => ({ ...prev, pendDamping: 0.12, pendPhaseRad: 0.4 }))
                    }
                    className="rounded-lg border border-orange-500/30 bg-[var(--surface-elevated)] px-2 py-1 text-[10px] font-semibold text-orange-200 hover:border-orange-400/60"
                  >
                    Enable Drag+Sound
                  </button>
                </div>

                <div className="space-y-2.5">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-amber-200 font-semibold">Peg Depth d / L</span>
                      <span className="font-mono font-bold text-amber-300">
                        {(params.pendPegDepthRatio * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.6}
                      step={0.02}
                      value={params.pendPegDepthRatio}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          pendPegDepthRatio: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Release Angle θ₀</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {params.pendInitAngleDeg.toFixed(0)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={72}
                      step={1}
                      value={params.pendInitAngleDeg}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          pendInitAngleDeg: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Thermal &amp; Sound Damping</span>
                      <span className="font-mono font-bold text-orange-300">
                        {params.pendDamping.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.18}
                      step={0.01}
                      value={params.pendDamping}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          pendDamping: parseFloat(e.target.value),
                          pendPhaseRad: 0.4,
                        }))
                      }
                      className="w-full accent-orange-400"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Left / Right h_max</div>
                    <div className="font-bold text-sky-300">
                      {evaluation.pendulum.initialHeightM.toFixed(2)} /{' '}
                      {evaluation.pendulum.currentMaxHeightM.toFixed(2)} m
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Right Peak Angle</div>
                    <div className="font-bold text-amber-300">
                      {evaluation.pendulum.rightSidePeakAngleDeg.toFixed(0)}°
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">E_mech</div>
                    <div className="font-bold text-emerald-300">
                      {evaluation.pendulum.mechJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-orange-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Thermal + Sound</div>
                    <div className="font-bold text-orange-300">
                      {evaluation.pendulum.thermalSoundJ.toFixed(1)} J
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Shared Visual Overlay Toggles */}
            <div className="border-t border-emerald-500/15 pt-2.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Eye className="h-3 w-3 text-emerald-400" />
                3D Lab Overlays
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                {(
                  [
                    { key: 'showEnergyPillars', label: 'Energy Pillars' },
                    { key: 'showVelocityVector', label: 'Velocity Vector' },
                    { key: 'showThermalGlow', label: 'Thermal Glow' },
                    { key: 'showReferenceHeight', label: 'Ref Height h₀' },
                  ] as const
                ).map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setParams(prev => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className={`rounded-md border px-2 py-1 font-semibold transition-colors ${
                      params[item.key]
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700/60 bg-[var(--surface-elevated)] text-slate-500'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right Floating AP Suggested Skills Analysis Panel */}
      <div className="pointer-events-none fixed bottom-16 right-4 top-[74px] z-20 flex flex-col justify-start">
        <Conservation34AnalysisPanel
          params={params}
          evaluation={evaluation}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          trials={trials}
          onApplyPreset={handleApplyPreset}
        />
      </div>

      {/* Bottom Floating Key Insight Bar */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 w-[min(92vw,790px)] -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-[var(--surface-elevated)]/95 px-3.5 py-2 shadow-2xl">
          <Compass className="h-4 w-4 shrink-0 text-emerald-400" />
          <p className="text-[11.5px] leading-snug text-slate-200">{evaluation.headlineInsight}</p>
        </div>
      </div>

      {/* AP CED Topic 3.4 Reference Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 3.4 Conservation of Energy Course Requirements"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-emerald-500/35 bg-[var(--surface-elevated)] p-5 text-slate-100 shadow-2xl custom-scrollbar">
            <div className="mb-4 flex items-center justify-between border-b border-emerald-500/20 pb-3">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  AP Physics C: Mechanics · Unit 3
                </div>
                <h2 className="text-lg font-bold text-white">
                  Topic 3.4 — Conservation of Energy (CED Alignment)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="rounded-lg border border-emerald-500/30 bg-[var(--surface-elevated)] p-1.5 text-slate-300 hover:text-white"
                aria-label="Close CED 3.4 modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                <div className="font-bold text-emerald-300">
                  LO 3.4.A — Describe the energies present in a system
                </div>
                <ul className="mt-1.5 space-y-1 text-slate-300">
                  <li>
                    <strong className="text-emerald-200">3.4.A.1:</strong> A system composed of only
                    a single object can only have kinetic energy (tested in System Box → Block Only).
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.4.A.2:</strong> A system containing
                    objects that interact via conservative forces or change shape reversibly may have
                    both kinetic and potential energies.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                <div className="font-bold text-emerald-300">
                  LO 3.4.B — Conservation of mechanical energy principles
                </div>
                <ul className="mt-1.5 space-y-1 text-slate-300">
                  <li>
                    <strong className="text-emerald-200">3.4.B.1:</strong> Mechanical energy is
                    the sum of a system&rsquo;s kinetic and potential energies:{' '}
                    <MathFormula formulaKey="sim-conservation34-mech" />.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.4.B.2:</strong> Any change to one type
                    of energy within a system is balanced by equivalent changes in other types or
                    energy transfer across the system boundary.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.4.B.3–4:</strong> A system may be
                    selected so its total energy is constant; if total energy changes, that change
                    equals external work transferred into or out of the system ({' '}
                    <MathFormula formulaKey="sim-conservation34-sys" /> ).
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                <div className="font-bold text-emerald-300">
                  LO 3.4.C — System selection &amp; conservation of total energy
                </div>
                <ul className="mt-1.5 space-y-1 text-slate-300">
                  <li>
                    <strong className="text-emerald-200">3.4.C.1:</strong> Energy is conserved in
                    all interactions.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.4.C.2:</strong> If external work on a
                    selected system is zero and no nonconservative interactions act within it, total
                    mechanical energy is constant.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.4.C.3:</strong> If external work is
                    nonzero, energy transfers between the system and its environment.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-3">
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <Layers className="h-3.5 w-3.5" />
                  AP Boundary Statement &amp; Suggested Skills (1.B, 2.A, 2.C, 3.A, 3.B)
                </div>
                <p className="mt-1 text-slate-300">
                  AP Physics C: Mechanics expects students to know that mechanical energy can be
                  dissipated as <strong className="text-amber-200">thermal energy or sound</strong>{' '}
                  by nonconservative forces. Use the 5 right-hand tabs to practice quantitative
                  graphing (1.B), symbolic derivations (2.A), two-state comparisons (2.C),
                  experimental design (3.A), and scientific claim justification (3.B).
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end border-t border-emerald-500/15 pt-3">
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/30"
              >
                Return to 3.4 Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
